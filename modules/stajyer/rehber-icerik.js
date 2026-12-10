// Staj — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni Stajyer" formunu açıp kapatır
// ve sekme değiştirir. Kaydet, Sil, Sertifika, içe aktarma ve belge yükleme
// düğmelerine dokunmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => { if (typeof gorunumDegistir === 'function' && _sjGorunum !== ad) gorunumDegistir(ad); };
  const kayitlara = sekme('kayitlar');
  const formAc = () => { kayitlara(); if (typeof kayitModalAc === 'function') kayitModalAc(null); };
  const formKapat = () => { if (typeof kayitModalKapat === 'function') kayitModalKapat(); };

  rehberKaydet({
    modul: 'stajyer',
    baslik: 'Staj',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Stajyer takibi, İSG eğitimi kontrolü',
        adimlar: [
          {
            baslik: 'Staj',
            metin: `<p>İşyerindeki stajyerlerin (zorunlu, gönüllü, yaz stajı, meslek lisesi) okul, bölüm, staj tarihleri ve sorumlu personeliyle kaydı.</p>
              <p>Asıl amaç: stajyerin <b>staja başlamadan önce Temel İSG eğitimi</b> alıp almadığını izlemek ve eğitim sertifikasını üretmek. Stajyerler de çalışan sayılır, eğitim zorunluluğu onlar için de geçerlidir.</p>`
          },
          {
            hedef: () => { const g = el('tabloGovde'); return [el('aramaKutusu'), el('durumFiltre'), g && g.closest('table')].filter(Boolean); },
            hazirla: kayitlara,
            baslik: 'Stajyer listesi',
            metin: `<p>Staj no, ad, bölüm ya da okula göre arayın, duruma göre süzün. <b>İSG Eğitimi</b> sütunu eğitimin staj başlangıcından önce verilip verilmediğini renkli gösterir.</p>
              <p>Satırdaki <b>Sertifika</b> (eğitim tarihi girilmişse) Temel İSG Eğitimi sertifikasını Word olarak üretir; <b>Düzenle</b> ve <b>Sil</b>.</p>`
          },
          {
            hedef: () => [el('sablonIndirBtn'), el('iceAktarBtn'), el('disaAktarBtn'), el('listeYazdirBtn')].filter(Boolean),
            hazirla: kayitlara,
            baslik: 'Excel ve yazdırma',
            metin: `<p>Okuldan gelen stajyer listesini <b>Şablon İndir</b> ile alınan Excel'e doldurup <b>İçe Aktar</b> ile toplu yükleyin. <b>Dışa Aktar</b> Excel, <b>Listeyi Yazdır</b> yazdırılabilir liste verir.</p>`
          },
          {
            hedef: () => el('ozetKutusu'),
            hazirla: sekme('ozet'),
            temizle: kayitlara,
            baslik: 'Özet',
            metin: `<p>Toplam, aktif, planlanan ve tamamlanan stajyer sayıları; <b>sorumlu atanmamış</b> ve <b>İSG eğitimi eksik/geç</b> olanlar. Altında bölüme, okula ve staj türüne göre dağılım ile önümüzdeki 7 gün içinde bitecek stajlar.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kayit', ikon: '➕',
        baslik: 'Yeni stajyer',
        ozet: 'Kimlik, okul, tarihler, İSG eğitimi, sertifika',
        adimlar: [
          {
            hedef: () => Y.alan('adSoyad', 'bolum', 'stajTuru', 'okul', 'okulBolumu', 'sinif', 'telefon'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Stajyer ve okul bilgileri',
            metin: `<p><b>+ Yeni Stajyer</b> bu formu açar. Ad soyad, işyerinde çalışacağı bölüm, okul ve okuldaki bölümü zorunludur; staj no otomatik verilir.</p>`
          },
          {
            hedef: () => Y.alan('sorumluPersonelId', 'baslangicTarihi', 'bitisTarihi', 'durum'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Sorumlu ve tarihler',
            metin: `<p><b>Sorumlu personel</b> Personel modülünden seçilir (stajyerin yanında çalışacağı usta/mühendis). Başlangıç ve bitiş tarihleri zorunludur.</p>
              <p>Durum: Planlandı, Aktif, Tamamlandı, İptal Edildi. Listede tarihlere göre güncel durum gösterilir.</p>`
          },
          {
            hedef: () => Y.alan('isgEgitimTarihi', 'isgEgitimTarihi2').concat([el('isgEgitimUyarisi')].filter(Boolean)),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Temel İSG eğitimi',
            metin: `<p>Eğitimin verildiği gün(ler)i girin; iki güne yayıldıysa 2. günü de yazın. Altındaki kutu anında kontrol eder:</p>
              <ul><li>⚠️ tarih girilmemiş,</li><li>ℹ️ eğitim staj başlangıcından sonra verilmiş,</li><li>✅ staj başlamadan önce tamamlanmış.</li></ul>`
          },
          {
            hedef: () => [el('sjBelgeAlani')].filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Sertifika ve imzalı belge',
            metin: `<p>Kayıt kaydedildikten sonra listedeki <b>Sertifika</b> düğmesi, firmanın tehlike sınıfına göre eğitim süresini hesaplayıp sertifikayı Word olarak üretir.</p>
              <p>Sertifika imzalandıktan sonra taranmış PDF'ini kaydı düzenlerken buraya yükleyebilirsiniz (yeni kayıtta önce kaydetmeniz gerekir).</p>`
          }
        ]
      }
    ]
  });
})();
