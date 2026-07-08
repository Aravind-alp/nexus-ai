from pydantic import BaseModel, EmailStr
from typing import List, Dict, Any, Optional
from datetime import datetime

# --- USER SCHEMAS ---
class UserBase(BaseModel):
    name: str
    email: EmailStr

class UserCreate(UserBase):
    pass

class UserResponse(UserBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- DATASET SCHEMAS ---
class ColumnMetadataSchema(BaseModel):
    name: str
    type: str # number, string, boolean, date, unknown
    sampleValues: List[Any]
    missingCount: int
    distinctCount: int

class DatasetBase(BaseModel):
    dataset_name: str
    original_filename: str
    file_type: str
    file_size: str
    total_rows: int
    total_columns: int
    upload_date: str
    upload_time: str
    quality_score: float
    status: str

class DatasetCreate(DatasetBase):
    headers: List[str]
    columns_metadata: List[ColumnMetadataSchema]
    file_path: str

class DatasetResponse(DatasetBase):
    id: str
    headers: List[str]
    columns_metadata: List[Dict[str, Any]]

    class Config:
        from_attributes = True

# --- WORKFLOW SCHEMAS ---
class CleanOptionsSchema(BaseModel):
    removeDuplicates: bool = True
    handleNulls: str = "zero" # remove, zero, mean
    normalizeColumns: bool = False
    standardizeDates: bool = False

class WorkflowConfigSchema(BaseModel):
    targetEmail: Optional[str] = None
    cleanOptions: Optional[CleanOptionsSchema] = None
    predictionTarget: Optional[str] = None
    anomalyKpis: Optional[List[str]] = None

class WorkflowCreate(BaseModel):
    dataset_id: str
    workflow_name: str
    workflow_type: str # clean, report, predict, anomaly
    schedule_type: str # daily, weekly, monthly, on_upload
    config: Optional[WorkflowConfigSchema] = None

class WorkflowResponse(BaseModel):
    id: int
    dataset_id: str
    workflow_name: str
    workflow_type: str
    schedule_type: str
    status: str
    config: Dict[str, Any]
    created_at: datetime
    last_execution: Optional[datetime] = None

    class Config:
        from_attributes = True

# --- WORKFLOW LOG SCHEMAS ---
class WorkflowLogResponse(BaseModel):
    id: int
    workflow_id: int
    dataset_id: str
    execution_status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    execution_summary: Optional[str] = None
    output_file_path: Optional[str] = None

    class Config:
        from_attributes = True

# --- REPORT SCHEMAS ---
class ReportCreate(BaseModel):
    dataset_id: str
    report_name: str
    report_type: Optional[str] = "EXECUTIVE"
    summary: str
    insights: List[str]
    recommendations: List[str]
    metrics: Dict[str, Any]

class ReportResponse(BaseModel):
    id: int
    dataset_id: str
    report_name: str
    report_type: str
    generated_at: datetime
    report_path: Optional[str] = None
    summary: Optional[str] = None
    insights: List[str]
    recommendations: List[str]
    metrics: Dict[str, Any]

    class Config:
        from_attributes = True

# --- AI QUERY SCHEMAS ---
class AiQueryRequest(BaseModel):
    query: str
    dataset_id: str

class AiQueryResponse(BaseModel):
    id: int
    dataset_id: str
    user_question: str
    generated_sql: Optional[str] = None
    ai_response: Dict[str, Any]
    execution_time: float
    created_at: datetime

    class Config:
        from_attributes = True
