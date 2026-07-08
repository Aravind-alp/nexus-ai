import React, { useState } from 'react';
import { Bell, Search, User, Check, RefreshCw, AlertCircle, FileText, CheckCircle2 } from 'lucide-react';
import { Notification, Dataset } from '../types';

interface HeaderProps {
  notifications: Notification[];
  onMarkAllRead: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  activeTab: string;
  activeDataset?: Dataset;
}

export default function Header({ notifications, onMarkAllRead, onRefresh, isRefreshing, activeTab, activeDataset }: HeaderProps) {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  const getPageTitle = (tab: string) => {
    switch (tab) {
      case 'dashboard': return 'Dashboard Overview';
      case 'datasets': return 'Dataset Management';
      case 'ai-query': return 'AI Query Agent';
      case 'automation': return 'Intelligent Automation Center';
      case 'visuals': return 'Interactive Visual Analytics';
      case 'predictive': return 'Predictive & Forecasting Models';
      case 'reports': return 'Executive Report Center';
      case 'settings': return 'Platform Settings';
      default: return 'Nexus AI Console';
    }
  };

  return (
    <header className="h-16 border-b border-[#334155] bg-[#1e293b] px-8 flex items-center justify-between z-10">
      {/* Page Title & Breadcrumb */}
      <div>
        <h1 className="text-lg font-display font-semibold text-white tracking-tight">
          {getPageTitle(activeTab)}
        </h1>
        <div className="flex items-center gap-1 text-[11px] text-[#94a3b8] font-mono">
          <span>nexus-ai</span>
          <span>/</span>
          <span className="text-blue-400">{activeTab}</span>
        </div>
      </div>

      {/* Active Dataset Indicator in Header Center */}
      {activeDataset ? (
        <div id="active-dataset-header-pill" className="hidden lg:flex items-center gap-2.5 px-3.5 py-1.5 bg-blue-500/5 border border-blue-500/20 rounded-xl">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <div className="flex flex-col text-left">
            <div className="flex items-center gap-2 text-white font-semibold text-[11px] leading-tight">
              <span className="truncate max-w-[150px]">{activeDataset.name}</span>
              <span className="text-[9px] px-1 bg-[#334155] rounded text-[#94a3b8] uppercase font-mono">{activeDataset.fileType || 'CSV'}</span>
            </div>
            <div className="text-[9px] text-[#94a3b8] font-mono flex items-center gap-1.5 mt-0.5 leading-none">
              <span>{activeDataset.rowCount.toLocaleString()} rows</span>
              <span className="text-[#334155]">•</span>
              <span>{activeDataset.colCount || activeDataset.headers.length} cols</span>
            </div>
          </div>
        </div>
      ) : (
        <div id="active-dataset-header-pill-empty" className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-[#334155]/25 border border-[#334155]/50 rounded-xl text-xs text-[#94a3b8]">
          <div className="h-2 w-2 rounded-full bg-[#475569]" />
          <span className="font-semibold text-[11px]">No Active Dataset</span>
        </div>
      )}

      {/* Control Actions */}
      <div className="flex items-center gap-4">
        {/* Sync/Refresh Button */}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="p-2 text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#334155] rounded-lg transition-colors cursor-pointer relative group"
          title="Refresh platform stores"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
          <span className="absolute hidden group-hover:block right-0 top-10 bg-[#0f172a] text-[#f8fafc] text-[10px] font-mono py-1 px-2 rounded border border-[#334155] whitespace-nowrap z-50">
            Sync data
          </span>
        </button>

        {/* Notifications Dropdown Container */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="p-2 text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#334155] rounded-lg transition-colors cursor-pointer relative"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#1e293b]" />
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-3 w-80 rounded-xl bg-[#1e293b] border border-[#334155] shadow-2xl z-50 overflow-hidden">
              <div className="p-4 border-b border-[#334155] flex justify-between items-center">
                <span className="text-xs font-semibold text-white">System Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={() => {
                      onMarkAllRead();
                      setShowNotifDropdown(false);
                    }}
                    className="text-[10px] text-blue-400 hover:text-blue-300 font-mono flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="h-3 w-3" /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-[#334155]/60">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#94a3b8]">
                    No system notifications.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-3.5 hover:bg-[#334155]/40 transition-colors ${
                        !notif.read ? 'bg-blue-600/5' : ''
                      }`}
                    >
                      <div className="flex gap-2.5">
                        <div className="mt-0.5 shrink-0">
                          {notif.type === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                          {notif.type === 'error' && <AlertCircle className="h-4 w-4 text-rose-500" />}
                          {notif.type === 'warning' && <AlertCircle className="h-4 w-4 text-amber-500" />}
                          {notif.type === 'info' && <FileText className="h-4 w-4 text-blue-400" />}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white leading-tight">{notif.title}</p>
                          <p className="text-[11px] text-[#94a3b8] leading-snug mt-1">{notif.message}</p>
                          <span className="text-[9px] text-[#94a3b8]/60 font-mono block mt-1">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Vertical Divider */}
        <div className="h-5 w-px bg-[#334155]" />

        {/* User Account Capsule */}
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <User className="h-4 w-4" />
          </div>
          <div className="hidden md:block text-left">
            <span className="block text-xs font-semibold text-[#f8fafc]">Aravind Raj</span>
            <span className="block text-[9px] text-[#94a3b8] font-mono">aravindraj2005mm@gmail.com</span>
          </div>
        </div>
      </div>
    </header>
  );
}
