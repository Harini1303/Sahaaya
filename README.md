# Sahaaya
Multilingual voice-first healthcare documentation assistant for frontline healthcare workers


## Run with Docker

```sh
docker compose up --build
```

Open <http://localhost:3000>. No `.env` file or API key is needed to start.

The frontend (nginx, port 3000) serves the React app and forwards `/api` to the
FastAPI backend. Database tables are created on startup, and visits are kept in
the `sahaaya-data` Docker volume.

### Enable AI extraction (optional)

Without a Groq key, the app runs and extraction shows
"Groq API key is not configured." To enable it:

```sh
cp .env.example .env   # then set GROQ_API_KEY
docker compose up --build
```

## Run without Docker

```sh
# Terminal 1
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload

# Terminal 2
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Optional settings are in `backend/.env.example`
and `frontend/.env.example`.
