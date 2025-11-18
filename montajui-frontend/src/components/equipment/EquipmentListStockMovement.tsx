import { useEffect, useMemo, useState } from 'react';



import type { EquipmentItem, InventoryActionPayload, InventoryOperationResult } from './EquipmentList';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';



import { Button } from '../ui/button';



import { Input } from '../ui/input';



import { Label } from '../ui/label';



import { Textarea } from '../ui/textarea';



import {



  Select,



  SelectContent,



  SelectItem,



  SelectTrigger,



  SelectValue,



} from '../ui/select';



import {



  ArrowDownToLine,



  ArrowUpFromLine,



  Trash2,



  AlertTriangle,



} from 'lucide-react';



import { Badge } from '../ui/badge';



import { useAuth } from '../../context/AuthContext';



import { usePersonnelList } from '../../hooks/usePersonnelData';



import apiClient from '../../apiConfig';







type InventoryActionType = InventoryActionPayload['action'];







type AssignmentPreview = {



  assignmentId: number;



  itemId: number;



  itemName: string;



  itemCode: string;



  quantityRemaining: number;



  assignedAt: string;



};







type LocationOption = {



  locationId: number;



  name: string;



  code?: string | null;



};








const SHARED_IMAGE_FOLDER =
  'C:/Users/tvural.REPKON/Desktop/Pic';
const SHARED_IMAGE_BASE_URL = encodeURI(SHARED_IMAGE_FOLDER);
const NETWORK_IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg'];

type SharedNetworkImageProps = {
  sku: string;
  alt: string;
  className?: string;
};

const SharedNetworkImage = ({ sku, alt, className = '' }: SharedNetworkImageProps) => {
  const [sourceIndex, setSourceIndex] = useState(0);

  useEffect(() => {
    setSourceIndex(0);
  }, [sku]);

  const handleError = () => {
    setSourceIndex((current) =>
      current + 1 < NETWORK_IMAGE_EXTENSIONS.length ? current + 1 : current,
    );
  };

  const normalizedSku = sku.trim();
  const source = `${SHARED_IMAGE_BASE_URL}/${encodeURIComponent(normalizedSku)}.${NETWORK_IMAGE_EXTENSIONS[sourceIndex]}`;

  return (
    <img
      src={source}
      alt={alt}
      className={className}
      onError={handleError}
    />
  );
};
interface Props {

  items: EquipmentItem[];

  onInventoryAction: (payload: InventoryActionPayload) => Promise<InventoryOperationResult | null>;

}





