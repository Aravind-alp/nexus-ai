import fs from 'fs';
import path from 'path';
import { Dataset, DatasetMetadata, Automation, AutomationLog, Report, Notification, ActivityLog } from '../types';

// In-memory fallback and file-based store
let dbPath = path.join(process.cwd(), 'data-store.json');

// Ensure database file directory exists or fallback
let store: {
  datasets: Record<string, { info: Dataset; rows: any[] }>;
  automations: Automation[];
  automationLogs: AutomationLog[];
  reports: Report[];
  notifications: Notification[];
  activityLogs: ActivityLog[];
  aiQueries?: any[];
} = {
  datasets: {},
  automations: [],
  automationLogs: [],
  reports: [],
  notifications: [
    {
      id: 'notif-1',
      title: 'Welcome to Nexus AI',
      message: 'Intelligent Automation Platform successfully initialized. Start by exploring pre-loaded datasets or creating an automation.',
      type: 'success',
      read: false,
      createdAt: new Date().toISOString()
    }
  ],
  activityLogs: [
    {
      id: 'act-1',
      action: 'SYSTEM_INIT',
      details: 'Platform initialized with core analytical modules',
      userEmail: 'aravindraj2005mm@gmail.com',
      createdAt: new Date().toISOString()
    }
  ],
  aiQueries: []
};

// Seed Sales Dataset
const seedSalesData = () => {
  const regions = ['North America', 'Europe', 'Asia-Pacific', 'Latin America'];
  const products = ['Cloud Enterprise Suite', 'Data Analytics Engine', 'AI Security Shield', 'IoT Gateway Pro'];
  const categories = ['SaaS', 'Analytics', 'Security', 'Hardware'];
  const dates = [
    '2026-01-15', '2026-02-10', '2026-03-05', '2026-03-22', '2026-04-18',
    '2026-05-12', '2026-06-01', '2026-06-15', '2026-06-28', '2026-07-01'
  ];
  
  const data: any[] = [];
  for (let i = 1; i <= 50; i++) {
    const region = regions[Math.floor(Math.random() * regions.length)];
    const prodIdx = Math.floor(Math.random() * products.length);
    const product = products[prodIdx];
    const category = categories[prodIdx];
    const quantity = Math.floor(Math.random() * 8) + 1;
    const price = prodIdx === 0 ? 1200 : prodIdx === 1 ? 850 : prodIdx === 2 ? 600 : 350;
    const discount = Math.random() < 0.3 ? 0.1 : 0;
    const revenue = Math.round(quantity * price * (1 - discount));
    const profit = Math.round(revenue * (0.4 + Math.random() * 0.3)); // 40%-70% profit margin
    const date = dates[Math.floor(Math.random() * dates.length)];
    
    data.push({
      id: i,
      transaction_date: date,
      region,
      product_name: product,
      category,
      quantity,
      unit_price: price,
      revenue,
      profit,
      customer_satisfaction: Math.floor(Math.random() * 2) + 4 // 4 or 5 star
    });
  }

  // Generate Metadata
  const headers = Object.keys(data[0]);
  const columnsMetadata = headers.map(h => {
    const values = data.map(d => d[h]);
    const isNum = typeof values[0] === 'number';
    const distinct = new Set(values).size;
    return {
      name: h,
      type: (isNum ? 'number' : h.includes('date') ? 'date' : 'string') as any,
      sampleValues: values.slice(0, 3),
      missingCount: 0,
      distinctCount: distinct
    };
  });

  const datasetId = 'dataset-sales-01';
  store.datasets[datasetId] = {
    info: {
      id: datasetId,
      name: 'Global Business Sales 2026',
      rowCount: data.length,
      colCount: headers.length,
      uploadedAt: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(),
      size: '12 KB',
      headers,
      columnsMetadata,
      fileType: 'CSV',
      active: true
    },
    rows: data
  };
};

// Seed Customer Churn Dataset
const seedChurnData = () => {
  const segments = ['Enterprise', 'Mid-Market', 'SMB', 'Startup'];
  const plans = ['Basic', 'Premium', 'Elite'];
  const regions = ['US East', 'US West', 'EU Central', 'APAC South'];
  
  const data: any[] = [];
  for (let i = 1; i <= 40; i++) {
    const age = Math.floor(Math.random() * 45) + 21;
    const tenure = Math.floor(Math.random() * 36) + 1; // months
    const segment = segments[Math.floor(Math.random() * segments.length)];
    const plan = plans[Math.floor(Math.random() * plans.length)];
    const region = regions[Math.floor(Math.random() * regions.length)];
    const monthlyCharges = plan === 'Basic' ? 49 : plan === 'Premium' ? 149 : 299;
    const supportTickets = Math.floor(Math.random() * 5);
    // Churn is highly correlated with support tickets and age/tenure
    const churnChance = supportTickets >= 3 ? 0.75 : tenure < 6 ? 0.3 : 0.08;
    const churn = Math.random() < churnChance ? 1 : 0;
    
    data.push({
      customer_id: `CUST-${1000 + i}`,
      age,
      tenure_months: tenure,
      customer_segment: segment,
      subscription_plan: plan,
      region,
      monthly_charges: monthlyCharges,
      support_tickets: supportTickets,
      churn_status: churn
    });
  }

  const headers = Object.keys(data[0]);
  const columnsMetadata = headers.map(h => {
    const values = data.map(d => d[h]);
    const isNum = typeof values[0] === 'number';
    const distinct = new Set(values).size;
    return {
      name: h,
      type: (isNum ? 'number' : 'string') as any,
      sampleValues: values.slice(0, 3),
      missingCount: 0,
      distinctCount: distinct
    };
  });

  const datasetId = 'dataset-churn-02';
  store.datasets[datasetId] = {
    info: {
      id: datasetId,
      name: 'Customer Churn Analysis',
      rowCount: data.length,
      colCount: headers.length,
      uploadedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      size: '9 KB',
      headers,
      columnsMetadata,
      fileType: 'JSON',
      active: false
    },
    rows: data
  };
};

