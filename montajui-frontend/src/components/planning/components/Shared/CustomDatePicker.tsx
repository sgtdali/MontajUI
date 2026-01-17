import React from 'react';
import { ChevronsLeft, ChevronsRight, ChevronDown } from 'lucide-react';
import { months, yearsArray, getDaysInMonth } from '../../utils/dateUtils';

interface CustomDatePickerProps {
    viewDate: Date;
    setViewDate: (date: Date) => void;
    handleDateSelect: (day: number) => void;
    onClose: () => void;
    position: { top: number; left: number };
}

const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
    viewDate,
    setViewDate,
    handleDateSelect,
    onClose,
    position
}) => {
    const prevMonth = () => {
        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
    };

    const nextMonth = () => {
        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
    };

    return (
        <div
            className="fixed z-[200] animate-in fade-in zoom-in duration-150"
            style={{ top: `${position.top}px`, left: `${position.left}px` }}
        >
            <div className="bg-[#2d313a] border border-slate-700 rounded shadow-2xl p-4 w-[280px]">
                {/* Month/Year Selection */}
                <div className="flex items-center justify-between mb-4">
                    <button onClick={prevMonth} className="p-1 hover:bg-slate-700 rounded text-slate-400">
                        <ChevronsLeft size={16} />
                    </button>
                    <div className="flex gap-2">
                        <div className="relative">
                            <select
                                value={viewDate.getMonth()}
                                onChange={(e) => setViewDate(new Date(viewDate.getFullYear(), parseInt(e.target.value), 1))}
                                className="bg-[#373c47] border border-slate-600 rounded px-2 py-1 text-xs text-slate-200 appearance-none pr-6 hover:bg-slate-600 transition-colors cursor-pointer outline-none"
                            >
                                {months.map((m, idx) => <option key={m} value={idx}>{m}</option>)}
                            </select>
                            <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                        <div className="relative">
                            <select
                                value={viewDate.getFullYear()}
                                onChange={(e) => setViewDate(new Date(parseInt(e.target.value), viewDate.getMonth(), 1))}
                                className="bg-[#373c47] border border-slate-600 rounded px-2 py-1 text-xs text-slate-200 appearance-none pr-6 hover:bg-slate-600 transition-colors cursor-pointer outline-none"
                            >
                                {yearsArray.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                            <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    </div>
                    <button onClick={nextMonth} className="p-1 hover:bg-slate-700 rounded text-slate-400">
                        <ChevronsRight size={16} />
                    </button>
                </div>

                {/* Week Days */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                    {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(day => (
                        <div key={day} className="text-[10px] font-bold text-slate-500 text-center uppercase py-1">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Day Grid */}
                <div className="grid grid-cols-7 gap-1 text-center">
                    {getDaysInMonth(viewDate.getFullYear(), viewDate.getMonth()).map((d, idx) => (
                        d ? (
                            <div
                                key={idx}
                                onClick={() => handleDateSelect(d)}
                                className={`h-8 flex items-center justify-center text-xs cursor-pointer hover:bg-slate-700 rounded transition-colors ${d === 18 && viewDate.getMonth() === 0 && viewDate.getFullYear() === 2026
                                    ? 'border border-[#94cc04] rounded bg-[#94cc04]/10 font-bold text-slate-300'
                                    : 'text-slate-300'
                                    }`}
                            >
                                {d}
                            </div>
                        ) : (
                            <div key={idx} className="h-8"></div>
                        )
                    ))}
                </div>
                <div className="mt-4 pt-4 border-t border-slate-700/50 flex justify-end">
                    <button
                        onClick={onClose}
                        className="text-[10px] font-bold text-[#94cc04] hover:text-[#84b804] uppercase tracking-wider"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CustomDatePicker;
