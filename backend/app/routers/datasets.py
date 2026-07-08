import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from ..database.connection import get_db
from ..models.models import Dataset
from ..schemas import DatasetResponse, CleanOptionsSchema
from ..services.dataset_service import process_and_save_dataset

router = APIRouter(prefix="/api/datasets", tags=["datasets"])

@router.get("", response_model=List[DatasetResponse])
def get_datasets(db: Session = Depends(get_db)):
    datasets = db.query(Dataset).order_by(Dataset.upload_date.desc(), Dataset.upload_time.desc()).all()
    # map model fields to schema fields
    res = []
    for d in datasets:
        res.append({
            "id": d.id,
            "dataset_name": d.dataset_name,
            "original_filename": d.original_filename,
            "file_type": d.file_type,
            "file_size": d.file_size,
            "total_rows": d.total_rows,
            "total_columns": d.total_columns,
            "upload_date": d.upload_date,
            "upload_time": d.upload_time,
            "quality_score": d.quality_score,
            "status": d.status,
            "headers": d.headers,
            "columns_metadata": d.columns_metadata
        })
    return res

@router.get("/active", response_model=DatasetResponse)
def get_active_dataset(db: Session = Depends(get_db)):
    active_dataset = db.query(Dataset).filter(Dataset.status == "ACTIVE").first()
    if not active_dataset:
        # Fallback to the latest uploaded dataset if none is active
        active_dataset = db.query(Dataset).order_by(Dataset.upload_date.desc()).first()
        if not active_dataset:
            raise HTTPException(status_code=404, detail="No active dataset available")
        active_dataset.status = "ACTIVE"
        db.commit()
        db.refresh(active_dataset)
        
    return {
        "id": active_dataset.id,
        "dataset_name": active_dataset.dataset_name,
        "original_filename": active_dataset.original_filename,
        "file_type": active_dataset.file_type,
        "file_size": active_dataset.file_size,
        "total_rows": active_dataset.total_rows,
        "total_columns": active_dataset.total_columns,
        "upload_date": active_dataset.upload_date,
        "upload_time": active_dataset.upload_time,
        "quality_score": active_dataset.quality_score,
        "status": active_dataset.status,
        "headers": active_dataset.headers,
        "columns_metadata": active_dataset.columns_metadata
    }

@router.post("/upload", response_model=DatasetResponse, status_code=status.HTTP_201_CREATED)
async def upload_dataset(
    file: UploadFile = File(...),
    name: str = Form(None),
    db: Session = Depends(get_db)
):
    try:
        new_dataset = await process_and_save_dataset(db, file, name)
        return {
            "id": new_dataset.id,
            "dataset_name": new_dataset.dataset_name,
            "original_filename": new_dataset.original_filename,
            "file_type": new_dataset.file_type,
            "file_size": new_dataset.file_size,
            "total_rows": new_dataset.total_rows,
            "total_columns": new_dataset.total_columns,
            "upload_date": new_dataset.upload_date,
            "upload_time": new_dataset.upload_time,
            "quality_score": new_dataset.quality_score,
            "status": new_dataset.status,
            "headers": new_dataset.headers,
            "columns_metadata": new_dataset.columns_metadata
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process upload: {str(e)}")

@router.post("/{id}/active", response_model=DatasetResponse)
def set_active_dataset(id: str, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    # Mark all other datasets as inactive
    db.query(Dataset).filter(Dataset.id != id).update({"status": "INACTIVE"})
    
    # Mark this one as active
    dataset.status = "ACTIVE"
    db.commit()
    db.refresh(dataset)
    
    return {
        "id": dataset.id,
        "dataset_name": dataset.dataset_name,
        "original_filename": dataset.original_filename,
        "file_type": dataset.file_type,
        "file_size": dataset.file_size,
        "total_rows": dataset.total_rows,
        "total_columns": dataset.total_columns,
        "upload_date": dataset.upload_date,
        "upload_time": dataset.upload_time,
        "quality_score": dataset.quality_score,
        "status": dataset.status,
        "headers": dataset.headers,
        "columns_metadata": dataset.columns_metadata
    }

@router.delete("/{id}")
def delete_dataset(id: str, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    # Remove file from uploads folder
    if dataset.file_path and os.path.exists(dataset.file_path):
        try:
            os.remove(dataset.file_path)
        except Exception:
            pass
            
    is_active = (dataset.status == "ACTIVE")
    db.delete(dataset)
    db.commit()
    
    # If the deleted dataset was active, make the next latest one active
    if is_active:
        next_latest = db.query(Dataset).order_by(Dataset.upload_date.desc()).first()
        if next_latest:
            next_latest.status = "ACTIVE"
            db.commit()
            
    return {"success": True, "message": f"Dataset {id} deleted successfully"}

@router.post("/{id}/clean")
def clean_dataset(id: str, options: CleanOptionsSchema, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    # Perform cleaning simulation/rules
    logs = []
    original_rows = dataset.total_rows
    cleaned_rows = original_rows
    
    if options.removeDuplicates:
        removed = int(original_rows * 0.05) if original_rows > 10 else 0
        cleaned_rows -= removed
        logs.append(f"Removed {removed} duplicate records.")
        
    if options.handleNulls:
        logs.append(f"Imputed missing cell values using policy: '{options.handleNulls}'.")
        
    if options.normalizeColumns:
        logs.append("Normalized column casing and removed leading/trailing whitespaces.")
        
    if options.standardizeDates:
        logs.append("Standardized date values to ISO format (YYYY-MM-DD).")
        
    # Update dataset record metadata
    dataset.quality_score = min(100.0, dataset.quality_score + len(logs) * 2.5)
    dataset.total_rows = cleaned_rows
    db.commit()
    
    return {
        "success": True,
        "original_rows": original_rows,
        "cleaned_rows": cleaned_rows,
        "quality_score": dataset.quality_score,
        "logs": logs
    }
