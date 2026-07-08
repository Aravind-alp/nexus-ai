import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Settings, 
  Download, 
  Maximize2, 
  Filter, 
  HelpCircle,
  TrendingUp,
  LineChart as LineIcon,
  PieChart as PieIcon,
  AreaChart as AreaIcon,
  ScatterChart as ScatterIcon,
  FileSpreadsheet,
  Sparkles,
  Trash2,
  Plus,
  ArrowUpDown,
  FileText,
  Image,
  Code,
  Layers,
  AlertCircle,
  Eye,
  RefreshCw
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from 'recharts';
import * as XLSX from 'xlsx';
import { Dataset } from '../types';
import EmptyDatasetState from '../components/EmptyDatasetState';

interface VisualAnalyticsProps {
  datasets: Dataset[];
  onRedirect: () => void;
}

interface ChartFilter {
  column: string;
  type: string;
  operator: '=' | '!=' | '>' | '<' | 'contains';
  value: string;
}

// Custom BoxPlot Visualizer React component
function BoxPlotVisualizer({ data, yAxisKey, xAxisKey }: { data: any[]; yAxisKey: string; xAxisKey: string }) {
  const [hoveredBox, setHoveredBox] = useState<any | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-[#94a3b8]">
        No boxplot data available. Ensure you have grouped numeric data.
      </div>
    );
  }

  // Find overall min and max for scaling
  const allValues = data.flatMap(d => [d.min, d.max]).filter(v => typeof v === 'number' && !isNaN(v));
  if (allValues.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-[#94a3b8]">
        No statistical boxplot ranges can be computed from these field values.
      </div>
    );
  }

  const overallMin = Math.min(...allValues);
  const overallMax = Math.max(...allValues);
  const range = (overallMax - overallMin) || 1;
  const padding = range * 0.1;
  const minScale = overallMin - padding;
  const maxScale = overallMax + padding;
  const scaleRange = maxScale - minScale;

  return (
    <div className="relative w-full h-full flex flex-col justify-between" id="boxplot-stage">
      <div className="flex-1 min-h-[200px] relative flex">
        {/* Y Axis labels on the left */}
        <div className="w-14 flex flex-col justify-between text-[10px] font-mono text-[#94a3b8] pr-2 border-r border-[#334155]/60 pb-6 pt-2">
          <span>{maxScale.toFixed(1)}</span>
          <span>{((maxScale + minScale) / 2).toFixed(1)}</span>
          <span>{minScale.toFixed(1)}</span>
        </div>

        {/* Boxplots drawing container */}
        <div className="flex-1 flex justify-around items-end px-4 pb-6 pt-2 relative overflow-x-auto">
          {data.map((item, idx) => {
            // Map values to percent from bottom
            const getPct = (val: number) => ((val - minScale) / scaleRange) * 100;
            const minPct = getPct(item.min);
            const q1Pct = getPct(item.q1);
            const medPct = getPct(item.median);
            const q3Pct = getPct(item.q3);
            const maxPct = getPct(item.max);

            return (
              <div 
                key={idx} 
                className="flex flex-col items-center group relative h-full w-full max-w-[60px]"
                onMouseEnter={() => setHoveredBox(item)}
                onMouseLeave={() => setHoveredBox(null)}
              >
                {/* The drawing canvas */}
                <div className="relative w-full flex-1">
                  {/* Whisker line from min to max */}
                  <div 
                    className="absolute w-0.5 bg-blue-500/60 left-1/2 -translate-x-1/2"
                    style={{ bottom: `${minPct}%`, top: `${100 - maxPct}%` }}
                  />
                  {/* Min end-cap tick */}
                  <div 
                    className="absolute h-0.5 w-3 bg-blue-400 left-1/2 -translate-x-1/2"
                    style={{ bottom: `${minPct}%` }}
                  />
                  {/* Max end-cap tick */}
                  <div 
                    className="absolute h-0.5 w-3 bg-blue-400 left-1/2 -translate-x-1/2"
                    style={{ bottom: `${maxPct}%` }}
                  />
                  {/* The Box from q1 to q3 */}
                  <div 
                    className="absolute w-6 bg-blue-500/20 border border-blue-400 group-hover:bg-blue-500/40 group-hover:border-blue-300 transition-colors left-1/2 -translate-x-1/2 rounded-sm cursor-pointer shadow-md"
                    style={{ bottom: `${q1Pct}%`, top: `${100 - q3Pct}%` }}
                  />
                  {/* Median Line */}
                  <div 
                    className="absolute h-0.5 w-6 bg-cyan-400 left-1/2 -translate-x-1/2 z-10"
                    style={{ bottom: `${medPct}%` }}
                  />
                </div>

                {/* X Axis label */}
                <span className="absolute bottom-[-20px] text-[9px] font-mono text-[#94a3b8] truncate max-w-full block px-0.5">
                  {item.category}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tooltip display */}
      <div className="h-8 border-t border-[#334155]/40 mt-3 pt-1.5 flex items-center justify-center text-[10px] font-mono bg-[#0f172a]/20 rounded-lg">
        {hoveredBox ? (
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-white justify-center">
            <span>Group: <strong className="text-blue-400">{hoveredBox.category}</strong></span>
            <span>Max: <strong className="text-emerald-400">{hoveredBox.max.toFixed(1)}</strong></span>
            <span>Q3: <strong className="text-indigo-400">{hoveredBox.q3.toFixed(1)}</strong></span>
            <span>Median: <strong className="text-cyan-400">{hoveredBox.median.toFixed(1)}</strong></span>
            <span>Q1: <strong className="text-indigo-400">{hoveredBox.q1.toFixed(1)}</strong></span>
            <span>Min: <strong className="text-rose-400">{hoveredBox.min.toFixed(1)}</strong></span>
            <span>N: <strong className="text-gray-400">{hoveredBox.count}</strong></span>
          </div>
        ) : (
          <span className="text-[10px] text-[#64748b]">Hover over a boxplot column to view range parameters.</span>
        )}
      </div>
    </div>
  );
}

export default function VisualAnalytics({ datasets, onRedirect }: VisualAnalyticsProps) {
  const activeDataset = datasets.find(d => d.active);
  const activeDatasetId = activeDataset ? activeDataset.id : '';

  const [datasetRows, setDatasetRows] = useState<any[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);

  // Configuration States
  const [chartType, setChartType] = useState<'bar' | 'line' | 'area' | 'pie' | 'scatter' | 'histogram' | 'boxplot'>('bar');
  const [xAxisKey, setXAxisKey] = useState<string>('');
  const [yAxisKey, setYAxisKey] = useState<string>('');
  const [aggregateMode, setAggregateMode] = useState<'raw' | 'sum' | 'mean' | 'count' | 'min' | 'max' | 'median' | 'distinct'>('raw');
  const [sortBy, setSortBy] = useState<'alpha-asc' | 'alpha-desc' | 'val-asc' | 'val-desc'>('alpha-asc');

  // Filter Panel States
  const [activeFilters, setActiveFilters] = useState<ChartFilter[]>([]);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState<boolean>(false);
  const [newFilterCol, setNewFilterCol] = useState<string>('');
  const [newFilterOp, setNewFilterOp] = useState<'=' | '!=' | '>' | '<' | 'contains'>('=');
  const [newFilterVal, setNewFilterVal] = useState<string>('');

  // Export State
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  // AI & Recommendation States
  const [aiQuery, setAiQuery] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiReason, setAiReason] = useState<string>('');
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recsLoading, setRecsLoading] = useState<boolean>(false);
  const [aiInsights, setAiInsights] = useState<string[]>([]);
  const [insightsLoading, setInsightsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (activeDatasetId) {
      fetchRows(activeDatasetId);
    }
  }, [activeDatasetId]);

  // Fetch Suggestions once a dataset is loaded
  useEffect(() => {
    if (selectedDataset) {
      fetchRecommendations(selectedDataset.id);
    }
  }, [selectedDataset?.id]);

  const fetchRows = async (id: string) => {
    try {
      const res = await fetch(`/api/datasets/${id}`);
      if (res.ok) {
        const full = await res.json();
        setSelectedDataset(full.info);
        setDatasetRows(full.rows || []);
        
        // Auto select best default columns
        const numericCols = full.info.columnsMetadata.filter((c: any) => c.type === 'number').map((c: any) => c.name);
        const categoricalCols = full.info.columnsMetadata.filter((c: any) => c.type === 'string' || c.type === 'date').map((c: any) => c.name);

        if (categoricalCols.length > 0) setXAxisKey(categoricalCols[0]);
        else if (full.info.headers.length > 0) setXAxisKey(full.info.headers[0]);

        if (numericCols.length > 0) setYAxisKey(numericCols[0]);
        else if (full.info.headers.length > 1) setYAxisKey(full.info.headers[1]);
      }
    } catch (err) {
      console.error('Failed to load chart dataset:', err);
    }
  };

  const fetchRecommendations = async (datasetId: string) => {
    setRecsLoading(true);
    try {
      const res = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasetId })
      });
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data || []);
      }
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
    } finally {
      setRecsLoading(false);
    }
  };

  const getFilteredRows = () => {
    if (activeFilters.length === 0) return datasetRows;
    return datasetRows.filter(row => {
      for (const f of activeFilters) {
        const val = row[f.column];
        if (val === undefined || val === null) return false;
        
        const rowValStr = String(val).toLowerCase();
        const filterValStr = f.value.toLowerCase();
        
        if (f.type === 'number') {
          const rowValNum = Number(val);
          const filterValNum = Number(f.value);
          if (isNaN(rowValNum) || isNaN(filterValNum)) continue;
          if (f.operator === '>') {
            if (!(rowValNum > filterValNum)) return false;
          } else if (f.operator === '<') {
            if (!(rowValNum < filterValNum)) return false;
          } else if (f.operator === '=') {
            if (rowValNum !== filterValNum) return false;
          } else if (f.operator === '!=') {
            if (rowValNum === filterValNum) return false;
          }
        } else {
          // String, Date, Boolean
          if (f.operator === 'contains') {
            if (!rowValStr.includes(filterValStr)) return false;
          } else if (f.operator === '=') {
            if (rowValStr !== filterValStr) return false;
          } else if (f.operator === '!=') {
            if (rowValStr === filterValStr) return false;
          }
        }
      }
      return true;
    });
  };

  // Run aggregation algorithms
  const getProcessedData = () => {
    if (!xAxisKey || !yAxisKey || datasetRows.length === 0) return [];
    
    const filtered = getFilteredRows();

    // 1. Histogram computation
    if (chartType === 'histogram') {
      const xVals = filtered.map(row => Number(row[xAxisKey])).filter(v => !isNaN(v));
      if (xVals.length === 0) return [];
      const minVal = Math.min(...xVals);
      const maxVal = Math.max(...xVals);
      const binCount = 10;
      const binSize = (maxVal - minVal) / binCount || 1;
      
      const bins = Array.from({ length: binCount }, (_, i) => {
        const start = minVal + i * binSize;
        const end = start + binSize;
        return {
          start,
          end,
          label: `${start.toFixed(1)} - ${end.toFixed(1)}`,
          count: 0
        };
      });

      xVals.forEach(val => {
        let binIdx = Math.floor((val - minVal) / binSize);
        if (binIdx >= binCount) binIdx = binCount - 1;
        if (binIdx < 0) binIdx = 0;
        bins[binIdx].count++;
      });

      return bins.map(b => ({
        [xAxisKey]: b.label,
        'Frequency': b.count
      }));
    }

    // 2. Box Plot statistical metrics computation
    if (chartType === 'boxplot') {
      const groups: Record<string, number[]> = {};
      filtered.forEach(row => {
        const xVal = String(row[xAxisKey] || 'N/A');
        const yVal = Number(row[yAxisKey]);
        if (!isNaN(yVal)) {
          if (!groups[xVal]) groups[xVal] = [];
          groups[xVal].push(yVal);
        }
      });

      const res = Object.keys(groups).map(key => {
        const vals = groups[key].sort((a, b) => a - b);
        if (vals.length === 0) return null;
        
        const getPercentile = (p: number) => {
          const idx = (vals.length - 1) * p;
          const base = Math.floor(idx);
          const rest = idx - base;
          if (vals[base + 1] !== undefined) {
            return vals[base] + rest * (vals[base + 1] - vals[base]);
          } else {
            return vals[base];
          }
        };

        return {
          category: key,
          min: vals[0],
          q1: getPercentile(0.25),
          median: getPercentile(0.50),
          q3: getPercentile(0.75),
          max: vals[vals.length - 1],
          mean: vals.reduce((a, b) => a + b, 0) / vals.length,
          count: vals.length
        };
      }).filter(Boolean) as any[];

      if (sortBy === 'alpha-asc') {
        res.sort((a, b) => String(a.category).localeCompare(String(b.category), undefined, { numeric: true }));
      } else if (sortBy === 'alpha-desc') {
        res.sort((a, b) => String(b.category).localeCompare(String(a.category), undefined, { numeric: true }));
      } else if (sortBy === 'val-asc') {
        res.sort((a, b) => Number(a.median || 0) - Number(b.median || 0));
      } else if (sortBy === 'val-desc') {
        res.sort((a, b) => Number(b.median || 0) - Number(a.median || 0));
      }
      return res;
    }

    // 3. Raw records
    if (aggregateMode === 'raw') {
      const res = [...filtered].slice(0, 15);
      if (sortBy === 'alpha-asc') {
        res.sort((a, b) => String(a[xAxisKey]).localeCompare(String(b[xAxisKey]), undefined, { numeric: true }));
      } else if (sortBy === 'alpha-desc') {
        res.sort((a, b) => String(b[xAxisKey]).localeCompare(String(a[xAxisKey]), undefined, { numeric: true }));
      } else if (sortBy === 'val-asc') {
        res.sort((a, b) => Number(a[yAxisKey] || 0) - Number(b[yAxisKey] || 0));
      } else if (sortBy === 'val-desc') {
        res.sort((a, b) => Number(b[yAxisKey] || 0) - Number(a[yAxisKey] || 0));
      }
      return res;
    }

    // 4. Standard Aggregations (Sum, Mean, Count, Min, Max, Median, Distinct)
    const groups: Record<string, number[]> = {};
    const groupsRaw: Record<string, any[]> = {};
    filtered.forEach(row => {
      const xVal = String(row[xAxisKey] || 'N/A');
      const yValRaw = row[yAxisKey];
      const yVal = Number(yValRaw || 0);
      if (!groups[xVal]) groups[xVal] = [];
      groups[xVal].push(yVal);
      if (!groupsRaw[xVal]) groupsRaw[xVal] = [];
      groupsRaw[xVal].push(yValRaw);
    });

    const res = Object.keys(groups).map(key => {
      const vals = groups[key];
      const rawVals = groupsRaw[key];
      let value = 0;
      if (aggregateMode === 'sum') {
        value = Math.round(vals.reduce((a, b) => a + b, 0));
      } else if (aggregateMode === 'mean') {
        value = Math.round((vals.reduce((a, b) => a + b, 0) / (vals.length || 1)) * 100) / 100;
      } else if (aggregateMode === 'count') {
        value = vals.length;
      } else if (aggregateMode === 'min') {
        value = Math.min(...vals);
      } else if (aggregateMode === 'max') {
        value = Math.max(...vals);
      } else if (aggregateMode === 'median') {
        const sorted = [...vals].sort((a, b) => a - b);
        if (sorted.length === 0) {
          value = 0;
        } else {
          const mid = Math.floor(sorted.length / 2);
          value = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        }
      } else if (aggregateMode === 'distinct') {
        const unique = new Set(rawVals);
        value = unique.size;
      }
      return { [xAxisKey]: key, [yAxisKey]: value };
    });

    if (sortBy === 'alpha-asc') {
      res.sort((a, b) => String(a[xAxisKey]).localeCompare(String(b[xAxisKey]), undefined, { numeric: true }));
    } else if (sortBy === 'alpha-desc') {
      res.sort((a, b) => String(b[xAxisKey]).localeCompare(String(a[xAxisKey]), undefined, { numeric: true }));
    } else if (sortBy === 'val-asc') {
      res.sort((a, b) => Number(a[yAxisKey] || 0) - Number(b[yAxisKey] || 0));
    } else if (sortBy === 'val-desc') {
      res.sort((a, b) => Number(b[yAxisKey] || 0) - Number(a[yAxisKey] || 0));
    }
    return res;
  };

  const processedData = getProcessedData();
  const colors = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

  // Smart Validation Warnings generator
  const getValidationWarnings = () => {
    const warnings: string[] = [];
    if (!selectedDataset) return warnings;

    const xMeta = selectedDataset.columnsMetadata.find(c => c.name === xAxisKey);
    const yMeta = selectedDataset.columnsMetadata.find(c => c.name === yAxisKey);

    if (xAxisKey === yAxisKey && chartType !== 'histogram') {
      warnings.push("X-Axis and Y-Axis fields are identical. Choose different fields for comparative analysis.");
    }

    if (chartType === 'histogram') {
      if (xMeta && xMeta.type !== 'number') {
        warnings.push("Histogram requires a numeric Horizontal X-Axis field to establish correct intervals.");
      }
    }

    if (aggregateMode !== 'raw' && aggregateMode !== 'count' && aggregateMode !== 'distinct') {
      if (yMeta && yMeta.type !== 'number') {
        warnings.push(`Quantitative aggregation '${aggregateMode}' requires a numeric vertical field. '${yAxisKey}' is a non-numeric column.`);
      }
    }

    return warnings;
  };
  const activeWarnings = getValidationWarnings();

  // Debounce fetching of AI Insights to prevent overload
  useEffect(() => {
    if (selectedDataset && processedData.length > 0) {
      const debounceTimer = setTimeout(() => {
        fetchInsights(selectedDataset.id);
      }, 1000);
      return () => clearTimeout(debounceTimer);
    }
  }, [selectedDataset?.id, xAxisKey, yAxisKey, aggregateMode, chartType, processedData.length]);

  const fetchInsights = async (datasetId: string) => {
    setInsightsLoading(true);
    try {
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          datasetId,
          xAxisKey,
          yAxisKey,
          aggregateMode,
          chartType,
          data: processedData.slice(0, 15)
        })
      });
      if (res.ok) {
        const data = await res.json();
        setAiInsights(data || []);
      }
    } catch (err) {
      console.error('Failed to fetch insights:', err);
    } finally {
      setInsightsLoading(false);
    }
  };

  // AI visualization natural query handler
  const handleAiAutoGenerate = async () => {
    if (!aiQuery.trim() || !selectedDataset) return;
    setAiLoading(true);
    setAiReason('');
    try {
      const res = await fetch('/api/ai/visualize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: aiQuery,
          datasetId: selectedDataset.id
        })
      });
      if (res.ok) {
        const mapping = await res.json();
        if (mapping.xAxisKey) setXAxisKey(mapping.xAxisKey);
        if (mapping.yAxisKey) setYAxisKey(mapping.yAxisKey);
        if (mapping.aggregateMode) setAggregateMode(mapping.aggregateMode as any);
        if (mapping.chartType) setChartType(mapping.chartType as any);
        if (mapping.reason) setAiReason(mapping.reason);
        setAiQuery('');
      }
    } catch (err) {
      console.error('Failed to execute AI visualization:', err);
    } finally {
      setAiLoading(false);
    }
  };

  // SVG to PNG Helper for downloads
  const getSvgPngDataUrl = (svgEl: SVGElement): Promise<string> => {
    return new Promise((resolve, reject) => {
      try {
        const serializer = new XMLSerializer();
        let svgString = serializer.serializeToString(svgEl);
        
        if (!svgString.match(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)) {
          svgString = svgString.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
        }
        
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = (svgEl.clientWidth || 800) * 2;
          canvas.height = (svgEl.clientHeight || 400) * 2;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.scale(2, 2);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, 0, svgEl.clientWidth || 800, svgEl.clientHeight || 400);
            ctx.drawImage(img, 0, 0, svgEl.clientWidth || 800, svgEl.clientHeight || 400);
            resolve(canvas.toDataURL('image/png'));
          } else {
            resolve('');
          }
          URL.revokeObjectURL(url);
        };
        img.onerror = () => {
          resolve('');
          URL.revokeObjectURL(url);
        };
        img.src = url;
      } catch (e) {
        reject(e);
      }
    });
  };

  const handleExportData = () => {
    if (processedData.length === 0) return;
    const headers = Object.keys(processedData[0]);
    const csvContent = [
      headers.join(','),
      ...processedData.map(row => headers.map(h => row[h]).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `visual_analytics_data_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (processedData.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(processedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Visual Sandbox Data");
    XLSX.writeFile(workbook, `visual_analytics_export_${new Date().getTime()}.xlsx`);
  };

  const handleExportPNG = async () => {
    const svgEl = document.getElementById('chart-stage')?.querySelector('svg') || document.getElementById('boxplot-stage');
    if (!svgEl) return;
    try {
      if (svgEl.tagName === 'svg') {
        const pngUrl = await getSvgPngDataUrl(svgEl as any);
        if (pngUrl) {
          const link = document.createElement('a');
          link.href = pngUrl;
          link.setAttribute('download', `chart_export_${new Date().getTime()}.png`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      }
    } catch (err) {
      console.error('Failed to export PNG:', err);
    }
  };

  const handleExportSVG = () => {
    const svgEl = document.getElementById('chart-stage')?.querySelector('svg');
    if (!svgEl) return;
    try {
      const serializer = new XMLSerializer();
      let svgString = serializer.serializeToString(svgEl);
      if (!svgString.match(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)) {
        svgString = svgString.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `chart_vector_${new Date().getTime()}.svg`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to export SVG:', err);
    }
  };

  const handleExportPDF = async () => {
    if (processedData.length === 0) return;
    
    const svgEl = document.getElementById('chart-stage')?.querySelector('svg');
    let pngDataUrl = '';
    if (svgEl) {
      try {
        pngDataUrl = await getSvgPngDataUrl(svgEl);
      } catch (e) {
        console.error(e);
      }
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const headers = Object.keys(processedData[0] || {});
    const rowsHTML = processedData.map((row, idx) => `
      <tr>
        <td style="padding: 6px; border-bottom: 1px solid #ddd; font-family: monospace;">${idx + 1}</td>
        ${headers.map(h => `<td style="padding: 6px; border-bottom: 1px solid #ddd; font-family: monospace;">${row[h] !== null && row[h] !== undefined ? String(row[h]) : 'null'}</td>`).join('')}
      </tr>
    `).join('');

    const insightsHTML = aiInsights.map(ins => `<li>${ins}</li>`).join('') || '<li>No cognitive insights available.</li>';

    printWindow.document.write(`
      <html>
        <head>
          <title>Executive Analytics Report - ${selectedDataset?.name}</title>
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #333; padding: 40px; line-height: 1.6; }
            .header { border-bottom: 3px solid #3b82f6; padding-bottom: 15px; margin-bottom: 25px; }
            .title { font-size: 24px; font-weight: bold; color: #1e3a8a; margin: 0; }
            .subtitle { font-size: 13px; color: #666; margin-top: 5px; }
            .meta { font-size: 11px; font-family: monospace; color: #555; background: #f3f4f6; padding: 10px; border-radius: 4px; margin-bottom: 25px; }
            .section { margin-bottom: 25px; page-break-inside: avoid; }
            .section-title { font-size: 15px; font-weight: bold; color: #1e3a8a; border-left: 4px solid #3b82f6; padding-left: 10px; margin-bottom: 12px; }
            .chart-container { text-align: center; margin: 15px 0; background: #1e293b; padding: 15px; border-radius: 6px; }
            .chart-img { max-width: 100%; height: auto; max-height: 300px; }
            table { border-collapse: collapse; margin-top: 15px; font-size: 11px; width: 100%; }
            th { background: #f3f4f6; text-align: left; padding: 8px; border-bottom: 2px solid #ddd; font-weight: bold; }
            td { padding: 8px; border-bottom: 1px solid #eee; }
            .footer { margin-top: 50px; font-size: 10px; text-align: center; color: #999; border-top: 1px solid #eee; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">VISUAL ANALYTICS EXECUTIVE REPORT</div>
            <div class="subtitle">AI-Powered Analytics Workspace & Insight Studio</div>
          </div>
          
          <div class="meta">
            <strong>Dataset Source:</strong> ${selectedDataset?.name}<br/>
            <strong>X-Axis Variable:</strong> ${xAxisKey}<br/>
            <strong>Y-Axis Metric:</strong> ${yAxisKey}<br/>
            <strong>Aggregation Method:</strong> ${aggregateMode}<br/>
            <strong>Generated Timestamp:</strong> ${new Date().toLocaleString()}
          </div>

          ${pngDataUrl ? `
          <div class="section">
            <div class="section-title">Visualized Chart Profile</div>
            <div class="chart-container">
              <img class="chart-img" src="${pngDataUrl}" alt="Visual Representation" />
            </div>
          </div>
          ` : ''}

          <div class="section">
            <div class="section-title">AI Cognitive Insights</div>
            <ul style="padding-left: 20px; font-size: 12px; line-height: 1.8;">${insightsHTML}</ul>
          </div>

          <div class="section">
            <div class="section-title">Aggregated Sandbox Data Table</div>
            <table>
              <thead>
                <tr>
                  <th style="width: 50px;">S.No.</th>
                  ${headers.map(h => `<th>${h}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${rowsHTML}
              </tbody>
            </table>
          </div>

          <div class="footer">
            CONFIDENTIAL - INTENDED FOR EXECUTIVE STRATEGY - POWERED BY NEXUS AI COGNITIVE CORE
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleRecommendationClick = (rec: any) => {
    if (rec.xAxisKey) setXAxisKey(rec.xAxisKey);
    if (rec.yAxisKey) setYAxisKey(rec.yAxisKey);
    if (rec.aggregateMode) setAggregateMode(rec.aggregateMode);
    if (rec.chartType) setChartType(rec.chartType);
  };

  if (!activeDataset) {
    return <EmptyDatasetState onRedirect={onRedirect} />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Interactive Filtering Column */}
        <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 border-b border-[#334155]/60 pb-3 mb-1">
            <Filter className="h-4.5 w-4.5 text-blue-500" />
            <h3 className="text-sm font-display font-bold text-white">Visual Controls</h3>
          </div>

          {selectedDataset && (
            <>
              {/* AI VISUALIZATION AUTOPILOT */}
              <div className="bg-[#0f172a]/40 border border-[#334155]/50 p-3 rounded-xl space-y-2">
                <div className="flex items-center gap-1 text-xs font-bold text-blue-400">
                  <Sparkles className="h-3.5 w-3.5 text-blue-400 animate-pulse" />
                  <span>AI Viz Autopilot</span>
                </div>
                <textarea
                  placeholder="Describe your visual (e.g. show sum of sales by city)..."
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  className="w-full bg-[#0f172a]/50 text-xs text-[#f8fafc] border border-[#334155] p-2 rounded-lg h-14 resize-none focus:outline-none focus:border-blue-500 placeholder:text-slate-500"
                />
                <button
                  onClick={handleAiAutoGenerate}
                  disabled={aiLoading || !aiQuery.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-[#334155]/40 text-white disabled:text-[#94a3b8] font-bold py-1.5 px-3 rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                >
                  {aiLoading ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Mapping query...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Auto-Generate Chart
                    </>
                  )}
                </button>
                {aiReason && (
                  <div className="text-[9px] font-mono text-cyan-400 bg-cyan-950/20 border border-cyan-800/30 p-1.5 rounded-md mt-1.5">
                    <strong>Selected context:</strong> {aiReason}
                  </div>
                )}
              </div>

              {/* X Axis column */}
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] mb-1.5">Horizontal X-Axis Field</label>
                <select
                  value={xAxisKey}
                  onChange={(e) => setXAxisKey(e.target.value)}
                  className="w-full bg-[#0f172a]/50 text-xs font-semibold text-[#f8fafc] border border-[#334155] px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {selectedDataset.headers.map((h, i) => (
                    <option key={i} value={h}>{h}</option>
                  ))}
                </select>
              </div>

              {/* Y Axis column */}
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] mb-1.5">Vertical Y-Axis Metric</label>
                <select
                  value={yAxisKey}
                  onChange={(e) => setYAxisKey(e.target.value)}
                  className="w-full bg-[#0f172a]/50 text-xs font-semibold text-[#f8fafc] border border-[#334155] px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {selectedDataset.headers.map((h, i) => (
                    <option key={i} value={h}>{h}</option>
                  ))}
                </select>
              </div>

              {/* Aggregate Mode */}
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] mb-1.5">Aggregate Math</label>
                <select
                  value={aggregateMode}
                  onChange={(e) => setAggregateMode(e.target.value as any)}
                  className="w-full bg-[#0f172a]/50 text-xs font-semibold text-[#f8fafc] border border-[#334155] px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="raw">Raw Entries (First 15)</option>
                  <option value="sum">Sum Aggregation</option>
                  <option value="mean">Mean Average</option>
                  <option value="count">Count Records</option>
                  <option value="min">Minimum Value</option>
                  <option value="max">Maximum Value</option>
                  <option value="median">Median Value</option>
                  <option value="distinct">Distinct Count</option>
                </select>
              </div>

              {/* Sorting option */}
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] mb-1.5">Sort Results</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full bg-[#0f172a]/50 text-xs font-semibold text-[#f8fafc] border border-[#334155] px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="alpha-asc">Alphabetical (A - Z)</option>
                  <option value="alpha-desc">Alphabetical (Z - A)</option>
                  <option value="val-desc">Highest First (Descending)</option>
                  <option value="val-asc">Lowest First (Ascending)</option>
                </select>
              </div>

              {/* Chart Styles */}
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] mb-1.5">Visual Representation</label>
                <div className="grid grid-cols-4 gap-1.5 mt-1">
                  {[
                    { type: 'bar', icon: BarChart3, label: 'Bar' },
                    { type: 'line', icon: LineIcon, label: 'Line' },
                    { type: 'area', icon: AreaIcon, label: 'Area' },
                    { type: 'pie', icon: PieIcon, label: 'Pie' },
                    { type: 'scatter', icon: ScatterIcon, label: 'Scatter' },
                    { type: 'histogram', icon: BarChart3, label: 'Hist' },
                    { type: 'boxplot', icon: Layers, label: 'Box' },
                  ].map((style) => {
                    const Icon = style.icon;
                    const isSelected = chartType === style.type;
                    return (
                      <button
                        key={style.type}
                        type="button"
                        onClick={() => setChartType(style.type as any)}
                        className={`p-2 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600/10 text-blue-400 border-blue-500/50 shadow-md'
                            : 'bg-[#0f172a]/40 border-[#334155] text-[#94a3b8] hover:text-[#f8fafc]'
                        }`}
                        title={`${style.label} chart`}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="text-[8px] font-mono font-medium">{style.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Large Chart Plotting Stage */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col justify-between min-h-[460px]">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
              <div>
                <h3 className="text-sm font-display font-bold text-white uppercase tracking-wider">Dynamic Analytical Sandbox</h3>
                <p className="text-xs text-[#94a3b8]">
                  Plotting {xAxisKey} vs. {yAxisKey} in {aggregateMode} view
                </p>
              </div>
              
              <div className="flex gap-2">
                {/* Multi-Filter Panel Toggle */}
                <button
                  onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isFilterPanelOpen || activeFilters.length > 0
                      ? 'bg-blue-600/10 text-blue-400 border-blue-500/50'
                      : 'bg-[#334155]/50 hover:bg-[#334155] text-[#94a3b8] hover:text-white border-[#334155]'
                  }`}
                >
                  <Filter className="h-3.5 w-3.5" /> Filters ({activeFilters.length})
                </button>

                {/* Export Dropdown options */}
                <div className="relative">
                  <button
                    onClick={() => setIsExportOpen(!isExportOpen)}
                    disabled={processedData.length === 0}
                    className="px-3 py-1.5 bg-[#334155]/50 hover:bg-[#334155] text-xs font-semibold text-[#f8fafc] border border-[#334155] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-30"
                  >
                    <Download className="h-3.5 w-3.5" /> Export <span className="text-[10px]">▼</span>
                  </button>
                  {isExportOpen && (
                    <div className="absolute right-0 mt-2 w-44 bg-[#1e293b] border border-[#334155] rounded-lg shadow-xl z-50 py-1">
                      <button
                        onClick={() => {
                          handleExportData();
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-[#e2e8f0] hover:bg-[#334155] flex items-center gap-2 cursor-pointer"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" /> Save as CSV
                      </button>
                      <button
                        onClick={() => {
                          handleExportExcel();
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-[#e2e8f0] hover:bg-[#334155] flex items-center gap-2 cursor-pointer"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-blue-400" /> Save as Excel (.xlsx)
                      </button>
                      <button
                        onClick={() => {
                          handleExportPNG();
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-[#e2e8f0] hover:bg-[#334155] flex items-center gap-2 cursor-pointer"
                      >
                        <Image className="h-3.5 w-3.5 text-cyan-400" /> Save as PNG Image
                      </button>
                      <button
                        onClick={() => {
                          handleExportSVG();
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-[#e2e8f0] hover:bg-[#334155] flex items-center gap-2 cursor-pointer"
                      >
                        <Code className="h-3.5 w-3.5 text-indigo-400" /> Save as SVG Vector
                      </button>
                      <button
                        onClick={() => {
                          handleExportPDF();
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-[#e2e8f0] hover:bg-[#334155] flex items-center gap-2 cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5 text-[#ec4899]" /> Print PDF Report
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Smart Validation Warning Banner */}
            {activeWarnings.length > 0 && (
              <div className="mb-4 bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-xl flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-amber-400">Compatibility Alert:</span>
                  {activeWarnings.map((w, i) => (
                    <p key={i} className="text-[10px] text-amber-200">{w}</p>
                  ))}
                </div>
              </div>
            )}

            {/* Collapsible Multi-Filter config row */}
            {isFilterPanelOpen && (
              <div className="bg-[#0f172a]/40 border border-[#334155]/60 rounded-xl p-3.5 mb-4 space-y-3 transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Filter className="h-3.5 w-3.5 text-blue-400" />
                    Interactive Workspace Filtering
                  </span>
                  {activeFilters.length > 0 && (
                    <button
                      onClick={() => setActiveFilters([])}
                      className="text-[10px] font-semibold text-rose-400 hover:underline cursor-pointer"
                    >
                      Clear All Filters
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end bg-[#0f172a]/20 p-2.5 rounded-lg border border-[#334155]/30">
                  <div>
                    <label className="block text-[9px] font-mono uppercase text-[#94a3b8] mb-1">Column</label>
                    <select
                      value={newFilterCol}
                      onChange={(e) => {
                        const col = e.target.value;
                        setNewFilterCol(col);
                        const colMeta = selectedDataset?.columnsMetadata.find(c => c.name === col);
                        if (colMeta?.type === 'number') {
                          setNewFilterOp('>');
                        } else {
                          setNewFilterOp('=');
                        }
                      }}
                      className="w-full bg-[#1e293b] text-xs text-white border border-[#334155] px-2 py-1.5 rounded focus:outline-none cursor-pointer"
                    >
                      <option value="">Select column...</option>
                      {selectedDataset?.headers.map((h, i) => (
                        <option key={i} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] font-mono uppercase text-[#94a3b8] mb-1">Operator</label>
                    <select
                      value={newFilterOp}
                      onChange={(e) => setNewFilterOp(e.target.value as any)}
                      className="w-full bg-[#1e293b] text-xs text-white border border-[#334155] px-2 py-1.5 rounded focus:outline-none cursor-pointer"
                    >
                      {selectedDataset?.columnsMetadata.find(c => c.name === newFilterCol)?.type === 'number' ? (
                        <>
                          <option value=">">&gt;</option>
                          <option value="<">&lt;</option>
                          <option value="=">=</option>
                          <option value="!=">!=</option>
                        </>
                      ) : (
                        <>
                          <option value="=">=</option>
                          <option value="!=">!=</option>
                          <option value="contains">contains</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] font-mono uppercase text-[#94a3b8] mb-1">Value</label>
                    <input
                      type="text"
                      placeholder="Filter value..."
                      value={newFilterVal}
                      onChange={(e) => setNewFilterVal(e.target.value)}
                      className="w-full bg-[#1e293b] text-xs text-white border border-[#334155] px-2 py-1.5 rounded focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!newFilterCol || !newFilterVal) return;
                      const colMeta = selectedDataset?.columnsMetadata.find(c => c.name === newFilterCol);
                      const type = colMeta?.type || 'string';
                      setActiveFilters([...activeFilters, {
                        column: newFilterCol,
                        type,
                        operator: newFilterOp,
                        value: newFilterVal
                      }]);
                      setNewFilterVal('');
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-1.5 px-3 rounded cursor-pointer transition-colors"
                  >
                    Add Filter
                  </button>
                </div>

                {activeFilters.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeFilters.map((f, i) => (
                      <span 
                        key={i} 
                        className="inline-flex items-center gap-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded-md text-[10px] font-mono"
                      >
                        <strong>{f.column}</strong> {f.operator} "{f.value}"
                        <button
                          onClick={() => setActiveFilters(activeFilters.filter((_, idx) => idx !== i))}
                          className="text-rose-400 hover:text-rose-300 font-bold ml-1 text-xs cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 min-h-[280px]" id="chart-stage">
              {processedData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#94a3b8]">
                  No matching visual results populate current filters. Expand controls on the left.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'bar' ? (
                    <BarChart data={processedData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                      <XAxis dataKey={xAxisKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Bar dataKey={yAxisKey} fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  ) : chartType === 'line' ? (
                    <LineChart data={processedData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                      <XAxis dataKey={xAxisKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Line type="monotone" dataKey={yAxisKey} stroke="#06b6d4" strokeWidth={2.5} activeDot={{ r: 6 }} />
                    </LineChart>
                  ) : chartType === 'area' ? (
                    <AreaChart data={processedData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                      <XAxis dataKey={xAxisKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Area type="monotone" dataKey={yAxisKey} stroke="#10b981" fill="#10b981" fillOpacity={0.15} strokeWidth={2.5} />
                    </AreaChart>
                  ) : chartType === 'pie' ? (
                    <PieChart>
                      <Pie
                        data={processedData}
                        dataKey={yAxisKey}
                        nameKey={xAxisKey}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {processedData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  ) : chartType === 'scatter' ? (
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                      <XAxis type="category" dataKey={xAxisKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis type="number" dataKey={yAxisKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Scatter name="Raw entries" data={processedData} fill="#f59e0b" />
                    </ScatterChart>
                  ) : chartType === 'histogram' ? (
                    <BarChart data={processedData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                      <XAxis dataKey={xAxisKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Bar dataKey="Frequency" fill="#ec4899" radius={[4, 4, 0, 0]} name="Frequency count" />
                    </BarChart>
                  ) : (
                    <BoxPlotVisualizer data={processedData} xAxisKey={xAxisKey} yAxisKey={yAxisKey} />
                  )}
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* AI Insights and Recommendations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* AI Insights Card */}
            <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col justify-between min-h-[220px]">
              <div className="flex items-center justify-between border-b border-[#334155]/60 pb-3 mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4.5 w-4.5 text-blue-400 animate-pulse" />
                  <h4 className="text-xs font-bold font-display text-white uppercase tracking-wider">AI Cognitive Insights</h4>
                </div>
                {insightsLoading && (
                  <RefreshCw className="h-3.5 w-3.5 text-blue-400 animate-spin" />
                )}
              </div>

              <div className="flex-1 flex flex-col justify-center">
                {insightsLoading && aiInsights.length === 0 ? (
                  <div className="text-xs text-[#94a3b8] italic text-center py-4">Synthesizing chart data matrix...</div>
                ) : aiInsights.length > 0 ? (
                  <ul className="space-y-2.5">
                    {aiInsights.map((ins, i) => (
                      <li key={i} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                        <span className="text-blue-500 font-bold mt-0.5">•</span>
                        <span>{ins}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-xs text-[#64748b] text-center py-4">Select columns above to initiate real-time AI insight synthesis.</div>
                )}
              </div>
            </div>

            {/* AI Suggested Visualizations Card */}
            <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col justify-between min-h-[220px]">
              <div className="flex items-center gap-1.5 border-b border-[#334155]/60 pb-3 mb-2">
                <Eye className="h-4.5 w-4.5 text-indigo-400" />
                <h4 className="text-xs font-bold font-display text-white uppercase tracking-wider">AI Chart Recommendations</h4>
              </div>

              <div className="flex-1 flex flex-col justify-center space-y-1.5 max-h-[160px] overflow-y-auto">
                {recsLoading ? (
                  <div className="text-xs text-[#94a3b8] italic text-center py-4">Scanning dataset structures...</div>
                ) : recommendations.length > 0 ? (
                  recommendations.map((rec, i) => (
                    <button
                      key={i}
                      onClick={() => handleRecommendationClick(rec)}
                      className="w-full text-left bg-[#0f172a]/30 hover:bg-[#0f172a]/60 border border-[#334155]/50 p-2 rounded-lg transition-colors flex items-center justify-between gap-3 cursor-pointer group"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-200 truncate group-hover:text-blue-400 transition-colors">{rec.title}</div>
                        <div className="text-[10px] text-[#94a3b8] truncate">{rec.description}</div>
                      </div>
                      <span className="text-[9px] font-mono font-medium uppercase tracking-wider bg-indigo-500/10 text-indigo-400 px-1.5 py-0.5 rounded-md flex-shrink-0">
                        {rec.chartType}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="text-xs text-[#64748b] text-center py-4">No suggestions mapped for this dataset.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
