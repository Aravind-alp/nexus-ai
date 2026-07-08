import React from 'react';
import { 
  LayoutDashboard, 
  Database, 
  Bot, 
  Cpu, 
  BarChart3, 
  FileSpreadsheet, 
  Settings,
  HelpCircle,
  Activity
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  runningCount: number;
}

export default function Sidebar({ activeTab, setActiveTab, runningCount }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'datasets', label: 'Dataset Management', icon: Database },
    { id: 'ai-query', label: 'AI Query Agent', icon: Bot, highlight: true },
    { id: 'automation', label: 'Automation Center', icon: Cpu, badge: runningCount > 0 ? runningCount : undefined },
    { id: 'visuals', label: 'Visual Analytics', icon: BarChart3 },
    { id: 'reports', label: 'Report Center', icon: FileSpreadsheet },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-[#1e293b] border-r border-[#334155] flex flex-col h-full shrink-0">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-[#334155]">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Cpu className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-display font-bold text-lg text-white tracking-tight">Nexus AI</span>
            <span className="block text-[10px] text-blue-400 font-mono tracking-wider uppercase -mt-1">Automation</span>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 py-6 px-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group text-left ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' 
                  : 'text-[#94a3b8] hover:bg-[#334155] hover:text-[#f8fafc]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`h-4.5 w-4.5 transition-colors ${
                  isActive ? 'text-white' : 'text-[#94a3b8] group-hover:text-blue-400'
                }`} />
                <span className={item.highlight ? 'font-semibold' : ''}>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-full ${
                  isActive ? 'bg-white text-blue-600' : 'bg-blue-600/20 text-blue-400'
                }`}>
                  {item.badge}
                </span>
              )}
              {item.highlight && !isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              )}
            </button>
          );
        })}
      </nav>

      {/* System Status Metrics Card */}
      <div className="p-4 border-t border-[#334155] bg-[#0f172a]/30 m-4 rounded-xl border border-[#334155]/60">
        <div className="flex items-center gap-2 mb-2">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-xs font-mono font-semibold text-[#f8fafc]">System Status</span>
        </div>
        <div className="space-y-1.5 text-[11px] font-mono text-[#94a3b8]">
          <div className="flex justify-between">
            <span>Core Engines:</span>
            <span className="text-emerald-400 font-bold">ONLINE</span>
          </div>
          <div className="flex justify-between">
            <span>Gemini LLM:</span>
            <span className="text-emerald-400 font-bold">READY</span>
          </div>
          <div className="flex justify-between">
            <span>Memory Load:</span>
            <span className="text-[#f8fafc]">14.2 MB</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