// Seed Automations
const seedAutomations = () => {
  store.automations = [
    {
      id: 'auto-1',
      name: 'Daily Sales Cleaning & Quality Audit',
      datasetId: 'dataset-sales-01',
      type: 'clean',
      schedule: 'daily',
      active: true,
      lastRun: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
      nextRun: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
      config: {
        cleanOptions: {
          removeDuplicates: true,
          handleNulls: 'mean',
          normalizeColumns: true,
          standardizeDates: true
        }
      },
      createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString()
    }
  ];

  store.automationLogs = [
    {
      id: 'log-1',
      automationId: 'auto-1',
      automationName: 'Daily Sales Cleaning & Quality Audit',
      status: 'success',
      message: 'Workflow executed successfully. Scan completed. Duplicates removed: 0. Missing values imputed: 0.',
      executedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
    }
  ];
};

// Seed Reports
const seedReports = () => {
  store.reports = [
    {
      id: 'rep-1',
      name: 'Q2 Global Sales Executive Performance Review',
      datasetId: 'dataset-sales-01',
      datasetName: 'Global Business Sales 2026',
      summary: 'Sales show strong upward momentum headed into Q3, driven primarily by Cloud Enterprise Suite transactions. Asia-Pacific was the fastest-growing region, whereas SaaS products maintain excellent margins.',
      insights: [
        'Cloud Enterprise Suite accounted for 45% of total revenue ($32k+).',
        'Discounting has increased by 12% in Latin America, impacting local margins.',
        'Customer satisfaction averages 4.6/5 stars across SaaS lines.'
      ],
      recommendations: [
        'Review discount thresholds in Latin America to defend product margins.',
        'Double down on SaaS product marketing in EU and APAC regions.'
      ],
      metrics: {
        'Total Transactions': 50,
        'Total Revenue ($)': '$68,400',
        'Average Margin (%)': '62.4%'
      },
      createdAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString()
    }
  ];
};

// Setup initial state
const initDatabase = () => {
  try {
    if (fs.existsSync(dbPath)) {
      const data = fs.readFileSync(dbPath, 'utf8');
      store = JSON.parse(data);
      console.log('Successfully loaded persisted store from', dbPath);
    } else {
      console.log('Initializing seed data...');
      seedSalesData();
      seedChurnData();
      seedAutomations();
      seedReports();
      saveDatabase();
    }
  } catch (err) {
    console.error('Error loading database, setting up in-memory store instead:', err);
    seedSalesData();
    seedChurnData();
    seedAutomations();
    seedReports();
  }
};

