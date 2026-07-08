import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

import { db } from './src/server/db';
import { gemini } from './src/server/gemini';
import { automationRunner } from './src/server/automation';
import { analytics } from './src/server/analytics';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Midleware for JSON payloads (max 20mb for datasets)
  app.use(express.json({ limit: '20mb' }));

  // --- API ROUTING ENDPOINTS ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 1. DATASETS ENDPOINTS
  app.get('/api/datasets', (req, res) => {
    try {
      const list = db.getDatasets();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/datasets/:id', (req, res) => {
    try {
      const dataset = db.getDataset(req.params.id);
      if (!dataset) {
        return res.status(404).json({ error: 'Dataset not found' });
      }
      res.json(dataset);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/datasets/:id/metadata', (req, res) => {
    try {
      const meta = db.getDatasetMetadata(req.params.id);
      if (!meta) {
        return res.status(404).json({ error: 'Dataset metadata not found' });
      }
      res.json(meta);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/datasets', (req, res) => {
    try {
      const { name, headers, data, fileType, size } = req.body;
      if (!name || !headers || !data || !Array.isArray(data)) {
        return res.status(400).json({ error: 'Missing name, headers, or rows payload' });
      }
      const newDataset = db.addDataset(name, headers, data, fileType, size);
      res.status(201).json(newDataset);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/datasets/:id', (req, res) => {
    try {
      db.deleteDataset(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/datasets/:id/active', (req, res) => {
    try {
      const result = db.setActiveDataset(req.params.id);
      if (!result) {
        return res.status(404).json({ error: 'Dataset not found' });
      }
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/datasets/:id/clean', (req, res) => {
    try {
      const { removeDuplicates, handleNulls, normalizeColumns, standardizeDates } = req.body;
      const result = db.cleanDataset(req.params.id, {
        removeDuplicates,
        handleNulls,
        normalizeColumns,
        standardizeDates
      });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 2. AI QUERY AGENT ENDPOINT
  app.post('/api/ai/query', async (req, res) => {
    try {
      const { query, datasetId, sessionId, messages = [] } = req.body;
      if (!query || !datasetId) {
        return res.status(400).json({ error: 'Missing query or datasetId' });
      }

      const datasetPkg = db.getDataset(datasetId);
      if (!datasetPkg) {
        return res.status(404).json({ error: 'Dataset not found' });
      }

      const { info, rows } = datasetPkg;

      // Construct a clean schema string for Gemini
      const colsSchema = info.columnsMetadata.map(c => 
        `- Column: "${c.name}", Type: "${c.type}", Distinct values: ${c.distinctCount}, Missing values: ${c.missingCount}`
      ).join('\n');

      // Call our unified dynamic analytics executor with message history
      const analyticsResult = await gemini.executeAiAnalytics(
        query,
        info.name,
        info.headers,
        colsSchema,
        rows.slice(0, 3), // 3 sample rows
        rows, // all rows for javascript execution
        messages
      );

      // Create message objects for this turn
      const userMsgId = 'msg-u-' + Math.random().toString(36).substr(2, 9);
      const assistantMsgId = 'msg-a-' + Math.random().toString(36).substr(2, 9);

      const userMessage = {
        id: userMsgId,
        role: 'user',
        text: query,
        createdAt: new Date().toISOString()
      };

      const assistantMessage = {
        id: assistantMsgId,
        role: 'assistant',
        text: analyticsResult.text,
        status: analyticsResult.status || 'success',
        showSql: analyticsResult.showSql,
        sqlQuery: analyticsResult.sqlQuery,
        showCode: analyticsResult.showCode,
        dataframeCode: analyticsResult.dataframeCode,
        showChart: analyticsResult.showChart,
        chartConfig: analyticsResult.chartConfig,
        showTable: analyticsResult.showTable,
        showReport: analyticsResult.showReport,
        resultData: analyticsResult.resultData,
        analysisDetails: analyticsResult.analysis,
        recommendation: analyticsResult.recommendation,
        createdAt: new Date().toISOString()
      };

      let finalSessionId = sessionId;
      let sessionRecord = null;

      if (finalSessionId) {
        sessionRecord = db.getAiQueries().find((q: any) => q.id === finalSessionId);
      }

      if (sessionRecord) {
        // Append messages to existing session
        if (!sessionRecord.messages) {
          sessionRecord.messages = [];
        }
        sessionRecord.messages.push(userMessage, assistantMessage);
        sessionRecord.createdAt = new Date().toISOString();
        // Keep updated aggregate compatibility values for safety
        sessionRecord.status = analyticsResult.status || 'success';
        sessionRecord.sqlQuery = analyticsResult.sqlQuery;
        sessionRecord.dataframeCode = analyticsResult.dataframeCode;
        sessionRecord.resultData = analyticsResult.resultData;
        sessionRecord.chartConfig = analyticsResult.chartConfig;
        sessionRecord.explanation = analyticsResult.text;
        sessionRecord.analysisDetails = analyticsResult.analysis;
        sessionRecord.recommendation = analyticsResult.recommendation;
        db.saveDatabase();
      } else {
        // Create a fresh session
        finalSessionId = 'session-' + Math.random().toString(36).substr(2, 9);
        sessionRecord = {
          id: finalSessionId,
          datasetId,
          query: query, // Use the very first query as the session list title
          createdAt: new Date().toISOString(),
          messages: [userMessage, assistantMessage],
          status: analyticsResult.status || 'success',
          sqlQuery: analyticsResult.sqlQuery,
          dataframeCode: analyticsResult.dataframeCode,
          resultData: analyticsResult.resultData,
          chartConfig: analyticsResult.chartConfig,
          explanation: analyticsResult.text,
          analysisDetails: analyticsResult.analysis,
          recommendation: analyticsResult.recommendation
        };
        db.addAiQuery(sessionRecord);
      }

      db.addActivityLog('AI_QUERY', `Executed AI Natural Language Query: "${query}"`);

      res.json({
        sessionId: finalSessionId,
        message: assistantMessage,
        messages: sessionRecord.messages,
        analysis: sessionRecord
      });
    } catch (err: any) {
      console.error('AI Query failed:', err);
      res.status(500).json({ error: err.message || 'AI processing encountered an error' });
    }
  });

  // Get AI query history
  app.get('/api/ai/queries', (req, res) => {
    try {
      res.json(db.getAiQueries ? db.getAiQueries() : []);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Delete an AI query from history
  app.delete('/api/ai/queries/:id', (req, res) => {
    try {
      if (db.deleteAiQuery) {
        db.deleteAiQuery(req.params.id);
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Visual Analytics - AI Visualization Endpoint
  app.post('/api/ai/visualize', async (req, res) => {
    try {
      const { query, datasetId } = req.body;
      if (!query || !datasetId) {
        return res.status(400).json({ error: 'Missing query or datasetId' });
      }
      const datasetPkg = db.getDataset(datasetId);
      if (!datasetPkg) {
        return res.status(404).json({ error: 'Dataset not found' });
      }
      const mapping = await gemini.generateVisualMapping(query, datasetPkg.info.name, datasetPkg.info.columnsMetadata);
      res.json(mapping);
    } catch (err: any) {
      console.error('AI Visualize failed:', err);
      res.status(500).json({ error: err.message || 'Error generating mapping' });
    }
  });

  // Visual Analytics - AI Recommendations Endpoint
  app.post('/api/ai/recommendations', async (req, res) => {
    try {
      const { datasetId } = req.body;
      if (!datasetId) {
        return res.status(400).json({ error: 'Missing datasetId' });
      }
      const datasetPkg = db.getDataset(datasetId);
      if (!datasetPkg) {
        return res.status(404).json({ error: 'Dataset not found' });
      }
      const recommendations = await gemini.generateChartRecommendations(datasetPkg.info.name, datasetPkg.info.columnsMetadata);
      res.json(recommendations);
    } catch (err: any) {
      console.error('AI Recommendations failed:', err);
      res.status(500).json({ error: err.message || 'Error generating recommendations' });
    }
  });

  // Visual Analytics - AI Insights Endpoint
  app.post('/api/ai/insights', async (req, res) => {
    try {
      const { datasetId, xAxisKey, yAxisKey, aggregateMode, chartType, data } = req.body;
      if (!datasetId || !xAxisKey || !yAxisKey || !aggregateMode || !chartType || !data) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }
      const datasetPkg = db.getDataset(datasetId);
      if (!datasetPkg) {
        return res.status(404).json({ error: 'Dataset not found' });
      }
      const insights = await gemini.generateChartInsights(datasetPkg.info.name, xAxisKey, yAxisKey, aggregateMode, chartType, data);
      res.json(insights);
    } catch (err: any) {
      console.error('AI Insights failed:', err);
      res.status(500).json({ error: err.message || 'Error generating insights' });
    }
  });

  // 3. INTELLIGENT AUTOMATION CENTER ENDPOINTS
  app.get('/api/automations', (req, res) => {
    res.json(db.getAutomations());
  });

  app.post('/api/automations', (req, res) => {
    try {
      const newAuto = db.addAutomation(req.body);
      res.status(201).json(newAuto);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/automations/:id/toggle', (req, res) => {
    try {
      const toggled = db.toggleAutomation(req.params.id);
      res.json(toggled);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/automations/:id/run', async (req, res) => {
    try {
      const log = await automationRunner.triggerAutomation(req.params.id);
      res.json(log);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/automations/:id', (req, res) => {
    try {
      db.deleteAutomation(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/automations/logs', (req, res) => {
    res.json(db.getAutomationLogs());
  });

  // Download a generated file
  app.get('/api/automations/files/:type/:id/download', (req, res) => {
    try {
      const { type, id } = req.params;
      const filename = req.query.filename as string || 'download';

      if (type === 'dataset') {
        const datasetPkg = db.getDataset(id);
        if (!datasetPkg) {
          return res.status(404).json({ error: 'Dataset not found' });
        }
        // Build CSV string
        const { info, rows } = datasetPkg;
        const csvRows = [info.headers.join(',')];
        rows.forEach(r => {
          const line = info.headers.map(h => {
            const val = r[h];
            if (val === null || val === undefined) return '';
            const strVal = String(val).replace(/"/g, '""');
            return strVal.includes(',') || strVal.includes('\n') || strVal.includes('"') ? `"${strVal}"` : strVal;
          }).join(',');
          csvRows.push(line);
        });
        const csvContent = csvRows.join('\n');
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(csvContent);
      } else if (type === 'report') {
        const reports = db.getReports();
        const report = reports.find(r => r.id === id);
        if (!report) {
          return res.status(404).json({ error: 'Report not found' });
        }
        // Build a beautifully formatted markdown/text report
        const docText = `================================================================================
                        NEXUS AI SYSTEM AUDIT REPORT
================================================================================
Report Name:    ${report.name}
Dataset Source: ${report.datasetName}
Generated At:   ${new Date(report.createdAt).toLocaleString()}
Classification: CONFIDENTIAL / ANALYTICAL INSIGHTS
--------------------------------------------------------------------------------

EXECUTIVE SUMMARY:
${report.summary}

--------------------------------------------------------------------------------
KEY AUDITED INSIGHTS:
${report.insights.map((ins, i) => `  [0${i + 1}] ${ins}`).join('\n\n')}

--------------------------------------------------------------------------------
STRATEGIC ACTIONABLE RECOMMENDATIONS:
${report.recommendations.map((rec, i) => `  [0${i + 1}] ${rec}`).join('\n\n')}

--------------------------------------------------------------------------------
CORE METRICS & KEY PERFORMANCE INDICATORS:
${Object.entries(report.metrics).map(([k, v]) => `  - ${k.padEnd(25)}: ${v}`).join('\n')}

================================================================================
                 Generated by Nexus AI Automation Platform (UTC)
================================================================================`;
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(docText);
      }

      res.status(400).json({ error: 'Unsupported file download type' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 4. REPORT CENTER ENDPOINTS
  app.get('/api/reports', (req, res) => {
    res.json(db.getReports());
  });

  app.post('/api/reports', async (req, res) => {
    try {
      const { name, datasetId, reportType = 'executive', format = 'pdf', sections = [] } = req.body;
      const datasetPkg = db.getDataset(datasetId);
      if (!datasetPkg) {
        return res.status(404).json({ error: 'Dataset not found' });
      }

      const detailedStats = db.getDetailedDatasetStats(datasetId);
      const chartDetails = db.generateDetailedChartData(datasetId);
      const baseMeta = db.getDatasetMetadata(datasetId) || { rowsCount: datasetPkg.rows.length, columnsCount: datasetPkg.info.colCount, dataQualityScore: 90 };
      const meta = {
        ...baseMeta,
        detailedStats,
        chartDetails
      };

      const reportContent = await gemini.generateExecutiveReport(datasetPkg.info.name, datasetPkg.rows.slice(0, 15), meta, reportType);
      
      const newReport = db.addReport({
        name: name || `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report: ${datasetPkg.info.name}`,
        datasetId,
        datasetName: datasetPkg.info.name,
        summary: reportContent.summary,
        insights: reportContent.insights,
        recommendations: reportContent.recommendations,
        metrics: reportContent.metrics,
        reportType,
        format,
        sections
      });

      res.status(201).json(newReport);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/reports/:id', (req, res) => {
    try {
      db.deleteReport(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 6. NOTIFICATIONS & ALERTS
  app.get('/api/notifications', (req, res) => {
    res.json(db.getNotifications());
  });

  app.post('/api/notifications/read', (req, res) => {
    try {
      db.markAllNotificationsRead();
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/notifications/:id/read', (req, res) => {
    try {
      db.markNotificationRead(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 7. PLATFORM ACTIVITY LOGS
  app.get('/api/activity', (req, res) => {
    res.json(db.getActivityLogs());
  });

  // 8. RESET & RE-SEED DATABASE
  app.post('/api/reset', (req, res) => {
    try {
      const dbPath = path.join(process.cwd(), 'data-store.json');
      if (fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath);
      }
      res.json({ success: true, message: 'Platform data-store cleared. Rebooting cores...' });
      
      // Let the dev server restart and auto-reseed
      setTimeout(() => {
        process.exit(0);
      }, 500);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });


  // --- VITE DEV / PRODUCTION INTEGRATION MIDDLEWARE ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nexus AI Server booting...`);
    console.log(`Dev environment running at:`);
    console.log(`  > Local:    http://localhost:${PORT}`);
    console.log(`  > Network:  http://127.0.0.1:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Server boot failed catastrophically:', err);
});
