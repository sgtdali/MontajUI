import React from 'react';

const EquipmentListAssignments: React.FC = () => (
  <div className="p-8 space-y-6">
    <div className="space-y-2">
      <h2 className="text-slate-900 text-xl font-bold">Aktif Zimmetler</h2>
      <p className="text-sm text-slate-600">Personellerde bulunan tüm malzemeleri görüntüleyin</p>
    </div>

    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="px-6 pt-6 space-y-1">
        <p className="text-lg font-semibold text-slate-900">Aktif Zimmet Listesi</p>
        <p className="text-xs uppercase tracking-wide text-slate-500">
          Toplam 0 aktif zimmet
        </p>
      </div>

      <div className="border-t border-slate-100 px-6 py-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3 pr-6">Malzeme</th>
                <th className="py-3 pr-6">Personel</th>
                <th className="py-3 pr-6">Bölüm</th>
                <th className="py-3 pr-6">Miktar</th>
                <th className="py-3 pr-6">Zimmet Tarihi</th>
                <th className="py-3">Süre</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                  Aktif zimmet yok
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
);

export default EquipmentListAssignments;
