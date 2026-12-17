// "📝 İş Planıma Ekle" — kullanıcı isteği: İSG Kurulu kararlarından, risk
// analizinden, uygunsuzluklardan ve diğer toplantıların maddelerinden İş Planım'a
// hatırlatma ekleyebilmek. Modüller satırlarına planaEkleButonHtml(veri) koyar;
// tıklama belge düzeyinde (capture) yakalanır, satırın kendi tıklama işleyicileri
// çalışmaz. Kayıt modules/planlayici ile AYNI belgeye (tenantAnahtar('planlayici'),
// { gorevler, notlar }) ve aynı alan şekliyle (planlayici/model.js
// planGoreviOlustur) yazılır; yalnızca ekleyen kullanıcıya görünür.
//
// veri: { anahtar: 'modul:id' (aynı kaydın tekrar eklendiğini anlamak için),
//         baslik, aciklama, bitis (termin, ISO veya gg.aa.yyyy), kaynak (görünen ad) }
// Kaynak bağlantısı, düğmenin bulunduğu sayfanın adresidir.

function _peKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function _peBugun() {
  const t = new Date();
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}

// Termin farklı modüllerde ISO (2026-11-30) ya da gg.aa.yyyy olabiliyor.
function _peIsoTarih(v) {
  const s = String(v || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
}

function _pePlanVerisi() {
  const v = oku(tenantAnahtar('planlayici'), null);
  return {
    gorevler: (v && Array.isArray(v.gorevler)) ? v.gorevler : [], notlar: (v && Array.isArray(v.notlar)) ? v.notlar : [],
    // Otomatik eklenmiş kaynaklar (kullanıcı başına) — iş silinse de tekrar eklenmez.
    islenenKaynaklar: (v && v.islenenKaynaklar && typeof v.islenenKaynaklar === 'object') ? v.islenenKaynaklar : {}
  };
}

function _peKullaniciId() {
  const k = typeof oturumdakiKullanici === 'function' ? oturumdakiKullanici() : null;
  return k ? k.id : '';
}

// Bu kaynaktan eklenmiş, henüz tamamlanmamış iş (kullanıcının kendi işleri arasında).
function _peAcikPlanIsi(anahtar) {
  if (!anahtar || !tenantAnahtar('planlayici')) return null;
  const id = _peKullaniciId();
  return _pePlanVerisi().gorevler.find(g => g.kaynakAnahtar === anahtar && g.olusturanId === id && g.durum !== 'Tamamlandı') || null;
}

// Kullanıcı isteği: işe sorumlu belirlemek. Sorumlu serbest metin; öneriler
// firmanın aktif personeli + bu firmaya erişen kullanıcılar. İş yine yalnızca
// ekleyen kullanıcının planında görünür (sorumlu bilgi amaçlıdır).
function planSorumluOnerileri() {
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  const oneriler = new Map();
  const personel = tenantAnahtar('personel') ? oku(tenantAnahtar('personel'), []) : [];
  (Array.isArray(personel) ? personel : []).forEach(p => {
    if (p && p.adSoyad && !p.istenCikisTarihi) oneriler.set(String(p.adSoyad).trim(), [p.gorev, p.bolum].filter(Boolean).join(' · '));
  });
  oku('isg_kullanicilar', []).forEach(k => {
    if (!k || !k.adSoyad || k.pasif) return;
    const admin = typeof kullaniciAdminMi === 'function' && kullaniciAdminMi(k);
    if (!admin && !(firma && (k.erisimFirmaIdleri || []).includes(firma.id))) return;
    const ad = String(k.adSoyad).trim();
    if (!oneriler.has(ad)) oneriler.set(ad, 'Kullanıcı');
  });
  return [...oneriler].map(([ad, aciklama]) => ({ ad, aciklama })).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
}

function planSorumluDatalistHtml(id) {
  return `<datalist id="${id}">${planSorumluOnerileri().map(o => `<option value="${_peKacir(o.ad)}">${_peKacir(o.aciklama)}</option>`).join('')}</datalist>`;
}

function planaEkleButonHtml(veri) {
  const v = Object.assign({}, veri, { url: location.pathname + location.search });
  const mevcut = _peAcikPlanIsi(v.anahtar);
  const ozellik = _peKacir(encodeURIComponent(JSON.stringify(v)));
  return mevcut
    ? `<button type="button" class="tablo-buton" data-plana-ekle="${ozellik}" data-plan-anahtar="${_peKacir(v.anahtar)}" style="color:#047857; font-weight:700;" title="Bu kayıt İş Planım'da var${mevcut.tarih ? ' (bitiş ' + _peKacir(gunAyYil(mevcut.tarih)) + ')' : ''}. Tekrar eklemek için tıklayın.">📝 Planımda</button>`
    : `<button type="button" class="tablo-buton" data-plana-ekle="${ozellik}" data-plan-anahtar="${_peKacir(v.anahtar)}" title="Bu kaydı İş Planım'a hatırlatma olarak ekle">📝 Plana Ekle</button>`;
}

let _peAcikVeri = null;

function _peModalKur() {
  if (document.getElementById('peKatman')) return;
  const katman = document.createElement('div');
  katman.className = 'modal-katman';
  katman.id = 'peKatman';
  katman.innerHTML = `
    <div class="modal-kutu" style="max-width:560px;">
      <h3 style="margin-bottom:4px;">📝 İş Planıma Ekle</h3>
      <p id="peKaynak" style="font-size:12.5px; color:var(--metin-soluk); margin:0 0 10px;"></p>
      <div id="peUyari" style="display:none; font-size:12.5px; background:#fef3c7; color:#92400e; padding:8px 10px; border-radius:8px; margin-bottom:10px;"></div>
      <label for="peBaslik">Yapılacak İş</label>
      <input type="text" id="peBaslik" autocomplete="off">
      <div class="form-satir-ikili">
        <div><label for="peBaslangic">Başlangıç Tarihi</label><input type="date" id="peBaslangic"></div>
        <div><label for="peBitis">Planlanan Bitiş Tarihi</label><input type="date" id="peBitis"></div>
      </div>
      <div class="form-satir-ikili">
        <div><label for="peTekrar">Tekrar</label><select id="peTekrar">${['Bir defalık', 'Her gün', 'Her hafta', 'Her ay', 'Her yıl'].map(o => `<option>${o}</option>`).join('')}</select></div>
        <div><label for="peOncelik">Öncelik</label><select id="peOncelik">${['Düşük', 'Normal', 'Yüksek'].map(o => `<option${o === 'Normal' ? ' selected' : ''}>${o}</option>`).join('')}</select></div>
      </div>
      <label for="peSorumlu">Sorumlu <span style="color:var(--metin-soluk); font-weight:400;">(isteğe bağlı)</span></label>
      <input type="text" id="peSorumlu" list="peSorumluListesi" placeholder="Personel / kullanıcı seçin veya yazın" autocomplete="off">
      <div id="peSorumluKutu"></div>
      <label for="peAciklama">Açıklama / Notlar</label>
      <textarea id="peAciklama" rows="4"></textarea>
      <div id="peHata" style="color:var(--hata); font-size:12px; margin:-6px 0 8px;"></div>
      <div class="modal-eylemler">
        <button type="button" class="ikincil" id="peIptal">İptal</button>
        <button type="button" class="birincil" id="peKaydet">Plana Ekle</button>
      </div>
    </div>`;
  document.body.appendChild(katman);
  document.getElementById('peIptal').addEventListener('click', () => katman.classList.remove('acik'));
  document.getElementById('peKaydet').addEventListener('click', _peKaydet);
}

function planaEkleModaliAc(veri) {
  if (!tenantAnahtar('planlayici')) { alert('Önce bir firma seçin.'); return; }
  _peModalKur();
  _peAcikVeri = veri;
  const bitis = _peIsoTarih(veri.bitis);
  const bugun = _peBugun();
  document.getElementById('peKaynak').textContent = 'Kaynak: ' + (veri.kaynak || '-');
  document.getElementById('peBaslik').value = String(veri.baslik || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  // Modüller sorumluyu açıklamaya "Sorumlu: X" satırı olarak koyuyor; o satır sorumlu alanına taşınır.
  let aciklama = String(veri.aciklama || '').trim();
  const sorumluSatiri = /^Sorumlu:\s*(.+)$/m.exec(aciklama);
  document.getElementById('peSorumlu').value = String(veri.sorumlu || (sorumluSatiri ? sorumluSatiri[1] : '')).trim();
  if (sorumluSatiri) aciklama = aciklama.replace(sorumluSatiri[0], '').replace(/\n{2,}/g, '\n').trim();
  document.getElementById('peSorumluKutu').innerHTML = planSorumluDatalistHtml('peSorumluListesi');
  document.getElementById('peAciklama').value = aciklama;
  document.getElementById('peBaslangic').value = bitis && bitis < bugun ? bitis : bugun;
  document.getElementById('peBitis').value = bitis;
  document.getElementById('peTekrar').value = 'Bir defalık';
  document.getElementById('peOncelik').value = 'Normal';
  document.getElementById('peHata').textContent = '';
  const mevcut = _peAcikPlanIsi(veri.anahtar);
  const uyari = document.getElementById('peUyari');
  uyari.style.display = mevcut ? '' : 'none';
  uyari.textContent = mevcut ? `Bu kayıt İş Planım'da zaten açık bir iş olarak var: "${mevcut.baslik}". Yine de ekleyebilirsiniz.` : '';
  document.getElementById('peKatman').classList.add('acik');
  document.getElementById('peBaslik').focus();
}

// İş Planım kaydı (planlayici/model.js planGoreviOlustur ile aynı alanlar).
function _peIsEkle(a) {
  const veri = _pePlanVerisi();
  const is = {
    id: rastgeleId(), baslik: a.baslik, aciklama: a.aciklama || '',
    baslangicTarihi: a.baslangicTarihi || '', tarih: a.tarih || '', saat: '', oncelik: a.oncelik || 'Normal',
    kategori: a.kategori || '', sorumlu: a.sorumlu || '', durum: 'Yapılacak', tekrar: a.tekrar || 'Bir defalık', sonrakiId: '', tamamlanmaTarihi: '',
    kaynak: a.kaynak || '', kaynakUrl: a.kaynakUrl || '', kaynakAnahtar: a.kaynakAnahtar || '',
    olusturanId: _peKullaniciId(), olusturmaTarihi: new Date().toISOString()
  };
  veri.gorevler.push(is);
  yaz(tenantAnahtar('planlayici'), veri);
  return is;
}

// Tarihe ay ekler; ay sonu taşmaz (31 Ocak + 1 ay = 28/29 Şubat).
function planaAyEkle(iso, ay) {
  const [y, a, g] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y) return '';
  const hedef = new Date(y, a - 1 + ay, 1);
  const son = new Date(hedef.getFullYear(), hedef.getMonth() + 1, 0).getDate();
  hedef.setDate(Math.min(g, son));
  return hedef.getFullYear() + '-' + String(hedef.getMonth() + 1).padStart(2, '0') + '-' + String(hedef.getDate()).padStart(2, '0');
}

// Pencere açmadan ekler (ör. İSG geçici onay verilince takip işi). Aynı
// kaynakAnahtar ile daha önce eklenmiş iş varsa (tamamlanmış olsa bile) eklemez.
// veri: { anahtar, baslik, aciklama, baslangic, bitis, kaynak, url, oncelik }
function planaOtomatikEkle(veri) {
  if (!tenantAnahtar('planlayici') || !veri.anahtar) return null;
  const id = _peKullaniciId();
  if (_pePlanVerisi().gorevler.some(g => g.kaynakAnahtar === veri.anahtar && g.olusturanId === id)) return null;
  return _peIsEkle({
    baslik: veri.baslik, aciklama: veri.aciklama, baslangicTarihi: veri.baslangic || _peBugun(),
    tarih: _peIsoTarih(veri.bitis), oncelik: veri.oncelik, kaynak: veri.kaynak,
    kaynakUrl: veri.url || (location.pathname + location.search), kaynakAnahtar: veri.anahtar
  });
}

// Kaynak değiştiğinde (ör. toplantı tarihi) kullanıcının açık işini günceller.
function planIsiniGuncelle(anahtar, alanlar) {
  if (!tenantAnahtar('planlayici') || !anahtar) return 0;
  const id = _peKullaniciId();
  const veri = _pePlanVerisi();
  let sayi = 0;
  veri.gorevler.forEach(g => {
    if (g.kaynakAnahtar !== anahtar || g.olusturanId !== id || g.durum === 'Tamamlandı') return;
    Object.keys(alanlar).forEach(k => { if (alanlar[k] != null && g[k] !== alanlar[k]) { g[k] = alanlar[k]; sayi++; } });
    if (g.baslangicTarihi && g.tarih && g.tarih < g.baslangicTarihi) g.baslangicTarihi = g.tarih;
  });
  if (sayi) yaz(tenantAnahtar('planlayici'), veri);
  return sayi;
}

// ==================== TOPLANTILAR ====================
// Kullanıcı isteği: toplantılar İş Planım'da olsun — planlananlar yapılacaklarda
// (başlangıç bugün, bitiş toplantı tarihi), tamamlananlar Tamamlanan'da.
// Kaynaklar: Toplantı Yönetimi (kurul_toplantilari: Planlandı / Ertelendi → açık,
// Tamamlandı → tamamlandı, İptal → açık iş silinir) ve konu / ÇSGB takip
// toplantıları (durum alanı yok: tarihi geçmiş = yapılmış). Toplantı sayfalarında
// ve İş Planım açılışında çalışır, sayfayı açan kullanıcının planına yazar.
// Kullanıcının sildiği iş tekrar eklenmez (islenenKaynaklar); tarih / başlık /
// durum değişiklikleri mevcut işe yansıtılır.
function _peToplantiKaynaklari() {
  const bugun = _peBugun();
  const kok = location.pathname.replace(/modules\/[^/]+\/[^/]*$/, '');
  const liste = [];
  const kurul = oku(tenantAnahtar('kurul_toplantilari'), []);
  (Array.isArray(kurul) ? kurul : []).forEach(t => {
    if (!t || !t.tarih) return;
    const durum = t.durum || 'Planlandı';
    liste.push({
      anahtar: 'kurul-toplanti:' + t.id, tarih: _peIsoTarih(t.tarih), saat: t.saat || '', yer: t.yer || '',
      ad: [t.baslik, t.toplantiNo].filter(Boolean).join(' · ') || 'Toplantı',
      durum: durum === 'Tamamlandı' ? 'bitti' : (durum === 'İptal' ? 'iptal' : 'acik'),
      kaynak: 'Toplantı Yönetimi' + (t.toplantiNo ? ' · ' + t.toplantiNo : ''),
      url: kok + 'modules/kurul/toplanti.html?id=' + t.id
    });
  });
  [['kurul_konu_', 'modules/kurul/konu-toplanti.html', 'Konu toplantısı'], ['uygunsuzluk_csgb_', 'modules/uygunsuzluk/csgb.html', 'ÇSGB takip toplantısı']].forEach(([onek, sayfa, tur]) => {
    const toplantilar = oku(tenantAnahtar(onek + 'toplantilari'), []);
    if (!Array.isArray(toplantilar) || !toplantilar.length) return;
    const denetimler = oku(tenantAnahtar(onek + 'denetimleri'), []) || [];
    toplantilar.forEach(t => {
      if (!t || !t.tarih) return;
      const d = denetimler.find(x => x.id === t.denetimId) || {};
      const ad = d.ad || [d.denetimTuru, d.raporNo].filter(Boolean).join(' ') || tur;
      const tarih = _peIsoTarih(t.tarih);
      liste.push({
        anahtar: 'csgb-toplanti:' + t.id, tarih, saat: '', yer: t.yer || '', ad,
        durum: tarih <= bugun ? 'bitti' : 'acik', kaynak: tur + ' · ' + ad,
        // Konu toplantısı sayfası hangi konunun açılacağını ?id= ile alır.
        url: kok + sayfa + (onek === 'kurul_konu_' && t.denetimId ? '?id=' + t.denetimId : '')
      });
    });
  });
  return liste;
}

function toplantilariPlanlaEsitle() {
  if (!tenantAnahtar('planlayici')) return 0;
  const kullaniciId = _peKullaniciId();
  if (!kullaniciId) return 0;
  const bugun = _peBugun();
  const veri = _pePlanVerisi();
  const islenen = Array.isArray(veri.islenenKaynaklar[kullaniciId]) ? veri.islenenKaynaklar[kullaniciId] : [];
  let degisti = 0;
  _peToplantiKaynaklari().forEach(k => {
    const baslik = 'Toplantı: ' + k.ad + ' — ' + gunAyYil(k.tarih) + (k.saat ? ' ' + k.saat : '');
    const isler = veri.gorevler.filter(g => g.kaynakAnahtar === k.anahtar && g.olusturanId === kullaniciId);
    if (k.durum === 'iptal') {
      const once = veri.gorevler.length;
      veri.gorevler = veri.gorevler.filter(g => !(isler.includes(g) && g.durum !== 'Tamamlandı'));
      degisti += once - veri.gorevler.length;
      return;
    }
    if (!isler.length) {
      if (islenen.includes(k.anahtar)) return;
      const bitti = k.durum === 'bitti';
      veri.gorevler.push({
        id: rastgeleId(), baslik,
        aciklama: [k.yer ? 'Yer: ' + k.yer : '', bitti ? '' : 'Toplantı hazırlığı: gündem, davet, sunum, önceki kararların durumu.'].filter(Boolean).join('\n'),
        baslangicTarihi: bitti || k.tarih < bugun ? k.tarih : bugun, tarih: k.tarih, saat: k.saat, oncelik: 'Normal',
        kategori: 'Toplantı', durum: bitti ? 'Tamamlandı' : 'Yapılacak', tekrar: 'Bir defalık', sonrakiId: '',
        tamamlanmaTarihi: bitti ? k.tarih : '',
        kaynak: k.kaynak, kaynakUrl: k.url, kaynakAnahtar: k.anahtar,
        olusturanId: kullaniciId, olusturmaTarihi: new Date().toISOString()
      });
      islenen.push(k.anahtar);
      degisti++;
      return;
    }
    isler.forEach(g => {
      if (g.durum === 'Tamamlandı') return;
      if (g.tarih !== k.tarih || g.baslik !== baslik || (g.saat || '') !== k.saat) {
        g.tarih = k.tarih; g.baslik = baslik; g.saat = k.saat;
        if (g.baslangicTarihi && g.baslangicTarihi > g.tarih) g.baslangicTarihi = g.tarih;
        degisti++;
      }
      if (k.durum === 'bitti') { g.durum = 'Tamamlandı'; g.tamamlanmaTarihi = k.tarih <= bugun ? k.tarih : bugun; degisti++; }
    });
  });
  veri.islenenKaynaklar[kullaniciId] = islenen;
  if (degisti) yaz(tenantAnahtar('planlayici'), veri);
  return degisti;
}

// Kaynak kapandığında (ör. geçici onay kaldırıldı) açık takip işini tamamlar.
function planIsiniTamamla(anahtar) {
  if (!tenantAnahtar('planlayici') || !anahtar) return 0;
  const id = _peKullaniciId();
  const veri = _pePlanVerisi();
  let sayi = 0;
  veri.gorevler.forEach(g => {
    if (g.kaynakAnahtar === anahtar && g.olusturanId === id && g.durum !== 'Tamamlandı') {
      g.durum = 'Tamamlandı'; g.tamamlanmaTarihi = _peBugun(); sayi++;
    }
  });
  if (sayi) yaz(tenantAnahtar('planlayici'), veri);
  return sayi;
}

// ==================== YÜKLENİCİ İSG GEÇİCİ ONAY TAKİBİ ====================
// Kullanıcı isteği: İSG geçici onay verilen yüklenici personeli, evrakını
// tamamlatmak için BİR AY termini ile İş Planım'a OTOMATİK eklensin (düğme yok);
// onayı başka bir kullanıcı vermiş olsa da. Bu yüzden eşitleme hem Yüklenici
// sayfasında (açılışta ve onay değişince) hem İş Planım açılırken çalışır ve
// sayfayı açan kullanıcının planına yazar. Her onay (kişi + onay günü) bir kez
// eklenir; iş tamamlanıp silinse de aynı onay için tekrar eklenmez, yeniden onay
// verilirse yeni iş açılır. Onay kaldırılan veya pasife alınan kişinin açık işi
// tamamlandı yapılır. Kişi verisi: modules/yuklenici (yuklenici_kisileri).
const _PE_GECICI_ONAY_ONEK = 'yuklenici-gecici-onay:';

function yukleniciGeciciOnayPlaniniEsitle() {
  const kisiAnahtari = tenantAnahtar('yuklenici_kisileri');
  if (!kisiAnahtari || !tenantAnahtar('planlayici')) return 0;
  const kisiler = oku(kisiAnahtari, []);
  if (!Array.isArray(kisiler)) return 0;
  const kullaniciId = _peKullaniciId();
  if (!kullaniciId) return 0;
  const veri = _pePlanVerisi();
  const benim = veri.gorevler.filter(g => g.olusturanId === kullaniciId && String(g.kaynakAnahtar || '').startsWith(_PE_GECICI_ONAY_ONEK));
  const islenen = Array.isArray(veri.islenenKaynaklar[kullaniciId]) ? veri.islenenKaynaklar[kullaniciId] : [];
  const mevcutAnahtarlar = new Set(benim.map(g => g.kaynakAnahtar).concat(islenen));
  // Eşitleme İş Planım'da da çalıştığı için bağlantı her zaman Yüklenici sayfasına.
  const url = location.pathname.replace(/modules\/[^/]+\/[^/]*$/, 'modules/yuklenici/index.html');
  const gecerli = new Set();
  let degisti = 0;
  kisiler.forEach(k => {
    if (!k || !k.isgOnayBypass || k.pasif) return;
    const onayGunu = String(k.isgOnayTarihi || '').slice(0, 10);
    const anahtar = _PE_GECICI_ONAY_ONEK + k.id + ':' + onayGunu;
    gecerli.add(anahtar);
    if (mevcutAnahtarlar.has(anahtar)) return;
    const baslangic = onayGunu || _peBugun();
    veri.gorevler.push({
      id: rastgeleId(),
      baslik: `Geçici onaylı yüklenici personeli: ${k.adSoyad || ''}${k.firmaAdi ? ' (' + k.firmaAdi + ')' : ''} — eksik evrakları tamamlat`,
      aciklama: [
        'İSG geçici onay ile "Uygun" görünüyor; evrakları tamamlanınca bu işi kapatın.',
        k.isgOnayVeren ? 'Onaylayan: ' + k.isgOnayVeren : '',
        onayGunu ? 'Onay tarihi: ' + gunAyYil(onayGunu) : ''
      ].filter(Boolean).join('\n'),
      baslangicTarihi: baslangic, tarih: planaAyEkle(baslangic, 1), saat: '', oncelik: 'Normal',
      kategori: '', durum: 'Yapılacak', tekrar: 'Bir defalık', sonrakiId: '', tamamlanmaTarihi: '',
      kaynak: 'Yüklenici · İSG geçici onay', kaynakUrl: url, kaynakAnahtar: anahtar,
      olusturanId: kullaniciId, olusturmaTarihi: new Date().toISOString()
    });
    islenen.push(anahtar);
    degisti++;
  });
  veri.islenenKaynaklar[kullaniciId] = islenen;
  benim.forEach(g => {
    if (g.durum !== 'Tamamlandı' && !gecerli.has(g.kaynakAnahtar)) {
      g.durum = 'Tamamlandı'; g.tamamlanmaTarihi = _peBugun();
      g.aciklama = (g.aciklama ? g.aciklama + '\n' : '') + 'Geçici onay kaldırıldı / kişi pasife alındı — otomatik kapatıldı.';
      degisti++;
    }
  });
  if (degisti) yaz(tenantAnahtar('planlayici'), veri);
  return degisti;
}

// ==================== İŞ KAZASI SONRASI İŞE DÖNÜŞ EĞİTİMİ ====================
// Kullanıcı isteği (2026-12-02): "iş kazası sonrası işe dönüş eğitimi için
// hatırlatma". Çalışanların İSG Eğitimlerinin Usul ve Esasları Hakkında
// Yönetmelik md. 11(2): iş kazası sonrası işe dönüşte kazanın sebepleri,
// korunma yolları ve güvenli çalışma yöntemleri hakkında ilave eğitim verilir.
// Kayıp günlü (raporlu) iş kazası geçiren firma personeli için işe dönüş günü
// (kaza tarihi + kayıp gün) termini ile İş Planım'a OTOMATİK iş açılır;
// Eğitim modülünde o kişiye kaza tarihinden sonra "İşe Dönüş Eğitimi"
// girilince iş kendiliğinden tamamlanır. Son 6 ay içindeki kazalar dikkate
// alınır (eski kayıtlar planı doldurmasın). Kullanıcının sildiği iş tekrar
// eklenmez (islenenKaynaklar). Olay/Kaza, Eğitim ve İş Planım açılışında çalışır.
const _PE_ISE_DONUS_ONEK = 'ise-donus-egitimi:';
const _PE_ISE_DONUS_GERIYE_GUN = 183;

function _peGunEkle(iso, gun) {
  const [y, a, g] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y) return '';
  const d = new Date(y, a - 1, g + gun);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// İşe dönüş eğitimi bekleyen kazalar: [{ kaza, personelId, donus, anahtar, verildi }]
function iseDonusEgitimiBekleyenler() {
  const kazaAnahtari = tenantAnahtar('olay_kaza_kayitlari');
  if (!kazaAnahtari) return [];
  const kazalar = oku(kazaAnahtari, []);
  if (!Array.isArray(kazalar)) return [];
  const egitimler = oku(tenantAnahtar('egitim_kayitlari'), []) || [];
  const personel = oku(tenantAnahtar('personel'), []) || [];
  const norm = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
  const sinir = _peGunEkle(_peBugun(), -_PE_ISE_DONUS_GERIYE_GUN);
  const KAZA = ['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi'];
  return kazalar
    .filter(k => k && KAZA.includes(k.olayTipi) && Number(k.kayipGun) > 0 && k.kazaTarihi && String(k.kazaTarihi).slice(0, 10) >= sinir
      && !k.personelFirmaId) // yüklenici / başka firma çalışanı değil
    .map(k => {
      const p = k.personelId ? personel.find(x => x.id === k.personelId)
        : personel.find(x => (k.sicilNo && x.sicilNo && String(x.sicilNo) === String(k.sicilNo)) || (k.adSoyad && norm(x.adSoyad) === norm(k.adSoyad)));
      const personelId = k.personelId || (p && p.id) || '';
      const kazaGunu = String(k.kazaTarihi).slice(0, 10);
      const adSoyad = (p && p.adSoyad) || k.adSoyad || '';
      // Eğitim listeden seçilen personele ya da (işten ayrılmış / listede yok)
      // elle yazılan aynı isme girilmiş olabilir (egitim serbestAd).
      const verildi = egitimler.some(e => e && e.egitimTuruId === 'ise_donus' && String(e.tarih || '') >= kazaGunu &&
        ((personelId && e.personelId === personelId) || (!e.personelId && e.serbestAd && adSoyad && norm(e.serbestAd) === norm(adSoyad))));
      return { kaza: k, personelId, adSoyad, donus: _peGunEkle(kazaGunu, Number(k.kayipGun)), anahtar: _PE_ISE_DONUS_ONEK + k.id, verildi };
    });
}

function iseDonusEgitimiPlaniniEsitle() {
  if (!tenantAnahtar('planlayici')) return 0;
  const kullaniciId = _peKullaniciId();
  if (!kullaniciId) return 0;
  const liste = iseDonusEgitimiBekleyenler();
  const veri = _pePlanVerisi();
  const islenen = Array.isArray(veri.islenenKaynaklar[kullaniciId]) ? veri.islenenKaynaklar[kullaniciId] : [];
  const benim = veri.gorevler.filter(g => g.olusturanId === kullaniciId && String(g.kaynakAnahtar || '').startsWith(_PE_ISE_DONUS_ONEK));
  const url = location.pathname.replace(/modules\/[^/]+\/[^/]*$/, 'modules/egitim/index.html');
  const bugun = _peBugun();
  let degisti = 0;
  liste.forEach(b => {
    const isler = benim.filter(g => g.kaynakAnahtar === b.anahtar);
    const kazaGunu = String(b.kaza.kazaTarihi).slice(0, 10);
    const baslik = `İşe dönüş eğitimi: ${b.adSoyad || 'kazazede'} — ${gunAyYil(kazaGunu)} iş kazası, ${b.kaza.kayipGun} gün rapor`;
    if (b.verildi) {
      isler.forEach(g => { if (g.durum !== 'Tamamlandı') { g.durum = 'Tamamlandı'; g.tamamlanmaTarihi = bugun; degisti++; } });
      return;
    }
    if (!isler.length) {
      if (islenen.includes(b.anahtar)) return;
      const baslangic = _peGunEkle(b.donus, -3) < kazaGunu ? kazaGunu : _peGunEkle(b.donus, -3);
      veri.gorevler.push({
        id: rastgeleId(), baslik,
        aciklama: [
          `Tahmini işe dönüş: ${gunAyYil(b.donus)} (kaza tarihi + ${b.kaza.kayipGun} gün kayıp gün).`,
          'Çalışan işe başlamadan önce kazanın sebepleri, korunma yolları ve güvenli çalışma yöntemleri hakkında işe dönüş eğitimi verilmelidir (Çalışanların İSG Eğitimleri Yönetmeliği md. 11/2).',
          [b.kaza.kayitNo, b.kaza.kazaBolumu || b.kaza.bolum, b.kaza.yaralanmaTuru].filter(Boolean).join(' · '),
          'Eğitim modülünde "İşe Dönüş Eğitimi" girildiğinde bu iş kendiliğinden tamamlanır.'
        ].filter(Boolean).join('\n'),
        baslangicTarihi: baslangic > b.donus ? b.donus : baslangic, tarih: b.donus, saat: '', oncelik: 'Yüksek',
        kategori: 'Eğitim', durum: 'Yapılacak', tekrar: 'Bir defalık', sonrakiId: '', tamamlanmaTarihi: '',
        kaynak: 'Olay / Kaza · işe dönüş eğitimi', kaynakUrl: url, kaynakAnahtar: b.anahtar,
        olusturanId: kullaniciId, olusturmaTarihi: new Date().toISOString()
      });
      islenen.push(b.anahtar);
      degisti++;
      return;
    }
    // Kayıp gün / kaza tarihi düzeltilirse dönüş tarihi güncellenir.
    isler.forEach(g => {
      if (g.durum === 'Tamamlandı') return;
      if (g.tarih !== b.donus || g.baslik !== baslik) {
        g.tarih = b.donus; g.baslik = baslik;
        if (g.baslangicTarihi && g.baslangicTarihi > g.tarih) g.baslangicTarihi = g.tarih;
        degisti++;
      }
    });
  });
  // Kaza silindi / kayıp gün sıfırlandıysa açık iş kapatılır (6 ayı geçmesi kapatmaz).
  const tumKazalar = oku(tenantAnahtar('olay_kaza_kayitlari'), []) || [];
  const halaGecerli = anahtar => {
    const k = tumKazalar.find(x => x && _PE_ISE_DONUS_ONEK + x.id === anahtar);
    return !!k && Number(k.kayipGun) > 0 && k.olayTipi !== 'Ölüm' && k.olayTipi !== 'Ramak Kala';
  };
  benim.forEach(g => {
    if (g.durum !== 'Tamamlandı' && !halaGecerli(g.kaynakAnahtar)) {
      g.durum = 'Tamamlandı'; g.tamamlanmaTarihi = bugun;
      g.aciklama = (g.aciklama ? g.aciklama + '\n' : '') + 'Kaza kaydı değişti / silindi — otomatik kapatıldı.';
      degisti++;
    }
  });
  veri.islenenKaynaklar[kullaniciId] = islenen;
  if (degisti) yaz(tenantAnahtar('planlayici'), veri);
  return degisti;
}

// ==================== RİSK TERMİNLERİ ====================
// Kullanıcı isteği (2026-11-18): "termini gelen riskleri ekranda bana
// hatırlatsın iş planında". En son değerlendirme yılının (bkz. modules/risk
// model.js riskYili: yıl alanı olmayan kayıt 2026) TARİHLİ terminli, açık
// (Kapalı / İptal / Operasyonel olmayan) riskleri, termine 7 gün kala ya da
// termini geçmişse İş Planım'a otomatik eklenir; plan termine 2 gün kala sarı,
// son gün kırmızı, geçince mor yanıp söner. "Sürekli", "Her defasında" gibi
// metin terminler eklenmez. Risk kapatılır / operasyonel yapılır / termini
// değişirse açık iş tamamlanır (yeni termin yaklaşınca yeni iş açılır).
// Kullanıcının sildiği iş aynı termin için tekrar eklenmez (islenenKaynaklar).
const _PE_RISK_TERMIN_ONEK = 'risk-termin:';
const _PE_RISK_HATIRLATMA_GUN = 7;

function _peRiskYili(k) {
  const y = Number(k && k.yil);
  return (Number.isFinite(y) && y >= 2000 && y < 2101 && Math.abs(y * 10 - Math.round(y * 10)) < 1e-6) ? Math.round(y * 10) / 10 : 2026;
}

function riskTerminleriniPlanaEsitle() {
  const riskAnahtari = tenantAnahtar('risk_kayitlari');
  if (!riskAnahtari || !tenantAnahtar('planlayici')) return 0;
  const kullaniciId = _peKullaniciId();
  if (!kullaniciId) return 0;
  const riskler = oku(riskAnahtari, []);
  if (!Array.isArray(riskler)) return 0;
  const yillar = (oku(tenantAnahtar('risk_yillari'), []) || []).map(Number).filter(y => (Number.isFinite(y) && y >= 2000 && y < 2101 && Math.abs(y * 10 - Math.round(y * 10)) < 1e-6));
  const sonYil = Math.max.apply(null, [2026].concat(yillar, riskler.map(_peRiskYili)));
  const bugun = _peBugun();
  const sinir = (() => { const d = new Date(bugun + 'T00:00:00'); d.setDate(d.getDate() + _PE_RISK_HATIRLATMA_GUN); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const url = location.pathname.replace(/(modules\/[^/]+\/)?[^/]*$/, 'modules/risk/index.html');
  const veri = _pePlanVerisi();
  const islenen = Array.isArray(veri.islenenKaynaklar[kullaniciId]) ? veri.islenenKaynaklar[kullaniciId] : [];
  const benim = veri.gorevler.filter(g => g.olusturanId === kullaniciId && String(g.kaynakAnahtar || '').startsWith(_PE_RISK_TERMIN_ONEK));
  const mevcut = new Set(benim.map(g => g.kaynakAnahtar).concat(islenen));
  const gecerli = new Set();
  let degisti = 0;

  riskler.forEach(r => {
    if (!r || _peRiskYili(r) !== sonYil) return;
    if (['Kapalı', 'İptal', 'Operasyonel'].includes(r.durum)) return;
    const termin = String(r.termin || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(termin)) return;
    const anahtar = _PE_RISK_TERMIN_ONEK + r.id + ':' + termin;
    gecerli.add(anahtar);
    if (termin > sinir || mevcut.has(anahtar)) return;
    const gecti = termin < bugun;
    veri.gorevler.push({
      id: rastgeleId(),
      baslik: `Risk termini: ${r.riskNo || ''} — ${r.planlanan || r.tehlike || ''}`.slice(0, 200),
      aciklama: [
        r.bolum ? 'Konu: ' + r.bolum : '', r.yer ? 'Yer: ' + r.yer : '', r.tehlike ? 'Tehlike: ' + r.tehlike : '',
        r.planlanan ? 'Alınacak önlem: ' + r.planlanan : '', r.sorumlu ? 'Sorumlu: ' + r.sorumlu : '',
        'Risk tamamlanınca Risk Değerlendirmesi\'nde durumunu Kapalı (ya da Operasyonel) yapın; bu iş kendiliğinden kapanır.'
      ].filter(Boolean).join('\n'),
      baslangicTarihi: gecti ? termin : bugun, tarih: termin, saat: '', oncelik: gecti ? 'Yüksek' : 'Normal',
      kategori: 'Risk Değerlendirmesi', sorumlu: r.sorumlu || '', durum: 'Yapılacak', tekrar: 'Bir defalık', sonrakiId: '', tamamlanmaTarihi: '',
      kaynak: 'Risk Değerlendirmesi · ' + (r.riskNo || ''), kaynakUrl: url, kaynakAnahtar: anahtar,
      olusturanId: kullaniciId, olusturmaTarihi: new Date().toISOString()
    });
    islenen.push(anahtar);
    degisti++;
  });
  veri.islenenKaynaklar[kullaniciId] = islenen;
  benim.forEach(g => {
    if (g.durum !== 'Tamamlandı' && !gecerli.has(g.kaynakAnahtar)) {
      g.durum = 'Tamamlandı'; g.tamamlanmaTarihi = _peBugun();
      g.aciklama = (g.aciklama ? g.aciklama + '\n' : '') + 'Risk kapatıldı / operasyonel yapıldı / termini değişti — otomatik kapatıldı.';
      degisti++;
    }
  });
  if (degisti) yaz(tenantAnahtar('planlayici'), veri);
  return degisti;
}

// ==================== GAZ DEDEKTÖRÜ KALİBRASYONU ====================
// Kullanıcı isteği (2026-12-17): "dedektör kalibrasyonları 6 ayda bir olacak,
// bir ay öncesinde iş planında uyarı olarak görünsün". Acil Durum > Gaz Ölçüm
// Cihazları'ndaki (gaz_olcum_cihazlari) Hurda/Pasif olmayan cihazların
// sonraki kalibrasyon tarihine 30 gün kala (ya da tarihi geçmişse) İş Planım'a
// otomatik iş açılır; termin = sonraki kalibrasyon tarihi. Yeni kalibrasyon
// girilince sonraki tarih değişir → açık iş kendiliğinden tamamlanır, yeni
// tarih yaklaşınca yeni iş açılır. Kullanıcının sildiği iş aynı tarih için
// tekrar eklenmez (islenenKaynaklar). Acil Durum ve İş Planım açılışında çalışır.
const _PE_GAZ_KAL_ONEK = 'gaz-kalibrasyon:';
const _PE_GAZ_KAL_HATIRLATMA_GUN = 30;

function gazKalibrasyonPlaniniEsitle() {
  const cihazAnahtari = tenantAnahtar('gaz_olcum_cihazlari');
  if (!cihazAnahtari || !tenantAnahtar('planlayici')) return 0;
  const kullaniciId = _peKullaniciId();
  if (!kullaniciId) return 0;
  const cihazlar = oku(cihazAnahtari, []);
  if (!Array.isArray(cihazlar)) return 0;
  const bugun = _peBugun();
  const sinir = _peGunEkle(bugun, _PE_GAZ_KAL_HATIRLATMA_GUN);
  const url = location.pathname.replace(/(modules\/[^/]+\/)?[^/]*$/, 'modules/acil-durum/index.html');
  const veri = _pePlanVerisi();
  const islenen = Array.isArray(veri.islenenKaynaklar[kullaniciId]) ? veri.islenenKaynaklar[kullaniciId] : [];
  const benim = veri.gorevler.filter(g => g.olusturanId === kullaniciId && String(g.kaynakAnahtar || '').startsWith(_PE_GAZ_KAL_ONEK));
  const mevcut = new Set(benim.map(g => g.kaynakAnahtar).concat(islenen));
  const gecerli = new Set();
  let degisti = 0;

  cihazlar.forEach(c => {
    if (!c || ['Hurda', 'Pasif'].includes(c.durum)) return;
    const sonraki = _peIsoTarih(c.sonrakiKalibrasyonTarihi);
    if (!sonraki) return;
    const anahtar = _PE_GAZ_KAL_ONEK + c.id + ':' + sonraki;
    gecerli.add(anahtar);
    if (sonraki > sinir || mevcut.has(anahtar)) return;
    const gecti = sonraki < bugun;
    const ad = [c.ad, c.cihazNo].filter(Boolean).join(' · ');
    veri.gorevler.push({
      id: rastgeleId(),
      baslik: `Gaz dedektörü kalibrasyonu: ${ad} — son tarih ${gunAyYil(sonraki)}`.slice(0, 200),
      aciklama: [
        [c.marka, c.model].filter(Boolean).join(' ') ? 'Cihaz: ' + [c.marka, c.model].filter(Boolean).join(' ') : '',
        c.seriNo ? 'Seri / ürün no: ' + c.seriNo : '',
        c.lokasyon || c.bolum ? 'Yer: ' + [c.bolum, c.lokasyon].filter(Boolean).join(' / ') : '',
        c.sonKalibrasyonTarihi ? 'Son kalibrasyon: ' + gunAyYil(c.sonKalibrasyonTarihi) + (c.periyotAy ? ` (periyot ${c.periyotAy} ay)` : '') : '',
        'Kalibrasyon yapılınca Acil Durum > Gaz Ölçüm Cihazları\'nda kalibrasyon kaydını girin; bu iş kendiliğinden kapanır.'
      ].filter(Boolean).join('\n'),
      baslangicTarihi: gecti ? sonraki : bugun, tarih: sonraki, saat: '', oncelik: gecti ? 'Yüksek' : 'Normal',
      kategori: 'Kalibrasyon', sorumlu: c.sorumluPersonel || '', durum: 'Yapılacak', tekrar: 'Bir defalık', sonrakiId: '', tamamlanmaTarihi: '',
      kaynak: 'Acil Durum · Gaz ölçüm cihazı' + (c.cihazNo ? ' · ' + c.cihazNo : ''), kaynakUrl: url, kaynakAnahtar: anahtar,
      olusturanId: kullaniciId, olusturmaTarihi: new Date().toISOString()
    });
    islenen.push(anahtar);
    degisti++;
  });
  veri.islenenKaynaklar[kullaniciId] = islenen;
  benim.forEach(g => {
    if (g.durum !== 'Tamamlandı' && !gecerli.has(g.kaynakAnahtar)) {
      g.durum = 'Tamamlandı'; g.tamamlanmaTarihi = bugun;
      g.aciklama = (g.aciklama ? g.aciklama + '\n' : '') + 'Yeni kalibrasyon girildi / cihaz pasife alındı — otomatik kapatıldı.';
      degisti++;
    }
  });
  if (degisti) yaz(tenantAnahtar('planlayici'), veri);
  return degisti;
}

function _peKaydet() {
  const v = _peAcikVeri || {};
  const baslik = document.getElementById('peBaslik').value.trim();
  const bas = document.getElementById('peBaslangic').value;
  const bit = document.getElementById('peBitis').value;
  const tekrar = document.getElementById('peTekrar').value;
  const hata = document.getElementById('peHata');
  if (!baslik) { hata.textContent = 'Yapılacak işi yazın.'; return; }
  if (bas && bit && bit < bas) { hata.textContent = 'Planlanan bitiş tarihi başlangıçtan önce olamaz.'; return; }
  if (tekrar !== 'Bir defalık' && !bas && !bit) { hata.textContent = 'Tekrarlayan iş için başlangıç veya bitiş tarihi girin.'; return; }
  _peIsEkle({
    baslik, aciklama: document.getElementById('peAciklama').value.trim(),
    baslangicTarihi: bas, tarih: bit, oncelik: document.getElementById('peOncelik').value, tekrar,
    sorumlu: document.getElementById('peSorumlu').value.trim(),
    kaynak: v.kaynak, kaynakUrl: v.url, kaynakAnahtar: v.anahtar
  });
  document.getElementById('peKatman').classList.remove('acik');
  // Aynı kaydın düğmelerini yerinde "Planımda" yap (tablo yeniden çizilmeden).
  document.querySelectorAll('[data-plan-anahtar]').forEach(b => {
    if (b.getAttribute('data-plan-anahtar') !== v.anahtar) return;
    b.textContent = '📝 Planımda';
    b.style.color = '#047857'; b.style.fontWeight = '700';
    b.title = "Bu kayıt İş Planım'da var. Tekrar eklemek için tıklayın.";
  });
}

document.addEventListener('click', e => {
  const btn = e.target.closest && e.target.closest('[data-plana-ekle]');
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  try { planaEkleModaliAc(JSON.parse(decodeURIComponent(btn.getAttribute('data-plana-ekle')))); }
  catch (hata) { console.error('İş Planım düğmesi okunamadı:', hata); }
}, true);
