import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from ..database.connection import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(String, primary_key=True, default=lambda: "dataset-" + str(uuid.uuid4())[:8])
    dataset_name = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(50), nullable=False) # CSV, Excel, JSON, etc.
    file_size = Column(String(50), nullable=False) # e.g., "1.2 MB"
    total_rows = Column(Integer, default=0)
    total_columns = Column(Integer, default=0)
    upload_date = Column(String(50), nullable=False) # e.g., "2026-07-07"
    upload_time = Column(String(50), nullable=False) # e.g., "00:09:06"
    quality_score = Column(Float, default=100.0)
    status = Column(String(50), default="INACTIVE") # ACTIVE / INACTIVE

    # Nested column structures and headers
    headers = Column(JSONB, nullable=False) # Array of header strings
    columns_metadata = Column(JSONB, nullable=False) # Complex column profiling info

    # Relationships
    workflows = relationship("Workflow", back_populates="dataset", cascade="all, delete-orphan")
    workflow_logs = relationship("WorkflowLog", back_populates="dataset", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="dataset", cascade="all, delete-orphan")
    ai_queries = relationship("AiQueryHistory", back_populates="dataset", cascade="all, delete-orphan")

class Workflow(Base):
    __tablename__ = "workflows"

    id = Column(Integer, primary_key=True, autoincrement=True)
    dataset_id = Column(String, ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    workflow_name = Column(String(255), nullable=False)
    workflow_type = Column(String(100), nullable=False) # clean, report, predict, anomaly
    schedule_type = Column(String(100), nullable=False) # daily, weekly, monthly, on_upload
    status = Column(String(50), default="ACTIVE") # ACTIVE / INACTIVE
    created_at = Column(DateTime, default=datetime.utcnow)
    last_execution = Column(DateTime, nullable=True)

    # Configuration for cleaning / prediction
    config = Column(JSONB, default=dict)

    dataset = relationship("Dataset", back_populates="workflows")
    logs = relationship("WorkflowLog", back_populates="workflow", cascade="all, delete-orphan")

class WorkflowLog(Base):
    __tablename__ = "workflow_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    workflow_id = Column(Integer, ForeignKey("workflows.id", ondelete="CASCADE"), nullable=False)
    dataset_id = Column(String, ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    execution_status = Column(String(50), nullable=False) # SUCCESS / FAILED / RUNNING
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    execution_summary = Column(Text, nullable=True)
    output_file_path = Column(String(500), nullable=True)

    workflow = relationship("Workflow", back_populates="logs")
    dataset = relationship("Dataset", back_populates="workflow_logs")

class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, autoincrement=True)
    dataset_id = Column(String, ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    report_name = Column(String(255), nullable=False)
    report_type = Column(String(100), default="EXECUTIVE")
    generated_at = Column(DateTime, default=datetime.utcnow)
    report_path = Column(String(500), nullable=True)

    # Report detailed metrics and summaries (preserving React frontend's schema)
    summary = Column(Text, nullable=True)
    insights = Column(JSONB, default=list)
    recommendations = Column(JSONB, default=list)
    metrics = Column(JSONB, default=dict)

    dataset = relationship("Dataset", back_populates="reports")

class AiQueryHistory(Base):
    __tablename__ = "ai_query_history"

    id = Column(Integer, primary_key=True, autoincrement=True)
    dataset_id = Column(String, ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    user_question = Column(Text, nullable=False)
    generated_sql = Column(Text, nullable=True)
    ai_response = Column(JSONB, nullable=True) # Full response config, resultData, chartConfig
    execution_time = Column(Float, default=0.0) # in seconds
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="ai_queries")
