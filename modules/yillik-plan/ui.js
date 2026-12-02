// Yıllık Değerlendirme ve Planlama ekranının DOM işlemleri.

let _aktifSekme = 'egitim';
let _yilPlanFirma = null;

// İçe aktarma sütun tanımları — modülün kendi "Excel" (data-export) çıktısıyla
// aynı başlıkları kullanır, böylece daha önce dışa aktarılmış bir dosya
// (veya eski sistemden gelen aynı formattaki bir dosya) doğrudan geri
// yüklenebilir. Ay sütunları "months.<Ay>" noktalı anahtarla eşleşir,
// _duzSatiriAyHaritasinaCevir bunu gerçek months haritasına çevirir.
const YILLIK_EGITIM_IMPORT_KOLONLARI = [
  { anahtar: 'topic', baslik: 'Eğitim Konusu' },
  ...AYLAR.map(ay => ({ anahtar: 'months.' + ay, baslik: ay })),
  { anahtar: 'target', baslik: 'Hedef Grup' },
  { anahtar: 'duration', baslik: 'Süre' },
  { anahtar: 'trainer', baslik: 'Eğitici' },
  { anahtar: 'status', baslik: 'Durum' },
  { anahtar: 'notes', baslik: 'Açıklama' }
];

const YILLIK_CALISMA_IMPORT_KOLONLARI = [
  { anahtar: 'activity', baslik: 'Analizler / Kontroller', esanlamlar: ['Faaliyet'] },
  ...AYLAR.map(ay => ({ anahtar: 'months.' + ay, baslik: ay })),
  { anahtar: 'responsible', baslik: 'Sorumlu' },
  { anahtar: 'status', baslik: 'Durum' },
  { anahtar: 'notes', baslik: 'Açıklama' }
];

function _duzSatiriAyHaritasinaCevir(duzSatir) {
  const months = bosAyHaritasi();
  AYLAR.forEach(ay => { months[ay] = !!String(duzSatir['months.' + ay] || '').trim(); });
  const veriler = Object.assign({}, duzSatir, { months });
  AYLAR.forEach(ay => delete veriler['months.' + ay]);
  return veriler;
}

function kacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function _yil() {
  return document.getElementById('yilSecimi').value;
}

function yillikPlanSayfasiniBaslat(firma) {
  _yilPlanFirma = firma;

  const yilSecimi = document.getElementById('yilSecimi');
  const buYil = new Date().getFullYear();
  // Kullanıcı isteği (2026-12-02): "yıl yıl ayrı seçme yapabileyim" — son 5 yıl + 2 yıl ileri.
  for (let y = buYil - 5; y <= buYil + 2; y++) {
    const secenek = document.createElement('option');
    secenek.value = y;
    secenek.textContent = y;
    if (y === buYil) secenek.selected = true;
    yilSecimi.appendChild(secenek);
  }
  yilSecimi.addEventListener('change', tumunuCiz);

  document.getElementById('sekmeEgitim').addEventListener('click', () => sekmeDegistir('egitim'));
  document.getElementById('sekmeCalisma').addEventListener('click', () => sekmeDegistir('calisma'));
  document.getElementById('sekmeRapor').addEventListener('click', () => sekmeDegistir('rapor'));

  document.getElementById('egitimSatiriEkleBtn').addEventListener('click', () => { egitimPlaniEkle(_yil()); renderEgitim(); });
  document.getElementById('calismaSatiriEkleBtn').addEventListener('click', () => { calismaPlaniEkle(_yil()); renderCalisma(); });
  document.getElementById('raporSatiriEkleBtn').addEventListener('click', () => { raporSatiriEkle(_yil()); renderRapor(); });
  document.getElementById('modulVerisiBtn').addEventListener('click', _modulVerisiAc);
  document.getElementById('modulVerisiIptal').addEventListener('click', () => document.getElementById('modulVerisiKatman').classList.remove('acik'));
  document.getElementById('modulVerisiKaydet').addEventListener('click', _modulVerisiKaydet);

  document.querySelectorAll('[data-export]').forEach(btn => btn.addEventListener('click', () => disaAktar(btn.getAttribute('data-export'))));
  document.querySelectorAll('[data-print]').forEach(btn => btn.addEventListener('click', () => yazdir(btn.getAttribute('data-print'))));

  document.querySelectorAll('[data-import]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelector(`[data-import-dosya="${btn.getAttribute('data-import')}"]`).click();
    });
  });
  document.querySelectorAll('[data-import-dosya]').forEach(input => {
    input.addEventListener('change', e => iceAktarDosyaSecildi(input.getAttribute('data-import-dosya'), e));
  });

  sekmeDegistir('egitim');
}

