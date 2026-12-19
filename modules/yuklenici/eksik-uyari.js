// Yüklenici — eksik evrak / eğitim verilecek uyarısı.
// Hem Yüklenici sayfası (ui.js yukleniciSayfasiniBaslat) hem ana sayfa
// (dashboard.html) kullanır; bu yüzden ui.js/cikti.js'e bağımlı değildir,
// yalnızca model.js + repository.js (+ core) gerekir.
//
// Eksik evrak uyarısı (ilk hali haftalıktı). Kullanıcı isteği (2026-11-30):
// "İSG onaylı listede eksik evrak olarak gösterilenler ve eğitim verilecek
// olanlar bunlar olsun", "neden eksik evrak gösteriliyor onu bul". Liste
// İSG Onaylı Yüklenici Personel Listesi (PDF) ile birebir aynı kuralı
// kullanır (yukleniciGirebilecegiSonTarihHesapla): "Eksik evrak" olanlar
// (nedenleriyle: yukleniciPdfEksikSebepleri) ve "Eğitim Verilecek" (İlk
// Giriş) olanlar. PDF'te "Uygun" görünen İSG geçici onaylılar ve Geçici
// Görevlendirme / Firma Eğitimi / MYK / Diploma eksikleri listeye girmez.
// Kullanıcı düzeltmesi: "hayır, uygulama açıldığında gösterilsin" (saat
// koşulu yok) ve "ana sayfada da çıksın". Uygulama her açıldığında
// (tarayıcı oturumu başına) bir kez gösterilir — ana sayfada gösterildiyse
// aynı oturumda Yüklenici sayfasında tekrar çıkmaz.

