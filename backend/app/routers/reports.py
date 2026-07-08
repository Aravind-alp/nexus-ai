from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List
from ..database.connection import get_db
from ..models.models import Report, Dataset
from ..schemas import ReportCreate, ReportResponse

router = APIRouter(prefix="/api/reports", tags=["reports"])

@router.get("", response_model=List[ReportResponse])
def get_reports(db: Session = Depends(get_db)):
    reports = db.query(Report).order_by(Report.generated_at.desc()).all()
    res = []
    for r in reports:
        res.append({
            "id": r.id,
            "dataset_id": r.dataset_id,
            "report_name": r.report_name,
            "report_type": r.report_type,
            "generated_at": r.generated_at,
            "report_path": r.report_path,
            "summary": r.summary,
            "insights": r.insights or [],
            "recommendations": r.recommendations or [],
            "metrics": r.metrics or {}
        })
    return res

@router.post("", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
def create_report(payload: ReportCreate, db: Session = Depends(get_db)):
    # Verify dataset exists
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        active = db.query(Dataset).filter(Dataset.status == "ACTIVE").first()
        if not active:
            raise HTTPException(status_code=400, detail="No active dataset found to create a report.")
        payload.dataset_id = active.id
        
    new_report = Report(
        dataset_id=payload.dataset_id,
        report_name=payload.report_name,
        report_type=payload.report_type or "EXECUTIVE",
        generated_at=datetime.utcnow(),
        report_path=f"reports/report_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}.json",
        summary=payload.summary,
        insights=payload.insights,
        recommendations=payload.recommendations,
        metrics=payload.metrics
    )
    
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    
    return {
        "id": new_report.id,
        "dataset_id": new_report.dataset_id,
        "report_name": new_report.report_name,
        "report_type": new_report.report_type,
        "generated_at": new_report.generated_at,
        "report_path": new_report.report_path,
        "summary": new_report.summary,
        "insights": new_report.insights,
        "recommendations": new_report.recommendations,
        "metrics": new_report.metrics
    }

@router.delete("/{id}")
def delete_report(id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
        
    db.delete(report)
    db.commit()
    return {"success": True, "message": f"Report {id} deleted successfully"}
