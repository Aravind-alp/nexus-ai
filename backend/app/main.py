import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database.connection import engine, Base, get_db
from .models.models import User, Dataset
from .routers import datasets, workflows, reports, ai, users

# Create database tables automatically if they do not exist
# Note: Alembic is recommended for migrations in production, 
# but this ensures rapid, zero-config startup for local dev.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Nexus AI Backend Server",
    description="PostgreSQL-driven FastAPI microservices for intelligent datasets automation and analytical reports.",
    version="1.0.0"
)

# Enable CORS for Next.js / React Vite Frontend on local hostnames
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register endpoints routers
app.include_router(users.router)
app.include_router(datasets.router)
app.include_router(workflows.router)
app.include_router(reports.router)
app.include_router(ai.router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Nexus AI Core Engine",
        "database": "PostgreSQL",
        "api_docs": "/docs"
    }

@app.get("/api/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Fetches real metrics dynamically from PostgreSQL for the dashboard KPIs."""
    dataset_count = db.query(Dataset).count()
    active_dataset = db.query(Dataset).filter(Dataset.status == "ACTIVE").first()
    
    # Simple defaults if no dataset is uploaded yet
    active_dataset_name = active_dataset.dataset_name if active_dataset else "None"
    quality_score = active_dataset.quality_score if active_dataset else 0.0
    
    workflow_count = db.query(Dataset).join(Dataset.workflows).count()
    from .models.models import Workflow, Report
    workflow_count = db.query(Workflow).count()
    reports_count = db.query(Report).count()
    
    return {
        "activeDataset": active_dataset_name,
        "datasetCount": dataset_count,
        "workflowCount": workflow_count,
        "reportsGenerated": reports_count,
        "qualityScore": quality_score
    }
