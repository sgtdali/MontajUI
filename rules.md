# Antigravity UI & UX Rules (Envanter Modülü Temelli)

Bu belge, Antigravity projesi kapsamındaki tüm modüllerin arayüz tutarlılığını sağlamak amacıyla hazırlanmıştır. Mevcut **Envanter (Inventory)** modülü "Source of Truth" olarak kabul edilir. Geliştirilecek tüm yeni ekranlar ve bileşenler aşağıdaki kurallara birebir uymalıdır.

## 1. Genel Prensipler

*   **Framework:** React + Tailwind CSS + Shadcn/UI (Radix Primitives).
*   **Tasarım Dili:** Temiz, minimalist, veri odaklı ve "Slate" (Gri/Mavi tonları) ağırlıklı kurumsal bir görünüm.
*   **Responsive:** Masaüstü öncelikli tasarım (Desktop-first), ancak `md:` breakpoint'leri ile mobil uyumluluk gözetilir.
*   **Consistency:** Standart dışı margin/padding kullanımından kaçınılmalı, tanımlı `space-y`, `gap`, `p` değerleri kullanılmalıdır.

## 2. Renk Paleti (Color Palette)

Arayüzde kullanılan renkler `tailwind.config.js` içerisindeki `inventory` namespace'i ve standart Tailwind renklerinden türetilmiştir.

### Temel Renkler
*   **Arka Plan (Page Background):** `bg-inventory-bg` veya `#f4f4f6`. (Hafif gri, beyaz değil).
*   **Panel/Kart Arka Planı:** `bg-white` veya `bg-inventory-panel`.
*   **Birincil Metin:** `text-slate-900` veya `text-inventory-text-main` (`#13141a`).
*   **İkincil Metin:** `text-slate-600` veya `text-inventory-text-muted` (`#70737f`).
*   **Border (Çerçeve):** `border-slate-200` veya `border-inventory-border-subtle`.

### Durum Renkleri (Semantic Colors)
Durum bildirimlerinde (Badge, Alert, Row Highlight) aşağıdaki renkler kullanılır:

*   **Başarılı / Stokta Var (Success):** `emerald-50` (bg) -> `emerald-700` (text).
    *   *Örnek Badge:* `bg-green-600` (text-white).
*   **Hata / Kritik / Stok Yok (Destructive):** `rose-50` (bg) -> `rose-700` (text) veya `red-600`.
    *   *Tablo Satırı:* `bg-rose-50/70` (Hata durumunda satır arka planı).
*   **Uyarı / Az Stok (Warning):** `amber-50` (bg) -> `amber-900` (text).
    *   *Border:* `border-amber-200`.
    *   *Badge:* `bg-amber-100 text-amber-900`.
*   **Bilgi / Nötr (Info/Neutral):** `slate-100` -> `slate-700`.

## 3. Tipografi (Typography)

Font ailesi: `ui-sans-serif, system-ui, sans-serif` (Inter varyasyonları).

*   **Sayfa Başlığı (H2):** `text-slate-900 text-2xl font-bold`.
*   **Kart/Bölüm Başlığı:** `text-lg font-semibold text-slate-900`.
*   **Tablo Başlığı:** `text-sm font-medium text-muted-foreground` (Genellikle `text-slate-500`).
*   **Gövde Metni (Body):** `text-sm text-slate-700`.
*   **Label (Etiket):** `text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70`.

## 4. Layout ve Sayfa Yapısı

Tüm liste/tablo sayfaları standart bir "Grid Layout" kullanır. Bu yapı, başlığın sabit kalmasını ve tablonun kendi içinde scroll edilmesini sağlar.

### Standart Sayfa Kapsayıcısı
```tsx
<div className="p-8 grid h-full min-h-0 grid-rows-[auto_1fr] font-sans">
  {/* 1. Satır: Header ve Filtreler */}
  <div className="mb-8 row-start-1 row-end-2">
     {/* İçerik */}
  </div>

  {/* 2. Satır: Tablo Alanı (Scrollable) */}
  <div className="row-start-2 row-end-3 min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white inventory-scroll">
     {/* Tablo */}
  </div>
</div>
```

*   **Padding:** Sayfa genelinde `p-8`.
*   **Scroll:** Sayfa scrollu yerine, tablo container'ı (`inventory-scroll`) scroll olur.

## 5. Bileşen Kütüphanesi

### 5.1. Butonlar (`Button`)
*   **Primary (Ekle/Kaydet):** `variant="default"` (Koyu arka plan, beyaz yazı).
    *   *Kullanım:* Yeni kayıt ekleme, formu kaydetme.
    *   *İkon:* Genellikle `lucide-react` ikonları (örn. `Plus`) ile birlikte kullanılır (`mr-2 size-4`).
