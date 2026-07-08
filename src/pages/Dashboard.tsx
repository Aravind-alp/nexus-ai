import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Cpu, 
  FileSpreadsheet, 
  Activity, 
  Clock, 
  Play, 
  CheckCircle2, 
  AlertCircle,
  TrendingUp,
  ArrowUpRight,
  Upload,
  Sparkles,
  FileJson
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Dataset, Automation, AutomationLog, ActivityLog } from '../types';

interface DashboardProps {
  datasets: Dataset[];
  automations: Automation[];
  logs: AutomationLog[];
  activities: ActivityLog[];
  reportsCount: number;
  onRunWorkflow: (id: string) => void;
  setActiveTab: (tab: string) => void;
  onUploadDataset: (name: string, headers: string[], rows: any[]) => Promise<boolean>;
}

interface UploadedFileInfo {
  name: string;
  size: string;
  rows: number;
  cols: number;
  status: 'success' | 'failed';
}

export default function Dashboard({
  datasets,
  automations,
  logs,
  activities,
  reportsCount,
  onRunWorkflow,
  setActiveTab,
  onUploadDataset
}: DashboardProps) {
  // --- Quick Upload States ---
  const [dragActive, setDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploadedFileInfo, setUploadedFileInfo] = useState<UploadedFileInfo | null>(null);

  // --- AI Insights States ---
  const [selectedInsightId, setSelectedInsightId] = useState<string>('');
  const [insightsMeta, setInsightsMeta] = useState<any | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  // --- Auto-select Latest Dataset for Insights ---
  useEffect(() => {
    if (datasets.length > 0) {
      const exists = datasets.some(d => d.id === selectedInsightId);
      if (!selectedInsightId || !exists) {
        setSelectedInsightId(datasets[datasets.length - 1].id);
      }
    } else {
      setSelectedInsightId('');
      setInsightsMeta(null);
    }
  }, [datasets, selectedInsightId]);

  // --- Fetch Insights Metadata whenever selected dataset changes ---
  useEffect(() => {
    if (selectedInsightId) {
      fetchInsightsMetadata(selectedInsightId);
    } else {
      setInsightsMeta(null);
    }
  }, [selectedInsightId]);

  const fetchInsightsMetadata = async (id: string) => {
    setLoadingInsights(true);
    try {
      const res = await fetch(`/api/datasets/${id}/metadata`);
      if (res.ok) {
        const meta = await res.json();
        setInsightsMeta(meta);
      }
    } catch (err) {
      console.error('Failed to fetch dataset insights metadata:', err);
    } finally {
      setLoadingInsights(false);
    }
  };

  // --- Parsers for CSV, JSON, and XLSX ---
  const parseCSVLine = (line: string) => {
    const result = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(cur.trim().replace(/^"|"$/g, ''));
        cur = '';
      } else {
        cur += char;
      }
    }
    result.push(cur.trim().replace(/^"|"$/g, ''));
    return result;
  };

  const processCSV = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) {
      throw new Error('CSV file must contain a header row and at least one data row.');
    }
    const headers = parseCSVLine(lines[0]);
    const dataRows: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const rowValues = parseCSVLine(lines[i]);
      const rowObj: any = {};
      headers.forEach((header, colIdx) => {
        const val = rowValues[colIdx];
        if (val === undefined || val === '') {
          rowObj[header] = null;
        } else {
          rowObj[header] = isNaN(Number(val)) ? val : Number(val);
        }
      });
      dataRows.push(rowObj);
    }
    return { headers, data: dataRows };
  };

  const processJSON = (text: string) => {
    const obj = JSON.parse(text);
    let rows: any[] = [];
    if (Array.isArray(obj)) {
      rows = obj;
    } else if (obj && typeof obj === 'object') {
      if (Array.isArray(obj.data)) {
        rows = obj.data;
      } else if (Array.isArray(obj.rows)) {
        rows = obj.rows;
      } else {
        rows = [obj];
      }
    } else {
      throw new Error('Invalid JSON format. Expected an array of objects.');
    }
    if (rows.length === 0) {
      throw new Error('JSON dataset contains no records.');
    }
    const headerSet = new Set<string>();
    rows.forEach(row => {
      if (row && typeof row === 'object') {
        Object.keys(row).forEach(key => headerSet.add(key));
      }
    });
    const headers = Array.from(headerSet);
    if (headers.length === 0) {
      throw new Error('No fields found in JSON objects.');
    }
    const dataRows = rows.map(row => {
      const rowObj: any = {};
      headers.forEach(header => {
        const val = row[header];
        rowObj[header] = val === undefined || val === '' ? null : val;
      });
      return rowObj;
    });
    return { headers, data: dataRows };
  };

  const processXLSX = async (file: File) => {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet);
    if (rows.length === 0) {
      throw new Error('Excel sheet contains no records.');
    }
    const headerSet = new Set<string>();
    rows.forEach((row: any) => {
      Object.keys(row).forEach(key => headerSet.add(key));
    });
    const headers = Array.from(headerSet);
    const dataRows = rows.map((row: any) => {
      const rowObj: any = {};
      headers.forEach(header => {
        const val = row[header];
        rowObj[header] = val === undefined || val === '' ? null : val;
      });
      return rowObj;
    });
    return { headers, data: dataRows };
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(15);
    setUploadError('');
    setUploadedFileInfo(null);

    const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    const sizeStr = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` 
      : `${(file.size / 1024).toFixed(1)} KB`;

    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let parsedData: { headers: string[]; data: any[] };

      // Progress Simulation steps
      setUploadProgress(35);
      await new Promise(r => setTimeout(r, 150));

      if (ext === 'csv') {
        const text = await file.text();
        setUploadProgress(55);
        parsedData = processCSV(text);
      } else if (ext === 'json') {
        const text = await file.text();
        setUploadProgress(55);
        parsedData = processJSON(text);
      } else if (ext === 'xlsx' || ext === 'xls') {
        setUploadProgress(50);
        parsedData = await processXLSX(file);
      } else {
        throw new Error('Unsupported format. Please upload a CSV, XLSX, or JSON file.');
      }

      setUploadProgress(75);
      await new Promise(r => setTimeout(r, 120));

      const success = await onUploadDataset(nameWithoutExt, parsedData.headers, parsedData.data);
      if (success) {
        setUploadProgress(100);
        setUploadedFileInfo({
          name: file.name,
          size: sizeStr,
          rows: parsedData.data.length,
          cols: parsedData.headers.length,
          status: 'success'
        });
      } else {
        throw new Error('Server rejected the dataset format payload.');
      }
    } catch (err: any) {
      setUploadProgress(0);
      setUploadError(err.message || 'Error parsing dataset file.');
      setUploadedFileInfo({
        name: file.name,
        size: sizeStr,
        rows: 0,
        cols: 0,
        status: 'failed'
      });
    } finally {
      setIsUploading(false);
    }
  };

  const stats = [
    { label: 'Active Datasets', value: datasets.length, icon: Database, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Active Workflows', value: automations.filter(a => a.active).length, icon: Cpu, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
    { label: 'Reports Generated', value: reportsCount, icon: FileSpreadsheet, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  ];

  // Helper to calculate total missing values
  const getTotalMissingValues = (): number => {
    if (!insightsMeta || !insightsMeta.missingValues) return 0;
    const vals = Object.values(insightsMeta.missingValues) as any[];
    return vals.reduce((a: number, b: any) => a + Number(b), 0);
  };

  // Dynamic Suggestion Next Action Builder
  const getSuggestedAction = () => {
    if (!insightsMeta) return '';
    const missing = getTotalMissingValues();
    if (insightsMeta.duplicatesCount > 0) {
      return "Execute Dataset Optimizer in 'Datasets' tab to eliminate duplicate records.";
    }
    if (missing > 0) {
      return "Optimize column values in 'Datasets' tab to impute missing values.";
    }
    if (insightsMeta.dataQualityScore < 85) {
      return "Trigger a Data Cleaning automation workflow to stabilize column types.";
    }
    return "Ready! Configure an Automation Center workflow or Generate an Executive Report.";
  };

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="p-6 bg-gradient-to-r from-blue-900/40 via-slate-800/40 to-[#1e293b] rounded-2xl border border-blue-500/20 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl -z-10" />
        <div>
          <h2 className="text-xl font-display font-bold text-white tracking-tight">Welcome to Nexus AI</h2>
          <p className="text-xs text-[#94a3b8] mt-1 max-w-xl">
            Execute enterprise data quality checks, query database engines in standard English, and orchestrate fully automated analytical pipelines in seconds.
          </p>
        </div>
        <button 
          onClick={() => setActiveTab('ai-query')}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-blue-500/20 transition-all flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
        >
          Ask AI Agent <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">{stat.label}</span>
                <span className="block text-2xl font-display font-bold text-white mt-1">{stat.value}</span>
              </div>
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <Icon className={`h-5 w-5 ${stat.color}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grid of Cards: Quick Upload & AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Quick Upload Dataset Card */}
        <div className="lg:col-span-2 bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col justify-between min-h-[380px]">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">Quick Upload</h3>
                <p className="text-sm font-display font-bold text-white">Upload New Dataset Registry</p>
              </div>
              <div className="px-2.5 py-1 text-[10px] font-mono font-semibold bg-blue-500/10 text-blue-400 rounded-full border border-blue-500/20">
                Formats: CSV, XLSX, JSON
              </div>
            </div>

            {/* Drag & Drop Canvas */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${
                dragActive
                  ? 'border-blue-500 bg-blue-500/10'
                  : 'border-[#334155] hover:border-[#475569] bg-[#0f172a]/20'
              }`}
            >
              <Upload className="h-8 w-8 text-[#94a3b8] mx-auto mb-2" />
              <p className="text-xs font-semibold text-white">Drag & drop dataset file here</p>
              <p className="text-[10px] text-[#94a3b8] mt-1">Files will be parsed automatically</p>

              <div className="mt-4 flex justify-center items-center gap-2">
                <input
                  type="file"
                  id="dashboard-csv-upload"
                  accept=".csv,.json,.xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <label
                  htmlFor="dashboard-csv-upload"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-lg cursor-pointer transition-all shadow-lg shadow-blue-500/10 flex items-center gap-1.5"
                >
                  {isUploading ? 'Uploading & Parsing...' : 'Upload CSV dataset'}
                </label>
              </div>

              {/* Upload Progress Bar */}
              {isUploading && (
                <div className="mt-4 w-full max-w-xs mx-auto">
                  <div className="flex justify-between items-center text-[10px] text-blue-400 font-mono mb-1">
                    <span>Parsing structured records</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-blue-500 h-1.5 rounded-full transition-all duration-150" 
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Upload Status Details */}
          <div className="mt-4 border-t border-[#334155]/60 pt-3.5">
            {uploadedFileInfo ? (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0f172a]/40 border border-[#334155]/60">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${uploadedFileInfo.status === 'success' ? 'bg-emerald-500/10' : 'bg-rose-500/10'}`}>
                    {uploadedFileInfo.status === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-rose-400" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-white max-w-[200px] truncate">{uploadedFileInfo.name}</p>
                    <p className="text-[10px] text-[#94a3b8] font-mono">
                      {uploadedFileInfo.size} • {uploadedFileInfo.rows} rows • {uploadedFileInfo.cols} columns
                    </p>
                  </div>
                </div>
                <div>
                  <span className={`text-[10px] uppercase font-mono font-bold px-2 py-1 rounded-md border ${
                    uploadedFileInfo.status === 'success' 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  }`}>
                    {uploadedFileInfo.status === 'success' ? 'Processed' : 'Failed'}
                  </span>
                </div>
              </div>
            ) : uploadError ? (
              <div className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/25 flex items-center gap-2.5">
                <AlertCircle className="h-4.5 w-4.5 text-rose-400 shrink-0" />
                <p className="text-xs text-rose-400 font-medium leading-snug">{uploadError}</p>
              </div>
            ) : (
              <p className="text-[11px] text-[#94a3b8] text-center italic">
                No files uploaded in this session. Upload a spreadsheet to view extraction logs.
              </p>
            )}
          </div>
        </div>

        {/* AI Insights Panel Card */}
        <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col justify-between min-h-[380px]">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">AI Insights</h3>
                <p className="text-sm font-display font-bold text-white">Dynamic Dataset Health</p>
              </div>
              <Sparkles className="h-4.5 w-4.5 text-cyan-400 animate-pulse" />
            </div>

            {/* Selector Dropdown if multiple datasets exist */}
            {datasets.length > 0 && (
              <div className="mb-4">
                <select
                  value={selectedInsightId}
                  onChange={(e) => setSelectedInsightId(e.target.value)}
                  className="w-full bg-[#0f172a] text-xs font-semibold text-white border border-[#334155] rounded-xl px-3.5 py-2 focus:outline-none focus:border-cyan-500"
                >
                  {datasets.map(d => (
                    <option key={d.id} value={d.id}>Insights for: {d.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Content View / Empty State */}
            {datasets.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-12 px-4 border border-[#334155]/50 rounded-xl bg-[#0f172a]/10">
                <Database className="h-9 w-9 text-[#475569] mb-3" />
                <h4 className="text-xs font-bold text-[#cbd5e1]">No Active Registries Found</h4>
                <p className="text-[10px] text-[#94a3b8] mt-1.5 max-w-[200px] leading-relaxed">
                  Upload a CSV, Excel, or JSON file to unlock intelligent quality scoring and suggestion diagnostics.
                </p>
              </div>
            ) : loadingInsights ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="h-6 w-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mb-2" />
                <p className="text-[11px] text-[#94a3b8] font-mono">Loading telemetry metrics...</p>
              </div>
            ) : insightsMeta ? (
              <div className="space-y-3">
                {/* Score & Base Metrics Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#0f172a]/30 border border-[#334155]/40 p-3 rounded-xl text-center">
                    <span className="text-[9px] font-mono uppercase tracking-wider text-[#94a3b8]">Quality Score</span>
                    <p className={`text-xl font-mono font-bold mt-0.5 ${
                      insightsMeta.dataQualityScore >= 90 
                        ? 'text-emerald-400' 
                        : insightsMeta.dataQualityScore >= 75 
                        ? 'text-amber-400' 
                        : 'text-rose-400'
                    }`}>
                      {insightsMeta.dataQualityScore}%
                    </p>
                  </div>
                  <div className="bg-[#0f172a]/30 border border-[#334155]/40 p-3 rounded-xl text-center">
                    <span className="text-[9px] font-mono uppercase tracking-wider text-[#94a3b8]">Duplicates</span>
                    <p className={`text-xl font-mono font-bold mt-0.5 ${insightsMeta.duplicatesCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {insightsMeta.duplicatesCount}
                    </p>
                  </div>
                </div>

                {/* Missing & Layout Specs */}
                <div className="p-3.5 bg-[#0f172a]/40 border border-[#334155]/60 rounded-xl space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#94a3b8]">Missing Values:</span>
                    <strong className={`font-mono ${getTotalMissingValues() > 0 ? 'text-amber-400' : 'text-slate-200'}`}>
                      {getTotalMissingValues()} cells
                    </strong>
                  </div>
                  <div className="flex justify-between items-center text-xs border-t border-[#334155]/45 pt-1.5">
                    <span className="text-[#94a3b8]">Total Rows:</span>
                    <strong className="font-mono text-slate-200">{insightsMeta.rowsCount.toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between items-center text-xs border-t border-[#334155]/45 pt-1.5">
                    <span className="text-[#94a3b8]">Total Columns:</span>
                    <strong className="font-mono text-slate-200">{insightsMeta.columnsCount} dimensions</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-16 text-xs text-[#94a3b8]">
                Failed to parse metadata from registry API.
              </div>
            )}
          </div>

          {/* Suggested Next Action Footer */}
          {datasets.length > 0 && insightsMeta && (
            <div className="mt-4 border-t border-cyan-500/20 pt-3.5 bg-cyan-950/20 p-3 rounded-xl border border-cyan-500/10">
              <span className="text-[9px] font-mono uppercase tracking-wider text-cyan-400 font-semibold block mb-0.5">
                Suggested Next Action:
              </span>
              <p className="text-xs text-[#f8fafc] font-medium leading-relaxed">
                {getSuggestedAction()}
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Automations Execution History + Upcoming Workflows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Automations & Trigger Controls */}
        <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col h-full">
          <div className="flex justify-between items-center mb-4 border-b border-[#334155]/60 pb-3">
            <div>
              <h3 className="text-sm font-display font-bold text-white">Active Automation Workflows</h3>
              <p className="text-xs text-[#94a3b8]">Orchestrated background analytics routines</p>
            </div>
            <button 
              onClick={() => setActiveTab('automation')}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
            >
              Configure center
            </button>
          </div>

          <div className="flex-1 space-y-3.5">
            {automations.length === 0 ? (
              <div className="text-center py-8 text-xs text-[#94a3b8]">
                No configured workflows. Create one to enable background operations.
              </div>
            ) : (
              automations.slice(0, 3).map((auto) => (
                <div key={auto.id} className="p-3.5 bg-[#0f172a]/40 border border-[#334155]/60 rounded-xl flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-white leading-tight">{auto.name}</p>
                    <div className="flex items-center gap-2 text-[10px] text-[#94a3b8] font-mono">
                      <span className="px-1.5 py-0.5 bg-[#334155] rounded-md text-[#f8fafc] uppercase tracking-wider">{auto.type}</span>
                      <span>Schedule: {auto.schedule}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-cyan-400" />
                        Next: {auto.nextRun ? new Date(auto.nextRun).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onRunWorkflow(auto.id)}
                    className="p-2 bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white rounded-lg transition-all border border-blue-500/20 cursor-pointer"
                    title="Execute immediately"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Activity & Execution Logs */}
        <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col h-full">
          <div className="flex justify-between items-center mb-4 border-b border-[#334155]/60 pb-3">
            <div>
              <h3 className="text-sm font-display font-bold text-white">Recent Automation Logs</h3>
              <p className="text-xs text-[#94a3b8]">Background system orchestration outputs</p>
            </div>
            <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 text-emerald-400 text-[10px] font-mono rounded-full font-semibold">
              <Activity className="h-3 w-3" /> Live Audit
            </span>
          </div>

          <div className="flex-1 space-y-3 max-h-[220px] overflow-y-auto pr-1">
            {logs.length === 0 ? (
              <div className="text-center py-8 text-xs text-[#94a3b8]">
                No workflow runs recorded yet.
              </div>
            ) : (
              logs.slice(0, 4).map((log) => (
                <div key={log.id} className="flex gap-2.5 text-xs">
                  <div className="mt-0.5">
                    {log.status === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-rose-500" />
                    )}
                  </div>
                  <div className="flex-1 border-b border-[#334155]/40 pb-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-white">{log.automationName}</span>
                      <span className="text-[10px] text-[#94a3b8] font-mono">
                        {new Date(log.executedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94a3b8] leading-snug mt-1">{log.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
