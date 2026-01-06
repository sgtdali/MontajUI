import React from 'react';
import { MachinePackage } from '../types';
import { Ruler, Maximize2, Download, ExternalLink } from 'lucide-react';

export const LayoutTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  const layout = data.layouts[0]; // Assuming single main layout for demo

  if (!layout) return <div>No layout data available.</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-200px)] min-h-[600px]">
      {/* Visual Viewer Area */}
      <div className="flex-1 bg-slate-900 rounded-lg overflow-hidden flex flex-col shadow-md relative group">
        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
           <button className="bg-black/50 hover:bg-black/70 text-white p-2 rounded backdrop-blur-sm">
             <Maximize2 size={18} />
           </button>
           <button className="bg-black/50 hover:bg-black/70 text-white p-2 rounded backdrop-blur-sm">
             <Download size={18} />
           </button>
        </div>
        
        {/* Mocking a CAD viewer look */}
        <div className="flex-1 bg-neutral-900 relative flex items-center justify-center overflow-hidden">
           <img 
             src={layout.imageUrl} 
             alt="Layout Drawing" 
             className="max-w-full max-h-full object-contain opacity-90"
           />
           {/* Mock Overlay markers */}
           <div className="absolute top-1/3 left-1/2 w-4 h-4 bg-brand-500 rounded-full border-2 border-white shadow-lg animate-pulse cursor-pointer hover:scale-125 transition-transform" title="Main Datum"></div>
           <div className="absolute bottom-1/4 right-1/3 w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow cursor-pointer" title="Anchor Point"></div>
        </div>
        
        <div className="bg-slate-800 text-slate-300 p-3 flex justify-between items-center text-xs border-t border-slate-700">
           <div className="flex gap-4">
             <span>Ref: <strong className="text-white">{layout.drawingRef}</strong></span>
             <span>Rev: <strong className="text-white">{layout.revision}</strong></span>
           </div>
           <div className="flex gap-4">
             <span>Zoom: 100%</span>
             <span className="text-brand-400 cursor-pointer hover:underline flex items-center gap-1">Open Source <ExternalLink size={10} /></span>
           </div>
        </div>
      </div>

      {/* Technical Data Sidebar */}
      <div className="w-full lg:w-96 bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col">
        <div className="p-4 border-b border-slate-100 bg-slate-50 rounded-t-lg">
           <h3 className="font-bold text-slate-700 flex items-center gap-2">
             <Ruler size={18} className="text-brand-600" />
             Dimensional Data
           </h3>
        </div>
        
        <div className="p-4 space-y-6 overflow-y-auto flex-1">
           {/* Primary References */}
           <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase mb-3">Axis References</h4>
              <div className="space-y-3">
                 <div className="bg-slate-50 p-3 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 block">Working Axis</span>
                    <span className="font-mono text-sm font-medium text-slate-900">{layout.workingAxis}</span>
                 </div>
                 <div className="bg-slate-50 p-3 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 block">Center Axis</span>
                    <span className="font-mono text-sm font-medium text-slate-900">{layout.centerAxis}</span>
                 </div>
              </div>
           </div>

           {/* Critical Dimensions */}
           <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase mb-3">Critical Dimensions (mm)</h4>
              <div className="space-y-2">
                 <div className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Dim 1 (Length)</span>
                    <span className="font-mono font-bold text-slate-900">{layout.criticalDim1}</span>
                 </div>
                 <div className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Dim 2 (Width)</span>
                    <span className="font-mono font-bold text-slate-900">{layout.criticalDim2}</span>
                 </div>
                 <div className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Dim 3 (Depth)</span>
                    <span className="font-mono font-bold text-slate-900">{layout.criticalDim3}</span>
                 </div>
                 <div className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-600">Height Ref (Z)</span>
                    <span className="font-mono font-bold text-slate-900">{layout.heightRef}</span>
                 </div>
              </div>
           </div>

           {/* Metadata */}
           <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase mb-3">Validation</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                 <div>
                    <span className="block text-slate-500 text-xs">Tolerance</span>
                    <span className="font-medium">± {layout.tolerance} mm</span>
                 </div>
                 <div>
                    <span className="block text-slate-500 text-xs">Method</span>
                    <span className="font-medium">{layout.method}</span>
                 </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100">
                 <div className="text-xs text-slate-400">Checked By</div>
                 <div className="text-sm font-medium">{layout.checkedBy} on {layout.checkedDate}</div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

