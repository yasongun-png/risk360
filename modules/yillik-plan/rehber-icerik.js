// Yıllık Değerlendirme ve Planlama — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Bu sayfadaki tablolar satır içinde düzenlenir ve her değişiklik anında
// kaydedilir; bu yüzden rehber hiçbir hücreye, ay kutusuna, satır ekleme,
// silme, içe aktarma ya da "Seçilenleri Rapora Ekle" düğmesine dokunmaz.
// Yalnızca sekme değiştirir ve "Modüllerden Veri Al" önizleme penceresini
// (kaydetmeden) açıp kapatır.
//
// Not: Rapor sekmesinin normal çizimi (renderRapor → raporGetirVeyaOlustur)
// o yıl için rapor yoksa varsayılan raporu OLUŞTURUP kaydeder. Rehber bir
// kayıt oluşturmasın diye, rapor henüz yoksa sekme yalnızca görsel olarak
// açılır (çizim çağrılmaz).

(function () {
  const el = id => document.getElementById(id);
  const sekme = ad => () => {
    if (typeof sekmeDegistir !== 'function') return;
    if (ad !== 'rapor') { if (_aktifSekme !== ad) sekmeDegistir(ad); return; }
    if (_aktifSekme === 'rapor') return;
    if (typeof raporYilGetir === 'function' && raporYilGetir(_yil())) { sekmeDegistir('rapor'); return; }
    // Rapor yok: kaydetmeden yalnızca paneli göster.
    ['Egitim', 'Calisma', 'Rapor'].forEach(s => {
      el('sekme' + s).classList.toggle('sekme-seciliDegil', s !== 'Rapor');
      el('panel' + s).style.display = s === 'Rapor' ? '' : 'none';
    });
    _rhbYalnizGorsel = true;
  };
  let _rhbYalnizGorsel = false;
  const geriDon = () => {
    if (_rhbYalnizGorsel) { _rhbYalnizGorsel = false; sekmeDegistir(_aktifSekme); return; }
    if (typeof _aktifSekme !== 'undefined' && _aktifSekme !== 'egitim') sekmeDegistir('egitim');
  };
  const tusGrubu = tur => [`[data-export="${tur}"]`, `[data-print="${tur}"]`, `[data-import="${tur}"]`].map(s => document.querySelector(s)).filter(Boolean);
  const tabloVeyaBos = id => { const k = el(id); return k ? (k.querySelector('table') || k) : null; };
  const modulVerisiAc = () => { sekme('rapor')(); if (typeof _modulVerisiAc === 'function' && typeof raporYilGetir === 'function' && raporYilGetir(_yil())) _modulVerisiAc(); };
  const modulVerisiKapat = () => { const k = el('modulVerisiKatman'); if (k) k.classList.remove('acik'); geriDon(); };

  rehberKaydet({
    modul: 'yillik-plan',
    baslik: 'Yıllık Değerlendirme ve Planlama',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Üç belge, yıl seçimi, sayaçlar',
        adimlar: [
          {
            baslik: 'Yıllık Değerlendirme ve Planlama',
            metin: `<p>İşyeri için her yıl hazırlanması gereken üç belge burada tutulur:</p>
              <ul>
                <li><b>Eğitim Planı</b>: yıl içinde verilecek eğitimler ve ayları.</li>
                <li><b>Yıllık Çalışma Planı</b>: analizler, kontroller, ölçümler ve ayları.</li>
                <li><b>Yıllık Değerlendirme Raporu</b>: yılın sonunda yapılan çalışmaların ve sonuçlarının raporu.</li>
              </ul>
              <div class="rhb-ipucu">Tablolar satır içinde düzenlenir: hücreye yazıp çıktığınız anda kaydedilir, ayrı bir Kaydet düğmesi yoktur.</div>`
          },
          {
            hedef: () => el('yilSecimi'),
            hazirla: geriDon,
            baslik: 'Yıl seçimi',
            metin: `<p>Her yılın planları ve raporu ayrı tutulur. Yıl değiştirince üç sekme de o yılın verisini gösterir; geçmiş yılların planlarına buradan bakabilirsiniz.</p>`
          },
          {
            hedef: () => document.querySelector('.sekme-cubugu'),
            hazirla: geriDon,
            baslik: 'Sekmeler',
            metin: `<p>Üç belge arasında geçiş yapın. Her sekmenin kendi Excel, PDF/Yazdır ve İçe Aktar düğmeleri vardır.</p>`
          },
          {
            hedef: () => document.querySelector('.istatistik-grid'),
            hazirla: geriDon,
            baslik: 'Sayaçlar',
            metin: `<p><b>Planlanan Satır</b>: plandaki satır sayısı. <b>İşaretli Ay Toplamı</b>: X konmuş ay sayısı (planlanan uygulama sayısı). <b>Tamamlandı</b>: durumu tamamlandı olan satırlar.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'planlar', ikon: '🗓️',
        baslik: 'Eğitim ve çalışma planı',
        ozet: 'Satır ekleme, ay işaretleme, durum',
        adimlar: [
          {
            hedef: () => [el('egitimSatiriEkleBtn'), tabloVeyaBos('egitimTablosu')].filter(Boolean),
            hazirla: sekme('egitim'),
            baslik: 'Eğitim planı',
            metin: `<p><b>+ Eğitim Satırı</b> boş bir satır ekler. Eğitim konusunu, hedef grubu, süreyi ve eğiticiyi doğrudan hücrelere yazın.</p>
              <p>Ay sütunlarında kutuya tıklayınca <b>X</b> konur (eğitim o ay planlanır), tekrar tıklayınca kalkar. Eğitim verildikçe <b>Durum</b>'u güncelleyin.</p>`
          },
          {
            hedef: () => [el('calismaSatiriEkleBtn'), tabloVeyaBos('calismaTablosu')].filter(Boolean),
            hazirla: sekme('calisma'),
            temizle: geriDon,
            baslik: 'Yıllık çalışma planı',
            metin: `<p>Aynı mantıkla analizleri ve kontrolleri planlayın: risk değerlendirmesi revizyonu, acil durum tatbikatı, periyodik kontroller, ortam ölçümleri, kurul toplantıları vb. Her satıra sorumlu ve durum girin.</p>
              <div class="rhb-ipucu">Satırı silmek için sağdaki <b>Sil</b> (onay sorulur).</div>`
          },
          {
            hedef: () => tusGrubu('egitim'),
            hazirla: sekme('egitim'),
            baslik: 'Excel, yazdırma, içe aktarma',
            metin: `<p><b>Excel</b> planı resmi tablo düzeninde indirir; <b>PDF / Yazdır</b> imzaya sunulacak çıktıyı açar. <b>İçe Aktar</b> ile daha önce Excel'de hazırladığınız planı yükleyebilirsiniz (aynı sütun düzeni).</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'rapor', ikon: '📑',
        baslik: 'Yıllık değerlendirme raporu',
        ozet: 'Firma bilgileri, faaliyet satırları, modüllerden veri',
        adimlar: [
          {
            hedef: () => document.querySelector('.rapor-meta-grid'),
            hazirla: sekme('rapor'),
            temizle: geriDon,
            baslik: 'Rapor başlığı',
            metin: `<p>Firma unvanı, SGK sicil numaraları (her satıra bir işveren), işkolu, adres, iletişim, çalışan sayıları (erkek/kadın/genç/çocuk), İG uzmanı, işyeri hekimi ve işveren bilgileri raporun başında yer alır.</p>
              <div class="rhb-ipucu">Bu bilgiler yıl bazında tutulur; her yılın raporunda ayrı ayrı güncelleyin.</div>`
          },
          {
            hedef: () => { const g = el('raporSatirGovdesi'); return g ? g.closest('table') : null; },
            hazirla: sekme('rapor'),
            temizle: geriDon,
            baslik: 'Yapılan çalışmalar',
            metin: `<p>Her satır bir faaliyettir: yapılan çalışma, tarih/geçerlilik, yapan kişi ve unvanı, tekrar sayısı, kullanılan yöntem, sonuç ve yorum. Hücreye yazıp çıkınca kaydedilir.</p>
              <p><b>+ Faaliyet Satırı</b> elle yeni satır ekler.</p>`
          },
          {
            hedef: () => el('modulVerisiBtn'),
            hazirla: sekme('rapor'),
            temizle: geriDon,
            baslik: '📥 Modüllerden veri al',
            metin: `<p>Raporu elle doldurmak yerine bu düğmeyi kullanın: seçili yılın verisini Risk, Eğitim, Kurul, Acil Durum, Periyodik Kontrol, Olay/Kaza, Uygunsuzluk gibi modüllerden toplayıp rapor satırı olarak <b>önerir</b>.</p>`
          },
          {
            hedef: () => { const k = el('modulVerisiKatman'); return k && k.classList.contains('acik') ? k.querySelector('.modal-kutu') : null; },
            hazirla: modulVerisiAc,
            temizle: modulVerisiKapat,
            baslik: 'Önerileri seçmek',
            metin: `<p>Açılan pencerede her öneri hangi modülden geldiğiyle listelenir. İstemediklerinizin işaretini kaldırıp <b>Seçilenleri Rapora Ekle</b> deyin. Raporda aynı kaynaktan satır varsa yenisi eklenmez, mevcut satır güncellenir.</p>
              <p>İG uzmanı / işyeri hekimi alanları boşsa Hizmet Sözleşmeleri'nden doldurulabilir.</p>
              <div class="rhb-ipucu">Rehber bu pencereyi yalnızca gösterir, hiçbir şey eklemez. Bu yıl için henüz rapor açılmadıysa pencere açılmaz; önce Rapor sekmesine bir kez girin.</div>`
          },
          {
            hedef: () => tusGrubu('rapor'),
            hazirla: sekme('rapor'),
            temizle: geriDon,
            baslik: 'Raporu almak',
            metin: `<p><b>Excel</b> raporu resmi formatta (logolu başlık, firma bilgileri, faaliyet tablosu) indirir; <b>PDF / Yazdır</b> imzaya sunulacak çıktıyı açar. <b>İçe Aktar</b> eski Excel raporunuzu yükler.</p>`
          }
        ]
      }
    ]
  });
})();
