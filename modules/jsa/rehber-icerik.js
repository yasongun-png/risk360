// İş Güvenliği Analizi (JSA) — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni JSA" editörünü açar, örnek
// göstermek için bellekteki taslağa boş bir iş adımı/tehlike satırı ekler
// (Kaydet'e basılmadığı için yazılmaz) ve adım değişince editörü kapatır.
// Kaydet, PDF/Word, İmzala, Örnekleri Yükle ve Sil düğmeleri tıklanmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const etiketVeAlan = id => { const a = el(id); return a ? [a.previousElementSibling, a].filter(Boolean) : []; };
  const ikonBasligi = metin => Array.from(document.querySelectorAll('.jsa-ikon-baslik')).find(d => d.textContent.trim().startsWith(metin)) || null;
  const formBaslik = metin => Array.from(document.querySelectorAll('#bolum-editor .form-bolum-baslik')).find(d => d.textContent.trim().startsWith(metin)) || null;

  const editorAc = (adim, ornekSatir) => () => {
    if (typeof jsaEditorAc !== 'function') return;
    jsaEditorAc();
    if (ornekSatir && typeof _jsaTaslak !== 'undefined' && _jsaTaslak) {
      if (!_jsaTaslak.adimlar.length) _jsaTaslak.adimlar.push(jsaAdimOlustur({}));
      if (adim === 2 && !_jsaTaslak.adimlar[0].tehlikeler.length) _jsaTaslak.adimlar[0].tehlikeler.push(jsaTehlikeOlustur({}));
      if (adim === 3 && !_jsaTaslak.aksiyonlar.length) _jsaTaslak.aksiyonlar.push({ baslik: '', sorumlu: '', termin: '' });
      _jsaAdimListesiCiz();
      _jsaAksiyonListesiCiz();
    }
    jsaAdimGoster(adim || 1);
  };
  const editorKapat = () => { if (typeof _jsaTaslak !== 'undefined' && _jsaTaslak && typeof jsaEditorKapat === 'function') jsaEditorKapat(); };

  rehberKaydet({
    modul: 'jsa',
    baslik: 'İş Güvenliği Analizi (JSA)',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'JSA nedir, özet kartlar, liste',
        adimlar: [
          {
            baslik: 'İş Güvenliği Analizi (JSA)',
            metin: `<p>Belirli bir işin (ör. kazan bakımı, çatıda çalışma) adım adım tehlike analizidir. Genel risk değerlendirmesinden farkı, tek bir işi <b>sırasıyla gözlenebilir adımlara</b> bölüp her adımın tehlikesini ayrı puanlamasıdır.</p>
              <p>Editör üç bölümden oluşur: <b>1)</b> görev ve iş adımları → <b>2)</b> tehlikeler, Fine-Kinney puanı ve kontroller → <b>3)</b> durum, imza ve takip aksiyonları.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => el('ozetKutusu'),
            hazirla: editorKapat,
            baslik: 'Özet kartlar',
            metin: `<p>Toplam JSA, taslak, onay bekleyen ve onaylanan sayıları ile <b>Yüksek/Çok Yüksek Riskli</b> analiz sayısı. Bu son kart, kontrol önlemi alınması gereken işleri gösterir.</p>`
          },
          {
            hedef: () => [el('aramaKutusu'), el('durumFiltre'), el('tabloGovde') && el('tabloGovde').closest('table')].filter(Boolean),
            hazirla: editorKapat,
            baslik: 'Liste',
            metin: `<p>Kayıt no, işletme ya da işe göre arayın, duruma göre süzün. <b>En Yüksek Risk</b> sütunu analizdeki en yüksek Fine-Kinney puanını gösterir.</p>
              <p>Satırdaki <b>Düzenle</b> analizi editörde açar; <b>Sil</b> onay sorar.</p>`
          },
          {
            hedef: () => [el('formAyarlariBtn'), el('ornekYukleBtn'), el('yeniKayitBtn')].filter(Boolean),
            hazirla: editorKapat,
            baslik: 'Üst düğmeler',
            metin: `<p><b>+ Yeni JSA</b> boş editörü açar. <b>Örnek JSA'ları Yükle</b> hazır birkaç örnek analiz ekler (onay sorar, aynı başlıklı varsa eklemez) — başlangıç için iyi bir şablondur.</p>
              <p><b>Form Ayarları</b>: PDF/Word formunun başlığındaki doküman no ve sürüm bilgileri.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'adim1', ikon: '1️⃣',
        baslik: 'Görev ve iş adımları',
        ozet: 'Kapsam, hazırlık, ikonlu tarama, iş adımları',
        adimlar: [
          {
            hedef: () => [el('adimSekme1'), el('adimSekme2'), el('adimSekme3')].filter(Boolean),
            hazirla: editorAc(1),
            temizle: editorKapat,
            baslik: 'Üç bölümlü editör',
            metin: `<p>Bölümler arasında serbestçe geçebilirsiniz; bilgiler <b>Kaydet</b>'e basana kadar bellekte tutulur. Kaydetmeden <b>← Kayıtlara Dön</b> derseniz değişiklikler kaybolur.</p>`
          },
          {
            hedef: () => Y.alan('jsaIsletme', 'jsaDegerlendirilenIs', 'jsaAlanEkipman', 'jsaIsiYapanEkip', 'jsaDegerlendirmeEkibi', 'jsaTarih', 'jsaKapsam'),
            hazirla: editorAc(1),
            temizle: editorKapat,
            baslik: 'İşin tanımı',
            metin: `<p><b>Değerlendirilen İş</b> ve <b>Tarih</b> zorunludur; kayıt no otomatik verilir. İşletme adı firmadan gelir.</p>
              <p><b>Kapsam</b> alanına işin başlangıç-bitiş noktalarını ve aynı anda yürüyen diğer işleri yazın.</p>`
          },
          {
            hedef: () => etiketVeAlan('hazirlikKanitiListesi'),
            hazirla: editorAc(1),
            temizle: editorKapat,
            baslik: 'Hazırlık kanıtı',
            metin: `<p>Analizden önce hangi hazırlıkların yapıldığını işaretleyin (iş sahada gözlendi, işi yapanlar katıldı, kaza/ramak kala geçmişi ve talimat/SDS incelendi). Formda kanıt olarak yer alır.</p>`
          },
          {
            hedef: () => [formBaslik('Hızlı Tehlike'), ikonBasligi('İlgili Tehlikeleri'), el('jsaTehlikeIkonGrid')].filter(Boolean),
            hazirla: editorAc(1),
            temizle: editorKapat,
            baslik: 'Hızlı tehlike ve ekipman taraması',
            metin: `<p>Tehlikeler, önlemler, çalışma ekipmanı, yüksekte çalışma ekipmanı ve KKD için ikonlara tıklayarak seçim yapın. Formun başında sahada tek bakışta okunan ikonlu bir özet oluşur.</p>
              <div class="rhb-ipucu">Bu tarama özet içindir; asıl analiz aşağıdaki adım bazlı bölümdür, onun yerini tutmaz.</div>`
          },
          {
            hedef: () => [el('genelFotoSecBtn'), el('genelFotoOnizleme')].filter(Boolean),
            hazirla: editorAc(1),
            temizle: editorKapat,
            baslik: 'İşin genel fotoğrafı',
            metin: `<p>İsteğe bağlı: işin yapıldığı yerin ya da ekipmanın fotoğrafı formda yer alır.</p>`
          },
          {
            hedef: () => [el('jsaAdimListesi'), el('jsaAdimEkleBtn')].filter(Boolean),
            hazirla: editorAc(1, true),
            temizle: editorKapat,
            baslik: 'İşin gözlenebilir adımları',
            metin: `<p><b>+ İş Adımı Ekle</b> ile işi sırasıyla adımlara bölün. Her adım <b>tek bir eylem</b> olmalı ve fiille başlamalı: "Kazanı soğumaya bırak", "Kilitleme-etiketleme yap", "Kapağı aç".</p>
              <div class="rhb-ipucu">Genelde 5–15 adım yeterlidir. Çok ayrıntı analizi okunmaz kılar, çok az adım tehlikeleri gizler.</div>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'adim2', ikon: '2️⃣',
        baslik: 'Tehlikeler ve risk puanı',
        ozet: 'Fine-Kinney ile her adımın riskini puanlama',
        adimlar: [
          {
            hedef: () => el('jsaTehlikeAlani'),
            hazirla: editorAc(2, true),
            temizle: editorKapat,
            baslik: 'Her adım için tehlikeler',
            metin: `<p>1. bölümde yazdığınız her iş adımı burada ayrı bir kutu olarak gelir. <b>+ Tehlike Ekle</b> ile o adımın tehlikelerini satır satır yazın.</p>
              <p>Her satırda <b>Olasılık × Frekans × Şiddet</b> seçilince risk puanı ve düzeyi (Kabul Edilebilir … Tolerans Gösterilemez) renkli olarak hesaplanır.</p>`
          },
          {
            hedef: () => { const s = document.querySelector('#jsaTehlikeAlani .jsa-tehlike-satir:not([style])'); return s || el('jsaTehlikeAlani'); },
            hazirla: editorAc(2, true),
            temizle: editorKapat,
            baslik: 'Kontroller / önlemler',
            metin: `<p>Son kutuya alınan ya da alınacak kontrol önlemlerini yazın. Önlem sırası: ortadan kaldırma → ikame → mühendislik → idari → KKD.</p>
              <div class="rhb-ipucu">Önemli ve üzeri riskler için 3. bölümde takip aksiyonu açmayı unutmayın; aksi hâlde önlemin kimin tarafından ne zaman alınacağı belirsiz kalır.</div>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'adim3', ikon: '3️⃣',
        baslik: 'Onay, imza ve takip',
        ozet: 'Durum, kaşe/imza, aksiyonlar, PDF/Word',
        adimlar: [
          {
            hedef: () => Y.alan('jsaDurum'),
            hazirla: editorAc(3),
            temizle: editorKapat,
            baslik: 'Durum',
            metin: `<p><b>Taslak</b> → <b>Onay Bekliyor</b> → <b>Onaylandı</b>; düzeltilmesi gerekiyorsa <b>Revizyon Gerekli</b>. Özet kartlardaki sayılar bu alana göre hesaplanır.</p>`
          },
          {
            hedef: () => [formBaslik('Kaşe / İmza'), el('hazirlayanImzaBtn') && el('hazirlayanImzaBtn').parentElement, el('onaylayanImzaBtn') && el('onaylayanImzaBtn').parentElement].filter(Boolean),
            hazirla: editorAc(3),
            temizle: editorKapat,
            baslik: 'Kaşe / imza',
            metin: `<p>Hazırlayan ve onaylayan için <b>✍️ İmzala</b> ile parmak/fare ile dijital imza atılır; imzalar PDF ve Word çıktısında görünür. İmza da kayıtla birlikte <b>Kaydet</b>'e basınca saklanır.</p>`
          },
          {
            hedef: () => [formBaslik('Takip Aksiyonları'), el('jsaAksiyonListesi'), el('jsaAksiyonEkleBtn')].filter(Boolean),
            hazirla: editorAc(3, true),
            temizle: editorKapat,
            baslik: 'Takip aksiyonları',
            metin: `<p>Aksiyon, sorumlu ve termin yazın. JSA kaydedildiğinde bu aksiyonlar <b>otomatik olarak Uygunsuzluk/DÖF modülüne</b> işlenir ve orada takip edilir. Aynı aksiyon ikinci kez aktarılmaz.</p>`
          },
          {
            hedef: () => [el('editorPdfBtn'), el('editorWordBtn'), el('editorKaydetBtn')].filter(Boolean),
            hazirla: editorAc(1),
            temizle: editorKapat,
            baslik: 'Kaydet ve çıktı',
            metin: `<p><b>Kaydet</b> analizi saklar ve listeye döner. <b>PDF İndir</b> / <b>Word İndir</b> sahaya asılacak ya da imzaya sunulacak JSA formunu üretir; Word çıktısını kendi şablonunuza göre düzenleyebilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
