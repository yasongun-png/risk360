// Bilerek minimal tutulan service worker: PWA/APK kurulabilirliği için
// gereken kayıtlı bir fetch dinleyicisi sağlar, ama HİÇBİR ŞEYİ önbelleğe
// almaz. Uygulama sürekli güncellenen kodlara ve canlı Firestore verisine
// dayandığından, agresif önbellekleme kullanıcılara eski/bayat bir sürüm
// göstermeye yol açardı — bu yüzden her istek doğrudan ağa (network) geçer.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

// 2026-12-11: önceden HER istek (Firestore, Google, CDN dahil) buradan
// geçiriliyordu; bağlantı kopunca "Uncaught (in promise) TypeError: Failed to
// fetch" (sw.js:15) hataları konsolu dolduruyordu. Artık yalnız uygulamanın
// kendi GET istekleri ele alınır, diğerlerine hiç dokunulmaz (tarayıcı kendisi
// yapar); ağ hatası da yakalanıp normal bir ağ hatası olarak döndürülür.
self.addEventListener('fetch', event => {
  const istek = event.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;
  event.respondWith(fetch(istek).catch(() => Response.error()));
});
