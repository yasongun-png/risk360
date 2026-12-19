// İSG Kurulu > Üye Atamaları sekmesi (index.html). Veri ve kurallar: atama.js.

let _atmDuzenlenenId = null;
let _atmBelge = '';
let _atmSonStandart = '';

function _atmKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
const _atmEl = id => document.getElementById(id);

const ATAMA_EXPORT_KOLONLARI = [
  { anahtar: 'atamaNo', baslik: 'Atama No' }, { anahtar: 'adSoyad', baslik: 'Ad Soyad' }, { anahtar: 'unvan', baslik: 'Unvan' },
  { anahtar: 'birim', baslik: 'Birim' }, { anahtar: 'kuruldakiGorev', baslik: 'Kuruldaki Görevi' }, { anahtar: 'karsilik', baslik: 'Yönetmelikteki Karşılığı' },
  { anahtar: 'belirlemeYontemi', baslik: 'Belirlenme Şekli' }, { anahtar: 'atamaTarihi', baslik: 'Atama Tarihi' }, { anahtar: 'tebligTarihi', baslik: 'Tebliğ Tarihi' },
  { anahtar: 'egitimTarihi', baslik: 'Kurul Eğitimi' }, { anahtar: 'bitisTarihi', baslik: 'Görev Bitişi' }, { anahtar: 'eksikler', baslik: 'Eksikler' }
];

