import React from 'react';
import { MachinePackage, OperationalStatus } from '../types';
import { formatDate } from '../utils';
import { MOCK_TASK_CARDS } from '../constants';
import { 
  Printer, 
  QrCode, 
  Calendar, 
  Package, 
  Users, 
  Hammer, 
  Droplet, 
  ShieldAlert, 
  Info, 
  CheckSquare, 
  Layout
} from 'lucide-react';

/**
 * Helper components updated to use Slate theme tokens
 */
const FileText = ({ size, className }: { size?: number, className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size || 24} 
    height={size || 24} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <path d="M10 9H8" />
    <path d="M16 13H8" />
    <path d="M16 17H8" />
  </svg>
);

const PrintRow = ({ label, value }: { label: string, value: string }) => (
   <div className="flex justify-between items-center text-[11px] py-1">
      <span className="text-slate-500 print:text-gray-600">{label}</span>
      <span className="font-bold text-slate-900 print:text-black">{value}</span>
   </div>
);

interface SectionProps {
  title: string;
  subtitle: string;
  icon: any;
  children?: React.ReactNode;
}

function Section({ title, subtitle, icon: Icon, children }: SectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-1 border-b border-slate-200 print:border-black">
         <Icon size={14} className="text-slate-900 print:text-black" />
         <h4 className="text-[11px] font-black text-slate-900 print:text-black uppercase tracking-wider">
            {title} <span className="text-slate-500 font-normal ml-1 print:text-gray-500">{subtitle}</span>
         </h4>
      </div>
      {children}
    </div>
  );
}