function _ykeK(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
function _ykeNorm(s) {
  return String(s || '').toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/\s+/g, ' ').trim();
}
function _ykeTarih(iso) {
  const s = String(iso || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  const [y, a, g] = s.split('-');
  return `${g}.${a}.${y}`;
}
function _ykeOturumAnahtari() {
  try { return tenantAnahtar('yuklenici_eksik_uyari_oturum'); } catch (e) { return null; }
}

// Uyarıya girecek kişiler: { egitim: [...], eksik: [...] }.
function yukleniciEksikUyariListesi(referansTarih) {
  const bugun = referansTarih || bugunIso();
  const sirala = (a, b) => _ykeNorm(a.kisi.firmaAdi).localeCompare(_ykeNorm(b.kisi.firmaAdi)) || _ykeNorm(a.kisi.adSoyad).localeCompare(_ykeNorm(b.kisi.adSoyad));
  const satirlar = yukleniciKisileriTumunuGetir().filter(k => !k.pasif)
    .map(k => ({ kisi: k, sonuc: yukleniciGirebilecegiSonTarihHesapla(k, bugun) }));
  return {
    egitim: satirlar.filter(x => x.sonuc.ilkGiris && !x.sonuc.evrakEksik).sort(sirala),
    eksik: satirlar.filter(x => x.sonuc.ilkGiris ? x.sonuc.evrakEksik : !x.sonuc.uygunMu)
      .map(x => Object.assign(x, { eksikler: yukleniciPdfEksikSebepleri(x.kisi, bugun).concat(x.sonuc.ilkGiris ? ['Eğitim verilecek (İlk Giriş)'] : []) })).sort(sirala)
  };
}

// secenek.yukleniciBaglantisi: ana sayfadan çağrıldığında Yüklenici
// sayfasının adresi — orada "Pasife Al" yerine "Yüklenici'de Aç" gösterilir
// (ana sayfa yüklenici verisine yazmaz).
// secenek.zorla: oturumda gösterilmiş olsa da göster (düzenleme formundan
// dönünce liste güncellenmiş haliyle yeniden açılır).
function _ykEksikEvrakHatirlat(secenek) {
  secenek = secenek || {};
  const anahtar = _ykeOturumAnahtari();
  if (!secenek.zorla) {
    try { if (anahtar && sessionStorage.getItem(anahtar)) return; } catch (e) { /* depolama yoksa her açılışta gösterilir */ }
  }
  if (document.querySelector('[data-eksik-uyari-tamam]')) return;

  const { egitim, eksik } = yukleniciEksikUyariListesi();
  const toplam = egitim.length + eksik.length;
  const kaydet = () => { try { if (anahtar) sessionStorage.setItem(anahtar, new Date().toISOString()); } catch (e) { /* yok say */ } };
  if (!toplam) { kaydet(); return; }

  const pasifYapilabilir = !secenek.yukleniciBaglantisi && typeof yukleniciKayitlariTopluPasifDurumunuDegistir === 'function';
  // Kullanıcı isteği: "kişinin üzerine tıkladığımda ismin düzenle açılmalı" —
  // Yüklenici sayfasında personel düzenleme formu açılır; ana sayfada
  // Yüklenici sayfası ?kisi=<id> ile açılır ve form orada açılır.
  const duzenlenebilir = !secenek.yukleniciBaglantisi && typeof kisiModalAc === 'function';
  const isimHucresi = x => secenek.yukleniciBaglantisi
    ? `<a href="${_ykeK(secenek.yukleniciBaglantisi + '?kisi=' + encodeURIComponent(x.kisi.id))}" data-eksik-git title="Düzenlemek için tıklayın" style="font-weight:600;">${_ykeK(x.kisi.adSoyad)}</a>`
    : duzenlenebilir
      ? `<a href="#" data-eksik-duzenle="${_ykeK(x.kisi.id)}" title="Düzenlemek için tıklayın" style="font-weight:600;">${_ykeK(x.kisi.adSoyad)}</a>`
      : _ykeK(x.kisi.adSoyad);
  const tablo = (satirlar, sonSutun, hucre) => `
        <table class="veri-tablosu" style="margin:0;">
          <thead><tr>${pasifYapilabilir ? '<th style="width:30px;"><input type="checkbox" data-eksik-tumu style="width:auto; margin:0;" title="Tümünü seç"></th>' : ''}<th>Firma</th><th>Personel</th><th>${sonSutun}</th></tr></thead>
          <tbody>${satirlar.map(x => `<tr>
            ${pasifYapilabilir ? `<td><input type="checkbox" data-eksik-kisi="${_ykeK(x.kisi.id)}" style="width:auto; margin:0;"></td>` : ''}
            <td>${_ykeK(x.kisi.firmaAdi || '-')}</td>
            <td>${isimHucresi(x)}</td>
            <td style="font-size:12px;">${hucre(x)}</td>
          </tr>`).join('')}</tbody>
        </table>`;
  const bolumBasi = (renk, zemin, metin) => `<div style="background:${zemin}; color:${renk}; padding:8px 10px; font-size:13px; font-weight:600;">${metin}</div>`;

  const katman = document.createElement('div');
  katman.className = 'modal-katman acik';
  katman.innerHTML = `
    <div class="modal-kutu" style="max-width:680px;">
      <h3 style="margin-top:0;">⚠️ Yüklenici Uyarısı — İSG Onaylı Listede Uygun Olmayan Personel (${toplam})</h3>
      <p style="font-size:12.5px; color:var(--metin-soluk); margin:-6px 0 8px;">İSG Onaylı Yüklenici Personel Listesi (PDF) ile aynı kural: bu kişiler listede "Eksik evrak" ya da "Eğitim Verilecek" görünüyor.</p>
      <div style="max-height:420px; overflow:auto; border:1px solid var(--kenarlik, #e5e7eb); border-radius:6px;">
        ${eksik.length ? bolumBasi('#991b1b', '#fee2e2', `Eksik evrak (${eksik.length})`) + tablo(eksik, 'Neden Eksik Evrak', x => `<span style="color:#b91c1c;">${x.eksikler.map(_ykeK).join(', ') || 'Girebileceği son tarih geçmiş'}</span>`) : ''}
        ${egitim.length ? bolumBasi('#92400e', '#fef3c7', `Eğitim verilecek — İlk Giriş (${egitim.length})`) + tablo(egitim, 'Durum', x => `<span style="color:#b45309;">Eğitim Verilecek${_ykeTarih(x.kisi.ilkGirisTarihi) ? ' · ' + _ykeTarih(x.kisi.ilkGirisTarihi) : ''}</span>`) : ''}
      </div>
      ${pasifYapilabilir ? '<p style="font-size:13px; color:var(--metin-soluk); margin:8px 0 0;">Artık çalışmayanları işaretleyip pasife alabilirsiniz (kayıt silinmez, istenirse tekrar aktif yapılır).</p>' : ''}
      <div class="modal-eylemler">
        ${pasifYapilabilir ? '<button type="button" class="ikincil" data-eksik-pasif>İşaretlileri Pasife Al</button>' : ''}
        ${secenek.yukleniciBaglantisi ? `<a class="ikincil" href="${_ykeK(secenek.yukleniciBaglantisi)}" data-eksik-git style="display:inline-flex; align-items:center; justify-content:center; text-decoration:none; padding:8px 14px; border-radius:8px; border:1px solid var(--kenarlik, #d1d5db);">🏗️ Yüklenici'de Aç</a>` : ''}
        <button type="button" class="birincil" data-eksik-uyari-tamam>Tamam</button>
      </div>
    </div>`;
  document.body.appendChild(katman);
  katman.querySelectorAll('[data-eksik-tumu]').forEach(t => t.addEventListener('change', e => {
    e.target.closest('table').querySelectorAll('[data-eksik-kisi]').forEach(cb => { cb.checked = e.target.checked; });
  }));
  katman.querySelector('[data-eksik-uyari-tamam]').addEventListener('click', () => { kaydet(); katman.remove(); });
  katman.querySelectorAll('[data-eksik-git]').forEach(a => a.addEventListener('click', kaydet));
  // Düzenleme formu açıkken uyarı gizlenir; form kapanınca uyarı güncel
  // listeyle yeniden açılır (düzeltilen kişi listeden düşer).
  katman.querySelectorAll('[data-eksik-duzenle]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const kisi = typeof yukleniciKisiIdIleGetirRepo === 'function' ? yukleniciKisiIdIleGetirRepo(a.getAttribute('data-eksik-duzenle')) : null;
    if (!kisi) return;
    kaydet();
    katman.remove();
    kisiModalAc(kisi);
    const form = document.getElementById('kisiModalKatman');
    if (!form) return;
    const izle = new MutationObserver(() => {
      if (form.classList.contains('acik')) return;
      izle.disconnect();
      setTimeout(() => _ykEksikEvrakHatirlat({ zorla: true }), 150);
    });
    izle.observe(form, { attributes: true, attributeFilter: ['class'] });
  }));
  // Kullanıcı isteği: "pasife alınsın mı diye sorsun".
  const pasifBtn = katman.querySelector('[data-eksik-pasif]');
  if (pasifBtn) pasifBtn.addEventListener('click', async () => {
    const idler = Array.from(katman.querySelectorAll('[data-eksik-kisi]:checked')).map(cb => cb.getAttribute('data-eksik-kisi'));
    if (!idler.length) { alert('Pasife almak için personel işaretleyin.'); return; }
    if (!(await onayModali(`İşaretli ${idler.length} personel pasife alınsın mı?`, 'Pasife Al'))) return;
    yukleniciKayitlariTopluPasifDurumunuDegistir(idler.map(id => ({ kind: 'personel', id })), true);
    idler.forEach(id => { const cb = Array.from(katman.querySelectorAll('[data-eksik-kisi]')).find(x => x.getAttribute('data-eksik-kisi') === id); if (cb) cb.closest('tr').remove(); });
    if (typeof kayitlariCiz === 'function' && document.getElementById('kayitAramaKutusu')) kayitlariCiz(document.getElementById('kayitAramaKutusu').value);
    if (typeof dashboardCiz === 'function' && document.getElementById('dashToplamPersonel')) dashboardCiz();
    if (!katman.querySelector('[data-eksik-kisi]')) { kaydet(); katman.remove(); alert(`${idler.length} personel pasife alındı.`); }
  });
}

// Ana sayfa (dashboard.html) için: ana sayfa firma verisini (buyuk_veri)
// dinlemediğinden yüklenici personel ve firma listeleri buluttan TEK
// SEFERLİK okunur (parçalı belgeler birleştirilir; yazım yapılmaz), sonra
// uyarı gösterilir. Bulut kapalıysa yerel veri zaten okunabilir.
async function yukleniciEksikUyariPanelde(yukleniciBaglantisi) {
  const anahtar = _ykeOturumAnahtari();
  try { if (anahtar && sessionStorage.getItem(anahtar)) return; } catch (e) { /* devam */ }
  try {
    if (typeof _bulutAktif !== 'undefined' && _bulutAktif && _bulutDb) {
      const oku1 = async a => {
        if (!a || Object.prototype.hasOwnProperty.call(_bulutOnbellek, a)) return;
        const kol = _bulutDb.collection('buyuk_veri');
        const ana = await kol.doc(a).get();
        if (!ana.exists) return;
        const v = ana.data();
        let deger = v.deger;
        if (v.parcaSayisi > 1) {
          const parcalar = await Promise.all(Array.from({ length: v.parcaSayisi - 1 }, (_, i) => kol.doc(a + '__parca' + (i + 1)).get()));
          if (parcalar.some(p => !p.exists || p.data().surum !== v.surum)) return; // yazım sırasında okundu — bu açılışta atla
          deger = [].concat(v.deger || [], ...parcalar.map(p => p.data().deger || []));
        }
        _bulutOnbellek[a] = deger;
      };
      await Promise.all([tenantAnahtar('yuklenici_kisileri'), tenantAnahtar('yuklenici_firmalari')].map(oku1));
    }
    _ykEksikEvrakHatirlat({ yukleniciBaglantisi });
  } catch (e) {
    console.error('Yüklenici uyarısı gösterilemedi:', e);
  }
}