function kurulAtamaSekmesiniBaslat() {
  _atmEl('atamaBolumu').innerHTML = `
    <div id="atamaBekleyen"></div>
    <div class="form-bolum-baslik">Kurulun Oluşumu (Yönetmelik Madde 6)</div>
    <div class="tablo-scroll"><table class="veri-tablosu"><thead><tr><th>Bent</th><th>Üye</th><th>Asıl</th><th>Yedek</th><th>Durum</th></tr></thead><tbody id="atamaOlusumGovde"></tbody></table></div>
    <div class="arac-cubugu" style="margin-top:18px;">
      <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
        <input type="text" id="atamaArama" class="arama-kutusu" placeholder="Ad, unvan veya göreve göre ara...">
        <label style="display:flex; gap:6px; align-items:center; margin:0; font-weight:400;"><input type="checkbox" id="atamaBitenler" style="width:auto; margin:0;"> Görevi sona erenleri göster</label>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="birincil" id="atamaYeniBtn" style="width:auto;">+ Üye Ata</button>
        <button type="button" class="ikincil" id="atamaTumYazilarBtn" title="Listede görünen üyelerin atama yazıları tek Word dosyasında">📄 Atama Yazıları (Word)</button>
        <button type="button" class="ikincil" id="atamaAktarBtn" title="Planlanan toplantının imza listesine atanmış üyeleri ekler, görev ve unvanları günceller">Planlanan Toplantıya Aktar</button>
        <button type="button" class="ikincil" id="atamaExcelBtn">Dışa Aktar</button>
      </div>
    </div>
    <div id="atamaSayi" style="font-size:12px; color:var(--metin-soluk); margin-bottom:6px;"></div>
    <div class="tablo-scroll"><table class="veri-tablosu"><thead><tr><th>İşlemler</th><th>Atama No</th><th>Personel</th><th>Kuruldaki Görevi</th><th>Atama</th><th>Tebliğ</th><th>Kurul Eğitimi</th><th>Durum</th></tr></thead><tbody id="atamaGovde"></tbody></table></div>
    <div class="bos-durum" id="atamaBosDurum"></div>`;

  const modal = document.createElement('div');
  modal.className = 'modal-katman';
  modal.id = 'atamaModalKatman';
  modal.innerHTML = `
    <div class="modal-kutu" style="max-width:720px;">
      <h3 id="atamaModalBaslik">Kurul Üyesi Ata</h3>
      <form id="atamaForm">
        <label for="atmAdSoyad">Ad Soyad</label>
        <input type="text" id="atmAdSoyad" list="atmPersonelListesi" autocomplete="off" placeholder="Personel listesinden seçin veya yazın">
        <datalist id="atmPersonelListesi"></datalist>
        <div class="alan-hatasi" id="atmAdSoyadHata" style="color:var(--hata); font-size:12px; margin-top:-12px; margin-bottom:10px;"></div>
        <div class="form-satir-ikili">
          <div><label for="atmUnvan">Unvan</label><input type="text" id="atmUnvan"></div>
          <div><label for="atmBirim">Birim</label><input type="text" id="atmBirim"></div>
        </div>
        <label for="atmGorev">Kuruldaki Görevi</label>
        <select id="atmGorev"></select>
        <div class="alan-hatasi" id="atmGorevHata" style="color:var(--hata); font-size:12px; margin-top:-12px; margin-bottom:10px;"></div>
        <div id="atmKarsilik" style="font-size:12px; color:var(--metin-soluk); margin:-8px 0 12px;"></div>
        <div class="form-satir-ikili">
          <div><label for="atmYontem">Belirlenme Şekli</label><select id="atmYontem"><option value="">— Belirtilmedi —</option><option value="Atama">İşveren ataması</option><option value="Seçim">Seçim</option></select></div>
          <div><label for="atmSecim">Seçim Tarihi</label><input type="date" id="atmSecim"></div>
        </div>
        <div class="form-satir-ikili">
          <div><label for="atmAtama">Atama Tarihi</label><input type="date" id="atmAtama"></div>
          <div><label for="atmAtayan">Atayan <span style="color:var(--metin-soluk); font-weight:400;">(boşsa Kurul Başkanı)</span></label><input type="text" id="atmAtayan"></div>
        </div>
        <div class="form-satir-ikili">
          <div><label for="atmTeblig">Tebliğ Tarihi</label><input type="date" id="atmTeblig"></div>
          <div><label for="atmEgitim">Kurul Üyesi Eğitimi Tarihi <span style="color:var(--metin-soluk); font-weight:400;">(Madde 7)</span></label><input type="date" id="atmEgitim"></div>
        </div>
        <label for="atmEposta">E-posta <span style="color:var(--metin-soluk); font-weight:400;">(toplantı daveti için)</span></label>
        <input type="email" id="atmEposta">
        <label for="atmGorevler">Üyenin Görevleri <span style="color:var(--metin-soluk); font-weight:400;">(her satır bir madde; atama yazısına aynen yazılır)</span></label>
        <textarea id="atmGorevler" rows="9"></textarea>
        <button type="button" class="ikincil" id="atmGorevSifirla" style="width:auto; margin-bottom:12px;">Standart görevlere dön</button>
        <details style="margin-bottom:14px;"><summary style="cursor:pointer; font-size:13px;">Yazıya kendiliğinden eklenen kurul görevleri ve sorumluluklar</summary><div id="atmOrtak" style="font-size:12px; margin-top:8px;"></div></details>
        <div id="atmBelgeAlani"></div>
        <div class="form-satir-ikili">
          <div><label for="atmBitis">Görev Bitiş Tarihi <span style="color:var(--metin-soluk); font-weight:400;">(sürüyorsa boş)</span></label><input type="date" id="atmBitis">
            <div class="alan-hatasi" id="atmBitisHata" style="color:var(--hata); font-size:12px; margin-top:-12px; margin-bottom:10px;"></div></div>
          <div><label for="atmBitisNedeni">Bitiş Nedeni</label><input type="text" id="atmBitisNedeni" placeholder="ör. İşten ayrıldı, yerine atama yapıldı"></div>
        </div>
        <label for="atmNotlar">Notlar</label>
        <textarea id="atmNotlar"></textarea>
        <div class="modal-eylemler"><button type="button" class="ikincil" id="atmIptal">İptal</button><button type="submit" class="birincil">Kaydet</button></div>
      </form>
      <button type="button" class="tablo-buton" id="atmKapat" style="position:absolute; top:20px; right:24px;">✕</button>
    </div>`;
  document.body.appendChild(modal);

  _atmEl('atmBelgeAlani').innerHTML = belgeYukleyiciHtml('atmBelge', 'İmzalı Atama Yazısı');
  belgeYukleyiciBagla('atmBelge', async dosya => {
    try {
      const f = aktifFirmaGetir();
      _atmBelge = await belgeDosyasiIsle(dosya, f ? f.slug : '');
      _atmBelgeCiz();
    } catch (hata) { alert(hata.message || 'Belge yüklenemedi.'); }
  });

  _atmEl('atamaYeniBtn').addEventListener('click', () => atamaModalAc());
  _atmEl('atmIptal').addEventListener('click', atamaModalKapat);
  _atmEl('atmKapat').addEventListener('click', atamaModalKapat);
  _atmEl('atamaForm').addEventListener('submit', _atamaFormGonderildi);
  _atmEl('atamaArama').addEventListener('input', atamaListesiniCiz);
  _atmEl('atamaBitenler').addEventListener('change', atamaListesiniCiz);
  _atmEl('atmGorev').addEventListener('change', () => _atmGorevDegisti(true));
  _atmEl('atmGorevSifirla').addEventListener('click', () => { _atmEl('atmGorevler').value = _atmSonStandart; });
  _atmEl('atmAdSoyad').addEventListener('change', () => {
    const p = oku(tenantAnahtar('personel'), []).find(x => _atamaAdNormal(x.adSoyad) === _atamaAdNormal(_atmEl('atmAdSoyad').value));
    if (!p) return;
    if (!_atmEl('atmUnvan').value) _atmEl('atmUnvan').value = p.gorev || '';
    if (!_atmEl('atmBirim').value) _atmEl('atmBirim').value = p.bolum || '';
  });
  _atmEl('atamaTumYazilarBtn').addEventListener('click', () => _atmYaziUret(_atmGorunenler()));
  _atmEl('atamaAktarBtn').addEventListener('click', _atmToplantiyaAktar);
  _atmEl('atamaExcelBtn').addEventListener('click', () => excelDisaAktar(_atmGorunenler().map(a => Object.assign({}, a, {
    karsilik: [kurulUyeKategorisi(a.kuruldakiGorev).ad, kurulUyeKategorisi(a.kuruldakiGorev).bent].filter(Boolean).join(' — '),
    atamaTarihi: gunAyYil(a.atamaTarihi), tebligTarihi: gunAyYil(a.tebligTarihi), egitimTarihi: gunAyYil(a.egitimTarihi), bitisTarihi: gunAyYil(a.bitisTarihi),
    eksikler: kurulAtamaEksikleri(a).join(', ')
  })), ATAMA_EXPORT_KOLONLARI, 'kurul_uye_atamalari.xlsx'));
  _atmEl('atamaGovde').addEventListener('click', _atmSatirTiklandi);
}