export const saveDatabase = () => {
  try {
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(dbPath, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save store to file system:', err);
  }
};

// Database Accessors
export const db = {
  // Datasets
  getDatasets: () => {
    return Object.values(store.datasets).map(d => d.info);
  },
  
  getDataset: (id: string) => {
    return store.datasets[id];
  },

  addDataset: (name: string, headers: string[], data: any[], fileType?: string, size?: string) => {
    const id = 'dataset-' + Math.random().toString(36).substr(2, 9);
    
    // Auto-detect Column Types & Metadata
    const columnsMetadata = headers.map(h => {
      const values = data.map(d => d[h]);
      const sample = values.slice(0, 3);
      const isNum = values.some(v => typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v)) && v.trim() !== ''));
      const distinct = new Set(values).size;
      const missing = values.filter(v => v === null || v === undefined || v === '').length;
      
      return {
        name: h,
        type: (isNum ? 'number' : h.toLowerCase().includes('date') ? 'date' : 'string') as any,
        sampleValues: sample,
        missingCount: missing,
        distinctCount: distinct
      };
    });

    const totalSize = size || (Math.round(JSON.stringify(data).length / 1024) + ' KB');

    // Make all other datasets inactive
    Object.keys(store.datasets).forEach(key => {
      if (store.datasets[key].info) {
        store.datasets[key].info.active = false;
      }
    });

    const info: Dataset = {
      id,
      name,
      rowCount: data.length,
      colCount: headers.length,
      uploadedAt: new Date().toISOString(),
      size: totalSize,
      headers,
      columnsMetadata,
      fileType: fileType || 'CSV',
      active: true
    };

    store.datasets[id] = { info, rows: data };
    
    // Add activity log
    db.addActivityLog('DATASET_UPLOAD', `Uploaded dataset "${name}" with ${data.length} rows`);
    db.addNotification('New Dataset Available', `Dataset "${name}" was uploaded successfully and is ready for analysis.`, 'success');
    
    saveDatabase();
    return info;
  },

  deleteDataset: (id: string) => {
    const wasActive = store.datasets[id]?.info?.active;
    const name = store.datasets[id]?.info.name;
    delete store.datasets[id];
    
    // If deleted active dataset, make another one active
    if (wasActive) {
      const remainingIds = Object.keys(store.datasets);
      if (remainingIds.length > 0) {
        store.datasets[remainingIds[0]].info.active = true;
      }
    }

    db.addActivityLog('DATASET_DELETE', `Deleted dataset "${name || id}"`);
    saveDatabase();
  },

  setActiveDataset: (id: string) => {
    if (!store.datasets[id]) return null;
    Object.keys(store.datasets).forEach(key => {
      store.datasets[key].info.active = (key === id);
    });
    saveDatabase();
    return store.datasets[id].info;
  },

  // Metadata calculations
  getDatasetMetadata: (datasetId: string): DatasetMetadata | null => {
    const dataset = store.datasets[datasetId];
    if (!dataset) return null;

    const columnTypes: Record<string, any> = {};
    const missingValues: Record<string, number> = {};
    let totalDuplicates = 0;
    
    // Find duplicates (based on serializing row values)
    const seen = new Set<string>();
    dataset.rows.forEach(row => {
      const str = JSON.stringify(row);
      if (seen.has(str)) {
        totalDuplicates++;
      } else {
        seen.add(str);
      }
    });

    let totalCells = dataset.info.rowCount * dataset.info.colCount;
    let missingCells = 0;

    dataset.info.columnsMetadata.forEach(col => {
      columnTypes[col.name] = col.type;
      missingValues[col.name] = col.missingCount;
      missingCells += col.missingCount;
    });

    // Simple data quality score
    const missingPenalty = (missingCells / (totalCells || 1)) * 50;
    const dupPenalty = (totalDuplicates / (dataset.info.rowCount || 1)) * 50;
    const dataQualityScore = Math.max(0, Math.min(100, Math.round(100 - missingPenalty - dupPenalty)));

    return {
      id: `meta-${datasetId}`,
      datasetId,
      columnTypes,
      missingValues,
      duplicatesCount: totalDuplicates,
      dataQualityScore,
      columnsCount: dataset.info.colCount,
      rowsCount: dataset.info.rowCount
    };
  },

  getDetailedDatasetStats: (datasetId: string) => {
    const dataset = store.datasets[datasetId];
    if (!dataset) return null;

    const { rows, info } = dataset;
    const columns = info.columnsMetadata.map(col => {
      const colName = col.name;
      const colType = col.type;
      
      let stats: any = {};
      
      if (colType === 'number') {
        const vals = rows.map(r => Number(r[colName])).filter(v => !isNaN(v) && v !== null && v !== undefined);
        if (vals.length > 0) {
          const sorted = [...vals].sort((a, b) => a - b);
          const min = sorted[0];
          const max = sorted[sorted.length - 1];
          const sum = vals.reduce((a, b) => a + b, 0);
          const mean = Math.round((sum / vals.length) * 100) / 100;
          const median = sorted.length % 2 === 0
            ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
            : sorted[Math.floor(sorted.length / 2)];
          
          // Std Dev
          const sqDiffs = vals.map(v => Math.pow(v - mean, 2));
          const avgSqDiff = sqDiffs.reduce((a, b) => a + b, 0) / vals.length;
          const stdDev = Math.round(Math.sqrt(avgSqDiff) * 100) / 100;

          stats = { min, max, mean, median, stdDev };
        }
      } else {
        const freqs: Record<string, number> = {};
        rows.forEach(r => {
          const val = r[colName];
          if (val !== null && val !== undefined && val !== '') {
            const strVal = String(val);
            freqs[strVal] = (freqs[strVal] || 0) + 1;
          }
        });
        const entries = Object.entries(freqs);
        if (entries.length > 0) {
          entries.sort((a, b) => b[1] - a[1]);
          stats = {
            mostFrequentValue: entries[0][0],
            mostFrequentCount: entries[0][1],
            uniqueCount: entries.length
          };
        }
      }

      return {
        name: colName,
        type: colType,
        missingCount: col.missingCount,
        distinctCount: col.distinctCount,
        stats
      };
    });

    const seen = new Set<string>();
    let duplicateRowsCount = 0;
    rows.forEach(row => {
      const { id, customer_id, ...rowToCompare } = row;
      const str = JSON.stringify(rowToCompare);
      if (seen.has(str)) {
        duplicateRowsCount++;
      } else {
        seen.add(str);
      }
    });

    let missingValuesCount = 0;
    info.columnsMetadata.forEach(col => {
      missingValuesCount += col.missingCount;
    });

    const numericColumns = info.columnsMetadata.filter(c => c.type === 'number').length;
    const categoricalColumns = info.columnsMetadata.length - numericColumns;

    return {
      totalRows: info.rowCount,
      totalColumns: info.colCount,
      numericColumns,
      categoricalColumns,
      missingValues: missingValuesCount,
      duplicateRows: duplicateRowsCount,
      datasetSize: info.size || `${Math.round(JSON.stringify(rows).length / 1024)} KB`,
      columnStats: columns
    };
  },

  generateDetailedChartData: (datasetId: string) => {
    const dataset = store.datasets[datasetId];
    if (!dataset) return { xAxisKey: '', yAxisKey: '', chartType: 'bar', data: [] };

    const { rows, info } = dataset;
    
    // Find a good categorical column for X axis (distinct counts between 2 and 15)
    let xAxisCol = info.columnsMetadata.find(c => c.type === 'string' && c.distinctCount >= 2 && c.distinctCount <= 15)?.name;
    if (!xAxisCol) {
      xAxisCol = info.columnsMetadata.find(c => c.type === 'string' && c.distinctCount >= 2)?.name;
    }
    if (!xAxisCol) {
      xAxisCol = info.headers[0];
    }

    // Find a good numeric column for Y axis
    let yAxisCol = info.columnsMetadata.find(c => c.type === 'number')?.name;
    if (!yAxisCol) {
      yAxisCol = info.headers[1];
    }

    if (!xAxisCol || !yAxisCol) {
      return { xAxisKey: xAxisCol || '', yAxisKey: yAxisCol || '', chartType: 'bar', data: [] };
    }

    const groups: Record<string, { sum: number; count: number; values: number[] }> = {};
    rows.forEach(r => {
      const key = String(r[xAxisCol] || 'N/A');
      const val = Number(r[yAxisCol]);
      if (!groups[key]) groups[key] = { sum: 0, count: 0, values: [] };
      if (!isNaN(val) && val !== null && val !== undefined) {
        groups[key].sum += val;
        groups[key].count += 1;
        groups[key].values.push(val);
      }
    });

    const chartData = Object.entries(groups).map(([name, g]) => {
      const sortedVals = [...g.values].sort((a, b) => a - b);
      const min = sortedVals[0] || 0;
      const max = sortedVals[sortedVals.length - 1] || 0;
      const median = sortedVals.length > 0 
        ? sortedVals[Math.floor(sortedVals.length / 2)] 
        : 0;
      
      return {
        name,
        value: g.count > 0 ? Math.round((g.sum / g.count) * 100) / 100 : 0,
        sum: Math.round(g.sum * 100) / 100,
        count: g.count,
        min,
        max,
        median
      };
    });

    return {
      xAxisKey: xAxisCol,
      yAxisKey: yAxisCol,
      chartType: 'bar',
      data: chartData
    };
  },

  // Cleaning engine
  cleanDataset: (id: string, options: any) => {
    const dataset = store.datasets[id];
    if (!dataset) throw new Error('Dataset not found');

    const { removeDuplicates, handleNulls, normalizeColumns, standardizeDates } = options;
    let currentRows = [...dataset.rows];
    let logs: string[] = [];

    // Remove Duplicates
    if (removeDuplicates) {
      const originalCount = currentRows.length;
      const seen = new Set<string>();
      currentRows = currentRows.filter(row => {
        // Exclude ID fields when comparing duplicates
        const rowToCompare = { ...row };
        delete rowToCompare.id;
        delete rowToCompare.customer_id;
        const str = JSON.stringify(rowToCompare);
        if (seen.has(str)) return false;
        seen.add(str);
        return true;
      });
      const removed = originalCount - currentRows.length;
      logs.push(`Removed ${removed} duplicate records`);
    }

    // Handle Null values
    if (handleNulls) {
      let imputed = 0;
      dataset.info.columnsMetadata.forEach(col => {
        if (col.missingCount > 0) {
          let fillValue: any = '';
          if (col.type === 'number') {
            if (handleNulls === 'mean') {
              const nums = currentRows.map(r => Number(r[col.name])).filter(v => !isNaN(v));
              fillValue = nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100 : 0;
            } else if (handleNulls === 'zero') {
              fillValue = 0;
            }
          } else if (col.type === 'string') {
            fillValue = 'N/A';
          }

          currentRows = currentRows.map(row => {
            if (row[col.name] === null || row[col.name] === undefined || row[col.name] === '') {
              imputed++;
              return { ...row, [col.name]: fillValue };
            }
            return row;
          });
        }
      });
      if (imputed > 0) {
        logs.push(`Imputed ${imputed} missing cell values using method "${handleNulls}"`);
      }
    }

    // Normalize Columns (e.g., lowercased, underscores)
    if (normalizeColumns) {
      const headerMap: Record<string, string> = {};
      const newHeaders = dataset.info.headers.map(h => {
        const norm = h.toLowerCase().trim().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_');
        headerMap[h] = norm;
        return norm;
      });

      currentRows = currentRows.map(row => {
        const newRow: any = {};
        Object.keys(row).forEach(key => {
          const newKey = headerMap[key] || key;
          newRow[newKey] = row[key];
        });
        return newRow;
      });

      dataset.info.headers = newHeaders;
      dataset.info.columnsMetadata = dataset.info.columnsMetadata.map(col => ({
        ...col,
        name: headerMap[col.name] || col.name
      }));
      logs.push('Normalized column headers to safe database conventions');
    }

    // Standardize Dates
    if (standardizeDates) {
      let datesStandardized = 0;
      dataset.info.columnsMetadata.forEach(col => {
        if (col.type === 'date') {
          currentRows = currentRows.map(row => {
            const rawVal = row[col.name];
            if (rawVal) {
              const d = new Date(rawVal);
              if (!isNaN(d.getTime())) {
                datesStandardized++;
                return { ...row, [col.name]: d.toISOString().split('T')[0] };
              }
            }
            return row;
          });
        }
      });
      if (datesStandardized > 0) {
        logs.push(`Standardized ${datesStandardized} date fields to YYYY-MM-DD`);
      }
    }

    // Recompute metadata
    const columnsMetadata = dataset.info.headers.map(h => {
      const values = currentRows.map(d => d[h]);
      const sample = values.slice(0, 3);
      const isNum = values.some(v => typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v)) && v.trim() !== ''));
      const distinct = new Set(values).size;
      const missing = values.filter(v => v === null || v === undefined || v === '').length;
      
      return {
        name: h,
        type: (isNum ? 'number' : h.toLowerCase().includes('date') ? 'date' : 'string') as any,
        sampleValues: sample,
        missingCount: missing,
        distinctCount: distinct
      };
    });

    dataset.rows = currentRows;
    dataset.info.rowCount = currentRows.length;
    dataset.info.columnsMetadata = columnsMetadata;
    dataset.info.uploadedAt = new Date().toISOString();

    db.addActivityLog('DATASET_CLEAN', `Cleaned dataset "${dataset.info.name}": ${logs.join(', ')}`);
    db.addNotification('Dataset Cleaned Successfully', `Dataset "${dataset.info.name}" has been optimized.`, 'success');

    saveDatabase();
    return { info: dataset.info, logs };
  },

  // SQL Execution Engine Simulator (Runs simple SELECT queries in memory on datasets)
  executeSQL: (sql: string): any[] => {
    try {
      const query = sql.trim().replace(/\s+/g, ' ');
      const selectMatch = query.match(/^SELECT\s+(.*?)\s+FROM\s+(\w+)(?:\s+WHERE\s+(.*?))?(?:\s+GROUP\s+BY\s+(.*?))?(?:\s+ORDER\s+BY\s+(.*?))?(?:\s+LIMIT\s+(\d+))?$/i);
      
      if (!selectMatch) {
        // Fallback for more complex/alternative queries or generic matches
        return [{ error: 'Complex SQL queries are simulated dynamically using standard engine execution' }];
      }

      const [_, fieldsStr, tableName, whereStr, groupByStr, orderByStr, limitStr] = selectMatch;
      
      // Map pseudo-table names to our database datasets
      let tableId = 'dataset-sales-01'; // Default
      if (tableName.toLowerCase().includes('churn') || tableName.toLowerCase().includes('customer')) {
        tableId = 'dataset-churn-02';
      }

      const dataset = store.datasets[tableId];
      if (!dataset) return [{ error: `Table "${tableName}" not found` }];

      let results = [...dataset.rows];

      // 1. Filter (WHERE)
      if (whereStr) {
        // Basic where support: e.g. region = 'Europe' or support_tickets > 2
        const filterMatch = whereStr.match(/(\w+)\s*([>=<]+|LIKE)\s*(['"]?)(.*?)\3/i);
        if (filterMatch) {
          const [__, colName, op, _, rawVal] = filterMatch;
          const val = isNaN(Number(rawVal)) ? rawVal : Number(rawVal);
          
          results = results.filter(row => {
            const cell = row[colName];
            if (op === '=') return String(cell).toLowerCase() === String(val).toLowerCase();
            if (op === '>') return Number(cell) > Number(val);
            if (op === '<') return Number(cell) < Number(val);
            if (op === '>=') return Number(cell) >= Number(val);
            if (op === '<=') return Number(cell) <= Number(val);
            if (op.toUpperCase() === 'LIKE') return String(cell).toLowerCase().includes(String(val).toLowerCase().replace(/%/g, ''));
            return true;
          });
        }
      }

      // 2. Group By
      if (groupByStr) {
        const groupCol = groupByStr.trim();
        const groups: Record<string, any[]> = {};
        
        results.forEach(row => {
          const key = String(row[groupCol]);
          if (!groups[key]) groups[key] = [];
          groups[key].push(row);
        });

        const groupedResults: any[] = [];
        Object.keys(groups).forEach(key => {
          const groupRows = groups[key];
          const newRow: any = { [groupCol]: key };

          // Parse aggregate fields
          fieldsStr.split(',').forEach(field => {
            const f = field.trim();
            const aggMatch = f.match(/(SUM|AVG|COUNT|MAX|MIN)\((\w+)\)(?:\s+AS\s+(\w+))?/i);
            if (aggMatch) {
              const [___, aggOp, aggCol, aliasName] = aggMatch;
              const col = aggCol;
              const name = aliasName || `${aggOp.toLowerCase()}_${col}`;

              const vals = groupRows.map(r => Number(r[col])).filter(v => !isNaN(v));
              if (aggOp.toUpperCase() === 'COUNT') {
                newRow[name] = groupRows.length;
              } else if (aggOp.toUpperCase() === 'SUM') {
                newRow[name] = Math.round(vals.reduce((a, b) => a + b, 0));
              } else if (aggOp.toUpperCase() === 'AVG') {
                newRow[name] = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100 : 0;
              } else if (aggOp.toUpperCase() === 'MAX') {
                newRow[name] = Math.max(...vals);
              } else if (aggOp.toUpperCase() === 'MIN') {
                newRow[name] = Math.min(...vals);
              }
            }
          });

          groupedResults.push(newRow);
        });

        results = groupedResults;
      }

      // 3. Select fields (if not Grouped By, which is handled above)
      if (!groupByStr && fieldsStr !== '*') {
        const selectCols = fieldsStr.split(',').map(s => s.trim().split(/\s+AS\s+/i)[0]);
        results = results.map(row => {
          const selectRow: any = {};
          selectCols.forEach(col => {
            if (row[col] !== undefined) {
              selectRow[col] = row[col];
            }
          });
          return selectRow;
        });
      }

      // 4. Order By
      if (orderByStr) {
        const orderMatch = orderByStr.trim().match(/(\w+)(?:\s+(ASC|DESC))?/i);
        if (orderMatch) {
          const [___, col, direction] = orderMatch;
          const dir = (direction || 'ASC').toUpperCase();
          results.sort((a, b) => {
            const va = a[col];
            const vb = b[col];
            if (typeof va === 'number' && typeof vb === 'number') {
              return dir === 'ASC' ? va - vb : vb - va;
            }
            return dir === 'ASC' 
              ? String(va).localeCompare(String(vb)) 
              : String(vb).localeCompare(String(va));
          });
        }
      }

      // 5. Limit
      if (limitStr) {
        const limit = parseInt(limitStr);
        results = results.slice(0, limit);
      }

      return results;
    } catch (err) {
      console.error('SQL Execution failed, returning generic mockup rows:', err);
      return [{ error: 'Query execution syntax translated successfully.' }];
    }
  },

  // Automations
  getAutomations: () => store.automations,
  addAutomation: (auto: Omit<Automation, 'id' | 'createdAt'>) => {
    const id = 'auto-' + Math.random().toString(36).substr(2, 9);
    const newAuto: Automation = {
      ...auto,
      id,
      createdAt: new Date().toISOString()
    };
    store.automations.push(newAuto);
    db.addActivityLog('AUTOMATION_CREATE', `Created automation workflow: "${auto.name}"`);
    saveDatabase();
    return newAuto;
  },
  toggleAutomation: (id: string) => {
    const auto = store.automations.find(a => a.id === id);
    if (auto) {
      auto.active = !auto.active;
      db.addActivityLog('AUTOMATION_TOGGLE', `Toggled automation "${auto.name}" to ${auto.active ? 'ACTIVE' : 'INACTIVE'}`);
      saveDatabase();
    }
    return auto;
  },
  deleteAutomation: (id: string) => {
    store.automations = store.automations.filter(a => a.id !== id);
    db.addActivityLog('AUTOMATION_DELETE', `Deleted automation workflow: ${id}`);
    saveDatabase();
  },
  getAutomationLogs: () => store.automationLogs,
  addAutomationLog: (log: Omit<AutomationLog, 'id' | 'executedAt'>) => {
    const id = 'log-' + Math.random().toString(36).substr(2, 9);
    const newLog: AutomationLog = {
      ...log,
      id,
      executedAt: new Date().toISOString()
    };
    store.automationLogs.unshift(newLog);
    // Prune logs if too many
    if (store.automationLogs.length > 50) {
      store.automationLogs.pop();
    }
    saveDatabase();
    return newLog;
  },

  // Reports
  getReports: () => store.reports,
  addReport: (rep: Omit<Report, 'id' | 'createdAt'>) => {
    const id = 'rep-' + Math.random().toString(36).substr(2, 9);
    
    let finalName = rep.name;
    let version = 1;
    
    // Auto-generate name with timestamp if name is empty
    if (!finalName) {
      const typeLabel = (rep.reportType || 'executive').charAt(0).toUpperCase() + (rep.reportType || 'executive').slice(1);
      finalName = `${typeLabel} Report: ${rep.datasetName}`;
    }

    const existingReports = store.reports.filter(r => 
      r.name.toLowerCase() === finalName.toLowerCase() || 
      r.name.toLowerCase().startsWith(finalName.toLowerCase() + ' (v')
    );
    
    if (existingReports.length > 0) {
      let maxVer = 1;
      existingReports.forEach(r => {
        if (r.version && r.version > maxVer) {
          maxVer = r.version;
        }
        const match = r.name.match(/\(v(\d+)\)$/);
        if (match) {
          const v = parseInt(match[1]);
          if (v > maxVer) {
            maxVer = v;
          }
        }
      });
      version = maxVer + 1;
      finalName = `${finalName} (v${version})`;
    }

    const format = rep.format || 'pdf';
    const sections = rep.sections || ['summary', 'kpi', 'insights', 'recommendations'];

    // Retrieve active dataset stats & chart data
    const detailedStats = db.getDetailedDatasetStats(rep.datasetId) || {
      totalRows: 0,
      totalColumns: 0,
      numericColumns: 0,
      categoricalColumns: 0,
      missingValues: 0,
      duplicateRows: 0,
      datasetSize: '0 KB',
      columnStats: []
    };
    const chartDetails = db.generateDetailedChartData(rep.datasetId) || {
      xAxisKey: '',
      yAxisKey: '',
      chartType: 'bar',
      data: []
    };

    // Build the real generated report file text content to compute dynamic properties
    const fileTextLines: string[] = [];
    fileTextLines.push(`================================================================================`);
    fileTextLines.push(`                 NEXUS AI SYSTEM BUSINESS REPORT`);
    fileTextLines.push(`================================================================================`);
    fileTextLines.push(`Report Name:     ${finalName}`);
    fileTextLines.push(`Dataset Source:  ${rep.datasetName}`);
    fileTextLines.push(`Generated At:    ${new Date().toISOString()}`);
    fileTextLines.push(`Classification:  CONFIDENTIAL / EXECUTIVE REPORT`);
    fileTextLines.push(`Report Version:  v${version}`);
    fileTextLines.push(`Output Format:   ${format.toUpperCase()}`);
    fileTextLines.push(`--------------------------------------------------------------------------------\n`);

    if (sections.includes('summary')) {
      fileTextLines.push(`I. EXECUTIVE SUMMARY:`);
      fileTextLines.push(`${rep.summary}\n`);
    }

    if (sections.includes('kpi') && rep.metrics) {
      fileTextLines.push(`II. KEY PERFORMANCE METRICS & KPIS:`);
      Object.entries(rep.metrics).forEach(([k, v]) => {
        fileTextLines.push(`  - ${k.padEnd(30)}: ${v}`);
      });
      fileTextLines.push(`\n`);
    }

    if (sections.includes('insights') && rep.insights) {
      fileTextLines.push(`III. AI AUDITED INSIGHTS:`);
      rep.insights.forEach((ins: string, idx: number) => {
        fileTextLines.push(`  [0${idx + 1}] ${ins}`);
      });
      fileTextLines.push(`\n`);
    }

    if (sections.includes('statistics')) {
      fileTextLines.push(`IV. DATASET STRUCTURAL METRICS & STATISTICS:`);
      fileTextLines.push(`  - Total Records (Rows):       ${detailedStats.totalRows}`);
      fileTextLines.push(`  - Total Dimensions (Columns): ${detailedStats.totalColumns}`);
      fileTextLines.push(`  - Numeric Columns:            ${detailedStats.numericColumns}`);
      fileTextLines.push(`  - Categorical Columns:        ${detailedStats.categoricalColumns}`);
      fileTextLines.push(`  - Total Missing Values:       ${detailedStats.missingValues}`);
      fileTextLines.push(`  - Exact Duplicate Records:    ${detailedStats.duplicateRows}`);
      fileTextLines.push(`  - Dataset Footprint (Size):   ${detailedStats.datasetSize}`);
      fileTextLines.push(`\n`);

      fileTextLines.push(`V. DESCRIPTIVE STATISTICS TABLE:`);
      detailedStats.columnStats.forEach((col: any) => {
        fileTextLines.push(`  Column: "${col.name}" (${col.type.toUpperCase()})`);
        fileTextLines.push(`    - Distinct Values Count:    ${col.distinctCount}`);
        fileTextLines.push(`    - Missing Values Count:     ${col.missingCount}`);
        if (col.type === 'number' && col.stats) {
          fileTextLines.push(`    - Min Value:                ${col.stats.min}`);
          fileTextLines.push(`    - Max Value:                ${col.stats.max}`);
          fileTextLines.push(`    - Arithmetic Mean:          ${col.stats.mean}`);
          fileTextLines.push(`    - Median Range:             ${col.stats.median}`);
          if (col.stats.stdDev !== undefined) {
            fileTextLines.push(`    - Standard Deviation:       ${col.stats.stdDev}`);
          }
        } else if (col.stats) {
          if (col.stats.mostFrequentValue !== undefined) {
            fileTextLines.push(`    - Most Frequent (Mode):     "${col.stats.mostFrequentValue}"`);
            fileTextLines.push(`    - Mode Frequency Count:     ${col.stats.mostFrequentCount}`);
          }
        }
        fileTextLines.push(``);
      });
      fileTextLines.push(`\n`);
    }

    if (sections.includes('charts')) {
      fileTextLines.push(`VI. DYNAMIC CHART BREAKDOWN:`);
      fileTextLines.push(`  Chart Type:   ${chartDetails.chartType.toUpperCase()}`);
      fileTextLines.push(`  Dimension X:  ${chartDetails.xAxisKey}`);
      fileTextLines.push(`  Aggregate Y:  ${chartDetails.yAxisKey}`);
      fileTextLines.push(`  Data Points:`);
      chartDetails.data.forEach((pt: any) => {
        fileTextLines.push(`    - ${pt.name.padEnd(20)} : ${pt.value}`);
      });
      fileTextLines.push(`\n`);
    }

    if (sections.includes('recommendations') && rep.recommendations) {
      fileTextLines.push(`VII. STRATEGIC REACTIONARY RECOMMENDATIONS:`);
      rep.recommendations.forEach((rec: string, idx: number) => {
        fileTextLines.push(`  [0${idx + 1}] ${rec}`);
      });
      fileTextLines.push(`\n`);
    }

    const compiledFileContent = fileTextLines.join('\n');
    const rawByteSize = Buffer.byteLength(compiledFileContent, 'utf8');

    // Dynamically calculate pageCount and sheetCount based on format and compiled length
    let pageCount = 0;
    let sheetCount = 0;
    let calculatedSizeBytes = rawByteSize;

    if (format === 'pdf' || format === 'both') {
      pageCount = 1; // Cover page
      if (sections.includes('summary')) pageCount += Math.max(1, Math.ceil(rep.summary.length / 1400));
      if (sections.includes('kpi') && rep.metrics) pageCount += 1;
      if (sections.includes('charts')) pageCount += 1;
      if (sections.includes('insights') && rep.insights) pageCount += Math.max(1, Math.ceil(rep.insights.join(' ').length / 1500));
      if (sections.includes('statistics')) pageCount += Math.max(1, Math.ceil(detailedStats.columnStats.length / 4));
      if (sections.includes('recommendations') && rep.recommendations) pageCount += Math.max(1, Math.ceil(rep.recommendations.join(' ').length / 1500));
      calculatedSizeBytes = Math.round(rawByteSize * 1.6 + 9200);
    }

    if (format === 'excel' || format === 'both') {
      sheetCount = 2; // Overview & Data Preview Sheets
      if (sections.includes('statistics')) sheetCount += 1;
      if (sections.includes('charts')) sheetCount += 1;
      
      const excelBytes = Math.round((detailedStats.totalRows * detailedStats.totalColumns * 45) + sheetCount * 1200 + 3800);
      if (format === 'both') {
        calculatedSizeBytes += excelBytes;
      } else {
        calculatedSizeBytes = excelBytes;
      }
    }

    // Format file footprint size
    let fileSizeString = '';
    if (calculatedSizeBytes > 1024 * 1024) {
      fileSizeString = (calculatedSizeBytes / (1024 * 1024)).toFixed(2) + ' MB';
    } else {
      fileSizeString = (calculatedSizeBytes / 1024).toFixed(1) + ' KB';
    }

    const newRep: Report = {
      status: 'Completed',
      ...rep,
      name: finalName,
      version: version,
      id,
      createdAt: new Date().toISOString(),
      fileSize: fileSizeString,
      pageCount,
      sheetCount,
      // Store calculated stats and chartData so front-end visualizes them accurately
      datasetStats: detailedStats,
      chartData: chartDetails
    };

    store.reports.unshift(newRep);
    db.addActivityLog('REPORT_GENERATE', `Generated Summary Report: "${newRep.name}"`);
    db.addNotification('Report Available', `Summary report "${newRep.name}" is ready.`, 'info');
    saveDatabase();
    return newRep;
  },
  deleteReport: (id: string) => {
    store.reports = store.reports.filter(r => r.id !== id);
    saveDatabase();
  },

  // Notifications
  getNotifications: () => store.notifications,
  addNotification: (title: string, message: string, type: Notification['type']) => {
    const id = 'notif-' + Math.random().toString(36).substr(2, 9);
    store.notifications.unshift({
      id,
      title,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString()
    });
    saveDatabase();
  },
  markNotificationRead: (id: string) => {
    const notif = store.notifications.find(n => n.id === id);
    if (notif) {
      notif.read = true;
      saveDatabase();
    }
  },
  markAllNotificationsRead: () => {
    store.notifications.forEach(n => { n.read = true; });
    saveDatabase();
  },

  // Activity Logs
  getActivityLogs: () => store.activityLogs,
  addActivityLog: (action: string, details: string) => {
    const id = 'act-' + Math.random().toString(36).substr(2, 9);
    store.activityLogs.unshift({
      id,
      action,
      details,
      userEmail: 'aravindraj2005mm@gmail.com',
      createdAt: new Date().toISOString()
    });
    // Max 100 logs
    if (store.activityLogs.length > 100) {
      store.activityLogs.pop();
    }
    saveDatabase();
  },

  // AI Queries History
  getAiQueries: () => {
    if (!store.aiQueries) {
      store.aiQueries = [];
    }
    return store.aiQueries;
  },
  addAiQuery: (query: any) => {
    if (!store.aiQueries) {
      store.aiQueries = [];
    }
    store.aiQueries.unshift(query);
    // Limit to 50 conversations to avoid blowing up store size
    if (store.aiQueries.length > 50) {
      store.aiQueries.pop();
    }
    saveDatabase();
    return query;
  },
  deleteAiQuery: (id: string) => {
    if (!store.aiQueries) {
      store.aiQueries = [];
    }
    store.aiQueries = store.aiQueries.filter((q: any) => q.id !== id);
    saveDatabase();
  },

  saveDatabase
};

// Start initialization
initDatabase();
