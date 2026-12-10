// Kök dizindeki yönetim sayfaları — "📘 Nasıl Kullanılır" rehber içeriği
// (bkz. core/rehber.js). Tek dosya, sayfa adına göre içerik seçer:
// dashboard, firma-yonetim, kullanicilar, ayarlar, cop-kutusu.
//
// Rehber hiçbir kayıt yapmaz ve hiçbir pencere açmaz: yalnızca sayfadaki
// alanları gösterir. Firma satırlarındaki seçim kutuları (tehlike sınıfı,
// sektör) değiştiği anda kaydettiği için onlara dokunmaz; barkod penceresi
// firma adresini harici QR servisine gönderdiği için açılmaz.

(function () {
  const sayfa = (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '');
  const el = id => document.getElementById(id);
  const hepsi = sec => Array.from(document.querySelectorAll(sec));
  const ilkFirmaSatiri = () => document.querySelector('#firmaListesi .firma-satir');
  const satirDugmeleri = sec => { const s = ilkFirmaSatiri(); return s ? Array.from(s.querySelectorAll(sec)) : []; };

  const TANIMLAR = {
    // ====================================================================
    dashboard: {
      baslik: 'Ana Sayfa',
      konular: [
        {
          id: 'genel', ikon: '🧭', baslik: 'Ana sayfa', ozet: 'Firma, modüller, plan, bildirimler',
          adimlar: [
            {
              baslik: 'Risk360 ana sayfası',
              metin: `<p>Seçili firmanın tüm İSG modülleri buradan açılır. Her firmanın verisi ayrı tutulur; bir firmada girilen kayıt diğerinde görünmez.</p>
                <p>Her modülün kendi sayfasında da <b>📘 Nasıl Kullanılır</b> düğmesi vardır; o modülü adım adım anlatır.</p>`
            },
            {
              hedef: () => [el('aktifFirmaRozeti'), el('baglantiGrubu')].filter(Boolean),
              baslik: 'Aktif firma',
              metin: `<p>Sol üstte şu an çalıştığınız firma. <b>Firma Değiştir</b> ile yönettiğiniz başka bir firmaya geçersiniz; açtığınız tüm modüller o firmanın verisiyle çalışır.</p>
                <p>Yönetici hesabında yanında Firma Yönetimi, Kullanıcılar, Giriş Kayıtları, Yapılan İşlemler, Çöp Kutusu ve Ayarlar bağlantıları da bulunur.</p>`
            },
            {
              hedef: () => el('planSeridi'),
              baslik: 'İş Planım ve Notlarım',
              metin: `<p>Yalnızca size görünen iş planı ve notlar. Şeritte yaklaşan ya da termini geçen işlerin sayısı ve ilki görünür; tıklayınca Planlayıcı açılır.</p>
                <p>Modüllerdeki <b>📝 Plana Ekle</b> düğmeleri kaydı buraya hatırlatma olarak ekler.</p>`
            },
            {
              hedef: () => el('modulGrid'),
              baslik: 'Modüller',
              metin: `<p>Modüller adlarına göre sıralıdır. Kartın üzerindeki etiketler:</p>
                <ul><li><b>SADECE GÖRÜNTÜLEME</b>: hesabınız bu modülde kayıt ekleyemez,</li><li><b>YETKİNİZ YOK</b>: rolünüz bu modüle erişemez,</li><li><b>YAKINDA</b>: henüz açılmamış modül.</li></ul>`
            },
            {
              hedef: () => { const z = el('bildirimZili'); return z && z.style.display !== 'none' ? z : null; },
              baslik: 'Bildirimler',
              metin: `<p>Sağ üstteki 🔔 zil, başka bir kullanıcı (ör. düzenleyici) yeni kayıt eklediğinde sayı gösterir; tıklayınca listesi açılır ve ilgili kayda gidilir.</p>
                <p>Yanında <b>📖 Kullanım Kılavuzu</b> (uygulamanın genel anlatımı ve modüller arası bağlantılar) ve <b>🔑 Şifremi Değiştir</b> bulunur.</p>`
            }
          ]
        }
      ]
    },
    // ====================================================================
    'firma-yonetim': {
      baslik: 'Firma Yönetimi',
      konular: [
        {
          id: 'genel', ikon: '🏢', baslik: 'Firmalar', ozet: 'Ekleme, tehlike sınıfı, bölümler, sicil',
          adimlar: [
            {
              baslik: 'Firma Yönetimi',
              metin: `<p>Hizmet verdiğiniz her firma burada tanımlanır. Her firmanın tüm modül verisi ayrı tutulur.</p>
                <p>Firmanın <b>tehlike sınıfı</b> eğitim süreleri, sertifikalar, uzman/hekim süre hesapları gibi pek çok yerde kullanılır; doğru seçin.</p>`
            },
            {
              hedef: () => el('ekleForm'),
              baslik: 'Yeni firma',
              metin: `<p>Firma adını yazın, tehlike sınıfını ve sektörü seçip <b>+ Firma Ekle</b>. Firma hemen listeye ve Firma Değiştir ekranına gelir.</p>`
            },
            {
              hedef: () => { const s = ilkFirmaSatiri(); return s ? s.querySelector('.sol') : el('firmaListesi'); },
              baslik: 'Tehlike sınıfı ve sektör',
              metin: `<p>Satırdaki iki seçim kutusu firmanın tehlike sınıfını ve sektörünü değiştirir; seçtiğiniz anda kaydedilir.</p>`
            },
            {
              hedef: () => satirDugmeleri('[data-logo], [data-bolumler], [data-isverenler]'),
              baslik: 'Logo, bölümler, işyeri sicilleri',
              metin: `<ul><li><b>Logo</b>: Word/PDF raporların üst bilgisinde kullanılır.</li>
                <li><b>Bölümler</b>: her satıra bir bölüm/pozisyon (kişi adı değil). Formlardaki "Sorumlu" alanlarının altında hızlı seçim düğmesi olarak çıkar.</li>
                <li><b>İşyeri Sicilleri</b>: aynı sahada çalışan farklı sicilli işverenler (ör. ana firma ve servis/teknik şirketleri); her biri için ayrı tehlike sınıfı seçilebilir. Personel kaydında çalışanın hangi işverene bağlı olduğu buradan seçilir.</li></ul>`
            },
            {
              hedef: () => satirDugmeleri('[data-barkod], [data-is-izni-sifre]'),
              baslik: 'Barkodlar',
              metin: `<p>Sahaya asılacak QR posterleri: <b>Ramak Kala</b> (çalışan ramak kala/tehlike bildirir), <b>İş İzni</b> (sorumlu bölüm ve İSG imzası için ayrı), <b>Ekipman Kontrol</b> (acil durum ekipmanı kontrol formu), <b>Risk Bildirimi</b>.</p>
                <p>Barkodla gelen bildirimler giriş yapılmadan doldurulur ve ilgili modüle düşer. <b>🔒 İş İzni Şifreleri</b> iş izni barkodlarına isteğe bağlı şifre koyar.</p>`
            },
            {
              hedef: () => satirDugmeleri('[data-duzenle], [data-sil]'),
              baslik: 'Yeniden adlandır, sil',
              metin: `<p>Firma adı değiştirilebilir; veriler etkilenmez.</p>
                <div class="rhb-ipucu"><b>Sil</b> firmayı listeden kaldırır ve bu tarayıcıdaki modül verilerini de temizler. Emin değilseniz silmeyin.</div>`
            }
          ]
        }
      ]
    },
    // ====================================================================
    kullanicilar: {
      baslik: 'Kullanıcılar',
      konular: [
        {
          id: 'genel', ikon: '👥', baslik: 'Kullanıcı hesapları', ozet: 'Admin, İK, düzenleyici, bakım',
          adimlar: [
            {
              baslik: 'Kullanıcılar',
              metin: `<p>Uygulamaya giriş yapacak kişilerin hesapları. Kısıtlı hesaplar yalnızca sizin seçtiğiniz firmalara erişir ve <b>hiçbiri kayıt silemez</b>.</p>`
            },
            {
              hedef: () => [el('yeniAdminBtn'), el('adminListesi')].filter(Boolean),
              baslik: 'Tam yetkili (admin) hesaplar',
              metin: `<p>Sizinle aynı yetkilere sahip ikinci bir yönetici. Yönettiğiniz tüm firmalara ortak yönetici olarak eklenir; silme dahil her işlemi yapabilir.</p>`
            },
            {
              hedef: () => [el('yeniKullaniciBtn'), el('kullaniciListesi')].filter(Boolean),
              baslik: 'Kısıtlı hesaplar',
              metin: `<p><b>+ Yeni Kısıtlı Kullanıcı</b> ile ad, kullanıcı adı, şifre, rol ve erişebileceği firmalar seçilir. Roller:</p>
                <ul><li><b>İK</b>: yalnızca Personel ve Eğitim'de kayıt ekler, diğerlerini görür.</li>
                <li><b>Düzenleyici</b>: tüm modüllerde ekleme/düzenleme yapar, silemez; yeni kayıt eklediğinde size bildirim düşer.</li>
                <li><b>Bakım</b>: yalnızca İş İzinleri'nde kendi onay imzasını atar; isterseniz İSG onayı da verebilir.</li></ul>
              <p>Kimin ne zaman girdiğini <b>Giriş Kayıtları</b>, ne yaptığını <b>Yapılan İşlemler</b> sayfasında görebilirsiniz.</p>`
            }
          ]
        }
      ]
    },
    // ====================================================================
    ayarlar: {
      baslik: 'Ayarlar',
      konular: [
        {
          id: 'genel', ikon: '⚙️', baslik: 'Ayarlar', ozet: 'Bulut bağlantısı, e-posta',
          adimlar: [
            {
              hedef: () => document.querySelector('.durum-kutusu'),
              baslik: 'Bulut bağlantısı',
              metin: `<p>Veriler Firebase/Firestore üzerinden tüm cihazlar arasında eşitlenir. Burada bağlantının durumu ve kullanılan proje görünür.</p>
                <div class="rhb-ipucu">Yeşil değilse kayıtlarınız yalnızca bu tarayıcıda kalabilir; internet bağlantınızı kontrol edin.</div>`
            },
            {
              hedef: () => [el('configMetni'), el('kaydetBtn'), el('sifirlaBtn')].filter(Boolean),
              baslik: 'Firebase yapılandırması',
              metin: `<p>Farklı bir kurulum için başka bir Firebase projesine geçmek gerektiğinde, Firebase Console'daki yapılandırma kod bloğunu buraya yapıştırıp <b>Kaydet ve Yeniden Başlat</b>.</p>
                <div class="rhb-ipucu">Normal kullanımda burayı değiştirmeyin; yanlış yapılandırma tüm verilere erişimi keser.</div>`
            },
            {
              hedef: () => [el('epServiceId'), el('epTemplateId'), el('epPublicKey'), el('epAktif'), el('epTestBtn')].filter(Boolean),
              baslik: 'E-posta bildirimleri',
              metin: `<p>Uygunsuzluk kayıtlarındaki <b>Mail Gönder</b> için EmailJS hesabınızın Service ID, Template ID ve Public Key bilgileri. Bir kez girmeniz yeterli; firma verisiyle eşitlenir.</p>
                <p>Kaydettikten sonra <b>Test E-postası Gönder</b> ile deneyin. Şablonda kullanılacak değişkenler sayfadaki açıklamada yazılı.</p>`
            }
          ]
        }
      ]
    },
    // ====================================================================
    'cop-kutusu': {
      baslik: 'Çöp Kutusu',
      konular: [
        {
          id: 'genel', ikon: '🗑', baslik: 'Çöp kutusu', ozet: 'Silinenleri bulma ve geri getirme',
          adimlar: [
            {
              baslik: 'Çöp Kutusu',
              metin: `<p>Tüm modüllerde silinen kayıtlar <b>30 gün</b> burada saklanır. Birlikte silinenler (ör. bir yüklenici firma ve personeli) tek satırda durur ve birlikte geri gelir.</p>`
            },
            {
              hedef: () => [el('ckArama'), el('ckFirma'), el('ckModul'), el('ckDurum')].filter(Boolean),
              baslik: 'Arama ve süzme',
              metin: `<p>Kayıt adı, silen kullanıcı ya da modüle göre arayın; firma ve modül seçin. Varsayılan olarak yalnızca henüz geri getirilmemiş kayıtlar listelenir.</p>`
            },
            {
              hedef: () => document.querySelector('.ck-tablo'),
              baslik: 'Geri getirme',
              metin: `<p>Satırda silinme zamanı, silen kişi, firma, modül ve silinen kayıtlar görünür. <b>Geri Getir</b> kaydı içeriğiyle birlikte eski yerine ekler.</p>
                <p>Kimin ne sildiğini ve diğer işlemleri ayrıntılı görmek için üstteki <b>📝 Yapılan İşlemler</b>.</p>`
            }
          ]
        }
      ]
    }
  };

  const t = TANIMLAR[sayfa];
  if (!t) return;
  rehberKaydet(Object.assign({ modul: 'yonetim-' + sayfa }, t));
})();