function atamaSekmesiniCiz() {
  const { toplanti, uyeler } = kurulAtamasizUyeler();
  _atmEl('atamaBekleyen').innerHTML = uyeler.length ? `
    <div style="border:1px solid #fcd34d; background:#fffbeb; color:#78350f; border-radius:8px; padding:10px 14px; margin-bottom:14px; font-size:13px; display:flex; gap:12px; align-items:center; justify-content:space-between; flex-wrap:wrap;">
      <span><b>${_atmKacir(toplanti.toplantiNo)}</b> toplantısının listesindeki ${uyeler.length} kişinin atama kaydı yok.</span>
      <button type="button" class="ikincil" id="atamaListedenAlBtn" style="width:auto;">Atama Kaydı Oluştur</button>
    </div>` : '';
  if (uyeler.length) _atmEl('atamaListedenAlBtn').addEventListener('click', async e => {
    e.target.disabled = true;
    const s = await kurulAtamalariListedenAl();
    if (!s.basarili) alert('Atamalar buluta kaydedilemedi, tekrar deneyin.');
    atamaSekmesiniCiz();
  });

  const RENK = { tamam: 'rozet-uygun', uyari: 'rozet-yaklasiyor', eksik: 'rozet-eksik', bilgi: 'rozet-normal' };
  const adlar = l => l.map(u => _atmKacir(u.adSoyad)).join(', ') || '-';
  _atmEl('atamaOlusumGovde').innerHTML = kurulOlusumDurumu().map(b => `<tr><td>${b.bent}</td><td style="white-space:normal;">${_atmKacir(b.ad)}</td><td style="white-space:normal;">${adlar(b.asil)}</td><td style="white-space:normal;">${b.yedekli ? adlar(b.yedek) : '<span style="color:var(--metin-soluk);">aranmaz</span>'}</td><td><span class="genel-rozet ${RENK[b.durum]}">${_atmKacir(b.mesaj)}</span></td></tr>`).join('');
  atamaListesiniCiz();
}