function sekmeDegistir(sekme) {
  _aktifSekme = sekme;
  document.getElementById('sekmeEgitim').classList.toggle('sekme-seciliDegil', sekme !== 'egitim');
  document.getElementById('sekmeCalisma').classList.toggle('sekme-seciliDegil', sekme !== 'calisma');
  document.getElementById('sekmeRapor').classList.toggle('sekme-seciliDegil', sekme !== 'rapor');
  document.getElementById('panelEgitim').style.display = sekme === 'egitim' ? '' : 'none';
  document.getElementById('panelCalisma').style.display = sekme === 'calisma' ? '' : 'none';
  document.getElementById('panelRapor').style.display = sekme === 'rapor' ? '' : 'none';
  tumunuCiz();
}

function tumunuCiz() {
  if (_aktifSekme === 'egitim') renderEgitim();
  else if (_aktifSekme === 'calisma') renderCalisma();
  else renderRapor();
}

function _istatistikleriCiz(satirlar) {
  const ist = planIstatistikleriHesapla(satirlar);
  document.getElementById('stToplam').textContent = ist.toplam;
  document.getElementById('stAyToplami').textContent = ist.ayToplami;
  document.getElementById('stTamamlanan').textContent = ist.tamamlanan;
  document.getElementById('stYilEtiketi').textContent = _yil();
}

function _ayHucreleriCiz(satir) {
  return AYLAR.map(ay => `
    <td class="center">
      <span class="check ${satir.months[ay] ? 'on' : ''}" data-ay-toggle="${satir.id}" data-ay="${ay}">${satir.months[ay] ? 'X' : ''}</span>
    </td>
  `).join('');
}

function renderEgitim() {
  const yil = _yil();
  const satirlar = egitimPlaniYilGetir(yil);
  _istatistikleriCiz(satirlar);

  const kutu = document.getElementById('egitimTablosu');
  const basliklar = `<tr><th style="width:50px">No</th><th>Eğitim Konusu</th>${AYLAR.map(a => `<th class="month">${a}</th>`).join('')}<th>Hedef Grup</th><th>Süre</th><th>Eğitici</th><th>Durum</th><th>Açıklama</th><th>İşlem</th></tr>`;

  const govde = satirlar.map((s, i) => `
    <tr>
      <td class="center">${i + 1}</td>
      <td><input data-alan="topic" data-id="${s.id}" value="${kacir(s.topic)}"></td>
      ${_ayHucreleriCiz(s)}
      <td><input data-alan="target" data-id="${s.id}" value="${kacir(s.target)}"></td>
      <td><input data-alan="duration" data-id="${s.id}" value="${kacir(s.duration)}"></td>
      <td><input data-alan="trainer" data-id="${s.id}" value="${kacir(s.trainer)}"></td>
      <td>
        <select data-alan="status" data-id="${s.id}">
          ${EGITIM_PLANI_DURUMLARI.map(d => `<option ${s.status === d ? 'selected' : ''}>${d}</option>`).join('')}
        </select>
      </td>
      <td><input data-alan="notes" data-id="${s.id}" value="${kacir(s.notes)}"></td>
      <td><button class="tablo-buton sil" data-sil="${s.id}">Sil</button></td>
    </tr>
  `).join('');

  kutu.innerHTML = satirlar.length
    ? `<table><thead>${basliklar}</thead><tbody>${govde}</tbody></table>`
    : '<div class="bos-durum gorunur">Bu yıl için henüz eğitim planı satırı eklenmedi.</div>';

  _girdileriBagla(kutu, 'egitim');
}

function renderCalisma() {
  const yil = _yil();
  const satirlar = calismaPlaniYilGetir(yil);
  _istatistikleriCiz(satirlar);

  const kutu = document.getElementById('calismaTablosu');
  const basliklar = `<tr><th style="width:50px">No</th><th>Analizler / Kontroller</th>${AYLAR.map(a => `<th class="month">${a}</th>`).join('')}<th>Sorumlu</th><th>Durum</th><th>Açıklama</th><th>İşlem</th></tr>`;

  const govde = satirlar.map((s, i) => `
    <tr>
      <td class="center">${i + 1}</td>
      <td><input data-alan="activity" data-id="${s.id}" value="${kacir(s.activity)}"></td>
      ${_ayHucreleriCiz(s)}
      <td><input data-alan="responsible" data-id="${s.id}" value="${kacir(s.responsible)}"></td>
      <td>
        <select data-alan="status" data-id="${s.id}">
          ${CALISMA_PLANI_DURUMLARI.map(d => `<option ${s.status === d ? 'selected' : ''}>${d}</option>`).join('')}
        </select>
      </td>
      <td><input data-alan="notes" data-id="${s.id}" value="${kacir(s.notes)}"></td>
      <td><button class="tablo-buton sil" data-sil="${s.id}">Sil</button></td>
    </tr>
  `).join('');

  kutu.innerHTML = satirlar.length
    ? `<table><thead>${basliklar}</thead><tbody>${govde}</tbody></table>`
    : '<div class="bos-durum gorunur">Bu yıl için henüz çalışma planı satırı eklenmedi.</div>';

  _girdileriBagla(kutu, 'calisma');
}

