// Uygulama içi "Nasıl Kullanılır" rehberi.
//
// Kullanıcı isteği (2026-12-07): "modül bazında sunum koyalım ... bir buton
// tıklanınca sunum açılıyor ... uygulama içinde bunu anlatsın" — biçim olarak
// "Uygulama içi sunum" seçildi. Her modül kendi içerik dosyasında
// rehberKaydet({...}) çağırır; bu dosya sayfaya "📘 Nasıl Kullanılır"
// düğmesini ekler, konu menüsünü açar ve seçilen konuyu sayfadaki GERÇEK
// öğelerin üzerinde adım adım (vurgu + açıklama kartı) anlatır.
//
// Güvenlik: rehber açıkken sayfanın tamamı şeffaf bir katmanla kapatılır;
// kullanıcı (ve rehber) hiçbir şeyi kaydetmez. Rehberin açtığı boş "Yeni ..."
// formları adım değişince / rehber kapanınca kapatılır.
//
// Adım tanımı:
//   { sayfa: 'index' | 'plan-detay' | ...   (yoksa konunun sayfası / içinde bulunulan sayfa)
//     hedef: '#id' | () => Element           (yoksa kart ortada, vurgu yok)
//     baslik, metin (HTML — yalnızca bizim yazdığımız sabit içerik)
//     hazirla: () => void                    (sekme değiştir, form aç vb.)
//     temizle: () => void,
//     sayfaUrl: () => 'sayfa.html?id=..' | null   (adımda ya da konuda; sorgu
//                                                parametreli sayfalar için)
//     sayfaYokMesaj: '...' }                    (sayfaUrl null dönerse)
// Bir adımın sayfası farklıysa İleri/Geri o sayfaya gider ve rehber orada
// aynı adımdan devam eder (sessionStorage 'rehberDevam').

const _RHB_DEVAM_ANAHTARI = 'rehberDevam';
let _rhbTanim = null;
let _rhbDurum = null; // { konu, adim, acikModallarBaslangic: Set }

function _rhbSayfa() {
  const ad = (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/i, '');
  return ad || 'index';
}

function _rhbStilEkle() {
  if (document.getElementById('rhbStil')) return;
  const s = document.createElement('style');
  s.id = 'rhbStil';
  s.textContent = `
    #rhbKalkan { position:fixed; inset:0; z-index:1990; background:transparent; }
    #rhbKalkan.bos { background:rgba(15,23,42,.55); }
    #rhbVurgu { position:fixed; z-index:1991; border:3px solid #f59e0b; border-radius:10px; pointer-events:none;
      box-shadow:0 0 0 9999px rgba(15,23,42,.55), 0 0 18px 4px rgba(245,158,11,.6); transition:all .25s ease; }
    #rhbKart { position:fixed; z-index:1992; width:min(380px, calc(100vw - 24px)); background:#fff; color:#0f172a;
      border-radius:12px; box-shadow:0 12px 40px rgba(0,0,0,.35); padding:16px 18px 12px; font-size:14px; line-height:1.5; }
    #rhbKart .rhb-konu { font-size:11.5px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:#b45309; margin-bottom:4px; padding-right:24px; }
    #rhbKart h4 { margin:0 0 8px; font-size:16.5px; color:#0f172a; }
    #rhbKart .rhb-metin { color:#334155; max-height:46vh; overflow:auto; }
    #rhbKart .rhb-metin ul, #rhbKart .rhb-metin ol { margin:6px 0; padding-left:20px; }
    #rhbKart .rhb-metin li { margin:3px 0; }
    #rhbKart .rhb-metin .rhb-ipucu { background:#fef3c7; border-left:3px solid #f59e0b; padding:6px 9px; border-radius:6px; margin-top:8px; font-size:13px; }
    #rhbKart .rhb-alt { display:flex; align-items:center; gap:8px; margin-top:14px; }
    #rhbKart .rhb-ilerleme { flex:1; height:5px; background:#e2e8f0; border-radius:3px; overflow:hidden; }
    #rhbKart .rhb-ilerleme > div { height:100%; background:#f59e0b; }
    #rhbKart .rhb-sayac { font-size:12px; color:#64748b; white-space:nowrap; }
    #rhbKart button { width:auto; padding:7px 12px; font-size:13px; border-radius:8px; cursor:pointer; font-weight:600; }
    #rhbKart .rhb-kapat { position:absolute; top:8px; right:10px; border:0; background:none; font-size:18px; color:#64748b; padding:2px 6px; }
    #rhbKart .rhb-gri { background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1; }
    #rhbKart .rhb-ana { background:#1d4ed8; color:#fff; border:1px solid #1d4ed8; }
    #rhbMenuKatman { position:fixed; inset:0; z-index:1995; background:rgba(15,23,42,.55); display:flex; align-items:center; justify-content:center; padding:12px; }
    #rhbMenu { background:#fff; color:#0f172a; border-radius:14px; width:min(620px, 100%); max-height:88vh; overflow:auto; padding:20px 22px; box-shadow:0 12px 40px rgba(0,0,0,.35); }
    #rhbMenu h3 { margin:0 0 4px; font-size:19px; }
    #rhbMenu .rhb-alt-baslik { color:#64748b; font-size:13px; margin-bottom:14px; }
    #rhbMenu .rhb-konu-satir { display:flex; gap:12px; align-items:center; border:1px solid #e2e8f0; border-radius:10px; padding:11px 13px; margin-bottom:8px; cursor:pointer; background:#fff; width:100%; text-align:left; font:inherit; color:inherit; }
    #rhbMenu .rhb-konu-satir:hover { border-color:#f59e0b; background:#fffbeb; }
    #rhbMenu .rhb-ikon { font-size:24px; width:34px; text-align:center; flex-shrink:0; }
    #rhbMenu .rhb-konu-ad { font-weight:700; font-size:14.5px; }
    #rhbMenu .rhb-konu-ozet { font-size:12.5px; color:#64748b; margin-top:2px; }
    #rhbMenu .rhb-adim-sayi { font-size:11.5px; color:#b45309; white-space:nowrap; font-weight:600; }
    @media print { #rhbKalkan, #rhbVurgu, #rhbKart, #rhbMenuKatman { display:none !important; } }
  `;
  document.head.appendChild(s);
}

