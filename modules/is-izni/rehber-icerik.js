// İş İzinleri — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni İş İzni Talebi" ve boş
// "Yeni İş İzni" formlarını ve (kayda bağlanmadan) onay imzası penceresini
// açar; adım değişince kapanır. Formu Tamamla, Düzenle, Form (PDF), onay,
// Reddet, Aktifleştir, Kapat, Durdur, Sil ve Dışa Aktar tıklanmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const formBaslik = metin => Array.from(document.querySelectorAll('#izinForm .form-bolum-baslik')).find(d => d.textContent.trim().startsWith(metin)) || null;
  const sekme = ad => () => { if (typeof _izGorunum !== 'undefined' && _izGorunum !== ad && typeof izGorunumDegistir === 'function') izGorunumDegistir(ad); };

  const talepAc = () => { sekme('izinler')(); if (typeof izinTalepModalAc === 'function') izinTalepModalAc(); };
  const talepKapat = () => { if (typeof izinTalepModalKapat === 'function') izinTalepModalKapat(); };
  const formAc = () => { sekme('izinler')(); if (typeof izinModalAc === 'function') izinModalAc(null); };
  const formKapat = () => { if (typeof izinModalKapat === 'function') izinModalKapat(); };
  const imzaAc = () => { if (typeof _onayImzaModalAc === 'function') _onayImzaModalAc(null, 'isg'); };
  const imzaKapat = () => { if (typeof _onayImzaModalKapat === 'function') _onayImzaModalKapat(); };

  rehberKaydet({
    modul: 'is-izni',
    baslik: 'İş İzinleri',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış ve izin akışı',
        ozet: 'Talep → Formu Tamamla → Onay → Aktif → Kapat',
        adimlar: [
          {
            baslik: 'İş İzinleri modülüne hoş geldiniz',
            metin: `<p>Sıcak çalışma, kapalı alan, yüksekte çalışma, elektrik, kazı, kaldırma, kimyasal, basınçlı hat, bakım/mekanik ve genel iş izinlerini dijital imzalarla yönetirsiniz.</p>
              <p><b>İzin akışı:</b></p>
              <ol>
                <li><b>Yeni Talep</b> → izin <b>Taslak</b> olarak açılır.</li>
                <li><b>Formu Tamamla</b> (talep eden imzalar) → <b>Onay Bekliyor</b>.</li>
                <li><b>🔧 Bakım Onayı</b> (isteğe bağlı imza) ve <b>🛡️ İSG Onayı</b> → <b>Onaylandı</b>.</li>
                <li><b>Aktifleştir</b> → iş başlar (<b>Aktif</b>).</li>
                <li><b>Kapat</b> (iş bitti) ya da <b>Durdur</b>.</li>
              </ol>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => document.querySelector('.sekme-cubugu'),
            hazirla: sekme('izinler'),
            baslik: 'Sekmeler',
            metin: `<p><b>İzinler</b>: tüm iş izinlerinin listesi ve işlemleri. <b>Özet</b>: açık, onay bekleyen, süresi geçen izinler ve uyarı listeleri.</p>
              <div class="rhb-ipucu">Sahada telefonla kullanmak için iş izni barkodları <b>Firma Yönetimi</b>'nden alınır: sorumlu bölüm (tüm adımlar), bakımcı (yalnızca yeni talep) ve İSG (yalnızca İSG imzası) için ayrı barkod vardır. Barkoddan ve bilgisayardan yapılan girişler aynı kayda düşer.</div>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'talep', ikon: '➕',
        baslik: 'Yeni iş izni talebi',
        ozet: 'İşe başlamadan önce asgari bilgilerle talep açma',
        adimlar: [
          {
            hedef: '#yeniIzinBtn',
            hazirla: sekme('izinler'),
            baslik: '+ Yeni İzin',
            metin: `<p>İşe başlamadan önce talep açılır. Bu ilk adımda yalnızca asgari bilgiler istenir; kalan her şey "Formu Tamamla" ile doldurulur.</p>`
          },
          {
            hedef: () => Y.alan('itTuru', 'itIsTanimi', 'itBolum', 'itTalepEden'),
            hazirla: talepAc,
            temizle: talepKapat,
            baslik: 'Talep formu',
            metin: `<p><b>İş izni türü</b>, <b>iş tanımı</b>, <b>bölüm / lokasyon</b> ve <b>talep eden</b> zorunludur.</p>
              <p><b>Talebi Oluştur</b> ile izin numarası verilir, kayıt <b>Taslak</b> olarak listeye düşer ve bakım personeline bildirim gider.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'form', ikon: '📝',
        baslik: 'Formu tamamlama',
        ozet: 'Kişiler, KKD, süre, kontrol maddeleri, gaz ölçümü, LOTO, imza',
        adimlar: [
          {
            hedef: () => Y.alan('izTuru', 'izRiskSeviyesi', 'izIsTanimi', 'izAciklama'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Tür, risk seviyesi ve iş tanımı',
            metin: `<p>Taslak izinde satırdaki <b>Formu Tamamla</b> bu formu açar (onaydan sonra <b>Düzenle</b>).</p>
              <p><b>Risk seviyesi</b> Düşük / Orta / Yüksek / Kritik. Yüksek ve kritik açık izinler Özet'te ayrıca sayılır.</p>
              <div class="rhb-ipucu">İzin türünü değiştirmek kontrol maddelerini o türün listesiyle yeniler (işaretliyse önce sorulur).</div>`
          },
          {
            hedef: () => Y.alan('izBolum', 'izLokasyon', 'izYuklenici', 'izTalepEden', 'izSahaSorumlusu', 'izCalisanlar'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Yer ve kişiler',
            metin: `<p>Bölüm, lokasyon / ekipman, talep eden ve <b>saha sorumlusu</b> zorunludur. İşi yüklenici yapıyorsa firmasını yazın.</p>
              <p>Çalışanları <b>;</b> ile ayırarak yazın (ör. "Ali Yılmaz; Veli Kaya").</p>`
          },
          {
            hedef: () => [el('izKkdGrid')].concat(Y.alan('izBaslangic', 'izBitis')).filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Gerekli KKD ve süre',
            metin: `<p>Gerekli KKD'leri simgelerine tıklayarak seçin.</p>
              <p>Başlangıç ve bitiş zorunludur. <b>Tek iş izni en fazla 24 saat</b> olabilir; daha uzun işler için yeni izin açılır. Bitiş saati geçen aktif izin <b>Süresi Geçti</b> olur.</p>`
          },
          {
            hedef: () => [formBaslik('Kontrol Maddeleri'), el('kontrolListesi')].filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Kontrol maddeleri',
            metin: `<p>İzin türüne göre hazır kontrol listesi gelir; maddeler <b>Yapıldı / Uygun</b> seçili başlar. Uymayanı <b>Kontrol Edilmedi</b>, ilgisiz olanı <b>İlgili Değil</b> yapın, gerekirse not yazın.</p>
              <p>Listedeki <b>%</b> değeri bu maddelerin tamamlanma oranıdır; %80'in altındaki açık izinler Özet'te uyarı olarak çıkar.</p>`
          },
          {
            hedef: () => [formBaslik('Gaz Ölçümü')].concat(Y.alan('izOksijen', 'izLel', 'izToksik', 'izOlcumZamani', 'izOlcenKisi')).filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Gaz ölçümü',
            metin: `<p>Oksijen, LEL, toksik gaz, ölçüm zamanı ve ölçümü yapan.</p>
              <p><b>Kapalı Alan</b> izninde ölçüm zamanı zorunludur ve oksijen <b>%19,5 – %23,5</b> aralığında olmalıdır; değilse form kaydedilmez.</p>`
          },
          {
            hedef: () => [formBaslik('İzolasyon / LOTO'), el('izLotoGerekli') && el('izLotoGerekli').closest('label'), el('izLotoUygulandi') && el('izLotoUygulandi').closest('label')].concat(Y.alan('izEnerjiIzolasyonu', 'izKorlemeListesi')).filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'İzolasyon / LOTO',
            metin: `<p><b>Elektrik</b>, <b>Bakım / Mekanik</b> ve <b>Basınçlı Hat</b> izinlerinde LOTO değerlendirmesi zorunludur: "LOTO gerekli" ya da "LOTO uygulandı" işaretlenmeden kaydedilmez.</p>
              <p>Enerji izolasyonunun nasıl yapıldığını ve körlenen hatları yazın.</p>`
          },
          {
            hedef: () => [formBaslik('Onay / Durum'), el('izNotlar')].filter(Boolean),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'İmza, onay durumu ve notlar',
            metin: `<p><b>Formu Tamamla</b> modunda bu bölümün üstünde <b>talep eden imzası</b> alanı açılır; fare ya da parmakla imzalanmadan form tamamlanmaz. Tamamlanınca izin <b>Onay Bekliyor</b> olur ve İSG'ye bildirim gider.</p>
              <p>Onay durumu ve durum buradan değiştirilemez; yalnızca listedeki onay / aktifleştir / kapat düğmeleriyle değişir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'onay', ikon: '✍️',
        baslik: 'Onay, aktifleştirme ve kapanış',
        ozet: 'Bakım / İSG imzası, reddetme, aktif, kapat, durdur, PDF formu',
        adimlar: [
          {
            hedef: () => el('izinTabloGovde') && el('izinTabloGovde').closest('table'),
            hazirla: sekme('izinler'),
            baslik: 'Listedeki işlemler',
            metin: `<p>Satırdaki düğmeler iznin aşamasına göre değişir:</p>
              <ul>
                <li><b>Taslak</b>: Formu Tamamla.</li>
                <li><b>Onay Bekliyor</b>: 🔧 Bakım Onayı, 🛡️ İSG Onayı, Reddet (sebep sorulur). ${IS_IZNI_GECIKME_ESIK_GUN}+ gündür bekleyen izinde yanıp sönen uyarı çıkar.</li>
                <li><b>Onaylandı</b>: Aktifleştir.</li>
                <li><b>Aktif</b>: Kapat (kapanış notu) ve Durdur.</li>
              </ul>
              <p><b>Form</b> her aşamada izin formunu imzalarıyla PDF olarak verir. <b>Sil</b> yalnızca yöneticiye görünür.</p>`
          },
          {
            hedef: () => { const k = el('onayImzaModalKatman'); return k && k.querySelector('.modal-kutu'); },
            hazirla: imzaAc,
            temizle: imzaKapat,
            baslik: 'Onay imzası',
            metin: `<p>Bakım ve İSG onayı tek tıkla değil, çizilmiş imzayla verilir. Onaylayan adı oturumdaki kullanıcıdan gelir ve değiştirilemez.</p>
              <ul>
                <li><b>İSG onayı</b> izni <b>Onaylandı</b>ya geçirir. Yöneticiler ve "İSG onayı verebilir" yetkisi olan kullanıcılar verebilir.</li>
                <li><b>Bakım onayı</b> kendi imza kutusunu doldurur ama izni tek başına onaylamaz.</li>
              </ul>
              <p>İmzalar PDF formunda görünür.</p>`
          },
          {
            hedef: () => [el('izinAramaKutusu'), el('turFiltre'), el('durumFiltre'), el('disaAktarBtn'), el('formAyarlariBtn')].filter(Boolean),
            hazirla: sekme('izinler'),
            baslik: 'Arama, filtre ve ayarlar',
            metin: `<p>İş tanımı, izin no, bölüm ya da lokasyona göre arayın; türe ve duruma göre süzün. <b>Dışa Aktar</b> listedekileri Excel'e verir.</p>
              <p><b>Form Ayarları</b>: PDF formunun başlığındaki doküman no, sürüm tarihi ve sürüm no.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ozet', ikon: '📊',
        baslik: 'Özet',
        ozet: 'Açık, bekleyen, geciken, süresi geçen ve kritik izinler',
        adimlar: [
          {
            hedef: () => { const k = el('izinOzetKutusu'); return k && k.querySelector('.istatistik-grid'); },
            hazirla: sekme('ozet'),
            temizle: sekme('izinler'),
            baslik: 'Özet sayıları',
            metin: `<p>Açık izinler, onay bekleyenler, ${IS_IZNI_GECIKME_ESIK_GUN}+ gündür onay bekleyenler (kırmızı), süresi geçenler ve açık yüksek/kritik riskli izinler.</p>`
          },
          {
            hedef: () => { const k = el('izinOzetKutusu'); return k && k.querySelector('.modul-grid'); },
            hazirla: sekme('ozet'),
            temizle: sekme('izinler'),
            baslik: 'Uyarı listeleri',
            metin: `<p>Kontrol listesi %80'in altında kalan açık izinler, <b>4 saat içinde bitecek</b> aktif izinler ve kritik riskli açık izinler. Vardiya başında buraya bakmak yeterlidir.</p>`
          }
        ]
      }
    ]
  });
})();
