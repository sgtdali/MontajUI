import React, { useState } from 'react';
import { MachineTemplate, UtilityRequirement, ConsumableItem, OtherMacSpecs, PerformanceMetrics } from '../types';
import { MOCK_TEMPLATES } from '../constants';
import { UtilitiesTab } from '../Tabs/UtilitiesTab';
import { ConsumablesTab } from '../Tabs/ConsumablesTab';
import { OtherMacSpecsTab } from '../Tabs/OtherMacSpecsTab';
import { 
  Library, Search, Plus, Filter, ArrowRight, Settings, 
  ChevronRight, Box, Hammer, Droplet, Zap, Construction,
  Clock, History, Save, X, Edit2, Copy, Users, BarChart3, Info
} from 'lucide-react';

export const LibraryView: React.FC = () => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [templates, setTemplates] = useState<MachineTemplate[]>(MOCK_TEMPLATES);
  const [isEditing, setIsEditing] = useState(false);

  const selectedTemplate = templates.find(t => t.id === selectedTemplateId);

  const handleBack = () => {
    setSelectedTemplateId(null);
    setIsEditing(false);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      {selectedTemplate ? (
        <TemplateDetailView 
          template={selectedTemplate} 
          onBack={handleBack} 
        />
      ) : (
        <div className="p-8 grid grid-rows-[auto_auto_1fr] h-full overflow-hidden">
          <div className="max-w-7xl mx-auto w-full mb-6">
            <div className="flex justify-between items-end border-b border-slate-200 pb-6">
              <div>
                 <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Machine Library</h1>
                 <p className="text-slate-500 text-sm mt-1">Master Machine Templates & Technical Standards (SSOT)</p>
              </div>
              <button className="bg-slate-900 hover:bg-slate-800 text-slate-50 px-4 py-2 rounded-lg font-bold text-xs uppercase shadow-sm flex items-center gap-2 transition-all">
                 <Plus size={16} /> New Template
              </button>
            </div>
          </div>

          <div className="max-w-7xl mx-auto w-full mb-8">
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                <input 
                  type="text" 
                  placeholder="Search by Model, Vendor or Machine Type..." 
                  className="w-full bg-slate-50 border border-slate-200 rounded-md pl-9 pr-4 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-slate-300 transition-all"
                />
              </div>
              <select className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-slate-300">
                <option value="">All Vendors</option>
              </select>
            </div>
          </div>

          <div className="max-w-7xl mx-auto w-full overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-20">
              {templates.map(t => (
                <div 
                  key={t.id}
                  onClick={() => setSelectedTemplateId(t.id)}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-900 transition-all cursor-pointer group shadow-sm"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-900 group-hover:bg-slate-900 group-hover:text-slate-50 transition-colors">
                      <Box size={20} />
                    </div>
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">
                      v{t.version}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{t.model}</h3>
                  <p className="text-slate-500 text-xs font-semibold mb-4">{t.vendorName}</p>
                  
                  <div className="space-y-2 border-t border-slate-100 pt-4">
                    <div className="flex justify-between text-[10px] font-bold uppercase text-slate-400">
                      <span>Machine Type</span>
                      <span className="text-slate-900">{t.machineType}</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-bold uppercase text-slate-400">
                      <span>Default Duration</span>
                      <span className="text-slate-900">{t.defaultInstallationDuration} Days</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const TemplateDetailView: React.FC<{ template: MachineTemplate, onBack: () => void }> = ({ template, onBack }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [metrics, setMetrics] = useState<PerformanceMetrics>(template.performanceMetrics);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Settings },
    { id: 'utils', label: 'Utilities', icon: Zap },
    { id: 'consumables', label: 'Consumables', icon: Droplet },
    { id: 'specs', label: 'Other Specs', icon: Construction }
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="text-slate-500 hover:text-slate-900"><X size={20} /></button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-slate-900">{template.model}</h1>
              <span className="bg-slate-900 text-slate-50 px-2 py-0.5 rounded text-[10px] font-bold uppercase">v{template.version}</span>
            </div>
            <p className="text-slate-500 text-xs font-semibold uppercase">{template.vendorName}</p>
          </div>
        </div>
        <div className="flex gap-2">
           <button className="bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-lg font-bold text-xs uppercase flex items-center gap-2 hover:bg-slate-50">
             <Copy size={14} /> Duplicate
           </button>
           <button className="bg-slate-900 text-slate-50 px-6 py-2 rounded-lg font-bold text-xs uppercase flex items-center gap-2 hover:bg-slate-800 shadow-md">
             <Save size={14} /> Save Standard
           </button>
        </div>
      </div>

      <div className="px-8 bg-white border-b border-slate-200 flex gap-8 z-10">
        {tabs.map((tab, i) => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(i)}
            className={`flex items-center gap-2 py-4 text-xs font-bold uppercase tracking-wide border-b-2 transition-all
              ${activeTab === i ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-900'}
            `}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-6xl mx-auto pb-20">
          {activeTab === 0 && (
            <div className="flex flex-col gap-8">
               <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-6">
                      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="text-xs font-black text-slate-400 uppercase mb-4 tracking-widest">General Information</h3>
                        <div className="space-y-4">
                          <TemplateField label="Machine Type" value={template.machineType} />
                          <TemplateField label="Vendor" value={template.vendorName} />
                          <TemplateField label="Model" value={template.model} />
                          <TemplateField label="Version" value={`v${template.version}`} />
                        </div>
                      </div>
                  </div>
                  <div className="space-y-6">
                      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="text-xs font-black text-slate-400 uppercase mb-4 tracking-widest flex items-center gap-2">
                          <History size={14} className="text-brand-400" /> Administrative Info
                        </h3>
                        <div className="space-y-4">
                          <TemplateField label="Last Updated" value={template.lastUpdated} />
                          <TemplateField label="Master ID" value={template.id} />
                        </div>
                      </div>
                  </div>
               </div>

               <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                      <BarChart3 size={16} className="text-brand-400" /> Base Performance Metrics
                    </h3>
                  </div>
                  <div className="p-6 grid grid-cols-2 gap-8">
                    <div className="space-y-4 text-slate-900">
                       <MetricInput 
                         label="Standard Crew Size (Persons)" 
                         icon={Users}
                         value={metrics.standardCrewSize} 
                         type="number"
                         onChange={(v) => setMetrics({...metrics, standardCrewSize: Math.max(1, parseInt(v) || 1)})} 
                       />
                       <MetricInput 
                         label="Planned Installation Effort (Days)" 
                         icon={Clock}
                         value={metrics.plannedInstallationEffort} 
                         type="number"
                         step="0.5"
                         onChange={(v) => setMetrics({...metrics, plannedInstallationEffort: parseFloat(v) || 0})} 
                       />
                    </div>
                    <div className="space-y-4 text-slate-900">
                       <MetricInput 
                         label="Crew Composition" 
                         icon={Settings}
                         value={metrics.crewComposition} 
                         onChange={(v) => setMetrics({...metrics, crewComposition: v})} 
                         placeholder="e.g. 2 Mechanical fitters + 1 electrician"
                       />
                       <MetricInput 
                         label="Notes / Assumptions" 
                         icon={Info}
                         value={metrics.performanceNotes} 
                         area
                         onChange={(v) => setMetrics({...metrics, performanceNotes: v})} 
                         placeholder="e.g. Requires forklift availability..."
                       />
                    </div>
                  </div>
               </div>
            </div>
          )}
          {activeTab === 1 && <UtilitiesTab data={{ utilities: template.utilities } as any} />}
          {activeTab === 2 && <ConsumablesTab data={{ consumables: template.consumables } as any} />}
          {activeTab === 3 && <OtherMacSpecsTab data={{ otherMacSpecs: template.otherMacSpecs } as any} />}
        </div>
      </div>
    </div>
  );
};

const TemplateField = ({ label, value }: { label: string, value: string }) => (
  <div className="flex justify-between items-center py-2 border-b border-slate-50 last:border-0">
    <span className="text-xs text-slate-500 font-medium uppercase">{label}</span>
    <span className="text-sm font-bold text-slate-900">{value}</span>
  </div>
);

const MetricInput = ({ label, value, onChange, icon: Icon, type = "text", step, placeholder, area }: { label: string, value: any, onChange: (v: string) => void, icon: any, type?: string, step?: string, placeholder?: string, area?: boolean }) => (
  <div>
    <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
      <Icon size={12} className="text-slate-400" /> {label}
    </label>
    {area ? (
      <textarea 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-slate-300 transition-all resize-none h-24"
      />
    ) : (
      <input 
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-slate-300 transition-all"
      />
    )}
  </div>
);
