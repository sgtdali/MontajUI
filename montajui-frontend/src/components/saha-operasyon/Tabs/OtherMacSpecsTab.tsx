import React, { useState } from 'react';
import { MachinePackage, OtherMacSpecs } from '../types';
import { 
  Box, 
  Scale, 
  Construction, 
  Cylinder, 
  Ruler, 
  Activity,
  Edit2,
  CheckCircle2,
  Info,
  Library
} from 'lucide-react';

export const OtherMacSpecsTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  const [specs, setSpecs] = useState<OtherMacSpecs>(data.otherMacSpecs || {
    dimensions: '',
    weightTon: '',
    foundation: '',
    footCount: '',
    footDimensionMm: '',
    anchorDimensionsMm: '',
    drillHoleDepthMm: '',
    loadType: ''
  });
  
  const [isEditing, setIsEditing] = useState(false);

  const isManagedByLibrary = data.templateId !== undefined;

  const handleUpdate = (field: keyof OtherMacSpecs, value: string) => {
    if (isManagedByLibrary) return;
    setSpecs(prev => ({ ...prev, [field]: value }));
  };

  const Field = ({ label, value, icon: Icon, fieldKey }: { label: string, value: string, icon: any, fieldKey: keyof OtherMacSpecs }) => (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 hover:bg-slate-100 transition-all group">
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded bg-white text-slate-400 group-hover:text-brand-600 transition-colors border border-slate-200">
          <Icon size={16} />
        </div>
        <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{label}</label>
      </div>
      
      {isEditing ? (
        fieldKey === 'foundation' || fieldKey === 'loadType' ? (
          <textarea 
            value={value}
            onChange={(e) => handleUpdate(fieldKey, e.target.value)}
            className="w-full bg-white border border-slate-300 rounded p-2 text-xs text-slate-900 outline-none focus:border-brand-600 h-20 resize-none transition-all"
          />
        ) : (
          <input 
            type="text" 
            value={value}
            onChange={(e) => handleUpdate(fieldKey, e.target.value)}
            className="w-full bg-white border border-slate-300 rounded p-2 text-xs text-slate-900 outline-none focus:border-brand-600 transition-all"
          />
        )
      ) : (
        <p className={`text-sm font-bold leading-relaxed whitespace-pre-line ${value ? 'text-slate-900' : 'text-slate-400'}`}>
          {value || '—'}
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
            <Construction size={16} className="text-brand-600" /> Other Mac. Specs.
          </h2>
          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter">Additional Mechanical & Foundation Specifications</p>
        </div>
        
        <div className="flex items-center gap-4">
          {isManagedByLibrary && (
            <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <Library size={12} /> Machine Library tarafından yönetilir
            </span>
          )}
          {!isManagedByLibrary && (
            <button 
              onClick={() => setIsEditing(!isEditing)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-[10px] uppercase shadow-md transition-all active:scale-95
                ${isEditing 
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white' 
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
            >
              {isEditing ? <CheckCircle2 size={14} /> : <Edit2 size={14} />}
              {isEditing ? 'Save Specifications' : 'Edit Specs'}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none text-slate-300">
          <Box size={240} />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-brand-600 uppercase tracking-widest mb-2 pb-1 border-b border-slate-100">Physical & Base Data</h3>
            <Field label="Length x Width x Height" value={specs.dimensions} icon={Ruler} fieldKey="dimensions" />
            <Field label="Machine Weight (Ton)" value={specs.weightTon} icon={Scale} fieldKey="weightTon" />
            <Field label="Foundation" value={specs.foundation} icon={Construction} fieldKey="foundation" />
            <Field label="Load Type" value={specs.loadType} icon={Activity} fieldKey="loadType" />
          </div>

          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pb-1 border-b border-slate-100">Mounting & Anchoring</h3>
            <Field label="Foot Count" value={specs.footCount} icon={Cylinder} fieldKey="footCount" />
            <Field label="Foot Dimension (mm)" value={specs.footDimensionMm} icon={Ruler} fieldKey="footDimensionMm" />
            <Field label="Anchor Dimensions (mm)" value={specs.anchorDimensionsMm} icon={Construction} fieldKey="anchorDimensionsMm" />
            <Field label="Drill Hole Depth (mm)" value={specs.drillHoleDepthMm} icon={Activity} fieldKey="drillHoleDepthMm" />
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-3 text-[10px] text-slate-400 italic uppercase tracking-tight">
          <Info size={14} className="text-brand-600 shrink-0" />
          Note: These parameters are essential for civil works verification and machine positioning.
        </div>
      </div>
    </div>
  );
};
