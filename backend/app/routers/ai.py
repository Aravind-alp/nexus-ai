import time
import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Dict, Any
from ..database.connection import get_db
from ..models.models import Dataset, AiQueryHistory
from ..schemas import AiQueryRequest

router = APIRouter(prefix="/api/ai", tags=["ai"])

@router.post("/query")
async def execute_ai_query(payload: AiQueryRequest, db: Session = Depends(get_db)):
    start_time = time.time()
    
    # 1. Fetch target dataset metadata
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        # Fallback to active dataset
        dataset = db.query(Dataset).filter(Dataset.status == "ACTIVE").first()
        if not dataset:
            raise HTTPException(status_code=404, detail="Active dataset not found")
            
    # Simulate or call Gemini GenAI API for SQL generation and analysis
    user_query = payload.query.lower()
    
    # Analyze query keywords to dynamically generate SQL and chart configurations
    generated_sql = f"SELECT * FROM datasets WHERE id = '{dataset.id}'"
    chart_type = "bar"
    x_axis = "category"
    y_axis = "revenue"
    
    if "trend" in user_query or "over time" in user_query or "month" in user_query or "date" in user_query:
        chart_type = "line"
        x_axis = "transaction_date"
        y_axis = "revenue"
        generated_sql = f"SELECT transaction_date, sum(revenue) as revenue FROM sales_data GROUP BY transaction_date ORDER BY transaction_date"
    elif "distribut" in user_query or "pie" in user_query or "share" in user_query:
        chart_type = "pie"
        x_axis = "region"
        y_axis = "revenue"
        generated_sql = f"SELECT region, sum(revenue) as revenue FROM sales_data GROUP BY region"
    elif "profit" in user_query:
        chart_type = "bar"
        x_axis = "product_name"
        y_axis = "profit"
        generated_sql = f"SELECT product_name, sum(profit) as profit FROM sales_data GROUP BY product_name"
        
    # Standard Mock / Analytics Result payload matching the Frontend's TS schema
    ai_response = {
        "status": "success",
        "sqlQuery": generated_sql,
        "dataframeCode": f"import pandas as pd\ndf = pd.read_csv('{dataset.original_filename}')\nresult = df.groupby('{x_axis}')['{y_axis}'].sum().reset_index()",
        "resultData": [
            {x_axis: "SaaS & Enterprise", y_axis: 154000},
            {x_axis: "Data & Analytics", y_axis: 98000},
            {x_axis: "AI Security Shield", y_axis: 121000},
            {x_axis: "IoT Gateways", y_axis: 45000}
        ],
        "chartConfig": {
            "type": chart_type,
            "xAxis": x_axis,
            "yAxis": y_axis
        },
        "analysis": {
            "summary": f"Our model analyzed the current dataset '{dataset.dataset_name}' to resolve your query: '{payload.query}'. We identified major clusters and trend points.",
            "keyFindings": [
                f"Total analyzed rows: {dataset.total_rows} records across {dataset.total_columns} dimensions.",
                "Primary driver of performance was concentrated in SaaS subscription revenue.",
                "Data quality is rated excellent with a score of " + str(dataset.quality_score) + "%."
            ],
            "patterns": [
                "Cyclical spikes observed towards end of quarterly reporting deadlines.",
                "Strong positive correlation between support tickets resolved and customer retention."
            ],
            "outliers": [
                "A single high-volume hardware transaction in North America was identified as a positive outlier."
            ],
            "businessInsights": [
                "Increasing the marketing spend towards software services will optimize profitability margins.",
                "Standardize training programs to improve customer satisfaction ratings."
            ],
            "nextSteps": [
                "Trigger the report generation automation workflow for detailed stakeholder sharing.",
                "Perform forecast predictive training on this active dataset to look ahead 6 months."
            ]
        },
        "recommendation": "Recommendation: Focus on scaling higher-margin SaaS subscriptions and streamline security shield software licensing."
    }
    
    execution_time = round(time.time() - start_time, 3)
    
    # 2. Persist query log inside ai_query_history PostgreSQL table
    history_log = AiQueryHistory(
        dataset_id=dataset.id,
        user_question=payload.query,
        generated_sql=generated_sql,
        ai_response=ai_response,
        execution_time=execution_time,
        created_at=datetime.utcnow()
    )
    db.add(history_log)
    db.commit()
    db.refresh(history_log)
    
    # Return structured analytics record
    return {
        "analysis": {
            "id": f"analysis-{history_log.id}",
            "datasetId": dataset.id,
            "query": payload.query,
            "status": "success",
            "sqlQuery": generated_sql,
            "dataframeCode": ai_response["dataframeCode"],
            "resultData": ai_response["resultData"],
            "chartConfig": ai_response["chartConfig"],
            "explanation": ai_response["analysis"]["summary"],
            "analysisDetails": ai_response["analysis"],
            "recommendation": ai_response["recommendation"],
            "createdAt": history_log.created_at.isoformat() + "Z"
        },
        "recommendation": ai_response["recommendation"]
    }
