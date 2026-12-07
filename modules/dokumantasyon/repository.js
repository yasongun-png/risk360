// Dokümantasyon modülü depolama katmanı (firma bazlı, tenantAnahtar).

function _dkmDokumanAnahtari() { return tenantAnahtar('dokumantasyon_dokumanlari'); }
function _dkmAyarAnahtari() { return tenantAnahtar('dokumantasyon_ayarlari'); }

function dkmDokumanlariTumunuGetir() { return oku(_dkmDokumanAnahtari(), []); }
function _dkmDokumanlariKaydet(liste) { yaz(_dkmDokumanAnahtari(), liste); }

function dkmDokumanIdIleGetirRepo(id) {
  return dkmDokumanlariTumunuGetir().find(d => d.id === id) || null;
}

function dkmDokumanEkleRepo(d) {
  const liste = dkmDokumanlariTumunuGetir();
  liste.push(d);
  _dkmDokumanlariKaydet(liste);
  return d;
}

function dkmDokumanTopluEkleRepo(yeniler) {
  const liste = dkmDokumanlariTumunuGetir();
  yeniler.forEach(d => liste.push(d));
  _dkmDokumanlariKaydet(liste);
  return yeniler;
}

// guncellemeler: { id: {alanlar} } -- birden çok dokümanı tek yazımla günceller
// (ör. onayda yeni sürüm Yürürlükte + eski sürüm Arşiv).
function dkmDokumanlariGuncelleRepo(guncellemeler) {
  const liste = dkmDokumanlariTumunuGetir();
  let degisti = false;
  liste.forEach((d, i) => {
    if (guncellemeler[d.id]) { liste[i] = Object.assign({}, d, guncellemeler[d.id]); degisti = true; }
  });
  if (degisti) _dkmDokumanlariKaydet(liste);
  return liste;
}

function dkmDokumanGuncelleRepo(id, v) {
  const liste = dkmDokumanlariGuncelleRepo({ [id]: v });
  return liste.find(d => d.id === id) || null;
}

function dkmDokumanSilRepo(id) {
  _dkmDokumanlariKaydet(dkmDokumanlariTumunuGetir().filter(d => d.id !== id));
}

function dkmAyarlariGetir() { return dkmAyarlariNormallestir(oku(_dkmAyarAnahtari(), {})); }
function dkmAyarlariKaydetRepo(a) { yaz(_dkmAyarAnahtari(), dkmAyarlariNormallestir(a)); }
