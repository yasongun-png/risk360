// Saha Denetim — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// İki sayfa: index.html (konu bazlı denetimler) ve lokasyon.html (lokasyon
// bazlı saha kontrolü). Her konu sayfasını belirtir; hangi sayfadan
// başlatılırsa başlatılsın doğru sayfaya geçer.
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni Saha Denetimi", "Yeni
// Lokasyon Bazlı Kontrol" ve "Lokasyon Ekle" formlarını açar; adım değişince
// kapanır. Konu bazlı denetimin detay penceresi (seçimler anında kaydedilir)
// hiç açılmaz. Lokasyon kontrolü detayı yalnızca kayıtlı bir kontrol varsa
// en yenisi görüntülenerek gösterilir (hiçbir düğmesine basılmaz).

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const gorunur = e => e && e.offsetParent !== null ? e : null;

  // ---- index.html ----
  const yeniDenetimAc = () => { if (typeof yeniDenetimModalAc === 'function') yeniDenetimModalAc(); };
  const yeniDenetimKapat = () => { if (typeof yeniDenetimModalKapat === 'function') yeniDenetimModalKapat(); };

  // ---- lokasyon.html ----
  const ldSekme = ad => () => { if (typeof _ldSekmeSec === 'function') { if (ad === 'denetimler' && typeof _ldAktifDenetimId !== 'undefined' && _ldAktifDenetimId && typeof _ldDetayKapat === 'function') _ldDetayKapat(); _ldSekmeSec(ad); } };
  const ldKontrolAc = () => { ldSekme('denetimler')(); if (typeof _ldDenetimModalAc === 'function') _ldDenetimModalAc(null); };
  const ldKontrolKapat = () => { if (typeof _ldModalKapat === 'function') _ldModalKapat('ldDenetimModal'); };
  const ldLokasyonAc = () => { ldSekme('lokasyonlar')(); if (typeof _ldLokasyonModalAc === 'function') _ldLokasyonModalAc(null); };
  const ldLokasyonKapat = () => { if (typeof _ldModalKapat === 'function') _ldModalKapat('ldLokasyonModal'); };
  const ldEnYeniKontrol = () => (typeof ldDenetimleriGetir === 'function' ? ldDenetimleriGetir() : [])
    .slice().sort((a, b) => String(b.tarih || '').localeCompare(String(a.tarih || '')))[0] || null;
  const ldDetayGoster = () => { const d = ldEnYeniKontrol(); if (d && typeof _ldDetayAc === 'function') _ldDetayAc(d.id); else ldSekme('denetimler')(); };
  const ldDetayBirak = () => { if (typeof _ldAktifDenetimId !== 'undefined' && _ldAktifDenetimId && typeof _ldDetayKapat === 'function') _ldDetayKapat(); };
  const detayVarsa = fn => () => (typeof _ldAktifDenetimId !== 'undefined' && _ldAktifDenetimId) ? fn() : (el('ldYeniDenetimBtn') || null);
  const yoksaNot = '<div class="rhb-ipucu">Kayıtlı kontrol varsa rehber en yenisini yalnızca görüntülemek için açar; hiç kontrol yoksa bu adımlarda "+ Yeni Kontrol" düğmesi gösterilir.</div>';

  rehberKaydet({
    modul: 'saha-denetim',
    baslik: 'Saha Denetim',
    konular: [
      // ==================================================================
      {
        id: 'genel', ikon: '🧭', sayfa: 'index',
        baslik: 'Modüle genel bakış',
        ozet: 'Konu bazlı denetim, lokasyon bazlı kontrol, JSA',
        adimlar: [
          {
            baslik: 'Saha Denetim modülüne hoş geldiniz',
            metin: `<p>Sahada kontrol listesiyle denetim yapar, uygun olmayan maddeleri Uygunsuzluk / DÖF'e (lokasyon kontrolünde ayrıca Risk Değerlendirmesi'ne) aktarırsınız. İki çalışma şekli vardır:</p>
              <ul>
                <li><b>Konu bazlı denetim</b> (bu sayfa): seçilen konunun (ör. yangın güvenliği, KKD kullanımı, tertip düzen, göz duşu) standart kontrol listesiyle tek seferlik denetim ve 100 üzerinden puan.</li>
                <li><b>🏢 Lokasyon bazlı kontrol</b>: bölüm/kat bazında, lokasyon barkodu okutarak yapılan kapsamlı saha kontrolü; Word rapor ve kaşe/imza.</li>
              </ul>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => document.querySelector('.icerik .arac-cubugu > div:last-child'),
            baslik: 'Araç çubuğu',
            metin: `<p><b>Dışa Aktar</b> (Excel) ve <b>Listeyi Yazdır</b> filtrelenmiş listeyi verir.</p>
              <p><b>🏢 Lokasyon Bazlı Kontrol</b> lokasyon sayfasını, <b>🪜 İş Güvenliği Analizi (JSA)</b> görev bazlı JSA modülünü açar. <b>+ Yeni Denetim</b> konu bazlı denetim başlatır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'konu', ikon: '📋', sayfa: 'index',
        baslik: 'Konu bazlı denetim',
        ozet: 'Yeni denetim, kontrol listesi, puan, uygunsuzluğa aktarma',
        adimlar: [
          {
            hedef: () => Y.alan('yeniDenetimTuru', 'yeniDenetimTarih', 'yeniDenetimDenetci', 'yeniDenetimBolum', 'yeniDenetimLokasyon'),
            hazirla: yeniDenetimAc,
            temizle: yeniDenetimKapat,
            baslik: 'Yeni saha denetimi',
            metin: `<p><b>Denetim konusu</b>nu seçin; o konunun standart kontrol listesi otomatik yüklenir. Tarih, denetçi ve bölüm zorunlu, lokasyon isteğe bağlıdır.</p>
              <p><b>Denetimi Başlat</b> ile kayıt açılır ve doğrudan kontrol listesi penceresi gelir.</p>`
          },
          {
            hedef: () => el('denetimTabloGovde') && el('denetimTabloGovde').closest('table'),
            baslik: 'Kontrol listesini doldurma',
            metin: `<p>Satırdaki <b>Doldur</b> (tamamlananlarda <b>Görüntüle</b>) kontrol listesini açar. Her madde için <b>Uygun / Uygun Değil / Uygulanamaz</b> seçip not yazın; seçimler anında kaydedilir.</p>
              <ul>
                <li><b>Puan</b>: yalnızca Uygun ve Uygun Değil cevaplanan maddeler üzerinden 100'lük; Uygulanamaz ve boş maddeler hesaba girmez.</li>
                <li>Uygun Değil maddede <b>Uygunsuzluğa Aktar</b> çıkar: sorumlu, termin ve risk seviyesiyle Uygunsuzluk / DÖF kaydı açılır ("✔ Aktarıldı").</li>
                <li>İmzalı raporun taranmış halini pencerenin altından yükleyebilirsiniz.</li>
                <li><b>Denetimi Tamamla</b> durumu "Tamamlandı" yapar.</li>
              </ul>`
          },
          {
            hedef: () => [el('denetimTuruFiltre'), el('denetimDurumFiltre'), el('denetimAramaKutusu')].filter(Boolean),
            baslik: 'Filtreler',
            metin: `<p>Konuya, duruma (devam ediyor / tamamlandı) göre süzün; denetim no, bölüm ya da denetçiye göre arayın. Satırdaki <b>Yazdır</b> tek denetimin raporunu yazdırır.</p>`
          }
        ]
      },
      // ==================================================================
      {
        id: 'lokasyonlar', ikon: '🏷', sayfa: 'lokasyon',
        baslik: 'Lokasyonlar ve barkodlar',
        ozet: 'Bölüm/kat tanımlama, soru seçimi, ekipman, barkod etiketi',
        adimlar: [
          {
            hedef: '#ldSekmeler',
            hazirla: ldSekme('lokasyonlar'),
            baslik: 'Lokasyon bazlı kontrol sayfası',
            metin: `<p>Önce <b>Lokasyonlar ve Barkodlar</b> sekmesinde kontrol edilecek her bölüm/katı (ör. "Can-An Ambarı — Zemin Kat") tanımlarsınız; sonra <b>Kontroller</b> sekmesinde sahaya çıkıp lokasyon lokasyon kontrol edersiniz.</p>`
          },
          {
            hedef: () => document.querySelector('#ldLokasyonBolumu .arac-cubugu'),
            hazirla: ldSekme('lokasyonlar'),
            baslik: 'Lokasyon araç çubuğu',
            metin: `<ul>
                <li><b>📥 Soru Bankası Yükle</b>: kendi kontrol sorularınızı Excel'den (Tesis/Bölüm, Alt başlık, Kontrol sorusu, Tür) yükler.</li>
                <li><b>✨ Soruları Lokasyonlara Göre Öner</b>: işaretli (yoksa tüm) lokasyonlar için ad ve ekipmanlara göre soru listesi önerir; "Bunu da ekleyelim mi?" sorularını Evet ile eklersiniz.</li>
                <li><b>📋 Kontrol Formu (Excel)</b>: sahada kâğıtta doldurmak için boş form.</li>
                <li><b>🏷 Barkod Etiketleri (PDF)</b>: lokasyon girişlerine asılacak QR etiketleri.</li>
              </ul>`
          },
          {
            hedef: () => Y.alan('ldLBolum', 'ldLLokasyon', 'ldLAciklama'),
            hazirla: ldLokasyonAc,
            temizle: ldLokasyonKapat,
            baslik: 'Lokasyon ekle',
            metin: `<p><b>Bölüm</b> Firma Yönetimi'ndeki bölüm listesinden seçilir. <b>Lokasyon / Kat</b> yazılır; "Aynı bölüme birden çok lokasyon ekle" ile her satıra bir kat yazarak toplu ekleyebilirsiniz.</p>
              <div class="rhb-ipucu">Bölüm ve lokasyon adlarını Acil Durum ekipmanlarındaki adlarla aynı yazarsanız o lokasyondaki ekipmanlar otomatik eşleşir.</div>`
          },
          {
            hedef: () => [el('ldLOnerBtn'), el('ldLKategoriler')].filter(Boolean),
            hazirla: ldLokasyonAc,
            temizle: ldLokasyonKapat,
            baslik: 'Sorulacak maddeler',
            metin: `<p>Kategorileri açıp bu lokasyonda sorulacak maddeleri tek tek seçin; kontrolde yalnız seçilenler sorulur. <b>✨ Lokasyona göre soruları öner</b> bölüm, lokasyon ve açıklamaya göre az ve öz bir liste seçer.</p>`
          },
          {
            hedef: () => [el('ldLEkipmanBilgi'), el('ldLEkipmanAra'), el('ldLEkipmanSecim')].filter(Boolean),
            hazirla: ldLokasyonAc,
            temizle: ldLokasyonKapat,
            baslik: 'Acil durum ekipmanları',
            metin: `<p>Bu lokasyondaki yangın tüpü, dolap gibi Acil Durum ekipmanlarını işaretleyin. Kontrolde bu ekipmanların soruları da sorulur ve sonuç <b>Acil Durum modülüne yazılır</b>; son kontrol durumları rapora girer.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kontrol', ikon: '🏢', sayfa: 'lokasyon',
        baslik: 'Lokasyon bazlı kontrol yapma',
        ozet: 'Yeni kontrol, barkod okutma, cevaplar, bulgular',
        adimlar: [
          {
            hedef: () => Y.alan('ldDBaslik', 'ldDTarih', 'ldDBitis', 'ldDDenetciler', 'ldDEslik', 'ldDKapsam'),
            hazirla: ldKontrolAc,
            temizle: ldKontrolKapat,
            baslik: 'Yeni kontrol',
            metin: `<p><b>Kontroller</b> sekmesinde <b>+ Yeni Kontrol</b> bu formu açar. Kontrol birden çok gün sürerse bitiş tarihini girin. Kontrol eden(ler), eşlik edenler ve kapsam Word raporunun başına yazılır.</p>
              <p><b>📋 Boş Kontrol Formu (Excel)</b> tüm kategorilerdeki maddelerle boş form verir.</p>`
          },
          {
            hedef: detayVarsa(() => gorunur(document.querySelector('#ldDenetimDetayBolumu .ld-ust-eylemler'))),
            hazirla: ldDetayGoster,
            temizle: ldDetayBirak,
            baslik: 'Lokasyonları kontrole ekleme',
            metin: `<p>Kontrolü açınca üstte işlemler çıkar:</p>
              <ul>
                <li><b>📷 Lokasyon Barkodu Okut</b>: lokasyon girişindeki etiketi telefon kamerasıyla okutun ya da kodunu yazın; o lokasyonun soruları açılır. (Etiketteki QR doğrudan bu sayfayı açar.)</li>
                <li><b>+ Listeden Lokasyon Ekle</b>: barkodsuz ekleme.</li>
                <li><b>📥 Doldurulmuş Formu Yükle</b>: sahada Excel'de doldurulan formu bu kontrole aktarır.</li>
              </ul>
              ${yoksaNot}`
          },
          {
            hedef: detayVarsa(() => gorunur(el('ldZiyaretler')) && el('ldZiyaretler').children.length ? el('ldZiyaretler') : gorunur(el('ldZiyaretBos'))),
            hazirla: ldDetayGoster,
            temizle: ldDetayBirak,
            baslik: 'Maddeleri cevaplama',
            metin: `<p>Her lokasyon bir karttır; başlığa tıklayınca maddeler açılır. Her madde için <b>Evet / Hayır / Uygulanamaz / Gözlemlenemedi</b> seçin; <b>Kalanlar Evet</b> kategorideki boş maddeleri tek tıkla işaretler. Her maddeye en çok 3 fotoğraf eklenebilir.</p>
              <ul>
                <li>Uygun olmayan maddede <b>tespit, önerilen önlem, risk seviyesi</b> ve fotoğraf girilir; <b>↪ Uygunsuzluğa Aktar</b> ve <b>⚠ Riske Aktar</b> düğmeleri çıkar.</li>
                <li><b>☰ Maddeleri Düzenle</b> lokasyonun sorularını değiştirir; <b>+ Listede Olmayan Tespit</b> serbest bulgu ekler.</li>
                <li>Her lokasyona ayrıca not yazılabilir; rapora girer.</li>
              </ul>`
          },
          {
            hedef: detayVarsa(() => gorunur(el('ldDetayIstat'))),
            hazirla: ldDetayGoster,
            temizle: ldDetayBirak,
            baslik: 'Kontrol istatistikleri',
            metin: `<p>Lokasyon sayısı, değerlendirilen madde, uygun / uygun değil sayıları, <b>uygunluk oranı</b> ve uygunsuzluğa aktarılan bulgu sayısı. Liste ekranındaki "Uygunluk" sütunu da bu oranı gösterir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'rapor', ikon: '📄', sayfa: 'lokasyon',
        baslik: 'Rapor, imza ve kapanış',
        ozet: 'Word raporu, kaşe/imza, toplu aktarma, tamamlama',
        adimlar: [
          {
            hedef: detayVarsa(() => [el('ldWordRaporBtn'), el('ldImzaBtn'), el('ldTopluAktarBtn'), el('ldDenetimDuzenleBtn'), el('ldTamamlaBtn')].map(gorunur).filter(Boolean)),
            hazirla: ldDetayGoster,
            temizle: ldDetayBirak,
            baslik: 'Rapor ve kapanış düğmeleri',
            metin: `<ul>
                <li><b>📄 Word Raporu</b>: lokasyon lokasyon bulgular, fotoğraflar, ekipman durumları, EK-1 kontrol listesi ve imza bölümüyle rapor.</li>
                <li><b>✍️ Kaşe / İmza</b>: raporun imza bölümü için rol rol dijital imza (imzalanınca ✓).</li>
                <li><b>↪ Bulguları Uygunsuzluğa Aktar</b>: aktarılmamış tüm bulguları tek seferde aktarır.</li>
                <li><b>✎ Kontrol Bilgileri</b>: tarih, kontrol eden, kapsam düzeltme.</li>
                <li><b>✓ Kontrolü Tamamla</b>: kontrolü kilitler; gerekirse "Yeniden Aç" ile açılır.</li>
              </ul>`
          },
          {
            hedef: detayVarsa(() => { const g = gorunur(el('ldGenelDegerlendirme')); return g ? [g, el('ldBelgeAlani')].filter(Boolean) : null; }),
            hazirla: ldDetayGoster,
            temizle: ldDetayBirak,
            baslik: 'Genel değerlendirme ve imzalı rapor',
            metin: `<p><b>Genel Değerlendirme ve Sonuç</b> Word raporunun sonuç bölümüne girer: öne çıkan riskler ve öncelikli önlemler.</p>
              <p>İmzalanan raporun taranmış halini altından yükleyin.</p>`
          },
          {
            hedef: () => el('ldDenetimGovde') && el('ldDenetimGovde').closest('table'),
            hazirla: () => { ldDetayBirak(); ldSekme('denetimler')(); },
            baslik: 'Kontrol listesi',
            metin: `<p>Tüm lokasyon kontrolleri: tarih, kontrol eden, lokasyon ve bulgu sayısı, uygunluk oranı ve durum. Satırda <b>Aç / Görüntüle</b>, <b>Word</b> ve <b>Sil</b> var; silinen kontrolden aktarılmış uygunsuzluk ve risk kayıtları kendi modüllerinde kalır.</p>`
          }
        ]
      }
    ]
  });
})();
