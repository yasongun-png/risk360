// Saha Dijital Haritası — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: haritaya tıklamaz, nokta/etiket/ok eklemez,
// simge boyutunu ya da görseli değiştirmez, tesis eklemez/silmez. Yalnızca
// Harita/Liste görünümünü değiştirir ve "Kayıt Türü Seçin" penceresini
// (tür seçilmeden) açıp kapatır.

(function () {
  const el = id => document.getElementById(id);
  const gorunum = ad => () => { if (typeof haritaSekmeDegistir === 'function' && state.sekme !== ad) haritaSekmeDegistir(ad); };
  const haritaya = gorunum('harita');
  const panel = baslik => Array.from(document.querySelectorAll('.h-panel')).find(p => { const b = p.querySelector('.h-panelBaslik'); return b && b.textContent.trim().startsWith(baslik); }) || null;
  let _bekleyenOnce = null;
  const turPenceresiAc = () => {
    haritaya();
    if (typeof haritaTurModaliAc !== 'function') return;
    _bekleyenOnce = state.bekleyenNokta;
    state.bekleyenNokta = state.bekleyenNokta || { x: 50, y: 50 };
    haritaTurModaliAc();
  };
  const turPenceresiKapat = () => {
    if (typeof haritaModalKapat === 'function') haritaModalKapat();
    state.bekleyenNokta = _bekleyenOnce;
  };

  rehberKaydet({
    modul: 'harita',
    baslik: 'Saha Dijital Haritası',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Tesis, harita görseli, arama',
        adimlar: [
          {
            baslik: 'Saha Dijital Haritası',
            metin: `<p>Tesisin vaziyet planı ya da uydu görüntüsü üzerinde yangın tüpleri, göz duşları, acil çıkışlar, toplanma alanları, uygunsuzluklar, riskler, arızalar ve ekipmanlar nokta olarak işaretlenir.</p>
              <p>Uygunsuzluk, risk ve yangın tüpü gibi bazı türler kendi modüllerindeki kayıtlarla bağlıdır: haritadaki nokta o modüldeki kayda gider, durum değişince haritada da görünür.</p>`
          },
          {
            hedef: () => [el('tesisSelect'), el('tesisEkleBtn'), el('tesisSilBtn'), el('tesisGorselBtn')].filter(Boolean),
            hazirla: haritaya,
            baslik: 'Tesis ve harita görseli',
            metin: `<p>Her tesis (fabrika, liman, depo…) ayrı haritadır. <b>+ Tesis</b> ile ekleyin, <b>🖼️ Görsel</b> ile vaziyet planını ya da uydu görüntüsünü (PNG/JPEG) yükleyin.</p>
              <div class="rhb-ipucu">Görseli değiştirince noktalar yüzde konumla saklandığı için aynı oranlı bir görselde yerinde kalır.</div>`
          },
          {
            hedef: () => [el('haritaAramaKutusu'), el('sekmeHaritaBtn'), el('sekmeListeBtn')].filter(Boolean),
            hazirla: haritaya,
            baslik: 'Arama ve Harita / Liste',
            metin: `<p>"göz duşu", "yangın tüpü", "açık uygunsuzluk" gibi yazarak noktaları süzün. <b>Liste</b> görünümü aynı kayıtları tablo olarak gösterir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'nokta', ikon: '📍',
        baslik: 'Nokta, etiket ve kaçış oku',
        ozet: 'Haritaya kayıt eklemek',
        adimlar: [
          {
            hedef: () => el('noktaEkleBtn'),
            hazirla: haritaya,
            baslik: 'Nokta ekleme',
            metin: `<p><b>📍 Nokta Ekle</b>'ye basın, sonra haritada yere tıklayın. Kayıt türünü seçeceğiniz pencere açılır. Vazgeçmek için düğme <b>✕ Vazgeç</b>'e dönüşür.</p>`
          },
          {
            hedef: () => { const k = el('haritaModalKok'); return k && !k.classList.contains('hidden') ? k.querySelector('.h-modalKutu') : null; },
            hazirla: turPenceresiAc,
            temizle: turPenceresiKapat,
            baslik: 'Kayıt türü',
            metin: `<p>Yangın tüpü, acil durum ekipmanı, KKD noktası, acil çıkış, toplanma alanı, ekipman, fotoğraf vb. türler burada doğrudan kaydedilir (ad, bölüm, kontrol tarihleri, fotoğraf…).</p>
              <p><b>↗ … modülünde açılır</b> yazan türler (uygunsuzluk, risk vb.) ilgili modülün formunu bu konumla açar; kayıt orada tamamlanır ve haritada görünür.</p>
              <div class="rhb-ipucu">Rehber bu pencereyi yalnızca gösterir; tür seçilmeden kapatılır.</div>`
          },
          {
            hedef: () => [el('etiketEkleBtn'), el('okEkleBtn')].filter(Boolean),
            hazirla: haritaya,
            baslik: 'Bina adı ve kaçış okları',
            metin: `<p><b>🏷️ Bina Adı Ekle</b>: haritaya tıklayıp bina/alan adı yazın; etiketler sürüklenerek taşınır. <b>➡️ Kaçış Oku Ekle</b>: haritada sürükleyerek tahliye yönünü çizin; okun noktaları sonradan taşınabilir.</p>
              <p>Bu iki katman soldaki kutulardan gizlenip gösterilebilir — acil durum planına konacak tahliye krokisi için kullanışlıdır.</p>`
          },
          {
            hedef: () => el('haritaTuval'),
            hazirla: haritaya,
            baslik: 'Noktaya tıklamak',
            metin: `<p>Bir noktaya tıklayınca ayrıntısı açılır: düzenleme, silme, fotoğraflar; türüne göre kontrol girişi, arızayı bakım görevine çevirme ya da riske dönüştürme gibi işlemler.</p>
              <p>Fare tekerleği ile yakınlaşın, sürükleyerek kaydırın.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'gorunum', ikon: '🎛️',
        baslik: 'Katman, filtre ve çıktı',
        ozet: 'Ne görüneceğini seçmek, JPEG almak',
        adimlar: [
          {
            hedef: () => panel('Katmanlar'),
            hazirla: haritaya,
            baslik: 'Katmanlar',
            metin: `<p>Hangi kayıt türlerinin haritada görüneceğini işaretleyin. Örneğin yalnızca yangın tüpleri ve acil çıkışlar açıkken alınan görüntü, yangın tüpü yerleşim planı olarak kullanılabilir.</p>
              <div class="rhb-ipucu">Katman ve filtre paneli geniş ekranda haritanın solunda durur; telefon gibi dar ekranlarda gizlenir.</div>`
          },
          {
            hedef: () => [panel('Filtreler'), panel('Hızlı Arama')].filter(Boolean),
            hazirla: haritaya,
            baslik: 'Filtreler ve hızlı arama',
            metin: `<p>Kategoriye, bölüme ve duruma göre süzün (ör. yalnızca açık uygunsuzluklar). Hızlı arama çipleri sık kullanılan aramaları tek tıkla yapar.</p>`
          },
          {
            hedef: () => [el('zoomOutBtn'), el('zoomEtiketi'), el('zoomInBtn'), el('zoomSifirlaBtn'), el('simgeBoyutuAlani')].filter(Boolean),
            hazirla: haritaya,
            baslik: 'Yakınlaştırma ve simge boyutu',
            metin: `<p>− / + ile yakınlaşın, <b>Sıfırla</b> ile tüm haritayı görün. Simge boyutu kaydırıcısı noktaların büyüklüğünü ayarlar ve tesis için saklanır.</p>`
          },
          {
            hedef: () => el('jpegIndirBtn'),
            hazirla: haritaya,
            baslik: 'JPEG indir',
            metin: `<p>Haritayı görünen katmanlar, etiketler ve kaçış oklarıyla birlikte resim olarak indirir. Acil durum planına, panoya ya da eğitim sunumuna koyabilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