function _girdileriBagla(kutu, tur) {
  const yil = _yil();
  const guncelle = tur === 'egitim' ? egitimPlaniGuncelle : calismaPlaniGuncelle;
  const sil = tur === 'egitim' ? egitimPlaniSil : calismaPlaniSil;
  const yenidenCiz = tur === 'egitim' ? renderEgitim : renderCalisma;

  kutu.querySelectorAll('[data-alan]').forEach(el => {
    el.addEventListener('change', () => {
      guncelle(yil, el.getAttribute('data-id'), el.getAttribute('data-alan'), el.value);
      if (el.getAttribute('data-alan') === 'status') yenidenCiz();
      else _istatistikleriCiz(tur === 'egitim' ? egitimPlaniYilGetir(yil) : calismaPlaniYilGetir(yil));
    });
  });

  kutu.querySelectorAll('[data-ay-toggle]').forEach(el => {
    el.addEventListener('click', () => {
      const yeniDeger = el.classList.contains('on') ? false : true;
      guncelle(yil, el.getAttribute('data-ay-toggle'), 'months.' + el.getAttribute('data-ay'), yeniDeger);
      yenidenCiz();
    });
  });

  kutu.querySelectorAll('[data-sil]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (await onayModali('Bu satırı silmek istediğinize emin misiniz?', 'Sil')) {
        sil(yil, btn.getAttribute('data-sil'));
        yenidenCiz();
      }
    });
  });
}

// Kullanıcı isteği (2026-12-02): "içerikleri de aktar birebir olarak 2026 için" —
// gönderilen 2026 rapor başlığındaki firma bilgileri (Bagfaş). Yalnızca Bagfaş
// firmasında, 2026 raporunda ve BOŞ (ya da otomatik varsayılan) alanlara bir kez
// yazılır; kullanıcının girdiği değerin üzerine yazılmaz.
const _RAPOR_BAGFAS_2026 = {
  company: 'BAGFAS Bandırma Gübre Fabrikaları A.Ş.',
  sgk: [
    'BAGFAŞ BANDIRMA GÜBRE FABRİKALARI A.Ş.  22015010100268880100403000 / 23600010100441830100432000',
    'BAGFAŞ SERVİS PAZARLAMA LTD. ŞTİ.  20891010110370210100975000',
    'BAGFAŞ TEKNİK MÜTEAHİTLİK TİC. LTD. ŞTİ.  23312010110503230100988000',
    'BADETAŞ BANDIRMA DENİZ TAŞIMACILIĞI A.Ş  25222010100468170100447000',
    'BADETAŞ SİGORTA ARACILIK HİZMETLERİ LTD.ŞTİ.  28211010110972440100461000'
  ].join('\n'),
  address: 'Bandırma-Erdek Karayolu 10 km.',
  phone: '0266 714 10 00 - 0266 714 10 05',
  email: 'info@bagfas.com.tr',
  sector: [
    '1.a.Fosfatlı veya potasyumlu gübreler, iki (azot ve fosfor veya fosfor ve potasyum) veya üç besin maddesi (azot, fosfor ve potasyum) içeren gübreler, sodyum nitrat ile diğer kimyasal ve mineral gübrelerin imalatı. 1.b. Suyun toplanması, arıtılması ve dağıtılması.',
    '2.Kimyasal gübreleme araçlı mineral madencilği (bor,kükürt madenciliği hariç)',
    '3.Makinelerin onarımı',
    '4.Su yolu taşımacılığını destekleyici hizmet faaliyetleri',
    '5.Kombine büro yönetim hizmet faaliyetleri (bir ücret veya sözleşme temelinde sekreterlik,finansal planlama,faturalama ve kayıt tutulması,personel ve posta v.b hizmetlerin kombinasyonunun sağlanması)'
  ].join('\n'),
  male: 248, female: 8, young: 0, child: 0
};

function _raporBagfas2026Doldur(yil, rapor) {
  const firma = _yilPlanFirma || {};
  if (String(yil) !== '2026' || !/bagfa/i.test(`${firma.ad || ''} ${firma.slug || ''}`) || !rapor || !rapor.meta) return;
  const m = rapor.meta;
  if (m._bagfas2026Aktarildi) return;
  let degisti = false;
  Object.entries(_RAPOR_BAGFAS_2026).forEach(([alan, deger]) => {
    const mevcut = m[alan];
    const bos = mevcut === '' || mevcut == null || (typeof deger === 'number' && Number(mevcut) === 0) || (alan === 'company' && mevcut === firma.ad);
    if (bos) { m[alan] = deger; degisti = true; }
  });
  m._bagfas2026Aktarildi = true;
  raporYilKaydet(yil, rapor);
  return degisti;
}

