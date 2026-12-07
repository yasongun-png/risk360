// Dokümantasyon modülü doğrulamaları.

function dkmDokumanDogrula(v, mevcutId) {
  const hatalar = {};
  if (!String(v.ad || '').trim()) hatalar.ad = 'Doküman adı zorunludur.';
  const no = String(v.dokumanNo || '').trim();
  if (!no) hatalar.dokumanNo = 'Doküman numarası zorunludur.';
  else {
    // Aynı numara yalnızca aynı dokümanın sürümlerinde (revizyon zinciri)
    // tekrar edebilir; arşivlenen eski sürümler çakışma sayılmaz.
    const zincir = new Set(dkmRevizyonZinciriIdleri(mevcutId));
    const cakisan = dkmDokumanlariTumunuGetir().find(d =>
      d.id !== mevcutId && !zincir.has(d.id) && d.durum !== 'Arşiv (Eski Sürüm)' &&
      String(d.dokumanNo || '').trim().toLocaleUpperCase('tr-TR') === no.toLocaleUpperCase('tr-TR'));
    if (cakisan) hatalar.dokumanNo = `Bu numara "${cakisan.ad}" dokümanında kullanılıyor.`;
  }
  return { gecerli: Object.keys(hatalar).length === 0, hatalar };
}
