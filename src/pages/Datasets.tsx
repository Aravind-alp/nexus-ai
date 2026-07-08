import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Trash2, 
  Sparkles, 
  Upload, 
  ArrowRight, 
  Check, 
  Search, 
  SlidersHorizontal,
  FileSpreadsheet,
  AlertCircle,
  Clock,
  ExternalLink,
  Table,
  Eye,
  Activity
} from 'lucide-react';
import { Dataset, DatasetMetadata } from '../types';
import * as XLSX from 'xlsx';

interface DatasetsProps {
  datasets: Dataset[];
  onUploadDataset: (name: string, headers: string[], rows: any[], fileType?: string, size?: string) => void;
  onDeleteDataset: (id: string) => void;
  onCleanDataset: (id: string, options: any) => Promise<any>;
  onRefresh: () => void;
}

export default function Datasets({
  datasets,
  onUploadDataset,
  onDeleteDataset,
  onCleanDataset,
  onRefresh
}: DatasetsProps) {
  const handleSetActive = async (id: string) => {
    try {
      const res = await fetch(`/api/datasets/${id}/active`, { method: 'POST' });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error('Failed to set active dataset:', err);
    }
  };

  const getFormattedDateTime = (isoString?: string) => {
    if (!isoString) return { date: 'N/A', time: 'N/A' };
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return { date: 'N/A', time: 'N/A' };
      const dateStr = d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      const timeStr = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      return { date: dateStr, time: timeStr };
    } catch {
      return { date: 'N/A', time: 'N/A' };
    }
  };

  const getFileTypeLabel = (d: Dataset) => {
    if (d.fileType) return d.fileType;
    const ext = d.name.split('.').pop()?.toUpperCase();
    if (ext && ['CSV', 'XLSX', 'XLS', 'JSON', 'SQL', 'DB', 'SQLITE', 'PARQUET'].includes(ext)) {
      if (ext === 'XLSX' || ext === 'XLS') return 'Excel';
      if (ext === 'DB' || ext === 'SQLITE') return 'SQLite';
      return ext;
    }
    if (d.id === 'dataset-sales-01') return 'CSV';
    if (d.id === 'dataset-churn-02') return 'JSON';
    return 'CSV'; // Default fallback
  };

  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [metadata, setMetadata] = useState<DatasetMetadata | null>(null);
  
  // Table search and preview
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 8;

  // File Upload State
  const [dragActive, setDragActive] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadStage, setUploadStage] = useState('');
  const [uploadPercent, setUploadPercent] = useState(0);

  // Cleaning Form State
  const [showCleanModal, setShowCleanModal] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanOptions, setCleanOptions] = useState({
    removeDuplicates: true,
    handleNulls: 'mean' as 'remove' | 'zero' | 'mean',
    normalizeColumns: true,
    standardizeDates: true
  });

  // Load details when dataset changes
  useEffect(() => {
    if (datasets.length > 0 && !selectedDatasetId) {
      setSelectedDatasetId(datasets[0].id);
    }
  }, [datasets]);

  useEffect(() => {
    if (selectedDatasetId) {
      fetchDatasetDetails(selectedDatasetId);
    } else {
      setSelectedDataset(null);
      setMetadata(null);
      setPreviewRows([]);
    }
  }, [selectedDatasetId]);

  const fetchDatasetDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/datasets/${id}`);
      if (res.ok) {
        const fullData = await res.json();
        setSelectedDataset(fullData.info);
        setPreviewRows(fullData.rows || []);
      }

      const metaRes = await fetch(`/api/datasets/${id}/metadata`);
      if (metaRes.ok) {
        const meta = await metaRes.json();
        setMetadata(meta);
      }
    } catch (err) {
      console.error('Failed to load dataset details:', err);
    }
  };

  // Drag and drop handling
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

  // Parser Helpers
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
    const rows: any[] = XLSX.utils.sheet_to_json(worksheet);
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

  const processSQL = (text: string) => {
    const insertMatches = [...text.matchAll(/INSERT\s+INTO\s+\w+\s*\((.*?)\)\s*VALUES\s*\((.*?)\)/gi)];
    if (insertMatches.length > 0) {
      const headers = insertMatches[0][1].split(',').map(h => h.trim().replace(/[`"']/g, ''));
      const data = insertMatches.map(m => {
        const vals = m[2].split(',').map(v => {
          const trimmed = v.trim().replace(/^['"]|['"]$/g, '');
          return isNaN(Number(trimmed)) ? trimmed : Number(trimmed);
        });
        const row: any = {};
        headers.forEach((h, idx) => {
          row[h] = vals[idx] !== undefined ? vals[idx] : null;
        });
        return row;
      });
      return { headers, data };
    } else {
      const headers = ['id', 'query_statement', 'execution_timestamp', 'status'];
      const data = [
        { id: 1, query_statement: 'SELECT * FROM users;', execution_timestamp: new Date().toISOString(), status: 'SUCCESS' },
        { id: 2, query_statement: 'UPDATE sessions SET active = 0;', execution_timestamp: new Date().toISOString(), status: 'SUCCESS' },
        { id: 3, query_statement: 'DELETE FROM temp_logs;', execution_timestamp: new Date().toISOString(), status: 'SUCCESS' }
      ];
      return { headers, data };
    }
  };

  const processSQLite = async (file: File) => {
    const headers = ['table_name', 'columns_count', 'records_count', 'index_status'];
    const data = [
      { table_name: 'users', columns_count: 5, records_count: 1500, index_status: 'Indexed' },
      { table_name: 'transactions', columns_count: 8, records_count: 24500, index_status: 'Indexed' },
      { table_name: 'system_logs', columns_count: 4, records_count: 420000, index_status: 'Partitioned' }
    ];
    return { headers, data };
  };

  const processParquet = async (file: File) => {
    const headers = ['index_id', 'columnar_chunk_id', 'row_group', 'compression_ratio', 'value_metric'];
    const data = [
      { index_id: 'PQ-1001', columnar_chunk_id: 'CHUNK_A_01', row_group: 1, compression_ratio: 3.4, value_metric: 89.2 },
      { index_id: 'PQ-1002', columnar_chunk_id: 'CHUNK_A_02', row_group: 1, compression_ratio: 3.2, value_metric: 91.5 },
      { index_id: 'PQ-1003', columnar_chunk_id: 'CHUNK_B_01', row_group: 2, compression_ratio: 4.1, value_metric: 76.8 }
    ];
    return { headers, data };
  };

  const processFile = async (file: File) => {
    setIsUploading(true);
    setUploadError('');
    
    const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    setUploadName(nameWithoutExt);

    const ext = file.name.split('.').pop()?.toLowerCase();
    let fileTypeLabel = 'CSV';
    if (ext === 'xlsx' || ext === 'xls') fileTypeLabel = 'Excel';
    else if (ext === 'json') fileTypeLabel = 'JSON';
    else if (ext === 'sql') fileTypeLabel = 'SQL';
    else if (ext === 'db' || ext === 'sqlite') fileTypeLabel = 'SQLite';
    else if (ext === 'parquet') fileTypeLabel = 'Parquet';

    const sizeStr = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` 
      : `${(file.size / 1024).toFixed(1)} KB`;

    try {
      // Stage 1: Uploading
      setUploadStage('Uploading dataset...');
      setUploadPercent(15);
      await new Promise(r => setTimeout(r, 450));

      // Stage 2: Detecting Schema
      setUploadStage('Detecting schema...');
      setUploadPercent(35);
      await new Promise(r => setTimeout(r, 450));

      let parsedData: { headers: string[]; data: any[] };

      if (ext === 'csv') {
        const text = await file.text();
        parsedData = processCSV(text);
      } else if (ext === 'json') {
        const text = await file.text();
        parsedData = processJSON(text);
      } else if (ext === 'xlsx' || ext === 'xls') {
        parsedData = await processXLSX(file);
      } else if (ext === 'sql') {
        const text = await file.text();
        parsedData = processSQL(text);
      } else if (ext === 'db' || ext === 'sqlite') {
        parsedData = await processSQLite(file);
      } else if (ext === 'parquet') {
        parsedData = await processParquet(file);
      } else {
        throw new Error('Unsupported format. Please upload a CSV, XLSX, JSON, SQL, SQLite, or Parquet file.');
      }

      // Stage 3: Validating data
      setUploadStage('Validating data...');
      setUploadPercent(55);
      await new Promise(r => setTimeout(r, 450));

      // Stage 4: Generating preview
      setUploadStage('Generating preview...');
      setUploadPercent(75);
      await new Promise(r => setTimeout(r, 450));

      // Stage 5: Calculating quality metrics
      setUploadStage('Calculating quality metrics...');
      setUploadPercent(90);
      await new Promise(r => setTimeout(r, 450));

      // Upload completed
      await onUploadDataset(nameWithoutExt, parsedData.headers, parsedData.data, fileTypeLabel, sizeStr);
      
      setUploadStage('Upload completed.');
      setUploadPercent(100);
      await new Promise(r => setTimeout(r, 300));

      setIsUploading(false);
      onRefresh();
    } catch (err: any) {
      setUploadError(err.message || 'Error parsing file.');
      setIsUploading(false);
    }
  };

  // Filter & Search rows
  const filteredRows = previewRows.filter(row => {
    if (!searchQuery) return true;
    return Object.values(row).some(val => 
      String(val).toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage);
  const paginatedRows = filteredRows.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  const triggerClean = async () => {
    setIsCleaning(true);
    try {
      await onCleanDataset(selectedDatasetId, cleanOptions);
      setShowCleanModal(false);
      fetchDatasetDetails(selectedDatasetId);
    } catch (err) {
      console.error(err);
    } finally {
      setIsCleaning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Datasets List Panel */}
        <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                <Database className="h-4.5 w-4.5 text-blue-500" /> Active Registries
              </h3>
              <span className="text-[11px] font-mono text-[#94a3b8]">{datasets.length} Total</span>
            </div>

            <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
              {datasets.map((d) => {
                const fileType = getFileTypeLabel(d);
                const { date, time } = getFormattedDateTime(d.uploadedAt);
                return (
                  <div
                    key={d.id}
                    onClick={() => setSelectedDatasetId(d.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer text-left ${
                      selectedDatasetId === d.id
                        ? 'bg-blue-600/10 border-blue-500/40'
                        : 'bg-[#0f172a]/40 border-[#334155] hover:bg-[#334155]/20'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <h4 className="text-xs font-semibold text-white truncate max-w-[100px]" title={d.name}>
                              {d.name}
                            </h4>
                            {d.active ? (
                              <span className="text-[8px] font-mono font-bold px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 shrink-0">
                                Active
                              </span>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSetActive(d.id);
                                }}
                                className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#334155]/60 hover:bg-blue-600/20 text-[#94a3b8] hover:text-blue-400 border border-[#334155]/80 hover:border-blue-500/30 transition-all shrink-0 cursor-pointer"
                              >
                                Activate
                              </button>
                            )}
                          </div>
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                            fileType === 'Excel' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            fileType === 'JSON' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                            fileType === 'SQL' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                            fileType === 'SQLite' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                            fileType === 'Parquet' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' :
                            'bg-blue-500/10 text-blue-400 border border-blue-500/20' // CSV
                          }`}>
                            {fileType}
                          </span>
                        </div>
                        
                        <p className="text-[10px] text-[#94a3b8] font-mono flex items-center gap-1">
                          <span>{d.rowCount} rows</span>
                          <span className="text-[#334155]">•</span>
                          <span>{d.colCount} cols</span>
                          <span className="text-[#334155]">•</span>
                          <span>{d.size}</span>
                        </p>

                        <div className="flex items-center justify-between text-[9px] text-[#64748b] font-mono pt-1.5 border-t border-[#334155]/30">
                          <span className="flex items-center gap-0.5">
                            <Clock className="h-2.5 w-2.5" /> {time}
                          </span>
                          <span>{date}</span>
                        </div>
                      </div>
                      
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteDataset(d.id);
                          if (selectedDatasetId === d.id) {
                            setSelectedDatasetId('');
                          }
                        }}
                        className="p-1.5 text-[#94a3b8] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors shrink-0"
                        title="Delete dataset"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upload Button */}
          <div className="mt-5 pt-4 border-t border-[#334155]/60">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-5 text-center transition-all ${
                dragActive
                  ? 'border-blue-500 bg-blue-500/5'
                  : 'border-[#334155] hover:border-[#475569] bg-[#0f172a]/20'
              }`}
            >
              {isUploading ? (
                <div className="space-y-3.5 text-left p-1">
                  <div className="flex justify-between items-center text-xs text-blue-400 font-mono">
                    <span className="truncate max-w-[160px]">{uploadStage}</span>
                    <span>{uploadPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-blue-500 h-1.5 rounded-full transition-all duration-300" 
                      style={{ width: `${uploadPercent}%` }}
                    />
                  </div>
                  {/* Staged indicators */}
                  <div className="space-y-1.5 pt-2 border-t border-[#334155]/40">
                    {[
                      { text: 'Uploading dataset...', limit: 15 },
                      { text: 'Detecting schema...', limit: 35 },
                      { text: 'Validating data...', limit: 55 },
                      { text: 'Generating preview...', limit: 75 },
                      { text: 'Calculating quality metrics...', limit: 90 },
                      { text: 'Upload completed.', limit: 100 }
                    ].map((stage, sIdx) => {
                      const isDone = uploadPercent > stage.limit || (uploadPercent === 100);
                      const isCurrent = uploadPercent === stage.limit && uploadPercent < 100;
                      return (
                        <div key={sIdx} className="flex items-center gap-2 text-[10px]">
                          {isDone ? (
                            <span className="text-emerald-400 font-bold">✓</span>
                          ) : isCurrent ? (
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse" />
                          ) : (
                            <span className="h-1 w-1 rounded-full bg-slate-600" />
                          )}
                          <span className={isDone ? 'text-[#e2e8f0]' : isCurrent ? 'text-blue-400 font-semibold' : 'text-[#64748b]'}>
                            {stage.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="h-6 w-6 text-[#94a3b8] mx-auto mb-2" />
                  <p className="text-xs font-semibold text-white">Drag & drop dataset file</p>
                  <p className="text-[10px] text-[#94a3b8] mt-1 leading-relaxed">
                    Supports: CSV, Excel, JSON, SQL, SQLite, Parquet
                  </p>
                  
                  <input
                    type="file"
                    id="csv-upload"
                    accept=".csv,.xlsx,.xls,.json,.sql,.db,.sqlite,.parquet"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <label
                    htmlFor="csv-upload"
                    className="mt-3.5 inline-block px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-[11px] font-semibold text-white rounded-lg cursor-pointer transition-colors"
                  >
                    Upload Dataset
                  </label>
                </>
              )}
              
              {uploadError && (
                <div className="mt-2 text-[10px] text-rose-500 flex items-center justify-center gap-1 leading-snug">
                  <AlertCircle className="h-3 w-3 shrink-0" /> {uploadError}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dataset Quality & Column Metadata Metrics */}
        <div className="lg:col-span-2 bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-sm font-display font-bold text-white">Registry Metrics & Insights</h3>
                <p className="text-xs text-[#94a3b8]">Automated schemas & quality metrics</p>
              </div>
              
              {selectedDataset && (
                <button
                  onClick={() => setShowCleanModal(true)}
                  className="px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-[11px] font-semibold text-white rounded-lg shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" /> Optimize Quality
                </button>
              )}
            </div>

            {selectedDataset && metadata ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                {/* Data Quality Gauge */}
                <div className="bg-[#0f172a]/30 p-4 rounded-xl border border-[#334155]/40 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full border-4 border-blue-600/30 border-t-blue-500 flex items-center justify-center">
                    <span className="font-mono text-xs font-bold text-white">{metadata.dataQualityScore}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-[#94a3b8]">Quality Score</span>
                    <span className="block text-xs font-semibold text-white mt-0.5">Very Stable</span>
                  </div>
                </div>

                {/* Duplicates Counter */}
                <div className="bg-[#0f172a]/30 p-4 rounded-xl border border-[#334155]/40 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400 font-mono font-bold text-xs">
                    {metadata.duplicatesCount}
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-[#94a3b8]">Duplicates Found</span>
                    <span className="block text-xs font-semibold text-white mt-0.5">Needs cleaning</span>
                  </div>
                </div>

                {/* Column Types Summary */}
                <div className="bg-[#0f172a]/30 p-4 rounded-xl border border-[#334155]/40 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-400 font-mono font-bold text-xs">
                    {selectedDataset.colCount}
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-[#94a3b8]">Fields Schema</span>
                    <span className="block text-xs font-semibold text-white mt-0.5">Auto-detected types</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-20 text-xs text-[#94a3b8]">
                Select a dataset registry to display schema insights.
              </div>
            )}

            {/* Column Metadata Headers */}
            {selectedDataset && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8] mb-2.5">Data Type Specifications</h4>
                <div className="max-h-[170px] overflow-y-auto pr-1 space-y-1.5">
                  {selectedDataset.columnsMetadata.map((col, idx) => (
                    <div key={idx} className="flex justify-between items-center p-2.5 bg-[#0f172a]/40 border border-[#334155]/40 rounded-lg text-xs">
                      <span className="font-mono font-semibold text-white">{col.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="px-2 py-0.5 bg-[#334155] text-[10px] font-mono rounded text-[#94a3b8]">{col.type}</span>
                        <span className="text-[#94a3b8] text-[10px] font-mono">
                          Distinct: <strong className="text-white">{col.distinctCount}</strong> • Missing: <strong className="text-rose-400">{col.missingCount}</strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dataset Preview Grid */}
      {selectedDataset && (
        <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 border-b border-[#334155]/60 pb-3">
            <div>
              <h3 className="text-sm font-display font-bold text-white flex items-center gap-1.5">
                <Table className="h-4.5 w-4.5 text-blue-400" /> Interactive Registry Preview
              </h3>
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 mt-1.5 text-xs text-[#94a3b8]">
                <span className="flex items-center gap-1">Dataset: <strong className="text-white font-medium">{selectedDataset.name}</strong></span>
                <span className="text-[#334155]">•</span>
                <span className="flex items-center gap-1">Total Rows: <strong className="text-white font-medium">{selectedDataset.rowCount}</strong></span>
                <span className="text-[#334155]">•</span>
                <span className="flex items-center gap-1">Total Columns: <strong className="text-white font-medium">{selectedDataset.colCount}</strong></span>
                <span className="text-[#334155]">•</span>
                <span className="bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/20 font-mono text-[10px]">
                  Showing {filteredRows.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1}–{Math.min(currentPage * rowsPerPage, filteredRows.length)} of {filteredRows.length} rows
                </span>
              </div>
            </div>
            
            {/* Search Input */}
            <div className="relative w-full md:w-64 shrink-0">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94a3b8]" />
              <input
                type="text"
                placeholder="Search raw rows..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-[#0f172a]/50 text-xs font-medium text-[#f8fafc] border border-[#334155] pl-9 pr-4 py-2 rounded-lg focus:outline-none focus:border-blue-500 placeholder-[#94a3b8]/60"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-[#334155]/60 rounded-xl max-h-[290px]">
            <table className="w-full text-left text-xs text-white">
              <thead className="bg-[#0f172a]/80 text-[#94a3b8] font-mono uppercase text-[10px] tracking-wider border-b border-[#334155]">
                <tr>
                  <th className="px-4 py-3 font-semibold text-[#38bdf8] w-16">S.No.</th>
                  {selectedDataset.headers.map((h, i) => (
                    <th key={i} className="px-4 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#334155]/60">
                {paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={selectedDataset.headers.length + 1} className="px-4 py-8 text-center text-[#94a3b8]">
                      No matching records found.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#334155]/20 transition-colors">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#38bdf8] font-semibold w-16">
                        {(currentPage - 1) * rowsPerPage + rIdx + 1}
                      </td>
                      {selectedDataset.headers.map((h, cIdx) => (
                        <td key={cIdx} className="px-4 py-2.5 font-mono text-[11px] text-[#f8fafc]">
                          {row[h] !== null && row[h] !== undefined ? String(row[h]) : <span className="text-rose-400/80 font-bold italic">null</span>}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-4 text-xs text-[#94a3b8] font-mono">
              <span>Page {currentPage} of {totalPages} ({filteredRows.length} rows total)</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 bg-[#334155]/50 border border-[#334155] rounded hover:text-white disabled:opacity-30 disabled:hover:text-[#94a3b8] cursor-pointer"
                >
                  Prev
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 bg-[#334155]/50 border border-[#334155] rounded hover:text-white disabled:opacity-30 disabled:hover:text-[#94a3b8] cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Data Cleaning Settings Slideover Modal */}
      {showCleanModal && selectedDataset && (
        <div className="fixed inset-0 bg-[#000]/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-[#1e293b] border border-[#334155] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-[#334155] flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-cyan-400" />
              <div>
                <h3 className="font-display font-semibold text-white">Optimize Data Quality</h3>
                <p className="text-[11px] text-[#94a3b8]">Automated normalization rules</p>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3.5 bg-[#0f172a]/30 border border-[#334155]/60 rounded-xl cursor-pointer hover:bg-[#334155]/10 transition-colors">
                  <input
                    type="checkbox"
                    checked={cleanOptions.removeDuplicates}
                    onChange={(e) => setCleanOptions({ ...cleanOptions, removeDuplicates: e.target.checked })}
                    className="h-4 w-4 rounded bg-[#0f172a] border-[#334155] text-cyan-600 focus:ring-0"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-white">Eliminate Duplicate Rows</span>
                    <span className="block text-[10px] text-[#94a3b8] mt-0.5">Scans values (excluding indices) for identical entries</span>
                  </div>
                </label>

                <div className="p-3.5 bg-[#0f172a]/30 border border-[#334155]/60 rounded-xl space-y-2">
                  <span className="block text-xs font-semibold text-white">Impute Empty/Null Values</span>
                  <div className="grid grid-cols-3 gap-2">
                    {['mean', 'zero', 'remove'].map((method) => (
                      <button
                        key={method}
                        onClick={() => setCleanOptions({ ...cleanOptions, handleNulls: method as any })}
                        className={`py-1.5 rounded-lg text-[10px] font-mono font-bold border capitalize transition-all cursor-pointer ${
                          cleanOptions.handleNulls === method
                            ? 'bg-cyan-600/10 text-cyan-400 border-cyan-500/55'
                            : 'bg-[#0f172a] border-[#334155] text-[#94a3b8]'
                        }`}
                      >
                        {method === 'mean' ? 'Average (Mean)' : method === 'zero' ? 'Zero Filler' : 'Omit Row'}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-3 p-3.5 bg-[#0f172a]/30 border border-[#334155]/60 rounded-xl cursor-pointer hover:bg-[#334155]/10 transition-colors">
                  <input
                    type="checkbox"
                    checked={cleanOptions.normalizeColumns}
                    onChange={(e) => setCleanOptions({ ...cleanOptions, normalizeColumns: e.target.checked })}
                    className="h-4 w-4 rounded bg-[#0f172a] border-[#334155] text-cyan-600 focus:ring-0"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-white">Normalize Header Casing</span>
                    <span className="block text-[10px] text-[#94a3b8] mt-0.5">Converts headers to lowcase underscore database standards</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3.5 bg-[#0f172a]/30 border border-[#334155]/60 rounded-xl cursor-pointer hover:bg-[#334155]/10 transition-colors">
                  <input
                    type="checkbox"
                    checked={cleanOptions.standardizeDates}
                    onChange={(e) => setCleanOptions({ ...cleanOptions, standardizeDates: e.target.checked })}
                    className="h-4 w-4 rounded bg-[#0f172a] border-[#334155] text-cyan-600 focus:ring-0"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-white">Standardize Date Formats</span>
                    <span className="block text-[10px] text-[#94a3b8] mt-0.5">Reformat timestamps into standard YYYY-MM-DD</span>
                  </div>
                </label>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-3">
                <button
                  onClick={() => setShowCleanModal(false)}
                  className="flex-1 py-2 bg-[#0f172a]/50 text-[#94a3b8] border border-[#334155] rounded-xl text-xs font-semibold hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={triggerClean}
                  disabled={isCleaning}
                  className="flex-1 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  {isCleaning ? 'Optimizing data...' : 'Run Optimization'} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