export default function EquipmentListStockMovement({ items, onInventoryAction }: Props) {



  const { user: authUser } = useAuth();



  const personnelQuery = useMemo(() => ({ employmentStatus: 'Active' }), []);



  const { data: personnelList } = usePersonnelList(personnelQuery);







  const [action, setAction] = useState<InventoryActionType>('OUT');



  const [adjustmentMode, setAdjustmentMode] = useState<'warehouse' | 'person'>('person');



  const [selectedItemId, setSelectedItemId] = useState<string>('');



  const [selectedPersonnelId, setSelectedPersonnelId] = useState<string>('');



  const [quantity, setQuantity] = useState<string>('');



  const [note, setNote] = useState<string>('');



  const [assignments, setAssignments] = useState<AssignmentPreview[]>([]);



  const [assignmentsLoading, setAssignmentsLoading] = useState(false);



  const [locations, setLocations] = useState<LocationOption[]>([]);

  const [locationsLoading, setLocationsLoading] = useState(false);

  const [locationsError, setLocationsError] = useState<string | null>(null);

  const [selectedLocationId, setSelectedLocationId] = useState<string>('');

  const [calibrationAlert, setCalibrationAlert] = useState<{ statusLabel?: string; message: string } | null>(null);









  const selectedItem = useMemo(



    () => items.find((item) => String(item.equipmentItemID) === selectedItemId),



    [items, selectedItemId],



  );







  const selectedPersonnel = useMemo(



    () => personnelList?.find((person) => String(person.personnelId) === selectedPersonnelId),



    [personnelList, selectedPersonnelId],



  );







  

  const featuredItems = useMemo(() => {
    const sorted = [...items];
    sorted.sort((a, b) => (b.stok ?? 0) - (a.stok ?? 0));
    return sorted.slice(0, 6);
  }, [items]);

  const requiresPersonnel =



    action === 'OUT' ||



    action === 'IN' ||



    ((action === 'SCRAP' || action === 'LOST') && adjustmentMode === 'person');







  const requiresWarehouseLocation =

    action === 'OUT' ||

    action === 'IN' ||

    ((action === 'SCRAP' || action === 'LOST') && adjustmentMode === 'warehouse');



  const resolveCalibrationLabel = (status?: string | null) => {

    switch ((status ?? '').toUpperCase()) {

      case 'OVERDUE':

        return 'Kalibrasyon GecikmiÅŸ';

      case 'DUESOON':

        return 'Kalibrasyon YaklaÅŸÄ±yor';

      case 'UNKNOWN':

        return 'Kalibrasyon Bilgisi Eksik';

      case 'OK':

        return 'Kalibrasyon GÃ¼ncel';

      default:

        return 'Kalibrasyon UyarÄ±sÄ±';

    }

  };





  useEffect(() => {



    if (!requiresPersonnel || !selectedPersonnelId) {



      setAssignments([]);



      return;



    }







    let cancelled = false;



    setAssignmentsLoading(true);







    apiClient



      .get<Array<{



        assignmentId: number;



        itemId: number;



        itemName: string;



        itemCode: string;



        quantityRemaining: number;



        assignedAt: string;



      }>>('/api/inventory/assignments', {



        params: {



          personnelId: Number(selectedPersonnelId),



          activeOnly: true,



        },



      })



      .then((response) => {



        if (cancelled) {



          return;



        }



        const mapped: AssignmentPreview[] = response.data.map((dto) => ({



          assignmentId: dto.assignmentId,



          itemId: dto.itemId,



          itemName: dto.itemName,



          itemCode: dto.itemCode,



          quantityRemaining: dto.quantityRemaining,



          assignedAt: new Date(dto.assignedAt).toLocaleDateString('tr-TR'),



        }));



        setAssignments(mapped);



      })



      .catch(() => {



        if (!cancelled) {



          setAssignments([]);



        }



      })



      .finally(() => {



        if (!cancelled) {



          setAssignmentsLoading(false);



        }



      });







    return () => {



      cancelled = true;



    };



  }, [requiresPersonnel, selectedPersonnelId]);







  useEffect(() => {

    let isMounted = true;

    const loadLocations = async () => {

      try {

        setLocationsLoading(true);

        setLocationsError(null);

        const response = await apiClient.get<LocationOption[]>('/api/inventory/locations');

        if (!isMounted) {

          return;

        }

        setLocations(response.data);

      } catch (err) {

        if (isMounted) {

          console.error('Lokasyonlar yÃ¼klenemedi', err);

          setLocations([]);

          setLocationsError('Lokasyonlar yÃ¼klenemedi.');

        }

      } finally {

        if (isMounted) {

          setLocationsLoading(false);

        }

      }

    };

    void loadLocations();

    return () => {

      isMounted = false;

    };

  }, []);



  useEffect(() => {

    if (!selectedLocationId && locations.length > 0) {

      setSelectedLocationId(String(locations[0].locationId));

    }

  }, [locations, selectedLocationId]);





  const resetForm = () => {



    setQuantity('');



    setNote('');



    setSelectedItemId('');



  };







  const handleActionChange = (next: InventoryActionType) => {

    setAction(next);

    if (next === 'SCRAP' || next === 'LOST') {

      setAdjustmentMode('warehouse');

    } else {

      setAdjustmentMode('person');

    }

    setCalibrationAlert(null);

  };





  const handleSubmit = async (event: React.FormEvent) => {

    event.preventDefault();

    const parsedQuantity = Number(quantity);

    if (requiresWarehouseLocation && !selectedLocationId) {

      alert('LÃ¼tfen bir lokasyon seÃ§in.');

      return;

    }



    if (!selectedItemId || Number.isNaN(parsedQuantity) || parsedQuantity <= 0) {



      alert('LÃƒÂ¼tfen malzeme ve miktar seÃƒÂ§in.');



      return;



    }



    if (requiresPersonnel && !selectedPersonnelId) {



      alert('LÃƒÂ¼tfen personel seÃƒÂ§in.');



      return;



    }







    const locationIdValue =

      requiresWarehouseLocation && selectedLocationId

        ? Number(selectedLocationId)

        : undefined;



    const payload: InventoryActionPayload =

      action === 'OUT' || action === 'IN'

        ? {

            action,

            itemId: Number(selectedItemId),

            personnelId: Number(selectedPersonnelId),

            quantity: parsedQuantity,

            note: note.trim() || undefined,

            performedBy: authUser?.username,

            locationId: locationIdValue,

          }

        : {

            action,

            itemId: Number(selectedItemId),

            quantity: parsedQuantity,

            personnelId:

              adjustmentMode === 'person' ? Number(selectedPersonnelId) : undefined,

            note: note.trim() || undefined,

            performedBy: authUser?.username,

            locationId: locationIdValue,

          };



    const result = await onInventoryAction(payload);
    if (!result) {
      return;
    }
    if (result?.calibrationWarning) {
      setCalibrationAlert({
        statusLabel: resolveCalibrationLabel(result.calibrationStatus),
        message:
          result.calibrationWarningMessage ??
          'Kalibrasyon ile ilgili bir uyarÄ± bulunuyor.',

      });

    } else {

      setCalibrationAlert(null);

    }

    resetForm();

  };





  const actionLabels: Record<InventoryActionType, string> = {



    OUT: 'Zimmetle',



    IN: 'Ã„Â°ade Al',



    SCRAP: 'Hurda Kaydet',



    LOST: 'KayÃ„Â±p Kaydet',



  };







  const noteLabel =



    action === 'SCRAP'



      ? 'Hurda AÃƒÂ§Ã„Â±klamasÃ„Â±'



      : action === 'LOST'



        ? 'KayÃ„Â±p AÃƒÂ§Ã„Â±klamasÃ„Â±'



        : 'Not / AÃƒÂ§Ã„Â±klama';







  return (



    <div className="p-8">



      <div className="mb-8">



        <h2 className="mb-1 text-slate-900 text-xl font-bold">HÃ„Â±zlÃ„Â± Envanter Ã„Â°Ã…Å¸lemleri</h2>







      </div>







      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">



        <Card>



          <CardHeader>



            <CardTitle>Yeni Ã„Â°Ã…Å¸lem</CardTitle>



          </CardHeader>



          <CardContent>



            <form onSubmit={handleSubmit} className="space-y-5">

              {calibrationAlert && (

                <div className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900">

                  <div className="flex flex-wrap items-center gap-2 font-semibold">

                    <AlertTriangle className="size-4" />

                    Kalibrasyon Uyarısı

                    {calibrationAlert.statusLabel && (

                      <Badge variant="outline" className="border-amber-400 text-amber-900">

                        {calibrationAlert.statusLabel}

                      </Badge>

                    )}

                  </div>

                  <p className="mt-1 text-amber-900">{calibrationAlert.message}</p>

                </div>

              )}



              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">



                <Button



                  type="button"



                  variant={action === 'OUT' ? 'default' : 'outline'}



                  className="w-full"



                  onClick={() => handleActionChange('OUT')}



                >



                  <ArrowUpFromLine className="mr-2 size-4" />



                  Zimmet



                </Button>



                <Button



                  type="button"



                  variant={action === 'IN' ? 'default' : 'outline'}



                  className="w-full"



                  onClick={() => handleActionChange('IN')}



                >



                  <ArrowDownToLine className="mr-2 size-4" />



                  Ã„Â°ade



                </Button>



                <Button



                  type="button"



                  variant={action === 'SCRAP' ? 'default' : 'outline'}



                  className="w-full"



                  onClick={() => handleActionChange('SCRAP')}



                >



                  <Trash2 className="mr-2 size-4" />



                  Hurda



                </Button>



                <Button



                  type="button"



                  variant={action === 'LOST' ? 'default' : 'outline'}



                  className="w-full"



                  onClick={() => handleActionChange('LOST')}



                >



                  <AlertTriangle className="mr-2 size-4" />



                  KayÃ„Â±p



                </Button>



              </div>







              {(action === 'SCRAP' || action === 'LOST') && (



                <div className="grid grid-cols-2 gap-3">



                  <Button



                    type="button"



                    variant={adjustmentMode === 'warehouse' ? 'default' : 'outline'}



                    onClick={() => setAdjustmentMode('warehouse')}



                  >



                    Depodan



                  </Button>



                  <Button



                    type="button"



                    variant={adjustmentMode === 'person' ? 'default' : 'outline'}



                    onClick={() => setAdjustmentMode('person')}



                  >



                    Personelden



                  </Button>



                </div>



              )}







              <div className="space-y-2">



                <Label htmlFor="product">Malzeme</Label>



                <Select value={selectedItemId} onValueChange={setSelectedItemId}>



                  <SelectTrigger id="product">



                    <SelectValue placeholder="Bir malzeme seÃƒÂ§in" />



                  </SelectTrigger>



                  <SelectContent>



                    {items.map((item) => (



                      <SelectItem



                        key={item.equipmentItemID}



                        value={String(item.equipmentItemID)}



                      >



                        {item.kalemTanim} ({item.kalemNo})



                      </SelectItem>



                    ))}



                  </SelectContent>



                </Select>



              </div>



              {requiresWarehouseLocation && (

                <div className="space-y-2">

                  <Label htmlFor="location">Lokasyon</Label>

                  <Select

                    value={selectedLocationId}

                    onValueChange={setSelectedLocationId}

                    disabled={locationsLoading || locations.length === 0}

                  >

                    <SelectTrigger id="location">

                      <SelectValue

                        placeholder={

                          locationsLoading

                            ? 'Lokasyonlar yÃ¼kleniyor...'

                            : 'Lokasyon seÃ§in'

                        }

                      />

                    </SelectTrigger>

                    <SelectContent>

                      {locations.map((location) => (

                        <SelectItem

                          key={location.locationId}

                          value={String(location.locationId)}

                        >

                          {location.name}

                          {location.code ? ` (${location.code})` : ''}

                        </SelectItem>

                      ))}

                    </SelectContent>

                  </Select>

                  {locationsError && (

                    <p className="text-sm text-destructive">{locationsError}</p>

                  )}

                </div>

              )}



              {requiresPersonnel && (

                <div className="space-y-2">



                  <Label htmlFor="personnel">Personel</Label>



                  <Select



                    value={selectedPersonnelId}



                    onValueChange={setSelectedPersonnelId}



                  >



                    <SelectTrigger id="personnel">



                      <SelectValue placeholder="Personel seÃƒÂ§in" />



                    </SelectTrigger>



                    <SelectContent>



                      {(personnelList ?? []).map((person) => (



                        <SelectItem



                          key={person.personnelId}



                          value={String(person.personnelId)}



                        >



                          {person.fullName}



                        </SelectItem>



                      ))}



                    </SelectContent>



                  </Select>



                  {requiresPersonnel && (



                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">



                      {assignmentsLoading && <p>Zimmetler yÃƒÂ¼kleniyor...</p>}



                      {!assignmentsLoading && assignments.length === 0 && (



                        <p>Aktif zimmet bulunamadÃ„Â±.</p>



                      )}



                      {!assignmentsLoading &&



                        assignments.length > 0 && (



                          <div className="space-y-2 max-h-40 overflow-y-auto">



                            {assignments.map((assignment) => (



                              <div



                                key={assignment.assignmentId}



                                className="rounded-md border border-slate-200 bg-white px-3 py-2"



                              >



                                <div className="flex items-center justify-between text-sm font-semibold text-slate-900">



                                  <span>{assignment.itemName}</span>



                                  <span>{assignment.quantityRemaining} adet</span>



                                </div>



                                <p className="text-xs text-slate-500">



                                  {assignment.itemCode} Ã¢â‚¬Â¢ {assignment.assignedAt}



                                </p>



                              </div>



                            ))}



                          </div>



                        )}



                    </div>



                  )}



                </div>



              )}







              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">



                <div className="space-y-2">



                  <Label htmlFor="quantity">Miktar</Label>



                  <Input



                    id="quantity"



                    type="number"



                    min="1"



                    value={quantity}



                    onChange={(event) => setQuantity(event.target.value)}



                  />



                </div>



                <div className="space-y-2">



                  <Label htmlFor="note">{noteLabel}</Label>



                  <Textarea



                    id="note"



                    rows={2}



                    value={note}



                    onChange={(event) => setNote(event.target.value)}



                  />



                </div>



              </div>







              {selectedItem && (



                <div className="rounded-lg bg-slate-50 p-4">



                  <div className="flex items-center justify-between">



                    <span className="text-slate-600">Depo StoÃ„Å¸u</span>



                    <Badge variant={selectedItem.stok <= 25 ? 'destructive' : 'secondary'}>



                      {selectedItem.stok} adet



                    </Badge>



                  </div>



                  <div className="mt-2 flex items-center justify-between">



                    <span className="text-slate-600">Aktif Zimmet</span>



                    <Badge variant="default">



                      {selectedItem.assignedQuantity ?? 0} adet



                    </Badge>



                  </div>



                </div>



              )}







              <Button type="submit" className="w-full">



                {actionLabels[action]}



              </Button>



            </form>



          </CardContent>



        </Card>







        
        <Card className="bg-slate-50">
          <CardHeader>
            <CardTitle>Takımhane Görselleri</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              Malzeme görsellerini ortak sunucudaki paylaşılan klasörden alıyoruz; SKU’ya karşılık
              gelen PNG/JPG dosyaları göstermeye çalışıyoruz. Tarayıcınızın sunucuya erişimi yoksa
              görseller yüklenmeyebilir.
            </p>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {featuredItems.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Stokta malzeme bulunamadı veya SKU tanımlı değil.
                </p>
              ) : (
                featuredItems.map((item) => {
                  const sku = item.kalemNo?.trim() ?? '';
                  return (
                    <div
                      key={item.equipmentItemID}
                      className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
                    >
                      <div className="h-32 w-full bg-slate-100">
                        {sku ? (
                          <SharedNetworkImage
                            sku={sku}
                            alt={item.kalemTanim ? `${item.kalemTanim} görseli` : `${sku} görseli`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                            SKU tanımlı değil
                          </div>
                        )}
                      </div>
                      <div className="space-y-1 px-3 py-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          {sku || 'SKU yok'}
                        </p>
                        <p className="text-sm font-medium text-slate-900">
                          {item.kalemTanim}
                        </p>
                        <p className="text-xs text-slate-500">
                          Stok: {(item.stok ?? 0).toLocaleString('tr-TR')} adet
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>



    </div>



  );



}



