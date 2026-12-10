// Sağlık Takibi depolama katmanı. Firma bazlı izole (tenantAnahtar).

function _sgListeOku(ad) { return oku(tenantAnahtar(ad), []); }
function _sgListeYaz(ad, liste) { yaz(tenantAnahtar(ad), liste); }

function _sgEkle(ad, kayit) { const l = _sgListeOku(ad); l.push(kayit); _sgListeYaz(ad, l); return kayit; }
function _sgGuncelle(ad, id, veri) {
  const l = _sgListeOku(ad);
  const i = l.findIndex(k => k.id === id);
  if (i === -1) return null;
  l[i] = Object.assign({}, l[i], veri);
  _sgListeYaz(ad, l);
  return l[i];
}
function _sgSil(ad, id) { _sgListeYaz(ad, _sgListeOku(ad).filter(k => k.id !== id)); }
function _sgTopluEkle(ad, kayitlar) {
  if (!kayitlar.length) return Promise.resolve({ basarili: true });
  const l = _sgListeOku(ad);
  l.push(...kayitlar);
  return yazVeSonucuGetir(tenantAnahtar(ad), l);
}

const SG_MUAYENE_ANAHTAR = 'saglik_muayeneleri';
const SG_REVIR_ANAHTAR = 'saglik_revir_kayitlari';
const SG_ASI_ANAHTAR = 'saglik_asilari';

function sgMuayeneleriTumunuGetir() { return _sgListeOku(SG_MUAYENE_ANAHTAR); }
function sgReviriTumunuGetir() { return _sgListeOku(SG_REVIR_ANAHTAR); }
function sgAsilariTumunuGetir() { return _sgListeOku(SG_ASI_ANAHTAR); }
