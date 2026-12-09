// Patlamadan Korunma Dokümanı (PKD) — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: listeyi ve (varsa) ilk PKD'yi görüntüler,
// sekmeler arasında geçer ve boş "Yeni PKD" penceresini açıp kapatır.
// Yeni Revizyon, Yayınla, Taslağı Sil, Kaydet, Sil ve dosya yükleme
// düğmelerine dokunmaz.
//
// Sayfa her çizimde #pkdAlan'ı baştan yazdığı için "📘 Nasıl Kullanılır"
// düğmesi de silinir; çizim fonksiyonları sarılarak düğme yeniden eklenir.

(function () {
  const sar = ad => {
    const f = window[ad];
    if (typeof f !== 'function' || f._rhbSarili) return;
    const yeni = function () { const s = f.apply(this, arguments); if (typeof _rhbButonuEkle === 'function') _rhbButonuEkle(); return s; };
    yeni._rhbSarili = true;
    window[ad] = yeni;
  };
  // Fonksiyon bildirimleri global nesnede olduğundan window[ad] ile değiştirilebilir.
  sar('pkdListeyiCiz');
  sar('_pkdDokumanCiz');

  const el = id => document.getElementById(id);
  let _bas = null; // rehber başındaki görünüm: { acikId, sekme }
  const kaydetBaslangic = () => { if (_bas === null) _bas = { acikId: _pkdAcikId, sekme: _pkdSekme }; };
  const listeyeGec = () => { kaydetBaslangic(); if (_pkdAcikId) pkdListeyiCiz(); };
  const ilkDokuman = () => (typeof pkdTumunuGetir === 'function' ? pkdTumunuGetir() : [])[0] || null;
  const dokumanaGec = sekme => () => {
    kaydetBaslangic();
    const d = _pkdAcikId ? pkdGetir(_pkdAcikId) : ilkDokuman();
    if (!d) { if (_pkdAcikId) pkdListeyiCiz(); return; }
    if (_pkdAcikId !== d.id) { _pkdSekme = sekme; pkdDokumanAc(d.id); return; }
    if (_pkdSekme !== sekme) { _pkdSekme = sekme; _pkdDokumanCiz(); }
  };
  const geriDon = () => {
    if (_bas === null) return;
    const b = _bas; _bas = null;
    if (b.acikId) { _pkdSekme = b.sekme; if (_pkdAcikId !== b.acikId) pkdDokumanAc(b.acikId); else _pkdDokumanCiz(); }
    else if (_pkdAcikId) pkdListeyiCiz();
  };
  const dokumanVar = () => !!_pkdAcikId;
  const tablo = () => document.querySelector('#pkdSekmeIcerik table.veri-tablosu');
  const panel = baslik => Array.from(document.querySelectorAll('#pkdSekmeIcerik .pkd-panel')).find(p => { const b = p.querySelector('.form-bolum-baslik'); return b && b.textContent.trim().startsWith(baslik); }) || null;
  const yokNotu = '<div class="rhb-ipucu">Henüz PKD kaydı olmadığı için bu bölüm gösterilemiyor; önce <b>+ Yeni PKD</b> ile bir doküman açın.</div>';

  rehberKaydet({
    modul: 'pkd',
    baslik: 'Patlamadan Korunma Dokümanı',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'PKD listesi, revizyon mantığı',
        adimlar: [
          {
            baslik: 'Patlamadan Korunma Dokümanı',
            metin: `<p>Patlayıcı ortam oluşabilecek işyerlerinde hazırlanması zorunlu PKD'nin dijital hâli: yanıcı maddeler, boşalma kaynakları ve bölgelendirme (Zon 0/1/2, 20/21/22), risk değerlendirmesi aksiyonları ve revizyon geçmişi.</p>
              <p><b>Revizyon mantığı:</b> yürürlükteki revizyonun içeriği kilitlidir. Değişiklik için <b>Yeni Revizyon</b> açılır (öncekinin kopyası, taslak), düzenlenir ve <b>Yayınla</b> ile yürürlüğe alınır; önceki revizyon arşive geçer.</p>`
          },
          {
            hedef: () => document.querySelector('.pkd-ozet'),
            hazirla: listeyeGec,
            temizle: geriDon,
            baslik: 'Özet kartlar ve liste',
            metin: `<p>PKD sayısı, yürürlükteki revizyonlardaki açık ve termini geçmiş aksiyonlar, gözden geçirme tarihi geçmiş dokümanlar. Altındaki listede her PKD'nin yürürlükteki revizyonu, varsa taslağı, boşalma kaynağı ve açık aksiyon sayısı görünür; <b>Aç</b> dokümana girer.</p>`
          },
          {
            hedef: () => { const k = el('pkdModalKatman'); return k && k.classList.contains('acik') ? el('pkdModalKutu') : null; },
            hazirla: () => { listeyeGec(); if (typeof _pkdYazabilir === 'function' && _pkdYazabilir() && typeof _pkdDokumanModal === 'function') _pkdDokumanModal(null); },
            temizle: () => { if (typeof _pkdModalKapat === 'function') _pkdModalKapat(); geriDon(); },
            baslik: 'Yeni PKD',
            metin: `<p><b>+ Yeni PKD</b> ile doküman adı, numarası, hazırlayan kurum (danışman firma ya da işyeri) ve kapsam girilir. Kaydedince ilk revizyon taslak olarak açılır.</p>
              <div class="rhb-ipucu">Elinizde basılı ya da PDF bir PKD varsa önce künyesini girip <b>Revizyon Geçmişi</b>'nden eski revizyonları kayıt olarak ekleyebilir, imzalı PDF'i Genel sekmesinden yükleyebilirsiniz.</div>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'dokuman', ikon: '📄',
        baslik: 'Doküman içeriği',
        ozet: 'Künye, maddeler, boşalma kaynakları, aksiyonlar',
        adimlar: [
          {
            hedef: () => dokumanVar() ? [document.querySelector('.pkd-rev-secici'), document.querySelector('.pkd-arac')].filter(Boolean) : null,
            hazirla: dokumanaGec('genel'),
            temizle: geriDon,
            baslik: 'Revizyon seçimi ve araçlar',
            get metin() {
              return `<p>Sağ üstten revizyonlar arasında geçin (taslak, yürürlükte, arşiv). <b>⇄ Karşılaştır</b> iki revizyon arasındaki farkları gösterir; <b>🖨 Yazdır</b> ve <b>Excel</b> seçili revizyonun çıktısını verir.</p>
                <p><b>+ Yeni Revizyon</b> yürürlükteki içeriği kopyalayıp taslak açar; taslakta <b>✔ Yayınla</b> ve <b>Taslağı Sil</b> görünür.</p>${dokumanVar() ? '' : yokNotu}`;
            }
          },
          {
            hedef: () => dokumanVar() ? panel('Revizyon Künyesi') : null,
            hazirla: dokumanaGec('genel'),
            temizle: geriDon,
            baslik: 'Genel: revizyon künyesi',
            get metin() {
              return `<p>Rev. no, yayın tarihi, hazırlayanlar, onaylayan, onay tarihi, sonraki gözden geçirme tarihi ve <b>bu revizyonda ne değişti</b> açıklaması. Yayınlamadan önce bu alanları doldurun.</p>
                <p>Sağdaki panelden revizyonun imzalı PDF'ini ekleyin; özet bölgelere göre kaynak sayısını ve açık aksiyonları gösterir.</p>${dokumanVar() ? '' : yokNotu}`;
            }
          },
          {
            hedef: () => dokumanVar() ? (tablo() || el('pkdSekmeIcerik')) : null,
            hazirla: dokumanaGec('kaynaklar'),
            temizle: geriDon,
            baslik: 'Yanıcı maddeler ve boşalma kaynakları',
            get metin() {
              return `<p><b>Yanıcı Maddeler</b>: alt patlama sınırı, parlama noktası, sıcaklık sınıfı, patlama grubu gibi özellikler.</p>
                <p><b>Boşalma Kaynakları</b>: her kaynağın tesisi, boşalma derecesi, sıcaklık/basınç, madde, havalandırma, sonuçta oluşan <b>bölge</b> (zon), gereken Ex işaretlemesi ve zon yarıçapı. Tesise ya da bölgeye göre süzülebilir.</p>
                <div class="rhb-ipucu">İçerik yalnızca <b>taslak</b> revizyonda eklenir/düzenlenir.</div>${dokumanVar() ? '' : yokNotu}`;
            }
          },
          {
            hedef: () => dokumanVar() ? (tablo() || el('pkdSekmeIcerik')) : null,
            hazirla: dokumanaGec('kontroller'),
            temizle: geriDon,
            baslik: 'Aksiyonlar',
            get metin() {
              return `<p>Risk değerlendirmesi kontrol maddeleri ve alınacak aksiyonlar. Yürürlükteki revizyonda içerik kilitli olsa da <b>Takip</b> düğmesiyle durum, sorumlu, termin ve tamamlanma tarihi güncellenebilir; durum "Evet" yapılınca tamamlanma tarihi bugün olarak dolar.</p>
                <p>Termini geçen aksiyonlar kırmızıdır ve liste sayfasındaki özet kartlara yansır.</p>${dokumanVar() ? '' : yokNotu}`;
            }
          },
          {
            hedef: () => dokumanVar() ? (tablo() || el('pkdSekmeIcerik')) : null,
            hazirla: dokumanaGec('gecmis'),
            temizle: geriDon,
            baslik: 'Revizyon geçmişi',
            get metin() {
              return `<p>Tüm revizyonların listesi. Sisteme girilmeden önceki basılı/PDF revizyonları <b>+ Geçmiş revizyon kaydı</b> ile künye olarak ekleyebilirsiniz (rev. no, tarih, hazırlayan, onaylayan, değişiklik).</p>${dokumanVar() ? '' : yokNotu}`;
            }
          }
        ]
      }
    ]
  });
})();
