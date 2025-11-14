import { useCallback, useEffect, useMemo, useState } from 'react';
import type { EquipmentItem } from './EquipmentList';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { MapPin, Pencil, Trash2 } from 'lucide-react';
import apiClient from '../../apiConfig';
import EquipmentListLocationDialog from './EquipmentListLocationDialog';
import InventoryFeedbackDialog from './InventoryFeedbackDialog';

interface LocationDto {
  locationId: number;
  code: string;
  description?: string;
}

interface EquipmentListLocationsProps {
  items: EquipmentItem[];
}

type LocationRow = {
  locationId?: number;
  code: string;
  description?: string;
  itemCount: number;
};

export default function EquipmentListLocations({ items }: EquipmentListLocationsProps) {
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationDto | null>(null);
  const [isSavingLocation, setIsSavingLocation] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackVariant, setFeedbackVariant] = useState<'success' | 'error'>('success');

  const locationCounts = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((item) => {
      const locCode = item.lokasyon?.trim() || 'Depo';
      map.set(locCode, (map.get(locCode) ?? 0) + 1);
    });
    return map;
  }, [items]);

  const loadLocations = useCallback(async () => {
    try {
      const response = await apiClient.get<LocationDto[]>('/api/locations');
      setLocations(response.data);
    } catch (err) {
      console.error('Lokasyonlar yüklenemedi', err);
    }
  }, []);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  const mergedLocations = useMemo(() => {
    const map = new Map<string, LocationRow>();
    locations.forEach((location) => {
      map.set(location.code, {
        locationId: location.locationId,
        code: location.code,
        description: location.description,
        itemCount: locationCounts.get(location.code) ?? 0,
      });
    });

    locationCounts.forEach((count, code) => {
      if (!map.has(code)) {
        const fallback = items.find(
          (item) => (item.lokasyon?.trim() || 'Depo') === code,
        );
        map.set(code, {
          code,
          description: fallback?.anaGrup ?? 'Genel Depo',
          itemCount: count,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [items, locationCounts, locations]);

  useEffect(() => {
    if (!selectedLocation && mergedLocations.length > 0) {
      setSelectedLocation(mergedLocations[0].code);
    }
  }, [mergedLocations, selectedLocation]);

  const activeBucket = mergedLocations.find((loc) => loc.code === selectedLocation) ?? null;

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingLocation(null);
  };

  const handleSaveLocation = async (
    payload: { code: string; description?: string },
    locationId?: number,
  ) => {
    setIsSavingLocation(true);
    try {
      if (locationId) {
        await apiClient.put(`/api/locations/${locationId}`, payload);
        setFeedbackVariant('success');
        setFeedbackMessage('Lokasyon güncellendi.');
      } else {
        await apiClient.post('/api/locations', payload);
        setFeedbackVariant('success');
        setFeedbackMessage('Lokasyon kaydedildi.');
      }
      setFeedbackOpen(true);
      handleDialogClose();
      await loadLocations();
      if (locationId) {
        setSelectedLocation(payload.code);
      }
    } catch (err) {
      console.error('Lokasyon kaydedilemedi', err);
      setFeedbackVariant('error');
      setFeedbackMessage('Lokasyon kaydedilemedi.');
      setFeedbackOpen(true);
    } finally {
      setIsSavingLocation(false);
    }
  };

  const handleEditLocation = (loc: LocationRow) => {
    if (!loc.locationId) {
      return;
    }
    setEditingLocation({
      locationId: loc.locationId,
      code: loc.code,
      description: loc.description,
    });
    setIsDialogOpen(true);
  };

  const handleDeleteLocation = async (loc: LocationRow) => {
    if (!loc.locationId) {
      return;
    }
    if (loc.itemCount > 0) {
      setFeedbackVariant('error');
      setFeedbackMessage('Bu lokasyonda ürün bulunduğu için silinemez.');
      setFeedbackOpen(true);
      return;
    }

    try {
      await apiClient.delete(`/api/locations/${loc.locationId}`);
      setFeedbackVariant('success');
      setFeedbackMessage('Lokasyon silindi.');
      setFeedbackOpen(true);
      if (selectedLocation === loc.code) {
        setSelectedLocation(null);
      }
      await loadLocations();
    } catch (err) {
      console.error('Lokasyon silinemedi', err);
      setFeedbackVariant('error');
      setFeedbackMessage('Lokasyon silinemedi.');
      setFeedbackOpen(true);
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <h2 className="text-slate-900 text-xl font-bold">Lokasyon Yönetimi</h2>
          <p className="text-sm text-slate-600">Depo lokasyonlarını yönetin</p>
        </div>
        <Button
          className="bg-[#030213] text-white hover:bg-[#030213]/90"
          variant="default"
          onClick={() => {
            setEditingLocation(null);
            setIsDialogOpen(true);
          }}
        >
          + Yeni Lokasyon
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Lokasyon Listesi</CardTitle>
              <Badge variant="outline">{mergedLocations.length} lokasyon</Badge>
            </div>
            <p className="text-sm text-slate-500">Depoda tanımlı tüm lokasyonlar</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {mergedLocations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                Henüz lokasyon tanımlanmamış.
              </div>
            ) : (
              mergedLocations.map((loc) => (
                <div
                  key={loc.code}
                  className={`flex flex-col gap-1 rounded-2xl border p-4 transition ${
                    selectedLocation === loc.code
                      ? 'border-inventory-primary bg-inventory-primary/5'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                  onClick={() => setSelectedLocation(loc.code)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      setSelectedLocation(loc.code);
                    }
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <MapPin className="size-4" />
                      <span>{loc.code}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!loc.locationId}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleEditLocation(loc);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!loc.locationId}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDeleteLocation(loc);
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">{loc.description ?? 'Tanımlama bekleniyor'}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    {loc.itemCount} farklı malzeme
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lokasyon Stokları</CardTitle>
            <p className="text-sm text-slate-500">Soldaki listeden bir lokasyon seçin</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeBucket ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Seçilen:</p>
                    <p className="text-lg font-semibold text-slate-900">{activeBucket.code}</p>
                  </div>
                  <Badge variant="outline">{activeBucket.itemCount} adet</Badge>
                </div>
                <div className="space-y-2">
                  {items
                    .filter((item) => (item.lokasyon?.trim() || 'Depo') === activeBucket.code)
                    .slice(0, 3)
                    .map((item) => (
                      <div
                        key={item.equipmentItemID}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-4 py-2"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{item.kalemTanim}</p>
                          <p className="text-xs text-slate-500">{item.kalemNo}</p>
                        </div>
                        <Badge variant="secondary">{item.stok ?? 0} adet</Badge>
                      </div>
                    ))}
                  {items.filter((item) => (item.lokasyon?.trim() || 'Depo') === activeBucket.code)
                    .length > 3 && (
                    <p className="text-xs text-slate-500">Listeyi daraltmak için diğer lokasyonları inceleyin.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                Soldaki listeden bir lokasyon seçin
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <EquipmentListLocationDialog
        isOpen={isDialogOpen}
        onClose={handleDialogClose}
        onSave={(payload) => handleSaveLocation(payload, editingLocation?.locationId)}
        initialData={
          editingLocation
            ? { code: editingLocation.code, description: editingLocation.description }
            : undefined
        }
        title={editingLocation ? 'Lokasyonu Düzenle' : undefined}
        submitLabel={editingLocation ? 'Güncelle' : undefined}
        isSaving={isSavingLocation}
      />
      <InventoryFeedbackDialog
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        message={feedbackMessage}
        variant={feedbackVariant}
      />
    </div>
  );
}
