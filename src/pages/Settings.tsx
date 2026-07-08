import React, { useState } from 'react';
import { 
  Settings, 
  Database, 
  Key, 
  Check, 
  AlertCircle, 
  Play, 
  HelpCircle,
  FileText,
  Trash2,
  Cpu,
  RefreshCw,
  TrendingUp,
  Server
} from 'lucide-react';

interface SettingsProps {
  onResetStore: () => void;
  onRefresh: () => void;
}

export default function SettingsPage({ onResetStore, onRefresh }: SettingsProps) {
  const [geminiApiKey, setGeminiApiKey] = useState('●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●');
  const [dbLocation, setDbLocation] = useState('data-store.json (In-Memory Fallback File)');
  const [successMsg, setSuccessMsg] = useState('');

  const handleReset = () => {
    if (confirm('Are you sure you want to reset the memory registries to synthetic seed data? All custom uploads will be cleared.')) {
      onResetStore();
      setSuccessMsg('Platform memories successfully cleared and reseeded with SaaS and CRM billing data!');
      setTimeout(() => setSuccessMsg(''), 5000);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Platform Settings Block */}
      <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl space-y-4">
        <div className="flex items-center gap-2 border-b border-[#334155]/60 pb-3">
          <Settings className="h-4.5 w-4.5 text-blue-500" />
          <h3 className="text-sm font-display font-bold text-white">System Integrations</h3>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center gap-2 leading-snug">
            <Check className="h-4 w-4 shrink-0" /> {successMsg}
          </div>
        )}

        {/* Gemini credentials placeholder */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] mb-1">Gemini AI Model Credentials</label>
            <div className="relative">
              <Key className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94a3b8]" />
              <input
                type="text"
                disabled
                value={geminiApiKey}
                className="w-full bg-[#0f172a]/30 text-xs font-semibold text-[#94a3b8] border border-[#334155]/60 pl-9 pr-4 py-2 rounded-lg"
              />
            </div>
            <span className="text-[9px] text-[#94a3b8] mt-1.5 block leading-relaxed">
              * The Gemini key is securely hosted on our server-side environments. To modify credentials, visit the Secrets panel.
            </span>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] mb-1">Database Store Engines</label>
            <div className="relative">
              <Database className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94a3b8]" />
              <input
                type="text"
                disabled
                value={dbLocation}
                className="w-full bg-[#0f172a]/30 text-xs font-semibold text-[#94a3b8] border border-[#334155]/60 pl-9 pr-4 py-2 rounded-lg"
              />
            </div>
            <span className="text-[9px] text-[#94a3b8] mt-1.5 block leading-relaxed">
              * Fast local structured file engine storing registries. Supports standard SQL syntaxes.
            </span>
          </div>
        </div>
      </div>

      {/* Diagnostics / Reset registries block */}
      <div className="bg-[#1e293b] border border-[#334155] p-5 rounded-2xl space-y-4">
        <div className="flex items-center gap-2 border-b border-[#334155]/60 pb-3">
          <Server className="h-4.5 w-4.5 text-rose-400" />
          <h3 className="text-sm font-display font-bold text-white">Diagnostics & Reseeding</h3>
        </div>

        <p className="text-xs text-[#94a3b8] leading-relaxed">
          If you need to test database queries, predictive modeling, or automation center background jobs with fully compliant sample files, click below to reseed the database.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleReset}
            className="px-4 py-2.5 bg-rose-600/10 hover:bg-rose-600 text-rose-400 hover:text-white rounded-lg text-xs font-semibold border border-rose-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" /> Reseed Synthetic Databases
          </button>
        </div>
      </div>
    </div>
  );
}
