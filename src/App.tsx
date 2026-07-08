import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Datasets from './pages/Datasets';
import AiQuery from './pages/AiQuery';
import AutomationPage from './pages/Automation';
import VisualAnalytics from './pages/VisualAnalytics';
import ReportsPage from './pages/Reports';
import SettingsPage from './pages/Settings';
import { Dataset, Automation, AutomationLog, Report, Notification, ActivityLog } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Platform stores state
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  // Operations state
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Initial Boot load
  useEffect(() => {
    fetchCoreData();
  }, []);

  const fetchCoreData = async () => {
    setIsRefreshing(true);
    try {
      const [dsRes, autoRes, logRes, repRes, notifRes, actRes] = await Promise.all([
        fetch('/api/datasets'),
        fetch('/api/automations'),
        fetch('/api/automations/logs'),
        fetch('/api/reports'),
        fetch('/api/notifications'),
        fetch('/api/activity')
      ]);

      if (dsRes.ok) setDatasets(await dsRes.json());
      if (autoRes.ok) setAutomations(await autoRes.json());
      if (logRes.ok) setLogs(await logRes.json());
      if (repRes.ok) setReports(await repRes.json());
      if (notifRes.ok) setNotifications(await notifRes.json());
      if (actRes.ok) setActivities(await actRes.json());
    } catch (err) {
      console.error('Failed to sync Nexus AI registries:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // 1. Dataset Actions
  const handleUploadDataset = async (name: string, headers: string[], data: any[], fileType?: string, size?: string) => {
    try {
      const res = await fetch('/api/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, headers, data, fileType, size })
      });
      if (res.ok) {
        await fetchCoreData();
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleDeleteDataset = async (id: string) => {
    try {
      const res = await fetch(`/api/datasets/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchCoreData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCleanDataset = async (id: string, options: any) => {
    try {
      const res = await fetch(`/api/datasets/${id}/clean`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options)
      });
      if (res.ok) {
        const data = await res.json();
        await fetchCoreData();
        return data;
      } else {
        let errMsg = 'Dataset cleaning failed.';
        try {
          const errData = await res.json();
          if (errData && errData.error) errMsg = errData.error;
        } catch (_) {}
        throw new Error(errMsg);
      }
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  // 2. Automation Workflows
  const handleCreateAutomation = async (auto: Omit<Automation, 'id' | 'createdAt'>) => {
    try {
      const res = await fetch('/api/automations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(auto)
      });
      if (res.ok) {
        await fetchCoreData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleAutomation = async (id: string) => {
    try {
      const res = await fetch(`/api/automations/${id}/toggle`, { method: 'POST' });
      if (res.ok) {
        await fetchCoreData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAutomation = async (id: string) => {
    try {
      const res = await fetch(`/api/automations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchCoreData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRunWorkflow = async (id: string) => {
    try {
      const res = await fetch(`/api/automations/${id}/run`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        await fetchCoreData();
        return data;
      } else {
        let errMsg = 'Workflow execution failed.';
        try {
          const errData = await res.json();
          if (errData && errData.error) errMsg = errData.error;
        } catch (_) {
          try {
            const text = await res.text();
            if (text && text.length < 200) errMsg = text;
          } catch (__) {}
        }
        throw new Error(errMsg);
      }
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  // 4. Executive Reports
  const handleGenerateReport = async (name: string, datasetId: string, options?: { reportType?: string; format?: string; sections?: string[] }) => {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, datasetId, ...options })
      });
      if (res.ok) {
        const data = await res.json();
        await fetchCoreData();
        return data;
      } else {
        let errMsg = 'Report generation failed.';
        try {
          const errData = await res.json();
          if (errData && errData.error) errMsg = errData.error;
        } catch (_) {}
        throw new Error(errMsg);
      }
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const handleDeleteReport = async (id: string) => {
    try {
      const res = await fetch(`/api/reports/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchCoreData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 5. Notifications Control
  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/notifications/read', { method: 'POST' });
      if (res.ok) {
        await fetchCoreData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 6. Reset Seed registries
  const handleResetStore = async () => {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (res.ok) {
        // Since server reboots, wait 1.8 seconds for dev server to stand up, then reload client fully!
        setTimeout(() => {
          window.location.reload();
        }, 1800);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Render Page Component with gorgeous transitions
  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard
            datasets={datasets}
            automations={automations}
            logs={logs}
            activities={activities}
            reportsCount={reports.length}
            onRunWorkflow={handleRunWorkflow}
            setActiveTab={setActiveTab}
            onUploadDataset={handleUploadDataset}
          />
        );
      case 'datasets':
        return (
          <Datasets
            datasets={datasets}
            onUploadDataset={handleUploadDataset}
            onDeleteDataset={handleDeleteDataset}
            onCleanDataset={handleCleanDataset}
            onRefresh={fetchCoreData}
          />
        );
      case 'ai-query':
        return <AiQuery datasets={datasets} onRedirect={() => setActiveTab('datasets')} setActiveTab={setActiveTab} />;
      case 'automation':
        return (
          <AutomationPage
            datasets={datasets}
            automations={automations}
            logs={logs}
            reports={reports}
            onCreateAutomation={handleCreateAutomation}
            onToggleAutomation={handleToggleAutomation}
            onDeleteAutomation={handleDeleteAutomation}
            onRunWorkflow={handleRunWorkflow}
            onRedirect={() => setActiveTab('datasets')}
          />
        );
      case 'visuals':
        return <VisualAnalytics datasets={datasets} onRedirect={() => setActiveTab('datasets')} />;
      case 'reports':
        return (
          <ReportsPage
            datasets={datasets}
            reports={reports}
            onGenerateReport={handleGenerateReport}
            onDeleteReport={handleDeleteReport}
            onRedirect={() => setActiveTab('datasets')}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            onResetStore={handleResetStore}
            onRefresh={fetchCoreData}
          />
        );
      default:
        return <div className="text-white text-sm">Navigation View Error</div>;
    }
  };

  const activeDataset = datasets.find(d => d.active);

  return (
    <div className="flex h-screen w-screen bg-[#0f172a] font-sans antialiased text-slate-100 overflow-hidden select-none">
      {/* Sidebar navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        runningCount={automations.filter(a => a.active).length} 
      />

      {/* Main viewport canvas */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#0f172a]">
        {/* Header action panel */}
        <Header 
          notifications={notifications} 
          onMarkAllRead={handleMarkAllRead} 
          onRefresh={fetchCoreData} 
          isRefreshing={isRefreshing}
          activeTab={activeTab}
          activeDataset={activeDataset}
        />

        {/* Dynamic page viewport frame */}
        <main className="flex-1 overflow-y-auto p-8 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.18, ease: 'easeInOut' }}
              className="h-full"
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
