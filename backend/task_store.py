"""
Simple in-memory task store.
For production, swap this out for Firestore.
"""

import uuid
from datetime import datetime
from typing import Optional


class TaskStore:
    def __init__(self):
        self._tasks: dict[str, dict] = {}
        # Seed with a couple of demo tasks
        self._seed_demo()

    def _seed_demo(self):
        self.create("Submit hackathon project", due_time="Tonight 11:59 PM", priority="high")
        self.create("Complete Shradha DSA Lecture 6", due_time="Tomorrow", priority="medium")
        self.create("Review Engineering Mechanics Unit 1", priority="low")

    def get_all(self) -> list:
        return sorted(
            list(self._tasks.values()),
            key=lambda t: (t["completed"], t["created_at"]),
        )

    def get_pending(self) -> list:
        return [t for t in self._tasks.values() if not t["completed"]]

    def create(
        self,
        title: str,
        due_time: Optional[str] = None,
        priority: str = "medium",
    ) -> dict:
        task = {
            "id": str(uuid.uuid4())[:8],
            "title": title,
            "due_time": due_time,
            "priority": priority,
            "completed": False,
            "created_at": datetime.now().isoformat(),
        }
        self._tasks[task["id"]] = task
        return task

    def update(self, task_id: str, updates: dict) -> Optional[dict]:
        if task_id not in self._tasks:
            return None
        self._tasks[task_id].update(updates)
        return self._tasks[task_id]

    def delete(self, task_id: str) -> bool:
        if task_id in self._tasks:
            del self._tasks[task_id]
            return True
        return False


# Singleton instance used across the app
task_store = TaskStore()
