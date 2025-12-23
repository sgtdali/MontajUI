import React from 'react';
import { FileText } from 'lucide-react';
import { Button } from '../ui/button';

type LogisticsReportsProps = {
  reportHtml: string | null;
  isGenerating: boolean;
  onGenerate: () => void;
};

const LogisticsReports: React.FC<LogisticsReportsProps> = ({
  reportHtml,
  isGenerating,
  onGenerate,
}) => (
  <div className="p-8 space-y-6">
    <div>
      <h2 className="text-slate-900 text-2xl font-bold">Sevkiyat Raporu</h2>
    </div>

    <div className="inventory-view">
      <div className="inventory-view-header">
        <div>
          <h1>Sevkiyat Özeti</h1>
          <p>Hazırlanan sevkiyatın özet raporu.</p>
        </div>
        <Button
          onClick={onGenerate}
          disabled={isGenerating}
          className="inventory-btn-primary"
        >
          {isGenerating ? (
            <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
          ) : <FileText className="w-5 h-5" />}
          Rapor Oluştur
        </Button>
      </div>

      {reportHtml ? (
        <div className="prose prose-slate max-w-none rounded-2xl border border-inventory-border-subtle bg-white p-8">
          <div dangerouslySetInnerHTML={{ __html: reportHtml }} />
        </div>
      ) : (
        <div className="inventory-loading">
          <div className="flex flex-col items-center gap-2">
            <FileText className="w-10 h-10 text-slate-300" />
            <div className="text-sm text-slate-500">Henüz rapor oluşturulmadı.</div>
          </div>
        </div>
      )}
    </div>
  </div>
);

export default LogisticsReports;
