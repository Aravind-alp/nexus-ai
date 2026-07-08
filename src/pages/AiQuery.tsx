import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Terminal, 
  Sparkles, 
  Check, 
  Cpu, 
  Download, 
  RefreshCw, 
  AlertCircle,
  HelpCircle,
  BarChart3,
  Lightbulb,
  Award,
  Search,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Share2,
  Clipboard,
  ArrowUpDown,
  BookOpen,
  Layers,
  Activity,
  CheckCircle2,
  TrendingUp,
  XCircle,
  Copy,
  Trash2,
  History,
  AlertTriangle,
  Play
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  CartesianGrid,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import { Dataset } from '../types';
import EmptyDatasetState from '../components/EmptyDatasetState';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  status?: string;
  showSql?: boolean;
  sqlQuery?: string;
  showCode?: boolean;
  dataframeCode?: string;
  showChart?: boolean;
  chartConfig?: { type: 'bar' | 'line' | 'pie' | 'area' | 'scatter'; xAxis: string; yAxis: string } | null;
  showTable?: boolean;
  showReport?: boolean;
  resultData?: any[];
  analysisDetails?: {
    summary?: string;
    keyFindings?: string[];
    patterns?: string[];
    outliers?: string[];
    businessInsights?: string[];
    nextSteps?: string[];
  } | null;
  recommendation?: string;
  createdAt?: string;
}

interface AiQueryProps {
  datasets: Dataset[];
  onRedirect: () => void;
  setActiveTab?: (tab: string) => void;
}

const generateSuggestions = (headers: string[]) => {
  const suggestions: string[] = [];
  const lowerHeaders = headers.map(h => h.toLowerCase());
  
  // Find numerical columns
  const numericCols = headers.filter((h) => {
    const l = h.toLowerCase();
    return l.includes('age') || l.includes('income') || l.includes('revenue') || 
           l.includes('profit') || l.includes('charges') || l.includes('tenure') || 
           l.includes('tickets') || l.includes('sales') || l.includes('amount') || 
           l.includes('price') || l.includes('cost') || l.includes('charge') ||
           l.includes('satisfaction') || l.includes('csat');
  });

  // Find categorical columns
  const categoricalCols = headers.filter(h => {
    const l = h.toLowerCase();
    return l.includes('product') || l.includes('region') || l.includes('segment') || 
           l.includes('plan') || l.includes('status') || l.includes('category') || 
           l.includes('type') || l.includes('purchased') || l.includes('churn') ||
           l.includes('country') || l.includes('gender');
  });

  // 1. Average / Aggregate suggestion
  if (numericCols.length > 0) {
    const col = numericCols[0];
    suggestions.push(`Show average ${col.replace(/_/g, ' ')}`);
  } else if (headers.length > 0) {
    suggestions.push(`Show top values of ${headers[0].replace(/_/g, ' ')}`);
  }

  // 2. Distribution suggestion
  if (numericCols.some(c => c.toLowerCase().includes('age') || c.toLowerCase().includes('income') || c.toLowerCase().includes('charge') || c.toLowerCase().includes('revenue'))) {
    const ageOrIncome = numericCols.find(c => c.toLowerCase().includes('age') || c.toLowerCase().includes('income')) || numericCols[0];
    suggestions.push(`${ageOrIncome.charAt(0).toUpperCase() + ageOrIncome.slice(1).replace(/_/g, ' ')} distribution`);
  } else if (headers.length > 1) {
    suggestions.push(`Distribution of ${headers[1].replace(/_/g, ' ')}`);
  }

  // 3. Count / Categorical comparison
  const purchasedOrChurn = headers.find(h => h.toLowerCase().includes('purchased') || h.toLowerCase().includes('churn') || h.toLowerCase().includes('status'));
  if (purchasedOrChurn) {
    suggestions.push(`Count ${purchasedOrChurn.replace(/_/g, ' ')} customers`);
  } else if (categoricalCols.length > 0) {
    suggestions.push(`Count by ${categoricalCols[0].replace(/_/g, ' ')}`);
  } else if (headers.length > 2) {
    suggestions.push(`Count by ${headers[2].replace(/_/g, ' ')}`);
  }

  // 4. Max/Highest suggestion
  if (numericCols.length > 0) {
    const col = numericCols.find(c => c.toLowerCase().includes('revenue') || c.toLowerCase().includes('profit') || c.toLowerCase().includes('income') || c.toLowerCase().includes('sales')) || numericCols[0];
    suggestions.push(`Highest ${col.replace(/_/g, ' ')} customers`);
  } else {
    suggestions.push(`List of unique ${headers[0].replace(/_/g, ' ')}`);
  }

  // 5. Correlation suggestion
  if (numericCols.length >= 2) {
    suggestions.push(`Correlation between ${numericCols[0].replace(/_/g, ' ')} and ${numericCols[1].replace(/_/g, ' ')}`);
  } else if (headers.length >= 2) {
    suggestions.push(`Compare ${headers[0].replace(/_/g, ' ')} and ${headers[1].replace(/_/g, ' ')}`);
  }

  // Fallbacks if empty
  while (suggestions.length < 5) {
    suggestions.push("Show summary statistics");
    suggestions.push("Identify top trends");
    suggestions.push("List anomalies in data");
  }

  return suggestions.slice(0, 5);
};

