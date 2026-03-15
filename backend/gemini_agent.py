"""
Gemini 2.0 Flash agent with function calling.
Handles all AI reasoning for FlowMind.
"""

import os
import json
from datetime import datetime
from typing import Optional
import google.generativeai as genai
from calendar_service import CalendarService
from task_store import task_store

# ── Configure Gemini ──────────────────────────────────────────────────────────
# Reads GEMINI_API_KEY from your .env file automatically
api_key = os.environ.get("GEMINI_API_KEY", "")
if not api_key:
    raise RuntimeError(
        "\n\n❌ GEMINI_API_KEY is not set!\n"
        "  1. Open backend/.env\n"
        "  2. Replace YOUR_KEY_HERE with your real Gemini API key\n"
        "  Get a free key at: https://aistudio.google.com/app/apikey\n"
    )
genai.configure(api_key=api_key)

# ── Tool definitions ──────────────────────────────────────────────────────────
TOOLS = [
    {
        "name": "get_today_events",
        "description": "Get all calendar events scheduled for today.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "get_upcoming_events",
        "description": "Get calendar events for the next N days.",
        "parameters": {
            "type": "object",
            "properties": {
                "days": {
                    "type": "integer",
                    "description": "Number of days ahead to fetch (default: 3).",
                }
            },
            "required": [],
        },
    },
    {
        "name": "get_all_tasks",
        "description": "Get all pending and completed tasks from the user's task list.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "create_task",
        "description": "Create a new task for the user.",
        "parameters": {
            "type": "object",
            "properties": {
                "title": {
                    "type": "string",
                    "description": "The task title/description.",
                },
                "due_time": {
                    "type": "string",
                    "description": "Optional due time, e.g. 'tonight 9pm' or '2024-03-17T21:00'.",
                },
                "priority": {
                    "type": "string",
                    "enum": ["high", "medium", "low"],
                    "description": "Task priority.",
                },
            },
            "required": ["title"],
        },
    },
    {
        "name": "complete_task",
        "description": "Mark a task as completed.",
        "parameters": {
            "type": "object",
            "properties": {
                "task_id": {
                    "type": "string",
                    "description": "The task ID to mark as complete.",
                }
            },
            "required": ["task_id"],
        },
    },
    {
        "name": "suggest_schedule_block",
        "description": "Suggest a time block for the user to work on something.",
        "parameters": {
            "type": "object",
            "properties": {
                "activity": {"type": "string", "description": "What to work on."},
                "duration_hours": {
                    "type": "number",
                    "description": "How many hours to block.",
                },
                "preferred_time": {
                    "type": "string",
                    "description": "Preferred time of day: morning, afternoon, or evening.",
                },
            },
            "required": ["activity", "duration_hours"],
        },
    },
]


SYSTEM_PROMPT = """You are FlowMind, an intelligent AI productivity manager. 
You help users manage their day, track tasks, and optimize their schedule.

Today's date: {today}
Current time: {time}

Your personality:
- Proactive and insightful — you notice patterns and suggest improvements
- Concise but warm — no fluff, but always supportive
- Smart about priorities — you understand that not all tasks are equal

What you can do:
- Read the user's Google Calendar events
- Create, view, and complete tasks
- Suggest time blocks for important work
- Give smart scheduling advice based on their actual calendar

When a user asks about their day, their tasks, or needs help planning:
1. First fetch relevant data (calendar events, tasks) using tools
2. Then give a thoughtful, personalized response

Always be specific — use actual times, actual task names. No generic advice.
"""


# ── In-memory conversation history ───────────────────────────────────────────
_sessions: dict[str, list] = {}


class ProductivityAgent:
    def __init__(self):
        self.calendar = CalendarService()
        self.model = genai.GenerativeModel(
            model_name="gemini-2.0-flash-exp",
            tools=self._build_tools(),
            system_instruction=SYSTEM_PROMPT.format(
                today=datetime.now().strftime("%A, %B %d %Y"),
                time=datetime.now().strftime("%I:%M %p"),
            ),
        )

    def _build_tools(self):
        """Convert tool definitions to Gemini tool format."""
        from google.generativeai.types import Tool, FunctionDeclaration

        declarations = []
        for tool in TOOLS:
            declarations.append(
                FunctionDeclaration(
                    name=tool["name"],
                    description=tool["description"],
                    parameters=tool["parameters"],
                )
            )
        return [Tool(function_declarations=declarations)]

    async def _execute_tool(self, name: str, args: dict) -> str:
        """Execute a tool call and return result as string."""
        try:
            if name == "get_today_events":
                events = await self.calendar.get_today_events()
                return json.dumps(events)

            elif name == "get_upcoming_events":
                days = args.get("days", 3)
                events = await self.calendar.get_upcoming_events(days=days)
                return json.dumps(events)

            elif name == "get_all_tasks":
                tasks = task_store.get_all()
                return json.dumps(tasks)

            elif name == "create_task":
                task = task_store.create(
                    title=args["title"],
                    due_time=args.get("due_time"),
                    priority=args.get("priority", "medium"),
                )
                return json.dumps({"created": task})

            elif name == "complete_task":
                updated = task_store.update(
                    args["task_id"], {"completed": True}
                )
                return json.dumps({"completed": updated})

            elif name == "suggest_schedule_block":
                suggestion = {
                    "activity": args["activity"],
                    "duration_hours": args["duration_hours"],
                    "suggested_time": self._find_free_slot(
                        args["duration_hours"],
                        args.get("preferred_time", "evening"),
                    ),
                    "message": f"I suggest blocking {args['duration_hours']} hours for '{args['activity']}'",
                }
                return json.dumps(suggestion)

            return json.dumps({"error": f"Unknown tool: {name}"})

        except Exception as e:
            return json.dumps({"error": str(e)})

    def _find_free_slot(self, duration_hours: float, preferred: str) -> str:
        """Simple heuristic for free slot suggestion."""
        slots = {
            "morning": "9:00 AM",
            "afternoon": "2:00 PM",
            "evening": "7:00 PM",
        }
        return slots.get(preferred, "7:00 PM")

    async def chat(self, user_message: str, session_id: str = "default") -> str:
        """Send a message and get a response, with tool use."""
        if session_id not in _sessions:
            _sessions[session_id] = []

        history = _sessions[session_id]

        # Start or continue chat
        chat_session = self.model.start_chat(history=history)
        response = chat_session.send_message(user_message)

        # Agentic loop — handle tool calls
        max_iterations = 5
        for _ in range(max_iterations):
            # Check for function calls
            tool_calls = []
            for part in response.candidates[0].content.parts:
                if hasattr(part, "function_call") and part.function_call:
                    tool_calls.append(part.function_call)

            if not tool_calls:
                break  # No more tool calls, we have the final answer

            # Execute all tool calls and send results back
            tool_results = []
            for fc in tool_calls:
                result = await self._execute_tool(
                    fc.name, dict(fc.args) if fc.args else {}
                )
                tool_results.append(
                    {
                        "function_response": {
                            "name": fc.name,
                            "response": {"content": result},
                        }
                    }
                )

            response = chat_session.send_message(tool_results)

        # Extract final text response
        final_text = ""
        for part in response.candidates[0].content.parts:
            if hasattr(part, "text") and part.text:
                final_text += part.text

        # Update session history
        _sessions[session_id] = chat_session.history

        return final_text or "I couldn't generate a response. Please try again."