function renderRapor() {
  const yil = _yil();
  const rapor = raporGetirVeyaOlustur(yil, _yilPlanFirma);
  _raporBagfas2026Doldur(yil, rapor);
  document.getElementById('stToplam').textContent = rapor.rows.length;
  document.getElementById('stAyToplami').textContent = '-';
  document.getElementById('stTamamlanan').textContent = '-';
  document.getElementById('stYilEtiketi').textContent = yil;

  const alanEslesme = {
    metaFirma: 'company', metaSgk: 'sgk', metaIsKolu: 'sector', metaAdres: 'address',
    metaTelefon: 'phone', metaEposta: 'email', metaErkek: 'male', metaKadin: 'female',
    metaGenc: 'young', metaCocuk: 'child', metaUzman: 'expert', metaHekim: 'doctor', metaIsveren: 'employer'
  };
  Object.entries(alanEslesme).forEach(([elId, alan]) => {
    const el = document.getElementById(elId);
    el.value = rapor.meta[alan] ?? '';
    el.onchange = () => { raporMetaGuncelle(yil, alan, el.value); };
  });

  const govde = document.getElementById('raporSatirGovdesi');
  govde.innerHTML = rapor.rows.map((r, i) => `
    <tr>
      <td class="center">${i + 1}</td>
      <td><textarea data-alan="work" data-id="${r.id}">${kacir(r.work)}</textarea></td>
      <td><textarea data-alan="date" data-id="${r.id}">${kacir(r.date)}</textarea></td>
      <td><textarea data-alan="person" data-id="${r.id}">${kacir(r.person)}</textarea></td>
      <td><input data-alan="repeat" data-id="${r.id}" value="${kacir(r.repeat)}"></td>
      <td><textarea data-alan="method" data-id="${r.id}">${kacir(r.method)}</textarea></td>
      <td><textarea data-alan="result" data-id="${r.id}">${kacir(r.result)}</textarea></td>
      <td><button class="tablo-buton sil" data-sil="${r.id}">Sil</button></td>
    </tr>
  `).join('');

  govde.querySelectorAll('[data-alan]').forEach(el => {
    el.addEventListener('change', () => raporSatiriGuncelle(yil, el.getAttribute('data-id'), el.getAttribute('data-alan'), el.value));
  });
  govde.querySelectorAll('[data-sil]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (await onayModali('Bu faaliyet satırını silmek istediğinize emin misiniz?', 'Sil')) {
        raporSatiriSil(yil, btn.getAttribute('data-sil'));
        renderRapor();
      }
    });
  });
}

// ---- Modüllerden Veri Al (bkz. modul-verisi.js) ----
let _modulVerisiSonuc = null;

function _modulVerisiAc() {
  const yil = _yil();
  const rapor = raporGetirVeyaOlustur(yil, _yilPlanFirma);
  _modulVerisiSonuc = yillikRaporModulOnerileri(yil, rapor.meta);
  const oneriler = _modulVerisiSonuc.oneriler;
  const mevcutKaynaklar = new Set(rapor.rows.map(r => r.kaynak).filter(Boolean));
  document.getElementById('modulVerisiBaslik').textContent = `Modüllerden Veri Al — ${yil}`;
  const liste = document.getElementById('modulVerisiListe');
  liste.innerHTML = oneriler.length ? oneriler.map((o, i) => `
    <label style="display:flex; gap:10px; align-items:flex-start; font-weight:400; border:1px solid var(--kenarlik); border-radius:8px; padding:9px 11px; margin-bottom:8px; cursor:pointer;">
      <input type="checkbox" data-mv="${i}" checked style="width:auto; margin:3px 0 0;">
      <span style="flex:1; font-size:13px;">
        <b>${kacir(o.work)}</b>
        <span style="font-size:11px; color:var(--metin-soluk);"> · ${kacir(o.modul)} modülü${mevcutKaynaklar.has(o.kaynak) ? ' · <span style="color:#b45309;">rapordaki satır güncellenecek</span>' : ''}</span><br>
        <span style="color:var(--metin-soluk);">${kacir(o.date)} · Tekrar: ${kacir(o.repeat)} · ${kacir(o.person)}</span><br>
        <span>${kacir(o.result)}</span>
      </span>
    </label>`).join('')
    : `<div class="bos-durum gorunur">${yil} yılı için modüllerde kayıt bulunamadı.</div>`;
  const hp = _modulVerisiSonuc.hizmetPersoneli;
  const metaSatir = document.getElementById('modulVerisiMeta').closest('label');
  const doldurulacak = (!rapor.meta.expert && hp.uzman.length) || (!rapor.meta.doctor && hp.hekim.length);
  metaSatir.style.display = doldurulacak ? 'flex' : 'none';
  document.getElementById('modulVerisiMetaEtiket').textContent = `Boş olan İG Uzmanı / İşyeri Hekimi alanlarını Hizmet Sözleşmeleri'nden doldur (${[hp.uzman.join(', '), hp.hekim.join(', ')].filter(Boolean).join(' / ')})`;
  document.getElementById('modulVerisiKaydet').disabled = !oneriler.length;
  document.getElementById('modulVerisiKatman').classList.add('acik');
}

