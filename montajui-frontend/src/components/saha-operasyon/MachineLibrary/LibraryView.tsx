import React, { useState, useEffect } from 'react';
import { MachineTemplate, UtilityRequirement, ConsumableItem, OtherMacSpecs, PerformanceMetrics } from '../types';
import { MOCK_TEMPLATES } from '../constants';
import { UtilitiesTab } from '../Tabs/UtilitiesTab';
import { ConsumablesTab } from '../Tabs/ConsumablesTab';
import { OtherMacSpecsTab } from '../Tabs/OtherMacSpecsTab';
import { 
  Library, Search, Plus, Filter, ArrowRight, Settings, 
  ChevronRight, Box, Hammer, Droplet, Zap, Construction, ArrowLeft,
  Clock, History, Save, X, Edit2, Copy, Users, BarChart3, Info
} from 'lucide-react';

interface LibraryViewProps {
  selectionMode?: boolean;
  onSelectTemplate?: (templateId: string) => void;
  onExitSelection?: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  selectionMode = false,
  onSelectTemplate,
  onExitSelection,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [templates, setTemplates] = useState<MachineTemplate[]>(MOCK_TEMPLATES);

  const selectedTemplate = templates.find(t => t.id === selectedTemplateId);

  const createBlankTemplate = (): MachineTemplate => {
    const now = new Date();
    const id = `T-NEW-${now.getTime()}`;
    const lastUpdated = now.toISOString().split('T')[0];

    return {
      id,
      vendorName: 'New Vendor',
      model: 'New Model',
      machineType: 'New Machine Type',
      version: 1,
      defaultInstallationDuration: 1,
      lastUpdated,
      utilities: [],
      consumables: [],
      otherMacSpecs: {
        dimensions: '',
        weightTon: '',
        foundation: '',
        footCount: '',
        footDimensionMm: '',
        anchorDimensionsMm: '',
        drillHoleDepthMm: '',
        loadType: ''
      },
      defaultFlowItems: [],
      performanceMetrics: {
        standardCrewSize: 1,
        crewComposition: '',
        plannedInstallationEffort: 1,
        performanceNotes: ''
      }
    };
  };

  const handleCreateTemplate = () => {
    const next = createBlankTemplate();
    setTemplates(prev => [next, ...prev]);
    setSelectedTemplateId(next.id);
  };

  const handleBack = () => {
    setSelectedTemplateId(null);
  };

