// ÇSGB Denetimi Takibi (uygunsuzluk/csgb.html) ve Konu Toplantıları
// (kurul/konu-toplanti.html) — "📘 Nasıl Kullanılır" rehber içeriği (bkz.
// core/rehber.js). İki sayfa aynı csgb-ui.js'i kullanır; metinler
// CSGB_KONU_MODU'na göre değişir.
//
// Rehber hiçbir kayıt yapmaz: denetim listesini ve (varsa) ilk denetimin
// detayını görüntüler, boş "Yeni denetim", "Yeni madde" ve "Yeni takip
// toplantısı" pencerelerini açıp kapatır. Kaydet, Sil, Ayır, rapor/tutanak
// üretme ve içe aktarma düğmelerine dokunmaz.

(function () {
  const KONU = typeof CSGB_KONU_MODU !== 'undefined' && CSGB_KONU_MODU;
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const acikMi = id => { const k = el(id); return !!(k && k.classList.contains('acik')); };

  // Rehber başındaki görünüm (ÇSGB sayfasında liste ya da açık denetim).
  let _bas;
  const kaydetBaslangic = () => { if (_bas === undefined) _bas = _csgbAcikDenetimId; };
  const listeyeGec = () => { kaydetBaslangic(); if (!KONU && _csgbAcikDenetimId) { _csgbAcikDenetimId = null; csgbCiz(); } };
  const detayaGec = () => {
    kaydetBaslangic();
    if (_csgbAcikDenetimId && csgbDenetimGetir(_csgbAcikDenetimId)) return;
    if (KONU) return;
    const d = (typeof csgbDenetimleriniGetir === 'function' ? csgbDenetimleriniGetir() : [])[0];
    if (d) { _csgbAcikDenetimId = d.id; csgbCiz(); }
  };
  const geriDon = () => {
    if (_bas === undefined) return;
    const b = _bas; _bas = undefined;
    if (KONU || _csgbAcikDenetimId === b) return;
    _csgbAcikDenetimId = b; csgbCiz();
  };
  const detayVar = () => !!(_csgbAcikDenetimId && el('csgbMaddeEkleBtn'));
  const yokNotu = KONU
    ? '<div class="rhb-ipucu">Bu sayfada açık bir toplantı yok; önce Toplantı Yönetimi\'nden bir konu toplantısı seçin ya da oluşturun.</div>'
    : '<div class="rhb-ipucu">Henüz ÇSGB denetimi olmadığı için bu bölüm gösterilemiyor; önce <b>+ Yeni ÇSGB Denetimi</b> ile bir denetim ekleyin.</div>';
  const not = () => detayVar() ? '' : yokNotu;
  const tabloBasligi = metin => Array.from(document.querySelectorAll('#csgbKutusu .card-title')).find(c => c.textContent.includes(metin)) || null;
  const sonrakiTablo = baslik => { const b = baslik && baslik.nextElementSibling; return b && b.classList.contains('tablo-scroll') ? b : null; };

  const maddeAc = () => { detayaGec(); if (detayVar()) csgbMaddeModalAc(null); };
  const maddeKapat = () => { if (acikMi('maddeKatmani')) csgbMaddeModalKapat(); geriDon(); };
  const toplantiAc = () => { detayaGec(); if (detayVar()) csgbToplantiModalAc(null); };
  const toplantiKapat = () => { if (acikMi('csgbToplantiKatmani')) csgbToplantiModalKapat(); geriDon(); };

  const adlar = KONU
    ? { kayit: 'toplantı', kayitlar: 'Konu toplantısı', madde: 'konu', maddeler: 'Konular' }
    : { kayit: 'denetim', kayitlar: 'ÇSGB denetimi', madde: 'madde', maddeler: 'Denetim maddeleri' };

  const genelAdimlar = KONU ? [
    {
      baslik: 'Konu toplantıları',
      metin: `<p>Belirli bir konuyu (ör. yangın güvenliği, bir projenin İSG işleri) düzenli toplantılarla takip etmek için. Her toplantı sayfası kendi <b>konu listesini</b>, takip toplantılarını, katılımcılarını ve tutanaklarını tutar.</p>
        <p>Üstteki sekmelerden diğer konu toplantılarına, Kurul ve ÇSGB denetimlerine geçebilirsiniz.</p>`
    }
  ] : [
    {
      baslik: 'ÇSGB denetimi takibi',
      metin: `<p>Bakanlık iş müfettişlerinin denetim raporundaki maddeleri tek tek takip etmek için. Her denetimin künyesi (rapor no, tebliğ tarihi, verilen süre, son giderme tarihi), maddeleri, kanıtları ve takip toplantıları burada tutulur.</p>
        <p>Takip raporu (Word/Excel), toplantı tutanağı ve sunum (PPTX) buradan üretilir.</p>`
    },
    {
      hedef: () => el('csgbKutusu'),
      hazirla: listeyeGec,
      temizle: geriDon,
      baslik: 'Denetim kartları',
      metin: `<p>Her denetim bir kart: rapor tarihi, son giderme tarihi ve <b>kalan gün</b>, tamamlanan madde sayısı ve ilerleme yüzdesi, açık ve gecikmiş madde sayısı, sonraki toplantı tarihi.</p>
        <p><b>Aç</b> denetimin detayına girer; <b>Düzenle</b> künyeyi değiştirir.</p>`
    },
    {
      hedef: () => acikMi('csgbKatmani') ? el('csgbKatmani').querySelector('.modal-kutu') : null,
      hazirla: () => { listeyeGec(); csgbDenetimModalAc(null); },
      temizle: () => { if (acikMi('csgbKatmani')) csgbDenetimModalKapat(); geriDon(); },
      baslik: 'Yeni ÇSGB denetimi',
      metin: `<p>Rapordaki künyeyi girin: rapor no ve tarihi, denetim tarihi ve türü, müfettişler, <b>tebliğ tarihi</b> ve <b>verilen süre</b>. Son giderme tarihi süreden hesaplanır; yeni maddelerin termini varsayılan olarak bu tarih olur.</p>
        <p>Bakanlığa bildirim tarihini, eksiklikler giderilip yazı gönderildiğinde doldurun.</p>`
    }
  ];

  rehberKaydet({
    modul: KONU ? 'konu-toplanti' : 'csgb',
    baslik: KONU ? 'Konu Toplantıları' : 'ÇSGB Denetimi Takibi',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Genel bakış',
        ozet: KONU ? 'Konu toplantısı nedir' : 'Denetim kartları, yeni denetim',
        adimlar: genelAdimlar
      },
      // ------------------------------------------------------------------
      {
        id: 'detay', ikon: '📋',
        baslik: KONU ? 'Toplantı sayfası' : 'Denetim detayı',
        ozet: 'Künye, raporlar, özet, ' + adlar.maddeler.toLowerCase(),
        adimlar: [
          {
            hedef: () => detayVar() ? [el('csgbDenetimDuzenleBtn'), el('csgbRaporWordBtn'), el('csgbRaporExcelBtn'), el('csgbPptxBtn')].filter(Boolean) : null,
            hazirla: detayaGec,
            temizle: geriDon,
            baslik: 'Künye ve raporlar',
            get metin() {
              return `<p>Üstte ${KONU ? 'toplantının açıklaması' : 'denetimin künyesi ve son giderme tarihine kalan gün'}. Sağdaki düğmeler:</p>
                <ul><li><b>Takip Raporu (Word)</b>: madde tablosu; isterseniz sonuna tam metinler ve kanıt fotoğrafları ek olarak gelir.</li>
                <li><b>Takip Raporu (Excel)</b>: biçimli rapor, özet ve toplantılar sayfasıyla.</li>
                <li><b>Toplantı Sunumu (PPTX)</b>: son takip toplantısının sunumu.</li></ul>${not()}`;
            }
          },
          {
            hedef: () => detayVar() ? document.querySelector('#csgbKutusu .istatistik-grid') : null,
            hazirla: detayaGec,
            temizle: geriDon,
            baslik: 'Özet',
            get metin() {
              return `<p>Toplam, tamamlanan, açık ve <b>gecikmiş</b> ${adlar.madde} sayısı, genel ilerleme yüzdesi ve yapılan toplantı sayısı. İlerleme, her ${adlar.madde}nin yüzdesinden hesaplanır.</p>${not()}`;
            }
          },
          {
            hedef: () => detayVar() ? [tabloBasligi(adlar.maddeler.split(' ')[0]) || el('csgbMaddeEkleBtn').closest('.card-title'), sonrakiTablo(el('csgbMaddeEkleBtn').closest('.card-title'))].filter(Boolean) : null,
            hazirla: detayaGec,
            temizle: geriDon,
            baslik: adlar.maddeler,
            get metin() {
              return `<p>Her satırda no, konu, ${KONU ? 'açıklama' : 'raporun madde metni'} (<b>▼ Tam metin</b> ile ${KONU ? 'ayrıntı' : 'tavsiye edilen önlemler ve mevzuat'}), tarih sırasıyla toplantı notları, kanıtlar, termin, sorumlu ve durum/yüzde.</p>
                <p>Arama ve <b>Açık / Gecikmiş / Tamamlanan</b> süzgeci var. ${KONU ? 'Konuları' : 'Rapordaki maddeleri'} <b>Şablon İndir</b> → <b>İçe Aktar (Excel)</b> ile toplu girebilirsiniz; aynı No'lu satır güncellenir.</p>
                <p>Satırdaki <b>📝 Plana Ekle</b> maddeyi İş Planım'a hatırlatma olarak ekler.</p>${not()}`;
            }
          },
          {
            hedef: () => acikMi('maddeKatmani') ? Y.alan('mdNo', 'mdKonu', 'mdTanim', 'mdTedbir', 'mdMevzuat') : null,
            hazirla: maddeAc,
            temizle: maddeKapat,
            baslik: KONU ? 'Yeni konu' : 'Yeni madde',
            get metin() {
              return `<p><b>+ Madde Ekle</b>: ${KONU ? 'konu no, başlık, açıklama, önerilen çalışmalar ve varsa mevzuat' : 'rapordaki madde no, kısa konu, tespit metni, tavsiye edilen önlemler ve mevzuat dayanağı'}.</p>${not()}`;
            }
          },
          {
            hedef: () => acikMi('maddeKatmani') ? Y.alan('sorumlu', 'mdTermin', 'mdDurum', 'mdYuzde').concat([el('mdKanitDosyaSecBtn')].filter(Boolean)) : null,
            hazirla: maddeAc,
            temizle: maddeKapat,
            baslik: 'Sorumlu, termin, durum, kanıt',
            get metin() {
              return `<p>Sorumlu bölümü düğmelerden seçin ya da yazın. Durum ve <b>tamamlanma yüzdesi</b> ilerlemeyi belirler; Kapalı yapılınca kapanış tarihi ve açıklaması girilir.</p>
                <p><b>📎 Dosya Ekle</b> / <b>📷 Fotoğraf Çek</b> ile kanıt (PDF, fotoğraf) eklenir; raporun ekinde görünür.</p>
                <div class="rhb-ipucu">Birden fazla bölümü kapsayan bir maddeyi düzenlerken <b>Bölümlere Ayır</b> ile 24-1, 24-2 gibi ayrı takip edilen parçalara bölebilirsiniz.</div>${not()}`;
            }
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'toplanti', ikon: '🗓️',
        baslik: 'Takip toplantıları',
        ozet: 'Katılımcılar, notlar, tutanak',
        adimlar: [
          {
            hedef: () => detayVar() ? [el('csgbYeniToplantiBtn').closest('.card-title'), sonrakiTablo(el('csgbYeniToplantiBtn').closest('.card-title'))].filter(Boolean) : null,
            hazirla: detayaGec,
            temizle: geriDon,
            baslik: 'Toplantı listesi',
            get metin() {
              return `<p>Yapılan takip toplantıları sırayla numaralanır. Her satırda <b>Tutanak (Word)</b>, ikinci toplantıdan itibaren <b>Tutanak + Önceki Notlar</b> (her maddede eski toplantıların notları da tarihleriyle) ve <b>Sunum (PPTX)</b> üretilir.</p>
                <p><b>👥 Katılımcı Listesi</b> sabit katılımcıları tutar; her yeni toplantı bu listeyle açılır. Outlook alıcı listesini yapıştırarak ya da Toplantı Yönetimi'nden alarak doldurabilirsiniz.</p>${not()}`;
            }
          },
          {
            hedef: () => acikMi('csgbToplantiKatmani') ? Y.alan('csgbTopTarih', 'csgbTopSonraki', 'csgbTopYer').concat([el('csgbTopKatilimciOzet'), el('csgbTopKatilimciDetay')].filter(e => e && e.style.display !== 'none')) : null,
            hazirla: toplantiAc,
            temizle: toplantiKapat,
            baslik: 'Yeni takip toplantısı',
            get metin() {
              return `<p>Tarih, sonraki toplantı tarihi ve yer (bir önceki toplantıdan gelir). Katılımcılar sabit listeyle dolu gelir; yalnız bu toplantı için değiştirmek isterseniz <b>Bu toplantı için değiştir</b>.</p>${not()}`;
            }
          },
          {
            hedef: () => { if (!acikMi('csgbToplantiKatmani')) return null; const g = el('csgbTopMaddeGovde'); return [g && g.closest('table'), el('csgbTopNotExcelBtn')].filter(Boolean); },
            hazirla: toplantiAc,
            temizle: toplantiKapat,
            baslik: 'Madde notları',
            get metin() {
              return `<p>Açık her ${adlar.madde} için görüşülen/yapılan çalışmayı yazın; aynı satırda durum, yüzde, termin ve sorumlu da güncellenir. Kaydedince notlar ${adlar.madde}nin "Toplantı Notları" sütununa tarihiyle eklenir.</p>
                <p>Tamamlanmış maddeleri de görmek için kutuyu işaretleyin. Notları Excel'de hazırladıysanız <b>Notları Excel'den Al</b> boş notları doldurur.</p>${not()}`;
            }
          }
        ]
      }
    ]
  });
})();
