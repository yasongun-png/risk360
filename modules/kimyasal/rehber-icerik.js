// Kimyasal — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni Kimyasal Kaydı" formunu ve
// "Proses Ara Ürünleri Ekle" penceresini açar (Kaydet / Seçilenleri Ekle'ye
// basılmadan yazılmaz); adım değişince kapanır. Formun katlanır bölümlerini
// gösterirken açar, sonra kapatır. Matris hücreleri (tıklayınca kaydeder),
// Varsayılana Dön, Öner/Tahmin düğmeleri, içe aktarma, Düzenle, Form, Riske
// Aktar ve Sil tıklanmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => { if (typeof _kimGorunum !== 'undefined' && _kimGorunum !== ad && typeof kimyasalGorunumDegistir === 'function') kimyasalGorunumDegistir(ad); };
  const katBaslik = anahtar => document.querySelector(`.form-bolum-baslik[data-katlanir="${anahtar}"]`);
  const katIcerik = anahtar => { const b = katBaslik(anahtar); return b && b.nextElementSibling; };
  const formBaslik = metin => Array.from(document.querySelectorAll('#modalKatman .form-bolum-baslik')).find(d => d.textContent.trim().startsWith(metin)) || null;

  const formAc = () => { sekme('liste')(); if (typeof kimyasalModalAc === 'function') kimyasalModalAc(); };
  const formKapat = () => { if (typeof kimyasalModalKapat === 'function') kimyasalModalKapat(); };
  const bolumluFormAc = anahtar => () => { formAc(); if (typeof _kimBolumAc === 'function') _kimBolumAc(anahtar); };
  const prosesFormAc = () => { formAc(); const s = el('kaynakTuru'); if (s && typeof KIMYASAL_KAYNAK_TURLERI !== 'undefined') { s.value = KIMYASAL_KAYNAK_TURLERI[1]; _kimProsesAlanlariniGoster(); } };
  const prosesHazirAc = () => { sekme('liste')(); if (typeof _kimProsesHazirAc === 'function') _kimProsesHazirAc(); };
  const prosesHazirKapat = () => { const k = el('prosesHazirKatman'); if (k) k.classList.remove('acik'); };

  rehberKaydet({
    modul: 'kimyasal',
    baslik: 'Kimyasal',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Özet kartları, uyumsuzluk uyarıları, sekmeler',
        adimlar: [
          {
            baslik: 'Kimyasal modülüne hoş geldiniz',
            metin: `<p>İşyerindeki kimyasalların envanterini tutar; GHS / H / P kodları, NFPA 704 yangın elması, GBF/SDS takibi ve <b>depolama uyumluluk matrisi</b>ni yönetirsiniz.</p>
              <p>Önerilen sıra: <b>1)</b> Kimyasalları ekleyin (tek tek, SDS PDF'inden ya da Excel'den) → <b>2)</b> lokasyon ve özellikleri girin → <b>3)</b> matristen uyumsuz depolamaları kontrol edin → <b>4)</b> gerekirse riski Risk Değerlendirmesi'ne aktarın.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => { const k = el('kimyasalOzetKutusu'); return k && k.querySelector('.istatistik-grid'); },
            hazirla: sekme('liste'),
            baslik: 'Özet kartları',
            metin: `<ul>
                <li><b>Kritik</b>: risk seviyesi Kritik ya da GHS01 / GHS06 ya da H300, H310, H330, H350, H360, H370, H372 kodlu kimyasallar.</li>
                <li><b>GBF/SDS Eksik / Eski</b>: revizyon tarihi girilmemiş ya da 5 yıldan eski GBF'ler (proseste oluşanlar sayılmaz).</li>
                <li><b>Depolama Uyumsuzluğu</b>: aynı lokasyonda birlikte durmaması gereken kimyasal çiftleri.</li>
              </ul>
              <div class="rhb-ipucu">Uyumsuzluk varsa kartların altında kırmızı çerçeveli uyarı listesi çıkar: hangi lokasyonda hangi iki kimyasal.</div>`
          },
          {
            hedef: () => document.querySelector('.sekme-cubugu'),
            hazirla: sekme('liste'),
            baslik: 'Sekmeler',
            metin: `<p><b>Liste</b>: kimyasal envanteri. <b>Depolama Matrisi</b>: kimyasallar arası birlikte depolama tablosu ve özelliklere göre uyumluluk kuralları.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kayit', ikon: '➕',
        baslik: 'Yeni kimyasal kaydı',
        ozet: 'SDS PDF\'inden doldurma, depolama grubu, özellikler, GBF',
        adimlar: [
          {
            hedef: () => [formBaslik('SDS / GBF PDF'), el('sdsPdfDosya')].filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'SDS / GBF PDF\'inden otomatik doldur',
            metin: `<p><b>+ Yeni Kimyasal</b> bu formu açar. Tedarikçinin SDS PDF'ini seçerseniz ad, CAS/EC no, H/P kodları, GHS piktogramları, revizyon tarihi gibi alanlar otomatik dolar; hangi alanların dolduğu altında yazar.</p>
              <div class="rhb-ipucu">Taranmış (görsel) PDF'ten metin okunamaz. Kaydetmeden önce özellikle H/P kodlarını kontrol edin.</div>`
          },
          {
            hedef: () => Y.alan('ad', 'kaynakTuru', 'bolum', 'lokasyon'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Ad, kaynak, bölüm ve lokasyon',
            metin: `<p>Kimyasal adı ve bölüm zorunludur. <b>Lokasyon / Raf</b> önemlidir: depolama uyumsuzluğu <b>aynı lokasyondaki</b> kimyasallar arasında aranır.</p>
              <p><b>Kaynak</b>: depolanan / kullanılan ya da proseste oluşan (bkz. "Proseste oluşan ara ürünler" konusu).</p>`
          },
          {
            hedef: () => [el('depolamaGrubu') && el('depolamaGrubu').closest('div'), el('fizikselHali'), el('kimyasalOzellikleri') && el('kimyasalOzellikleri').parentElement].filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Depolama grubu ve özellikler',
            metin: `<p><b>Depolama grubu</b> (asit, baz, oksitleyici, yanıcı…) ve <b>kimyasal özellikleri</b> (birden fazla seçilebilir) depolama matrisini belirler.</p>
              <p>Yanlarındaki <b>Öner</b> düğmeleri adı ve H kodlarını okuyup öneri getirir; kontrol edip düzeltin.</p>`
          },
          {
            hedef: () => [formBaslik('GBF / SDS')].concat(Y.alan('miktar', 'birim', 'sdsRevizyonTarihi', 'sdsDosyaAdi', 'durum')).filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Miktar, GBF ve durum',
            metin: `<p><b>Revizyon tarihi</b> boşsa kimyasal "GBF/SDS Eksik", 5 yıldan eskiyse "Eski" olarak işaretlenir.</p>
              <p>Durum: Aktif, Pasif, Kullanım Dışı, İptal. İptal edilenler uyumsuzluk kontrolüne girmez.</p>`
          },
          {
            hedef: () => [katBaslik('tanimlayici'), katIcerik('tanimlayici')].filter(Boolean),
            hazirla: bolumluFormAc('tanimlayici'),
            temizle: formKapat,
            baslik: 'Tanımlayıcı bilgiler',
            metin: `<p>Ticari adı, tedarikçi, CAS ve EC numarası. Bu katlanır bölümler başlığa tıklanınca açılır; düzenlemede veri varsa kendiliğinden açık gelir.</p>`
          },
          {
            hedef: () => [katBaslik('tehlike'), katIcerik('tehlike')].filter(Boolean),
            hazirla: bolumluFormAc('tehlike'),
            temizle: formKapat,
            baslik: 'Tehlike sınıflandırması (GHS / H / P)',
            metin: `<p>GHS piktogramları, H ve P kodları <b>;</b> ile ayrılarak yazılır (ör. "H314; H290").</p>
              <p><b>Risk seviyesi</b> "Otomatik" bırakılırsa GHS ve H kodlarına göre hesaplanır.</p>`
          },
          {
            hedef: () => [katBaslik('nfpa'), katIcerik('nfpa')].filter(Boolean),
            hazirla: bolumluFormAc('nfpa'),
            temizle: formKapat,
            baslik: 'NFPA 704 (yangın elması)',
            metin: `<p>Sağlık, yanıcılık, kararsızlık (0–4) ve özel kodlar (OX, W…). <b>H Koduna Göre Tahmin Et</b> başlangıç önerisi verir; SDS Bölüm 2 / 16'ya göre teyit edin.</p>`
          },
          {
            hedef: () => [katBaslik('digerVeGorsel'), katIcerik('digerVeGorsel')].filter(Boolean),
            hazirla: bolumluFormAc('digerVeGorsel'),
            temizle: formKapat,
            baslik: 'Görsel, RD bağlantısı ve notlar',
            metin: `<p>GBF kapak taraması, ilgili risk değerlendirmesi numarası, depolama / acil durum notu ve diğer notlar. Depolama notu, riske aktarımda mevcut önlem olarak taşınır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'liste', ikon: '📋',
        baslik: 'Liste, Excel ve çıktılar',
        ozet: 'Filtreler, içe/dışa aktarma, form, riske aktarma',
        adimlar: [
          {
            hedef: () => [el('kimyasalAramaKutusu'), el('depolamaGrubuFiltre'), el('riskSeviyesiFiltre'), el('kritikFiltre'), el('kaynakFiltre')].filter(Boolean),
            hazirla: sekme('liste'),
            baslik: 'Arama ve filtreler',
            metin: `<p>Ad, CAS no ya da bölüme göre arayın; depolama grubu, risk seviyesi, kritik ve kaynağa (depolanan / proseste oluşan) göre süzün.</p>`
          },
          {
            hedef: () => [el('sablonIndirBtn'), el('iceAktarBtn'), el('disaAktarBtn'), el('listeYazdirBtn'), el('formAyarlariBtn')].filter(Boolean),
            hazirla: sekme('liste'),
            baslik: 'Excel ve yazdırma',
            metin: `<p><b>Şablon İndir</b> ile boş Excel'i alın, doldurup <b>İçe Aktar</b> ile toplu yükleyin. <b>Dışa Aktar</b> envanteri Excel verir, <b>Listeyi Yazdır</b> filtrelenmiş listeyi yazdırır.</p>
              <p><b>Form Ayarları</b>: kimyasal formunun başlığındaki doküman no ve sürüm bilgileri.</p>`
          },
          {
            hedef: () => el('kimyasalTabloGovde') && el('kimyasalTabloGovde').closest('table'),
            hazirla: sekme('liste'),
            baslik: 'Liste satırları',
            metin: `<p>Satırda GHS rozetleri ve H kodları, NFPA değerleri (sağlık-yanıcılık-kararsızlık), risk, GBF tarihi (Eksik / Eski uyarısıyla) ve durum görünür.</p>
              <p><b>Düzenle</b>, <b>Form</b> (kimyasal bilgi formu PDF), <b>Riske Aktar</b> (H kodları tehlike, P kodları ve depolama notu önlem olarak Risk Değerlendirmesi'ne aktarılır) ve <b>Sil</b>.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'matris', ikon: '🧪',
        baslik: 'Depolama matrisi',
        ozet: 'Kimyasallar arası matris ve uyumluluk kuralları',
        adimlar: [
          {
            hedef: () => [document.querySelector('#bolum-matris .arac-cubugu'), el('depolamaMatrisiIcerik'), el('depolamaMatrisiBosDurum')].filter(e => e && e.offsetParent !== null),
            hazirla: sekme('matris'),
            temizle: sekme('liste'),
            baslik: 'Kimyasallar arası matris',
            metin: `<p>Aktif ve depolanan kimyasallar satır ve sütunlarda; kesişimde <b>✓</b> birlikte depolanabilir, <b>✕</b> depolanamaz, <b>!</b> özel önlemle depolanabilir.</p>
              <p>Bir hücreye tıklayıp o çift için sonucu değiştirebilirsiniz (değişiklik kaydedilir). <b>Yazdır</b> ve <b>Word</b> ile çıktı alınır; en az 2 kimyasal gerekir.</p>`
          },
          {
            hedef: () => [el('matrisKurallariIcerik'), el('matrisKuralSifirlaBtn')].filter(Boolean),
            hazirla: sekme('matris'),
            temizle: sekme('liste'),
            baslik: 'Uyumluluk kuralları',
            metin: `<p>Özellik çiftlerine göre (yanıcı × oksitleyici gibi) genel kurallar. Varsayılanlar "Kimyasal Depolama Matrisi" levhasından alınır; değiştirdiğiniz hücreler mavi çerçeveli görünür ve firmanın tüm kimyasallarına uygulanır.</p>
              <p><b>Varsayılana Dön</b> tüm değişiklikleri siler (onay sorulur).</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'proses', ikon: '⚗️',
        baslik: 'Proseste oluşan ara ürünler',
        ozet: 'SO₂, SO₃, NO, NO₂ gibi depolanmayan proses gazları',
        adimlar: [
          {
            hedef: () => { const k = el('prosesHazirKatman'); return k && k.querySelector('.modal-kutu'); },
            hazirla: prosesHazirAc,
            temizle: prosesHazirKapat,
            baslik: 'Hazır proses ara ürünleri',
            metin: `<p><b>⚗️ Proses Ara Ürünleri Ekle</b>: sülfürik ve nitrik asit üretiminde oluşan gazları hazır bilgileriyle (CAS, H kodları, oluştuğu nokta) ekler. Bölüm adını yazıp istediklerinizi işaretleyin; zaten kayıtlı olanlar "kayıtlı" rozetiyle görünür ve atlanır.</p>
              <div class="rhb-ipucu">Sınıflandırma ve sınır değerler başlangıç verisidir; SDS ve yönetmelik Ek-1 ile teyit edin.</div>`
          },
          {
            hedef: () => [el('kaynakTuru'), el('prosesAlanlari')].filter(Boolean),
            hazirla: prosesFormAc,
            temizle: formKapat,
            baslik: 'Elle proses kaydı',
            metin: `<p>Formda Kaynak "proseste oluşan" seçilince <b>oluştuğu proses / nokta</b> ve <b>maruziyet senaryosu</b> (ör. yalnızca gaz kaçağında) alanları açılır.</p>
              <p>Bu kayıtlar depolanmadığı için GBF eksik sayısına ve depolama matrisine girmez; riske aktarımda gaz kaçağı senaryosu yazılır.</p>`
          }
        ]
      }
    ]
  });
})();
