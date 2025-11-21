import React, { useState, useMemo } from 'react';
import { format, addDays, isBefore, isAfter, parseISO, differenceInDays } from 'date-fns';
import { tr } from 'date-fns/locale';
import { ClipboardCheck, AlertTriangle, CheckCircle, XCircle, Calendar as CalendarIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '../ui/table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '../ui/dialog';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import apiClient from '../../apiConfig';
import type { EquipmentItem } from './EquipmentList';

interface EquipmentCalibrationPageProps {
    items: EquipmentItem[];
    onUpdateItem: () => Promise<void>;
}

export const EquipmentCalibrationPage: React.FC<EquipmentCalibrationPageProps> = ({
    items,
    onUpdateItem,
}) => {
    const [selectedItem, setSelectedItem] = useState<EquipmentItem | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [newCalibrationDate, setNewCalibrationDate] = useState<string>(
        new Date().toISOString().split('T')[0]
    );
    const [isSaving, setIsSaving] = useState(false);

    // Filter items that require calibration
    const calibrationItems = useMemo(() => {
        return items.filter((item) => item.isCalibrationRequired);
    }, [items]);

    // Calculate statistics and process items
    const processedItems = useMemo(() => {
        const today = new Date();
        const next30Days = addDays(today, 30);

        return calibrationItems.map((item) => {
            const lastDate = item.lastCalibrationDate ? parseISO(item.lastCalibrationDate) : null;
            let nextDueDate: Date | null = null;
            let status: 'valid' | 'expiring' | 'expired' | 'unknown' = 'unknown';

            if (lastDate && item.calibrationIntervalDays) {
                nextDueDate = addDays(lastDate, item.calibrationIntervalDays);

                if (isBefore(nextDueDate, today)) {
                    status = 'expired';
                } else if (isBefore(nextDueDate, next30Days)) {
                    status = 'expiring';
                } else {
                    status = 'valid';
                }
            }

            return {
                ...item,
                nextDueDate,
                daysRemaining: nextDueDate ? differenceInDays(nextDueDate, today) : null,
                status,
            };
        }).sort((a, b) => {
            // Sort by next due date (ascending), nulls last
            if (!a.nextDueDate) return 1;
            if (!b.nextDueDate) return -1;
            return a.nextDueDate.getTime() - b.nextDueDate.getTime();
        });
    }, [calibrationItems]);

    const stats = useMemo(() => {
        return {
            expired: processedItems.filter((i) => i.status === 'expired').length,
            expiring: processedItems.filter((i) => i.status === 'expiring').length,
            valid: processedItems.filter((i) => i.status === 'valid').length,
        };
    }, [processedItems]);

    const handleMarkAsCalibrated = (item: EquipmentItem) => {
        setSelectedItem(item);
        setNewCalibrationDate(new Date().toISOString().split('T')[0]);
        setIsDialogOpen(true);
    };

    const handleSaveCalibration = async () => {
        if (!selectedItem) return;

        try {
            setIsSaving(true);
            // Construct the payload to update only the calibration date
            // We need to send the full object or at least the required fields depending on the API.
            // Assuming the standard update endpoint requires the full object structure as per EquipmentListProductDialog.

            // However, usually for a specific action like this, a PATCH or specific endpoint is better.
            // But based on the prompt "make a PUT API request to update the LastCalibrationDate", 
            // and looking at EquipmentList.tsx handleSaveFromDialog, it uses PUT /api/equipmentitems/${id}.

            // We'll construct a payload similar to handleSaveFromDialog but with updated lastCalibrationDate
            const payload = {
                ...selectedItem,
                lastCalibrationDate: new Date(newCalibrationDate).toISOString(),
                // Ensure other fields are correctly formatted if needed, but spreading selectedItem should work 
                // if the backend accepts the same shape it returns, minus some read-only fields maybe.
                // Let's be safer and map it like handleSaveFromDialog does to avoid sending extra fields or wrong formats.
                siraNo: selectedItem.siraNo,
                kalemNo: selectedItem.kalemNo,
                kalemTanim: selectedItem.kalemTanim,
                olcuAciklama: selectedItem.olcuAciklama,
                ureticiKodu: selectedItem.ureticiKodu,
                ureticiKodu2: selectedItem.ureticiKodu2,
                tedarikci: selectedItem.tedarikci,
                anaGrup: selectedItem.anaGrup,
                araGrup: selectedItem.araGrup,
                altGrup: selectedItem.altGrup,
                stok: selectedItem.stok,
                durum: selectedItem.durum,
                lokasyon: selectedItem.lokasyon,
                minStock: selectedItem.minStock,
                sonKullanimTarihi: selectedItem.sonKullanimTarihi,
                sayimTarihi: selectedItem.sayimTarihi,
                fiyat: selectedItem.fiyat,
                gorselUrl: selectedItem.gorselUrl,
                isCalibrationRequired: selectedItem.isCalibrationRequired,
                calibrationIntervalDays: selectedItem.calibrationIntervalDays,
            };

            await apiClient.put(`/api/equipmentitems/${selectedItem.equipmentItemID}`, payload);

            await onUpdateItem();
            setIsDialogOpen(false);
            setSelectedItem(null);
        } catch (error) {
            console.error('Failed to update calibration date', error);
            // Ideally show an error toast here
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="h-full flex flex-col space-y-6 p-6 overflow-y-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">Kalibrasyon Yönetimi</h2>
                    <p className="text-slate-500">
                        Kalibrasyon gerektiren ekipmanların durumunu takip edin ve güncelleyin.
                    </p>
                </div>
            </div>

            {/* Dashboard Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card className="bg-red-50 border-red-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-red-900">Süresi Dolmuş</CardTitle>
                        <XCircle className="h-4 w-4 text-red-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-700">{stats.expired}</div>
                        <p className="text-xs text-red-600">Acil kalibrasyon gerekiyor</p>
                    </CardContent>
                </Card>

                <Card className="bg-amber-50 border-amber-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-amber-900">Yaklaşan</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-amber-700">{stats.expiring}</div>
                        <p className="text-xs text-amber-600">30 gün içinde dolacak</p>
                    </CardContent>
                </Card>

                <Card className="bg-emerald-50 border-emerald-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-emerald-900">Güncel</CardTitle>
                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-emerald-700">{stats.valid}</div>
                        <p className="text-xs text-emerald-600">Kalibrasyonu geçerli</p>
                    </CardContent>
                </Card>
            </div>

            {/* Data Table */}
            <div className="rounded-md border bg-white">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Ekipman</TableHead>
                            <TableHead>Son Kalibrasyon</TableHead>
                            <TableHead>Aralık (Gün)</TableHead>
                            <TableHead>Sonraki Kalibrasyon</TableHead>
                            <TableHead>Kalan Gün</TableHead>
                            <TableHead>Durum</TableHead>
                            <TableHead className="text-right">İşlem</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {processedItems.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    Kalibrasyon gerektiren ekipman bulunamadı.
                                </TableCell>
                            </TableRow>
                        ) : (
                            processedItems.map((item) => (
                                <TableRow key={item.equipmentItemID}>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium text-slate-900">{item.kalemTanim}</span>
                                            <span className="text-xs text-slate-500">{item.kalemNo}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {item.lastCalibrationDate
                                            ? format(parseISO(item.lastCalibrationDate), 'd MMMM yyyy', { locale: tr })
                                            : '-'}
                                    </TableCell>
                                    <TableCell>{item.calibrationIntervalDays || '-'}</TableCell>
                                    <TableCell>
                                        {item.nextDueDate ? (
                                            <div className="flex items-center gap-2">
                                                <CalendarIcon className="h-3 w-3 text-slate-400" />
                                                <span>{format(item.nextDueDate, 'd MMMM yyyy', { locale: tr })}</span>
                                            </div>
                                        ) : (
                                            '-'
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {item.daysRemaining !== null ? (
                                            <span className={
                                                item.daysRemaining < 0 ? 'text-red-600 font-medium' :
                                                    item.daysRemaining <= 30 ? 'text-amber-600 font-medium' :
                                                        'text-emerald-600'
                                            }>
                                                {item.daysRemaining < 0
                                                    ? `${Math.abs(item.daysRemaining)} gün geçti`
                                                    : `${item.daysRemaining} gün`}
                                            </span>
                                        ) : '-'}
                                    </TableCell>
                                    <TableCell>
                                        {item.status === 'expired' && (
                                            <Badge variant="destructive" className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200">
                                                Süresi Dolmuş
                                            </Badge>
                                        )}
                                        {item.status === 'expiring' && (
                                            <Badge variant="secondary" className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200">
                                                Yaklaşıyor
                                            </Badge>
                                        )}
                                        {item.status === 'valid' && (
                                            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                                                Güncel
                                            </Badge>
                                        )}
                                        {item.status === 'unknown' && (
                                            <Badge variant="outline" className="text-slate-500">
                                                Belirsiz
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-8"
                                            onClick={() => handleMarkAsCalibrated(item)}
                                        >
                                            <ClipboardCheck className="mr-2 h-3 w-3" />
                                            Kalibre Et
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Calibration Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Kalibrasyonu Güncelle</DialogTitle>
                        <DialogDescription>
                            {selectedItem?.kalemTanim} için yeni kalibrasyon tarihini girin.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="date" className="text-right">
                                Tarih
                            </Label>
                            <Input
                                id="date"
                                type="date"
                                value={newCalibrationDate}
                                onChange={(e) => setNewCalibrationDate(e.target.value)}
                                className="col-span-3"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>
                            İptal
                        </Button>
                        <Button onClick={handleSaveCalibration} disabled={isSaving}>
                            {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};
