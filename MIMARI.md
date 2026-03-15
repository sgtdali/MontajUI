# MontajUI — Mimari ve Modül Dokümantasyonu

## İçindekiler

1. [Genel Bakış](#genel-bakış)
2. [Teknoloji Yığını](#teknoloji-yığını)
3. [Proje Yapısı](#proje-yapısı)
4. [Uygulama Mimarisi](#uygulama-mimarisi)
5. [Frontend Modülleri](#frontend-modülleri)
6. [Backend Servisleri](#backend-servisleri)
7. [Veritabanı Şeması](#veritabanı-şeması)
8. [IPC Köprü Katmanı](#ipc-köprü-katmanı)
9. [Başlatma Akışı](#başlatma-akışı)
10. [Mimari Kararlar](#mimari-kararlar)

---

## Genel Bakış

MontajUI, üretim operasyonlarını yönetmek için geliştirilmiş kurumsal düzeyde bir masaüstü uygulamasıdır. Windows ortamında çalışmak üzere tasarlanmış olan uygulama, modern bir React arayüzünü .NET altyapısıyla birleştirir. WebView2 teknolojisi sayesinde web tabanlı UI ile yerel Windows entegrasyonu bir arada sunulur.

**Temel Yetenekler:**

- Proje planlama ve Gantt tabanlı görev yönetimi
- Görsel iş akışı tasarımı (Node tabanlı akış editörü)
- Ekipman envanteri ve stok takibi
- Personel yönetimi ve devam takibi
- Lojistik ve sevkiyat koordinasyonu
- Saha operasyonları izleme

---

## Teknoloji Yığını

### Frontend

| Kategori | Teknoloji | Versiyon |
|---|---|---|
| Framework | React + TypeScript | 18.3.1 |
| Build Aracı | Create React App | 5.0.1 |
| Routing | React Router DOM | 7.9.4 |
| UI Bileşenleri | Radix UI + shadcn/ui | — |
| Stil | Tailwind CSS | 3.4.18 |
| Akış/Graf | @xyflow/react (React Flow) | 12.9.0 |
| Veri Görselleştirme | D3, Chart.js, Recharts | — |
| Gantt | gantt-task-react | 0.3.9 |
| 3D Grafik | Three.js + @react-three/fiber | 0.180.0 |
| Form Yönetimi | react-hook-form | 7.66.0 |
| Sürükle-Bırak | @dnd-kit/core + sortable | — |
| HTTP İstemci | Axios | 1.8.4 |
| Bildirimler | Sonner (toast) | 2.0.7 |
| İkonlar | lucide-react | — |
| Tarih İşlemleri | date-fns + react-day-picker | — |
| Dışa Aktarma | xlsx, react-csv | — |

### Backend

| Kategori | Teknoloji | Versiyon |
|---|---|---|
| Framework | .NET 8.0 (Windows) | net8.0-windows |
| Masaüstü | WPF (Windows Presentation Foundation) | — |
| Web Konteyneri | WebView2 (Chromium tabanlı) | — |
| ORM | Entity Framework Core | 8.0.11 |
| Veritabanı | SQLite | — |
| Şifreleme | BCrypt.Net-Next | 4.0.3 |
| Serileştirme | System.Text.Json | — |

---

## Proje Yapısı

```
MontajUI/
├── MontajUI.sln                    # Visual Studio çözüm dosyası
├── app.db                          # SQLite veritabanı (üretim)
│
├── MontajUI.Launcher/              # Otomatik güncelleyici başlatıcı
│   └── (C# kaynak dosyaları)
│
├── MontajUI.Desktop/               # WPF + WebView2 masaüstü uygulaması
│   ├── App.xaml / App.xaml.cs      # Uygulama giriş noktası
│   ├── MainWindow.xaml / .cs       # Ana pencere + WebView2 başlatma
│   ├── Bridge/
│   │   └── BridgeService.cs        # JS ↔ C# IPC köprüsü (26KB)
│   ├── Data/
│   │   └── AppDbContext.cs         # EF Core veritabanı bağlamı
│   ├── Models/                     # 24 varlık sınıfı
│   ├── Services/                   # 20 servis dosyası
│   └── Migrations/                 # EF Core migration'ları
│
└── montajui-frontend/              # React TypeScript arayüzü
    ├── public/
    ├── src/
    │   ├── index.tsx               # React giriş noktası
    │   ├── App.tsx                 # Yönlendirme ve sayfa yapısı
    │   ├── api/                    # Backend iletişim katmanı
    │   │   ├── bridge.ts           # IPC köprü metodları (755 satır, 90+ metod)
    │   │   ├── media.ts            # Medya dosyası işlemleri
    │   │   ├── operations.ts       # Günlük operasyon API'leri
    │   │   ├── personnel.ts        # Personel API'leri
    │   │   └── suppliers.ts        # Tedarikçi API'leri
    │   ├── components/             # 165 TSX/TS dosyası
    │   │   ├── ui/                 # shadcn/ui temel bileşenler
    │   │   ├── planning/           # Planlama modülü
    │   │   ├── logistics/          # Lojistik modülü
    │   │   ├── equipment/          # Ekipman/envanter modülü
    │   │   ├── personnel/          # Personel modülü
    │   │   └── saha-operasyon/     # Saha operasyonları modülü
    │   ├── context/                # React Context (global state)
    │   ├── hooks/                  # Özel React hook'ları
    │   ├── types/                  # TypeScript tip tanımları
    │   └── constants/              # Sabit değerler
    ├── tailwind.config.js
    └── tsconfig.json
```

---

## Uygulama Mimarisi

```
┌─────────────────────────────────────────────────────────┐
│                MontajUI.Launcher.exe                    │
│         (Ağ konumundan güncelleme senkronizasyonu)      │
└──────────────────────────┬──────────────────────────────┘
                           │ Başlatır
                           ▼
┌─────────────────────────────────────────────────────────┐
│              MontajUI.Desktop (WPF)                     │
│  ┌─────────────────────────────────────────────────┐   │
│  │              MainWindow (WebView2)               │   │
│  │  ┌───────────────────────────────────────────┐  │   │
│  │  │         React Frontend (Chromium)         │  │   │
│  │  │                                           │  │   │
│  │  │  Login → MainNavigation → Modüller        │  │   │
│  │  │                                           │  │   │
│  │  │  api/bridge.ts ──── window.bridge ──────────────┐│
│  │  └───────────────────────────────────────────┘  │  ││
│  └─────────────────────────────────────────────────┘  ││
│                                                        ││
│  ┌─────────────────────────────────────────────────┐  ││
│  │  BridgeService (COM Visible, WebView2 inject)   │◄─┘│
│  └──────────────────────┬──────────────────────────┘   │
│                          │                              │
│  ┌───────────────────────┴──────────────────────────┐  │
│  │  Services (Auth, Inventory, Personnel, ...)      │  │
│  └──────────────────────┬──────────────────────────┘   │
│                          │                              │
│  ┌───────────────────────┴──────────────────────────┐  │
│  │  AppDbContext (Entity Framework Core + SQLite)   │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

**İletişim Akışı:**

1. React bileşeni `bridge.ts` içindeki bir fonksiyonu çağırır
2. `bridge.ts`, `window.chrome.webview.hostObjects.bridge` üzerinden C# metodunu çağırır
3. `BridgeService.cs` ilgili servise yönlendirir
4. Servis, EF Core aracılığıyla SQLite'a erişir
5. Sonuç JSON olarak serialize edilip React'e döner

---

## Frontend Modülleri

### 1. Kimlik Doğrulama

| Dosya | Açıklama |
|---|---|
| `Login.tsx` | Giriş formu ve oturum yönetimi |
| `context/AuthContext.tsx` | Global kullanıcı durumu (6KB) |
| `ProtectedRoute.tsx` | Rota seviyesinde yetkilendirme |
| `constants/auth.ts` | Auth sabitleri |

### 2. Ana Navigasyon

| Dosya | Açıklama |
|---|---|
| `MainNavigation.tsx` | Ana menü/gezinme merkezi |
| `Dashboard.tsx` | Proje genel bakış paneli |
| `OverviewDashboardPage.tsx` | Yönetim özet paneli |
| `ProjectList.tsx` | Proje listeleme ve yönetim |
| `ProjectDetail.tsx` | Proje detay görünümü |

### 3. Node Editörü (Akış Tasarımı)

Reaktif Flow tabanlı görsel iş akışı tasarım aracı. Üretim süreçlerini düğüm-bağlantı diyagramlarıyla modellemeye yarar.

| Dosya | Açıklama |
|---|---|
| `NodeEditor.tsx` | Ana görsel akış editörü |
| `CustomNode.tsx` | Özel düğüm bileşeni |
| `GrupNode.tsx` | Grup/konteyner düğümler |
| `InspectorPanel.tsx` | Özellikler paneli |
| `NodeEditorHeader.tsx` | Araç çubuğu ve kontroller |
| `hooks/useEditorActions.ts` | Editör eylemleri (30KB) |
| `hooks/useFlowState.ts` | Akış durumu yönetimi (23KB) |
| `hooks/useFlowInteractions.ts` | Etkileşim işleyiciler (18KB) |
| `types/flow.ts` | Akış tip tanımları, frontend ↔ backend dönüşümleri (347 satır) |

### 4. Planlama Modülü (`/components/planning/`)

Gantt tabanlı proje ve görev planlama sistemi.

| Dosya | Açıklama |
|---|---|
| `PlanningModule.tsx` | Ana planlama arayüzü |
| `Gantt/GanttChart.tsx` | Gantt şeması görselleştirme |
| `Table/TaskTable.tsx` | Görev tablosu |
| `Table/TableRow.tsx` | Tablo satırı |
| `Table/TableCell.tsx` | Tablo hücresi |
| `Table/TableHeader.tsx` | Tablo başlığı |
| `Toolbar/PlanningToolbar.tsx` | Eylem araç çubuğu |
| `Header/PlanningHeader.tsx` | Modül başlığı |
| `Modals/TimelineSettingsModal.tsx` | Zaman çizelgesi ayarları |
| `Modals/ManageColumnsModal.tsx` | Sütun görünürlük yönetimi |
| `Shared/CustomDatePicker.tsx` | Özel tarih seçici |
| `hooks/usePlanningTasks.ts` | Görev verisi yönetimi |
| `hooks/useColumnManagement.ts` | Sütun yönetimi |
| `utils/dateUtils.ts` | Tarih hesaplama yardımcıları |
| `types.ts` | Planlama tip tanımları |

### 5. Lojistik Modülü (`/components/logistics/`)

Sevkiyat, kargo ve konteyner yönetimi.

| Dosya | Boyut | Açıklama |
|---|---|---|
| `LogisticsModule.tsx` | — | Ana modül konteyneri |
| `LogisticsDashboard.tsx` | — | Lojistik genel bakış |
| `LogisticsShipments.tsx` | — | Sevkiyat takibi |
| `LogisticsShipmentsLoading.tsx` | 24KB | Yükleme/kargo yönetimi |
| `LogisticsProducts.tsx` | 18KB | Ürün kataloğu |
| `LogisticsPackaging.tsx` | 30KB | Ambalaj konfigürasyonu |
| `LogisticsContainers.tsx` | 10KB | Konteyner yönetimi |
| `LogisticsMasterList.tsx` | 18KB | Konsolide liste görünümü |
| `LayoutEditor.tsx` | — | Konteyner yerleşim tasarımcısı |
| `LogisticsReports.tsx` | — | Raporlama arayüzü |

Ayrıca sevkiyat, ürün ve kasa atama işlemleri için dialog bileşenleri mevcuttur.

### 6. Ekipman/Envanter Modülü (`/components/equipment/`)

Ekipman yaşam döngüsü takibi: atama, hareket, hurda, kalibrasyon.

| Dosya | Boyut | Açıklama |
|---|---|---|
| `EquipmentList.tsx` | 15KB | Ana ekipman arayüzü |
| `EquipmentListAllProduct.tsx` | 12KB | Tüm ürünler görünümü |
| `EquipmentListStockMovement.tsx` | 55KB | Stok hareketleri (en büyük bileşen) |
| `EquipmentListAssignments.tsx` | 15KB | Ekipman atamaları |
| `EquipmentListLocations.tsx` | 10KB | Konum yönetimi |
| `EquipmentMovementReport.tsx` | 15KB | Hareket raporlama |
| `EquipmentScrapLossReport.tsx` | 11KB | Hurda/kayıp takibi |
| `EquipmentSuppliersPage.tsx` | 11KB | Tedarikçi yönetimi |
| `EquipmentCalibrationPage.tsx` | 17KB | Ekipman kalibrasyon takibi |
| `EquipmentInventoryCounts.tsx` | 19KB | Fiziksel sayım oturumları |
| `EquipmentListDashboard.tsx` | 7KB | Envanter gösterge paneli |

### 7. Personel Modülü (`/components/personnel/`)

İK ve işgücü yönetimi: kadro, takvim, devam, raporlar.

| Dosya | Boyut | Açıklama |
|---|---|---|
| `PersonnelModule.tsx` | — | Modül konteyneri |
| `PersonnelListView.tsx` | 33KB | Personel listesi |
| `PersonnelCalendarView.tsx` | 31KB | Takvim tabanlı görünüm |
| `PersonnelProfileView.tsx` | 10KB | Bireysel profil |
| `PersonnelReportsView.tsx` | 7KB | Raporlar ve analitik |
| `PersonnelDialog.tsx` | 6KB | Personel oluşturma/düzenleme |
| `PersonnelFilterBar.tsx` | 8KB | Filtreleme arayüzü |
| `types/personnel.ts` | — | Personel durum tipleri, izin takibi (197 satır) |
| `context/PersonnelFiltersContext.tsx` | 5KB | Filtre global durumu |
| `hooks/usePersonnelData.ts` | 4KB | Personel veri çekme |

### 8. Saha Operasyon Modülü (`/components/saha-operasyon/`)

Proje bazlı saha yönetimi: makine takibi, görev kartları, ekip atamaları.

| Dosya | Boyut | Açıklama |
|---|---|---|
| `SahaOperasyonModule.tsx` | 8KB | Ana modül |
| `SahaOperasyonLayout.tsx` | 3KB | Düzen sarmalayıcı |
| `ProjectsList.tsx` | 6KB | Proje listesi |
| `ProjectDetail.tsx` | 8KB | Proje detay görünümü |
| `ProjectOverview.tsx` | 7KB | Proje özeti |
| `MachineView.tsx` | 7KB | Makine özellikleri |
| `TaskCardView.tsx` | 19KB | Görev görselleştirme |
| `TaskCardList.tsx` | 7KB | Görev listesi |
| `TaskCardsByProject.tsx` | 8KB | Projeye göre görev grupları |
| `TaskProjectsList.tsx` | 4KB | Proje görev organizasyonu |
| `MachineLibrary/` | — | Ekipman kütüphanesi alt modülü |

### 9. UI Bileşen Kütüphanesi (`/components/ui/`)

shadcn/ui ve Radix UI temel üzerine inşa edilmiş, tutarlı tasarım sistemi sağlayan yeniden kullanılabilir bileşenler:

- Düğmeler, Kartlar, Dialoglar, Açılır Menüler
- Formlar, Sekmeler, Tablolar, Araç İpuçları
- Tarih seçicileri, Seçim kutuları, Giriş alanları
- Carousel, Çekmece (Drawer), Komut Paleti (cmdk)

---

## Backend Servisleri

### BridgeService (`/Bridge/BridgeService.cs`)

**Boyut:** 26KB | **Kapsam:** 90+ async metod

COM-visible IPC katmanı. WebView2 aracılığıyla JavaScript'e maruz kalır. Tüm servis bağımlılıklarını toplar ve JSON serileştirmesini yönetir.

```
BridgeService
├── AuthService          → Kullanıcı yönetimi
├── EquipmentService     → Ekipman kataloğu
├── InventoryService     → Stok işlemleri
├── LocationService      → Depo konumları
├── LogisticsService     → Lojistik durumu
├── ShipmentService      → Sevkiyat yönetimi
├── PersonnelService     → Personel işlemleri
├── DailyStatusService   → Devam takibi
├── ProjectService       → Proje CRUD
├── FlowService          → Akış grafı işlemleri
├── CalibrationService   → Kalibrasyon takibi
├── SupplierService      → Tedarikçi yönetimi
├── MediaService         → Dosya/fotoğraf yükleme
├── ExportService        → Veri dışa aktarma
├── ImportService        → Veri içe aktarma
├── CapacityService      → Ekip kapasitesi
├── PersonnelReportsService → İK analitiği
└── ManagementOverviewService → Yönetici panelleri
```

### Servis Detayları

| Servis | Boyut | Sorumluluk |
|---|---|---|
| `InventoryService.cs` | 52KB | Stok atamaları, hareketler, sayımlar, raporlar |
| `PersonnelService.cs` | 16KB | Personel CRUD, toplu içe aktarma, durum takibi |
| `DailyStatusService.cs` | 15KB | Günlük devam kaydı ve sorguları |
| `LogisticsService.cs` | 19KB | Lojistik durumu, ürünler, kasalar, konteynerler |
| `PersonnelReportsService.cs` | 11KB | İzin ve analitik raporlar |
| `MediaService.cs` | 11KB | Medya yükleme ve yönetim |
| `EquipmentService.cs` | 13KB | Ekipman CRUD ve katalog |
| `AuthService.cs` | 7KB | Giriş, kullanıcı CRUD, şifre sıfırlama |
| `FlowService.cs` | 7KB | Akış grafı CRUD |
| `ShipmentService.cs` | 6KB | Sevkiyat oluşturma ve yönetim |
| `CapacityService.cs` | 5KB | Ekip kapasitesi hesaplamaları |
| `ExportService.cs` | 4KB | Veri dışa aktarma |
| `ImportService.cs` | 4KB | CSV/Excel içe aktarma |
| `ManagementOverviewService.cs` | 4KB | Yönetici gösterge paneli |
| `LocationService.cs` | 4KB | Konum yönetimi |
| `SupplierService.cs` | 4KB | Tedarikçi yönetimi |
| `ProjectService.cs` | 3KB | Proje CRUD |
| `CalibrationService.cs` | 1KB | Kalibrasyon durumu takibi |

---

## Veritabanı Şeması

SQLite tek dosya veritabanı, 24 tablo içerir.

```
┌──────────────────┐     ┌──────────────────┐
│     Users        │     │    Projects      │
│─────────────────│     │─────────────────│
│ Id               │     │ Id               │
│ Username         │     │ Name             │
│ PasswordHash     │     │ Description      │
│ Role             │     │ CreatedAt        │
└──────────────────┘     └────────┬─────────┘
                                  │
                    ┌─────────────┴──────────────┐
                    ▼                            ▼
          ┌──────────────────┐        ┌──────────────────┐
          │      Nodes       │        │      Edges       │
          │─────────────────│        │─────────────────│
          │ Id               │        │ Id               │
          │ ProjectId (FK)   │        │ ProjectId (FK)   │
          │ NodeType         │        │ SourceNodeId     │
          │ Position X/Y     │        │ TargetNodeId     │
          │ SpecJson         │        │ Label            │
          └──────────────────┘        └──────────────────┘

┌─────────────────────── ENVANTER ───────────────────────────┐
│                                                            │
│ EquipmentItems ←── InventoryMovements                      │
│       │         ←── InventoryAssignments                   │
│       │         ←── InventoryLocations ──→ Locations       │
│       │         ←── ItemLocationStocks                     │
│       │         ←── InventoryCountLines ──→ CountSessions  │
│       │         ←── InventorySnapshots                     │
│       └───────── Suppliers (FK)                            │
│       └───────── CalibrationStatuses                       │
└────────────────────────────────────────────────────────────┘

┌─────────────────────── PERSONEL ───────────────────────────┐
│                                                            │
│ Personnel ←── DailyStatuses (unique: PersonnelId + Date)  │
│           ←── PersonnelStatusTypes                         │
└────────────────────────────────────────────────────────────┘

┌─────────────────────── LOJİSTİK ───────────────────────────┐
│                                                            │
│ Shipments ←── LogisticsProducts                            │
│           ←── LogisticsCrates ──→ LogisticsCrateItems      │
│           ←── LogisticsContainers                          │
└────────────────────────────────────────────────────────────┘
```

### Tablo Listesi

| Kategori | Tablolar |
|---|---|
| Erişim | Users |
| Projeler | Projects, Nodes, Edges |
| Personel | Personnel, DailyStatuses, PersonnelStatusTypes |
| Envanter | EquipmentItems, InventoryMovements, InventoryAssignments, InventoryLocations, ItemLocationStocks, InventoryCountSessions, InventoryCountLines, InventorySnapshots |
| Konum/Tedarik | Locations, Suppliers, CalibrationStatuses |
| Lojistik | Shipments, LogisticsProducts, LogisticsCrates, LogisticsCrateItems, LogisticsContainers |

---

## IPC Köprü Katmanı

React frontend ile .NET backend arasındaki iletişim WebView2 IPC mekanizması üzerinden yürür.

### bridge.ts (Frontend Tarafı)

```typescript
// Geliştirme modu: HTTP fallback
// Üretim modu: WebView2 hostObjects
const bridge = window.chrome?.webview?.hostObjects?.bridge;

// Örnek kullanım:
export async function getEquipmentItems(): Promise<EquipmentItem[]> {
  const json = await bridge.GetEquipmentItems();
  return JSON.parse(json);
}
```

**Kapsanan Alanlar (90+ metod):**
- Kimlik doğrulama ve kullanıcı yönetimi
- Ekipman ve envanter işlemleri
- Stok hareketleri ve sayımlar
- Personel CRUD ve devam takibi
- Proje ve akış grafı yönetimi
- Lojistik ürün, kasa ve konteyner işlemleri
- Sevkiyat oluşturma ve güncelleme
- Medya/fotoğraf yükleme
- Raporlar ve dışa aktarma

### BridgeService.cs (Backend Tarafı)

```csharp
[ClassInterface(ClassInterfaceType.AutoDual)]
[ComVisible(true)]
public class BridgeService
{
    // WebView2 tarafından çağrılır
    public async Task<string> GetEquipmentItems()
    {
        var items = await _equipmentService.GetAllAsync();
        return JsonSerializer.Serialize(items);
    }
}
```

---

## Başlatma Akışı

```
1. MontajUI.Launcher.exe
   ├── Ağ konumundan (Z: sürücüsü) güncel binary'leri çeker
   ├── Yerel dosyalarla senkronize eder
   └── MontajUI.Desktop.exe'yi başlatır

2. MontajUI.Desktop.exe (App.xaml.cs)
   ├── Veritabanı yolu çözümlenir (ağ → yerel fallback)
   ├── SQLite WAL modu etkinleştirilir
   ├── Günlük yedek oluşturulur
   └── Varsayılan admin kullanıcısı oluşturulur (ilk çalıştırma)

3. MainWindow.xaml.cs
   ├── WebView2 başlatılır
   ├── BridgeService, JS'e inject edilir
   │   └── window.chrome.webview.hostObjects.bridge
   ├── Sanal host eşlemeleri yapılandırılır (medya/assets)
   └── React uygulaması yüklenir
       ├── Geliştirme: http://localhost:3000
       └── Üretim: Gömülü statik dosyalar

4. React Uygulaması (index.tsx)
   ├── AuthProvider global context sağlar
   ├── Router sayfalar arası gezinmeyi yönetir
   └── App.tsx tüm rotaları ve sayfaları tanımlar

5. Kullanıcı İş Akışı
   └── Login → MainNavigation → İlgili Modül
```

---

## Mimari Kararlar

### Neden WPF + React?

- **WPF:** Yerel Windows entegrasyonu, sistem tepsisi, dosya sistemi erişimi
- **React:** Modern web UI ekosistemi, zengin bileşen kütüphaneleri, geliştirici deneyimi
- **WebView2:** Chromium tabanlı, güncel web standartları, tek dağıtım modeli

### Neden SQLite?

- Sunucu bağımlılığı yok
- Tek dosya veritabanı, kolay yedekleme
- WAL modu ile daha iyi eşzamanlılık
- Ağ sürücüsü desteği ile şube ofisler arası paylaşım

### Neden Bu Bileşenler?

| Karar | Gerekçe |
|---|---|
| React Flow | Karmaşık makine/süreç akış diyagramları |
| Three.js | 3D makine görselleştirme ihtiyacı |
| Gantt Task React | Hazır Gantt bileşeni, özelleştirilebilir |
| dnd-kit | Erişilebilir sürükle-bırak, performanslı |
| shadcn/ui | Kopyala-yapıştır bileşenler, tam kontrol |
| Tailwind CSS | Utility-first, tutarlı tema sistemi |

### Konfigürasyon

| Ortam Değişkeni | Açıklama |
|---|---|
| `MONTAJUI_DB_PATH` | Özel veritabanı yolu |
| `MONTAJUI_EQUIPMENT_IMAGE_ROOT` | Ekipman görsel kök dizini |

**Ağ Desteği:** Uygulama Z: sürücüsü gibi ağ konumlarından veritabanına erişebilir. Ağ yoksa yerel `AppData` klasörüne fallback yapar.

---

## İstatistikler

| Kategori | Sayı |
|---|---|
| Frontend TSX/TS dosyası | 165 |
| Backend C# dosyası | 66 |
| Veritabanı tablosu | 24 |
| IPC bridge metodu | 90+ |
| npm paketi | 60+ |
| EF Core migration | Çoklu |