export const TaskCardTab: React.FC<{ data: MachinePackage }> = ({ data }) => {
  const m = data.master;
  const tc = MOCK_TASK_CARDS.find(t => t.machineIds.includes(data.id)) || MOCK_TASK_CARDS[0];
  const layout = data.layouts[0];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col space-y-8 print:space-y-4 print:text-black">
      
      {/* ACTION BAR: Screen Only */}
      <div className="flex justify-between items-center print:hidden">
         <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
            <FileText size={20} className="text-slate-900" />
            Görev Kartı <span className="text-slate-500 text-xs font-normal">Task Card</span>
         </h2>
         <button 
           onClick={handlePrint}
           className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-bold text-xs uppercase shadow-lg transition-all"
         >
           <Printer size={16} /> PDF / Yazdır
         </button>
      </div>

      {/* TASK CARD CONTENT START */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden print:bg-white print:border-black print:rounded-none print:shadow-none">
         
         {/* A. HEADER STRIP */}
         <div className="bg-slate-50 p-6 border-b border-slate-200 flex justify-between items-center print:bg-gray-100 print:border-black">
            <div className="space-y-1">
               <div className="flex items-center gap-3">
                  <h3 className="text-2xl font-black text-slate-900 print:text-black">{m.machineCode}</h3>
                  <span className="bg-slate-900 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest print:border-black print:text-black">
                    {m.operationalStatus}
                  </span>
               </div>
               <p className="text-slate-600 text-xs font-bold uppercase tracking-widest print:text-gray-700">
                  {m.machineName} <span className="mx-2">|</span> {m.cellArea} <span className="mx-2">|</span> {m.layoutCode}
               </p>
            </div>
            <div className="flex items-center gap-6">
               <div className="text-right">
                  <p className="text-[10px] text-slate-500 font-bold uppercase print:text-gray-500">GÖREV ID / TASK ID</p>
                  <p className="text-sm font-mono font-bold text-slate-900 print:text-black">{tc.taskId}</p>
               </div>
               <div className="bg-white p-1 rounded border border-slate-200 print:border-black">
                  <QrCode size={48} className="text-black" />
               </div>
            </div>
         </div>

         <div className="p-8 space-y-8 print:p-4 print:space-y-4">
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 print:grid-cols-12 print:gap-4">
               
               <div className="lg:col-span-4 space-y-8 print:col-span-4 print:space-y-4">
                  <Section title="ZAMANLAMA & SÜRE" subtitle="Dates & Duration" icon={Calendar}>
                     <div className="space-y-3">
                        <PrintRow label="Hedef Başlangıç (Target Start)" value={formatDate(m.targetStartDate)} />
                        <PrintRow label="Hedef Bitiş (Target Finish)" value={formatDate(m.targetFinishDate)} />
                        <PrintRow label="Plandanan Süre (Planned Duration)" value="15 Days" />
                        <PrintRow label="Çalışma Penceresi (Work Window)" value={tc.workWindow} />
                     </div>
                  </Section>

                  <Section title="KASA NUMARALARI" subtitle="Crate Numbers" icon={Package}>
                     <div className="max-h-64 overflow-y-auto print:max-h-none print:overflow-visible">
                        <table className="w-full text-left text-[11px]">
                           <thead className="text-slate-500 uppercase font-bold border-b border-slate-200 print:text-gray-500 print:border-black">
                              <tr>
                                 <th className="pb-2">Kasa No</th>
                                 <th className="pb-2">İçerik</th>
                                 <th className="pb-2 text-right">Durum</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-slate-100 print:divide-black">
                              {m.crates.map(c => (
                                 <tr key={c.id}>
                                    <td className="py-2 font-mono text-slate-700 print:text-black">{c.id}</td>
                                    <td className="py-2 text-slate-600 print:text-black">{c.contentSummary}</td>
                                    <td className="py-2 text-right">
                                       <span className={c.status === 'Missing' ? 'text-rose-600 font-bold' : 'text-slate-700 print:text-black'}>
                                          {c.status}
                                       </span>
                                    </td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </Section>
               </div>

               <div className="lg:col-span-8 space-y-8 print:col-span-8 print:space-y-4">
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 print:grid-cols-2 print:gap-4">
                     <Section title="KAYNAK İSİMLERİ" subtitle="Resources" icon={Users}>
                        <div className="space-y-4">
                           {tc.resources.map(r => (
                              <div key={r.id} className="bg-slate-50 p-3 rounded border border-slate-200 print:bg-white print:border-black">
                                 <p className="text-sm font-bold text-slate-900 print:text-black">{r.name}</p>
                                 <p className="text-[10px] text-slate-900 uppercase font-bold print:text-black">{r.role}</p>
                                 <p className="text-[10px] text-slate-600 print:text-black">{r.skills}</p>
                              </div>
                           ))}
                        </div>
                     </Section>

                     <Section title="YERLEŞİM GÖRSELİ" subtitle="Visual Reference" icon={Layout}>
                        <div className="bg-slate-100 rounded-lg border border-slate-200 overflow-hidden print:border-black">
                           {layout && <img src={layout.imageUrl} alt="Layout" className="w-full h-40 object-cover opacity-90 print:opacity-100" />}
                           <div className="p-2 bg-slate-200 text-[10px] text-slate-600 print:bg-gray-100 print:text-black">
                              Görsel Notu: Temel yük kapasitesi doğrulanmalı.
                           </div>
                        </div>
                     </Section>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 print:grid-cols-2 print:gap-4">
                     <Section title="TEKNİK NOTLAR" subtitle="Technical Notes" icon={Info}>
                        <div className="text-[11px] text-slate-700 whitespace-pre-line leading-relaxed print:text-black">
                           {tc.technicalNotes}
                        </div>
                     </Section>
                     <Section title="İSG NOTLARI" subtitle="Safety / HSE" icon={ShieldAlert}>
                        <div className="text-[11px] text-rose-700 font-bold whitespace-pre-line leading-relaxed print:text-black">
                           {tc.safetyNotes}
                        </div>
                     </Section>
                  </div>

               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print:grid-cols-2 print:gap-4">
               <Section title="ARAÇ-GEREÇ LİSTESİ" subtitle="Tools & Equipment Checklist" icon={Hammer}>
                  <table className="w-full text-left text-[11px]">
                     <thead className="text-slate-500 uppercase font-bold border-b border-slate-200 print:text-black print:border-black">
                        <tr>
                           <th className="pb-2">Kalem (Item)</th>
                           <th className="pb-2">Spec</th>
                           <th className="pb-2">Adet</th>
                           <th className="pb-2 text-right">Tedarik</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100 print:divide-black">
                        {tc.tools.map(tool => (
                           <tr key={tool.id}>
                              <td className="py-2 text-slate-900 flex items-center gap-2 print:text-black">
                                 <input type="checkbox" checked={tool.isConfirmed} readOnly className="rounded border-slate-300 print:border-black" />
                                 {tool.item}
                              </td>
                              <td className="py-2 text-slate-600 print:text-black">{tool.spec}</td>
                              <td className="py-2 text-slate-600 print:text-black">{tool.qty}</td>
                              <td className="py-2 text-right text-slate-500 print:text-black">{tool.provider}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </Section>

               <Section title="SARF MALZEMELER" subtitle="Consumables / Spares" icon={Droplet}>
                  <table className="w-full text-left text-[11px]">
                     <thead className="text-slate-500 uppercase font-bold border-b border-slate-200 print:text-black print:border-black">
                        <tr>
                           <th className="pb-2">Malzeme (Item)</th>
                           <th className="pb-2">Spec</th>
                           <th className="pb-2">Adet</th>
                           <th className="pb-2 text-right">Kritik</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100 print:divide-black">
                        {tc.consumables.map(c => (
                           <tr key={c.id}>
                              <td className="py-2 text-slate-900 print:text-black">{c.item}</td>
                              <td className="py-2 text-slate-600 print:text-black">{c.spec}</td>
                              <td className="py-2 text-slate-600 print:text-black">{c.qty} {c.unit}</td>
                              <td className="py-2 text-right">
                                 {c.isCritical && <span className="text-rose-600 font-bold print:text-black">CRITICAL</span>}
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </Section>
            </div>

            <Section title="KURULUM ADIMLARI" subtitle="Installation Step Checklist" icon={CheckSquare}>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2 print:grid-cols-2 print:gap-x-6">
                  {tc.steps.map(step => (
                     <div key={step.id} className="flex items-center justify-between py-2 border-b border-slate-100 print:border-black">
                        <div className="flex items-center gap-3">
                           <input type="checkbox" checked={step.isDone} readOnly className="w-4 h-4 rounded border-slate-300 print:border-black" />
                           <span className="text-sm text-slate-900 print:text-black">{step.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono print:text-black">{step.estTime} | {step.signOff || '__'}</span>
                     </div>
                  ))}
               </div>
            </Section>

            <div className="grid grid-cols-2 gap-8 pt-8 print:pt-4 print:gap-4">
               <div className="border-t border-slate-200 pt-4 print:border-black">
                  <p className="text-[10px] text-slate-500 font-bold uppercase mb-8 print:text-black">TECHNICIAN SIGN-OFF (TEKNİSYEN İMZASI)</p>
                  <div className="flex justify-between items-end border-b border-slate-200 border-dashed pb-1 print:border-black">
                     <span className="text-xs text-slate-400 print:text-black">İsim / Name:</span>
                     <span className="text-xs text-slate-400 print:text-black">Tarih / Date:</span>
                  </div>
               </div>
               <div className="border-t border-slate-200 pt-4 print:border-black">
                  <p className="text-[10px] text-slate-500 font-bold uppercase mb-8 print:text-black">ENGINEER VERIFICATION (MÜHENDİS ONAYI)</p>
                  <div className="flex justify-between items-end border-b border-slate-200 border-dashed pb-1 print:border-black">
                     <span className="text-xs text-slate-400 print:text-black">İsim / Name:</span>
                     <span className="text-xs text-slate-400 print:text-black">Tarih / Date:</span>
                  </div>
               </div>
            </div>

         </div>
      </div>
    </div>
  );
};
