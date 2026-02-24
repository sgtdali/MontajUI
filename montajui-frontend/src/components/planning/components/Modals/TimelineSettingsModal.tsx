import React from 'react';
import { X, ChevronDown } from 'lucide-react';
import { TimelineSettings } from '../../types';

interface TimelineSettingsModalProps {
    show: boolean;
    onClose: () => void;
    settings: TimelineSettings;
    onSave: (newSettings: TimelineSettings) => void;
    projectRange: { start: string; end: string };
}

const TimelineSettingsModal: React.FC<TimelineSettingsModalProps> = ({
    show,
    onClose,
    settings,
    onSave,
    projectRange
}) => {
    const [tempSettings, setTempSettings] = React.useState(settings);

    React.useEffect(() => {
        if (show) setTempSettings(settings);
    }, [show, settings]);

    if (!show) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-[#111827] rounded-xl shadow-2xl border border-slate-800 w-[500px] overflow-hidden animate-in fade-in zoom-in duration-200 text-slate-100">
                <div className="p-8">
                    <div className="flex items-center justify-between mb-8">
                        <h2 className="text-[22px] font-bold tracking-tight">Timeline Displayed</h2>
                        <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
                            <X size={24} />
                        </button>
                    </div>

                    <div className="space-y-8">
                        <div>
                            <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-[1px] mb-4">DISPLAY RANGE</h3>
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">FROM</label>
                                    <div className="relative group">
                                        <input
                                            type="text"
                                            value={tempSettings.fromDate.split('-').reverse().join('.')}
                                            readOnly
                                            className="w-full bg-[#1e293b] border border-slate-700/50 rounded-lg py-2.5 px-4 text-sm text-slate-200 outline-none focus:border-slate-500 transition-colors"
                                        />
                                        <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 group-hover:text-slate-400" />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">TO</label>
                                    <div className="relative group">
                                        <input
                                            type="text"
                                            value={tempSettings.toDate.split('-').reverse().join('.')}
                                            readOnly
                                            className="w-full bg-[#1e293b] border border-slate-700/50 rounded-lg py-2.5 px-4 text-sm text-slate-200 outline-none focus:border-slate-500 transition-colors"
                                        />
                                        <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 group-hover:text-slate-400" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#1e293b]/40 border border-blue-500/20 rounded-[10px] p-5">
                            <p className="text-[13px] text-slate-400 leading-normal mb-3">
                                This doesn't affect project dates. It only determines the date range you see on the Gantt.
                            </p>
                            <p className="text-[14px] font-bold text-slate-200">
                                Project Dates: {projectRange.start} - {projectRange.end}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                            <div>
                                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-[1px] mb-5">DISPLAY BY</h3>
                                <div className="space-y-6">
                                    <div className="flex items-center gap-4">
                                        <span className="text-[14px] text-slate-300 w-24 shrink-0 font-medium">Top Tier</span>
                                        <div className="relative flex-1">
                                            <select
                                                value={tempSettings.topTier}
                                                onChange={(e) => setTempSettings({ ...tempSettings, topTier: e.target.value })}
                                                className="w-full appearance-none bg-[#1e293b] border border-slate-700/50 rounded-lg py-2.5 px-4 pr-10 text-[14px] text-slate-200 outline-none focus:border-slate-500"
                                            >
                                                <option>Weeks</option>
                                                <option>Months</option>
                                                <option>Quarters</option>
                                                <option>Years</option>
                                            </select>
                                            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className="text-[14px] text-slate-300 w-24 shrink-0 font-medium">Bottom Tier</span>
                                        <div className="relative flex-1">
                                            <select
                                                value={tempSettings.bottomTier}
                                                onChange={(e) => setTempSettings({ ...tempSettings, bottomTier: e.target.value })}
                                                className="w-full appearance-none bg-[#1e293b] border border-slate-700/50 rounded-lg py-2.5 px-4 pr-10 text-[14px] text-slate-200 outline-none focus:border-slate-500"
                                            >
                                                <option>None</option>
                                                <option>Days</option>
                                                <option>Weeks</option>
                                                <option>Months</option>
                                                <option>Quarters</option>
                                            </select>
                                            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-[1px] mb-5">FORMAT</h3>
                                <div className="space-y-6">
                                    <div className="relative">
                                        <select
                                            value={tempSettings.topFormat}
                                            onChange={(e) => setTempSettings({ ...tempSettings, topFormat: e.target.value })}
                                            className="w-full appearance-none bg-[#1e293b] border border-slate-700/50 rounded-lg py-2.5 px-4 pr-10 text-[14px] text-slate-200 outline-none focus:border-slate-500"
                                        >
                                            <option>Jan 1 '20</option>
                                            <option>D.MM.YYYY</option>
                                            <option>Week 1</option>
                                        </select>
                                        <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                    <div className="relative">
                                        <select
                                            value={tempSettings.bottomFormat}
                                            onChange={(e) => setTempSettings({ ...tempSettings, bottomFormat: e.target.value })}
                                            className="w-full appearance-none bg-[#1e293b] border border-slate-700/50 rounded-lg py-2.5 px-4 pr-10 text-[14px] text-slate-200 outline-none focus:border-slate-500"
                                        >
                                            <option>None</option>
                                            <option>M,T,W,T,F,S,S</option>
                                            <option>1, 2, 3...</option>
                                            <option>Mon, Tue...</option>
                                        </select>
                                        <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-12 flex items-center justify-center gap-4">
                        <button
                            onClick={() => onSave(tempSettings)}
                            className="px-12 py-3 bg-[#9eca00] hover:bg-[#8bb400] text-[#111827] font-bold rounded-lg shadow-sm transition-all transform active:scale-95"
                        >
                            Save
                        </button>
                        <button
                            onClick={onClose}
                            className="px-12 py-3 bg-[#e2e8f0] hover:bg-[#cbd5e1] text-slate-700 font-bold rounded-lg shadow-sm transition-all transform active:scale-95 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TimelineSettingsModal;
