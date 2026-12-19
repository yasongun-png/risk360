// Acil Durum modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Bu dosya index.html, plan-detay.html ve plan.html'de yüklenir; her adım
// hangi sayfada gösterileceğini "sayfa" ile söyler, rehber gerekirse o
// sayfaya geçip kaldığı yerden devam eder. Rehber hiçbir kayıt yapmaz:
// açtığı formlar boş "Yeni ..." formlarıdır ve adım değişince kapanır.

(function () {
  const Y = rehberYardim;
  const kapat = ad => () => { if (typeof window[ad] === 'function') window[ad](); };
  const eylemler = formId => () => document.querySelector(`#${formId} .modal-eylemler`);
  const ipucu = m => `<div class="rhb-ipucu">💡 ${m}</div>`;

  rehberKaydet({
    modul: 'acil-durum',
    baslik: 'Acil Durum',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭', sayfa: 'index',
        baslik: 'Modüle genel bakış',
        ozet: 'Sekmeler, plan sayfaları ve üst düğmeler neye yarar?',
        adimlar: [
          {
            baslik: 'Acil Durum modülüne hoş geldiniz',
            metin: `<p>Bu modülde acil durum yönetiminin tamamı tek yerde tutulur:</p>
              <ul><li><b>Acil durum planı</b> (Planlama Merkezi + Plan Belgesi)</li>
              <li><b>Acil durum ekipleri</b> ve görevlendirme yazıları</li>
              <li><b>Acil durum ekipmanları</b> ve periyodik kontrolleri</li>
              <li><b>Yangın tüpleri</b>, <b>gaz ölçüm cihazları</b> ve <b>tatbikatlar</b></li></ul>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: '.sekme-cubugu',
            baslik: 'Sekmeler',
            metin: `<p>Her konu ayrı bir sekmededir:</p>
              <ul><li><b>Yangın Tüpü</b> — tüp envanteri, dolum/bakım tarihleri, dış firma kontrolleri</li>
              <li><b>Gaz Ölçüm Cihazları</b> — cihazlar ve kalibrasyon kayıtları</li>
              <li><b>Ekipler</b> — ekip üyesi atamaları</li>
              <li><b>Uygunluk Değerlendirmesi</b> — atanan ekip sayısı yönetmeliğe yetiyor mu?</li>
              <li><b>Ekipman</b> — hidrant, yangın dolabı, göz duşu vb. ve kontrolleri</li>
              <li><b>Tatbikatlar</b> — planlanan ve yapılan tatbikatlar</li></ul>`
          },
          {
            hedef: () => document.querySelector('a[href="plan-detay.html"]'),
            baslik: 'Planlama Merkezi',
            metin: `<p>Acil durum planının <b>verileri</b> burada girilir: tesis bilgileri, senaryolar, yönetim yapısı, tahliye planları, dış kurumlar, öz denetim ve mevzuat uygunluğu.</p>`
          },
          {
            hedef: () => document.querySelector('.dashboard-ust a[href="plan.html"]'),
            baslik: 'Acil Durum Planı belgesi',
            metin: `<p>Girilen tüm veriler burada <b>tek bir plan belgesinde</b> birleşir; Word, PDF veya PPTX olarak indirilir, imzalı hâli geri yüklenir.</p>`
          },
          {
            hedef: () => document.querySelector('a[href="../harita/index.html"]'),
            baslik: 'Harita',
            metin: `<p>Ekipmanları, toplanma alanlarını ve tahliye noktalarını tesis haritası üzerinde görmek için kullanılır.</p>`
          },
          {
            hedef: () => [document.getElementById('dkmAcBtn'), document.getElementById('yoAcBtn')].filter(Boolean),
            baslik: 'Dokümanlar ve Yıllık Özet',
            metin: `<p><b>📁 Dokümanlar</b>: Bu modüle ait form, talimat, prosedür ve eğitim sunumlarını saklar; uygulama içinde açılır.</p>
              <p><b>📊 Yıllık Özet</b>: Seçilen yılın sayılarını ve grafiklerini verir; Yıllık Değerlendirme Raporu'na satır olarak eklenir.</p>`
          },
          {
            hedef: '#rhbAcBtn',
            baslik: 'Rehbere her zaman buradan dönebilirsiniz',
            metin: `<p>Diğer konular: plan hazırlama, ekip görevlendirme, ekipman ekleme ve kontrolü, yangın tüpü, tatbikat ve gaz ölçüm cihazları.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'plan', ikon: '📄',
        baslik: 'Acil durum planı hazırlama',
        ozet: 'Planlama Merkezi\'nde verileri girip planı Word/PDF olarak almak',
        adimlar: [
          {
            sayfa: 'index',
            hedef: () => document.querySelector('a[href="plan-detay.html"]'),
            baslik: '1. Planlama Merkezi\'ne girin',
            metin: `<p>Plan hazırlığı <b>🗂️ Planlama Merkezi</b> sayfasından başlar. İleri'ye bastığınızda rehber sizi o sayfaya götürüp devam edecek.</p>`
          },
          {
            sayfa: 'plan-detay',
            hedef: '.sekme-cubugu',
            hazirla: () => Y.sekme('tesisBilgi'),
            baslik: '2. Planın bölümleri',
            metin: `<p>Sekmeleri <b>soldan sağa</b> sırayla doldurmanız yeterlidir. Her sekme planın bir bölümüne karşılık gelir.</p>
              ${ipucu('Bu sayfadaki alanlar yazdıkça otomatik kaydedilir; ayrı bir "Kaydet" düğmesi yoktur.')}`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('tesisBilgi'),
            hedef: () => [document.getElementById('tesisTurleriKutusu'), document.getElementById('tbAdres')],
            baslik: '3. Tesis Bilgi Formu',
            metin: `<p>Önce tesisin türünü işaretleyin (birden fazla seçilebilir). Ardından adres, faaliyet konusu, vardiya ve çalışan sayıları, bina/kat sayısı gibi genel bilgileri girin.</p>
              <p>Altta katlanır başlıklarda <b>teknik altyapı</b> (yangın pompası, jeneratör vb.), <b>personel kategorileri</b> (kadrolu, taşeron, engelli…) ve <b>iletişim zinciri</b> yer alır.</p>`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('senaryo'),
            hedef: () => [document.getElementById('senaryoSablonBtn'), document.getElementById('yeniSenaryoBtn')],
            baslik: '4. Tehlike ve senaryo kartları',
            metin: `<p>Olası acil durumları (yangın, patlama, kimyasal yayılım, deprem…) senaryo kartı olarak ekleyin.</p>
              <ul><li><b>📚 Hazır Kütüphaneden Ekle</b>: hazır senaryoları işaretleyip tek seferde ekler — en hızlı yol budur.</li>
              <li><b>+ Senaryo Ekle</b>: işyerinize özel bir senaryo yazmak için.</li></ul>`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('komuta'),
            hedef: () => [document.getElementById('yeniEkipTanimiBtn'), document.getElementById('komutaStandartBtn')],
            baslik: '5. Yönetim yapısı ve ekip tanımları',
            metin: `<p><b>Ekip Tanımları</b>: her ekip türünün görevi, müdahale sınırı ve eğitim gereksinimi.</p>
              <p><b>Standart Yapıyı Oluştur</b>: Acil Durum Yöneticisi → Olay Komutanı → ekipler zincirini tek tıkla kurar; sonra pozisyonlara kişi atarsınız.</p>
              ${ipucu('Ekiplere kişi ataması ana sayfadaki <b>Ekipler</b> sekmesinden yapılır.')}`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('tahliye'),
            hedef: '#yeniTahliyeAlaniBtn',
            baslik: '6. Tahliye planları',
            metin: `<p>Her bina/kat için kaçış yolunu, toplanma alanını ve acil müdahale noktalarını <b>+ Tahliye Planı Ekle</b> ile girin.</p>`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('kimyasal'),
            hedef: '#yeniKimyasalEkiBtn',
            baslik: '7. Kimyasal ekleri',
            metin: `<p>Kimyasal Envanteri'ndeki maddeler için ilk yardım, yangınla mücadele ve izolasyon mesafesi bilgilerini ekleyin.</p>`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('kroki'),
            hedef: '#yeniKrokiKontrolBtn',
            baslik: '8. Kroki kontrolü',
            metin: `<p>Kaçış planı krokisindeki unsurların (yangın tüpü, acil çıkış, toplanma alanı…) sahada gerçekten bulunup bulunmadığını kontrol maddesi olarak kaydedin. Eksikler için sorumlu ve termin verin.</p>`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('disKurumlar'),
            hedef: '#yeniDisKurumBtn',
            baslik: '9. Dış kurumlar',
            metin: `<p>İtfaiye, 112, AFAD, hastane, komşu tesis gibi kurumların telefon ve yetkili bilgilerini girin. Plan belgesinde iletişim listesi olarak çıkar.</p>`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('ozDenetim'),
            hedef: () => [document.getElementById('ozDenetimindenEylemOlusturBtn'), document.getElementById('yeniEylemBtn')],
            baslik: '10. Öz denetim ve eylem planı',
            metin: `<p>Öz denetim sorularını cevaplayın. <b>Eksiklerden Eylem Planı Oluştur</b>, "Hayır/Kısmen" cevaplarını sorumlu ve terminli eylemlere çevirir.</p>`
          },
          {
            sayfa: 'plan-detay',
            hazirla: () => Y.sekme('mevzuat'),
            hedef: () => [document.getElementById('mevzuatEksiklerdenEylemOlusturBtn'), document.getElementById('yeniMevzuatMaddesiBtn')],
            baslik: '11. Mevzuat uygunluk',
            metin: `<p>6331 sayılı Kanun ve ilgili yönetmeliklerden hazır bir madde seti otomatik gelir. Her maddenin uygunluğunu işaretleyin; eksikleri yine eylem planına aktarabilirsiniz.</p>`
          },
          {
            sayfa: 'plan-detay',
            hedef: () => document.querySelector('.dashboard-ust a[href="plan.html"]'),
            baslik: '12. Plan belgesine geçin',
            metin: `<p>Veriler tamamlandıktan sonra <b>📄 Plan Belgesi</b> sayfasında hepsi tek belgede birleşir. İleri ile oraya geçiyoruz.</p>`
          },
          {
            sayfa: 'plan',
            hedef: '#planSablonBtn',
            baslik: '13. Hazır şablon (isteğe bağlı)',
            metin: `<p><b>📋 Hazır Şablon Kullan</b>, tesis türüne uygun hazır metinlerle Olası Acil Durumlar, Önleyici Tedbirler, Tahliye Planı, Uyarı Sistemleri ve Dış Kurum alanlarını doldurur. Sonra metinleri işyerinize göre düzenlersiniz.</p>
              ${ipucu('Şablon bu beş alanın üzerine yazar; uygulamadan önce onayınızı ister.')}`
          },
          {
            sayfa: 'plan',
            hedef: () => Y.alan('planHazirlanmaTarihi', 'planGecerlilikTarihi', 'planHazirlayan', 'planOnaylayan'),
            baslik: '14. Hazırlayan, onaylayan ve tarihler',
            metin: `<p>Hazırlanma ve geçerlilik tarihini, hazırlayan ve onaylayan kişileri unvanlarıyla girin. Bunlar belgenin kapak ve imza bölümüne yazılır.</p>`
          },
          {
            sayfa: 'plan',
            hedef: () => Y.alan('planOlasiAcilDurumlar', 'planOzelRiskBolgeleri'),
            baslik: '15. Plan metinleri',
            metin: `<p>Olası acil durumlar, özel risk bölgeleri, önleyici tedbirler, tahliye planı ve toplanma yerlerini yazın (listelerde her satıra bir madde).</p>
              <p>Altta <b>Ekip Bilgileri</b>, Ekipler sekmesindeki atamalardan otomatik gelir.</p>`
          },
          {
            sayfa: 'plan',
            hedef: () => [document.getElementById('planWordIndirBtn'), document.getElementById('planPdfIndirBtn'), document.getElementById('planPptxIndirBtn')],
            baslik: '16. Planı indirin',
            metin: `<p>Planı <b>Word</b> (düzenlenebilir), <b>PDF</b> veya eğitimde kullanmak için <b>PPTX</b> olarak indirin.</p>
              ${ipucu('Üstte eksik veri uyarısı çıkarsa, belirtilen sekmeyi doldurup tekrar indirin.')}`
          },
          {
            sayfa: 'plan',
            hedef: '#planBelgeAlani',
            baslik: '17. İmzalı planı yükleyin',
            metin: `<p>Islak imzalı/onaylı plan taranıp buraya yüklenir; denetimde orijinal belge olarak gösterilir.</p>`
          },
          {
            sayfa: 'plan',
            hedef: '#yeniRevizyonBtn',
            baslik: '18. Revizyon geçmişi',
            metin: `<p>Plan her güncellendiğinde <b>+ Revizyon Ekle</b> ile revizyon numarası, tarih ve değişiklik nedenini kaydedin.</p>
              ${ipucu('Plan; tesis, faaliyet veya mevzuat değiştiğinde ve tehlike sınıfına göre belirlenen sürelerde yenilenmelidir.')}`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ekip', ikon: '👷', sayfa: 'index',
        baslik: 'Acil durum ekiplerini görevlendirme',
        ozet: 'Ekip üyesi atama, toplu yükleme, görevlendirme yazısı, yeterlilik kontrolü',
        adimlar: [
          {
            hazirla: () => Y.sekme('ekipler'),
            hedef: '.sekme-cubugu [data-sekme="ekipler"]',
            baslik: '1. Ekipler sekmesi',
            metin: `<p>Söndürme, kurtarma, koruma, ilk yardım, koordinasyon ve destek ekiplerine kişi ataması burada yapılır.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipler'),
            hedef: '#yeniEkipBtn',
            baslik: '2. Yeni ekip üyesi',
            metin: `<p><b>+ Ekip Üyesi Ekle</b> ile atama formu açılır. Rehber şimdi bu formu boş olarak açacak (kayıt yapılmaz).</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipler'); Y.tikla('#yeniEkipBtn'); },
            temizle: kapat('ekipModalKapat'),
            hedef: () => Y.alan('ekipPersonelId'),
            baslik: '3. Personeli seçin',
            metin: `<p>Listeden personeli seçin; sicil no, bölüm ve görev Personel modülünden otomatik dolar.</p>
              <p>Fabrika personeli değilse (yüklenici, misafir) listedeki <b>✏️ Fabrika personeli dışında</b> seçeneğiyle ad ve bölümü elle girebilirsiniz.</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipler'); Y.tikla('#yeniEkipBtn'); },
            temizle: kapat('ekipModalKapat'),
            hedef: () => Y.alan('ekipTuru', 'ekipRol'),
            baslik: '4. Ekip türü ve rol',
            metin: `<p><b>Ekip Türü</b>: kişinin acil durumdaki görevi (Söndürme, Kurtarma, Koruma, İlk Yardım…).</p>
              <p><b>Rol</b>: Ekip Başı, Ekip Üyesi, Acil Durum Koordinatörü vb. Her ekibe bir ekip başı atamayı unutmayın.</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipler'); Y.tikla('#yeniEkipBtn'); },
            temizle: kapat('ekipModalKapat'),
            hedef: () => Y.alan('ekipVardiya', 'ekipTelefon', 'ekipEgitimTarihi', 'ekipGecerlilikTarihi'),
            baslik: '5. Vardiya, telefon ve eğitim',
            metin: `<p>Vardiyayı seçin; her vardiyada yeterli ekip üyesi olup olmadığı buna göre değerlendirilir.</p>
              <p><b>Acil durum eğitim tarihi</b> ve <b>geçerlilik tarihi</b> girilir; süresi geçen eğitimler <b>Uygunluk Değerlendirmesi</b> sekmesinde ayrıca listelenir.</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipler'); Y.tikla('#yeniEkipBtn'); },
            temizle: kapat('ekipModalKapat'),
            hedef: eylemler('ekipForm'),
            baslik: '6. Kaydet',
            metin: `<p>Gerçek kullanımda <b>Kaydet</b>'e basınca kişi ekip listesine eklenir ve otomatik bir atama numarası alır.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipler'),
            hedef: () => [document.getElementById('ekipSablonIndirBtn'), document.getElementById('ekipIceAktarBtn')],
            baslik: '7. Toplu yükleme (Excel)',
            metin: `<p>Çok sayıda atama için <b>Şablon İndir</b> ile Excel şablonunu alın, doldurun ve <b>İçe Aktar</b> ile tek seferde yükleyin.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipler'),
            hedef: '#ekipGorevlendirmeTopluBtn',
            baslik: '8. Görevlendirme yazıları',
            metin: `<p><b>📄 Görevlendirme Yazıları (Word)</b> her ekip üyesi için imzaya hazır görevlendirme yazısı üretir. Tek kişi için satırdaki düğmeyi kullanabilirsiniz.</p>`
          },
          {
            hazirla: () => Y.sekme('uygunluk'),
            hedef: '#uygunlukKutusu',
            baslik: '9. Uygunluk değerlendirmesi',
            metin: `<p>Bu sekme, firmanın <b>tehlike sınıfı</b> ve çalışan sayısına göre her ekip türünde gereken kişi sayısını hesaplar; atananla karşılaştırıp eksikleri <b>Uygun Değil</b> olarak gösterir.</p>
              ${ipucu('Vardiya girildiyse değerlendirme vardiya bazında da yapılır.')}`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ekipman', ikon: '🧰', sayfa: 'index',
        baslik: 'Acil durum ekipmanı ekleme',
        ozet: 'Hidrant, yangın dolabı, göz duşu vb. kaydı ve bölümler',
        adimlar: [
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: '.sekme-cubugu [data-sekme="ekipman"]',
            baslik: '1. Ekipman sekmesi',
            metin: `<p>Hidrant, yangın dolabı, göz/boy duşu, acil aydınlatma, alarm, döküntü kiti, temiz hava tüpü, temiz hava solunum cihazı (SCBA) gibi tüm acil durum ekipmanları burada tutulur.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: () => [document.getElementById('ekipmanBolumYonetBtn'), document.getElementById('ekipmanBolumSekmeleri')],
            baslik: '2. Önce bölümleri tanımlayın',
            metin: `<p><b>Bölümleri Yönet</b> ile tesis bölümlerini (ör. Üretim, Depo, Liman) ekleyin. Her bölüm tablonun üstünde ayrı bir sekme olur.</p>
              <p>Kontrol formları, barkodlar ve imzalar seçili bölüme göre hazırlanır.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: '#yeniEkipmanBtn',
            baslik: '3. Yeni ekipman',
            metin: `<p><b>+ Ekipman Ekle</b> ile kayıt formu açılır. Rehber formu boş olarak açacak.</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipman'); Y.tikla('#yeniEkipmanBtn'); },
            temizle: kapat('ekipmanModalKapat'),
            hedef: () => Y.alan('ekipmanTur', 'ekipmanNo'),
            baslik: '4. Tür ve ekipman numarası',
            metin: `<p>Önce <b>türü</b> seçin; formdaki kontrol soruları türe göre değişir (yangın dolabında hortum/lans/vana, temiz hava tüpünde her kontrolde okunan basınç, solunum cihazında (SCBA) maske/sırt taşıyıcı maddeleri vb.).</p>
              <p><b>Ekipman No</b> boş bırakılırsa türe göre otomatik verilir (ör. HDR-001).</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipman'); Y.tikla('#yeniEkipmanBtn'); },
            temizle: kapat('ekipmanModalKapat'),
            hedef: () => Y.alan('ekipmanBolum', 'ekipmanLokasyon'),
            baslik: '5. Bölüm ve lokasyon',
            metin: `<p>Ekipmanın bulunduğu bölümü seçin ve lokasyonu sahada bulunacak şekilde yazın (ör. "Ambar-2 kuzey kapı yanı").</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipman'); Y.tikla('#yeniEkipmanBtn'); },
            temizle: kapat('ekipmanModalKapat'),
            hedef: () => Y.alan('ekipmanSonKontrol', 'ekipmanPeriyot', 'ekipmanSonrakiKontrol'),
            baslik: '6. Kontrol periyodu',
            metin: `<p>Son kontrol tarihini ve <b>kontrol periyodunu (gün)</b> girin; sonraki kontrol tarihi otomatik hesaplanır. Tarihi geçen ekipmanlar listede "Süresi Geçti" olarak görünür.</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipman'); Y.tikla('#yeniEkipmanBtn'); },
            temizle: kapat('ekipmanModalKapat'),
            hedef: () => document.getElementById('ekipmanKonumAlani'),
            baslik: '7. Konum ve fotoğraf',
            metin: `<p>Konumu haritada işaretlerseniz ekipman <b>Harita</b> modülünde görünür. En fazla 3 fotoğraf eklenebilir.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: () => [document.getElementById('ekipmanSablonIndirBtn'), document.getElementById('ekipmanIceAktarBtn')],
            baslik: '8. Toplu yükleme',
            metin: `<p>Mevcut ekipman listeniz Excel'deyse <b>Şablon İndir</b> → doldur → <b>İçe Aktar</b> ile hepsini tek seferde ekleyin.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: '#ekipmanBarkodYazdirBtn',
            baslik: '9. Barkod etiketleri',
            metin: `<p><b>🏷️ Barkod (PDF)</b> seçili bölümdeki (ya da işaretlediğiniz) ekipmanlar için etiket basar. Etiketler ekipmanın üzerine yapıştırılır; kontrolde okutulur.</p><p><b>📋 Barkodlu Talimat Hazırla</b>, işaretlediğiniz yangın dolabı, göz ve boy duşu ve SCBA için üzerinde ekipmanın barkodu olan kullanım talimatını A4'e iki adet basar. Tek ekipman için satırındaki <b>📋 Talimat</b> düğmesini kullanın.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kontrol', ikon: '✅', sayfa: 'index',
        baslik: 'Acil durum ekipmanı kontrolü',
        ozet: 'Formla, sahada Excel ile veya barkodla kontrol; uygunsuzluk ve imza',
        adimlar: [
          {
            baslik: 'Kontrolün üç yolu',
            metin: `<ol><li><b>Uygulamada</b>: ekipmanı açıp kontrol sorularını işaretlemek.</li>
              <li><b>Sahada kâğıt/Excel</b>: boş formu basıp doldurmak, sonra yüklemek.</li>
              <li><b>Barkodla</b>: etiketi telefonla okutup formu doğrudan açmak.</li></ol>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: () => Y.ilkSatirDugmesi('ekipmanTabloGovde', '[data-duzenle]') || document.getElementById('ekipmanTabloGovde').closest('table'),
            baslik: '1. Uygulamada kontrol: Düzenle',
            metin: `<p>Kontrol edilecek ekipmanın satırındaki <b>Düzenle</b>'ye basın. Ekipman formu açılır.</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipman'); Y.tikla('#yeniEkipmanBtn'); },
            temizle: kapat('ekipmanModalKapat'),
            hedef: () => Y.alan('ekipmanSonKontrol'),
            baslik: '2. Kontrol tarihini girin',
            metin: `<p><b>Son Kontrol</b>'e bugünün (kontrolün yapıldığı) tarihini yazın. Sonraki kontrol, periyoda göre kendiliğinden ileri alınır.</p>
              ${ipucu('Rehber örnek olarak boş bir form gösteriyor; kayıtlı ekipmanda alanlar dolu gelir.')}`
          },
          {
            hazirla: () => { Y.sekme('ekipman'); Y.tikla('#yeniEkipmanBtn'); },
            temizle: kapat('ekipmanModalKapat'),
            hedef: '#ekipmanKontrolListesi',
            baslik: '3. Kontrol sorularını işaretleyin',
            metin: `<p>Türe göre gelen her maddeyi <b>Uygun / Uygun Değil</b> olarak işaretleyin. Yangın dolabında hortum sayısı, lans, vana, paslanma; ekipman dolabında içerideki malzemeler tek tek kontrol edilir.</p>
              <p>"Uygun Değil" işaretlenen ekipman listede <b>⚠️ Kontrol Eksik</b> uyarısı alır.</p>`
          },
          {
            hazirla: () => { Y.sekme('ekipman'); Y.tikla('#yeniEkipmanBtn'); },
            temizle: kapat('ekipmanModalKapat'),
            hedef: () => Y.alan('ekipmanBulgular', 'ekipmanBakimYapan', 'ekipmanYapilanIslem'),
            baslik: '4. Bulgu ve yapılan işlem',
            metin: `<p>Tespit edilen eksikliği <b>Bulgular</b>'a, bakımı yapan kişiyi ve yaptığı işlemi alttaki alanlara yazın. Kanıt için fotoğraf ekleyip <b>Kaydet</b>'e basın.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: () => [document.getElementById('ekipmanBosFormExcelBtn'), document.getElementById('ekipmanFormYukleBtn')],
            baslik: '5. Sahada Excel formuyla kontrol',
            metin: `<p><b>📝 Boş Kontrol Formu (Excel)</b> seçili bölümün ekipmanlarını ve sorularını içeren bir form üretir. Sahada doldurulur.</p>
              <p><b>📥 Doldurulmuş Formu Yükle</b> ile dosya geri yüklenir; her ekipmana yeni kontrol kaydı otomatik yazılır.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: () => [document.getElementById('ekipmanKontrolBarkoduAcBtn'), document.getElementById('ekipmanBarkodTaraBtn')],
            baslik: '6. Barkodla kontrol',
            metin: `<p><b>📸 Barkod Tara</b> ile telefon kamerasından etiketi okutun; o ekipmanın formu bugünün tarihiyle yeni kontrol olarak açılır.</p>
              <p><b>📷 Barkodla Kontrol Formu</b>, bakımcıların barkodla açıp kontrol/bakım bildirdiği formu yeni sekmede açar; girdikleri bilgi bu ekranda görünür.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: '#ekipmanUygAktarBtn',
            baslik: '7. Uygunsuzlukları aktarın',
            metin: `<p><b>↪ Uygunsuzluğa Aktar</b>, son kontrolde "Uygun Değil" çıkan maddeleri Uygunsuzluk modülüne DÖF olarak aktarır; sorumlu ve termin oradan takip edilir.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: () => [document.getElementById('ekipmanKontrolFormuWordBtn'), document.getElementById('ekipmanListeRaporuExcelBtn')],
            baslik: '8. Kontrol raporu ve imza',
            metin: `<p>Kontrol formu Word, ekipman kontrol listesi Excel olarak alınır (her ekipman türü ayrı sayfa; temiz hava tüpünde basınç ve test yılı da yazılır).</p>
              <p>Bir bölüm sekmesi seçiliyken tablonun altında <b>İmza ve Genel Değerlendirme</b> paneli açılır; kontrolü yapan ve bölüm sorumlusu ekranda imzalar, imzalar Word raporuna basılır.</p>`
          },
          {
            hazirla: () => Y.sekme('ekipman'),
            hedef: '#ekipmanSoruDuzenleBtn',
            baslik: '9. Soruları bölüme göre uyarlayın',
            metin: `<p><b>✎ Bölüm Soruları</b> ile seçili bölümdeki kontrol sorularını kaldırabilir, düzenleyebilir veya yeni soru ekleyebilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'tup', ikon: '🧯', sayfa: 'index',
        baslik: 'Yangın tüpü ekleme ve kontrol',
        ozet: 'Tüp kaydı, bakım/hidrostatik test tarihleri, toplu kontrol, dış firma kontrolü',
        adimlar: [
          {
            hazirla: () => Y.sekme('yanginTupu'),
            hedef: '#yeniYanginTupuBtn',
            baslik: '1. Yeni yangın tüpü',
            metin: `<p><b>Yangın Tüpü</b> sekmesinde <b>+ Yangın Tüpü Ekle</b> ile kayıt formu açılır. Rehber formu boş olarak açacak.</p>`
          },
          {
            hazirla: () => { Y.sekme('yanginTupu'); Y.tikla('#yeniYanginTupuBtn'); },
            temizle: kapat('yanginTupuModalKapat'),
            hedef: () => Y.alan('yanginTupuNo', 'yanginTupuTip', 'yanginTupuKapasite'),
            baslik: '2. Tip ve kapasite',
            metin: `<p>Tüp no boş bırakılırsa otomatik verilir. Tipi (KKT, CO2, köpük, su) ve kapasiteyi (kg) seçin.</p>`
          },
          {
            hazirla: () => { Y.sekme('yanginTupu'); Y.tikla('#yeniYanginTupuBtn'); },
            temizle: kapat('yanginTupuModalKapat'),
            hedef: () => Y.alan('yanginTupuBolum', 'yanginTupuLokasyon'),
            baslik: '3. Bölüm ve lokasyon',
            metin: `<p>Tüpün asılı olduğu bölümü ve yeri yazın. Tüp, Ekipman sekmesindeki listeye de otomatik eşitlenir.</p>`
          },
          {
            hazirla: () => { Y.sekme('yanginTupu'); Y.tikla('#yeniYanginTupuBtn'); },
            temizle: kapat('yanginTupuModalKapat'),
            hedef: () => Y.alan('yanginTupuDoluTarihi', 'yanginTupuYillikBakimTarihi', 'yanginTupuHidrostatikTestTarihi'),
            baslik: '4. Dolum, bakım ve test tarihleri',
            metin: `<p><b>Dolum</b>, <b>yıllık bakım</b> ve <b>hidrostatik test</b> tarihlerini girin. Sonraki yıllık bakım (1 yıl) ve sonraki hidrostatik test (4 yıl) otomatik hesaplanır; yaklaşan ve geçen tarihler listede renklenir.</p>`
          },
          {
            hazirla: () => { Y.sekme('yanginTupu'); Y.tikla('#yeniYanginTupuBtn'); },
            temizle: kapat('yanginTupuModalKapat'),
            hedef: () => Y.alan('yanginTupuBarkodDegeri'),
            baslik: '5. Barkod',
            metin: `<p>Servis firmasının etiketindeki barkod/QR buraya bağlanırsa, sahada <b>📸 Barkod Tara</b> ile tüp anında bulunur.</p>`
          },
          {
            hazirla: () => Y.sekme('yanginTupu'),
            hedef: '#yanginTupuTopluKontrolBtn',
            baslik: '6. Toplu kontrol tarihi',
            metin: `<p>Aylık görsel kontrolü yaptığınızda <b>🗓️ Toplu Kontrol Tarihi</b> ile tarihi tüm tüplere (ya da işaretlediklerinize) tek seferde verin.</p>`
          },
          {
            hazirla: () => Y.sekme('yanginTupu'),
            hedef: '#yanginTupuZiyaretEkleBtn',
            baslik: '7. Dış firma periyodik kontrolü',
            metin: `<p>Servis firması geldiğinde sayfanın altındaki <b>+ Kontrol Kaydı Ekle</b> ile ziyareti kaydedin: yapan firma, tarih, alınan tüp sayısı, cinsi ve ağırlığı, yerine tüp konulup konulmadığı ve teslim tutanağı fotoğrafı.</p>`
          },
          {
            hazirla: () => Y.sekme('yanginTupu'),
            hedef: () => [document.getElementById('yanginTupuSablonIndirBtn'), document.getElementById('yanginTupuIceAktarBtn')],
            baslik: '8. Toplu yükleme',
            metin: `<p>Servis firmasının tüp listesini <b>Şablon İndir</b> → doldur → <b>İçe Aktar</b> ile tek seferde yükleyebilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'tatbikat', ikon: '🚨', sayfa: 'index',
        baslik: 'Tatbikat ekleme',
        ozet: 'Tatbikat planlama, gerçekleşme, bulgular ve performans süreleri',
        adimlar: [
          {
            hazirla: () => Y.sekme('tatbikat'),
            hedef: '#yeniTatbikatBtn',
            baslik: '1. Yeni tatbikat',
            metin: `<p><b>Tatbikatlar</b> sekmesinde <b>+ Tatbikat Ekle</b> ile tatbikatı önceden planlayabilir veya yapılmış bir tatbikatı kaydedebilirsiniz. Rehber formu boş olarak açacak.</p>`
          },
          {
            hazirla: () => { Y.sekme('tatbikat'); Y.tikla('#yeniTatbikatBtn'); },
            temizle: kapat('tatbikatModalKapat'),
            hedef: () => Y.alan('tatbikatBaslik', 'tatbikatTur'),
            baslik: '2. Ad ve tür',
            metin: `<p>Tatbikata bir ad verin ve türünü seçin: yangın, tahliye, kimyasal sızıntı, amonyak, deprem, kapalı alan kurtarma vb.</p>`
          },
          {
            hazirla: () => { Y.sekme('tatbikat'); Y.tikla('#yeniTatbikatBtn'); },
            temizle: kapat('tatbikatModalKapat'),
            hedef: () => Y.alan('tatbikatPlanlananTarih', 'tatbikatGerceklesmeTarihi', 'tatbikatDurum'),
            baslik: '3. Planlanan ve gerçekleşen tarih',
            metin: `<p>Önce yalnızca <b>planlanan tarih</b> ile kaydedin. Tatbikat yapıldığında kaydı açıp <b>gerçekleşme tarihini</b> ve durumu güncelleyin.</p>
              ${ipucu('Tatbikatlar en az yılda bir kez yapılmalıdır.')}`
          },
          {
            hazirla: () => { Y.sekme('tatbikat'); Y.tikla('#yeniTatbikatBtn'); },
            temizle: kapat('tatbikatModalKapat'),
            hedef: () => Y.alan('tatbikatLokasyon', 'tatbikatKatilimciSayisi'),
            baslik: '4. Yer ve katılım',
            metin: `<p>Tatbikatın yapıldığı yeri ve katılımcı sayısını girin.</p>`
          },
          {
            hazirla: () => { Y.sekme('tatbikat'); Y.tikla('#yeniTatbikatBtn'); },
            temizle: kapat('tatbikatModalKapat'),
            hedef: () => Y.alan('tatbikatBulgular', 'tatbikatAksiyonlar'),
            baslik: '5. Bulgular ve aksiyonlar',
            metin: `<p>Tatbikatta görülen aksaklıkları <b>Bulgular</b>'a, alınacak önlemleri <b>Aksiyonlar</b>'a yazın.</p>`
          },
          {
            hazirla: () => { Y.sekme('tatbikat'); Y.tikla('#yeniTatbikatBtn'); Y.katlanirAc('[data-katlanir="tatbikatKpi"]'); },
            temizle: kapat('tatbikatModalKapat'),
            hedef: () => [document.querySelector('[data-katlanir="tatbikatKpi"]'), ...Y.alan('tatbikatAlarmVerilmeSuresi', 'tatbikatTahliyeSuresi', 'tatbikatToplanmaSuresi')],
            baslik: '6. Performans süreleri',
            metin: `<p>Alarm, ilk müdahale, tahliye, toplanma, sayım, itfaiye erişimi gibi süreleri <b>dakika</b> olarak girin. Tatbikatlar arasında karşılaştırma ve iyileşme takibi bu sürelerle yapılır.</p>`
          },
          {
            hazirla: () => Y.sekme('tatbikat'),
            hedef: () => [document.getElementById('tatbikatDisaAktarBtn'), document.getElementById('tatbikatYazdirBtn')],
            baslik: '7. Rapor',
            metin: `<p>Tatbikat listesini Excel'e aktarabilir veya yazdırabilirsiniz. Tatbikat raporu ve katılım listesi için Dokümanlar'a dosya ekleyebilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'gaz', ikon: '📟', sayfa: 'index',
        baslik: 'Gaz ölçüm cihazları',
        ozet: 'Cihaz kaydı ve kalibrasyon takibi',
        adimlar: [
          {
            hazirla: () => Y.sekme('gazOlcum'),
            hedef: '#yeniGocCihazBtn',
            baslik: '1. Cihaz ekleme',
            metin: `<p><b>+ Cihaz Ekle</b> ile taşınabilir veya sabit gaz dedektörlerini kaydedin: ad, tür, marka/model, seri no, ölçtüğü gazlar, bölüm ve kalibrasyon periyodu (ay).</p>`
          },
          {
            hazirla: () => Y.sekme('gazOlcum'),
            hedef: '#gocKalibrasyonTabloGovde',
            baslik: '2. Kalibrasyon kayıtları',
            metin: `<p>Kalibrasyon veya fonksiyon testi yapıldığında cihaz satırındaki <b>Kalibrasyon Ekle</b> ile kaydedin; firma, rapor no, sonuç ve sertifika belgesi saklanır. Sonraki kalibrasyon tarihi otomatik hesaplanır.</p>`
          }
        ]
      }
    ]
  });
})();