*   **Secondary (Filtre/Dışa Aktar):** `variant="outline"` (Beyaz arka plan, gri border).
*   **Ghost (Tablo İçi Aksiyon):** `variant="ghost" size="sm"`.
    *   *Kullanım:* Düzenle (`Pencil`), Sil (`Trash2`).
    *   *Silme Butonu:* İkon rengi `text-red-600`.

### 5.2. Tablolar (`Table`)
*   **Container:** `rounded-lg border border-slate-200 bg-white`.
*   **Header (`TableHeader`):**
    *   `sticky top-0 z-10 bg-white`. (Scroll ederken başlık sabit kalmalı).
    *   Yazı rengi `text-muted-foreground`.
*   **Satırlar (`TableRow`):**
    *   Hover efekti: `hover:bg-slate-50`.
    *   Kritik durum satırları: `bg-rose-50/70` (hata), `ring-1 ring-amber-200` (uyarı).
*   **Hücreler (`TableCell`):**
    *   İlk kolon sol padding: `pl-6` (Header ile hizalı olması için).
    *   Son kolon sağ padding: `pr-6` (Aksiyon butonları için).
    *   Yazı boyutu: `text-sm`.
    *   İkincil bilgi: Hücre içinde `flex-col` ile alt alta, `text-sm text-slate-600` ile açıklama.

### 5.3. Filtreleme ve Arama Alanları
*   **Layout:** Genellikle `flex flex-wrap gap-4` içinde yer alırlar.
*   **Arama Input:**
    *   Sol tarafta ikon (`Search`, `text-slate-400`).
    *   Sağ tarafta temizleme butonu (`X`, `text-slate-400`).
    *   Input class: `pl-10 pr-10`.
*   **Toggle Switch:**
    *   Kapsayıcı: `flex items-center gap-3 rounded-full border border-slate-200 px-4 py-1`.
    *   Aktif border rengi değişebilir (örn. `border-amber-200`).

### 5.4. Formlar ve Modallar (Dialogs)
*   **Dialog Genişliği:** `sm:max-w-[720px]`.
*   **Input Stili:**
    *   Varsayılan Input: `bg-[#f3f3f5]` (Hafif gri arka plan, formlarda okunabilirliği artırır).
    *   Beyaz kart içi Input: `bg-white`.
*   **Grid:** Form elemanları `grid-cols-1 md:grid-cols-2` veya `md:grid-cols-3` yapısında `gap-4` ile dizilir.
*   **Label:** `mb-2` veya `grid gap-2` yapısı içinde inputun hemen üstünde.
*   **Gruplama:** İlişkili alanlar `rounded-2xl border border-slate-200 bg-slate-50/60 p-4` şeklinde kartlar içinde gruplanabilir.

### 5.5. Rozetler (Badges)
*   **Stil:** `Badge` bileşeni kullanılır.
*   **Varyasyonlar:**
    *   `variant="outline"`: Kategori, Marka gibi nötr bilgiler.
    *   `variant="destructive"`: Min stok altı, kritik durumlar.
    *   `variant="secondary"`: Kritik seviye, uyarılar.
    *   Özel Renk: `className="bg-green-600"` (Stokta var gibi net durumlar için).

## 6. Örnek Kod Parçacıkları

### Tablo Satırı Örneği (Koşullu Stil)
```tsx
<TableRow
  className={cn(
    isBelowMin ? 'bg-rose-50/70' : '',
    isCalibrationOverdue ? 'ring-1 ring-amber-200' : ''
  )}
>
  <TableCell className="pl-6 font-semibold">{item.name}</TableCell>
  {/* ... */}
</TableRow>
```

### Form Input Grubu Örneği
```tsx
<div className="grid gap-2">
  <Label htmlFor="kalemNo">Kalem No*</Label>
  <Input
    id="kalemNo"
    className="bg-[#f3f3f5]" // Gri arka plan
    placeholder="Örn. 10023"
  />
</div>
```

## 7. İkon Kullanımı
*   Kütüphane: `lucide-react`.
*   Boyut: Genellikle `size-4` (16px) butonlar ve input ikonları için.
*   Renk: `text-slate-400` (pasif), `text-slate-900` (aktif), `text-red-600` (silme).

---
**Özet:** Yeni bir modül geliştirirken öncelikle `EquipmentListAllProduct.tsx` dosyasına bakın ve oradaki `div` yapısını, `Table` konfigürasyonunu ve `Button` stillerini kopyalayıp uyarlayın.
