// Tespit ve Öneri Defteri — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni Tespit Kaydı" formunu açar
// (Kaydet'e basılmadan yazılmaz) ve adım değişince kapatır. Satırdaki
// Düzenle, PDF, Kaşe/İmza, Tebliğ Et, Kapat, Aktar ve Sil düğmeleri tıklanmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => { if (typeof _toGorunum !== 'undefined' && _toGorunum !== ad && typeof toGorunumDegistir === 'function') toGorunumDegistir(ad); };
  const formAc = () => { sekme('kayitlar')(); if (typeof toKayitModalAc === 'function') toKayitModalAc(); };
  const formKapat = () => { if (typeof toKayitModalKapat === 'function') toKayitModalKapat(); };
  const formBaslik = metin => Array.from(document.querySelectorAll('#modalKatman .form-bolum-baslik')).find(d => d.textContent.trim().startsWith(metin)) || null;
  const ilkSatirIslemleri = () => { const g = el('tabloGovde'); const s = g && g.querySelector('tr'); return s ? s.cells[1] : null; };

  rehberKaydet({
    modul: 'tespit-oneri',
    baslik: 'Tespit ve Öneri Defteri',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Defterin amacı, sicil dağılımı, sekmeler',
        adimlar: [
          {
            baslik: 'Tespit ve Öneri Defteri',
            metin: `<p>İş güvenliği uzmanı ve işyeri hekiminin sahada gördüğü tehlike ve uygunsuzlukları, önerdiği tedbirle birlikte kayda aldığı defterin dijital hâlidir.</p>
              <p>Akış: <b>1)</b> Tespiti ve öneriyi kaydedin → <b>2)</b> ilgili birime <b>tebliğ edin</b> → <b>3)</b> yapılan işlemi yazıp <b>kapatın</b>. Gerekirse kaydı Uygunsuzluk/DÖF'e ya da Risk Değerlendirmesi'ne aktarın.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => { const k = el('sicilIstatistikKutusu'); return k && k.style.display !== 'none' ? k : null; },
            hazirla: sekme('kayitlar'),
            baslik: 'İşyeri siciline göre sayılar',
            metin: `<p>Kayıtlarda İşyeri Sicili girilmişse, en üstte her sicile kaç tespit/öneri yapıldığı görünür. Birden çok sicili olan işyerlerinde (OSGB hizmeti gibi) defterleri ayırmanızı sağlar.</p>
              <div class="rhb-ipucu">Hiçbir kayıtta sicil yoksa bu kutu görünmez.</div>`
          },
          {
            hedef: () => document.querySelector('.sekme-cubugu'),
            hazirla: sekme('kayitlar'),
            baslik: 'Sekmeler',
            metin: `<p><b>Kayıtlar</b>: defterin kendisi. <b>Özet</b>: toplam, açık, acil, tebliğ bekleyen ve kapanan sayıları; bölüme, duruma ve sicile göre dağılım; önceliğe göre açık kayıtlar.</p>`
          },
          {
            hedef: () => el('ozetKutusu'),
            hazirla: sekme('ozet'),
            temizle: sekme('kayitlar'),
            baslik: 'Özet sekmesi',
            metin: `<p><b>Acil ve Açık</b> kartı öncelikle ilgilenmeniz gerekenleri, <b>Tebliğ Bekleyen</b> henüz birimine bildirilmemiş kayıtları gösterir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kayit', ikon: '➕',
        baslik: 'Yeni tespit kaydı',
        ozet: 'Tespit, öneri, öncelik, defter fotoğrafı',
        adimlar: [
          {
            hedef: () => Y.alan('tespitTarihi', 'oncelik', 'tespitEden', 'isyeriSicili', 'bolum'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Kim, ne zaman, nerede',
            metin: `<p><b>+ Yeni Kayıt</b> bu formu açar. Tespit tarihi, tespiti yapan ve bölüm/yer zorunludur; kayıt numarası (TÖ0001…) otomatik verilir.</p>
              <p><b>Öncelik</b>: Düşük, Orta, Yüksek, Acil. <b>İşyeri Sicili</b> isteğe bağlıdır; sicile göre filtre ve sayımda kullanılır.</p>`
          },
          {
            hedef: () => Y.alan('tespit', 'oneri'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Tespit ve öneri',
            metin: `<p><b>Tespit</b>: gördüğünüz tehlike ya da uygunsuzluk. <b>Öneri</b>: alınması gereken düzeltici / önleyici tedbir. İkisi de zorunludur.</p>
              <div class="rhb-ipucu">Kısa ve somut yazın: "Merdiven korkuluğu yok" → "Merdivene iki taraflı korkuluk takılması".</div>`
          },
          {
            hedef: () => [el('defterFotografiDosya') && el('defterFotografiDosya').previousElementSibling, el('defterFotografiDosya'), el('defterFotografiOnizleme')].filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Defter sayfası fotoğrafı',
            metin: `<p>Islak imzalı defter sayfasının fotoğrafını ekleyebilirsiniz; telefonda doğrudan kamera açılır. Fotoğraf listede küçük resim olarak görünür.</p>`
          },
          {
            hedef: () => [formBaslik('Tebliğ ve Uygulama')].concat(Y.alan('tebligEdilen', 'tebligTarihi', 'yapilanIslem', 'kapanisTarihi', 'durum', 'notlar')).filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Tebliğ ve kapanış',
            metin: `<p>Durum kendiliğinden hesaplanır: tebliğ tarihi girilince <b>Tebliğ Edildi</b>, kapanış tarihi girilince <b>Kapandı</b> olur. "Uygulamada" ya da "Reddedildi" için durumu elle seçin.</p>
              <p>Bu alanları sonra satırdaki <b>Tebliğ Et</b> ve <b>Kapat</b> düğmeleriyle de doldurabilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'liste', ikon: '📋',
        baslik: 'Liste ve işlemler',
        ozet: 'Filtreler, tebliğ, kapatma, imza, aktarma',
        adimlar: [
          {
            hedef: () => [el('aramaKutusu'), el('durumFiltre'), el('oncelikFiltre'), el('sicilFiltre'), el('uzmanFiltre')].filter(Boolean),
            hazirla: sekme('kayitlar'),
            baslik: 'Arama ve filtreler',
            metin: `<p>No, bölüm, tespit, öneri ya da tespit edene göre arayın; durum, öncelik, işyeri sicili ve iş güvenliği uzmanına göre süzün.</p>`
          },
          {
            hedef: () => ilkSatirIslemleri() || (el('tabloGovde') && el('tabloGovde').closest('table')),
            hazirla: sekme('kayitlar'),
            baslik: 'Satır düğmeleri',
            metin: `<ul>
                <li><b>Düzenle</b>, <b>PDF</b> (Tespit ve Öneri Formu).</li>
                <li><b>✍️ Kaşe/İmza</b>: tespit eden ve tebliğ edilen için dijital imza; imzalandıysa yeşil olur ve PDF'te görünür.</li>
                <li><b>Tebliğ Et</b> (yalnız açık kayıtlarda): tebliğ edilen birimi sorar, tarihi bugün yazar.</li>
                <li><b>Kapat</b>: yapılan işlemi sorar, kaydı kapatır.</li>
                <li><b>→ Uygunsuzluğa Aktar</b>: kayıttan Uygunsuzluk/DÖF kaydı açar (bir kez). <b>Riske Aktar</b>: tespiti tehlike, öneriyi planlanan önlem olarak Risk Değerlendirmesi'ne taşır.</li>
              </ul>`
          },
          {
            hedef: () => [el('sablonIndirBtn'), el('iceAktarBtn'), el('disaAktarBtn'), el('listeYazdirBtn'), el('formAyarlariBtn')].filter(Boolean),
            hazirla: sekme('kayitlar'),
            baslik: 'Excel, yazdırma, form ayarları',
            metin: `<p><b>Şablon İndir</b> ile boş Excel'i alın, eski defter kayıtlarını doldurup <b>İçe Aktar</b> ile toplu yükleyin. <b>Dışa Aktar</b> tüm defteri Excel verir, <b>Listeyi Yazdır</b> filtrelenmiş listeyi yazdırır.</p>
              <p><b>Form Ayarları</b>: PDF formunun başlığındaki doküman no ve sürüm bilgileri.</p>`
          },
          {
            hedef: () => [el('tumunuSecCheckbox'), el('topluSilBtn')].filter(Boolean),
            hazirla: sekme('kayitlar'),
            baslik: 'Toplu silme',
            metin: `<p>Satır başındaki kutularla kayıt seçip <b>Seçilenleri Sil</b> ile topluca silebilirsiniz (onay sorulur, silme yetkisi gerekir). Silinenler Çöp Kutusu'ndan geri alınabilir.</p>`
          }
        ]
      }
    ]
  });
})();