export default function AiQuery({ datasets, onRedirect, setActiveTab }: AiQueryProps) {
  const activeDataset = datasets.find(d => d.active);
  const activeDatasetId = activeDataset ? activeDataset.id : '';

  const [inputQuery, setInputQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [codeTab, setCodeTab] = useState<'sql' | 'pandas'>('sql');
  const [copied, setCopied] = useState(false);
  const [prevDatasetId, setPrevDatasetId] = useState<string | null>(null);

  // Dynamic Suggestion Chips
  const [suggestions, setSuggestions] = useState<string[]>([]);
  
  // Query History
  const [queryHistory, setQueryHistory] = useState<any[]>([]);
  const [historySearchTerm, setHistorySearchTerm] = useState('');

  // Interactive Table States
  const [searchTerm, setSearchTerm] = useState('');
  const [sortColumn, setSortColumn] = useState<string>('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Toast notifications state
  const [saveInsightSuccess, setSaveInsightSuccess] = useState(false);

  // References for modern conversational layout
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
    const container = document.getElementById('chat-messages-container');
    if (container) {
      setTimeout(() => {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: 'smooth'
        });
      }, 50);
    }
  };

  // Loading animation step tracker
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const loadingSteps = [
    "Reading active dataset...",
    "Understanding conversational intent...",
    "Analyzing historical thread...",
    "Evaluating target metrics...",
    "Rendering visual assets...",
    "Finalizing response...",
    "Completed."
  ];

  // Fetch History on Boot
  useEffect(() => {
    fetchQueryHistory();
  }, []);

  const fetchQueryHistory = async () => {
    try {
      const res = await fetch('/api/ai/queries');
      if (res.ok) {
        const data = await res.json();
        setQueryHistory(data);
      }
    } catch (err) {
      console.error('Failed to sync past AI Query History:', err);
    }
  };

  useEffect(() => {
    if (isProcessing) {
      setLoadingStepIdx(0);
      const interval = setInterval(() => {
        setLoadingStepIdx(prev => (prev < loadingSteps.length - 1 ? prev + 1 : prev));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isProcessing]);

  useEffect(() => {
    if (activeDataset) {
      setSuggestions(generateSuggestions(activeDataset.headers));
    } else {
      setSuggestions([]);
    }
  }, [activeDataset]);

  useEffect(() => {
    if (activeDatasetId) {
      if (prevDatasetId && prevDatasetId !== activeDatasetId) {
        setSessionId(null);
        setErrorMsg('');
        setInputQuery('');
        
        const systemMsg: Message = {
          id: 'system-' + Math.random().toString(36).substr(2, 9),
          role: 'assistant',
          text: `ℹ️ **Active dataset changed** to **${activeDataset?.name || ''}**.\n\nI have automatically started a fresh conversation context for you. How can I help you analyze this new dataset?`,
          createdAt: new Date().toISOString()
        };
        setMessages([systemMsg]);
      }
      setPrevDatasetId(activeDatasetId);
    }
  }, [activeDatasetId, prevDatasetId, activeDataset]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing, errorMsg]);

  const handleSendQuery = async (queryText = inputQuery) => {
    if (!queryText.trim() || !activeDatasetId) return;
    
    setInputQuery('');
    setIsProcessing(true);
    setErrorMsg('');

    // Keep the input focused so the user can continue typing immediately
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }, 50);

    // Append user message
    const userMsg: Message = {
      id: 'msg-u-' + Math.random().toString(36).substr(2, 9),
      role: 'user',
      text: queryText,
      createdAt: new Date().toISOString()
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);

    try {
      const response = await fetch('/api/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          query: queryText, 
          datasetId: activeDatasetId,
          sessionId: sessionId,
          messages: nextMessages
        }),
      });

      if (!response.ok) {
        throw new Error('AI core analyst could not process this prompt. Please check your query or active dataset.');
      }

      const resData = await response.json();
      setSessionId(resData.sessionId);
      
      let newAssistantMsg: Message | undefined;
      if (resData.message) {
        newAssistantMsg = resData.message;
        setMessages(prev => [...prev, resData.message]);
      } else if (resData.messages) {
        setMessages(resData.messages);
        const last = resData.messages[resData.messages.length - 1];
        if (last && last.role === 'assistant') {
          newAssistantMsg = last;
        }
      }
      
      await fetchQueryHistory();

      const normQuery = queryText.toLowerCase();

      // Trigger Predictive tab redirect if the user asks to train/predict
      if (normQuery.includes('predict') || normQuery.includes('train') || normQuery.includes('ml model')) {
        if (setActiveTab) {
          setTimeout(() => {
            setActiveTab('predictive');
          }, 1500);
        }
      }

      // Trigger automatic PDF export if user asks for PDF/export
      if (normQuery.includes('pdf') || normQuery.includes('export')) {
        const finalMessages = [...nextMessages];
        if (newAssistantMsg) {
          finalMessages.push(newAssistantMsg);
        }
        const prevMsgWithData = finalMessages.slice().reverse().find(m => m.role === 'assistant' && m.resultData && m.resultData.length > 0);
        const msgToExport = prevMsgWithData || newAssistantMsg || [...messages].reverse().find(m => m.role === 'assistant');
        if (msgToExport) {
          setTimeout(() => {
            handleExportPDFForMessage(msgToExport);
          }, 1000);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error processing AI query.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteHistoryItem = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/ai/queries/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (sessionId === id) {
          setSessionId(null);
          setMessages([]);
        }
        fetchQueryHistory();
      }
    } catch (err) {
      console.error('Failed to clear history record:', err);
    }
  };

  const handleSelectHistoryItem = (item: any) => {
    setSessionId(item.id);
    setErrorMsg('');
    setInputQuery('');
    
    if (item.messages && Array.isArray(item.messages)) {
      setMessages(item.messages);
    } else {
      // Legacy backwards-compatibility
      const legacyUserMsg: Message = {
        id: 'legacy-u-' + item.id,
        role: 'user',
        text: item.query,
        createdAt: item.createdAt
      };
      const legacyAssistantMsg: Message = {
        id: 'legacy-a-' + item.id,
        role: 'assistant',
        text: item.explanation || 'Processed successfully.',
        status: item.status,
        sqlQuery: item.sqlQuery,
        dataframeCode: item.dataframeCode,
        resultData: item.resultData,
        chartConfig: item.chartConfig,
        analysisDetails: item.analysisDetails,
        recommendation: item.recommendation,
        showSql: !!item.sqlQuery,
        showChart: !!item.chartConfig,
        showTable: !!(item.resultData && item.resultData.length > 0),
        showCode: !!item.dataframeCode,
        showReport: !!(item.analysisDetails && item.analysisDetails.keyFindings && item.analysisDetails.keyFindings.length > 0),
        createdAt: item.createdAt
      };
      setMessages([legacyUserMsg, legacyAssistantMsg]);
    }
  };

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveInsight = () => {
    setSaveInsightSuccess(true);
    setTimeout(() => setSaveInsightSuccess(false), 4000);
  };

  // Helper code generator
  const getPandasCodeForMessage = (msg: Message) => {
    if (!activeDataset) return '';
    const datasetVar = activeDataset.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    
    if (msg.chartConfig) {
      const { xAxis, yAxis } = msg.chartConfig;
      return `import pandas as pd
import matplotlib.pyplot as plt

# 1. Load active dataset
df = pd.read_csv("${datasetVar}.csv")

# 2. Run analytical aggregation & grouping
grouped_df = df.groupby('${xAxis}')['${yAxis}'].mean().reset_index()

# 3. Sort results descending by target KPI
grouped_df = grouped_df.sort_values(by='${yAxis}', ascending=False)

# 4. Generate visual representation
grouped_df.head(10).plot(kind='bar', x='${xAxis}', y='${yAxis}', color='royalblue')
plt.title('AI-Generated Distribution of ${yAxis} by ${xAxis}')
plt.ylabel('${yAxis}')
plt.xlabel('${xAxis}')
plt.tight_layout()
plt.show()

# Display computed matrix
print(grouped_df.head(10))`;
    }

    return `import pandas as pd

# 1. Load active dataset
df = pd.read_csv("${datasetVar}.csv")

# 2. Query execution & analytical filter
# Natural query: "${msg.text.slice(0, 40)}..."
result_df = df.head(10)

# Display processed dataframe results
print(result_df)`;
  };

  // Export CSV for message
  const handleExportCSVForMessage = (msg: Message) => {
    if (!msg.resultData || msg.resultData.length === 0) return;
    const headers = Object.keys(msg.resultData[0]);
    const csvContent = [
      headers.join(','),
      ...msg.resultData.map(row => 
        headers.map(h => {
          const val = row[h];
          return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nexus_ai_query_export_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Excel for message
  const handleExportExcelForMessage = (msg: Message) => {
    if (!msg.resultData || msg.resultData.length === 0) return;
    const headers = Object.keys(msg.resultData[0]);
    const csvContent = [
      headers.join('\t'),
      ...msg.resultData.map(row => 
        headers.map(h => {
          const val = row[h];
          return typeof val === 'string' && (val.includes(',') || val.includes('\t')) ? `"${val}"` : val;
        }).join('\t')
      )
    ].join('\n');

    const BOM = "\uFEFF";
    const blob = new Blob([BOM + csvContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nexus_ai_query_export_${new Date().getTime()}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export PDF for message
  const handleExportPDFForMessage = (msg: Message) => {
    if (!msg.resultData || msg.resultData.length === 0) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const headers = Object.keys(msg.resultData[0] || {});
    const rowsHTML = msg.resultData.map((row, idx) => `
      <tr>
        <td style="padding: 6px; border-bottom: 1px solid #ddd; font-family: monospace;">${idx + 1}</td>
        ${headers.map(h => `<td style="padding: 6px; border-bottom: 1px solid #ddd; font-family: monospace;">${row[h] !== null && row[h] !== undefined ? String(row[h]) : 'null'}</td>`).join('')}
      </tr>
    `).join('');

    const keyFindingsHTML = msg.analysisDetails?.keyFindings?.map(f => `<li>${f}</li>`).join('') || '';
    const insightsHTML = msg.analysisDetails?.businessInsights?.map(i => `<li>${i}</li>`).join('') || '';

    printWindow.document.write(`
      <html>
        <head>
          <title>Nexus AI Executive Analytics Report</title>
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #333; padding: 40px; line-height: 1.6; }
            .header { border-bottom: 3px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; }
            .title { font-size: 24px; font-weight: bold; color: #1e3a8a; margin: 0; }
            .subtitle { font-size: 14px; color: #666; margin-top: 5px; }
            .meta { font-size: 12px; font-family: monospace; color: #666; background: #f3f4f6; padding: 10px; border-radius: 4px; margin-bottom: 30px; }
            .section { margin-bottom: 25px; }
            .section-title { font-size: 16px; font-weight: bold; color: #1e3a8a; border-left: 4px solid #3b82f6; padding-left: 10px; margin-bottom: 10px; }
            table { border-collapse: collapse; margin-top: 15px; font-size: 11px; width: 100%; }
            th { background: #f3f4f6; text-align: left; padding: 8px; border-bottom: 2px solid #ddd; font-weight: bold; }
            td { padding: 8px; border-bottom: 1px solid #eee; }
            .footer { margin-top: 50px; font-size: 11px; text-align: center; color: #999; border-top: 1px solid #eee; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">NEXUS AI EXECUTIVE REPORT</div>
            <div class="subtitle">AI-Powered Data Insights and Cognitive Intelligence Workspace</div>
          </div>
          
          <div class="meta">
            <strong>Subject Message:</strong> "${msg.text.slice(0, 100)}..."<br/>
            <strong>Execution Timestamp:</strong> ${new Date(msg.createdAt || Date.now()).toLocaleString()}
          </div>

          <div class="section">
            <div class="section-title">Analysis Overview</div>
            <p>${msg.text}</p>
          </div>

          ${keyFindingsHTML ? `
          <div class="section">
            <div class="section-title">Key Findings</div>
            <ul>${keyFindingsHTML}</ul>
          </div>
          ` : ''}

          ${insightsHTML ? `
          <div class="section">
            <div class="section-title">Strategic Business Insights</div>
            <ul>${insightsHTML}</ul>
          </div>
          ` : ''}

          <div class="section">
            <div class="section-title">Compiled Result Data</div>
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
            CONFIDENTIAL - GENERATED AUTOMATICALLY BY NEXUS COGNITIVE CORE ENGINE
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

  // Download active dataset
  const handleDownloadDataset = async () => {
    if (!activeDataset) return;
    try {
      const res = await fetch(`/api/datasets/${activeDataset.id}`);
      if (res.ok) {
        const fullData = await res.json();
        const rows = fullData.rows || [];
        if (rows.length === 0) return;
        const headers = Object.keys(rows[0]);
        const csvContent = [
          headers.join(','),
          ...rows.map(row => 
            headers.map(h => {
              const val = row[h];
              return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
            }).join(',')
          )
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${activeDataset.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_dataset.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      console.error('Failed to download dataset:', err);
    }
  };

  // Process Rows for Table
  const getProcessedRows = (resultData: any[]) => {
    if (!resultData) return [];
    let rows = [...resultData];

    // Local Search filter
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();
      rows = rows.filter(row => 
        Object.values(row).some(val => 
          String(val).toLowerCase().includes(q)
        )
      );
    }

    // Sort column
    if (sortColumn) {
      rows.sort((a, b) => {
        const va = a[sortColumn];
        const vb = b[sortColumn];
        if (typeof va === 'number' && typeof vb === 'number') {
          return sortDirection === 'asc' ? va - vb : vb - va;
        }
        return sortDirection === 'asc'
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      });
    }

    return rows;
  };

  const handleSort = (colName: string) => {
    if (sortColumn === colName) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(colName);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  // Dynamic Status Badge Mapping
  const renderStatusBadge = (msg: Message) => {
    const status = msg.status || 'success';
    let text = 'Completed';
    let colorClass = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';

    if (status === 'partial') {
      text = 'Partial Result';
      colorClass = 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
    } else if (status === 'no_records') {
      text = 'No Records';
      colorClass = 'bg-orange-500/10 text-orange-400 border border-orange-500/20';
    } else if (status === 'error') {
      text = 'Error';
      colorClass = 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
    }

    return (
      <div className={`flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full ${colorClass}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
        {text}
      </div>
    );
  };

  // Render Charts
  const renderAiChartForMessage = (msg: Message) => {
    if (!msg.chartConfig || !msg.resultData || msg.resultData.length === 0) return null;
    const { type, xAxis, yAxis } = msg.chartConfig;
    const chartData = msg.resultData;
    const colors = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

    if (type === 'bar') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} vertical={false} />
            <XAxis dataKey={xAxis} stroke="#94a3b8" fontSize={10} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
              itemStyle={{ color: '#fff', fontSize: '11px' }}
              labelStyle={{ color: '#94a3b8', fontSize: '10px', fontFamily: 'monospace' }}
            />
            <Bar dataKey={yAxis} fill="#3b82f6" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      );
    }

    if (type === 'line') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
            <XAxis dataKey={xAxis} stroke="#94a3b8" fontSize={10} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
              itemStyle={{ color: '#fff', fontSize: '11px' }}
              labelStyle={{ color: '#94a3b8', fontSize: '10px', fontFamily: 'monospace' }}
            />
            <Line type="monotone" dataKey={yAxis} stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      );
    }

    if (type === 'pie') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey={yAxis}
              nameKey={xAxis}
              cx="50%"
              cy="50%"
              outerRadius={70}
              fill="#8884d8"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              labelLine={false}
              style={{ fontSize: '10px', fill: '#94a3b8' }}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
              itemStyle={{ color: '#fff', fontSize: '11px' }}
            />
          </PieChart>
        </ResponsiveContainer>
      );
    }

    if (type === 'scatter') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 15, right: 15, bottom: 5, left: -10 }}>
            <CartesianGrid stroke="#334155" opacity={0.15} />
            <XAxis type="number" dataKey={xAxis} stroke="#94a3b8" name={xAxis} fontSize={10} />
            <YAxis type="number" dataKey={yAxis} stroke="#94a3b8" name={yAxis} fontSize={10} />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
            <Scatter name="Correlation" data={chartData} fill="#10b981" />
          </ScatterChart>
        </ResponsiveContainer>
      );
    }

    // Default to area
    return (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
          <XAxis dataKey={xAxis} stroke="#94a3b8" fontSize={10} />
          <YAxis stroke="#94a3b8" fontSize={10} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
            itemStyle={{ color: '#fff', fontSize: '11px' }}
          />
          <Area type="monotone" dataKey={yAxis} stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} strokeWidth={2.5} />
        </AreaChart>
      </ResponsiveContainer>
    );
  };

  // Render Table for specific message
  const renderMessageTable = (msg: Message) => {
    if (!msg.resultData || msg.resultData.length === 0) return null;
    const processed = getProcessedRows(msg.resultData);
    const totalRows = processed.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
    const paginated = processed.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

    return (
      <div className="space-y-4">
        <div className="overflow-x-auto border border-[#334155]/60 rounded-xl max-h-[250px]">
          <table className="w-full text-left text-[11px] text-white">
            <thead className="bg-[#0f172a] text-[#94a3b8] font-mono uppercase text-[9px] border-b border-[#334155] sticky top-0">
              <tr>
                <th className="px-3 py-2.5 font-semibold text-center w-12">S.No.</th>
                {Object.keys(msg.resultData[0] || {}).map((h, i) => (
                  <th 
                    key={i} 
                    onClick={() => handleSort(h)}
                    className="px-3 py-2.5 font-semibold hover:bg-[#334155]/60 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-1">
                      {h}
                      <ArrowUpDown className="h-2.5 w-2.5 text-[#475569]" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#334155]/40 font-mono text-left">
              {paginated.map((row, rIdx) => {
                const sNo = (currentPage - 1) * rowsPerPage + rIdx + 1;
                return (
                  <tr key={rIdx} className="hover:bg-[#334155]/20">
                    <td className="px-3 py-2 text-[#94a3b8] text-center font-bold border-r border-[#334155]/20 bg-[#0f172a]/10">{sNo}</td>
                    {Object.keys(msg.resultData[0] || {}).map((h, cIdx) => (
                      <td key={cIdx} className="px-3 py-2 text-[#f8fafc]">
                        {row[h] !== null && row[h] !== undefined ? String(row[h]) : 'null'}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Table Pagination */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-[10px] font-mono text-[#94a3b8]">
            Showing {totalRows === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1}–{Math.min(currentPage * rowsPerPage, totalRows)} of {totalRows}
          </span>
          
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1 text-[#94a3b8] hover:text-white hover:bg-[#334155] border border-[#334155] rounded disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="text-[10px] font-mono text-white px-2">Page {currentPage} of {totalPages}</span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1 text-[#94a3b8] hover:text-white hover:bg-[#334155] border border-[#334155] rounded disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (!activeDataset) {
    return <EmptyDatasetState onRedirect={onRedirect} />;
  }

  const filteredHistory = queryHistory.filter((item) => {
    if (item.datasetId && item.datasetId !== activeDatasetId) return false;
    if (!historySearchTerm.trim()) return true;
    return item.query?.toLowerCase().includes(historySearchTerm.toLowerCase());
  });

  return (
    <div className="flex flex-col xl:flex-row gap-6 h-full xl:h-[calc(100vh-135px)] w-full overflow-hidden text-left">
      
      {/* LEFT COLUMN: CONVERSATION MANAGER & ACTIVE DATASET SIDEBAR */}
      <div className="xl:w-80 shrink-0 bg-[#1e293b] border border-[#334155] rounded-2xl p-4 flex flex-col gap-4 h-full overflow-y-auto xl:overflow-hidden select-none">
        
        {/* SECTION 1: CHAT SESSION HISTORY */}
        <div className="flex flex-col min-h-0 shrink-0 text-left">
          <div className="flex items-center justify-between pb-2 border-b border-[#334155]/60 shrink-0">
            <div className="flex items-center gap-2">
              <History className="h-4.5 w-4.5 text-blue-400" />
              <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">Chat Sessions</h3>
            </div>
            <button
              onClick={() => {
                setSessionId(null);
                setMessages([]);
                setInputQuery('');
                setErrorMsg('');
              }}
              className="px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600 text-[10px] font-semibold text-blue-400 hover:text-white border border-blue-500/20 rounded-md transition-all cursor-pointer flex items-center gap-1 shrink-0"
              title="Start a new chat thread"
            >
              + New Chat
            </button>
          </div>

          {/* Search Chats Input */}
          <div className="relative mt-3 shrink-0">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#94a3b8]/60" />
            <input
              type="text"
              placeholder="Search chats..."
              value={historySearchTerm}
              onChange={(e) => setHistorySearchTerm(e.target.value)}
              className="w-full bg-[#0f172a]/50 text-[11px] text-[#f8fafc] border border-[#334155] pl-8 pr-3 py-1.5 rounded-lg focus:outline-none focus:border-blue-500 placeholder-[#94a3b8]/50"
            />
          </div>

          {/* Scrollable Recent Chats History */}
          <div className="space-y-1.5 overflow-y-auto pr-1 mt-2.5 max-h-[140px] xl:max-h-[160px] min-h-[80px]">
            {filteredHistory.length === 0 ? (
              <div className="text-center py-4 px-2 bg-[#0f172a]/20 rounded-xl border border-dashed border-[#334155]/40">
                <p className="text-[10px] text-[#94a3b8] font-medium leading-normal">No history found</p>
              </div>
            ) : (
              filteredHistory.map((item) => {
                const isActive = sessionId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectHistoryItem(item)}
                    className={`p-2 rounded-lg border transition-all duration-150 cursor-pointer group relative text-left ${isActive ? 'bg-blue-600/15 border-blue-500/40' : 'bg-[#0f172a]/40 hover:bg-[#0f172a]/85 border-[#334155]/40'}`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <Bot className={`h-3 w-3 shrink-0 ${isActive ? 'text-blue-400' : 'text-[#94a3b8]'}`} />
                        <span className="text-[10px] text-[#f8fafc] font-medium leading-normal truncate flex-1">
                          {item.query}
                        </span>
                      </div>
                      <button
                        onClick={(e) => handleDeleteHistoryItem(e, item.id)}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-[#94a3b8] hover:text-rose-400 rounded transition-all cursor-pointer shrink-0"
                        title="Delete query record"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-[#334155]/60 shrink-0" />

        {/* SECTION 2: CURRENT ACTIVE DATASET */}
        <div className="flex flex-col shrink-0 text-left bg-[#0f172a]/30 border border-[#334155]/40 p-3 rounded-xl">
          <div className="flex items-center justify-between pb-1.5 border-b border-[#334155]/40 mb-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] font-bold">Active Dataset</span>
            <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
              <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse" /> Connected
            </span>
          </div>
          
          <div className="space-y-1.5 min-w-0">
            <h4 className="text-xs font-display font-bold text-white truncate" title={activeDataset.name}>
              {activeDataset.name}
            </h4>
            <div className="grid grid-cols-3 gap-1 pt-1 text-[10px] font-mono text-[#94a3b8]">
              <div>
                <span className="block text-[8px] text-[#64748b] uppercase">Rows</span>
                <span className="font-bold text-white">{(activeDataset.rowCount || 0).toLocaleString()}</span>
              </div>
              <div>
                <span className="block text-[8px] text-[#64748b] uppercase">Cols</span>
                <span className="font-bold text-white">{(activeDataset.colCount || 0).toLocaleString()}</span>
              </div>
              <div>
                <span className="block text-[8px] text-[#64748b] uppercase">Size</span>
                <span className="font-bold text-white truncate block">{activeDataset.size || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-[#334155]/60 shrink-0" />

        {/* SECTION 3: QUICK DATASET SHORTCUT ACTIONS */}
        <div className="flex-1 flex flex-col min-h-0 text-left">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] font-bold mb-2 block">Quick Actions</span>
          <div className="space-y-1.5 overflow-y-auto pr-1 flex-1">
            {[
              { label: "Generate Report", query: "Generate a strategic business and executive report", icon: FileText, color: "text-[#f59e0b] hover:bg-[#f59e0b]/10 border-[#f59e0b]/20 bg-[#f59e0b]/5" },
              { label: "Create Visualization", query: "Create visual charts and distributions of key columns", icon: BarChart3, color: "text-cyan-400 hover:bg-cyan-500/10 border-cyan-500/20 bg-cyan-500/5" },
              { label: "Predict Target", query: "Build a predictive analytics and trend forecast model", icon: Cpu, color: "text-pink-400 hover:bg-pink-500/10 border-pink-500/20 bg-pink-500/5" },
              { label: "Find Outliers", query: "Identify outliers, anomalies, and extreme values", icon: Layers, color: "text-rose-400 hover:bg-rose-500/10 border-rose-500/20 bg-rose-500/5" },
              { label: "Find Missing Values", query: "Find any missing or null values across the columns", icon: CheckCircle2, color: "text-[#10b981] hover:bg-[#10b981]/10 border-[#10b981]/20 bg-[#10b981]/5" },
              { label: "Correlation Analysis", query: "Show correlation and relationship analysis between variables", icon: TrendingUp, color: "text-[#8b5cf6] hover:bg-[#8b5cf6]/10 border-[#8b5cf6]/20 bg-[#8b5cf6]/5" },
              { label: "Summary Statistics", query: "Generate a comprehensive statistical summary of all columns", icon: Terminal, color: "text-amber-400 hover:bg-amber-500/10 border-amber-500/20 bg-amber-500/5" },
              { label: "Download Dataset", query: "", action: handleDownloadDataset, icon: Download, color: "text-blue-400 hover:bg-blue-500/10 border-blue-500/20 bg-blue-500/5" }
            ].map((act, i) => {
              const Icon = act.icon;
              return (
                <button
                  key={i}
                  onClick={() => {
                    if (act.action) {
                      act.action();
                    } else {
                      setInputQuery(act.query);
                      handleSendQuery(act.query);
                    }
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 border rounded-lg text-[10px] font-mono uppercase tracking-wider font-bold transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${act.color}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{act.label}</span>
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* RIGHT COLUMN: MAIN WORKSPACE (Pure Conversational View) */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* INDEPENDENTLY SCROLLABLE CONVERSATION AREA */}
        <div className="flex-1 overflow-y-auto pr-2 mb-4 scroll-smooth min-h-0 w-full" id="chat-messages-container">
          <div className="min-h-full flex flex-col justify-end w-full">
            {(messages.length > 0 || isProcessing) && <div className="flex-1" />}
            <div className="space-y-6 w-full">
          
          {/* WELCOME / GREETING (Clean ChatGPT/Claude style) */}
          {messages.length === 0 && !isProcessing && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 min-h-[350px]">
              <div className="p-4.5 bg-blue-500/10 text-blue-400 rounded-full border border-blue-500/20 mb-5 animate-pulse shadow-lg shadow-blue-500/5">
                <Bot className="h-10 w-10" />
              </div>
              <h2 className="text-xl font-display font-bold text-white tracking-tight">AI Data Analyst Agent</h2>
              <p className="text-sm text-[#94a3b8] mt-2.5 max-w-lg leading-relaxed">
                Welcome to your interactive chat space. Ask questions, build prediction models, generate custom visualizations, or perform deeper analysis on your active dataset: <span className="text-blue-400 font-semibold">{activeDataset.name}</span>.
              </p>
            </div>
          )}

          {/* CONVERSATION THREAD MESSAGES (Selective, natural conversation chat flow) */}
          {messages.length > 0 && (
            <div className="space-y-6 pb-2 w-full">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                
                if (isUser) {
                  return (
                    <div key={msg.id || idx} className="flex justify-end text-right">
                      <div className="max-w-[85%] bg-blue-600/10 border border-blue-500/20 p-4 rounded-xl">
                        <p className="text-[9px] font-mono text-[#3b82f6] uppercase tracking-wider font-bold mb-1">User Query</p>
                        <p className="text-[12px] text-[#f8fafc] font-semibold leading-relaxed">{msg.text}</p>
                      </div>
                    </div>
                  );
                }
                
                return (
                  <div key={msg.id || idx} className="space-y-6 text-left w-full">
                    
                    {/* Assistant response block */}
                    <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl relative w-full">
                      <div className="absolute top-0 right-0 h-32 w-32 bg-blue-500/5 rounded-full filter blur-2xl pointer-events-none" />
                      
                      <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#334155]/60">
                        <div className="flex items-center gap-2">
                          <Bot className="h-4.5 w-4.5 text-blue-400" />
                          <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">Nexus AI Assistant</h3>
                        </div>
                        {renderStatusBadge(msg)}
                      </div>

                      <div className="text-xs text-[#f8fafc]/90 leading-relaxed bg-[#0f172a]/30 p-4 rounded-xl border border-[#334155]/30">
                        <div className="whitespace-pre-line text-[12px] leading-relaxed">{msg.text}</div>
                      </div>
                    </div>

                    {/* Selective Outputs Grid: Render SQL/Code, Chart, and Table inline underneath the message */}
                    {(msg.showSql || msg.showCode || msg.showChart || msg.showTable) && (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
                        
                        {/* Code compilers */}
                        {(msg.showSql || msg.showCode) && (
                          <div className={`${(msg.showChart || msg.showTable) ? 'lg:col-span-6' : 'lg:col-span-12'} bg-[#0f172a] border border-[#334155] rounded-2xl overflow-hidden`}>
                            <div className="flex justify-between items-center bg-[#1e293b]/50 border-b border-[#334155] px-4.5 py-3">
                              <div className="flex gap-3">
                                {msg.showSql && (
                                  <button
                                    onClick={() => setCodeTab('sql')}
                                    className={`px-3 py-1.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${codeTab === 'sql' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'text-[#94a3b8] hover:text-white'}`}
                                  >
                                    PostgreSQL Compiler
                                  </button>
                                )}
                                {msg.showCode && (
                                  <button
                                    onClick={() => setCodeTab('pandas')}
                                    className={`px-3 py-1.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${codeTab === 'pandas' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-[#94a3b8] hover:text-white'}`}
                                  >
                                    Pandas Python Compiler
                                  </button>
                                )}
                              </div>
                              
                              <button
                                onClick={() => handleCopyCode(codeTab === 'sql' ? msg.sqlQuery || '' : getPandasCodeForMessage(msg))}
                                className="flex items-center gap-1.5 text-[10px] font-mono text-[#94a3b8] hover:text-white hover:bg-[#334155] px-2.5 py-1.5 rounded transition-all cursor-pointer border border-[#334155]"
                              >
                                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                                {copied ? 'Copied' : 'Copy'}
                              </button>
                            </div>

                            <div className="p-4.5">
                              {codeTab === 'sql' && msg.showSql ? (
                                <pre className="text-[11px] font-mono text-emerald-400 overflow-x-auto whitespace-pre-wrap p-3 bg-black/40 rounded-xl leading-relaxed border border-emerald-500/10 text-left">
                                  {msg.sqlQuery}
                                </pre>
                              ) : (
                                <pre className="text-[11px] font-mono text-cyan-400 overflow-x-auto whitespace-pre-wrap p-3 bg-black/40 rounded-xl leading-relaxed border border-cyan-500/10 text-left">
                                  {getPandasCodeForMessage(msg)}
                                </pre>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Visualizers (Chart + Table) */}
                        {(msg.showChart || msg.showTable) && (
                          <div className={`${(msg.showSql || msg.showCode) ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-6`}>
                            
                            {/* Visual Chart Widget */}
                            {msg.showChart && msg.chartConfig && (
                              <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl flex flex-col justify-between h-[300px]">
                                <div className="mb-4 text-left">
                                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8] flex items-center gap-1">
                                    <BarChart3 className="h-3.5 w-3.5 text-blue-400" /> Auto-Generated Visual
                                  </h3>
                                  <span className="text-[10px] text-[#94a3b8] font-mono capitalize">Mapping: {msg.chartConfig.type} ({msg.chartConfig.xAxis} x {msg.chartConfig.yAxis})</span>
                                </div>
                                
                                <div className="flex-1 h-44 mb-2">
                                  {renderAiChartForMessage(msg)}
                                </div>
                              </div>
                            )}

                            {/* Tabular Data: Interactive Table */}
                            {msg.showTable && msg.resultData && msg.resultData.length > 0 && (
                              <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl space-y-4">
                                <div className="flex justify-between items-center pb-3 border-b border-[#334155]/40">
                                  <div className="text-left">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">Compiled Rows</h3>
                                    <span className="text-[10px] font-mono text-[#94a3b8]">{msg.resultData.length} records found</span>
                                  </div>
                                  <div className="flex gap-1.5">
                                    <button
                                      onClick={() => handleExportCSVForMessage(msg)}
                                      className="p-1.5 text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#334155] rounded-lg transition-colors border border-[#334155] cursor-pointer text-xs flex items-center gap-1"
                                      title="Export CSV"
                                    >
                                      <Download className="h-3.5 w-3.5" /> CSV
                                    </button>
                                    <button
                                      onClick={() => handleExportExcelForMessage(msg)}
                                      className="p-1.5 text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#334155] rounded-lg transition-colors border border-[#334155] cursor-pointer text-xs flex items-center gap-1"
                                      title="Export Excel"
                                    >
                                      <FileSpreadsheet className="h-3.5 w-3.5" /> XLS
                                    </button>
                                    <button
                                      onClick={() => handleExportPDFForMessage(msg)}
                                      className="p-1.5 text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#334155] rounded-lg transition-colors border border-[#334155] cursor-pointer text-xs flex items-center gap-1"
                                      title="Export PDF Report"
                                    >
                                      <FileText className="h-3.5 w-3.5" /> PDF
                                    </button>
                                  </div>
                                </div>

                                <div className="relative">
                                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94a3b8]/60" />
                                  <input
                                    type="text"
                                    placeholder="Search query records..."
                                    value={searchTerm}
                                    onChange={(e) => {
                                      setSearchTerm(e.target.value);
                                      setCurrentPage(1);
                                    }}
                                    className="w-full bg-[#0f172a]/50 text-[11px] text-[#f8fafc] border border-[#334155] pl-8.5 pr-4 py-2 rounded-lg focus:outline-none focus:border-blue-500 placeholder-[#94a3b8]/50"
                                  />
                                </div>

                                {renderMessageTable(msg)}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* DYNAMIC PROGRESS LOADING STATE */}
          {isProcessing && (
            <div className="p-16 text-center bg-[#1e293b] border border-[#334155] rounded-2xl flex flex-col items-center justify-center space-y-4">
              <div className="relative flex items-center justify-center">
                <div className="h-16 w-16 rounded-full border-4 border-blue-600/20 border-t-blue-500 animate-spin" />
                <Bot className="h-6 w-6 text-blue-400 absolute animate-pulse" />
              </div>
              <div>
                <h4 className="font-display font-bold text-white tracking-tight text-sm">Nexus AI Core Computing</h4>
                <div className="flex items-center gap-2 justify-center text-xs text-blue-400 font-mono mt-2">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span className="animate-pulse">{loadingSteps[loadingStepIdx]}</span>
                </div>
              </div>
            </div>
          )}

          {/* FRIENDLY ERROR MESSAGE PANEL */}
          {errorMsg && (
            <div className="p-5 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-xl flex items-start gap-3 leading-snug text-left">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-400" />
              <div className="space-y-1">
                <p className="font-bold text-sm text-white">AI Analyst Notice</p>
                <p className="text-[#e2e8f0]/80">
                  The AI Data Analyst could not complete this request. This might happen if the query refers to columns or metrics not present in the active dataset.
                </p>
                <p className="text-[11px] text-rose-300 font-mono bg-rose-950/40 p-2 rounded-md mt-1 border border-rose-500/20">
                  Details: {errorMsg}
                </p>
                <p className="text-[10px] text-[#94a3b8] mt-1.5">
                  💡 Tip: Try asking standard questions like "Show average values", "Detect anomalies", or click one of the Quick AI Actions below!
                </p>
              </div>
            </div>
          )}

          {/* Scroll-to-bottom anchor element */}
          <div ref={messagesEndRef} className="pb-4 shrink-0" />
          </div>
          </div>
        </div>

        {/* SUBTLE SEPARATOR */}
        <div className="border-t border-[#334155]/50 my-2 shrink-0" />

        {/* STICKY BOTTOM INPUT PANEL */}
        <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl relative text-left shrink-0 shadow-xl mb-1">
          <div className="flex flex-col gap-4">
            <div className="flex-1">
              <label className="block text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] mb-1.5">Intelligent Conversational AI Query Agent</label>
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  rows={2}
                  placeholder="Show average income, visualize churn rate, detect missing values, find outliers, generate executive summary, predict customer churn..."
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendQuery();
                    }
                  }}
                  className="w-full bg-[#0f172a]/50 text-xs font-semibold text-[#f8fafc] border border-[#334155] pl-4 pr-12 py-3 rounded-lg focus:outline-none focus:border-blue-500 placeholder-[#94a3b8]/50 resize-none leading-relaxed"
                />
                <button
                  onClick={() => handleSendQuery()}
                  disabled={isProcessing || !inputQuery.trim() || !activeDatasetId}
                  className="absolute right-3 bottom-3 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-md cursor-pointer disabled:opacity-30 disabled:hover:bg-blue-600 transition-all z-10"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* DURABLE INSIGHT TOAST NOTIFICATION */}
      {saveInsightSuccess && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0f172a] border border-emerald-500/40 text-white p-4.5 rounded-xl shadow-2xl shadow-emerald-500/10 flex items-center gap-3 animate-slide-up">
          <div className="h-8 w-8 bg-emerald-500/10 text-emerald-400 rounded-lg flex items-center justify-center shrink-0">
            <Check className="h-4.5 w-4.5" />
          </div>
          <div className="text-left">
            <h5 className="text-xs font-bold">Insight Saved Successfully</h5>
            <p className="text-[10px] text-[#94a3b8] mt-0.5 font-sans">This analysis has been archived to your team's executive dashboard.</p>
          </div>
        </div>
      )}

    </div>
  );
}
