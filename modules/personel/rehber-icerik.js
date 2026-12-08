// Personel modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// index.html, ik.html ve org-semasi.html bu dosyayı birlikte yükler; konular
// kendi sayfasına (sayfa: ...) gider. Rehber hiçbir kayıt yapmaz: yalnızca boş
// "Yeni Personel" formunu, "İmza Listesi Oluştur" ve "Yazım Farklarını
// Düzelt" pencerelerini gösterir; bunlar adım değişince kapanır. Mevcut bir
// personeli açan Düzenle penceresi açılmaz, yalnızca satırdaki düğme
// gösterilir.

(function () {
  const Y = rehberYardim;
  const kapat = ad => () => { if (typeof window[ad] === 'function') window[ad](); };
  const ipucu = m => `<div class="rhb-ipucu">💡 ${m}</div>`;
  const el = id => document.getElementById(id);
  const secili = id => el(id) && !el(id).classList.contains('sekme-seciliDegil');
  const aktif = () => { if (el('sekmeAktif') && !secili('sekmeAktif') && typeof sekmeDegistir === 'function') sekmeDegistir(false); };
  const arsiv = () => { if (el('sekmeArsiv') && !secili('sekmeArsiv') && typeof sekmeDegistir === 'function') sekmeDegistir(true); };
  const tablo = () => el('tabloGovde') && el('tabloGovde').closest('table');
  const satir = sec => () => Y.ilkSatirDugmesi('tabloGovde', sec) || tablo();
  const yeniForm = () => { aktif(); if (typeof modalAc === 'function') modalAc(); };
  const formKapat = kapat('modalKapat');
  const imzaAc = () => { if (typeof imzaListesiModalAc === 'function') imzaListesiModalAc(); };
  const imzaKapat = kapat('imzaListesiModalKapat');
  const ikBolum = metin => () => Array.from(document.querySelectorAll('#ikIcerik .ik-bolum')).find(b => (b.querySelector('h3') || {}).textContent && b.querySelector('h3').textContent.includes(metin));
  const yazimAc = () => { if (typeof ikYazimModaliAc === 'function') ikYazimModaliAc(); };
  const yazimKapat = () => { if (el('ikYazimKatman')) el('ikYazimKatman').classList.remove('acik'); };
  const ikBolumBaslik = () => { const b = document.querySelector('#personelForm .form-bolum-baslik'); return b ? [b, b.nextElementSibling] : null; };

  rehberKaydet({
    modul: 'personel',
    baslik: 'Personel',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭', sayfa: 'index',
        baslik: 'Modüle genel bakış',
        ozet: 'Aktif / ayrılan sekmeleri, sayılar, arama ve liste',
        adimlar: [
          {
            baslik: 'Personel modülüne hoş geldiniz',
            metin: `<p>Firmanın çalışan listesi burada tutulur. Eğitim, KKD, sağlık, kaza ve diğer modüller personeli bu listeden seçer; bu yüzden ilk doldurulması gereken modüllerden biridir.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => [el('sekmeAktif'), el('sekmeArsiv')],
            hazirla: aktif,
            baslik: 'Aktif Personel / İşten Ayrılanlar',
            metin: `<p>Personel silinmez, işten ayrılınca <b>İşten Ayrılanlar</b> sekmesine geçer. Parantez içinde her listedeki kişi sayısı yazar.</p>`
          },
          {
            hedef: () => ['a[href="../stajyer/index.html"]', 'a[href="org-semasi.html"]', 'a[href="../egitim/index.html"]', 'a[href="ik.html"]', '#dkmAcBtn', '#yoAcBtn'].map(s => document.querySelector(s)).filter(Boolean),
            baslik: 'İlgili sayfalar',
            metin: `<p><b>🎓 Staj</b>: stajyer takibi. <b>🗂️ Organizasyon Şeması</b>: bölüm ve unvan kademeleri. <b>📚 Eğitim</b>: personelin eğitim ve belgeleri. <b>👥 İK</b>: devir, engelli kotası, eğitim ve personel yapısı istatistikleri.</p>
              <p><b>📁 Dokümanlar</b> bu modülün form ve talimat dosyalarını, <b>📊 Yıllık Özet</b> seçilen yılın sayılarını gösterir.</p>`
          },
          {
            hedef: '#devirDaimIstatistikleri',
            hazirla: aktif,
            baslik: 'Giriş / çıkış sayıları',
            metin: `<p>Bu ay ve bu yıl işe başlayan ve ayrılan kişi sayıları ile <b>yıllık devir daim oranı</b> kendiliğinden hesaplanır.</p>
              <p>Devir oranı = bu yıl ayrılan ÷ (yıl başı ile bugünkü aktif personel sayısının ortalaması) × 100.</p>`
          },
          {
            hedef: () => [el('aramaKutusu'), el('bolumFiltre')],
            hazirla: aktif,
            baslik: 'Arama ve bölüm süzgeci',
            metin: `<p>Ad, sicil no, bölüm veya göreve göre arayabilir, tek bir bölümü süzebilirsiniz.</p>`
          },
          {
            hedef: tablo,
            hazirla: aktif,
            baslik: 'Personel listesi',
            metin: `<p>Sicil No, Ad Soyad, İşyeri Sicili, Bölüm, Görev, İşe Giriş ve Kıdem başlıklarına tıklayarak sıralayabilirsiniz.</p>
              <p>Satırdaki <b>Düzenle</b> kişinin bilgilerini açar; <b>Sil</b> kaydı onay sorduktan sonra listeden kaldırır.</p>`
          },
          {
            hedef: '#rhbAcBtn',
            baslik: 'Rehbere her zaman buradan dönebilirsiniz',
            metin: `<p>Diğer konular: yeni personel, işten ayrılma, Excel ve toplu işlemler, eğitim imza listesi, İK istatistikleri, organizasyon şeması.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'yeni', ikon: '➕', sayfa: 'index',
        baslik: 'Yeni personel ekleme',
        ozet: 'Zorunlu alanlar, işyeri sicili, pozisyon, İK bilgileri',
        adimlar: [
          {
            hedef: '#yeniPersonelBtn',
            hazirla: aktif,
            baslik: '+ Yeni Personel',
            metin: `<p>Tek tek eklemek için kullanılır. Çok sayıda kişiyi Excel ile tek seferde yükleyebilirsiniz (bkz. "Excel ve toplu işlemler").</p>`
          },
          {
            hedef: () => Y.alan('sicilNo', 'adSoyad'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Sicil No ve Ad Soyad',
            metin: `<p>İkisi de zorunludur. <b>Sicil No benzersiz olmalıdır</b>; aynı numarayla ikinci bir kayıt açılamaz.</p>`
          },
          {
            hedef: () => Y.alan('isveren'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'İşyeri Sicili',
            metin: `<p>Firmada birden çok işveren / SGK işyeri sicili varsa kişinin bağlı olduğu sicili seçin. Liste <b>Firma Yönetimi</b>'nde tanımlanan işyeri sicillerinden gelir.</p>`
              + ipucu('Engelli kotası işyeri sicili bazında hesaplanır; Temel İSG eğitiminin yenilenme süresi de sicilin tehlike sınıfından alınır. Bu yüzden doldurulması önerilir.')
          },
          {
            hedef: () => Y.alan('bolum', 'gorev'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Bölüm ve Görev',
            metin: `<p>İkisi de zorunludur. Aynı bölümü hep aynı yazımla girin; farklı yazımları (ör. "Bakım / BAKIM") sonradan İK sayfasındaki <b>🧹 Yazım Farklarını Düzelt</b> ile birleştirebilirsiniz.</p>`
          },
          {
            hedef: () => Y.alan('pozisyonId'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Organizasyon Pozisyonu',
            metin: `<p>İsteğe bağlıdır. Organizasyon Şeması'nda tanımladığınız kademelerden birini seçerseniz kişi şemada o kutunun altında görünür.</p>`
          },
          {
            hedef: () => Y.alan('iseGirisTarihi', 'istenCikisTarihi'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Giriş ve çıkış tarihleri',
            metin: `<p>İşe giriş tarihi zorunludur. <b>İşten çıkış tarihi</b> girilen kişi otomatik olarak İşten Ayrılanlar'a taşınır; çıkış tarihi girişten önce olamaz.</p>`
          },
          {
            hedef: ikBolumBaslik,
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'İK bilgileri',
            metin: `<p>Eğitim seviyesi, okul, engelli / sendikalı olup olmadığı, M/V, kapsamı, kıdem yılı ve lojman bilgileri isteğe bağlıdır.</p>
              <p>Bunlar <b>👥 İK</b> sayfasındaki engelli kotası ve personel yapısı grafiklerini besler.</p>`
          },
          {
            hedef: '#personelForm .modal-eylemler',
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Kaydet',
            metin: `<p>Eksik zorunlu alan varsa altında kırmızı uyarı çıkar ve kayıt yapılmaz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ayrilan', ikon: '🚪', sayfa: 'index',
        baslik: 'İşten ayrılan personel',
        ozet: 'Çıkış tarihi girme, arşiv listesi, geri alma',
        adimlar: [
          {
            hedef: satir('[data-duzenle]'),
            hazirla: aktif,
            baslik: 'İşten çıkışı işlemek',
            metin: `<p>Ayrılan kişinin satırında <b>Düzenle</b>'ye basıp <b>İşten Çıkış Tarihi</b>'ni girin ve kaydedin. Kişi aktif listeden çıkar.</p>`
              + ipucu('Ayrılan personeli Sil ile silmek yerine çıkış tarihi girin: devir oranı, İK istatistikleri ve geçmiş eğitim kayıtları bu kişiyi kullanmaya devam eder.')
          },
          {
            hedef: tablo,
            hazirla: arsiv,
            baslik: 'İşten Ayrılanlar listesi',
            metin: `<p>Bu sekmede <b>İşten Çıkış Tarihi</b> sütunu da görünür ve liste en son ayrılan en üstte olacak şekilde sıralanır. Yeni personel bu sekmeden eklenmez.</p>
              <p>Yanlışlıkla çıkış verilen kişiyi geri almak için Düzenle'den çıkış tarihini silip kaydedin; kişi aktif listeye döner.</p>`
          },
          {
            hedef: () => el('sekmeAktif'),
            hazirla: aktif,
            baslik: 'Diğer modüllerde',
            metin: `<p>Ayrılan personel İK istatistiklerinde (devir, ayrılanların çalışma süresi) kullanılmaya devam eder. Eğitim modülünde kişi seçerken de ayrı bir "İşten ayrılanlar" grubunda görünür; böylece ayrıldıktan sonra da eğitim kaydı girilebilir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'excel', ikon: '📊', sayfa: 'index',
        baslik: 'Excel ve toplu işlemler',
        ozet: 'Şablon, içe / dışa aktarma, toplu silme',
        adimlar: [
          {
            hedef: () => [el('sablonIndirBtn'), el('iceAktarBtn')],
            hazirla: aktif,
            baslik: 'Excel ile toplu yükleme',
            metin: `<p><b>Şablon İndir</b> ile boş Excel'i alın, her satıra bir kişi yazıp <b>İçe Aktar</b> ile yükleyin. Sonunda kaç kişinin eklendiği, eklenemeyen satırlar varsa nedenleriyle gösterilir.</p>
              <p>Tekli formdaki kurallar burada da geçerlidir (ör. aynı sicil no ikinci kez eklenmez).</p>`
          },
          {
            hedef: '#disaAktarBtn',
            hazirla: aktif,
            baslik: 'Dışa Aktar',
            metin: `<p>O an ekranda görünen listeyi — arama, bölüm süzgeci ve sıralama dahil — Excel'e verir. İşten Ayrılanlar sekmesindeyken ayrılanları aktarır.</p>`
          },
          {
            hedef: () => [el('tumunuSecCheckbox'), el('topluSilBtn')].filter(Boolean),
            hazirla: aktif,
            baslik: 'Toplu silme',
            metin: `<p>Soldaki kutularla kişi seçtiğinizde <b>Seçilenleri Sil</b> düğmesi çıkar. Başlıktaki kutu yalnızca o an görünen (arama ve süzgece uyan) kişileri seçer.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'imza', ikon: '✍️', sayfa: 'index',
        baslik: 'Eğitim imza listesi',
        ozet: 'Eğitim Katılım Formu (PDF) hazırlama',
        adimlar: [
          {
            hedef: '#imzaListesiBtn',
            hazirla: aktif,
            baslik: 'İmza Listesi Oluştur',
            metin: `<p>Seçtiğiniz personelin sicil no ve adının basılı olduğu, imza hanesi boş bir <b>Eğitim Katılım Formu</b> PDF'i hazırlar. Çıktıyı alıp ıslak imza ile imzalatabilirsiniz.</p>
              <p>Bu pencere eğitim kaydı oluşturmaz; kayıt için Eğitim modülünü kullanın.</p>`
          },
          {
            hedef: () => [Y.alan('ilTuruId'), Y.alan('ilTarih'), Y.alan('ilTarih2'), Y.alan('ilSaat')].flat(),
            hazirla: imzaAc, temizle: imzaKapat,
            baslik: 'Eğitim türü, tarih, süre',
            metin: `<p>Türü seçin; Temel İSG'de 2. gün tarihi açılır, saatli eğitimlerde süre girilir. Tarih bugünle dolu gelir.</p>`
          },
          {
            hedef: () => Y.alan('ilEgitimci', 'ilIsverenVekili'),
            hazirla: imzaAc, temizle: imzaKapat,
            baslik: 'Eğitimci ve işveren vekili',
            metin: `<p>Eğitimci, Hizmet Sözleşmesi modülündeki en güncel (feshedilmemiş) İG Uzmanı adıyla önerilir; eğitimi başka biri verdiyse değiştirin. İşveren vekili boş bırakılabilir.</p>`
          },
          {
            hedef: () => { const a = el('ilPersonelArama'); return a ? [a.parentElement, el('ilPersonelListesi'), el('ilSeciliSayisi')] : null; },
            hazirla: imzaAc, temizle: imzaKapat,
            baslik: 'Katılımcılar',
            metin: `<p>İsim veya sicil no ile arayıp katılanları işaretleyin; <b>Tümünü Seç</b> o an listede görünen herkesi seçer.</p>`
          },
          {
            hedef: '#ilFormAyarlariBtn',
            hazirla: imzaAc, temizle: imzaKapat,
            baslik: 'Form Ayarları',
            metin: `<p>PDF'in sağ üst köşesindeki doküman no, sürüm tarihi gibi form bilgilerini buradan düzenlersiniz.</p>`
          },
          {
            hedef: '#ilOlusturBtn',
            hazirla: imzaAc, temizle: imzaKapat,
            baslik: 'PDF oluştur',
            metin: `<p>Tür, tarih ve en az bir katılımcı seçiliyse PDF indirilir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ik', ikon: '👥', sayfa: 'ik',
        baslik: 'İK istatistikleri',
        ozet: 'Devir, engelli kotası, eğitim uyumu, personel yapısı',
        adimlar: [
          {
            sayfa: 'index',
            hedef: 'a[href="ik.html"]',
            baslik: '👥 İK sayfası',
            metin: `<p>Personel listesinden otomatik hesaplanan İK istatistikleri bu sayfadadır. İleri'ye bastığınızda rehber İK sayfasına geçer.</p>`
          },
          {
            hedef: () => document.querySelector('.ik-ust'),
            baslik: 'Dönem seçimi',
            metin: `<p>Giriş / çıkış, devir ve eğitim saatleri seçilen yıla göre; engelli kotası ve personel yapısı ise bugüne göre hesaplanır.</p>`
          },
          {
            hedef: '#ikOzet',
            baslik: 'Özet kartlar',
            metin: `<p>Aktif personel, yılın giren / ayrılan sayıları, devir oranı, engelli çalışan ve kota durumu, ortalama kıdem, Temel İSG uyumu ve toplam eğitim saati tek bakışta görünür.</p>`
          },
          {
            hedef: ikBolum('Engelli'),
            baslik: 'Engelli çalışan kotası',
            metin: `<p>50 ve üzeri işçi çalıştıran her işyeri sicili için %3 engelli kotası ayrı hesaplanır; eksik varsa kırmızı ile kaç kişi eksik olduğu yazar.</p>
              <p>İşyeri sicili girilmemiş personel hiçbir sicilin kotasına sayılmaz; bu durumda uyarı çıkar.</p>`
          },
          {
            hedef: ikBolum('Devri'),
            baslik: 'Personel devri',
            metin: `<p>Aylık giriş / çıkış grafiği, son 5 yılın devir oranları, ilk 6 ay ve ilk 1 yılda ayrılanlar ve bölüm bazında devir burada. Devir oranı %20 ve üzeri olan bölümler kırmızı yazılır.</p>`
          },
          {
            hedef: ikBolum('Eğitim'),
            baslik: 'Eğitim uyumu',
            metin: `<p>Her eğitim türü için geçerli, 30 gün içinde bitecek, süresi geçmiş ve kaydı olmayan kişi sayıları ile uyum yüzdesi; bölüm bazında Temel İSG uyumu.</p>
              <p>Altta açılır listelerde Temel İSG'si eksik / süresi geçmiş olanlar ve o yıl işe girip İş Başı Eğitimi kaydı olmayanlar isim isim görünür.</p>`
          },
          {
            hedef: ikBolum('Yapısı'),
            baslik: 'Personel yapısı',
            metin: `<p>Sendikalı, lojmanda kalan, engelli sayıları ile işyeri sicili, kıdem, bölüm, kapsamı ve M/V dağılım grafikleri.</p>`
          },
          {
            hedef: () => (el('ikYazimKatman') || {}).querySelector ? el('ikYazimKatman').querySelector('.modal-kutu') : null,
            hazirla: yazimAc, temizle: yazimKapat,
            baslik: '🧹 Yazım Farklarını Düzelt',
            metin: `<p>M/V, Kapsamı, Görev ve Bölüm alanlarında aynı değerin farklı yazımlarını (büyük/küçük harf, nokta, kısaltma) bulur ve önerilen tek yazımı gösterir.</p>
              <p>İşaretlediğiniz satırlar <b>İşaretlileri Düzelt</b> ile, onay alındıktan sonra aktif ve ayrılmış tüm personel kayıtlarında düzeltilir.</p>`
          },
          {
            hedef: '#ikYazdirBtn',
            baslik: 'Yazdır / PDF',
            metin: `<p>Sayfanın tamamını yazdırır; yazıcı yerine "PDF olarak kaydet" seçerek rapor dosyası alabilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'org', ikon: '🗂️', sayfa: 'org-semasi',
        baslik: 'Organizasyon şeması',
        ozet: 'Bölüm ve unvan kademeleri, personel atama, yazdırma',
        adimlar: [
          {
            sayfa: 'index',
            hedef: 'a[href="org-semasi.html"]',
            baslik: '🗂️ Organizasyon Şeması',
            metin: `<p>Firmanın bölüm ve yönetim kademelerini tanımladığınız sayfadır.</p>`
          },
          {
            sayfa: 'index',
            hedef: satir('[data-duzenle]'),
            hazirla: aktif,
            baslik: 'Personeli pozisyona atama',
            metin: `<p>Atama personel kaydından yapılır: <b>Düzenle</b> → <b>Organizasyon Pozisyonu</b> alanından kademeyi seçip kaydedin. Şema kendiliğinden oluşur.</p>
              <p>İleri'ye bastığınızda rehber Organizasyon Şeması sayfasına geçer.</p>`
          },
          {
            hedef: '#pozisyonForm',
            baslik: 'Bölüm ve unvan ekleme',
            metin: `<p>Önce bölümleri ekleyin: adı yazıp üst seçimi <b>"Bölüm (En Üst Seviye)"</b> bırakın.</p>
              <p>Sonra unvanları (müdür, formen, vardiya amiri vb.) kendi adlandırmanızla ekleyip üst olarak bağlı olduğu bölümü / unvanı seçin.</p>`
          },
          {
            hedef: '#agacKutusu',
            baslik: 'Şema',
            metin: `<p>Kademeler girintili ağaç olarak görünür; her kutuda o pozisyona atanmış kişiler ve sayısı yazar.</p>
              <p><b>Sil</b> pozisyonu alt pozisyonlarıyla birlikte siler; bu pozisyonlara atanmış personelin ataması kaldırılır.</p>`
          },
          {
            hedef: '#orgYazdirBtn',
            baslik: 'Şema olarak yazdır',
            metin: `<p>Klasik kutu ve bağlantı çizgili organizasyon şemasını yazdırılabilir biçimde hazırlar.</p>`
          }
        ]
      }
    ]
  });
})();
