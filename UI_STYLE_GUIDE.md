# MontajUI – UI Style Guide (Equipment Module Referansı)

Bu doküman, özellikle **Equipment** modülündeki:

- `EquipmentList.tsx`
- `EquipmentListDashboard.tsx`
- `EquipmentListAllProduct.tsx`

bölümlerini referans alarak MontajUI için **görsel tasarım kurallarını** tanımlar.  
Tüm yeni sayfalar bu kurallara **sıkı sıkıya uymalıdır.**

---

## 1. Global Layout

### 1.1. Ana Envanter Layout’u

Equipment ana sayfası (container):

```tsx
<div className="grid h-screen overflow-hidden grid-cols-[16rem_1fr] gap-6 bg-inventory-bg">
  {/* Sol navigation */}
  <EquipmentListInventoryNav ... />

  {/* Sağ çalışma alanı */}
  <div className="inventory-workspace">
    {/* Buraya dashboard / all products vs. geliyor */}
  </div>
</div>
Kurallar:

Ana envanter ekranı her zaman bu grid yapıyı kullanır:

Sol kolon sabit genişlik: 16rem

Sağ kolon: 1fr

Aradaki boşluk: gap-6

Yükseklik: h-screen, overflow: overflow-hidden

Arkaplan rengi: bg-inventory-bg

Sağ taraftaki içerik, inventory-workspace içinde yer alır.
Yeni Equipment alt sayfaları (Dashboard, All Products, vs.) bu workspace içinde tasarlanır.

1.2. Workspace İçindeki Sayfa Padding’i

Dashboard ve All Products için ana container:

<div className="p-8">
  ...
</div>


ve/veya (All Products’ta):

<div
  className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr]"
  style={{ fontFamily }}
>
  ...
</div>


Kurallar:

Equipment workspace içindeki her sayfa ana container’da p-8 kullanmalıdır.

İç layout:

Üstte başlık ve filtreler (row 1)

Altta içerik (tablo, kartlar vb.) (row 2)

Gerekirse grid-rows-[auto_1fr], min-h-0 gibi yapı korunur.

2. Sayfa Başlığı ve Üst Bölüm
2.1. Başlık Yapısı

Dashboard:

<div className="mb-8">
  <h2 className="text-slate-900 text-xl font-bold mb-1">
    Envanter Dashboard
  </h2>
  <p className="text-slate-600">
    Genel stok durumunun özeti
  </p>
</div>


All Products:

<div className="mb-8 row-start-1 row-end-2">
  <div className="mb-4 flex items-center justify-between">
    <div>
      <h2 className="mb-1 text-slate-900 text-xl font-bold">
        {lowStockOnly ? 'Low Stock Items' : 'All Products'}
      </h2>
      <p className="text-slate-600">
        {lowStockOnly ? 'Products that need reordering' : 'Manage your inventory items'}
      </p>
    </div>
    <div className="flex gap-2">
      {/* Actions */}
    </div>
  </div>
  {/* Filtreler vs. */}
</div>


Kurallar:

Sayfa başlığı her zaman h2 ile:

text-xl

font-bold

text-slate-900

mb-1

Başlık alt satır (description):

p etiketi

text-slate-600

Başlık bloğu altına her zaman mb-8 bırakılır.

Başlık + sağdaki butonlar için container:

flex items-center justify-between

Alt boşluk: mb-4

3. Renk Paleti ve Tipografi
3.1. Metin Renkleri

Başlıklar: text-slate-900

Normal açıklama: text-slate-600

Muted / yardımcı metin: text-slate-400

Küçük açıklamalar: text-sm text-slate-600

Numaralar / metrikler: text-2xl font-semibold text-slate-900

3.2. Arka Planlar ve Kenarlıklar

Ana envanter sayfası: bg-inventory-bg

Kart ve tablo container’ları: bg-white

Kart/tabloların kenarlıkları: border border-slate-200

Tablo header satırı: bg-white (sticky header)

3.3. Font Family

All Products içinde:

const fontFamily =
  'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", Segoe UI Symbol, "Noto Color Emoji"';


Kural:

Global font ui-sans-serif line’ı kullanılmalıdır.

Yeni sayfalarda inline style={{ fontFamily }} kullanmak yerine tercihen global CSS’de aynı font ailesi tanımlanır.

4. Spacing Kuralları

Bu kurallar tutarlılık için kritiktir. Rastgele padding/margin kullanılmamalıdır.

Sayfa içi dış boşluk: p-8

Sayfa başlığı bloğu: mb-8

Başlık + action bar (flex items-center justify-between): mb-4

Metrik kartları grid aralığı: gap-6

Filtre alanındaki elementler arası boşluk: gap-2 / gap-4

Tablo ile üst filtreler arası boşluk: mt-6 veya mt-4 (tek bir değer seçilmeli ve tüm sayfalarda aynı tutulmalı; şu an mt-6 kullanımı referans alınabilir.)

Yeni sayfa tasarlanırken:

p-7, mt-5, gap-3 gibi ara değerler kullanılmamalıdır, yalnızca bu rehberde geçen spacing değerleri tercih edilmelidir.

5. Kartlar (Dashboard Metrik Kartları)

Dashboard metrik kartları:

<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">Toplam Malzeme</CardTitle>
      <Package className="size-4 text-slate-600" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-semibold text-slate-900">
        {totalProducts.toLocaleString('tr-TR')}
      </div>
      <p className="text-sm text-slate-600 mt-1">
        Sistemde kayıtlı benzersiz kalem
      </p>
    </CardContent>
  </Card>
  {/* diğer kartlar */}
</div>


Kurallar:

Kart grid’i:
grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6

CardHeader:

flex flex-row items-center justify-between

space-y-0 pb-2

CardTitle: text-sm font-medium

Kart içindeki ana değer: text-2xl font-semibold text-slate-900

Alt açıklama: text-sm text-slate-600 mt-1

Iconlar: size-4 text-slate-600

6. Filtre Barı ve Arama Alanı

All Products üst filtre alanı:

<div className="flex gap-4">
  <div className="relative flex-1">
    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 transform text-slate-400" />
    <Input
      placeholder="Search products..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      className="pl-10 pr-10"
    />
    {searchTerm && (
      <button
        type="button"
        onClick={clearSearch}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
        aria-label="Clear search"
      >
        <X className="size-4" />
      </button>
    )}
  </div>
  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
    <SelectTrigger className="w-[200px]">
      <SelectValue placeholder="Filter by category" />
    </SelectTrigger>
    <SelectContent>
      {/* kategori item'ları */}
    </SelectContent>
  </Select>
</div>


Kurallar:

Filtre barı ana container: flex gap-4

Search input:

flex-1

Sol ikon: absolute, left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400

Input padding: pl-10 pr-10

Clear butonu: sağda, aynı hizada (right-3 top-1/2 -translate-y-1/2)

Select:

SelectTrigger genişliği: w-[200px]

Yeni filtre barları oluşturulurken bu pattern birebir korunmalıdır.

7. Tablo Stili

All Products tablosu:

<div className="row-start-2 row-end-3 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
  <Table className="w-full">
    <TableHeader className="sticky top-0 z-10 bg-white">
      <TableRow style={{ color: headerColor }}>
        <TableHead className="w-[25%] min-w-[300px] pl-6" style={{ color: headerColor }}>
          Product Name
        </TableHead>
        <TableHead style={{ color: headerColor }}>SKU</TableHead>
        <TableHead style={{ color: headerColor }}>Category</TableHead>
        <TableHead style={{ color: headerColor }}>Quantity</TableHead>
        <TableHead className="text-right pr-6" style={{ color: headerColor }}>
          Actions
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {/* satırlar */}
    </TableBody>
  </Table>
</div>


Kurallar:

Tablo container:

rounded-lg

border border-slate-200

bg-white

Scroll alanı için ortak sınıf: inventory-scroll

min-h-0 overflow-hidden (layout için)

Header:

TableHeader sticky: sticky top-0 z-10 bg-white

İlk sütun:

w-[25%]

min-w-[300px]

pl-6

Actions kolonu:

text-right

pr-6

Satırlar:

Ürün adı hücresi:

font-semibold text-slate-900

Alt satır: text-sm text-slate-600

Kategori: Badge variant="outline"

Miktar ve durum badge’leri: Badge komponenti, stok durumuna göre variant (destructive, secondary vs.)

“Boş veri” durumu:

{filtered.length === 0 ? (
  <TableRow>
    <TableCell colSpan={6} className="text-center text-slate-600">
      No products found
    </TableCell>
  </TableRow>
) : (
  ...
)}


Yeni tablolarda da aynı pattern kullanılmalıdır.

8. Butonlar

All Products başlık alanındaki butonlar:

<div className="flex gap-2">
  <Button variant="outline" onClick={onImportCsv} disabled={isImporting}>
    {isImporting ? 'Importing...' : 'Import CSV'}
  </Button>
  <Button onClick={onAddNew}>
    <Plus className="mr-2 size-4" />
    Add Product
  </Button>
</div>


Kurallar:

Başlık alanındaki ana action buton grubu:

Container: flex gap-2

Birincil aksiyon (örneğin “Add Product”):

Düz Button (default variant)

Solunda ikon: className="mr-2 size-4"

İkincil aksiyon (örneğin “Import CSV”):

variant="outline"

Yeni sayfalardaki başlık action’ları da aynı buton hiyerarşisine uymalıdır.

9. Uygulama

Yeni bir sayfa geliştirirken:

Her zaman EquipmentList.tsx içindeki ana layout’u ve
inventory-workspace alanını kullan.

Sayfa içindeki ana container’da p-8 kullan.

Başlık bloğunu bu rehberdeki h2 + subtitle pattern’i ile oluştur.

Filtre barı, tablo, kart ve butonları buradaki örnekleri birebir referans alarak oluştur.

Rastgele Tailwind class eklemek yerine:

Önce bu dokümanda var mı diye bak,

Yoksa yeni bir pattern eklemen gerekiyorsa dokümana ekle.

Bu rehber, özellikle Equipment modülü için “tek görsel dil” sağlar.
Diğer modüller (Personnel, Projects vb.) de bu stilleri referans almalıdır.