function _rhbKacir(m) {
  return String(m == null ? '' : m).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---- Düğme ----

function _rhbButonuEkle() {
  if (!_rhbTanim || document.getElementById('rhbAcBtn')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'rhbAcBtn';
  btn.textContent = '📘 Nasıl Kullanılır';
  btn.title = 'Bu modülün adım adım kullanım rehberi';
  btn.addEventListener('click', rehberMenusunuAc);

  // Yalnızca sayfanın üst başlık satırı: sekme içindeki (gizli olabilecek)
  // .dashboard-ust'lar sayılmaz (ör. KKD > Malzeme Talep).
  const ust = document.querySelector('.icerik > .dashboard-ust');
  if (ust) {
    btn.className = 'ikincil';
    btn.style.cssText = 'padding:9px 18px; display:inline-flex; align-items:center; border-radius:8px; font-size:13px; font-weight:600; width:auto; border-color:#f59e0b; background:#fffbeb; color:#92400e;';
    const grup = Array.from(ust.children).find(c => c.tagName === 'DIV');
    if (grup) grup.insertBefore(btn, grup.firstChild);
    else ust.appendChild(btn);
    return;
  }
  const geri = document.querySelector('a.geri-link');
  if (!geri) return;
  btn.className = 'ikincil';
  btn.style.cssText = 'float:right; width:auto; padding:7px 14px; font-size:13px; font-weight:600; margin-right:6px; border-color:#f59e0b; background:#fffbeb; color:#92400e;';
  geri.parentNode.insertBefore(btn, geri);
}

// ---- Kayıt ----

function rehberKaydet(tanim) {
  _rhbTanim = tanim;
  const basla = () => {
    _rhbButonuEkle();
    let devam = null;
    try { devam = JSON.parse(sessionStorage.getItem(_RHB_DEVAM_ANAHTARI) || 'null'); } catch (e) { devam = null; }
    if (devam && devam.modul === tanim.modul) {
      sessionStorage.removeItem(_RHB_DEVAM_ANAHTARI);
      // Sayfanın kendi çizimi (sekmeler, tablolar) bitsin diye kısa bekle.
      setTimeout(() => rehberBaslat(devam.konu, devam.adim), 900);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla);
  else basla();
}

// ---- Konu menüsü ----

function rehberMenusunuAc() {
  if (!_rhbTanim) return;
  _rhbStilEkle();
  rehberKapat();
  const katman = document.createElement('div');
  katman.id = 'rhbMenuKatman';
  katman.innerHTML = `
    <div id="rhbMenu" role="dialog" aria-modal="true" aria-labelledby="rhbMenuBaslik">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
        <div>
          <h3 id="rhbMenuBaslik">📘 ${_rhbKacir(_rhbTanim.baslik)} — Nasıl Kullanılır?</h3>
          <div class="rhb-alt-baslik">${_rhbKacir(_rhbTanim.aciklama || 'Bir konu seçin; rehber ekrandaki gerçek düğme ve alanları sırayla göstererek anlatır. Rehber hiçbir kayıt yapmaz.')}</div>
        </div>
        <button type="button" class="ikincil" id="rhbMenuKapat" style="width:auto; padding:5px 11px;">✕</button>
      </div>
      ${_rhbTanim.konular.map((k, i) => `
        <button type="button" class="rhb-konu-satir" data-rhb-konu="${i}">
          <span class="rhb-ikon">${k.ikon || '▶'}</span>
          <span style="flex:1;"><div class="rhb-konu-ad">${_rhbKacir(k.baslik)}</div><div class="rhb-konu-ozet">${_rhbKacir(k.ozet || '')}</div></span>
          <span class="rhb-adim-sayi">${k.adimlar.length} adım ▶</span>
        </button>`).join('')}
    </div>`;
  document.body.appendChild(katman);
  const kapat = () => katman.remove();
  katman.addEventListener('click', e => { if (e.target === katman) kapat(); });
  katman.querySelector('#rhbMenuKapat').addEventListener('click', kapat);
  katman.querySelectorAll('[data-rhb-konu]').forEach(b => b.addEventListener('click', () => {
    kapat();
    rehberBaslat(_rhbTanim.konular[Number(b.getAttribute('data-rhb-konu'))].id, 0);
  }));
}

// ---- Tur ----

function rehberBaslat(konuId, adimNo) {
  if (!_rhbTanim) return;
  const konu = _rhbTanim.konular.find(k => k.id === konuId);
  if (!konu) return;
  _rhbStilEkle();
  _rhbKatmanlariKaldir();
  _rhbDurum = {
    konu,
    adim: Math.max(0, Math.min(adimNo || 0, konu.adimlar.length - 1)),
    acikModallarBaslangic: new Set(Array.from(document.querySelectorAll('.modal-katman.acik')).map(m => m.id))
  };
  const kalkan = document.createElement('div');
  kalkan.id = 'rhbKalkan';
  document.body.appendChild(kalkan);
  document.addEventListener('keydown', _rhbTus, true);
  window.addEventListener('resize', _rhbKonumla);
  window.addEventListener('scroll', _rhbKonumla, true);
  _rhbAdimGoster();
}

function _rhbAdimSayfasi(adim) {
  return adim.sayfa || _rhbDurum.konu.sayfa || _rhbSayfa();
}

function _rhbGit(yeniAdim) {
  if (!_rhbDurum) return;
  const konu = _rhbDurum.konu;
  if (yeniAdim < 0) return;
  if (yeniAdim >= konu.adimlar.length) { rehberKapat(); return; }
  const eski = konu.adimlar[_rhbDurum.adim];
  try { if (eski && eski.temizle) eski.temizle(); } catch (e) { console.error(e); }
  _rhbDurum.adim = yeniAdim;
  _rhbAdimGoster();
}

function _rhbRehberModallariniKapat() {
  if (!_rhbDurum) return;
  document.querySelectorAll('.modal-katman.acik').forEach(m => {
    if (!_rhbDurum.acikModallarBaslangic.has(m.id)) m.classList.remove('acik');
  });
}

// Hedef tek öğe ya da öğe dizisi olabilir (ör. etiket + alan); görünür
// olanlar döner, hiçbiri görünmüyorsa null (kart ortada gösterilir).
function _rhbHedefBul(adim) {
  if (!adim.hedef) return null;
  try {
    let h = typeof adim.hedef === 'function' ? adim.hedef() : document.querySelector(adim.hedef);
    const liste = (Array.isArray(h) ? h : [h]).filter(el => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 || r.height > 0;
    });
    return liste.length ? liste : null;
  } catch (e) { return null; }
}

function _rhbBirlesikDikdortgen(liste) {
  const rs = liste.map(el => el.getBoundingClientRect());
  return {
    left: Math.min(...rs.map(r => r.left)), top: Math.min(...rs.map(r => r.top)),
    right: Math.max(...rs.map(r => r.right)), bottom: Math.max(...rs.map(r => r.bottom))
  };
}

async function _rhbAdimGoster() {
  const konu = _rhbDurum.konu;
  const adim = konu.adimlar[_rhbDurum.adim];
  const hedefSayfa = _rhbAdimSayfasi(adim);
  if (hedefSayfa !== _rhbSayfa()) {
    // sayfaUrl (adımda ya da konuda): sayfanın sorgu parametresi gerekiyorsa
    // (ör. toplanti.html?id=...) tam adresi döndürür; null dönerse sayfa
    // açılamaz (ör. hiç kayıt yok) ve sayfaYokMesaj gösterilip rehber kapanır.
    const urlFn = adim.sayfaUrl || konu.sayfaUrl;
    const url = typeof urlFn === 'function' ? urlFn() : null;
    if (urlFn && !url) {
      const mesaj = adim.sayfaYokMesaj || konu.sayfaYokMesaj || 'Bu konunun anlatılacağı sayfa açılamadı.';
      rehberKapat();
      alert(mesaj);
      return;
    }
    sessionStorage.setItem(_RHB_DEVAM_ANAHTARI, JSON.stringify({ modul: _rhbTanim.modul, konu: konu.id, adim: _rhbDurum.adim }));
    _rhbRehberModallariniKapat();
    location.href = url || (hedefSayfa + '.html');
    return;
  }

  _rhbRehberModallariniKapat();
  try { if (adim.hazirla) adim.hazirla(); } catch (e) { console.error('Rehber hazırla', e); }
  await new Promise(r => setTimeout(r, 120));
  // Beklerken rehber kapatıldıysa ya da başka adıma geçildiyse bu adımı çizme.
  if (!_rhbDurum || _rhbDurum.konu !== konu || konu.adimlar[_rhbDurum.adim] !== adim) return;
  const hedef = _rhbHedefBul(adim);
  if (hedef) {
    hedef[0].scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });
    await new Promise(r => setTimeout(r, 80));
    if (!_rhbDurum || _rhbDurum.konu !== konu || konu.adimlar[_rhbDurum.adim] !== adim) return;
  }
  _rhbDurum.hedef = hedef;
  _rhbKartCiz();
  _rhbKonumla();
}

