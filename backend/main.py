from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
import os
import uvicorn
from dotenv import load_dotenv

load_dotenv()  # reads .env file automatically

from gemini_agent import ProductivityAgent
from task_store import task_store

app = FastAPI(title="FlowMind API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

agent = ProductivityAgent()


# ---------- Models ----------

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = "default"

class TaskCreate(BaseModel):
    title: str
    due_time: Optional[str] = None
    priority: Optional[str] = "medium"

class TaskUpdate(BaseModel):
    completed: Optional[bool] = None
    title: Optional[str] = None


# ---------- Chat ----------

@app.post("/chat")
async def chat(req: ChatRequest):
    """Send a message to the AI productivity manager."""
    try:
        response = await agent.chat(req.message, req.session_id)
        return {"reply": response, "session_id": req.session_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ---------- Tasks ----------

@app.get("/tasks")
def get_tasks():
    return {"tasks": task_store.get_all()}

@app.post("/tasks")
def create_task(task: TaskCreate):
    created = task_store.create(task.title, task.due_time, task.priority)
    return {"task": created}

@app.patch("/tasks/{task_id}")
def update_task(task_id: str, update: TaskUpdate):
    updated = task_store.update(task_id, update.dict(exclude_none=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"task": updated}

@app.delete("/tasks/{task_id}")
def delete_task(task_id: str):
    task_store.delete(task_id)
    return {"status": "deleted"}


# ---------- Calendar ----------

@app.get("/calendar/today")
async def get_today_events():
    """Get today's calendar events."""
    try:
        events = await agent.calendar.get_today_events()
        return {"events": events}
    except Exception as e:
        return {"events": [], "error": str(e)}

@app.get("/calendar/upcoming")
async def get_upcoming_events():
    """Get next 7 days of events."""
    try:
        events = await agent.calendar.get_upcoming_events(days=7)
        return {"events": events}
    except Exception as e:
        return {"events": [], "error": str(e)}


# ---------- Health ----------

@app.get("/health")
def health():
    return {"status": "ok", "service": "FlowMind"}


# ── Serve React frontend (production) ────────────────────────────────────────
STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=f"{STATIC_DIR}/assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_frontend(full_path: str):
        index = os.path.join(STATIC_DIR, "index.html")
        return FileResponse(index)


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
