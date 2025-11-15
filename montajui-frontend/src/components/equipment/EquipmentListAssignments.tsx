import { useEffect, useState } from 'react';
import apiClient from '../../apiConfig';

type AssignmentRow = {
  assignmentId: number;
  itemName: string;
  itemCode: string;
  personnelName: string;
  department?: string;
  quantityRemaining: number;
  assignedAt: string;
};

const EquipmentListAssignments = () => {
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const response = await apiClient.get<Array<{
          assignmentId: number;
          itemName: string;
          itemCode: string;
          personnelName: string;
          quantityRemaining: number;
          assignedAt: string;
        }>>('/api/inventory/assignments');

        const mapped: AssignmentRow[] = response.data.map((item) => ({
          assignmentId: item.assignmentId,
          itemName: item.itemName,
          itemCode: item.itemCode,
          personnelName: item.personnelName,
          quantityRemaining: item.quantityRemaining,
          assignedAt: new Date(item.assignedAt).toLocaleDateString('tr-TR'),
        }));
        setAssignments(mapped);
      } catch (err) {
        console.error('Assignments could not be loaded', err);
        setAssignments([]);
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, []);

  return (
    <div className="p-8 space-y-6">
      <div className="space-y-2">
        <h2 className="text-slate-900 text-xl font-bold">Aktif Zimmetler</h2>
        <p className="text-sm text-slate-600">Personellerde bulunan tüm malzemeleri görüntüleyin</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-semibold text-slate-900">Aktif Zimmet Listesi</p>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Toplam {assignments.length} aktif zimmet
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto px-6 py-4">
          <table className="w-full text-left text-sm text-slate-600">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="py-3 pr-4">Malzeme</th>
                <th className="py-3 pr-4">Personel</th>
                <th className="py-3 pr-4 text-right">Miktar</th>
                <th className="py-3 pr-4">Zimmet Tarihi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    Yükleniyor...
                  </td>
                </tr>
              )}
              {!isLoading && assignments.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    Aktif zimmet yok
                  </td>
                </tr>
              )}
              {!isLoading &&
                assignments.map((assignment) => (
                  <tr key={assignment.assignmentId} className="border-t border-slate-100">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">{assignment.itemName}</p>
                      <p className="text-xs text-slate-500">{assignment.itemCode}</p>
                    </td>
                    <td className="py-3 pr-4">{assignment.personnelName}</td>
                    <td className="py-3 pr-4 text-right">{assignment.quantityRemaining} adet</td>
                    <td className="py-3 pr-4">{assignment.assignedAt}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EquipmentListAssignments;