function _modulVerisiKaydet() {
  if (!_modulVerisiSonuc) return;
  const secilen = Array.from(document.querySelectorAll('#modulVerisiListe [data-mv]:checked')).map(cb => _modulVerisiSonuc.oneriler[Number(cb.getAttribute('data-mv'))]);
  const metaKutu = document.getElementById('modulVerisiMeta');
  const metaDoldur = metaKutu.checked && metaKutu.closest('label').style.display !== 'none';
  if (!secilen.length && !metaDoldur) { alert('En az bir satır seçin.'); return; }
  const s = yillikRaporModulVerisiniUygula(_yil(), secilen, _modulVerisiSonuc.hizmetPersoneli, metaDoldur);
  document.getElementById('modulVerisiKatman').classList.remove('acik');
  renderRapor();
  alert([s.eklenen ? `${s.eklenen} satır eklendi.` : '', s.guncellenen ? `${s.guncellenen} satır güncellendi.` : '', s.metaDolan.length ? `${s.metaDolan.join(' ve ')} alanı dolduruldu.` : ''].filter(Boolean).join('\n') || 'Değişiklik yapılmadı.');
}

// ---- İçe aktarma ----

function iceAktarDosyaSecildi(tur, e) {
  const dosya = e.target.files[0];
  if (!dosya) return;

  if (tur === 'rapor') {
    _raporExceldenIceAktar(dosya, () => { e.target.value = ''; });
    return;
  }

  const kolonlar = tur === 'egitim' ? YILLIK_EGITIM_IMPORT_KOLONLARI : YILLIK_CALISMA_IMPORT_KOLONLARI;
  excelIceAktar(dosya, kolonlar, (satirlar, hataMesaji) => {
    e.target.value = '';
    if (hataMesaji) { alert(hataMesaji); return; }
    const hamSatirlar = satirlar.map(_duzSatiriAyHaritasinaCevir);
    const sonuc = tur === 'egitim'
      ? egitimPlaniTopluIceAktar(_yil(), hamSatirlar)
      : calismaPlaniTopluIceAktar(_yil(), hamSatirlar);
    alert(`${sonuc.basarili} satır içe aktarıldı.`);
    tumunuCiz();
  });
}

// Değerlendirme Raporu tablosu, meta bilgi satırlarının altında ikinci bir
// başlık satırıyla başlıyor (bkz. _tabloHtmlUret 'rapor' dalı) — bu yüzden
// core/excel.js'teki excelIceAktar (ilk satırı başlık varsayar) kullanılamaz.
// Ham satır-satır (AOA) okunup "Yapılan Çalışmalar" başlığı aranarak asıl
// veri satırlarının başladığı yer bulunur. Sadece satırlar içe aktarılır;
// üstteki firma/SGK/adres meta alanları elle doldurulmaya devam eder.
function _raporExceldenIceAktar(dosya, tamamlaninca) {
  xlsxHazirOlduğunda(() => {
    const okuyucu = new FileReader();
    okuyucu.onload = e => {
      tamamlaninca();
      try {
        const wb = XLSX.read(e.target.result, { type: 'array', cellDates: true });
        const sayfa = wb.Sheets[wb.SheetNames[0]];
        const satirlarAOA = XLSX.utils.sheet_to_json(sayfa, { header: 1, defval: '' });
        const baslikIndeksi = satirlarAOA.findIndex(satir => _basligiNormallestir(satir[1]) === _basligiNormallestir('Yapılan Çalışmalar'));
        if (baslikIndeksi === -1) {
          alert('Bu dosyada "Yapılan Çalışmalar" başlıklı bir satır bulunamadı. Değerlendirme Raporu Excel çıktısıyla aynı formatta bir dosya seçin.');
          return;
        }
        const hamSatirlar = satirlarAOA.slice(baslikIndeksi + 1)
          .filter(satir => String(satir[1] || '').trim())
          .map(satir => ({
            work: String(satir[1] || '').trim(),
            date: String(satir[2] || '').trim(),
            person: String(satir[3] || '').trim(),
            repeat: String(satir[4] || '').trim(),
            method: String(satir[5] || '').trim(),
            result: String(satir[6] || '').trim()
          }));
        const sonuc = raporSatirlariTopluIceAktar(_yil(), hamSatirlar);
        alert(`${sonuc.basarili} satır içe aktarıldı.`);
        tumunuCiz();
      } catch (err) {
        alert('Dosya okunamadı. Geçerli bir Excel (.xlsx/.xls) dosyası seçtiğinizden emin olun.');
      }
    };
    okuyucu.onerror = () => { tamamlaninca(); alert('Dosya okunamadı.'); };
    okuyucu.readAsArrayBuffer(dosya);
  });
}

// ---- Dışa aktarma / yazdırma ----

