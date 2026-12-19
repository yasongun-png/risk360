// Faz 0 (gerçek giriş sistemi + firma bazlı güvenlik kuralları) geçiş
// hazırlık analizi. Hem uygulamadaki "Yedek Al" sayfası (Geçiş Hazırlık
// Raporu) hem de altyapi/betikler/veri-analizi.mjs aynı kodu kullanır.
//
// Girdi:  { proje, tarih, koleksiyonlar: { <ad>: [{ id, veri, bayt }] },
//           altKoleksiyonlar: [] }
//         Eksik koleksiyon "okunmadı" sayılır (o kısım raporlanmaz).
// Çıktı:  rapor nesnesi; rapor.engeller (geçişten önce çözülmeli) ve
//         rapor.bilgiler (engel değil) sade Türkçe cümlelerdir.
//         rapor.yetkiOnizleme kişisel veri içerir (kullanıcı adları).

const GECIS_BILINEN_KOLEKSIYONLAR = ['kucuk_veri', 'buyuk_veri', 'fotograflar', 'islem_kayitlari', 'cop_kutusu', 'giris_kayitlari', 'yetkiler', 'acik_formlar', 'gelen_formlar'];
const GECIS_KUCUK_ANAHTARLAR = ['isg_bildirimler', 'isg_oturum_gecmisi', 'isg_risk_sablonlari', 'isg_kullanicilar', 'isg_firmalar', 'isg_eposta_config'];

