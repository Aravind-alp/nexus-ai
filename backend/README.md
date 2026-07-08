# Nexus AI - FastAPI & PostgreSQL Backend

Welcome to the fully database-driven backend of the **Nexus AI** enterprise analytics platform. This backend has been transitioned from mock fallback objects into a robust relational database schema driven by **FastAPI**, **SQLAlchemy ORM**, **PostgreSQL**, and **Alembic** migrations.

---

## 📁 Repository Structure

```text
backend/
├── alembic.ini                  # Alembic CLI Configuration
├── requirements.txt             # Python Package Dependencies
├── uploads/                     # Storage folder for uploaded dataset files
├── alembic/                     # Database migrations scripts folder
│   ├── env.py                   # Setup to map models with DB engine
│   └── versions/                # Generated SQL migration history files
└── app/
    ├── main.py                  # FastAPI Application Entrypoint & CORS
    ├── schemas.py               # Pydantic data validation schemas
    ├── database/
    │   └── connection.py        # SQLAlchemy Engine & Pool Configs
    ├── models/
    │   ├── __init__.py
    │   └── models.py            # PostgreSQL table definitions
    ├── routers/
    │   ├── __init__.py
    │   ├── ai.py                # AI query executor with Postgres storage
    │   ├── datasets.py          # Datasets uploading, profiling, & status
    │   ├── reports.py           # Report persistence and metrics logs
    │   ├── users.py             # User profile storage
    │   └── workflows.py         # Automation workflows scheduling & execution logs
    └── services/
        └── dataset_service.py   # Datasets pandas processing & profile helper
```

---

## 🚀 Setup & Execution (Local VS Code Environment)

Follow these simple steps to spin up the database and the backend service:

### 1. Configure PostgreSQL
Ensure that you have PostgreSQL installed and running on your system.
1. Create a database named `nexus_ai`:
   ```sql
   CREATE DATABASE nexus_ai;
   ```
2. Retrieve or configure your PostgreSQL username and password (default fallback assumes user: `postgres`, password: `postgres`).

### 2. Create Virtual Environment & Install Dependencies
Navigate to the `backend/` directory in your VS Code terminal:
```bash
cd backend
python -m venv venv

# Activate Virtual Environment:
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install requirements:
pip install -r requirements.txt
```

### 3. Setup Environment Variables
Create a `.env` file inside the `backend/` folder to configure your database URL and Google GenAI secrets:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/nexus_ai
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Run Alembic Database Migrations
Generate and run migrations to create the database tables inside PostgreSQL:
```bash
# Generate the migration script:
alembic revision --autogenerate -m "Initial database schemas"

# Execute the migrations onto PostgreSQL:
alembic upgrade head
```

### 5. Start the FastAPI Dev Server
Launch your FastAPI server on local port `8000`:
```bash
uvicorn app.main:app --reload --port 8000
```
- **Local Dev Server:** [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🔗 Connecting with your Frontend

Since your React / Next.js frontend runs with Vite on port `3000`, you can connect to the new FastAPI server on port `8000` effortlessly:

1. **Vite Proxy Setup:** Edit your `vite.config.ts` proxy config to redirect `/api` requests to port `8000`:
   ```typescript
   server: {
     proxy: {
       '/api': {
         target: 'http://localhost:8000',
         changeOrigin: True,
       }
     }
   }
   ```
2. **Environment Variable Configuration:** Or, simply set your frontend environment variable pointing directly to the backend URL:
   ```env
   VITE_API_URL=http://localhost:8000
   ```