  const handleSaveTemplate = (nextTemplate: MachineTemplate) => {
    setTemplates(prev => prev.map(t => t.id === nextTemplate.id ? nextTemplate : t));
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      {selectedTemplate ? (
        <TemplateDetailView 
          template={selectedTemplate} 
          onBack={handleBack}
          selectionMode={selectionMode}
          onSelectTemplate={onSelectTemplate}
          onSaveTemplate={handleSaveTemplate}
        />
      ) : (
        <div className="p-8 grid grid-rows-[auto_auto_1fr] h-full overflow-hidden">
          <div className="max-w-7xl mx-auto w-full mb-6">
            <div className="flex justify-between items-end border-b border-slate-200 pb-6">
              <div className="flex items-center gap-4">
                {selectionMode && onExitSelection && (
                  <button
                    onClick={onExitSelection}
                    className="text-[10px] font-bold uppercase text-slate-500 hover:text-slate-900 transition-colors tracking-wide flex items-center gap-1"
                  >
                    <ArrowLeft size={12} /> Kurulumlar
                  </button>
                )}
                <div>
                   <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Machine Library</h1>
                   <p className="text-slate-500 text-sm mt-1">Master Machine Templates & Technical Standards (SSOT)</p>
                </div>
              </div>
              {!selectionMode && (
                <button
                  onClick={handleCreateTemplate}
                  className="bg-slate-900 hover:bg-slate-800 text-slate-50 px-4 py-2 rounded-lg font-bold text-xs uppercase shadow-sm flex items-center gap-2 transition-all"
                >
                   <Plus size={16} /> New Template
                </button>
              )}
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
                  {selectionMode && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelectTemplate?.(t.id);
                        }}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-slate-50 px-3 py-2 rounded-lg font-bold text-[10px] uppercase flex items-center justify-center gap-2 transition-all"
                      >
                        <Plus size={12} /> Kuruluma Ekle
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const TemplateDetailView: React.FC<{
  template: MachineTemplate;
  onBack: () => void;
  selectionMode?: boolean;
  onSelectTemplate?: (templateId: string) => void;
  onSaveTemplate?: (template: MachineTemplate) => void;
}> = ({ template, onBack, selectionMode, onSelectTemplate, onSaveTemplate }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [draft, setDraft] = useState<MachineTemplate>(template);

  useEffect(() => {
    setDraft(template);
  }, [template]);

  const handleSave = () => {
    const updated: MachineTemplate = {
      ...draft,
      lastUpdated: new Date().toISOString().split('T')[0]
    };
    onSaveTemplate?.(updated);
  };

  const updateDraft = <K extends keyof MachineTemplate>(key: K, value: MachineTemplate[K]) => {
    setDraft(prev => ({ ...prev, [key]: value }));
  };

  const updateMetrics = (updates: Partial<PerformanceMetrics>) => {
    setDraft(prev => ({
      ...prev,
      performanceMetrics: { ...prev.performanceMetrics, ...updates }
    }));
  };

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
              <h1 className="text-xl font-bold text-slate-900">{draft.model}</h1>
              <span className="bg-slate-900 text-slate-50 px-2 py-0.5 rounded text-[10px] font-bold uppercase">v{draft.version}</span>
            </div>
            <p className="text-slate-500 text-xs font-semibold uppercase">{draft.vendorName}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {selectionMode ? (
            <button
              onClick={() => onSelectTemplate?.(template.id)}
              className="bg-slate-900 text-slate-50 px-6 py-2 rounded-lg font-bold text-xs uppercase flex items-center gap-2 hover:bg-slate-800 shadow-md"
            >
              <Plus size={14} /> Kuruluma Ekle
            </button>
          ) : (
            <>
              <button className="bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-lg font-bold text-xs uppercase flex items-center gap-2 hover:bg-slate-50">
                <Copy size={14} /> Duplicate
              </button>
              <button
                onClick={handleSave}
                className="bg-slate-900 text-slate-50 px-6 py-2 rounded-lg font-bold text-xs uppercase flex items-center gap-2 hover:bg-slate-800 shadow-md"
              >
                <Save size={14} /> Save Standard
              </button>
            </>
          )}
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

      <div className="flex-1 overflow-y-auto p-4 md:p-5 lg:p-6">
        <div className="max-w-[1320px] mx-auto pb-16">
          {activeTab === 0 && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-xs font-black text-slate-400 uppercase mb-3 tracking-widest">General Information</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <TemplateInput label="Machine Type" value={draft.machineType} onChange={(value) => updateDraft('machineType', value)} />
                    <TemplateInput label="Vendor" value={draft.vendorName} onChange={(value) => updateDraft('vendorName', value)} />
                    <TemplateInput label="Model" value={draft.model} onChange={(value) => updateDraft('model', value)} />
                    <TemplateInput
                      label="Version"
                      type="number"
                      value={draft.version}
                      onChange={(value) => updateDraft('version', Math.max(1, parseInt(value) || 1))}
                    />
                    <TemplateInput
                      label="Default Duration (Days)"
                      type="number"
                      value={draft.defaultInstallationDuration}
                      onChange={(value) => updateDraft('defaultInstallationDuration', Math.max(1, parseInt(value) || 1))}
                    />
                    <div className="hidden sm:block" />
                  </div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-xs font-black text-slate-400 uppercase mb-3 tracking-widest flex items-center gap-2">
                    <History size={14} className="text-brand-400" /> Administrative Info
                  </h3>
                  <div className="space-y-3">
                    <TemplateField label="Last Updated" value={draft.lastUpdated} />
                    <TemplateField label="Master ID" value={draft.id} />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                    <BarChart3 size={16} className="text-brand-400" /> Base Performance Metrics
                  </h3>
                </div>
                <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <MetricInput 
                    label="Standard Crew Size (Persons)" 
                    icon={Users}
                    value={draft.performanceMetrics.standardCrewSize} 
                    type="number"
                    onChange={(v) => updateMetrics({ standardCrewSize: Math.max(1, parseInt(v) || 1) })} 
                  />
                  <MetricInput 
                    label="Planned Installation Effort (Days)" 
                    icon={Clock}
                    value={draft.performanceMetrics.plannedInstallationEffort} 
                    type="number"
                    step="0.5"
                    onChange={(v) => updateMetrics({ plannedInstallationEffort: parseFloat(v) || 0 })} 
                  />
                  <MetricInput 
                    label="Crew Composition" 
                    icon={Settings}
                    value={draft.performanceMetrics.crewComposition} 
                    onChange={(v) => updateMetrics({ crewComposition: v })} 
                    placeholder="e.g. 2 Mechanical fitters + 1 electrician"
                  />
                  <MetricInput 
                    label="Notes / Assumptions" 
                    icon={Info}
                    value={draft.performanceMetrics.performanceNotes} 
                    area
                    onChange={(v) => updateMetrics({ performanceNotes: v })} 
                    placeholder="e.g. Requires forklift availability..."
                  />
                </div>
              </div>
            </div>
          )}
          {activeTab === 1 && <UtilitiesTab data={{ utilities: draft.utilities } as any} />}
          {activeTab === 2 && <ConsumablesTab data={{ consumables: draft.consumables } as any} />}
          {activeTab === 3 && <OtherMacSpecsTab data={{ otherMacSpecs: draft.otherMacSpecs } as any} />}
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

const TemplateInput = ({
  label,
  value,
  onChange,
  type = 'text'
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
}) => (
  <div className="flex flex-col gap-1">
    <span className="text-[10px] text-slate-500 font-medium uppercase">{label}</span>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-400 h-9"
    />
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
        rows={3}
        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-slate-300 transition-all resize-none min-h-[72px] focus:min-h-[112px]"
      />
    ) : (
      <input 
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-slate-300 transition-all h-9"
      />
    )}
  </div>
);