function _rhbKartCiz() {
  const konu = _rhbDurum.konu;
  const no = _rhbDurum.adim;
  const adim = konu.adimlar[no];
  const son = no === konu.adimlar.length - 1;
  let kart = document.getElementById('rhbKart');
  if (!kart) {
    kart = document.createElement('div');
    kart.id = 'rhbKart';
    kart.setAttribute('role', 'dialog');
    kart.setAttribute('aria-live', 'polite');
    document.body.appendChild(kart);
  }
  const yuzde = Math.round(((no + 1) / konu.adimlar.length) * 100);
  kart.innerHTML = `
    <button type="button" class="rhb-kapat" title="Rehberi kapat (Esc)">✕</button>
    <div class="rhb-konu">${_rhbKacir(konu.baslik)}</div>
    <h4>${_rhbKacir(adim.baslik)}</h4>
    <div class="rhb-metin">${adim.metin || ''}</div>
    <div class="rhb-alt">
      <button type="button" class="rhb-gri" data-rhb="menu" title="Konu listesi">☰</button>
      <button type="button" class="rhb-gri" data-rhb="geri" ${no === 0 ? 'disabled style="opacity:.45; cursor:default;"' : ''}>◀ Geri</button>
      <div class="rhb-ilerleme"><div style="width:${yuzde}%"></div></div>
      <span class="rhb-sayac">${no + 1} / ${konu.adimlar.length}</span>
      <button type="button" class="rhb-ana" data-rhb="ileri">${son ? 'Bitir ✓' : 'İleri ▶'}</button>
    </div>`;
  kart.querySelector('.rhb-kapat').addEventListener('click', rehberKapat);
  kart.querySelector('[data-rhb="geri"]').addEventListener('click', () => _rhbGit(no - 1));
  kart.querySelector('[data-rhb="ileri"]').addEventListener('click', () => _rhbGit(no + 1));
  kart.querySelector('[data-rhb="menu"]').addEventListener('click', rehberMenusunuAc);
  kart.querySelector('[data-rhb="ileri"]').focus({ preventScroll: true });
}

