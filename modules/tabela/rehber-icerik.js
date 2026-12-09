// Tabela Yönetimi — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca sekme değiştirir, boş "Mevcut Tabela",
// "İhtiyaç" ve "Katalog Tabelası" pencerelerini açıp kapatır. Asıldı,
// İhtiyaca Ekle, Sil, içe aktarma ve eski yedek aktarma düğmelerine dokunmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => { if (typeof tbGorunumDegistir === 'function' && _tbGorunum !== ad) tbGorunumDegistir(ad); };
  const mevcuda = sekme('mevcut');
  const tablo = id => { const g = el(id); return g ? g.closest('table') : null; };
  const mevcutAc = () => { mevcuda(); if (typeof mevcutModalAc === 'function') mevcutModalAc(); };
  const mevcutKapat = () => { if (typeof mevcutModalKapat === 'function') mevcutModalKapat(); };
  const ihtiyacAc = () => { sekme('ihtiyac')(); if (typeof ihtiyacModalAc === 'function') ihtiyacModalAc(); };
  const ihtiyacKapat = () => { if (typeof ihtiyacModalKapat === 'function') ihtiyacModalKapat(); mevcuda(); };
  const katalogAc = () => { sekme('katalog')(); if (typeof katalogModalAc === 'function') katalogModalAc(); };
  const katalogKapat = () => { if (typeof katalogModalKapat === 'function') katalogModalKapat(); mevcuda(); };

  rehberKaydet({
    modul: 'tabela',
    baslik: 'Tabela Yönetimi',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Mevcut, ihtiyaç, katalog akışı',
        adimlar: [
          {
            baslik: 'Tabela Yönetimi',
            metin: `<p>İşyerindeki güvenlik işaretlerinin (uyarı, yasak, zorunluluk, acil durum levhaları) envanteri ve eksiklerinin satın alma takibi.</p>
              <p>Akış: <b>1)</b> Asılı tabelaları <b>Mevcut</b>'a girin → <b>2)</b> eksikleri <b>İhtiyaç</b> olarak yazın → <b>3)</b> satın alma listesini yazdırıp iletin → <b>4)</b> tabela asılınca <b>✓ Asıldı</b> ile Mevcut'a taşıyın.</p>
              <p><b>Katalog</b> levha görsellerinin kütüphanesidir; ihtiyaç girerken buradan seçilir.</p>`
          },
          {
            hedef: () => document.querySelector('.sekme-cubugu'),
            hazirla: mevcuda,
            baslik: 'Sekmeler',
            metin: `<p><b>Mevcut Tabelalar</b>, <b>İhtiyaç</b>, <b>Katalog</b> ve bölüm bazlı sayıları gösteren <b>Özet</b>.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'mevcut', ikon: '🪧',
        baslik: 'Mevcut tabelalar',
        ozet: 'Asılı tabelaların envanteri',
        adimlar: [
          {
            hedef: () => Y.alan('mvBolum', 'mvLokasyon', 'mvTabelaAdi', 'mvTabelaNo'),
            hazirla: mevcutAc,
            temizle: mevcutKapat,
            baslik: 'Nerede, hangi tabela',
            metin: `<p><b>+ Mevcut Tabela</b> bu pencereyi açar. Bölüm ve lokasyon önceki kayıtlardan önerilir; aynı adları kullanmak filtre ve özetin doğru çıkmasını sağlar.</p>
              <p><b>Tabela No</b> (TB-0001…) boş bırakılırsa sıradaki numara verilir; levhanın üzerine bu numarayı yazmanız sahada takibi kolaylaştırır.</p>`
          },
          {
            hedef: () => Y.alan('mvEbat', 'mvMalzeme', 'mvAdet', 'mvFotoDosya', 'mvNot'),
            hazirla: mevcutAc,
            temizle: mevcutKapat,
            baslik: 'Ölçü, malzeme, fotoğraf',
            metin: `<p>Ebat seçilince yönü (yatay/dikey) yanında görünür. Malzeme, adet, yerinde çekilmiş fotoğraf ve montaj notu ekleyin.</p>`
          },
          {
            hedef: () => [el('mevcutAramaKutusu'), el('mevcutBolumFiltre'), el('mevcutYazdirBtn'), el('mevcutDisaAktarBtn'), tablo('mevcutTabloGovde')].filter(Boolean),
            hazirla: mevcuda,
            baslik: 'Liste, yazdırma, Excel',
            metin: `<p>Ada, TB no'ya, bölüme ya da lokasyona göre arayın, bölüme göre süzün. <b>Yazdır</b> fotoğraflı envanter listesi, <b>Dışa Aktar</b> Excel verir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ihtiyac', ikon: '🛒',
        baslik: 'İhtiyaç ve satın alma',
        ozet: 'Eksik tabelalar, katalogdan seçim, asıldı',
        adimlar: [
          {
            hedef: () => Y.alan('ihBolum', 'ihLokasyon', 'ihTabelaAdi').concat([el('ihKatalogdanSecBtn')].filter(Boolean)),
            hazirla: ihtiyacAc,
            temizle: ihtiyacKapat,
            baslik: 'Eksik tabelayı yazmak',
            metin: `<p><b>+ İhtiyaç</b> ile nereye hangi tabelanın gerektiğini girin. <b>Katalogdan Seç</b> levha adını, kategorisini ve görselini katalogdan doldurur.</p>`
          },
          {
            hedef: () => Y.alan('ihAdet', 'ihOncelik', 'ihEbat', 'ihMalzeme', 'ihGerekce'),
            hazirla: ihtiyacAc,
            temizle: ihtiyacKapat,
            baslik: 'Adet, öncelik, gerekçe',
            metin: `<p>Adet, öncelik, ebat ve malzeme satın alma listesine yansır. <b>Gerekçe</b>'ye neden gerektiğini yazın (yangın riski, KKD zorunluluğu, risk değerlendirmesi önlemi…).</p>`
          },
          {
            hedef: () => [el('ihtiyacOncelikFiltre'), el('ihtiyacYazdirBtn'), el('ihtiyacDisaAktarBtn'), tablo('ihtiyacTabloGovde')].filter(Boolean),
            hazirla: sekme('ihtiyac'),
            temizle: mevcuda,
            baslik: 'Satın alma listesi ve "Asıldı"',
            metin: `<p><b>Satın Alma Listesi Yazdır</b> görselli, ölçülü listeyi satın almaya iletmeniz için hazırlar.</p>
              <p>Tabela temin edilip yerine asılınca satırdaki <b>✓ Asıldı</b>: kayıt sıradaki TB numarasıyla Mevcut listesine taşınır (onay sorulur).</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'katalog', ikon: '📚',
        baslik: 'Katalog ve özet',
        ozet: 'Levha kütüphanesi, saha formu, özet',
        adimlar: [
          {
            hedef: () => Y.alan('ktTabelaAdi', 'ktKategori', 'ktFotoDosya'),
            hazirla: katalogAc,
            temizle: katalogKapat,
            baslik: 'Katalog tabelası',
            metin: `<p>Levhanın adı, kategorisi (uyarı, yasak, zorunluluk, acil durum…) ve görseli. Bir kez eklenen levha tüm ihtiyaç kayıtlarında kullanılır.</p>`
          },
          {
            hedef: () => [el('katalogIceAktarBtn'), el('katalogYazdirBtn'), tablo('katalogTabloGovde')].filter(Boolean),
            hazirla: sekme('katalog'),
            temizle: mevcuda,
            baslik: 'Toplu içe aktarma ve saha formu',
            metin: `<p><b>Katalog İçe Aktar</b>: JPEG/PNG görseller, levha kataloğu PDF'i ya da katalog paketiyle (.json) çok sayıda levhayı bir seferde ekler; önce önizleme gösterir, seçtikleriniz kaydedilir.</p>
              <p><b>Saha Formu Yazdır</b>: her levhanın görseli yanında boş lokasyon kutusu olan form — sahada elle işaretleyip sonra ihtiyaç olarak girersiniz. Satırdaki <b>+ İhtiyaca Ekle</b> levhayı doğrudan ihtiyaç formuna taşır.</p>`
          },
          {
            hedef: () => el('tabelaOzetKutusu'),
            hazirla: sekme('ozet'),
            temizle: mevcuda,
            baslik: 'Özet',
            metin: `<p>Bölüm bazında mevcut ve ihtiyaç sayıları; bir bölüme tıklayınca o bölümün listesine gidilir.</p>
              <div class="rhb-ipucu">Eski Tabela uygulamasını kullandıysanız aşağıdaki <b>Yedek Dosyası Seç</b> ile JSON yedeğinizi buraya aktarabilirsiniz.</div>`
          }
        ]
      }
    ]
  });
})();
