// SEVESO / BEKRA — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca sekme değiştirir ve boş "Tehlikeli Madde
// Ekle" / "Doküman Ekle" pencerelerini açıp kapatır. Kaydet, Sil, "2025
// listesini yükle" ve dosya yükleme alanlarına dokunmaz.
//
// Sayfa her sekme değişiminde #bkAlan'ı baştan çizdiği için "📘 Nasıl
// Kullanılır" düğmesi de silinir; _bkCiz sarılarak her çizimden sonra
// yeniden eklenir.

(function () {
  if (typeof _bkCiz === 'function' && !_bkCiz._rhbSarili) {
    const eski = _bkCiz;
    _bkCiz = function () { const s = eski.apply(this, arguments); if (typeof _rhbButonuEkle === 'function') _rhbButonuEkle(); return s; };
    _bkCiz._rhbSarili = true;
  }

  const el = id => document.getElementById(id);
  let _baslangicSekme = null;
  const sekme = ad => () => {
    if (typeof _bkCiz !== 'function') return;
    if (_baslangicSekme === null) _baslangicSekme = _bkSekme;
    if (_bkSekme !== ad) { _bkSekme = ad; _bkCiz(); }
  };
  const geriDon = () => {
    if (_baslangicSekme !== null && _bkSekme !== _baslangicSekme) { _bkSekme = _baslangicSekme; _bkCiz(); }
    _baslangicSekme = null;
  };
  const panel = baslik => Array.from(document.querySelectorAll('#bkSekmeIcerik .bk-panel')).find(p => { const b = p.querySelector('.form-bolum-baslik'); return b && b.textContent.trim().startsWith(baslik); }) || null;
  const tablo = () => document.querySelector('#bkSekmeIcerik table.veri-tablosu');
  const modalKutu = () => { const k = el('bkModalKatman'); return k && k.classList.contains('acik') ? el('bkModalKutu') : null; };
  const modalKapat = () => { if (typeof _bkModalKapat === 'function') _bkModalKapat(); };
  const yazabilir = () => typeof _bkYazabilir === 'function' && _bkYazabilir();

  rehberKaydet({
    modul: 'bekra',
    baslik: 'SEVESO / BEKRA',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Kuruluş seviyesi, bildirim, yükümlülükler',
        adimlar: [
          {
            baslik: 'SEVESO / BEKRA',
            metin: `<p>Büyük Endüstriyel Kazaların Önlenmesi Yönetmeliği (SEVESO) kapsamındaki kuruluşlar için: tehlikeli madde envanterinden <b>alt / üst seviye</b> hesabı, BEKRA bildirim takibi, Güvenlik Raporu ve ilgili belgelerin revizyonları ve ÇSGB BEKRA denetimine hazırlık listesi.</p>`
          },
          {
            hedef: () => document.querySelector('.bk-ozet'),
            hazirla: sekme('kurulus'),
            temizle: geriDon,
            baslik: 'Özet kartlar',
            metin: `<p><b>Bildirilen seviye</b> ile <b>envantere göre hesaplanan</b> seviye yan yana durur; farklıysa bildirimin güncellenmesi gerekir. Son bildirim tarihi, gözden geçirmesi geçmiş doküman sayısı ve denetim belgelerinin hazır oranı da burada.</p>`
          },
          {
            hedef: () => panel('BEKRA Bildirimi'),
            hazirla: sekme('kurulus'),
            temizle: geriDon,
            baslik: 'Kuruluş ve bildirim',
            metin: `<p>BEKRA Bildirim Sistemi'ne bildirdiğiniz kuruluş seviyesi, son bildirim tarihi, BEKRA versiyonu ve planlanan güncelleme tarihi; tesisler/üniteler ve güvenlik raporu irtibat kişisi. Alanları doldurup <b>Kaydet</b>'e basın.</p>`
          },
          {
            hedef: () => panel('Yükümlülükler'),
            hazirla: sekme('kurulus'),
            temizle: geriDon,
            baslik: 'Yükümlülükler',
            metin: `<p>Alt seviye kuruluş BKÖPB, üst seviye kuruluş Güvenlik Raporu hazırlar; güvenlik raporu en az 5 yılda, dahili acil durum planı en az 3 yılda bir gözden geçirilir. Toplama kuralı aşağıdaki Tehlikeli Maddeler sekmesinde hesaplanır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'maddeler', ikon: '⚗️',
        baslik: 'Tehlikeli madde envanteri',
        ozet: 'Ek-1 eşikleri ve toplama kuralı',
        adimlar: [
          {
            hedef: () => tablo(),
            hazirla: sekme('maddeler'),
            temizle: geriDon,
            baslik: 'Envanter',
            metin: `<p>Kuruluşta bulunabilecek <b>azami miktarları</b> (ton) Ek-1 kategorisi ya da adlandırılmış madde olarak girin. Her satırda alt ve üst eşiğe göre <b>q/Q</b> oranı hesaplanır; 1 ve üzeri kırmızı görünür.</p>
              <div class="rhb-ipucu">Miktar, anlık stok değil; tank/depo kapasitesine göre bulunabilecek en yüksek miktardır.</div>`
          },
          {
            hedef: modalKutu,
            hazirla: () => { sekme('maddeler')(); if (yazabilir() && typeof _bkMaddeModal === 'function') _bkMaddeModal({}); },
            temizle: () => { modalKapat(); geriDon(); },
            baslik: 'Madde eklemek',
            metin: `<p><b>+ Madde Ekle</b> ile açılır. Önce <b>Ek-1 Kategori / Adlandırılmış Madde</b> seçin: alt/üst eşik, toplama grubu (H/P/E) ve varsa CAS no kendiliğinden dolar. Sonra madde adını ve azami miktarı yazın.</p>
              <div class="rhb-ipucu">Rehber bu pencereyi yalnızca gösterir. Ekleme yetkiniz yoksa pencere açılmaz.</div>`
          },
          {
            hedef: () => panel('Toplama Kuralı'),
            hazirla: sekme('maddeler'),
            temizle: geriDon,
            baslik: 'Toplama kuralı ve sonuç',
            metin: `<p>Sağlık (H), fiziksel (P) ve çevre (E) gruplarında q/Q oranları toplanır; toplam 1'i geçerse tek tek eşik aşılmasa bile ilgili seviye uygulanır. <b>Sonuç</b> kuruluşun hesaplanan seviyesidir; bildirilen seviyeyle uyuşmazsa uyarı çıkar.</p>
              <p><b>Excel</b> envanteri q/Q oranlarıyla birlikte indirir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'belgeler', ikon: '📑',
        baslik: 'Belgeler ve denetim',
        ozet: 'Güvenlik raporu revizyonları, denetim listesi',
        adimlar: [
          {
            hedef: () => tablo() || el('bkSekmeIcerik'),
            hazirla: sekme('dokumanlar'),
            temizle: geriDon,
            baslik: 'Güvenlik Raporu ve belgeler',
            metin: `<p>Güvenlik Raporu, BKÖPB, senaryo/KRD dokümanları, dahili acil durum planı gibi belgelerin revizyon no, tarih, hazırlayan ve <b>sonraki gözden geçirme</b> tarihleriyle listesi. Gözden geçirme tarihi geçenler kırmızıdır.</p>`
          },
          {
            hedef: modalKutu,
            hazirla: () => { sekme('dokumanlar')(); if (yazabilir() && typeof _bkDokumanModal === 'function') _bkDokumanModal({ durum: 'Yürürlükte' }); },
            temizle: () => { modalKapat(); geriDon(); },
            baslik: 'Doküman eklemek',
            metin: `<p>Tür, durum (yürürlükte / taslak / arşiv), ad, revizyon ve tarih girin; PDF/Word dosyasını ekleyebilirsiniz (en fazla 50 MB). Güvenlik Raporu için 5, Dahili Acil Durum Planı için 3 yıl sonrası gözden geçirme tarihi olarak kendiliğinden önerilir.</p>
              <div class="rhb-ipucu">Yeni revizyon geldiğinde eskisini <b>Arşiv</b>'e alın; geçmiş kayıt olarak kalır.</div>`
          },
          {
            hedef: () => tablo() || el('bkSekmeIcerik'),
            hazirla: sekme('denetim'),
            temizle: geriDon,
            baslik: 'Denetim hazırlık listesi',
            metin: `<p>ÇSGB BEKRA denetiminde istenen belgelerin listesi. Liste boşsa <b>2025 listesini yükle</b> ile 67 madde eklenir.</p>
              <p>Her maddede durum (Bekliyor, Hazır, Eksik, Güncelleme Gerekli, Uygulanamaz), sorumlu, termin, not ve belge dosyası tutulur; dosya eklenince durum <b>Hazır</b> olur. <b>Uygulamada</b> sütunu belgenin sistemde hangi modülde tutulduğunu ve kayıt sayısını gösterir.</p>
              <p>Üstteki düğmelerle duruma göre süzün; <b>Yazdır</b> / <b>Excel</b> ile denetim öncesi kontrol listesini alın.</p>`
          }
        ]
      }
    ]
  });
})();