function gecisAnaliziYap(girdi) {
  const kol = girdi.koleksiyonlar || {};
  const okundu = ad => Array.isArray(kol[ad]);
  const rapor = {
    proje: girdi.proje || '',
    yedekTarihi: girdi.tarih || '',
    koleksiyonlar: Object.fromEntries(Object.entries(kol).map(([k, v]) => [k, v.length])),
    bilinmeyenKoleksiyonlar: Object.keys(kol).filter(k => !GECIS_BILINEN_KOLEKSIYONLAR.includes(k)),
    altKoleksiyonlar: girdi.altKoleksiyonlar || [],
    kucukVeri: {},
    kuralDisiKucukAnahtarlar: [],
    kullanicilar: null,
    firmalar: null,
    buyukVeri: { firmaBasina: {}, erisilemeyecek: [] },
    fotograflar: { firmaBasina: {}, firmasiBos: 0 },
    islemKayitlari: { firmaBasina: {}, uidAlaniOlmayan: 0 },
    copKutusu: { firmaBasina: {}, uidAlaniOlmayan: 0 },
    yetkiOnizleme: [],
    epostasizKullanicilar: [],
    firmasizKullanicilar: [],
    engeller: [],
    bilgiler: [],
  };

  // ---- kucuk_veri ----
  const kucuk = {};
  (kol.kucuk_veri || []).forEach(b => {
    kucuk[b.id] = b.veri ? b.veri.deger : undefined;
    rapor.kucukVeri[b.id] = { bayt: b.bayt || 0, ogeSayisi: Array.isArray(kucuk[b.id]) ? kucuk[b.id].length : null };
    if (!GECIS_KUCUK_ANAHTARLAR.includes(b.id)) rapor.kuralDisiKucukAnahtarlar.push(b.id);
  });

  const firmalar = Array.isArray(kucuk.isg_firmalar) ? kucuk.isg_firmalar : [];
  const firmaSlugIdye = new Map(firmalar.map(f => [f.id, f.slug]));
  const slugKumesi = new Set(firmalar.map(f => f.slug).filter(Boolean));
  rapor.firmalar = { sayi: firmalar.length, sluglar: [...slugKumesi].sort() };
  const tekrarSlug = [...new Set(firmalar.map(f => f.slug).filter((s, i, d) => s && d.indexOf(s) !== i))];
  if (tekrarSlug.length) rapor.engeller.push(`Aynı kısa ada (slug) sahip birden çok firma var: ${tekrarSlug.join(', ')}. Firmaların verisi karışabilir; biri yeniden adlandırılmalı.`);
  const kuralDisiSlug = [...slugKumesi].filter(s => !/^[a-z0-9-]+$/.test(s));
  if (kuralDisiSlug.length) rapor.engeller.push(`Kısa adında beklenmeyen karakter olan firmalar: ${kuralDisiSlug.join(', ')}.`);

  // ---- Kullanıcılar ve yetki önizlemesi ----
  if (okundu('kucuk_veri')) {
    const kullanicilar = Array.isArray(kucuk.isg_kullanicilar) ? kucuk.isg_kullanicilar : [];
    const roller = {};
    let ozetSifre = 0, duzSifre = 0;
    kullanicilar.forEach(k => {
      const admin = !k.rol || k.rol === 'admin';
      const rol = admin ? 'admin' : k.rol;
      roller[rol] = (roller[rol] || 0) + 1;
      if (typeof k.sifre === 'string' && /^[0-9a-f]{64}$/.test(k.sifre)) ozetSifre++; else if (k.sifre) duzSifre++;
      const eposta = k.eposta || k.email || '';
      const firmaSluglari = admin
        ? firmalar.filter(f => f.sahipId === k.id || (Array.isArray(f.ortakAdminIdleri) && f.ortakAdminIdleri.includes(k.id))).map(f => f.slug)
        : (k.erisimFirmaIdleri || []).map(id => firmaSlugIdye.get(id)).filter(Boolean);
      const kisi = { uygulamaId: k.id, kullaniciAdi: k.kullaniciAdi, adSoyad: k.adSoyad || '', eposta: eposta || null, rol };
      rapor.yetkiOnizleme.push({ ...kisi, yetki: { aktif: true, rol, firmalar: firmaSluglari } });
      if (!eposta) rapor.epostasizKullanicilar.push(kisi);
      if (!firmaSluglari.length) rapor.firmasizKullanicilar.push(kisi);
    });
    rapor.kullanicilar = {
      sayi: kullanicilar.length, roller,
      sifreOzetli: ozetSifre, sifreDuzMetin: duzSifre,
      epostasiOlmayan: rapor.epostasizKullanicilar.length,
    };
    const n = rapor.epostasizKullanicilar.length;
    if (n) rapor.engeller.push(`${n} kullanıcının e-posta adresi yok. Yeni giriş sistemi e-posta ile çalışacak; bu kullanıcılara e-posta eklenmeli.`);
    if (duzSifre) rapor.engeller.push(`${duzSifre} kullanıcının şifresi eski, korumasız biçimde (düz metin) saklanıyor. Bu kullanıcılar bir kez giriş yapınca düzelir; yeni sisteme geçişte de şifreler zaten yenilenecek.`);
    const f = rapor.firmasizKullanicilar.length;
    if (f) rapor.engeller.push(`${f} kullanıcı hiçbir firmaya bağlı görünmüyor. Yeni sistemde hiçbir firmanın verisini göremez; firmaları atanmalı (ya da kullanıcı artık gerekmiyorsa silinmeli).`);
  }

  // ---- buyuk_veri ----
  (kol.buyuk_veri || []).forEach(b => {
    const id = b.id;
    const firma = (b.veri && b.veri.firma) || '';
    const f = rapor.buyukVeri.firmaBasina[firma || '(boş)'] || (rapor.buyukVeri.firmaBasina[firma || '(boş)'] = { belge: 0, bayt: 0 });
    f.belge++; f.bayt += b.bayt || 0;
    const idFirma = id.split('_')[1];
    let neden = null;
    if (!/^isg_[a-z0-9-]+_.+/.test(id)) neden = 'kimlik isg_<firma>_<modül> biçiminde değil';
    else if (!firma) neden = 'firma alanı boş';
    else if (firma !== idFirma) neden = `firma alanı (${firma}) kimlikteki firma (${idFirma}) ile uyuşmuyor`;
    else if (okundu('kucuk_veri') && !slugKumesi.has(firma)) neden = `firma (${firma}) firma listesinde yok (silinmiş firma?)`;
    if (neden) rapor.buyukVeri.erisilemeyecek.push({ id, firma, bayt: b.bayt || 0, neden });
  });
  const silinmis = rapor.buyukVeri.erisilemeyecek.filter(e => e.neden.includes('firma listesinde yok'));
  const kilitli = rapor.buyukVeri.erisilemeyecek.filter(e => !e.neden.includes('firma listesinde yok'));
  if (kilitli.length) rapor.engeller.push(`${kilitli.length} kayıt grubu hiçbir firmaya doğru bağlanmamış (${kilitli.slice(0, 5).map(e => e.id).join(', ')}${kilitli.length > 5 ? ', …' : ''}). Yeni sistemde kimse açamaz; geçişten önce düzeltilmeli.`);
  if (silinmis.length) rapor.bilgiler.push(`Silinmiş firmalara ait ${silinmis.length} kayıt grubu duruyor (${[...new Set(silinmis.map(e => e.firma))].join(', ')}). Geçişe engel değil; yeni sistemde görünmez, yedekte kalır.`);

  // ---- fotograflar, islem_kayitlari, cop_kutusu ----
  (kol.fotograflar || []).forEach(b => {
    const firma = (b.veri && b.veri.firma) || '';
    if (!firma) rapor.fotograflar.firmasiBos++;
    rapor.fotograflar.firmaBasina[firma || '(boş)'] = (rapor.fotograflar.firmaBasina[firma || '(boş)'] || 0) + 1;
  });
  if (rapor.fotograflar.firmasiBos) rapor.bilgiler.push(`${rapor.fotograflar.firmasiBos} fotoğraf hiçbir firmaya bağlı değil; yeni sistemde tüm personel görebilir.`);
  [['islem_kayitlari', rapor.islemKayitlari], ['cop_kutusu', rapor.copKutusu]].forEach(([ad, hedef]) => {
    (kol[ad] || []).forEach(b => {
      const v = b.veri || {};
      const f = v.firmaSlug || '(boş: yalnız admin görür)';
      hedef.firmaBasina[f] = (hedef.firmaBasina[f] || 0) + 1;
      if (!v.uid) hedef.uidAlaniOlmayan++;
    });
  });

  if (rapor.bilinmeyenKoleksiyonlar.length) rapor.engeller.push(`Yeni kuralların tanımadığı veri bölümleri var (erişime kapanır): ${rapor.bilinmeyenKoleksiyonlar.join(', ')}.`);
  if (rapor.altKoleksiyonlar.length) rapor.engeller.push(`Alt bölümler (alt koleksiyonlar) var (yeni kurallar kapatır): ${rapor.altKoleksiyonlar.join(', ')}.`);
  if (rapor.kuralDisiKucukAnahtarlar.length) rapor.engeller.push(`Yeni kuralların yazmaya izin vermediği ortak ayarlar var: ${rapor.kuralDisiKucukAnahtarlar.join(', ')}.`);
  return rapor;
}