function _atmGorunenler() {
  const q = _atamaAdNormal(_atmEl('atamaArama').value);
  return kurulAtamalariGetir(!_atmEl('atamaBitenler').checked)
    .filter(a => !q || _atamaAdNormal([a.adSoyad, a.unvan, a.birim, a.kuruldakiGorev].join(' ')).includes(q));
}

function atamaListesiniCiz() {
  const liste = _atmGorunenler();
  _atmEl('atamaSayi').textContent = `${liste.length} üye gösteriliyor`;
  _atmEl('atamaBosDurum').classList.toggle('gorunur', !liste.length);
  _atmEl('atamaBosDurum').textContent = 'Gösterilecek üye ataması yok.';
  const tarih = t => t ? gunAyYil(t) : '<span style="color:var(--metin-soluk);">-</span>';
  _atmEl('atamaGovde').innerHTML = liste.map((a, i) => {
    const kat = kurulUyeKategorisi(a.kuruldakiGorev), eksik = kurulAtamaEksikleri(a), aktif = kurulAtamaAktifMi(a);
    const durum = !aktif ? `<span class="genel-rozet rozet-pasif">Sona erdi ${gunAyYil(a.bitisTarihi)}</span>`
      : eksik.length ? `<span class="genel-rozet rozet-yaklasiyor" title="Eksik: ${_atmKacir(eksik.join(', '))}">${eksik.length} eksik</span><div style="font-size:11px; color:var(--metin-soluk);">${_atmKacir(eksik.join(', '))}</div>`
        : '<span class="genel-rozet rozet-uygun">Tamam</span>';
    return `<tr>
      <td>
        <button type="button" class="tablo-buton" data-is="yazi" data-id="${a.id}">Atama Yazısı</button>
        ${a.imzaliBelgeUrl ? `<button type="button" class="tablo-buton" data-is="belge" data-id="${a.id}">İmzalı</button>` : ''}
        <button type="button" class="tablo-buton" data-is="duzenle" data-id="${a.id}">Düzenle</button>
        ${aktif ? `<button type="button" class="tablo-buton" data-is="yukari" data-id="${a.id}" title="Yukarı taşı">▲</button><button type="button" class="tablo-buton" data-is="asagi" data-id="${a.id}" title="Aşağı taşı">▼</button>` : ''}
        <button type="button" class="tablo-buton sil" data-is="sil" data-id="${a.id}">Sil</button>
      </td>
      <td>${_atmKacir(a.atamaNo || '-')}</td>
      <td style="white-space:normal;"><b>${_atmKacir(a.adSoyad)}</b><div style="font-size:12px; color:var(--metin-soluk);">${_atmKacir([a.unvan, a.birim].filter(Boolean).join(' / '))}</div></td>
      <td style="white-space:normal;">${_atmKacir(a.kuruldakiGorev)}${kat.bent ? `<div style="font-size:12px; color:var(--metin-soluk);">${_atmKacir(kat.bent)}</div>` : ''}</td>
      <td>${tarih(a.atamaTarihi)}</td><td>${tarih(a.tebligTarihi)}</td><td>${tarih(a.egitimTarihi)}</td>
      <td style="white-space:normal;">${durum}</td>
    </tr>`;
  }).join('');
}

