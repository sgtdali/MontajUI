# Takımhane Envanter Takip Sistemi - Kullanıcı Kılavuzu

## 1. Giriş
Bu doküman, Takımhane Envanter Takip Sistemi'nin kullanımı hakkında bilgi vermek amacıyla hazırlanmıştır. Sistem, malzeme takibini kolaylaştırmak, stok durumunu izlemek ve zimmet işlemlerini kayıt altına almak için tasarlanmıştır.

## 2. Sisteme Erişim ve Ana Ekran
Sistem web tabanlı bir uygulamadır. Tarayıcınız üzerinden sisteme giriş yaptığınızda karşınıza **Dashboard (Kontrol Paneli)** gelecektir.

Sol taraftaki menüden aşağıdaki bölümlere ulaşabilirsiniz:
*   **Dashboard**: Genel durum özeti.
*   **Tüm Ürünler**: Malzeme listesi ve yönetimi.
*   **Düşük Stok**: Kritik seviyedeki ürünler.
*   **Stok Hareketi**: Giriş ve çıkış işlemleri.
*   **İşlem Geçmişi**: Yapılan tüm işlemlerin kaydı.

## 3. Modüller ve Kullanımı

### 3.1. Dashboard (Kontrol Paneli)
Bu ekran size anlık bir özet sunar:
*   **Total Products**: Sistemdeki toplam farklı ürün sayısı.
*   **Total Items**: Depodaki toplam malzeme adedi.
*   **Low Stock Alert**: Stok seviyesi kritik olan ürün sayısı.
*   **Categories**: Ürünlerin kategorilere göre dağılımı.

### 3.2. Tüm Ürünler (Products)
Bu ekranda tüm malzemeleri listeleyebilir, arayabilir ve yönetebilirsiniz.
*   **Arama**: Üstteki arama çubuğunu kullanarak ürün adı veya SKU (Stok Kodu) ile arama yapabilirsiniz.
*   **Filtreleme**: Kategoriye göre listeyi filtreleyebilirsiniz.
*   **Yeni Ürün Ekleme**: Sağ üstteki "Add Product" butonuna tıklayarak yeni bir malzeme kartı oluşturabilirsiniz.
*   **Düzenleme ve Silme**: Listede her satırın sağındaki kalem ikonu ile ürünü düzenleyebilir, çöp kutusu ikonu ile silebilirsiniz.

### 3.3. Düşük Stok (Low Stock)
Stok miktarı, belirlenen yeniden sipariş seviyesinin (Reorder Level) altına düşen ürünleri burada görebilirsiniz. Bu liste, sipariş vermeniz gereken ürünleri hızlıca tespit etmenizi sağlar.

### 3.4. Stok Hareketi (Stock Movement)
Malzeme giriş ve çıkış işlemlerini buradan yaparsınız.
1.  **İşlem Tipi Seçin**: "Giriş" (Depoya gelen) veya "Çıkış" (Depodan giden/Zimmet).
2.  **Ürün Seçin**: Listeden ilgili ürünü seçin.
3.  **Miktar Girin**: İşlem yapılacak adedi girin.
4.  **Açıklama**: İşlemin sebebini yazın (Örn: Yeni satın alma, Üretim için çıkış).
5.  **İşlemi Yapan**: Adınızı veya işlemi yapan personeli girin.
6.  Butona tıklayarak işlemi tamamlayın.

### 3.5. İşlem Geçmişi (Transaction History)
Geçmişte yapılan tüm stok hareketlerini buradan inceleyebilirsiniz.
*   Tarih, işlem tipi, ürün, miktar ve kullanıcı bazında filtreleme yapabilirsiniz.
*   Toplam giriş ve çıkış adetlerini üstteki kartlarda görebilirsiniz.

## 4. Sıkça Sorulan Sorular (SSS)
*   **S:** Yanlış bir işlem yaptım, nasıl düzeltebilirim?
    *   **C:** Stok hareketi geri alınamaz ancak ters işlem yaparak düzeltebilirsiniz. Örneğin yanlışlıkla 5 adet giriş yaptıysanız, "Hatalı işlem düzeltme" açıklamasıyla 5 adet çıkış yapabilirsiniz.

---
Bu kılavuz, sistemin temel fonksiyonlarını kapsamaktadır. Sorularınız için sistem yöneticisine başvurabilirsiniz.
