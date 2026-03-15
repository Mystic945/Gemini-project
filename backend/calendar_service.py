"""
Google Calendar API integration.
Reads the user's calendar events using OAuth2.
"""

import os
import json
from datetime import datetime, timedelta, timezone
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

SCOPES = [
    "https://www.googleapis.com/auth/calendar.readonly",
    "https://www.googleapis.com/auth/calendar.events",
]

TOKEN_FILE = "token.json"
CREDENTIALS_FILE = "credentials.json"


class CalendarService:
    def __init__(self):
        self._service = None

    def _get_service(self):
        """Authenticate and return the Calendar API service."""
        if self._service:
            return self._service

        creds = None

        # Load existing token
        if os.path.exists(TOKEN_FILE):
            creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)

        # Refresh or re-authenticate
        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
            else:
                if not os.path.exists(CREDENTIALS_FILE):
                    # Return None gracefully — demo mode
                    return None
                flow = InstalledAppFlow.from_client_secrets_file(
                    CREDENTIALS_FILE, SCOPES
                )
                creds = flow.run_local_server(port=0)

            with open(TOKEN_FILE, "w") as f:
                f.write(creds.to_json())

        self._service = build("calendar", "v3", credentials=creds)
        return self._service

    def _format_event(self, event: dict) -> dict:
        """Format a raw Google Calendar event into a clean dict."""
        start = event.get("start", {})
        end = event.get("end", {})

        start_str = start.get("dateTime", start.get("date", ""))
        end_str = end.get("dateTime", end.get("date", ""))

        # Format times nicely
        try:
            if "T" in start_str:
                dt = datetime.fromisoformat(start_str.replace("Z", "+00:00"))
                start_display = dt.strftime("%I:%M %p")
                end_dt = datetime.fromisoformat(end_str.replace("Z", "+00:00"))
                end_display = end_dt.strftime("%I:%M %p")
            else:
                start_display = "All day"
                end_display = ""
        except Exception:
            start_display = start_str
            end_display = end_str

        return {
            "id": event.get("id", ""),
            "title": event.get("summary", "Untitled"),
            "start": start_display,
            "end": end_display,
            "start_raw": start_str,
            "location": event.get("location", ""),
            "description": event.get("description", "")[:200],
        }

    async def get_today_events(self) -> list:
        """Fetch all events for today."""
        service = self._get_service()
        if not service:
            return self._demo_events_today()

        try:
            now = datetime.now(timezone.utc)
            start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
            end_of_day = now.replace(hour=23, minute=59, second=59, microsecond=0)

            result = (
                service.events()
                .list(
                    calendarId="primary",
                    timeMin=start_of_day.isoformat(),
                    timeMax=end_of_day.isoformat(),
                    singleEvents=True,
                    orderBy="startTime",
                )
                .execute()
            )

            return [self._format_event(e) for e in result.get("items", [])]

        except HttpError as e:
            print(f"Calendar API error: {e}")
            return []

    async def get_upcoming_events(self, days: int = 7) -> list:
        """Fetch events for the next N days."""
        service = self._get_service()
        if not service:
            return self._demo_events_upcoming()

        try:
            now = datetime.now(timezone.utc)
            end = now + timedelta(days=days)

            result = (
                service.events()
                .list(
                    calendarId="primary",
                    timeMin=now.isoformat(),
                    timeMax=end.isoformat(),
                    maxResults=20,
                    singleEvents=True,
                    orderBy="startTime",
                )
                .execute()
            )

            return [self._format_event(e) for e in result.get("items", [])]

        except HttpError as e:
            print(f"Calendar API error: {e}")
            return []

    # ── Demo data (when credentials.json is not set up yet) ──────────────────

    def _demo_events_today(self) -> list:
        return [
            {
                "id": "demo-1",
                "title": "Engineering Mechanics Lecture",
                "start": "10:00 AM",
                "end": "11:00 AM",
                "start_raw": datetime.now().isoformat(),
                "location": "Room 204",
                "description": "",
            },
            {
                "id": "demo-2",
                "title": "DSA Practice Session",
                "start": "02:00 PM",
                "end": "04:00 PM",
                "start_raw": datetime.now().isoformat(),
                "location": "",
                "description": "Shradha Khapra playlist – Lecture 6 onwards",
            },
            {
                "id": "demo-3",
                "title": "Hackathon: FlowMind Build",
                "start": "06:00 PM",
                "end": "10:00 PM",
                "start_raw": datetime.now().isoformat(),
                "location": "",
                "description": "Backend + Gemini integration",
            },
        ]

    def _demo_events_upcoming(self) -> list:
        return self._demo_events_today()
