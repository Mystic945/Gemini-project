# ⚡ FlowMind — AI Personal Productivity Manager

**Hackathon:** Gemini Live Agent Challenge  
**Category:** Live Agent  
**Tech:** Gemini 2.0 Flash · FastAPI · React · Google Cloud Run

---

## 🚀 How to Run (Step-by-Step)

### Step 1 — Get your Gemini API Key
1. Go to **https://aistudio.google.com/app/apikey**
2. Click "Create API key"
3. Copy the key

### Step 2 — Set up the backend
Open a terminal and run:

```bash
cd backend
pip install -r requirements.txt
```

Then open `backend/.env` in any text editor and replace `YOUR_KEY_HERE` with your real key:
```
GEMINI_API_KEY=AIzaSy...your-real-key-here
```

### Step 3 — Start the backend
```bash
cd backend
python main.py
```
You should see: `Uvicorn running on http://0.0.0.0:8000`

### Step 4 — Start the frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```
You should see: `Local: http://localhost:5173`

### Step 5 — Open the app
Go to **http://localhost:5173** in your browser.

Try asking: *"What's on my schedule today?"* or *"Add a task: finish hackathon submission"*

---

## 🗓️ Connect Real Google Calendar (Optional)

The app works with demo calendar data by default. To connect your real Google Calendar:

1. Go to **https://console.cloud.google.com**
2. Create a project → Enable "Google Calendar API"
3. Create OAuth2 credentials → Download as `credentials.json`
4. Place `credentials.json` inside the `backend/` folder
5. Restart the backend — it will open a browser for you to log in

---

## 🏗️ Architecture

```
Browser (React)
    │
    ▼ HTTP /api/*
Vite Dev Server (proxy)
    │
    ▼ HTTP localhost:8000
FastAPI Backend (Python)
    │
    ├── /chat  ──► Gemini 2.0 Flash Agent
    │                 └── Function Calling Tools:
    │                       • get_today_events
    │                       • get_upcoming_events
    │                       • get_all_tasks
    │                       • create_task
    │                       • complete_task
    │                       • suggest_schedule_block
    │
    ├── /tasks  ──► In-memory Task Store
    └── /calendar ──► Google Calendar API (or demo data)
```

---

## ☁️ Deploy to Google Cloud Run

```bash
# Set your project ID
export PROJECT_ID=your-gcp-project-id

# Build and deploy
chmod +x deploy.sh
./deploy.sh
```

The `deploy.sh` script builds a Docker image, pushes it to Google Container Registry, and deploys to Cloud Run.

**Required env var in Cloud Run:**
```
GEMINI_API_KEY=your-key-here
```
Set this in: Cloud Run → Service → Edit → Variables & Secrets

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| AI Model | Gemini 2.0 Flash (`gemini-2.0-flash-exp`) |
| AI SDK | Google GenerativeAI Python SDK |
| Backend | FastAPI + Python 3.11 |
| Frontend | React 18 + Vite + Tailwind CSS |
| Calendar | Google Calendar API v3 |
| Cloud | Google Cloud Run |
| Voice | Web Speech API (browser-native) |

---

## ✅ Hackathon Requirements Checklist

- [x] Uses Gemini model (`gemini-2.0-flash-exp`)
- [x] Uses Google GenAI SDK (`google-generativeai`)  
- [x] Deployed on Google Cloud (Cloud Run)
- [x] Live Agent category (real-time voice + function calling)
- [x] Multi-turn conversation with session memory
- [x] Real-time function calling (calendar + tasks)
- [x] Voice input (Web Speech API)
