import React, { useState } from 'react';
import { TaskCard, MachinePackage } from './types';
import { formatDate } from './utils';
import { 
  Printer, ArrowLeft, Image as ImageIcon, CheckSquare, 
  Hammer, Droplet, ShieldAlert, Info
} from 'lucide-react';

interface TaskCardViewProps {
  task: TaskCard;
  projectMachines: MachinePackage[];
  onBack: () => void;
}

export const TaskCardView: React.FC<TaskCardViewProps> = ({ task, projectMachines, onBack }) => {
  const [t] = useState(task);

  const handlePrint = () => window.print();

  // Helper to find specific machine metadata
  const getMachineData = (id: string) => projectMachines.find(m => m.id === id);

  // Pagination Logic
  const MAX_ROWS_PAGE_1 = 8;
  const MAX_ROWS_PAGE_N = 20; // Room for more rows on continuation pages without drawing

  const machineIds = t.machineIds;
  const totalItems = machineIds.length;
  const isMultiPage = totalItems > MAX_ROWS_PAGE_1;

  // Split machine list into pages
  const pages: string[][] = [];
  if (totalItems <= MAX_ROWS_PAGE_1) {
    pages.push(machineIds);
  } else {
    pages.push(machineIds.slice(0, MAX_ROWS_PAGE_1));
    const remaining = machineIds.slice(MAX_ROWS_PAGE_1);
    for (let i = 0; i < remaining.length; i += MAX_ROWS_PAGE_N) {
      pages.push(remaining.slice(i, i + MAX_ROWS_PAGE_N));
    }
  }

  return (
    <div className="flex flex-col h-full bg-slate-100 overflow-y-auto print:bg-white print:overflow-visible">
      
      {/* SCREEN-ONLY TOOLBAR */}
      <div className="bg-white border-b border-slate-200 shadow-sm z-30 print:hidden sticky top-0 flex justify-between items-center px-8 py-4">
        <div className="flex flex-col gap-1">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-bold uppercase text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft size={16} /> LİSTEYE DÖN
          </button>
          {isMultiPage && (
            <span className="text-[10px] text-amber-600 font-bold flex items-center gap-1 animate-pulse">
              <Info size={10} /> Tablo birden fazla sayfaya taşındı ({pages.length} Sayfa).
            </span>
          )}
        </div>
        <div className="flex gap-4">
          <button 
             onClick={handlePrint}
             className="bg-slate-900 hover:bg-slate-800 text-slate-50 px-6 py-2.5 rounded-lg font-bold text-xs uppercase shadow-md transition-all flex items-center gap-2"
          >
             <Printer size={16} /> YAZDIR / PDF (A4)
          </button>
        </div>
      </div>

      {/* PAGES WRAPPER */}
      <div className="flex-1 py-4 px-2 print:p-0 flex flex-col items-center gap-8 print:gap-0">
        {pages.map((pageRows, pageIdx) => {
          const isFirstPage = pageIdx === 0;
          const isLastPage = pageIdx === pages.length - 1;

          return (
            <div 
              key={pageIdx}
              className="w-full max-w-[210mm] bg-white shadow-2xl print:shadow-none border border-slate-200 print:border-none p-[12mm] min-h-[297mm] flex flex-col font-sans text-slate-900 page-break mb-8 print:mb-0"
            >
              {/* PAGE INDICATOR (Screen Only) */}
              <div className="flex justify-between items-center mb-2 print:hidden">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sayfa {pageIdx + 1} / {pages.length}</span>
                {isMultiPage && !isLastPage && <span className="text-[10px] font-bold text-amber-500 uppercase italic">Sonraki sayfada devam ediyor...</span>}
              </div>

              {/* HEADER STRIP */}
              <div className="grid grid-cols-12 border-2 border-slate-900 mb-1.5">
                <div className="col-span-3 border-r-2 border-slate-900 p-2 flex flex-col justify-center">
                   <span className="text-[10px] font-black uppercase text-slate-500 leading-none mb-1">PROJE KODU</span>
                   <span className="text-xs font-bold text-slate-900">{t.projectCode}</span>
                </div>
                <div className="col-span-6 border-r-2 border-slate-900 p-2 flex flex-col items-center justify-center bg-slate-50">
                   <h1 className="text-lg font-black tracking-tighter text-slate-900 leading-none">
                     KURULUM GÖREV KARTI {!isFirstPage && <span className="text-slate-500">— DEVAM</span>}
                   </h1>
                   <span className="text-[9px] font-bold text-slate-500 mt-1 uppercase">
                     Installation Task Card {!isFirstPage && '(Continuation)'}
                   </span>
                </div>
                <div className="col-span-3 p-2 flex flex-col justify-center text-right">
                   <span className="text-[10px] font-black uppercase text-slate-500 leading-none mb-1">GÖREV NO</span>
                   <span className="text-xs font-mono font-bold text-slate-900">{t.taskId}</span>
                </div>
              </div>

              {/* MAIN VISUAL SECTION - Page 1 Only */}
              {isFirstPage && (
                <div className="border-2 border-slate-900 mb-1.5 flex flex-col">
                  <div className="bg-slate-900 text-slate-50 text-[10px] font-bold px-3 py-1 flex items-center gap-2 uppercase">
                    <ImageIcon size={12} /> Teknik Resim / Layout Referansı
                  </div>
                  <div className="p-1 h-[410px] bg-slate-100 flex items-center justify-center overflow-hidden border-b border-slate-200">
                     {getMachineData(t.machineIds[0])?.layouts[0]?.imageUrl ? (
                       <img 
                         src={getMachineData(t.machineIds[0])?.layouts[0]?.imageUrl} 
                         alt="Main Layout" 
                         className="max-w-full max-h-full object-contain"
                       />
                     ) : (
                       <div className="text-slate-400 text-xs italic">Teknik çizim yüklenemedi.</div>
                     )}
                  </div>
                  <div className="grid grid-cols-3 h-16 divide-x divide-slate-200">
                     <div className="p-2 flex flex-col justify-center bg-slate-50 text-[9px]">
                        <span className="font-bold text-slate-500 block mb-0.5 uppercase leading-none">Working Axis (Çalışma Ekseni)</span>
                        <span className="font-mono text-slate-900">{getMachineData(t.machineIds[0])?.layouts[0]?.workingAxis || '—'}</span>
                     </div>
                     <div className="p-2 flex flex-col justify-center bg-slate-50 text-[9px]">
                        <span className="font-bold text-slate-500 block mb-0.5 uppercase leading-none">Center Axis (Merkez Ekseni)</span>
                        <span className="font-mono text-slate-900">{getMachineData(t.machineIds[0])?.layouts[0]?.centerAxis || '—'}</span>
                     </div>
                     <div className="p-2 flex flex-col justify-center bg-slate-50 text-[9px]">
                        <span className="font-bold text-slate-500 block mb-0.5 uppercase leading-none">Tolerance (Tolerans)</span>
                        <span className="font-mono text-slate-900">± {getMachineData(t.machineIds[0])?.layouts[0]?.tolerance || '—'} mm</span>
                     </div>
                  </div>
                </div>
              )}

              {/* INFO TABLE - Repeating Header on each page */}
              <div className="mb-1.5 overflow-hidden border-x border-t border-slate-900">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-50 text-[9px] font-bold uppercase text-center border-b border-slate-900">
                      <th className="px-1 py-1.5 border-r border-slate-700">Hücre No</th>
                      <th className="px-1 py-1.5 border-r border-slate-700">Layout Kodu</th>
                      <th className="px-1 py-1.5 border-r border-slate-700">Miktar</th>
                      <th className="px-1 py-1.5 border-r border-slate-700">Makine Kodu</th>
                      <th className="px-1 py-1.5 border-r border-slate-700">Görev Tanımı</th>
                      <th className="px-1 py-1.5 border-r border-slate-700">Kasa No</th>
                      <th className="px-1 py-1.5 border-r border-slate-700">Hedef Başlangıç</th>
                      <th className="px-1 py-1.5 border-r border-slate-700">İş Süresi (Gün)</th>
                      <th className="px-1 py-1.5 border-r border-slate-700">Başlangıç</th>
                      <th className="px-1 py-1.5">Bitiş</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((mid) => {
                      const m = getMachineData(mid);
                      return (
                        <tr key={mid} className="text-[10px] font-bold border-b border-slate-900 text-center text-slate-900">
                          <td className="px-1 py-1.5 border-r border-slate-900 bg-slate-50">{t.cellArea}</td>
                          <td className="px-1 py-1.5 border-r border-slate-900 font-mono">{m?.master.layoutCode || '—'}</td>
                          <td className="px-1 py-1.5 border-r border-slate-900">1 Adet</td>
                          <td className="px-1 py-1.5 border-r border-slate-900">{m?.master.machineCode || '—'}</td>
                          <td className="px-1 py-1.5 border-r border-slate-900 text-left pl-2 font-medium">{t.taskName}</td>
                          <td className="px-1 py-1.5 border-r border-slate-900 font-mono">{m?.master.crateNumber || '—'}</td>
                          <td className="px-1 py-1.5 border-r border-slate-900">{formatDate(m?.master.targetStartDate)}</td>
                          <td className="px-1 py-1.5 border-r border-slate-900">{t.plannedDurationDays}</td>
                          <td className="px-1 py-1.5 border-r border-slate-900 text-slate-500">. . . . . . .</td>
                          <td className="px-1 py-1.5 text-slate-500">. . . . . . .</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* FINAL BLOCKS - Final Page Only */}
              {isLastPage && (
                <>
                  <div className="grid grid-cols-2 gap-2 mb-1.5">
                    {/* Araç Gereç */}
                    <div className="border border-slate-900 flex flex-col">
                       <div className="bg-slate-100 border-b border-slate-900 px-3 py-1 flex items-center gap-2 text-[10px] font-black uppercase text-slate-900">
                          <Hammer size={12} /> Araç-Gereç Listesi
                       </div>
                       <div className="p-0 flex-1">
                          <table className="w-full text-[9px] border-collapse">
                            <thead>
                               <tr className="border-b border-slate-300 font-bold text-slate-600 bg-slate-50">
                                  <th className="px-2 py-0.5 text-left">Kalem / Spec</th>
                                  <th className="px-2 py-0.5 text-center w-12">Adet</th>
                                  <th className="px-2 py-0.5 text-right">Tedarik</th>
                               </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-slate-900">
                               {t.tools.map((tool, idx) => (
                                 <tr key={idx}>
                                    <td className="px-2 py-1 flex items-center gap-2 font-medium">
                                       <div className="w-2.5 h-2.5 border border-slate-900 shrink-0" />
                                       {tool.item} - {tool.spec}
                                    </td>
                                    <td className="px-2 py-1 text-center font-bold">{tool.qty}</td>
                                    <td className="px-2 py-1 text-right font-medium">{tool.provider === 'Internal' ? 'Kurum' : tool.provider}</td>
                                 </tr>
                               ))}
                               {t.tools.length < 3 && [...Array(3 - t.tools.length)].map((_, i) => (
                                 <tr key={`p-${i}`} className="h-4">
                                   <td colSpan={3} className="border-b border-slate-50"></td>
                                 </tr>
                               ))}
                            </tbody>
                          </table>
                       </div>
                    </div>

                    {/* Sarf Malzemeler */}
                    <div className="border border-slate-900 flex flex-col">
                       <div className="bg-slate-100 border-b border-slate-900 px-3 py-1 flex items-center gap-2 text-[10px] font-black uppercase text-slate-900">
                          <Droplet size={12} /> Sarf Malzemeler
                       </div>
                       <div className="p-0 flex-1">
                          <table className="w-full text-[9px] border-collapse">
                            <thead>
                               <tr className="border-b border-slate-300 font-bold text-slate-600 bg-slate-50">
                                  <th className="px-2 py-0.5 text-left">Malzeme / Spec</th>
                                  <th className="px-2 py-0.5 text-center w-12">Adet</th>
                                  <th className="px-2 py-0.5 text-right">Kritik</th>
                               </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-slate-900">
                               {t.consumables.map((c, idx) => (
                                 <tr key={idx}>
                                    <td className="px-2 py-1 font-medium">{c.item} ({c.spec})</td>
                                    <td className="px-2 py-1 text-center font-bold">{c.qty} {c.unit}</td>
                                    <td className="px-2 py-1 text-right font-bold text-slate-900">
                                       {c.isCritical ? 'EVET' : 'HAYIR'}
                                    </td>
                                 </tr>
                               ))}
                               {t.consumables.length < 3 && [...Array(3 - t.consumables.length)].map((_, i) => (
                                 <tr key={`p-${i}`} className="h-4">
                                   <td colSpan={3} className="border-b border-slate-50"></td>
                                 </tr>
                               ))}
                            </tbody>
                          </table>
                       </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-1.5">
                    <div className="border border-slate-900 min-h-[60px] flex flex-col">
                      <div className="bg-slate-100 border-b border-slate-900 px-3 py-1 flex items-center gap-2 text-[10px] font-black uppercase text-slate-900">
                        <Info size={12} /> Teknik Notlar
                      </div>
                      <div className="p-2 text-[10px] leading-tight whitespace-pre-line text-slate-800 font-medium italic">
                        {t.technicalNotes || '—'}
                      </div>
                    </div>
                    <div className="border border-slate-900 min-h-[60px] flex flex-col">
                      <div className="bg-rose-50 border-b border-slate-900 px-3 py-1 flex items-center gap-2 text-[10px] font-black uppercase text-rose-900">
                        <ShieldAlert size={12} /> İSG Notları (Safety / HSE)
                      </div>
                      <div className="p-2 text-[10px] leading-tight whitespace-pre-line text-rose-900 font-bold">
                        {t.safetyNotes || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-900 mb-1.5">
                    <div className="bg-slate-100 border-b border-slate-900 px-3 py-1 flex items-center gap-2 text-[10px] font-black uppercase text-slate-900">
                      <CheckSquare size={12} /> Kurulum Adımları Kontrol Listesi
                    </div>
                    <div className="p-2 grid grid-cols-2 gap-x-4 gap-y-1">
                      {t.steps.map((step, idx) => (
                        <div key={idx} className="flex items-center justify-between py-0.5 border-b border-slate-100">
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-900">
                            <div className="w-2.5 h-2.5 border border-slate-900 shrink-0" />
                            {step.name}
                          </div>
                          <span className="text-[8px] font-mono text-slate-500 uppercase">İMZA: . . . . .</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto pt-2 border-t-2 border-slate-900 grid grid-cols-3 gap-2">
                    <div className="flex flex-col gap-4">
                       <div className="space-y-0.5">
                          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block leading-none mb-1">Sorumlu Amir</span>
                          <div className="border-b border-slate-300 h-6"></div>
                          <span className="text-[8px] text-slate-500 italic">Ad Soyad / İmza</span>
                       </div>
                    </div>
                    <div className="flex flex-col gap-4">
                       <div className="space-y-0.5">
                          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block leading-none mb-1">Kurulum Personeli</span>
                          <div className="border-b border-slate-300 h-6"></div>
                          <span className="text-[8px] text-slate-500 italic">Ad Soyad / İmza</span>
                       </div>
                    </div>
                    <div className="flex flex-col gap-4">
                       <div className="space-y-0.5">
                          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block leading-none mb-1">Mühendis Onayı</span>
                          <div className="border-b border-slate-300 h-6 flex justify-between items-end pb-0.5 px-1">
                            <span className="text-[8px] text-slate-400">İsim:</span>
                            <span className="text-[8px] text-slate-400">Tarih:</span>
                          </div>
                          <span className="text-[8px] text-slate-500 italic">İmza / Kaşe</span>
                       </div>
                    </div>
                  </div>
                </>
              )}

              <style>{`
                @media print {
                  @page {
                    size: portrait;
                    margin: 12mm;
                  }
                  body {
                    -webkit-print-color-adjust: exact;
                    background-color: white !important;
                    color: #0f172a !important;
                  }
                  .print-none {
                    display: none !important;
                  }
                  .page-break {
                    page-break-after: always;
                  }
                  div[class*="bg-slate-100"] {
                    background-color: #f1f5f9 !important;
                  }
                  div[class*="bg-slate-900"] {
                    background-color: #0f172a !important;
                  }
                  div[class*="bg-rose-50"] {
                    background-color: #fff1f2 !important;
                  }
                  .text-slate-50 {
                    color: #f8fafc !important;
                  }
                }
              `}</style>
            </div>
          );
        })}
      </div>
    </div>
  );
};