async function _atmYaziUret(liste) {
  try { await kurulAtamaYazisiWordOlustur(liste); }
  catch (hata) { console.error(hata); alert('Atama yazısı üretilemedi: ' + (hata.message || hata)); }
}

async function _atmSatirTiklandi(e) {
  const btn = e.target.closest('[data-is]');
  if (!btn) return;
  const id = btn.getAttribute('data-id'), is = btn.getAttribute('data-is');
  const a = kurulAtamaTumunuGetir().find(x => x.id === id);
  if (!a) return;
  if (is === 'yazi') return _atmYaziUret([a]);
  if (is === 'belge') return belgeDosyasiniAc(a.imzaliBelgeUrl);
  if (is === 'duzenle') return atamaModalAc(a);
  if (is === 'yukari' || is === 'asagi') { kurulAtamaTasi(id, is === 'yukari' ? -1 : 1); atamaListesiniCiz(); return; }
  if (is === 'sil' && await onayModali(`${a.adSoyad} için atama kaydı silinsin mi? Üyelik sona erdiyse silmek yerine Düzenle'den görev bitiş tarihi girin; geçmiş kaydı kalır.`, 'Sil')) {
    kurulAtamaSil(id);
    atamaSekmesiniCiz();
  }
}

async function _atmToplantiyaAktar() {
  const d = await kurulAtamalariToplantiyaAktar(true);
  if (!d.toplanti) { alert('"Planlandı" durumunda toplantı yok. Yeni toplantı eklediğinizde atanmış üyeler listesine kendiliğinden gelir.'); return; }
  const not = d.kalanlar.length ? ` Görevi sona erdiği halde listede duranlar (elle çıkarın): ${d.kalanlar.join(', ')}.` : '';
  if (!d.eklenen && !d.guncellenen) { alert(`${d.toplanti.toplantiNo} toplantısının listesi atamalarla aynı.${not}`); return; }
  if (!(await onayModali(`${d.toplanti.toplantiNo} toplantısının imza listesine ${d.eklenen} üye eklenecek, ${d.guncellenen} üyenin bilgisi güncellenecek.${not} Devam edilsin mi?`, 'Aktar'))) return;
  const s = await kurulAtamalariToplantiyaAktar(false);
  if (s.hata) alert('Aktarım buluta kaydedilemedi, tekrar deneyin.');
  atamaSekmesiniCiz();
}

function _atmBelgeCiz() {
  _atmEl('atmBelgeOnizleme').innerHTML = belgeOnizlemeHtml('atmBelge', !!_atmBelge);
  if (!_atmBelge) return;
  _atmEl('atmBelgeAcLink').addEventListener('click', e => { e.preventDefault(); belgeDosyasiniAc(_atmBelge); });
  _atmEl('atmBelgeKaldirBtn').addEventListener('click', () => { _atmBelge = ''; _atmBelgeCiz(); });
}