function _tabloHtmlUret(tur) {
  const yil = _yil();
  if (tur === 'egitim') {
    const satirlar = egitimPlaniYilGetir(yil);
    return `<table><tr><th>No</th><th>Eğitim Konusu</th>${AYLAR.map(a => `<th>${a}</th>`).join('')}<th>Hedef Grup</th><th>Süre</th><th>Eğitici</th><th>Durum</th><th>Açıklama</th></tr>${satirlar.map((s, i) => `<tr><td>${i + 1}</td><td>${kacir(s.topic)}</td>${AYLAR.map(a => `<td>${s.months[a] ? 'X' : ''}</td>`).join('')}<td>${kacir(s.target)}</td><td>${kacir(s.duration)}</td><td>${kacir(s.trainer)}</td><td>${kacir(s.status)}</td><td>${kacir(s.notes)}</td></tr>`).join('')}</table>`;
  }
  if (tur === 'calisma') {
    const satirlar = calismaPlaniYilGetir(yil);
    return `<table><tr><th>No</th><th>Analizler / Kontroller</th>${AYLAR.map(a => `<th>${a}</th>`).join('')}<th>Sorumlu</th><th>Durum</th><th>Açıklama</th></tr>${satirlar.map((s, i) => `<tr><td>${i + 1}</td><td>${kacir(s.activity)}</td>${AYLAR.map(a => `<td>${s.months[a] ? 'X' : ''}</td>`).join('')}<td>${kacir(s.responsible)}</td><td>${kacir(s.status)}</td><td>${kacir(s.notes)}</td></tr>`).join('')}</table>`;
  }

  return _raporHtmlUret(yil, raporGetirVeyaOlustur(yil, _yilPlanFirma), '');
}

// ---- Yıllık Değerlendirme Raporu üst bölümü (PDF / Yazdır ve Excel) ----
// Kullanıcı isteği (2026-12-02): "yıllık değerlendirme raporunun üst bölümü pdf
// ve excel çıktısında aynı bu şekilde görünsün" — solda firma logosu, sağda
// "YILLIK DEĞERLENDİRME RAPORU - <yıl>" + unvan; SGK Sicil No (numaralı işveren
// listesi), Adresi, Tel ve Faks No + E-posta, İşkolu (numaralı satırlar),
// Çalışan Sayısı (Erkek / Kadın / Genç / Çocuk / Toplam); altında faaliyet tablosu.

// SGK satırı "Unvan  sicil no" (iki boşluk, sekme ya da " | " ile ayrılmış; ya da
// sondaki rakam grubu sicil sayılır). Baştaki "1." gibi numara atılır.
function _raporSgkSatirlari(metin) {
  return String(metin || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map(s => {
    const temiz = s.replace(/^\d+\s*[.)-]\s*/, '');
    const m = temiz.match(/^(.*?)(?:\s*\|\s*|\t|\s{2,})(\d[\d\s\/]*)$/) || temiz.match(/^(.*?\D)\s+(\d{8,}[\d\s\/]*)$/);
    return m ? { unvan: m[1].trim(), sicil: m[2].trim() } : { unvan: temiz, sicil: '' };
  });
}
function _raporSatirlari(metin) { return String(metin || '').split(/\n+/).map(s => s.trim()).filter(Boolean); }

function _raporHtmlUret(yil, rapor, logoUrl) {
  const m = rapor.meta || {};
  const toplam = Number(m.male || 0) + Number(m.female || 0) + Number(m.young || 0) + Number(m.child || 0);
  const kenar = 'border:1px solid #a3a3a3;';
  const td = (ic, ek) => `<td style="${kenar} padding:4px 6px; vertical-align:middle; ${ek || ''}">${ic}</td>`;
  const etiket = ic => td(ic, 'width:14%; color:#404040;');
  const sgk = _raporSgkSatirlari(m.sgk);
  const sgkHtml = sgk.length ? `<table style="border-collapse:collapse; width:100%;">${sgk.map((s, i) => `<tr><td style="border:none; padding:1px 4px; width:28px; font-weight:bold; text-align:right;">${i + 1}.</td><td style="border:none; padding:1px 4px; font-weight:bold;">${kacir(s.unvan)}</td><td style="border:none; padding:1px 4px; white-space:nowrap;">${kacir(s.sicil)}</td></tr>`).join('')}</table>` : '';
  const isKolu = _raporSatirlari(m.sector).map(kacir).join('<br>');
  return `<table style="border-collapse:collapse; width:100%; font-family:'Times New Roman', Times, serif; font-size:11pt; color:#262626;">
    <colgroup><col style="width:5%"><col style="width:17%"><col style="width:12%"><col style="width:14%"><col style="width:8%"><col style="width:18%"><col style="width:26%"></colgroup>
    <tr>${td(logoUrl ? `<img src="${logoUrl}" style="max-width:110px; max-height:80px; display:block; margin:0 auto;">` : '', 'height:90px; text-align:center;" colspan="2')}
      ${td(`<div style="font-size:18pt; font-weight:bold; color:#595959;">YILLIK DEĞERLENDİRME RAPORU - ${kacir(yil)}</div><div style="font-weight:bold; color:#595959; margin-top:2px;">${kacir(m.company)}</div>`, 'text-align:center;" colspan="5')}</tr>
    <tr>${td('SGK Sicil No', 'color:#404040;" colspan="2')}${td(sgkHtml || kacir(m.sgk), '" colspan="5')}</tr>
    <tr>${td('Adresi', 'color:#404040;" colspan="2')}${td(kacir(m.address), '" colspan="5')}</tr>
    <tr>${td('Tel ve Faks No', 'color:#404040;" colspan="2')}${td(kacir(m.phone), '" colspan="3')}${td('E-posta:')}${td(kacir(m.email))}</tr>
    <tr>${td('İşkolu', 'color:#404040;" colspan="2')}${td(isKolu, '" colspan="5')}</tr>
    <tr>${td('Çalışan Sayısı', 'color:#404040;" colspan="2')}${td('Erkek: ' + kacir(m.male || 0))}${td('Kadın: ' + kacir(m.female || 0))}${td('Genç: ' + kacir(m.young || 0))}${td('Çocuk: ' + kacir(m.child || 0))}${td('Toplam: ' + toplam)}</tr>
    <tr>${['Sıra No', 'Yapılan çalışmalar', 'Tarih / Geçerlilik', 'Yapan Kişi ve Unvanı', 'Tekrar Sayısı', 'Kullanılan Yöntem', 'Sonuç ve Yorum'].map(b => `<th style="${kenar} padding:6px 4px; font-weight:bold; text-align:center; background:#f2f2f2;">${b}</th>`).join('')}</tr>
    ${(rapor.rows || []).map((r, i) => `<tr>${td(i + 1, 'text-align:center;')}${td(kacir(r.work))}${td(kacir(r.date))}${td(kacir(r.person))}${td(kacir(r.repeat), 'text-align:center;')}${td(kacir(r.method))}${td(kacir(r.result))}</tr>`).join('')}
  </table>`;
}