function _rhbKonumla() {
  if (!_rhbDurum) return;
  const kart = document.getElementById('rhbKart');
  const kalkan = document.getElementById('rhbKalkan');
  if (!kart || !kalkan) return;
  let vurgu = document.getElementById('rhbVurgu');
  const hedef = _rhbDurum.hedef && _rhbDurum.hedef.every(el => document.body.contains(el)) ? _rhbDurum.hedef : null;
  const vw = window.innerWidth, vh = window.innerHeight;
  const kw = kart.offsetWidth, kh = kart.offsetHeight;

  if (!hedef) {
    if (vurgu) vurgu.remove();
    kalkan.classList.add('bos');
    kart.style.left = Math.max(12, (vw - kw) / 2) + 'px';
    kart.style.top = Math.max(12, (vh - kh) / 2) + 'px';
    return;
  }
  kalkan.classList.remove('bos');
  if (!vurgu) {
    vurgu = document.createElement('div');
    vurgu.id = 'rhbVurgu';
    document.body.appendChild(vurgu);
  }
  const r = _rhbBirlesikDikdortgen(hedef);
  const bosluk = 6;
  const v = {
    left: Math.max(2, r.left - bosluk), top: Math.max(2, r.top - bosluk),
    right: Math.min(vw - 2, r.right + bosluk), bottom: Math.min(vh - 2, r.bottom + bosluk)
  };
  vurgu.style.left = v.left + 'px';
  vurgu.style.top = v.top + 'px';
  vurgu.style.width = Math.max(0, v.right - v.left) + 'px';
  vurgu.style.height = Math.max(0, v.bottom - v.top) + 'px';

  // Kartı hedefin altına, sığmazsa üstüne, o da olmazsa yanına/ekranın altına koy.
  let top, left = Math.min(Math.max(12, r.left), vw - kw - 12);
  if (v.bottom + 12 + kh <= vh) top = v.bottom + 12;
  else if (v.top - 12 - kh >= 0) top = v.top - 12 - kh;
  else if (v.right + 12 + kw <= vw) { left = v.right + 12; top = Math.min(Math.max(12, r.top), vh - kh - 12); }
  else if (v.left - 12 - kw >= 0) { left = v.left - 12 - kw; top = Math.min(Math.max(12, r.top), vh - kh - 12); }
  else top = vh - kh - 12;
  kart.style.left = left + 'px';
  kart.style.top = Math.max(12, top) + 'px';
}

