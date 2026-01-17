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
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/20 backdrop-blur-sm">
            <div className="bg-[#f8f9fa] dark:bg-slate-900 rounded-lg shadow-2xl border border-slate-200 dark:border-slate-800 w-[480px] overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Timeline Displayed</h2>
                        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Display Range</h3>
                            <div className="flex items-center gap-4">
                                <div className="flex-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">From</label>
                                    <input
                                        type="date"
                                        value={tempSettings.fromDate}
                                        onChange={(e) => setTempSettings({ ...tempSettings, fromDate: e.target.value })}
                                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div className="flex-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">To</label>
                                    <input
                                        type="date"
                                        value={tempSettings.toDate}
                                        onChange={(e) => setTempSettings({ ...tempSettings, toDate: e.target.value })}
                                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30 rounded-lg p-4">
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-2">
                                This doesn't affect project dates. It only determines the date range you see on the Gantt.
                            </p>
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Project Dates: {projectRange.start} - {projectRange.end}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                            <div className="col-span-1">
                                <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-1">Display By</h3>
                            </div>
                            <div className="col-span-1">
                                <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-1">Format</h3>
                            </div>

                            <div className="flex items-center gap-3">
                                <span className="text-sm text-slate-700 dark:text-slate-300 w-16">Top Tier</span>
                                <div className="relative flex-1">
                                    <select
                                        value={tempSettings.topTier}
                                        onChange={(e) => setTempSettings({ ...tempSettings, topTier: e.target.value })}
                                        className="w-full appearance-none bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2 pr-8 text-sm focus:outline-none"
                                    >
                                        <option>Weeks</option>
                                        <option>Months</option>
                                        <option>Days</option>
                                    </select>
                                    <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                </div>
                            </div>
                            <div className="relative">
                                <select
                                    value={tempSettings.topFormat}
                                    onChange={(e) => setTempSettings({ ...tempSettings, topFormat: e.target.value })}
                                    className="w-full appearance-none bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2 pr-8 text-sm focus:outline-none"
                                >
                                    <option>Jan 1 '20</option>
                                    <option>01/01/2020</option>
                                    <option>1 Jan</option>
                                </select>
                                <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>

                            <div className="flex items-center gap-3">
                                <span className="text-sm text-slate-700 dark:text-slate-300 w-16">Bottom Tier</span>
                                <div className="relative flex-1">
                                    <select
                                        value={tempSettings.bottomTier}
                                        onChange={(e) => setTempSettings({ ...tempSettings, bottomTier: e.target.value })}
                                        className="w-full appearance-none bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2 pr-8 text-sm focus:outline-none"
                                    >
                                        <option>None</option>
                                        <option>Days</option>
                                        <option>Hours</option>
                                    </select>
                                    <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                </div>
                            </div>
                            <div className="relative">
                                <select
                                    value={tempSettings.bottomFormat}
                                    onChange={(e) => setTempSettings({ ...tempSettings, bottomFormat: e.target.value })}
                                    className="w-full appearance-none bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2 pr-8 text-sm focus:outline-none"
                                >
                                    <option>None</option>
                                    <option>1, 2, 3...</option>
                                    <option>Mon, Tue...</option>
                                </select>
                                <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>
                        </div>
                    </div>

                    <div className="mt-10 flex items-center justify-center gap-3">
                        <button
                            onClick={() => onSave(tempSettings)}
                            className="px-8 py-2 bg-[#94cc04] hover:bg-[#84b804] text-white font-bold rounded shadow-sm transition-colors"
                        >
                            Save
                        </button>
                        <button
                            onClick={onClose}
                            className="px-8 py-2 bg-[#dadddf] hover:bg-[#c9cccf] text-slate-700 font-bold rounded shadow-sm transition-colors"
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
