import React from 'react';
import { FileText } from 'lucide-react';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import type { Shipment } from './types';

type LogisticsReportsProps = {
  reportHtml: string | null;
  isGenerating: boolean;
  onGenerate: () => void;
  shipments: Shipment[];
  selectedShipmentId: string;
  onSelectShipment: (value: string) => void;
};

const LogisticsReports: React.FC<LogisticsReportsProps> = ({
  reportHtml,
  isGenerating,
  onGenerate,
  shipments,
  selectedShipmentId,
  onSelectShipment,
}) => (
  <div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr] gap-6">
    <div className="row-start-1 row-end-2 flex items-center justify-between">
      <h2 className="text-slate-900 text-2xl font-bold">Resmi Raporlar</h2>
    </div>

    <div className="row-start-2 row-end-3 min-h-0 flex flex-col gap-4">
      <div className="inventory-view h-full flex flex-col min-h-0">
        <div className="inventory-view-header">
          <div className="flex-1">
            <h1>Sevkiyat Özeti</h1>
            <p>Hazırlanan sevkiyatın özet raporu.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-64">
              <Select value={selectedShipmentId} onValueChange={onSelectShipment}>
                <SelectTrigger>
                  <SelectValue placeholder="Sevkiyat Seçin" />
                </SelectTrigger>
                <SelectContent>
                  {shipments.map((shipment) => (
                    <SelectItem key={shipment.id} value={shipment.id.toString()}>
                      {shipment.name} ({shipment.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={onGenerate}
              disabled={isGenerating || !selectedShipmentId}
              className="inventory-btn-primary"
            >
              {isGenerating ? (
                <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
              ) : <FileText className="w-5 h-5" />}
              Rapor Oluştur
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
          {reportHtml ? (
            <div className="overflow-y-auto h-full p-8 prose prose-slate max-w-none">
              <div dangerouslySetInnerHTML={{ __html: reportHtml }} />
            </div>
          ) : (
            <div className="inventory-loading h-full">
              <div className="flex flex-col items-center gap-2">
                <FileText className="w-10 h-10 text-slate-300" />
                <div className="text-sm text-slate-500">
                  {selectedShipmentId ? "Rapor oluşturmak için butona tıklayın." : "Henüz bir sevkiyat seçilmedi."}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default LogisticsReports;

