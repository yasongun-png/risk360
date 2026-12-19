// Toplantı Yönetimi (İSG Kurulu) — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// İki sayfa: index.html (toplantı listesi, tüm kararlar, özet, denetim kaydı)
// ve toplanti.html?id=... (toplantı detayı). Detay konuları index'ten
// başlatılırsa en yeni toplantı açılır (sayfaUrl); hiç toplantı yoksa uyarı
// verilir. Detay sayfasındayken o sayfadaki toplantı kullanılır.
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni ..." formlarını (toplantı,
// gündem maddesi, olay, çalışan görüşü, ay içi faaliyet, katılımcı) ve
// Konuşulanlar / Form Ayarları pencerelerini açar (Kaydet'e basılmadan bir şey
// yazılmaz); adım değişince kapanır. Düzenle, Sil, Taşı, Pasife Al, → Karar,
// Atama, çıktı (Word/PDF/PPTX) ve içe aktarma düğmeleri tıklanmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const dugmeler = (...idler) => () => idler.map(el).filter(Boolean);
  const tablo = govdeId => () => el(govdeId) && el(govdeId).closest('table');
  const bolumUst = metin => () => Array.from(document.querySelectorAll('.dashboard-ust')).find(d => d.textContent.includes(metin)) || null;
  const formBaslik = metin => Array.from(document.querySelectorAll('.form-bolum-baslik')).find(d => d.textContent.trim().startsWith(metin)) || null;
  const satirDugmeleri = (govdeId, secici) => () => {
    const ilk = Y.ilkSatirDugmesi(govdeId, secici);
    const td = ilk && ilk.closest('td');
    return td ? [td] : (tablo(govdeId)() || null);
  };

  // ---- index.html ----
  const altSekme = ad => () => {
    const simdiki = typeof _kurulGorunum !== 'undefined' ? _kurulGorunum : '';
    if (simdiki !== ad && typeof gorunumDegistir === 'function') gorunumDegistir(ad);
  };
  const toplantiFormAc = () => { altSekme('toplantilar')(); if (typeof modalAc === 'function') modalAc(); };
  const toplantiFormKapat = () => { if (typeof modalKapat === 'function') modalKapat(); };

  // ---- toplanti.html ----
  // En yeni toplantı (tarih, yoksa oluşturma sırası).
  const enYeniToplantiUrl = () => {
    const liste = typeof toplantiTumunuGetir === 'function' ? toplantiTumunuGetir() : [];
    if (!liste.length) return null;
    const t = liste.slice().sort((a, b) => String(b.tarih || '').localeCompare(String(a.tarih || '')))[0];
    return 'toplanti.html?id=' + encodeURIComponent(t.id);
  };
  const DETAY = { sayfa: 'toplanti', sayfaUrl: enYeniToplantiUrl, sayfaYokMesaj: 'Bu konuyu göstermek için önce "+ Yeni Kurul Toplantısı" ile bir toplantı ekleyin.' };
  const kararFormAc = () => { if (typeof kararModalAc === 'function') kararModalAc(); };
  const kararFormKapat = () => { if (typeof kararModalKapat === 'function') kararModalKapat(); };
  const olayFormAc = () => { if (typeof olayModalAc === 'function') olayModalAc(); };
  const olayFormKapat = () => { if (typeof olayModalKapat === 'function') olayModalKapat(); };
  const imzaFormAc = () => { if (typeof imzaModalAc === 'function') imzaModalAc(); };
  const imzaFormKapat = () => { if (typeof imzaModalKapat === 'function') imzaModalKapat(); };
  const gorusFormAc = () => { if (typeof calisanGorusModalAc === 'function') calisanGorusModalAc(-1); };
  const gorusFormKapat = () => { if (typeof calisanGorusModalKapat === 'function') calisanGorusModalKapat(); };
  const faaliyetFormAc = () => { if (typeof ayIciFaaliyetModalAc === 'function') ayIciFaaliyetModalAc(); };
  const faaliyetFormKapat = () => { if (typeof ayIciFaaliyetModalKapat === 'function') ayIciFaaliyetModalKapat(); };
  const notAc = () => { if (typeof kurulNotModalAc === 'function') kurulNotModalAc(); };
  const notKapat = () => { if (typeof kurulNotModalKapat === 'function') kurulNotModalKapat(); };
  const yasalAc = () => { const d = el('yonetmelikMaddeleriKutusu'); if (d && d.closest('details')) d.closest('details').open = true; };
  const yasalKapat = () => { const d = el('yonetmelikMaddeleriKutusu'); if (d && d.closest('details')) d.closest('details').open = false; };

  rehberKaydet({
    modul: 'kurul',
    baslik: 'Toplantı Yönetimi',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭', sayfa: 'index',
        baslik: 'Modüle genel bakış',
        ozet: 'İSG Kurulu, ÇSGB Denetimi, konu toplantıları ve alt sekmeler',
        adimlar: [
          {
            baslik: 'Toplantı Yönetimi modülüne hoş geldiniz',
            metin: `<p>İSG kurulu toplantılarını planlar, gündemi ve kararları yönetir; davet, imza listesi, kurul raporu (Word/PDF) ve sunum (PPTX) çıktılarını alırsınız. Açık kararlar kapanana kadar sonraki toplantılara kendiliğinden devreder.</p>
              <p>Önerilen sıra: <b>1)</b> Toplantıyı ekleyin → <b>2)</b> detay sayfasında imza listesini, olayları ve gündem maddelerini girin → <b>3)</b> davet ve sunumu alın → <b>4)</b> toplantıda kararları ve konuşulanları işleyin → <b>5)</b> imzalı davet ve imza listesini taratıp yükleyin, kurul raporunu alın.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: '#toplantiAnaSekmeler',
            hazirla: altSekme('toplantilar'),
            baslik: 'Ana sekmeler',
            metin: `<ul>
                <li><b>🏛️ İSG Kurulu</b>: bu sayfa — kurul toplantıları ve kararları.</li>
                <li><b>📋 ÇSGB Denetimi</b>: ÇSGB müfettiş denetimi tespitleri ve takibi.</li>
                <li><b>🗂️ Konu toplantıları</b>: <b>+ Yeni Toplantı</b> ile açtığınız her toplantı (ör. Yangın Güvenliği Komitesi) kendi adıyla ayrı sekme olur ve ÇSGB Denetimi ile aynı çalışma sistemini kullanır.</li>
              </ul>`
          },
          {
            hedef: () => document.querySelector('.alt-sekme-cubugu'),
            hazirla: altSekme('toplantilar'),
            baslik: 'Kurul alt sekmeleri',
            metin: `<p><b>Toplantılar</b> listesi, bütün toplantıların <b>Tüm Kararlar</b>ı, kurul üyelerinin <b>Üye Atamaları</b>, sayılarla <b>Özet</b> ve kimin neyi değiştirdiğini gösteren <b>Denetim Kaydı</b>.</p>
              <div class="rhb-ipucu">Planlanan toplantılar İş Planım'a "yapılacak" olarak, tamamlananlar "Tamamlanan" olarak kendiliğinden düşer.</div>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'atama', ikon: '🪪', sayfa: 'index',
        baslik: 'Kurul üye atamaları',
        ozet: 'Üye atama, görev ve sorumluluklar, atama yazısı, toplantıya aktarma',
        adimlar: [
          {
            hedef: tablo('atamaOlusumGovde'),
            hazirla: altSekme('atamalar'),
            baslik: 'Kurulun oluşumu',
            metin: `<p>Yönetmeliğin 6. maddesindeki her bent için üye olup olmadığını gösterir. Formen/ustabaşı ve çalışan temsilcisinin yedeği de aranır.</p>`
          },
          {
            hedef: '#atamaYeniBtn',
            hazirla: altSekme('atamalar'),
            baslik: 'Üye atama',
            metin: `<p><b>+ Üye Ata</b> ile kişiyi ve kuruldaki görevini seçin. Yönetmelikteki karşılığı ve o göreve ait görev maddeleri kendiliğinden gelir, isterseniz değiştirirsiniz. Üyelik bitince kaydı silmeyin, <b>Düzenle</b>'den bitiş tarihi girin.</p>`
          },
          {
            hedef: dugmeler('atamaTumYazilarBtn', 'atamaAktarBtn'),
            hazirla: altSekme('atamalar'),
            baslik: 'Atama yazısı ve toplantıya aktarma',
            metin: `<p><b>Atama Yazıları</b>: üyenin görev tanımı, kurulun görev ve yetkileri, yükümlülükler ve imza alanıyla Word yazısı. İmzalananı Düzenle'den yükleyin.</p>
              <p><b>Planlanan Toplantıya Aktar</b>: planlanan toplantının imza listesini atamalarla eşitler. Yeni eklenen toplantıların listesi zaten atamalardan gelir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'yeni', ikon: '➕', sayfa: 'index',
        baslik: 'Yeni kurul toplantısı',
        ozet: 'Toplantı bilgileri, dönem, gündem maddeleri',
        adimlar: [
          {
            hedef: () => Y.alan('toplantiNo', 'baslik'),
            hazirla: toplantiFormAc,
            temizle: toplantiFormKapat,
            baslik: 'Toplantı no ve başlık',
            metin: `<p><b>+ Yeni Kurul Toplantısı</b> bu formu açar. Toplantı no boş bırakılırsa otomatik verilir. Başlık zorunludur (ör. "2026 Aralık Ayı İSG Kurul Toplantısı").</p>`
          },
          {
            hedef: () => Y.alan('tarih', 'saat', 'donem'),
            hazirla: toplantiFormAc,
            temizle: toplantiFormKapat,
            baslik: 'Tarih, saat ve dönem',
            metin: `<p><b>Dönem</b>, toplantının değerlendirdiği aydır. Detay sayfasındaki olaylar, eğitimler ve uygunsuzluklar bu aya göre diğer modüllerden <b>otomatik</b> gelir; dönem boşsa toplantı tarihinin ayı kullanılır.</p>`
          },
          {
            hedef: () => Y.alan('yer', 'katilimciSayisi', 'tesis', 'bolum', 'katilimcilar'),
            hazirla: toplantiFormAc,
            temizle: toplantiFormKapat,
            baslik: 'Yer ve katılımcılar',
            metin: `<p>Yer, katılımcı sayısı, tesis ve bölüm isteğe bağlıdır. Katılımcıları virgülle yazabilirsiniz; asıl katılım listesi detay sayfasındaki <b>İmza Listesi</b>'dir.</p>
              <div class="rhb-ipucu">Başkan ve Kurul Sekreteri burada girilmez: İmza Listesi'nde kişinin "Kuruldaki Görevi"ni Kurul Başkanı / Kurul Sekreteri seçince raporlara otomatik gelir.</div>`
          },
          {
            hedef: () => [formBaslik('Gündem'), el('gundemListesi'), el('gundemEkleBtn')].filter(Boolean),
            hazirla: toplantiFormAc,
            temizle: toplantiFormKapat,
            baslik: 'Gündem',
            metin: `<p>Yeni toplantıda standart gündem maddeleri hazır gelir. Her maddeye not ve kısa özet yazabilir, ✕ ile silebilir, <b>+ Gündem Maddesi Ekle</b> ile yenisini ekleyebilirsiniz.</p>
              <p>Özet, PPTX'te o maddenin özet slaydında okunur.</p>`
          },
          {
            hedef: () => Y.alan('durum', 'faaliyetMetni', 'metrikler', 'calisanTemsilcisiGorusleri', 'notlar'),
            hazirla: toplantiFormAc,
            temizle: toplantiFormKapat,
            baslik: 'Durum ve serbest metinler',
            metin: `<p><b>Durum</b> (Planlandı / Tamamlandı…) İş Planım ile eşleşir. Ay içi İSG çalışmaları, metrikler ve çalışan görüşleri için serbest metin girilebilir; ayrıntılı tablolar detay sayfasındadır.</p>
              <p><b>Kaydet</b> ile toplantı listeye eklenir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'liste', ikon: '📋', sayfa: 'index',
        baslik: 'Toplantı listesi, tüm kararlar ve özet',
        ozet: 'Detay / Düzenle / Sil, karar takibi, pasif kararlar, denetim kaydı',
        adimlar: [
          {
            hedef: satirDugmeleri('tabloGovde', '[data-duzenle]'),
            hazirla: altSekme('toplantilar'),
            baslik: 'Toplantı satırı',
            metin: `<p>Her satırda gündem ve karar sayısı görünür.</p>
              <p><b>Detay</b> toplantı sayfasını açar (olaylar, kararlar, imza listesi, çıktılar). <b>Düzenle</b> toplantı formunu açar. <b>Sil</b> toplantıyı ve <b>bağlı kararlarını</b> siler.</p>`
          },
          {
            hedef: () => [el('kararAramaKutusu'), el('kararDurumFiltre'), el('kararDisaAktarBtn'), el('kararFormlariWordBtn')].filter(Boolean),
            hazirla: altSekme('kararlar'),
            baslik: 'Tüm Kararlar',
            metin: `<p>Bütün toplantıların kararları tek listede. Karar metni ya da sorumluya göre arayın, duruma göre süzün (Açık, Gecikmiş, Tamamlandı, <b>Pasif</b>…).</p>
              <p><b>Dışa Aktar</b> Excel verir; <b>📄 Listedeki Karar Formları</b> listede görünen her kararı ayrı sayfada tek Word dosyasında verir.</p>`
          },
          {
            hedef: tablo('kararTabloGovde'),
            hazirla: altSekme('kararlar'),
            baslik: 'Karar satırları',
            metin: `<p>Toplantı no'ya tıklayınca kararın toplantısı açılır. "(devreden)" yazan kararlar hâlâ açık olup sonraki toplantılarda görüşülmeye devam eder.</p>
              <p><b>📄 Form</b> tek kararın formunu verir. Pasif kararda <b>▶ Aktif Et</b> kararı yeniden gündeme alır.</p>`
          },
          {
            hedef: '#ozetKutusu',
            hazirla: altSekme('ozet'),
            baslik: 'Özet',
            metin: `<p>Toplam toplantı, toplam / açık / kapalı / gecikmiş / devreden / pasif karar sayıları.</p>`
          },
          {
            hedef: () => { const b = el('denetimBolumu'); return b && b.querySelector('.arac-cubugu'); },
            hazirla: altSekme('denetim'),
            baslik: 'Denetim Kaydı',
            metin: `<p>Toplantı, karar, olay ve imza listesindeki her ekleme / güncelleme / silme; tarih, kullanıcı ve değişen alanlarla (son 800 kayıt). Excel'e aktarılabilir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      Object.assign({
        id: 'detay', ikon: '🏛️',
        baslik: 'Toplantı sayfası ve çıktılar',
        ozet: 'Davet, kurul raporu, PPTX, imza listesi, taranmış belgeler',
        adimlar: [
          {
            hedef: () => { const u = el('toplantiBaslik'); return u && u.closest('.dashboard-ust'); },
            baslik: 'Toplantı sayfası',
            metin: `<p>Rehber en yeni toplantıyı açtı (detay sayfasındaysanız o toplantı kullanılır). Üstte <b>Toplantıyı Düzenle</b> ve ekranda okunabilir <b>Tutanağı Görüntüle / Yazdır</b> var.</p>
              <p>Altında toplantı bilgileri ile başkan ve sekreter (İmza Listesi'nden) görünür.</p>`
          },
          {
            hedef: dugmeler('btnInviteWord', 'btnImzaListesiWord', 'btnKonuBasliklariWord', 'btnKararNotFormu'),
            baslik: 'Toplantı öncesi çıktılar',
            metin: `<ul>
                <li><b>Toplantı Daveti Word</b>: gündemli davet yazısı.</li>
                <li><b>İmza Listesi Word</b>: imza listesindeki kişilerle boş imza sütunlu liste.</li>
                <li><b>Konu Başlıkları</b>: gündem ve karar başlıklarının listesi.</li>
                <li><b>📝 Karar Not Formu</b>: toplantıda elle not almak için boş alanlı form.</li>
              </ul>`
          },
          {
            hedef: dugmeler('btnPPTX', 'btnFotoPPTX'),
            baslik: 'Sunumlar',
            metin: `<p><b>PPTX Oluştur</b>: gündem, karar istatistikleri, olaylar, kararlar (sunum özetleriyle), eğitimler ve uygunsuzluklarla toplantı sunumu.</p>
              <p><b>🖼️ PPTX Foto Sunumu</b>: kararların fotoğrafları, karar numaralarıyla sırasıyla.</p>`
          },
          {
            hedef: dugmeler('btnReportWord', 'btnReportPDF', 'btnFormAyarlari'),
            baslik: 'Kurul raporu ve Form Ayarları',
            metin: `<p><b>Kurul Raporu Word / PDF</b>: yasal düzenleme, taranmış davet ve imza listesi, gündem, olaylar, kararlar, çalışan görüşleri, eğitimler, uygunsuzluk değerlendirmesi ve imzalarla tam rapor.</p>
              <p><b>Form Ayarları</b>: raporun başlığındaki doküman no, sürüm tarihi ve sürüm no.</p>`
          },
          {
            hedef: () => [formBaslik('Toplantı Daveti ve İmza'), el('ktDavetAlani'), el('ktImzaAlani')].filter(Boolean),
            baslik: 'Taranmış belgeler',
            metin: `<p>İmzalı imza listesi (PDF ya da fotoğraf) yüklenirse Kurul Raporu'nda boş imza listesi sayfasının yerine geçer; imzalı toplantı daveti raporun en sonuna eklenir. İkisini ayrı ayrı yükleyin.</p>`
          },
          {
            hedef: () => [el('kararIstatistikKutusu'), el('gundemGoruntuKutusu')].filter(Boolean),
            baslik: 'Karar istatistikleri ve gündem',
            metin: `<p>Toplantının yılı içinde alınan, tamamlanan ve açık karar sayıları otomatik hesaplanır; raporda ve PPTX'te gündemin üstünde yer alır. Altında toplantının gündem maddeleri görünür.</p>`
          }
        ]
      }, DETAY),
      // ------------------------------------------------------------------
      Object.assign({
        id: 'olaylar', ikon: '🩹',
        baslik: 'Olaylar',
        ozet: 'Ayın iş kazası / ramak kala olayları ve karara aktarma',
        adimlar: [
          {
            hedef: () => [bolumUst('Olaylar (Görüşülen')(), tablo('olayTabloGovde')()].filter(Boolean),
            baslik: 'Görüşülen olaylar',
            metin: `<p>Toplantı ayında Olay / Kaza modülüne kaydedilen iş kazaları ve ramak kalalar buraya <b>otomatik</b> gelir ve en üstte durur.</p>
              <p><b>Başka Aydan Ekle</b>: toplantının ayı dışındaki olayları seçip ekler. Elle eklenen olaylar ▲ ▼ ile sıralanır.</p>
              <p><b>→ Karar</b>: olay bilgilerinden doldurulmuş bir gündem maddesi açar; sorumlu ve metni tamamlayıp kaydedince olay karara bağlanır ("✓ Karar no" görünür).</p>`
          },
          {
            hedef: () => Y.alan('olayTur', 'olayTarih', 'olayYer', 'olayBirim', 'olayAdSoyad'),
            hazirla: olayFormAc,
            temizle: olayFormKapat,
            baslik: 'Yeni olay',
            metin: `<p>Olay / Kaza modülünde kaydı olmayan bir olayı elle eklemek için <b>+ Yeni Olay</b>. İş kazasında kazazede adı yazılırsa PPTX başlığı "İş Kazası - Ad Soyad - Birim" olur.</p>`
          },
          {
            hedef: () => Y.alan('olayOlusSekli', 'olayOzet', 'olayKokNeden', 'olayIsGunuKaybi'),
            hazirla: olayFormAc,
            temizle: olayFormKapat,
            baslik: 'Oluş şekli ve sunum özeti',
            metin: `<p><b>Sunum Özeti</b> PPTX'te slaydın üst kutusunda gösterilir — toplantıda okuyacağınız kısa metni yazın.</p>`
          },
          {
            hedef: () => [formBaslik('Karar Takibi')].concat(Y.alan('olayKararMetni', 'olaySorumlu', 'olayTermin', 'olayOncelik', 'olayDurum')).filter(Boolean),
            hazirla: olayFormAc,
            temizle: olayFormKapat,
            baslik: 'Karar takibi ve oylama',
            metin: `<p>Olay için karar metni, sorumlu, termin, öncelik ve durum girilebilir. Oylama dökümü yeni kayıtta katılımcı sayısına göre "hepsi kabul" olarak dolar; gerekirse değiştirin. En fazla 3 olay yeri fotoğrafı eklenebilir.</p>`
          }
        ]
      }, DETAY),
      // ------------------------------------------------------------------
      Object.assign({
        id: 'kararlar', ikon: '✅',
        baslik: 'Gündem maddeleri ve kararlar',
        ozet: 'Yeni madde, devreden kararlar, konuşulanlar, pasife alma',
        adimlar: [
          {
            hedef: bolumUst('Kararlar'),
            baslik: 'Kararlar araç çubuğu',
            metin: `<ul>
                <li><b>Şablon İndir / İçe Aktar / Dışa Aktar</b>: kararları Excel ile toplu girin ya da alın.</li>
                <li><b>Oyları Katılımcıya Göre Doldur</b>: oy dökümü boş kararlara katılan sayısını "Kabul" yazar.</li>
                <li><b>📝 Konuşulanlar</b>: bu toplantıda kararlar hakkında konuşulanları tek pencereden girin.</li>
                <li><b>📋 Aksiyon Planı</b> (Word / Excel) ve <b>📄 Karar Formları</b> (her karar ayrı sayfa).</li>
              </ul>`
          },
          {
            hedef: () => Y.alan('kararNo', 'kararMetni', 'kararOzet', 'kararKaynakGundem'),
            hazirla: kararFormAc,
            temizle: kararFormKapat,
            baslik: 'Yeni gündem maddesi',
            metin: `<p><b>+ Yeni Gündem Maddesi</b> bu formu açar — toplantıdan önce yazılan madde, toplantıda karara bağlanır. Karar no boşsa otomatik verilir.</p>
              <p><b>Sunum Özeti</b> PPTX'te okunur; <b>Konu / Başlık</b> kararın hangi gündem başlığı altında görüneceğidir.</p>`
          },
          {
            hedef: () => Y.alan('kararYasalSartlar', 'kararYasalDayanak', 'kararSorumlu', 'kararTermin', 'kararOncelik', 'kararDurum'),
            hazirla: kararFormAc,
            temizle: kararFormKapat,
            baslik: 'Yasal şart, sorumlu ve termin',
            metin: `<p>İlgili yasal şartlar listeden çoklu seçilir (Ctrl / Cmd), madde serbest yazılır. Sorumlu ve karar metni zorunludur; sorumluyu bölüm düğmelerinden seçebilirsiniz.</p>
              <p>Durum Tamamlandı seçilince <b>Kapanış Tarihi</b> ve <b>Kanıt</b> alanları açılır.</p>`
          },
          {
            hedef: () => [el('kararPasif') && el('kararPasif').closest('label'), el('kararToplantiNotuEtiket'), el('kararToplantiNotu')].filter(Boolean),
            hazirla: kararFormAc,
            temizle: kararFormKapat,
            baslik: 'Pasif ve konuşulanlar',
            metin: `<p><b>Pasif</b>: karar yapılmasa da gündemden düşer, sonraki toplantılara devretmez (gerekçe yazılır). Tüm Kararlar'dan yeniden aktif edilebilir.</p>
              <p><b>Bu Toplantıda Konuşulanlar</b>: her toplantının notu ayrı saklanır; önceki toplantıların notları üstte salt okunur görünür ve çıktılarda tarihli olarak alt alta birikir.</p>`
          },
          {
            hedef: () => [formBaslik('Fotoğraflar'), el('kararFotoOncesiDosya'), el('kararFotoSonrasiDosya'), el('kararFotoEkDosya')].filter(Boolean),
            hazirla: kararFormAc,
            temizle: kararFormKapat,
            baslik: 'Fotoğraflar',
            metin: `<p>Öncesi / sonrası ve en fazla 3 ek fotoğraf. Rapor, PPTX ve Foto Sunumu'nda kullanılır.</p>`
          },
          {
            hedef: () => [tablo('kararYeniTabloGovde')(), tablo('kararDevredenTabloGovde')()].filter(Boolean),
            baslik: 'Bu toplantının ve devreden kararlar',
            metin: `<p>Açık kararlar kapanana kadar her toplantıda <b>Önceki Toplantılardan Devreden Kararlar</b>'da görünür; kapanan karar, kapandıktan sonraki ilk toplantıda "(Tamamlandı)" ile bir kez gösterilir. Elle devretmeye gerek yoktur.</p>
              <p>Satırda <b>Düzenle</b>, <b>📄 Form</b>, <b>Taşı</b> (başka toplantıya), <b>⏸ Pasife Al</b> ve <b>Sil</b>.</p>`
          },
          {
            hedef: () => { const k = el('kurulNotKatmani'); return k && k.querySelector('.modal-kutu'); },
            hazirla: notAc,
            temizle: notKapat,
            baslik: 'Konuşulanlar penceresi',
            metin: `<p>Toplantı sırasında bu pencereyi açık tutup her karar için konuşulanı sağ sütuna yazın; boş bırakılan karara not eklenmez. "Tamamlanan kararları da göster" ile kapananlar da listelenir.</p>
              <p><b>Kaydet</b>'e basılana kadar hiçbir şey yazılmaz.</p>`
          }
        ]
      }, DETAY),
      // ------------------------------------------------------------------
      Object.assign({
        id: 'otomatik', ikon: '📊',
        baslik: 'Görüşler, eğitimler, faaliyetler, uygunsuzluklar',
        ozet: 'Çalışan görüşleri ve diğer modüllerden otomatik gelen bölümler',
        adimlar: [
          {
            hedef: () => [el('calisanGorusKonu'), el('calisanGorusTakip')].filter(Boolean),
            hazirla: gorusFormAc,
            temizle: gorusFormKapat,
            baslik: 'Çalışanların görüş ve önerileri',
            metin: `<p><b>+ Çalışan Görüşü Ekle</b>: çalışanın dile getirdiği konu ve "konuşulanlar, kararlar, takip yöntemi". Çıktılarda tablo olarak yer alır; hiç eklenmezse varsayılan metin basılır.</p>`
          },
          {
            hedef: () => [bolumUst('Ay İçinde Yapılan Eğitimler')(), tablo('aylikEgitimTabloGovde')()].filter(Boolean),
            baslik: 'Ay içinde yapılan eğitimler',
            metin: `<p>Toplantı döneminde Eğitim modülünde kayıtlı eğitimler <b>otomatik</b> gelir. Buradan eklenemez; <b>Sil</b> yalnızca bu toplantının gündeminden kaldırır, eğitim kaydı yerinde kalır.</p>`
          },
          {
            hedef: () => Y.alan('ayIciFaaliyetAdi', 'ayIciFaaliyetAdet', 'ayIciFaaliyetAciklama'),
            hazirla: faaliyetFormAc,
            temizle: faaliyetFormKapat,
            baslik: 'Ay içi İSG çalışmaları',
            metin: `<p><b>+ Yeni Faaliyet</b>: saha denetimi, KKD uyarısı, yüklenici denetimi gibi faaliyetleri adetiyle girin (ör. "Saha Denetimi — 12").</p>`
          },
          {
            hedef: () => [bolumUst('Ay İçinde Tespit Edilen')(), bolumUst('Ay İçinde Kapatılan')()].filter(Boolean),
            baslik: 'Tespit edilen ve kapatılan uygunsuzluklar',
            metin: `<p>Toplantı döneminde Uygunsuzluk / DÖF modülünde tespit edilen ve kapatılan kayıtlar <b>otomatik</b> gelir. <b>Sil</b> yalnızca bu toplantıdan kaldırır; asıl kayıt Uygunsuzluk modülünde kalır.</p>`
          },
          {
            hedef: '#uygunsuzlukDegerlendirmeKutusu',
            baslik: 'Uygunsuzlukların değerlendirmesi',
            metin: `<p>Toplantının yılı içinde (toplantı tarihine kadar) açılan, kapatılan, hâlen açık uygunsuzluklar ve tamamlama oranı. Raporda ve PPTX'te de yer alır.</p>`
          },
          {
            hedef: () => { const d = el('yonetmelikMaddeleriKutusu'); return d && d.closest('details'); },
            hazirla: yasalAc,
            temizle: yasalKapat,
            baslik: 'İSG kurulları ile ilgili yasal düzenleme',
            metin: `<p>İSG Kurulları Hakkında Yönetmelik'in ilgili maddeleri (birebir metin). Kurul raporunun başında da yer alır.</p>`
          }
        ]
      }, DETAY),
      // ------------------------------------------------------------------
      Object.assign({
        id: 'imza', ikon: '✍️',
        baslik: 'İmza listesi ve katılımcılar',
        ozet: 'Katılımcı ekleme, kurul görevi, e-postalar, atama yazısı',
        adimlar: [
          {
            hedef: bolumUst('İmza Listesi'),
            baslik: 'İmza listesi araç çubuğu',
            metin: `<p><b>+ Katılımcı Ekle</b> tek kişi ekler. <b>Şablon İndir / İçe Aktar</b> listeyi Excel'den getirir; <b>Dışa Aktar</b> bir sonraki toplantıda yeniden kullanmak için Excel verir.</p>
              <p><b>E-postaları Yapıştır</b>: Outlook'tan kopyaladığınız "Ad Soyad &lt;adres&gt;" listesini yapıştırın; adlar katılımcılarla eşleşip e-postaları yazılır.</p>`
          },
          {
            hedef: () => Y.alan('imzaAdSoyad', 'imzaUnvan', 'imzaBirim', 'imzaKuruldakiGorev', 'imzaEposta'),
            hazirla: imzaFormAc,
            temizle: imzaFormKapat,
            baslik: 'Katılımcı bilgileri',
            metin: `<p><b>Kuruldaki Görevi</b>: Kurul Başkanı, Kurul Sekreteri, İSG uzmanı, işyeri hekimi, çalışan temsilcisi… Başkan ve sekreter buradan toplantı bilgilerine ve raporlara gelir.</p>
              <p>E-posta, toplantı daveti maili için kullanılır.</p>`
          },
          {
            hedef: () => { const k = el('imzaKatildiMi'); return k && k.closest('label'); },
            hazirla: imzaFormAc,
            temizle: imzaFormKapat,
            baslik: 'Katıldı',
            metin: `<p>Yeni katılımcı "katıldı" işaretli gelir. Listede ✓ / ✗ düğmesine tıklayarak katılımı form açmadan değiştirebilirsiniz; gelmeyenlere ✗ koymanız yeterli.</p>
              <p>Satırda ▲ ▼ ile sıralama, <b>Atama</b> (kişi için kurul atama yazısı, Word), <b>Düzenle</b> ve <b>Sil</b> var.</p>`
          }
        ]
      }, DETAY)
    ]
  });
})();
