import { useCallback, useEffect, useMemo, useState } from 'react';
import apiClient from '../../apiConfig';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';
import { Badge } from '../ui/badge';
import InventoryConfirmDialog from './InventoryConfirmDialog';
import InventoryFeedbackDialog from './InventoryFeedbackDialog';

type LocationOption = {
  locationId: number;
  name: string;
  code?: string | null;
};

type CountSessionSummary = {
  sessionId: number;
  name: string;
  locationName?: string | null;
  createdAt: string;
  closedAt?: string | null;
  status: string;
  totalLines: number;
  countedLines: number;
};

type CountLineDto = {
  lineId: number;
  itemId: number;
  itemName: string;
  itemCode?: string | null;
  systemQuantity: number;
  countedQuantity?: number | null;
  difference: number;
  adjustmentMovementId?: number | null;
};

type CountSessionDetail = CountSessionSummary & {
  lines: CountLineDto[];
};

type Props = {
  onInventoryChanged?: () => void;
};

const EquipmentInventoryCounts = ({ onInventoryChanged }: Props) => {
  const [sessions, setSessions] = useState<CountSessionSummary[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [sessionDetail, setSessionDetail] = useState<CountSessionDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [createFormOpen, setCreateFormOpen] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionLocationId, setNewSessionLocationId] = useState<string>('all');
  const [lineSearch, setLineSearch] = useState('');
  const [diffOnly, setDiffOnly] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<number | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ id: number; status: string; name: string } | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackVariant, setFeedbackVariant] = useState<'success' | 'error'>('success');

  const loadSessions = useCallback(async () => {
    setIsLoadingSessions(true);
    try {
      const response = await apiClient.get<CountSessionSummary[]>('/api/inventory/count-sessions');
      setSessions(response.data);
    } catch {
      alert('Sayım oturumları yüklenemedi.');
    } finally {
      setIsLoadingSessions(false);
    }
  }, []);

  const loadSessionDetail = useCallback(async (sessionId: number) => {
    setIsLoadingDetail(true);
    try {
      const response = await apiClient.get<CountSessionDetail>(`/api/inventory/count-sessions/${sessionId}`);
      setSessionDetail(response.data);
    } catch {
      alert('Sayım oturumu detayları yüklenemedi.');
      setSessionDetail(null);
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  const loadLocations = useCallback(async () => {
    try {
      const response = await apiClient.get<LocationOption[]>('/api/inventory/locations');
      setLocations(response.data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadSessions();
    void loadLocations();
  }, [loadSessions, loadLocations]);

  useEffect(() => {
    if (selectedSessionId) {
      void loadSessionDetail(selectedSessionId);
    } else {
      setSessionDetail(null);
    }
  }, [selectedSessionId, loadSessionDetail]);

  const handleCreateSession = async () => {
    if (!newSessionName.trim()) {
      alert('Lütfen oturum adı girin.');
      return;
    }

    try {
      const response = await apiClient.post<CountSessionDetail>('/api/inventory/count-sessions', {
        name: newSessionName.trim(),
        locationId: newSessionLocationId === 'all' ? undefined : Number(newSessionLocationId),
      });
      setCreateFormOpen(false);
      setNewSessionName('');
      setNewSessionLocationId('all');
      await loadSessions();
      setSelectedSessionId(response.data.sessionId);
    } catch {
      alert('Oturum oluşturulamadı.');
    }
  };

  const handleUpdateLine = async (lineId: number, countedQuantity: number | null) => {
    if (!sessionDetail) return;
    try {
      await apiClient.put(`/api/inventory/count-sessions/${sessionDetail.sessionId}/lines/${lineId}`, {
        countedQuantity,
      });
      setSessionDetail({
        ...sessionDetail,
        lines: sessionDetail.lines.map((line) =>
          line.lineId === lineId
            ? {
              ...line,
              countedQuantity,
              difference: (countedQuantity ?? line.systemQuantity) - line.systemQuantity,
            }
            : line,
        ),
        countedLines:
          sessionDetail.countedLines +
          (countedQuantity !== null && lineId ? 1 : 0),
      });
    } catch {
      alert('Satır güncellenemedi.');
    }
  };

  const handleFinalize = async () => {
    if (!sessionDetail) return;
    const shortages = sessionDetail.lines.filter(
      (line) => (line.countedQuantity ?? line.systemQuantity) < line.systemQuantity,
    ).length;
    const surpluses = sessionDetail.lines.filter(
      (line) => (line.countedQuantity ?? line.systemQuantity) > line.systemQuantity,
    ).length;
    const confirm = window.confirm(
      `Bu oturumda ${shortages} eksik, ${surpluses} fazla satır var. Ayarlamaları uygulamak istiyor musunuz?`,
    );
    if (!confirm) return;

    try {
      const response = await apiClient.post<CountSessionDetail>(`/api/inventory/count-sessions/${sessionDetail.sessionId}/finalize`);
      setSessionDetail(response.data);
      await loadSessions();
      alert('Sayım oturumu kapatıldı.');
      if (onInventoryChanged) {
        onInventoryChanged();
      }
    } catch {
      alert('Oturum kapatılırken hata oluştu.');
    }
  };

  const filteredLines = useMemo(() => {
    if (!sessionDetail) return [];
    return sessionDetail.lines.filter((line) => {
      const matchesSearch =
        !lineSearch.trim() ||
        line.itemName.toLowerCase().includes(lineSearch.toLowerCase()) ||
        (line.itemCode ?? '').toLowerCase().includes(lineSearch.toLowerCase());
      const matchesDiff = !diffOnly || line.difference !== 0;
      return matchesSearch && matchesDiff;
    });
  }, [sessionDetail, lineSearch, diffOnly]);

  const handleDeleteSession = async (sessionId: number, status: string) => {
    if (status.toLowerCase() !== 'open') {
      setFeedbackMessage('Kapatılmış oturum silinemez.');
      setFeedbackVariant('error');
      setFeedbackOpen(true);
      return;
    }
    try {
      setDeletingSessionId(sessionId);
      await apiClient.delete(`/api/inventory/count-sessions/${sessionId}`);
      if (selectedSessionId === sessionId) {
        setSelectedSessionId(null);
      }
      await loadSessions();
      setFeedbackMessage('Oturum silindi.');
      setFeedbackVariant('success');
      setFeedbackOpen(true);
    } catch {
      setFeedbackMessage('Oturum silinemedi.');
      setFeedbackVariant('error');
      setFeedbackOpen(true);
    } finally {
      setDeletingSessionId(null);
      setDeleteDialog(null);
    }
  };

  const dialogs = (
    <>
      <InventoryConfirmDialog
        open={Boolean(deleteDialog)}
        onOpenChange={(open) => {
          if (!open) setDeleteDialog(null);
        }}
        title="Oturumu sil"
        message={`“${deleteDialog?.name ?? ''}” oturumunu silmek istiyor musunuz?`}
        confirmLabel="Evet, sil"
        cancelLabel="Vazgeç"
        onConfirm={() => deleteDialog && handleDeleteSession(deleteDialog.id, deleteDialog.status)}
      />
      <InventoryFeedbackDialog
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        message={feedbackMessage}
        variant={feedbackVariant}
        title={feedbackVariant === 'success' ? 'İşlem başarılı' : 'Bir sorun oluştu'}
      />
    </>
  );

  const renderSessionList = () => (
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_auto_auto_1fr]">
      <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Envanter Sayım Oturumları</h2>
        </div>
        <Button onClick={() => setCreateFormOpen((prev) => !prev)}>
          {createFormOpen ? 'Formu Gizle' : 'Yeni Oturum Oluştur'}
        </Button>
      </div>

      {createFormOpen && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Yeni Sayım Oturumu</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <Label>Oturum Adı</Label>
              <Input
                placeholder="Örn. Kasım 2025 Sayımı"
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Lokasyon</Label>
              <Select value={newSessionLocationId} onValueChange={(value) => setNewSessionLocationId(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Lokasyon seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tüm Depolar</SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc.locationId} value={String(loc.locationId)}>
                      {loc.code ? `${loc.name} (${loc.code})` : loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={handleCreateSession}>Oluştur</Button>
              <Button variant="outline" onClick={() => setCreateFormOpen(false)}>
                İptal
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      
        <div className="row-start-4 row-end-5 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
          <Table className="w-full">
            <TableHeader >
              <TableRow>
                <TableHead className="pl-3">Oturum</TableHead>
                <TableHead>Lokasyon</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>Oluşturulma</TableHead>
                <TableHead>Kapanış</TableHead>
                <TableHead>İlerleme</TableHead>
                <TableHead>İşlem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingSessions && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-slate-500">
                    Veriler yükleniyor...
                  </TableCell>
                </TableRow>
              )}
              {!isLoadingSessions && sessions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-slate-500">
                    Henüz sayım oturumu oluşturulmadı.
                  </TableCell>
                </TableRow>
              )}
              {!isLoadingSessions &&
                sessions.map((session) => (
                  <TableRow
                    key={session.sessionId}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => setSelectedSessionId(session.sessionId)}
                  >
                    <TableCell className="pl-3 font-semibold text-slate-900">{session.name}</TableCell>
                    <TableCell>{session.locationName ?? 'Tüm Depolar'}</TableCell>
                    <TableCell>
                      <Badge variant={session.status.toLowerCase() === 'open' ? 'default' : 'secondary'}>
                        {session.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(session.createdAt).toLocaleString('tr-TR')}</TableCell>
                    <TableCell>{session.closedAt ? new Date(session.closedAt).toLocaleString('tr-TR') : '—'}</TableCell>
                    <TableCell>
                      {session.countedLines}/{session.totalLines}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={session.status.toLowerCase() !== 'open' || deletingSessionId === session.sessionId}
                        onClick={() => setDeleteDialog({ id: session.sessionId, status: session.status, name: session.name })}
                      >
                        Sil
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
       </div>
      
    </div>
  );

  if (!selectedSessionId || !sessionDetail) {
    return (
      <>
        {renderSessionList()}
        {dialogs}
      </>
    );
  }

  const isOpen = sessionDetail.status.toLowerCase() === 'open';

  return (
    <>
    <div className="p-8 grid h-full min-h-0 grid-rows-[auto_auto_auto_1fr]">
      <Button variant="ghost" onClick={() => setSelectedSessionId(null)}>
        ← Oturum listesine dön
      </Button>

      <div className="grid gap-4 md:grid-cols-2 mb-8">
        <Card className='bg-card text-card-foreground flex flex-col gap-2 rounded-xl border'>
          <CardHeader>
            <CardTitle className="font-bold">{sessionDetail.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-slate-600">
            <p><strong>Durum:</strong> {sessionDetail.status}</p>
            <p><strong>Lokasyon:</strong> {sessionDetail.locationName ?? 'Tüm Depolar'}</p>
            <p><strong>Oluşturulma:</strong> {new Date(sessionDetail.createdAt).toLocaleString('tr-TR')}</p>
            {sessionDetail.closedAt && (
              <p><strong>Kapanış:</strong> {new Date(sessionDetail.closedAt).toLocaleString('tr-TR')}</p>
            )}
            <p>
              <strong>Satır sayısı:</strong>
              {' '}
              {sessionDetail.countedLines}
              /
              {sessionDetail.totalLines}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Filtreler</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Input
              placeholder="Malzeme ara..."
              value={lineSearch}
              onChange={(e) => setLineSearch(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={diffOnly}
                onChange={(e) => setDiffOnly(e.target.checked)}
              />
              Yalnızca fark olan satırları göster
            </label>
            {isOpen && (
              <Button onClick={handleFinalize} disabled={isLoadingDetail}>
                Sayımı tamamla ve ayarla
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="row-start-4 row-end-5 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
          <Table>
            <TableHeader className="sticky top-0 bg-white">
              <TableRow>
                <TableHead className="pl-6">Malzeme</TableHead>
                <TableHead>Sistem</TableHead>
                <TableHead>Sayım</TableHead>
                <TableHead>Fark</TableHead>
                <TableHead>Ayarlama</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingDetail && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-slate-500">
                    Veriler yükleniyor...
                  </TableCell>
                </TableRow>
              )}
              {!isLoadingDetail && filteredLines.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-slate-500">
                    Kayıt bulunamadı.
                  </TableCell>
                </TableRow>
              )}
              {!isLoadingDetail &&
                filteredLines.map((line) => (
                  <TableRow key={line.lineId} className="hover:bg-slate-50">
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{line.itemName}</span>
                        <span className="text-xs text-slate-500">{line.itemCode ?? '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell>{line.systemQuantity.toLocaleString('tr-TR')}</TableCell>
                    <TableCell>
                      {isOpen ? (
                        <Input
                          type="number"
                          className="w-32"
                          value={line.countedQuantity ?? ''}
                          onChange={(e) =>
                            handleUpdateLine(
                              line.lineId,
                              e.target.value === '' ? null : Number(e.target.value),
                            )
                          }
                        />
                      ) : (
                        line.countedQuantity?.toLocaleString('tr-TR') ?? '—'
                      )}
                    </TableCell>
                    <TableCell className={line.difference === 0 ? 'text-slate-500' : line.difference > 0 ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                      {line.difference}
                    </TableCell>
                    <TableCell>
                      {line.adjustmentMovementId ? (
                        <Badge variant="secondary">#{line.adjustmentMovementId}</Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
      </div>
    </div>
    {dialogs}
    </>
  );
};

export default EquipmentInventoryCounts;