function _rhbTus(e) {
  if (!_rhbDurum) return;
  if (document.getElementById('rhbMenuKatman')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); rehberKapat(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); _rhbGit(_rhbDurum.adim + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); _rhbGit(_rhbDurum.adim - 1); }
}

function _rhbKatmanlariKaldir() {
  ['rhbKalkan', 'rhbVurgu', 'rhbKart'].forEach(id => { const el = document.getElementById(id); if (el) el.remove(); });
}

function rehberKapat() {
  if (_rhbDurum) {
    const adim = _rhbDurum.konu.adimlar[_rhbDurum.adim];
    try { if (adim && adim.temizle) adim.temizle(); } catch (e) { console.error(e); }
    _rhbRehberModallariniKapat();
  }
  _rhbDurum = null;
  _rhbKatmanlariKaldir();
  document.removeEventListener('keydown', _rhbTus, true);
  window.removeEventListener('resize', _rhbKonumla);
  window.removeEventListener('scroll', _rhbKonumla, true);
}

// İçerik dosyaları için küçük yardımcılar.
const rehberYardim = {
  // Sayfadaki sekme düğmesine tıklar (data-sekme="...").
  sekme(ad) { const b = document.querySelector(`.sekme-cubugu [data-sekme="${ad}"]`); if (b) b.click(); },
  // Bir düğmeye tıklayarak boş "Yeni ..." formunu açar.
  tikla(secici) { const b = document.querySelector(secici); if (b) b.click(); },
  // Katlanır form başlığını açar (class "kapali" ise).
  katlanirAc(secici) {
    const b = document.querySelector(secici);
    if (b && b.classList.contains('kapali')) b.click();
  },
  // Form alanını etiketiyle birlikte döndürür (birden çok id verilebilir).
  alan(...idler) {
    const sonuc = [];
    idler.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const kap = el.closest('.form-satir-ikili > div, .rapor-meta-grid > label');
      if (kap) { sonuc.push(kap); return; }
      const etiket = document.querySelector(`label[for="${id}"]`);
      if (etiket) sonuc.push(etiket);
      sonuc.push(el);
    });
    return sonuc;
  },
  // Tablonun ilk veri satırındaki bir düğmeyi döndürür (yoksa null).
  ilkSatirDugmesi(govdeId, secici) {
    const govde = document.getElementById(govdeId);
    return govde ? govde.querySelector(secici) : null;
  }
};