// Görev seçilince yönetmelik karşılığı, standart görevler ve yedek sorumluluğu
// yenilenir; kullanıcı görev metnini değiştirdiyse metnine dokunulmaz.
function _atmGorevDegisti(kullanicidan) {
  const gorev = _atmEl('atmGorev').value;
  const kat = kurulUyeKategorisi(gorev), yedek = kurulUyeYedekMi(gorev);
  const alan = _atmEl('atmGorevler'), standart = kat.gorevler.join('\n');
  _atmEl('atmKarsilik').textContent = gorev ? `Yönetmelikteki karşılığı: ${kat.ad}${kat.bent ? ' — ' + kat.bent : ''}${yedek ? ', yedek üye (Madde 6/6)' : ''}` +
    (kat.kod === 'formen' ? '. Formen, ustabaşı ve ustaların yarıdan fazlasının katıldığı toplantıda açık oyla seçilir; seçilemezse işveren atar (Madde 6/5).' : '') : '';
  if (!alan.value.trim() || alan.value.trim() === _atmSonStandart.trim()) alan.value = standart;
  _atmSonStandart = standart;
  if (kullanicidan && !_atmEl('atmYontem').value) _atmEl('atmYontem').value = kat.yontem;
  const liste = l => '<ol style="margin:4px 0 10px 18px; padding:0;">' + l.map(g => `<li>${_atmKacir(g)}</li>`).join('') + '</ol>';
  _atmEl('atmOrtak').innerHTML = '<b>Kurulun görev ve yetkileri (Madde 8)</b>' + liste(KURUL_ORTAK_GOREVLER) +
    '<b>Üyenin sorumlulukları</b>' + liste((yedek ? [KURUL_YEDEK_SORUMLULUGU] : []).concat(KURUL_UYE_SORUMLULUKLARI));
}

const _ATM_ALANLAR = {
  atmAdSoyad: 'adSoyad', atmUnvan: 'unvan', atmBirim: 'birim', atmYontem: 'belirlemeYontemi', atmSecim: 'secimTarihi', atmAtama: 'atamaTarihi',
  atmAtayan: 'atayan', atmTeblig: 'tebligTarihi', atmEgitim: 'egitimTarihi', atmEposta: 'eposta', atmBitis: 'bitisTarihi', atmBitisNedeni: 'bitisNedeni', atmNotlar: 'notlar'
};

function atamaModalAc(a) {
  _atmDuzenlenenId = a ? a.id : null;
  _atmBelge = a ? a.imzaliBelgeUrl || '' : '';
  _atmSonStandart = '';
  document.querySelectorAll('#atamaForm .alan-hatasi').forEach(el => { el.textContent = ''; });
  _atmEl('atamaModalBaslik').textContent = a ? 'Kurul Üyesi Atamasını Düzenle' : 'Kurul Üyesi Ata';
  Object.keys(_ATM_ALANLAR).forEach(id => { _atmEl(id).value = a ? a[_ATM_ALANLAR[id]] || '' : ''; });
  _atmEl('atmPersonelListesi').innerHTML = oku(tenantAnahtar('personel'), []).map(p => `<option value="${_atmKacir(p.adSoyad)}">${_atmKacir(p.gorev || '')}</option>`).join('');
  _atmEl('atmGorev').innerHTML = kuruldakiGorevOptionlari(a ? a.kuruldakiGorev : '', _atmKacir);
  _atmEl('atmGorevler').value = a ? a.ozelGorevler || '' : '';
  _atmGorevDegisti(false);
  _atmBelgeCiz();
  _atmEl('atamaModalKatman').classList.add('acik');
}

function atamaModalKapat() {
  _atmEl('atamaModalKatman').classList.remove('acik');
  _atmDuzenlenenId = null;
}

function _atamaFormGonderildi(e) {
  e.preventDefault();
  document.querySelectorAll('#atamaForm .alan-hatasi').forEach(el => { el.textContent = ''; });
  const v = { kuruldakiGorev: _atmEl('atmGorev').value, imzaliBelgeUrl: _atmBelge };
  if (_atmDuzenlenenId) v.id = _atmDuzenlenenId;
  Object.keys(_ATM_ALANLAR).forEach(id => { v[_ATM_ALANLAR[id]] = _atmEl(id).value; });
  const gorevler = _atmEl('atmGorevler').value.trim();
  v.ozelGorevler = gorevler === _atmSonStandart.trim() ? '' : gorevler;
  const s = kurulAtamaKaydet(v);
  if (!s.basarili) {
    Object.keys(s.hatalar).forEach(k => { const el = _atmEl(k + 'Hata'); if (el) el.textContent = s.hatalar[k]; });
    return;
  }
  atamaModalKapat();
  atamaSekmesiniCiz();
}
