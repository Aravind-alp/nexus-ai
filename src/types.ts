export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: string;
}

export interface ColumnMetadata {
  name: string;
  type: 'number' | 'string' | 'boolean' | 'date' | 'unknown';
  sampleValues: any[];
  missingCount: number;
  distinctCount: number;
}

export interface Dataset {
  id: string;
  name: string;
  rowCount: number;
  colCount: number;
  uploadedAt: string;
  size: string;
  headers: string[];
  columnsMetadata: ColumnMetadata[];
  // We keep actual data row array on the server, but serve a preview or Paginated rows
  data?: any[]; 
  fileType?: string;
  active?: boolean;
}

export interface DatasetMetadata {
  id: string;
  datasetId: string;
  columnTypes: Record<string, 'number' | 'string' | 'boolean' | 'date' | 'unknown'>;
  missingValues: Record<string, number>;
  duplicatesCount: number;
  dataQualityScore: number;
  columnsCount: number;
  rowsCount: number;
}

export interface Analysis {
  id: string;
  datasetId: string;
  query: string;
  sqlQuery: string;
  explanation: string;
  resultData: any[];
  chartConfig?: {
    type: 'bar' | 'line' | 'pie' | 'area' | 'scatter';
    xAxis: string;
    yAxis: string;
  };
  confidenceScore: number;
  status?: 'success' | 'partial' | 'no_records' | 'error';
  dataframeCode?: string;
  analysisDetails?: {
    summary: string;
    keyFindings: string[];
    patterns: string[];
    outliers: string[];
    businessInsights: string[];
    nextSteps: string[];
  };
  recommendation?: string;
  createdAt: string;
}

export interface Automation {
  id: string;
  name: string;
  datasetId: string;
  type: 'clean' | 'report' | 'anomaly';
  schedule: 'daily' | 'weekly' | 'monthly' | 'on_upload';
  active: boolean;
  lastRun?: string;
  nextRun?: string;
  config: {
    targetEmail?: string;
    cleanOptions?: {
      removeDuplicates: boolean;
      handleNulls: 'remove' | 'zero' | 'mean';
      normalizeColumns: boolean;
      standardizeDates: boolean;
    };
    anomalyKpis?: string[];
  };
  createdAt: string;
}

export interface AutomationLog {
  id: string;
  automationId: string;
  automationName: string;
  status: 'success' | 'failed' | 'running';
  message: string;
  executedAt: string;
  output?: any;
}

export interface Report {
  id: string;
  name: string;
  datasetId: string;
  datasetName: string;
  summary: string;
  insights: string[];
  recommendations: string[];
  metrics: Record<string, number | string>;
  createdAt: string;
  reportType?: 'executive' | 'quality' | 'visuals' | 'automation' | 'complete';
  format?: 'pdf' | 'excel' | 'both';
  sections?: string[];
  fileSize?: string;
  pageCount?: number;
  sheetCount?: number;
  version?: number;
  status?: string;
  datasetStats?: any;
  chartData?: any;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  details: string;
  userEmail: string;
  createdAt: string;
}
