// Dokümantasyon modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
//
// Editör adımları gerçek bir kayıt açmaz: "İş İzin Prosedürü" örnek
// şablonundan YALNIZCA BELLEKTE bir doküman (id "__rehber_ornek") kurulup
// editörde gösterilir; hiçbir zaman kaydedilmez (rehber kalkanı tıklamaları
// engeller), rehber adımı değişince/kapanınca liste ekranına dönülür.

(function () {
  const Y = rehberYardim;
  const ORNEK_ID = '__rehber_ornek';
  const el = id => document.getElementById(id);
  const ipucu = m => `<div class="rhb-ipucu">💡 ${m}</div>`;

  // Alanı etiketiyle birlikte döndürür (editördeki etiketlerin "for"u yok).
  const etiketli = (...idler) => {
    const sonuc = [];
    idler.forEach(id => {
      const e = el(id);
      if (!e) return;
      const kap = e.closest('.form-satir-ikili > div');
      if (kap) { sonuc.push(kap); return; }
      const once = e.previousElementSibling;
      if (once && once.tagName === 'LABEL') sonuc.push(once);
      sonuc.push(e);
    });
    return sonuc;
  };

  function listeyeDon() {
    if (typeof _dkmModalKapat === 'function') _dkmModalKapat();
    if (typeof _dkmDuzenlenen !== 'undefined' && _dkmDuzenlenen && _dkmDuzenlenen.id === ORNEK_ID) {
      _dkmDuzenlenen = null;
      _dkmDegisti = false;
      _dkmSekmeSec('dokumanlar');
    }
  }

  function sekme(ad) {
    listeyeDon();
    if (typeof _dkmSekmeSec === 'function') _dkmSekmeSec(ad);
  }

  // Örnek dokümanı istenen durumda editörde gösterir (kayıt YOK).
  function ornekGoster(durum) {
    if (typeof _dkmModalKapat === 'function') _dkmModalKapat();
    const s = DKM_SABLONLARI.find(x => x.id === 'p-is-izin') || DKM_SABLONLARI[0];
    const firma = aktifFirmaGetir();
    const firmaAdi = firma ? firma.ad : 'İşyeri';
    const yerlestir = m => String(m || '').replace(/\{FIRMA\}/g, firmaAdi);
    const tamam = !['Taslak', 'İade Edildi'].includes(durum);
    const bugun = dkmBugun();
    const kisi = (ad, unvan, imzali) => ({ ad, unvan, tarih: imzali ? bugun : '', imzaUrl: '' });
    const d = dkmDokumanOlustur({
      id: ORNEK_ID,
      tur: s.tur,
      dokumanNo: dkmSonrakiNumara(s.tur),
      ad: yerlestir(s.ad),
      surumNo: '00',
      surumTarihi: durum === 'Yürürlükte' ? bugun : '',
      durum: durum || 'Taslak',
      sorumluBirim: 'İSG Birimi',
      ilgiliMevzuat: s.ilgiliMevzuat || '6331 sayılı İSG Kanunu',
      gozdenGecirmeTarihi: durum === 'Yürürlükte' ? dkmAyEkle(bugun, 12) : '',
      numaraliBasliklar: s.numaraliBasliklar,
      onayTablosuBas: s.onayTablosuBas,
      bolumler: s.bolumler.map(b => ({ baslik: yerlestir(b.baslik), tip: b.tip, metin: yerlestir(b.metin), satir: b.satir })),
      onay: {
        hazirlayan: kisi('Örnek Hazırlayan', 'İş Güvenliği Uzmanı', tamam),
        kontrolEden: kisi('Örnek Kontrol Eden', 'İSG Müdürü', ['Onay Bekliyor', 'Yürürlükte'].includes(durum)),
        onaylayan: kisi('Örnek Onaylayan', 'İşveren Vekili', durum === 'Yürürlükte')
      }
    });
    _dkmDuzenlenen = d;
    _dkmDegisti = false;
    el('dkmListeAlani').style.display = 'none';
    el('dkmBolumEditor').style.display = '';
    _dkmEditorCiz();
  }

  rehberKaydet({
    modul: 'dokumantasyon',
    baslik: 'Dokümantasyon',
    aciklama: 'Bir konu seçin; rehber ekrandaki gerçek düğme ve alanları sırayla göstererek anlatır. Editör adımlarında kaydedilmeyen bir örnek doküman gösterilir.',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Doküman ana listesi, özet kartları, filtreler ve üst düğmeler',
        adimlar: [
          {
            hazirla: () => sekme('dokumanlar'),
            baslik: 'Dokümantasyon modülü',
            metin: `<p>İSG prosedür, talimat, form, liste, plan ve şemalarınızı <b>uygulama içinde hazırlar</b>, numaralandırır ve onaylatırsınız.</p>
              <ul><li>Firma logolu başlık, doküman no / sürüm / sayfa bilgisi</li>
              <li>Hazırlayan → Kontrol Eden → Onaylayan akışı, ekranda imza</li>
              <li>Revizyon (sürüm) takibi ve gözden geçirme hatırlatması</li>
              <li>Word ve PDF çıktı, doküman ana listesi</li></ul>`
          },
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: () => el('dkmSekmeDokumanlar').parentElement,
            baslik: 'İki sekme',
            metin: `<p><b>Dokümanlar</b>: burada hazırladığınız dokümanların ana listesi.</p>
              <p><b>Uygulama Formları</b>: uygulamanın kendi ürettiği formların (DÖF, kaza raporu, iş izni, tutanak…) numara ve sürüm bilgisi.</p>`
          },
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: '#dkmOzet',
            baslik: 'Özet kartları',
            metin: `<p>Toplam, yürürlükte, taslak, onay bekleyen dokümanlar ile <b>gözden geçirmesi gecikmiş</b> ve <b>30 gün içinde yaklaşan</b> dokümanların sayısı.</p>
              ${ipucu('Yürürlükte, Taslak ve Onay bekliyor kartlarına tıklayınca liste o duruma göre süzülür.')}`
          },
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: () => [el('dkmArama'), el('dkmTurFiltre'), el('dkmDurumFiltre'), el('dkmArsivGoster').parentElement],
            baslik: 'Arama ve filtreler',
            metin: `<p>No, ad veya sorumlu birime göre arayın; tür ve durum seçerek süzün. <b>Eski sürümler</b> işaretlenirse arşivlenmiş eski sürümler de listelenir.</p>`
          },
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: () => [el('dkmAnaListeExcelBtn'), el('dkmAnaListeYazdirBtn')],
            baslik: 'Doküman ana listesi',
            metin: `<p>Tüm geçerli dokümanların no, ad, sürüm ve tarih listesi Excel olarak alınır ya da yazdırılır. Denetimlerde istenen <b>doküman ana listesi</b> budur.</p>`
          },
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: () => el('dkmTabloGovde').closest('table'),
            baslik: 'Liste',
            metin: `<p>Dokümanlar türe göre klasör gibi gruplanır (04_Prosedür, 05_Talimat…). Satırdan <b>Aç</b>, <b>Word</b> veya <b>Yazdır/PDF</b> seçilir. 📎 işareti ek dosya olduğunu gösterir.</p>`
          },
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: () => [el('dkmAyarlarBtn'), el('dkmYeniBtn')],
            baslik: 'Başlarken',
            metin: `<p>İlk kez kullanıyorsanız önce <b>⚙ Numaralandırma / Onay Ayarları</b>'nı yapın, sonra <b>+ Yeni Doküman</b> ile başlayın. İkisi de rehberde ayrı konu olarak anlatılıyor.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ayarlar', ikon: '⚙️',
        baslik: 'Numaralandırma ve onay ayarları',
        ozet: 'Doküman no kuralı, onay rolleri, varsayılan kişiler, gözden geçirme periyodu',
        adimlar: [
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: '#dkmAyarlarBtn',
            baslik: '1. Ayarları açın',
            metin: `<p>Bu ayarlar firmaya özeldir ve bir kez yapılır. Rehber ayar penceresini açacak (kaydetmeden).</p>`
          },
          {
            hazirla: () => { sekme('dokumanlar'); _dkmAyarlarModalAc(); },
            temizle: listeyeDon,
            hedef: () => [el('dkmaOrnek').parentElement, ...etiketli('dkmaSonek', 'dkmaHane')],
            baslik: '2. Numara biçimi',
            metin: `<p>Numara <b>ön ek + sıra no + son ek</b> biçimindedir, ör. <b>P001 İSG</b>.</p>
              <p><b>Son ek</b> (ör. İSG) ve sıra numarasının <b>hane sayısı</b> burada belirlenir. Üstteki örnek siz yazdıkça güncellenir.</p>`
          },
          {
            hazirla: () => { sekme('dokumanlar'); _dkmAyarlarModalAc(); },
            temizle: listeyeDon,
            hedef: '.dkm-onek-izgara',
            baslik: '3. Türlere göre ön ekler',
            metin: `<p>Her doküman türünün ön eki: Prosedür <b>P</b>, Talimat <b>T</b>, Form <b>F</b>, Liste <b>L</b>, Plan <b>PL</b>, Şema <b>Ş</b>… Firmanızın mevcut sistemine göre değiştirebilirsiniz.</p>
              ${ipucu('İki tür aynı ön eki kullanamaz. Ayar değişince mevcut numaralar değişmez, yalnızca yeni dokümanlar yeni kurala göre numaralanır.')}`
          },
          {
            hazirla: () => { sekme('dokumanlar'); _dkmAyarlarModalAc(); },
            temizle: listeyeDon,
            hedef: () => Array.from(document.querySelectorAll('.dkm-ayar-rol')),
            baslik: '4. Onay rolleri ve varsayılan kişiler',
            metin: `<p>Onay tablosundaki üç rolün başlığını (Hazırlayan / Kontrol Eden / Onaylayan) değiştirebilirsiniz.</p>
              <p>Yanına <b>varsayılan ad soyad ve unvan</b> yazarsanız (ör. Kontrol Eden: İSG Müdürü, Onaylayan: İşveren Vekili) her yeni dokümana otomatik gelir.</p>`
          },
          {
            hazirla: () => { sekme('dokumanlar'); _dkmAyarlarModalAc(); },
            temizle: listeyeDon,
            hedef: () => etiketli('dkmaGozden', 'dkmaAltBilgi'),
            baslik: '5. Gözden geçirme ve alt bilgi',
            metin: `<p><b>Gözden geçirme periyodu</b>: doküman yürürlüğe girince sonraki gözden geçirme tarihi bu kadar ay sonrasına konur.</p>
              <p><b>Sayfa alt bilgisi</b>: her sayfanın altına basılan not. Logo, <b>Firma Bilgileri</b>'ndeki firma logosundan alınır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'yeni', ikon: '📝',
        baslik: 'Yeni doküman hazırlama',
        ozet: 'Şablon seçimi, doküman bilgileri, içerik bölümleri, Word/PDF çıktı',
        adimlar: [
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: '#dkmYeniBtn',
            baslik: '1. Yeni doküman',
            metin: `<p><b>+ Yeni Doküman</b> ile şablon seçim penceresi açılır. Rehber pencereyi açacak (doküman oluşturmadan).</p>`
          },
          {
            hazirla: () => { sekme('dokumanlar'); _dkmYeniModalAc(); },
            temizle: listeyeDon,
            hedef: () => { const iz = document.querySelectorAll('#dkmModalKutu .dkm-sablon-izgara'); return iz[0] ? [iz[0].previousElementSibling, iz[0]] : null; },
            baslik: '2. Boş şablonlar',
            metin: `<p>Her türün standart bölümleriyle gelen boş şablonları. Örneğin prosedür; Amaç, Kapsam, Referanslar, Tanımlar, Yöntem, Sorumluluklar, Gözden Geçirme, Kayıtlar ve Ekler bölümleriyle açılır.</p>
              <p>Kartın üstünde verilecek <b>doküman numarası</b> görünür.</p>`
          },
          {
            hazirla: () => { sekme('dokumanlar'); _dkmYeniModalAc(); },
            temizle: listeyeDon,
            hedef: () => { const iz = document.querySelectorAll('#dkmModalKutu .dkm-sablon-izgara'); return iz[1] ? [iz[1].previousElementSibling, iz[1]] : null; },
            baslik: '3. Hazır örnek dokümanlar',
            metin: `<p>İş izin, sıcak iş prosedürü, yüksekte çalışma ve KKD talimatı, ramak kala bildirim formu gibi <b>içeriği dolu örnekler</b>. Firma adı otomatik yerleşir; işyerinize göre düzenleyip kullanırsınız.</p>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: '.dkm-editor-ust',
            baslik: '4. Doküman editörü',
            metin: `<p>Şablon seçilince doküman <b>Taslak</b> olarak oluşur ve bu editör açılır. Rehber, örnek "İş İzin Prosedürü"nü gösteriyor (kaydedilmez).</p>
              <p>Üstte <b>💾 Kaydet</b>, <b>⬇ Word</b>, <b>🖨 Önizle / PDF</b>, <b>Kopyala</b> ve <b>Sil</b> düğmeleri bulunur.</p>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: () => etiketli('dkmfTur', 'dkmfNo', 'dkmfAd'),
            baslik: '5. Tür, numara ve ad',
            metin: `<p>Numara türe göre <b>otomatik</b> verilir; tür değiştirirseniz <b>↻ otomatik</b> ile yeni türün sıradaki numarasını alın. Elle de yazabilirsiniz; aynı numara iki dokümanda kullanılamaz.</p>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: () => etiketli('dkmfSurumNo', 'dkmfSurumTarihi', 'dkmfBirim', 'dkmfGozden', 'dkmfMevzuat'),
            baslik: '6. Sürüm, sorumlu birim, mevzuat',
            metin: `<p>İlk sürüm <b>00</b>'dır. Sürüm tarihi boş bırakılırsa onay günü yazılır.</p>
              <p><b>Sonraki gözden geçirme</b> tarihi gelince doküman listede ve özet kartlarında uyarı verir. <b>İlgili mevzuat</b> başlık altına basılır.</p>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: () => [el('dkmfNumarali').parentElement, el('dkmfOnayTablo').parentElement],
            baslik: '7. Biçim seçenekleri',
            metin: `<p><b>Başlıkları numarala</b>: bölümler 1., 2., 3. diye numaralanır (prosedür ve talimatlarda açık, formlarda kapalı gelir).</p>
              <p><b>Onay tablosu ve doküman tarihçesi</b>: belgenin sonuna Hazırlayan/Kontrol Eden/Onaylayan imza tablosu ve sürüm tarihçesi eklenir.</p>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: () => document.querySelector('#dkmBolumler .dkm-bolum-kart'),
            baslik: '8. İçerik bölümleri',
            metin: `<p>Her bölümün bir <b>başlığı</b>, <b>tipi</b> ve <b>metni</b> vardır. ▲ ▼ ile sırası değişir, ✕ ile silinir.</p>
              <ul><li><b>"- "</b> ile başlayan satır madde işareti olur.</li>
              <li><b>"4.1. Alt Başlık"</b> biçimindeki kısa satır alt başlık olur.</li></ul>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: () => { const b = document.querySelector('.dkm-bolum-ekle'); return b ? b.parentElement : null; },
            baslik: '9. Bölüm ekleme',
            metin: `<p>Bölüm tipleri:</p>
              <ul><li><b>Metin</b> — paragraf / madde</li>
              <li><b>Boş yazı alanı</b> — formda doldurulacak kutu</li>
              <li><b>Doldurulacak alanlar</b> — "Adı Soyadı: | Görevi:" (| ile yan yana)</li>
              <li><b>İşaret kutuları</b> — ☐ seçenekler</li>
              <li><b>Tablo</b> — ilk satır başlıklar, altına boş satırlar</li>
              <li><b>İmza sütunları</b> ve <b>Görsel</b> (şema, kroki)</li></ul>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: () => [el('dkmKaydetBtn'), el('dkmWordBtn'), el('dkmYazdirBtn')].filter(Boolean),
            baslik: '10. Kaydet ve çıktı al',
            metin: `<p><b>💾 Kaydet</b> ile taslağı kaydedin. <b>⬇ Word</b> düzenlenebilir dosya, <b>🖨 Önizle / PDF</b> yazdırılabilir çıktı verir.</p>
              <p>Çıktıda firma logosu, doküman no, sürüm no/tarihi ve sayfa numarası başlık tablosunda yer alır.</p>
              ${ipucu('Çıktı almadan önce kaydedilmemiş değişiklikler otomatik kaydedilir.')}`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: () => el('dkmEkDosya') && el('dkmEkDosya').closest('.kart'),
            baslik: '11. Ek dosya',
            metin: `<p>Islak imzalı PDF'i, dışarıda hazırlanmış Word/Excel dosyasını ya da şema görselini dokümana ek olarak yükleyebilirsiniz. Listede 📎 ile görünür.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'onay', ikon: '✍️',
        baslik: 'Onay akışı: kontrol, onay, iade',
        ozet: 'Kontrole gönderme, ekranda imza, kontrol ve onay, iade ve geri çekme',
        adimlar: [
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: '#dkmOnayPaneli',
            baslik: '1. Onay akışı paneli',
            metin: `<p>Her doküman üç adımdan geçer: <b>Hazırlayan</b> → <b>Kontrol Eden</b> → <b>Onaylayan</b>.</p>
              <p>✅ tamamlanan, ⏳ sırası gelen, ○ bekleyen adımdır. Rehber örnek bir dokümanı gösteriyor.</p>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: '#dkmKontroleGonderBtn',
            baslik: '2. Kontrole gönder',
            metin: `<p>Taslak hazır olunca <b>📤 Kontrole Gönder</b>'e basılır. Rehber gönderim penceresini açacak (göndermeden).</p>`
          },
          {
            hazirla: () => { ornekGoster('Taslak'); _dkmOnayModalAc('gonder'); },
            temizle: listeyeDon,
            hedef: () => [...etiketli('dkmoAd', 'dkmoUnvan'), ...etiketli('dkmoKontrolAd', 'dkmoOnayAd')],
            baslik: '3. Hazırlayan ve onaylayacak kişiler',
            metin: `<p>Hazırlayanın adı oturumdaki kullanıcıdan gelir. Kontrol edecek ve onaylayacak kişileri unvanlarıyla yazın (ayarlarda varsayılan kişi tanımlıysa dolu gelir).</p>`
          },
          {
            hazirla: () => { ornekGoster('Taslak'); _dkmOnayModalAc('gonder'); },
            temizle: listeyeDon,
            hedef: () => [el('dkmoImza'), el('dkmoImza') && el('dkmoImza').nextElementSibling].filter(Boolean),
            baslik: '4. Ekranda imza',
            metin: `<p>Fare ya da parmakla imza atılabilir (isteğe bağlı). İmza, Word/PDF çıktısındaki <b>onay tablosuna</b> basılır.</p>`
          },
          {
            hazirla: () => ornekGoster('Kontrolde'),
            temizle: listeyeDon,
            hedef: '#dkmOnayPaneli',
            baslik: '5. Kontrol aşaması',
            metin: `<p>Doküman <b>Kontrolde</b> durumundayken düzenlenemez. Kontrol eden kişi <b>✔ Kontrol Et</b> ile açılan pencerede adını yazar, imzalar ve <b>Kontrol Edildi</b> der ya da gerekçe yazıp <b>↩ İade Et</b>'e basar.</p>
              ${ipucu('Hazırlayan değişiklik yapmak isterse <b>Taslağa Geri Çek</b> kullanılır; kontrol yeniden yapılır.')}`
          },
          {
            hazirla: () => ornekGoster('Onay Bekliyor'),
            temizle: listeyeDon,
            hedef: '#dkmOnayPaneli',
            baslik: '6. Onay aşaması',
            metin: `<p>Kontrolden geçen doküman <b>Onay Bekliyor</b> olur. Onaylayan <b>✔ Onayla</b> ile <b>Onayla ve Yürürlüğe Al</b> der. Sürüm tarihi girilmemişse onay günü yazılır, sonraki gözden geçirme tarihi ayarlardaki periyoda göre hesaplanır, sürüm Doküman Tarihçesi'ne eklenir.</p>`
          },
          {
            hazirla: () => ornekGoster('Onay Bekliyor'),
            temizle: listeyeDon,
            hedef: () => document.querySelector('#dkmOnayPaneli details'),
            baslik: '7. İade ve onay geçmişi',
            metin: `<p>İade edilen doküman <b>İade Edildi</b> durumuna düşer, gerekçe panelin üstünde kırmızı kutuda görünür; hazırlayan düzeltip yeniden gönderir.</p>
              <p>Her işlem (gönderme, kontrol, onay, iade) kişi, tarih ve notla <b>Onay geçmişi</b>'nde saklanır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'revizyon', ikon: '🔁',
        baslik: 'Revizyon ve gözden geçirme',
        ozet: 'Yürürlükteki dokümanı güncelleme, sürüm geçmişi, eski sürümler',
        adimlar: [
          {
            hazirla: () => ornekGoster('Yürürlükte'),
            temizle: listeyeDon,
            hedef: () => document.querySelector('#dkmBolumEditor > .dkm-bilgi'),
            baslik: '1. Yürürlükteki doküman kilitlidir',
            metin: `<p>Onaylanmış dokümanın içeriği doğrudan değiştirilemez. Bu, denetimde geçerli sürümün değişmediğini gösterir.</p>
              ${ipucu('Sorumlu birim ve gözden geçirme tarihi kilitliyken de güncellenebilir.')}`
          },
          {
            hazirla: () => ornekGoster('Yürürlükte'),
            temizle: listeyeDon,
            hedef: () => [el('dkmRevizyonBtn'), el('dkmKaldirBtn')].filter(Boolean),
            baslik: '2. Yeni revizyon',
            metin: `<p><b>✎ Yeni Revizyon</b> bir revizyon açıklaması sorar ve sürüm numarası bir artırılmış (00 → 01) yeni bir <b>taslak</b> oluşturur. Taslak düzenlenip aynı onay akışından geçer.</p>
              <p>Yeni sürüm onaylanınca eski sürüm otomatik <b>Arşiv (Eski Sürüm)</b> olur. Açıklama, belgenin sonundaki <b>Doküman Tarihçesi</b>'ne yazılır.</p>
              <p><b>Yürürlükten Kaldır</b>, artık kullanılmayan bir dokümanı gerekçesiyle kapatır.</p>`
          },
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: () => el('dkmArsivGoster').parentElement,
            baslik: '3. Eski sürümler',
            metin: `<p>Listede varsayılan olarak yalnızca güncel sürümler görünür. <b>Eski sürümler</b> işaretlenirse arşivlenmiş sürümler de listelenir. Bir dokümanın editöründe <b>Sürümler</b> kutusundan diğer sürümlere geçilir.</p>`
          },
          {
            hazirla: () => sekme('dokumanlar'),
            hedef: '#dkmOzet',
            baslik: '4. Gözden geçirme takibi',
            metin: `<p>Gözden geçirme tarihi geçen dokümanlar listede kırmızı ⚠ ile, 30 gün içinde yaklaşanlar turuncu ile işaretlenir ve özet kartlarında sayılır.</p>
              <p>Gözden geçirmede değişiklik gerekmiyorsa yalnızca sonraki gözden geçirme tarihini ileri alın; gerekiyorsa yeni revizyon açın.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'formlar', ikon: '🧾',
        baslik: 'Uygulama formlarının numaraları',
        ozet: 'DÖF, kaza raporu, iş izni vb. çıktıların doküman no ve sürümü',
        adimlar: [
          {
            hazirla: () => sekme('formlar'),
            hedef: '#dkmSekmeFormlar',
            baslik: '1. Uygulama Formları sekmesi',
            metin: `<p>Uygulamanın diğer modülleri de form üretir: DÖF, kaza raporu, iş izni, toplantı tutanağı, risk değerlendirmesi raporu, eğitim imza listesi…</p>
              <p>Bu formların doküman numaraları burada toplu yönetilir.</p>`
          },
          {
            hazirla: () => sekme('formlar'),
            hedef: () => { const b = document.querySelector('#dkmFormlarGovde .dkm-fa'); return b ? b.closest('tr') : null; },
            baslik: '2. Numara ve sürüm verin',
            metin: `<p><b>Numara / Sürüm</b> ile formun doküman no, sürüm no ve sürüm tarihini girin. Bu bilgi:</p>
              <ul><li>ilgili modülün Word/PDF çıktısının <b>üst bilgisine</b> basılır,</li>
              <li><b>Doküman Ana Listesi</b>'ne de eklenir.</li></ul>
              <p><b>Modüle git →</b> ile formun üretildiği modüle geçebilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'adp', ikon: '🚨',
        baslik: 'Acil durum planını ana listeye ekleme',
        ozet: 'Plan Acil Durum modülünde hazırlanır; burada numara, onay ve imzalı PDF',
        adimlar: [
          {
            hazirla: () => { sekme('dokumanlar'); _dkmYeniModalAc(); },
            temizle: listeyeDon,
            hedef: () => { const b = el('dkmAdpKayitBtn'); return b ? b.closest('.dkm-bilgi') : null; },
            baslik: '1. Plan nerede hazırlanır?',
            metin: `<p>Acil durum planı ekipler, senaryolar, toplanma yerleri ve listelerle birlikte <b>Acil Durum → Acil Durum Planı</b> sayfasında hazırlanır.</p>
              <p><b>Ana listeye kaydı ekle</b>, planı "20_Acil Durum Planı" türünde bir kayıt olarak ana listeye ekler: numarası, sürümü ve onayı burada takip edilir.</p>`
          },
          {
            hazirla: () => ornekGoster('Taslak'),
            temizle: listeyeDon,
            hedef: () => el('dkmEkDosya') && el('dkmEkDosya').closest('.kart'),
            baslik: '2. İmzalı planı ekleyin',
            metin: `<p>Plan kaydının editöründe, imzalı plan PDF'ini <b>Ek Dosya</b> olarak yükleyin. Böylece ana listede planın geçerli ve imzalı hâli tek tıkla açılır.</p>
              ${ipucu('Acil Durum modülündeki 📘 Nasıl Kullanılır rehberinde planın nasıl hazırlanacağı adım adım anlatılıyor.')}`
          }
        ]
      }
    ]
  });
})();
