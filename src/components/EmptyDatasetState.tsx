import React from 'react';
import { Database, Upload, ArrowRight } from 'lucide-react';

interface EmptyDatasetStateProps {
  onRedirect: () => void;
  title?: string;
  description?: string;
}

export default function EmptyDatasetState({ 
  onRedirect, 
  title = "No Active Dataset Selected", 
  description = "A globally active dataset is required to use this analytics module. Upload a new dataset or select an existing one to begin." 
}: EmptyDatasetStateProps) {
  return (
    <div id="empty-dataset-state" className="flex flex-col items-center justify-center text-center p-12 bg-[#1e293b] border border-[#334155] rounded-2xl max-w-xl mx-auto my-12 space-y-6">
      <div className="h-16 w-16 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
        <Database className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-display font-semibold text-white tracking-tight">{title}</h3>
        <p className="text-xs text-[#94a3b8] max-w-sm mx-auto leading-relaxed">
          {description}
        </p>
      </div>
      <button
        onClick={onRedirect}
        className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-xl transition-all cursor-pointer hover:shadow-lg hover:shadow-blue-500/15"
      >
        <Upload className="h-4 w-4" />
        <span>Upload Dataset</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
