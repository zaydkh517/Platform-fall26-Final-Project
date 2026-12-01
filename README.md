# Platform — FastAPI + React

A full-stack starter application with a FastAPI backend and React/Vite frontend.

## Start the backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

API: http://localhost:8001  
Interactive docs: http://localhost:8001/docs

## Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

The Vite development server proxies `/api` requests to FastAPI on port 8001.

## API endpoints

- `GET /api/health` — backend health status
- `GET /api/message` — example JSON message
