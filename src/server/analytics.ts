// Mathematical utilities for regression, classification, forecasting, and anomaly detection

export const analytics = {
  // 4. KPI Anomaly Detection
  detectAnomalies: (rows: any[], thresholdKpis: string[]) => {
    const anomalies: any[] = [];
    
    thresholdKpis.forEach(kpi => {
      const values = rows.map(r => Number(r[kpi])).filter(v => !isNaN(v));
      if (values.length < 5) return;

      const sum = values.reduce((a, b) => a + b, 0);
      const mean = sum / values.length;
      
      const sqDiffSum = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0);
      const stdDev = Math.sqrt(sqDiffSum / values.length) || 1;

      // Detect rows where value is Z-score > 1.8 (Standard is 2 or 3, 1.8 finds nice anomaly events)
      rows.forEach((row, idx) => {
        const val = Number(row[kpi]);
        if (!isNaN(val)) {
          const zScore = (val - mean) / stdDev;
          if (Math.abs(zScore) > 1.8) {
            anomalies.push({
              rowId: row.id || row.customer_id || `Row ${idx + 1}`,
              kpi,
              value: val,
              mean: Math.round(mean * 100) / 100,
              stdDev: Math.round(stdDev * 100) / 100,
              zScore: Math.round(zScore * 100) / 100,
              severity: Math.abs(zScore) > 2.5 ? 'CRITICAL' : 'WARNING',
              description: `KPI "${kpi}" is ${Math.round(Math.abs(zScore) * 10) / 10} standard deviations away from the historical mean.`
            });
          }
        }
      });
    });

    return anomalies;
  }
};
export default analytics;