// core/yedek.js yedekOlustur() çıktısını (NDJSON satırları) analiz girdisine
// çevirir. Fotoğraf içeriği tutulmaz, yalnız firma alanı.
function yedektenAnalizGirdisi(yedek) {
  const koleksiyonlar = {};
  Object.entries(yedek.koleksiyonlar).forEach(([ad, k]) => {
    koleksiyonlar[ad] = (k.satirlar || '').split('\n').filter(Boolean).map(satir => {
      const b = JSON.parse(satir);
      const veri = ad === 'fotograflar' ? { firma: b.veri.firma } : b.veri;
      return { id: b.yol.split('/').pop(), veri, bayt: satir.length };
    });
  });
  return { proje: yedek.proje, tarih: yedek.baslangic, koleksiyonlar };
}

// Kişisel veri İÇERMEYEN özet metni (sayılar, firma kısa adları ve yapılacaklar):
// kopyalanıp paylaşılabilir.
function gecisOzetMetni(rapor) {
  const satir = [];
  satir.push(`Risk360 geçiş hazırlık raporu — proje: ${rapor.proje}, tarih: ${rapor.yedekTarihi}`);
  satir.push('Okunan bölümler: ' + Object.entries(rapor.koleksiyonlar).map(([k, n]) => `${k}: ${n}`).join(', '));
  if (rapor.firmalar) satir.push(`Firma: ${rapor.firmalar.sayi}`);
  if (rapor.kullanicilar) {
    const k = rapor.kullanicilar;
    satir.push(`Kullanıcı: ${k.sayi} (${Object.entries(k.roller).map(([r, n]) => `${r}: ${n}`).join(', ')}), e-postası olmayan: ${k.epostasiOlmayan}, firmasız: ${rapor.firmasizKullanicilar.length}, düz metin şifre: ${k.sifreDuzMetin}`);
  }
  satir.push(`Kayıt grubu (buyuk_veri): ${Object.values(rapor.buyukVeri.firmaBasina).reduce((t, f) => t + f.belge, 0)}, erişilemeyecek: ${rapor.buyukVeri.erisilemeyecek.length}`);
  satir.push(rapor.engeller.length ? 'GEÇİŞTEN ÖNCE ÇÖZÜLMESİ GEREKENLER:' : 'Geçişe engel bulunmadı.');
  rapor.engeller.forEach((e, i) => satir.push(`  ${i + 1}. ${e}`));
  if (rapor.bilgiler.length) { satir.push('Bilgi:'); rapor.bilgiler.forEach(b => satir.push('  - ' + b)); }
  return satir.join('\n');
}

if (typeof module !== 'undefined') module.exports = { gecisAnaliziYap, gecisOzetMetni, yedektenAnalizGirdisi, GECIS_BILINEN_KOLEKSIYONLAR };
