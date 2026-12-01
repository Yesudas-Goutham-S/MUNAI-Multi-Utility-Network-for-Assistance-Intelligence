# MUNAI (முனை) — Multi-Utility Network for Assistance Intelligence

**Tagline:** *See Beyond the Visible. Act Before It's Too Late.*  
**Concept:** `DEAD ANGLE × LENSLOCK`  
**Pilot Zone:** Velachery – Pallikaranai – Madipakkam, Chennai, Tamil Nadu, India  
**Positioning:** NavIC-first, multi-GNSS compatible

## Overview

MUNAI is an uncertainty-aware emergency intelligence platform for flood-response operations. It fuses aerial/ground observations, geographic positioning uncertainty (NavIC/multi-GNSS CEP & dead-angle occlusion), road-network graph impact (NetworkX + Shapely), and active observation selection to recommend where responders should inspect next.

## Architecture

```
MUNAI/
  frontend/          React + TypeScript + Vite + Tailwind CSS + Leaflet
  backend/           FastAPI + Pydantic + NetworkX + Shapely + Gemini API
  docs/              Architecture & API contract notes
  .env.example       Environment configuration template
  .gitignore         Secure exclusions (.env, .venv, node_modules)
```

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Verify
- Backend Health: `http://127.0.0.1:8000/api/health`
- Frontend UI: `http://localhost:5173`