async function _raporLogoGetir() {
  try {
    const ref = _yilPlanFirma && typeof firmaLogoGetir === 'function' ? firmaLogoGetir(_yilPlanFirma.id) : '';
    if (!ref) return '';
    return (typeof fotoBuyukCoz === 'function' ? await fotoBuyukCoz(ref) : ref) || '';
  } catch (e) { return ''; }
}

// Excel: ExcelJS ile birleştirilmiş hücreli, logolu gerçek .xlsx (eski HTML .xls yerine).
async function _raporExcelIndir(yil) {
  await new Promise(r => exceljsHazirOlduğunda(r));
  const rapor = raporGetirVeyaOlustur(yil, _yilPlanFirma);
  const m = rapor.meta || {};
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Değerlendirme Raporu', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } } });
  ws.columns = [6, 30, 18, 22, 10, 30, 44].map(w => ({ width: w }));
  const ince = { style: 'thin', color: { argb: 'FFA3A3A3' } };
  const kenar = { top: ince, bottom: ince, left: ince, right: ince };
  const yaz_ = (adres, deger, stil) => { const c = ws.getCell(adres); c.value = deger; c.font = Object.assign({ name: 'Times New Roman', size: 11, color: { argb: 'FF262626' } }, (stil && stil.font) || {}); c.alignment = Object.assign({ vertical: 'middle', wrapText: true }, (stil && stil.alignment) || {}); return c; };
  const birlestir = (aralik) => { ws.mergeCells(aralik); };
  const kenarla = (r1, r2) => { for (let r = r1; r <= r2; r++) for (let c = 1; c <= 7; c++) ws.getCell(r, c).border = kenar; };
  // 1: logo + başlık
  birlestir('A1:B1'); birlestir('C1:G1');
  yaz_('C1', { richText: [{ text: `YILLIK DEĞERLENDİRME RAPORU - ${yil}\n`, font: { name: 'Times New Roman', size: 16, bold: true, color: { argb: 'FF595959' } } }, { text: m.company || '', font: { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF595959' } } }] }, { alignment: { horizontal: 'center' } });
  ws.getRow(1).height = 64;
  // 2: SGK
  const sgk = _raporSgkSatirlari(m.sgk);
  birlestir('A2:B2'); birlestir('C2:G2');
  yaz_('A2', 'SGK Sicil No');
  yaz_('C2', sgk.length ? sgk.map((s, i) => `${i + 1}. ${s.unvan}${s.sicil ? '    ' + s.sicil : ''}`).join('\n') : (m.sgk || ''), { font: { bold: true } });
  ws.getRow(2).height = Math.max(20, sgk.length * 16 + 4);
  // 3: adres, 4: tel + e-posta
  birlestir('A3:B3'); birlestir('C3:G3'); yaz_('A3', 'Adresi'); yaz_('C3', m.address || '');
  birlestir('A4:B4'); birlestir('C4:E4'); yaz_('A4', 'Tel ve Faks No'); yaz_('C4', m.phone || ''); yaz_('F4', 'E-posta:'); yaz_('G4', m.email || '');
  // 5: işkolu
  const isKolu = _raporSatirlari(m.sector);
  birlestir('A5:B5'); birlestir('C5:G5'); yaz_('A5', 'İşkolu'); yaz_('C5', isKolu.join('\n'));
  ws.getRow(5).height = Math.max(20, isKolu.reduce((t, s) => t + Math.max(1, Math.ceil(s.length / 150)), 0) * 15 + 4);
  // 6: çalışan
  const toplam = Number(m.male || 0) + Number(m.female || 0) + Number(m.young || 0) + Number(m.child || 0);
  birlestir('A6:B6'); yaz_('A6', 'Çalışan Sayısı');
  [['C6', 'Erkek', m.male], ['D6', 'Kadın', m.female], ['E6', 'Genç', m.young], ['F6', 'Çocuk', m.child], ['G6', 'Toplam', toplam]].forEach(([a, e, v]) => yaz_(a, `${e}: ${v || 0}`));
  kenarla(1, 6);
  // 7: tablo başlığı + satırlar
  const basliklar = ['Sıra No', 'Yapılan çalışmalar', 'Tarih / Geçerlilik', 'Yapan Kişi ve Unvanı', 'Tekrar Sayısı', 'Kullanılan Yöntem', 'Sonuç ve Yorum'];
  basliklar.forEach((b, i) => { const c = ws.getCell(7, i + 1); c.value = b; c.font = { name: 'Times New Roman', size: 11, bold: true }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } }; });
  ws.getRow(7).height = 32;
  (rapor.rows || []).forEach((r, i) => {
    const satir = ws.getRow(8 + i);
    [i + 1, r.work, r.date, r.person, r.repeat, r.method, r.result].forEach((v, j) => {
      const c = satir.getCell(j + 1);
      c.value = v === '' || v == null ? '' : (j === 0 || (j === 4 && /^\d+$/.test(String(v))) ? Number(v) : String(v));
      c.font = { name: 'Times New Roman', size: 10 };
      c.alignment = { vertical: 'top', wrapText: true, horizontal: j === 0 || j === 4 ? 'center' : 'left' };
    });
    const uzun = Math.max(Math.ceil(String(r.work || '').length / 30), ...[r.date, r.person, r.method].map(s => Math.ceil(String(s || '').length / 20)), Math.ceil(String(r.result || '').length / 44), 1);
    satir.height = Math.min(400, uzun * 14 + 6);
  });
  kenarla(7, 7 + (rapor.rows || []).length);
  // Logo
  const logo = await _raporLogoGetir();
  if (logo) {
    try {
      const blob = await (await fetch(logo)).blob();
      const img = await new Promise((coz, red) => { const i = new Image(); i.onload = () => coz(i); i.onerror = red; i.src = URL.createObjectURL(blob); });
      const oran = Math.min(120 / img.naturalWidth, 76 / img.naturalHeight, 1);
      const gen = Math.round(img.naturalWidth * oran), yuk = Math.round(img.naturalHeight * oran);
      const cv = document.createElement('canvas'); cv.width = gen * 2; cv.height = yuk * 2;
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      ws.addImage(wb.addImage({ base64: cv.toDataURL('image/png').split(',')[1], extension: 'png' }), { tl: { col: 0.25, row: 0.08 }, ext: { width: gen, height: yuk }, editAs: 'oneCell' });
    } catch (e) { console.warn('Logo Excel\'e eklenemedi:', e); }
  }
  const buffer = await wb.xlsx.writeBuffer();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = `Yillik_Degerlendirme_Raporu_${yil}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function disaAktar(tur) {
  const yil = _yil();
  if (tur === 'rapor') { _raporExcelIndir(yil).catch(e => alert('Excel oluşturulamadı: ' + (e.message || e))); return; }
  const html = `<html><head><meta charset="utf-8"></head><body>${_tabloHtmlUret(tur)}</body></html>`;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${tur}_${yil}.xls`;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function yazdir(tur) {
  const yil = _yil();
  const mount = document.getElementById('yazdirmaAlani');
  if (tur === 'rapor') {
    const logo = await _raporLogoGetir();
    mount.innerHTML = `<style>@page { size: A4 landscape; margin: 10mm; }</style>` + _raporHtmlUret(yil, raporGetirVeyaOlustur(yil, _yilPlanFirma), logo);
    mount.style.display = 'block';
    setTimeout(() => {
      window.print();
      setTimeout(() => { mount.innerHTML = ''; mount.style.display = 'none'; }, 400);
    }, 300);
    return;
  }
  const baslik = tur === 'egitim'
    ? `${yil} YILLIK İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM PLANI`
    : tur === 'calisma'
      ? `${yil} YILLIK İŞ SAĞLIĞI VE GÜVENLİĞİ ÇALIŞMA PLANI`
      : '';

  const icerik = tur === 'rapor'
    ? _tabloHtmlUret('rapor')
    : `<div class="doc-title">${kacir(baslik)}</div><div class="doc-meta"><b>${kacir(_yilPlanFirma ? _yilPlanFirma.ad : '')}</b><br>Yıl: ${yil}</div>${_tabloHtmlUret(tur).replace('<table>', "<table class='doc-table'>")}`;

  mount.innerHTML = icerik;
  mount.style.display = 'block';
  setTimeout(() => {
    window.print();
    setTimeout(() => { mount.innerHTML = ''; mount.style.display = 'none'; }, 400);
  }, 80);
}
