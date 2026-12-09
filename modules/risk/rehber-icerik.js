// Risk Değerlendirmesi modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni Risk Kaydı" formunu, "Hazır
// Risk Şablonlarından Ekle" ve rapor (ekip/künye) pencerelerini gösterir;
// bunlar adım değişince kapanır. Rapor penceresinde "Oluştur"a basılmadıkça
// künye de kaydedilmez. Mevcut bir riski açan Düzenle penceresi açılmaz,
// yalnızca satırdaki düğme gösterilir. Sekme yalnızca seçili değilse değiştirilir.

(function () {
  const Y = rehberYardim;
  const kapat = ad => () => { if (typeof window[ad] === 'function') window[ad](); };
  const el = id => document.getElementById(id);
  const SEKMELER = { kayitlar: 'sekmeKayitlar', ozet: 'sekmeOzet', ekipler: 'sekmeEkipler', inceleme: 'sekmeInceleme', terminler: 'sekmeTerminler' };
  const gorunum = ad => () => {
    const b = el(SEKMELER[ad]);
    if (b && b.classList.contains('sekme-seciliDegil') && typeof gorunumDegistir === 'function') gorunumDegistir(ad);
  };
  const kayitlar = gorunum('kayitlar');
  const tablo = () => el('tabloGovde') && el('tabloGovde').closest('table');
  const satir = sec => () => Y.ilkSatirDugmesi('tabloGovde', sec) || tablo();
  const dugmeler = (...idler) => () => idler.map(el).filter(Boolean);
  const yeniForm = () => { kayitlar(); if (typeof modalAc === 'function') modalAc(); };
  const formKapat = kapat('modalKapat');
  const sablonAc = () => { kayitlar(); if (typeof sablonModalAc === 'function') sablonModalAc(); };
  const sablonKapat = kapat('sablonModalKapat');
  const raporAc = () => { kayitlar(); if (typeof hazirlayanModalAc === 'function') hazirlayanModalAc('word'); };
  const raporKapat = kapat('hazirlayanModalKapat');
  const formBaslik = metin => () => {
    const b = Array.from(document.querySelectorAll('#riskForm .form-bolum-baslik')).find(x => x.textContent.includes(metin));
    return b || null;
  };

  rehberKaydet({
    modul: 'risk',
    baslik: 'Risk Değerlendirmesi',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Sekmeler, değerlendirme yılı, bölüm → tesis/konu → lokasyon, liste',
        adimlar: [
          {
            baslik: 'Risk Değerlendirmesi modülüne hoş geldiniz',
            metin: `<p>Firmanın risk değerlendirmesi burada tesis/konu bazında hazırlanır: tehlikeler, riskler, mevcut ve alınacak önlemler, önlem öncesi ve sonrası puanlar, sorumlu ve terminler.</p>
              <p>Hazırlanan değerlendirmeden Word, Excel, PPTX raporları ve saha kontrol listesi alınır.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => Object.values(SEKMELER).map(el).filter(Boolean),
            hazirla: kayitlar,
            baslik: 'Sekmeler',
            metin: `<p><b>Risk Kayıtları</b>: liste ve tüm işlemler. <b>Özet</b>: sayılar ve en yüksek 10 risk. <b>Risk Değerlendirme Ekipleri</b>: raporun imza tablosu.</p>
              <p><b>Günlük İnceleme</b>: her gün 10 riski gözden geçirip onaylama. <b>⏰ Risk Terminleri</b>: termini geçmiş veya yaklaşan açık riskler. Sekmelerdeki sayılar bekleyen işleri gösterir.</p>`
          },
          {
            hedef: () => { const c = el('riskYilCubugu'); return c ? [c.parentElement] : null; },
            hazirla: kayitlar,
            baslik: 'Değerlendirme yılı',
            metin: `<p>Riskler yıl yıl ayrı tutulur. Liste, özet, inceleme ve raporlar <b>seçili yıla</b> göredir; parantez içinde o yılın risk sayısı yazar.</p>
              <p><b>+ Yeni Yıl</b> yeni bir değerlendirme yılı açar; aynı yıl içinde yeni dönem için 2027.1, 2027.2 gibi yazılabilir. Risk numaraları her yıl 0001'den başlar.</p>
              <p><b>🔢 Numaraları 1'den Sırala</b>, seçili yılda aradaki boşlukları kapatarak her konu önekini 0001'den yeniden numaralar (önce önizleme gösterir).</p>`
          },
          {
            hedef: dugmeler('konuGrubuDevamBtn', 'konuGrubuTamamBtn'),
            hazirla: kayitlar,
            baslik: 'Devam eden / tamamlanan değerlendirmeler',
            metin: `<p>Analizi süren tesis/konular <b>Devam Eden</b>, bitirilenler <b>Tamamlanan Değerlendirmeler</b> altında durur. Tamamlanan konunun kayıtları ve raporları açılmaya devam eder.</p>`
          },
          {
            hedef: () => [el('mudurlukFiltre'), el('bolumFiltre')].filter(Boolean).map(s => s.parentElement),
            hazirla: kayitlar,
            baslik: 'Bölüm → Tesis/Konu → Lokasyon',
            metin: `<p>Değerlendirme üç kademelidir: <b>Bölüm (Müdürlük)</b> Firma Yönetimi'ndeki müdürlüklerden gelir; her bölümün altında <b>Tesis/Konular</b>, her tesisin içinde riskin yazıldığı <b>Lokasyonlar</b> vardır.</p>
              <p>Bir tesis/konu seçince altında lokasyonlar klasör düğmeleri olarak çıkar; birine tıklayınca liste o lokasyona süzülür.</p>`
          },
          {
            hedef: () => [el('aramaKutusu'), el('riskSiralama')],
            hazirla: kayitlar,
            baslik: 'Arama ve sıralama',
            metin: `<p>Konu, bölüm, yer, tehlike veya risk metninde arayabilirsiniz.</p>
              <p>Sıralama: en son eklenen, Risk No (artan/azalan) veya risk düzeyi. Seçtiğiniz sıralama bu tarayıcıda hatırlanır ve <b>raporlar da bu sırayla</b> çıkar. Tablodaki "Risk No" başlığına tıklamak da sıralamayı çevirir.</p>`
          },
          {
            hedef: tablo,
            hazirla: kayitlar,
            baslik: 'Risk listesi',
            metin: `<p>Tablo geniştir; yana kaydırarak önlem, puan, fotoğraf, sorumlu, termin ve durum sütunlarını görürsünüz. Uzun listelerde 100'er satır gösterilir, altta "daha göster" düğmeleri çıkar.</p>
              <p>Satırda: <b>Düzenle</b> kaydı açar, <b>⭐ Şablon Yap</b> kaydı hazır şablon olarak saklar, <b>📝 Plana Ekle</b> riski İş Planım'a hatırlatma olarak ekler, <b>Sil</b> onay sorduktan sonra siler.</p>
              <p>Günlük incelemede onaylanan risklerin numarası altında <b>✓ Onaylı</b>, başka modülden aktarılanlarda kaynağı yazar.</p>`
          },
          {
            hedef: () => ['#dkmAcBtn', '#yoAcBtn', 'a[href="../harita/index.html"]'].map(s => document.querySelector(s)).filter(Boolean),
            baslik: 'Dokümanlar, Yıllık Özet ve Harita',
            metin: `<p><b>📁 Dokümanlar</b> bu modülün form ve prosedür dosyalarını, <b>📊 Yıllık Özet</b> seçilen yılın sayılarını gösterir. <b>🗺️ Haritayı Aç</b> riskleri saha haritasında gösterir.</p>`
          },
          {
            hedef: '#rhbAcBtn',
            baslik: 'Rehbere her zaman buradan dönebilirsiniz',
            metin: `<p>Diğer konular: yeni risk kaydı, tesis/konu yönetimi, hazır şablonlar, Excel ve toplu işlemler, raporlar, ekipler, günlük inceleme, terminler ve özet.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'yeni', ikon: '➕',
        baslik: 'Yeni risk kaydı',
        ozet: 'Formun alanları, Fine-Kinney / 5x5 puanlama, termin ve takip',
        adimlar: [
          {
            hedef: '#yeniRiskBtn',
            hazirla: kayitlar,
            baslik: '+ Yeni Risk',
            metin: `<p>Boş risk formunu açar. Üstte bir tesis/konu veya lokasyon seçiliyse form onlarla dolu gelir; bu yüzden önce konuyu seçip sonra eklemek işi hızlandırır.</p>`
          },
          {
            hedef: () => Y.alan('formMudurluk', 'bolum'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Bölüm ve Tesis/Konu',
            metin: `<p><b>Tesis/Konu</b> zorunludur. Bölüm seçince konu listesi o bölüme göre süzülür; bölüme bağlı bir konu seçince bölüm kendiliğinden gelir.</p>
              <p><b>Risk No</b> kaydederken verilir: konu adının ilk üç harfi + o yıl içindeki sıra (ör. ÜRETİM → URE0001).</p>`
          },
          {
            hedef: () => Y.alan('altBolum', 'yer'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Lokasyon ve Yer / Ekipman',
            metin: `<p><b>Lokasyon</b>, riskin tesis içindeki yeridir (ör. kazan dairesi); daha önce yazılanlar listeden seçilebilir. <b>Yer / Ekipman</b> zorunludur.</p>`
          },
          {
            hedef: () => Y.alan('faaliyet', 'tehlike', 'risk'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Faaliyet, Tehlike, Risk',
            metin: `<p>Üçü de zorunludur.</p>
              <p><b>Tehlike</b>: zarar verme potansiyeli olan kaynak, kısa yazılır (ör. "Korkuluksuz platform"). <b>Risk</b>: olası sonuç, kısa yazılır (ör. "Düşme, yaralanma"). Olay anlatımı yerine genel ifade kullanmak raporu okunur kılar.</p>`
          },
          {
            hedef: () => Y.alan('onlem', 'yasalSartlar', 'yasalSart'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Mevcut önlemler ve yasal şartlar',
            metin: `<p><b>Mevcut Önlemler</b>: bugün sahada uygulanan önlemler.</p>
              <p><b>İlgili Yasal Şartlar</b> listesinden Ctrl (Mac'te Cmd) ile birden çok mevzuat seçilir; madde numarası gibi ayrıntı alttaki serbest alana yazılır.</p>`
          },
          {
            hedef: () => Y.alan('yontem'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Değerlendirme yöntemi',
            metin: `<p><b>Fine-Kinney</b>: Risk Puanı = Olasılık × Frekans × Şiddet.</p>
              <p><b>5x5 Matris</b>: Risk Puanı = Olasılık × Şiddet; Frekans alanları gizlenir. Yöntem değişince seçenekler o yöntemin ölçeğine göre yenilenir.</p>`
          },
          {
            hedef: () => { const b = formBaslik('Önlem Öncesi')(); return b ? [b, ...Y.alan('O', 'F', 'S'), el('oncekiHesapKutusu')] : null; },
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Önlem öncesi puanlama (RP1)',
            metin: `<p>Seçimler yapıldıkça puan, düzey ve yapılması gereken hemen altta görünür.</p>
              <p><b>Fine-Kinney</b>: 400 üstü Tolerans Gösterilemez, 201–400 Esaslı, 71–200 Önemli, 21–70 Olası, 20 ve altı Önemsiz.</p>
              <p><b>5x5</b>: 16–25 Kritik, 10–15 Yüksek, 5–9 Orta, 1–4 Düşük.</p>`
          },
          {
            hedef: () => Y.alan('fotoOncesiDosya', 'fotoSonrasiDosya'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Öncesi / Sonrası fotoğrafları',
            metin: `<p>Mevcut durumun ve önlem alındıktan sonraki durumun fotoğrafı eklenebilir. Fotoğraflar listede, fotoğraflı Excel'de ve PPTX'te çıkar.</p>`
          },
          {
            hedef: () => { const b = formBaslik('Planlanan')(); return b ? [b, ...Y.alan('planlanan', 'On', 'Fn', 'Sn'), el('sonrakiHesapKutusu')] : null; },
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Alınacak önlem ve önlem sonrası puan (RP2)',
            metin: `<p><b>Planlanan / Yapılan Faaliyet</b> alınacak önlemdir. Önlem uygulandığında beklenen olasılık, frekans ve şiddet seçilince RP2 ve RP1'e göre <b>azalma yüzdesi</b> hesaplanır.</p>`
          },
          {
            hedef: () => Y.alan('sorumlu', 'terminTur'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Sorumlu ve termin',
            metin: `<p><b>Sorumlu</b> yazılabilir ya da altındaki firma bölümü düğmelerinden seçilebilir.</p>
              <p><b>Termin</b>: tarih seçilebilir; "1 ay / 3 ay / 1 yıl sonra" seçilince tarih kendiliğinden hesaplanır; "Sürekli", "Her defasında", "İş başlamadan önce" gibi ifadeler de seçilebilir. Tarih olmayan terminler gecikmiş sayılmaz.</p>`
          },
          {
            hedef: () => Y.alan('durum', 'tespit', 'gerceklesmeTarihi'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Durum, tespit eden, gerçekleştirme tarihi',
            metin: `<p>Yeni kayıt <b>Açık</b> başlar. Önlem tamamlanınca <b>Kapalı</b>, sürekli uygulanan bir önlemse <b>Operasyonel</b> yapılır.</p>
              <p>Tarih terminli açık bir riskin termini geçince listede kendiliğinden <b>Gecikmiş</b> görünür.</p>
              <p><b>Tedbirin Gerçekleştirilme Tarihi</b> Risk Değerlendirmesi Yönetmeliği'nin istediği kontrol tedbiri tarihidir.</p>`
          },
          {
            hedef: () => { const k = el('konumAlani'); const e = document.querySelector('#riskForm .modal-eylemler'); return [k, e].filter(Boolean); },
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Konum ve kaydetme',
            metin: `<p>Kayıt oluşturulduktan sonra tekrar açılınca <b>📍 Haritada Konum Ekle</b> ile risk saha haritasında işaretlenebilir.</p>
              <p><b>Kaydet</b>, eksik zorunlu alan varsa altında kırmızı uyarı gösterir. Rehber kaydetmez; bu pencere sonraki adımda kapanır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'konu', ikon: '🗂️',
        baslik: 'Tesis/konu ve bölüm yönetimi',
        ozet: 'Yeni konu, yeniden adlandırma, silme, tamamlama, bölüme bağlama',
        adimlar: [
          {
            hedef: dugmeler('bolumYeniBtn', 'bolumAdlandirBtn', 'bolumSilBtn'),
            hazirla: kayitlar,
            baslik: 'Tesis/Konu ekle, adlandır, sil',
            metin: `<p><b>+ Yeni Tesis/Konu</b> seçili yıla yeni bir konu açar; üstte bir bölüm seçiliyse konu o bölüme bağlanır.</p>
              <p><b>Yeniden Adlandır</b> seçili konunun adını değiştirir; o konudaki tüm riskler yeni adı alır. Yeni ad başka bir konunun adıyla aynıysa iki konuyu birleştirmeyi önerir.</p>
              <p><b>Sil</b> yalnızca hiç risk kaydı olmayan konuları siler.</p>`
          },
          {
            hedef: '#bolumTamamlaBtn',
            hazirla: kayitlar,
            baslik: 'Tamamlandı olarak işaretle',
            metin: `<p>Analizi biten konuyu seçip bu düğmeye basınca konu <b>Tamamlanan Değerlendirmeler</b> altına taşınır ve tamamlanma tarihi yazılır. Bu tarih rapor künyesinde "Gerçekleştirildiği Tarih" olarak önerilir.</p>
              <p>Tamamlanan sekmesinde aynı düğme <b>↩ Devam Edenlere Geri Al</b> olur.</p>`
          },
          {
            hedef: () => [el('mudurlukFiltre'), el('mudurlukOtomatikBtn')],
            hazirla: kayitlar,
            baslik: 'Tesisleri bölümlere bağlama',
            metin: `<p>Bölüm listesi Firma Yönetimi'ndeki müdürlüklerden gelir; parantezde bağlı tesis sayısı yazar. Bağlanmamış tesisler "Bölüme bağlanmamış tesisler" seçeneğinde toplanır.</p>
              <p><b>Tesisleri Bölümlere Bağla</b>, bağlanmamış tesisleri adına veya risklerindeki sorumluya göre uygun müdürlüğe eşleştirir; uygulamadan önce önizleme gösterir.</p>
              <p>Tek bir tesis için: tesisi seçin, yanında çıkan <b>Bağlı bölüm</b> listesinden müdürlüğü değiştirin.</p>`
          },
          {
            hedef: () => { const k = el('altBolumKlasorleri'); return k && k.style.display !== 'none' ? k : el('bolumFiltre'); },
            hazirla: kayitlar,
            baslik: 'Lokasyon klasörleri',
            metin: `<p>Bir tesis/konu seçildiğinde altında <b>📂 Lokasyonlar</b> klasör düğmeleri çıkar: her lokasyon ve içindeki risk sayısı. Lokasyonu boş riskler "Lokasyonu belirtilmemiş" klasöründe toplanır.</p>
              <p>Klasör seçiliyken eklenen yeni risk o lokasyonla gelir; dışa aktarım ve raporlar da o lokasyona göre süzülür.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'sablon', ikon: '⭐',
        baslik: 'Hazır risk şablonları',
        ozet: 'Sektöre göre hazır tehlike/risk/önlem ekleme, kendi şablonunuz',
        adimlar: [
          {
            hedef: '#hazirSablonlarBtn',
            hazirla: kayitlar,
            baslik: 'Hazır Şablonlar',
            metin: `<p>Sektöre göre hazırlanmış tehlike, risk ve önlem önerilerini seçip listeye toplu ekler. Eklenen kayıtların puanlarını kendi işyerinize göre <b>Düzenle</b> ile güncellemeniz gerekir.</p>`
          },
          {
            hedef: () => Y.alan('sablonBolumSec', 'sablonYerSec'),
            hazirla: sablonAc, temizle: sablonKapat,
            baslik: 'Hangi konuya, hangi yere',
            metin: `<p>Seçilen şablonların ekleneceği <b>Risk Değerlendirme Konusu</b> (yoksa <b>+ Yeni</b> ile açılır) ve <b>Yer / Ekipman</b> (varsayılan "Genel").</p>`
          },
          {
            hedef: () => Y.alan('sablonSektorFiltre', 'sablonKonuFiltre', 'sablonYonetmelikFiltre'),
            hazirla: sablonAc, temizle: sablonKapat,
            baslik: 'Sektör, konu, yönetmelik süzgeçleri',
            metin: `<p>Sektör, firmanın Firma Yönetimi'ndeki sektörüyle açılır. Şablon bulunamazsa süzgeçleri "Tümü" yapın.</p>`
          },
          {
            hedef: '#sablonListesi',
            hazirla: sablonAc, temizle: sablonKapat,
            baslik: 'Şablon listesi',
            metin: `<p>Her şablonda tehlike, risk, önlem önerisi ve dayanak yönetmelik yazar. Kutuları işaretleyip <b>Seçilenleri Ekle</b>'ye basılır.</p>
              <p><b>Kendi Şablonum</b> etiketliler sizin kaydettiklerinizdir; yönettiğiniz diğer firmalarda da görünür ve buradan silinebilir.</p>`
          },
          {
            hedef: satir('[data-sablon-yap]'),
            hazirla: kayitlar,
            baslik: 'Kendi şablonunuzu oluşturma',
            metin: `<p>Listede bir satırdaki <b>⭐ Şablon Yap</b>, o kaydın tehlike/risk/önlem metinlerini şablon olarak saklar. Sonra başka firmalarda da Hazır Şablonlar'dan eklenebilir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'excel', ikon: '📥',
        baslik: 'Excel, JSON ve toplu işlemler',
        ozet: 'İçe/dışa aktarma, taşıma/kopyalama, lokasyon değiştirme, mükerrer',
        adimlar: [
          {
            hedef: dugmeler('sablonIndirBtn', 'iceAktarBtn'),
            hazirla: kayitlar,
            baslik: 'Excel ile içe aktarma',
            metin: `<p>Önce <b>Şablon İndir</b> ile boş Excel'i alıp doldurun, sonra <b>İçe Aktar</b> ile yükleyin. Kayıtlar seçili yıla eklenir.</p>
              <p>Satırdaki <b>Tesis/Konu</b> sütunu doluysa risk o konuya yazılır; boşsa üstte seçili konuya. Konu da seçili değilse aktarım durur ve uyarı verir.</p>
              <p>Termin sütununa tarih ya da "Sürekli" gibi ifade yazılabilir; zaten kayıtlı satırlar tekrar eklenmez.</p>`
          },
          {
            hedef: dugmeler('disaAktarBtn', 'jsonDisaAktarBtn', 'jsonIceAktarBtn'),
            hazirla: kayitlar,
            baslik: 'Dışa aktarma ve JSON',
            metin: `<p><b>Dışa Aktar</b> listede görünen (yıl, konu, lokasyon ve aramaya göre süzülmüş) riskleri Excel'e verir.</p>
              <p><b>JSON Dışa / İçe Aktar</b> riskleri fotoğraflarıyla birlikte yedekler veya başka bir firmaya taşır; zaten olan kayıtlar atlanır.</p>`
          },
          {
            hedef: () => [el('tumunuSecCheckbox'), el('topluTasiBtn'), el('topluBolumBtn'), el('topluSilBtn')].filter(Boolean),
            hazirla: kayitlar,
            baslik: 'İşaretle ve toplu işlem yap',
            metin: `<p>Satır başındaki kutularla riskleri işaretleyin (başlıktaki kutu hepsini seçer).</p>
              <p><b>Taşı / Kopyala</b>: işaretli riskleri başka bir tesis/konuya ya da başka bir değerlendirme yılına taşır veya kopyalar (başka yıla geçen risk o yılda yeni Risk No alır). Hiçbiri işaretli değilse açık konunun tüm maddeleri işleme girer.</p>
              <p><b>Lokasyonu Değiştir</b>: işaretli (yoksa listede görünen tüm) risklerin Lokasyon alanını tek seferde değiştirir.</p>
              <p><b>Seçilenleri Sil</b>: işaretli riskleri siler; aynı yıldaki numaralar boşluk kalmayacak şekilde yeniden sıralanır.</p>`
          },
          {
            hedef: '#mukerrerTemizleBtn',
            hazirla: kayitlar,
            baslik: 'Mükerrerleri temizle',
            metin: `<p>Aynı Excel birkaç kez yüklendiğinde oluşan, içeriği birebir aynı risk kayıtlarını bulur. Her birinin ilk kaydı kalır, kopyaları Çöp Kutusu'na gider; silmeden önce konu konu özet gösterip onay ister.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'rapor', ikon: '📄',
        baslik: 'Raporlar ve çıktılar',
        ozet: 'Word, Excel, PPTX, checklist; rapor künyesi ve imza tablosu',
        adimlar: [
          {
            hedef: dugmeler('wordRaporBtn', 'excelRaporBtn', 'excelFotoRaporBtn', 'pptxBtn', 'checklistExcelBtn', 'checklistPdfBtn'),
            hazirla: kayitlar,
            baslik: 'Çıktı türleri',
            metin: `<p>Tüm çıktılar <b>listede görünen</b> risklerden, seçili sıralamayla hazırlanır: önce yıl, konu ve gerekirse lokasyonu seçin.</p>
              <p><b>Word Raporu</b>: künyeli ve imza tablolu rapor. <b>Excel Raporu</b>: tüm sütunlar, renkli risk düzeyleri. <b>Excel (Fotoğraflı)</b>: aynısı, öncesi/sonrası fotoğraflarıyla.</p>
              <p><b>PPTX</b>: kapak, genel özet ve her risk için bir slayt. <b>Checklist</b>: riskleri puana göre sıralayan, sahada "Uygun / Uygun Değil" işaretlenecek kontrol listesi.</p>`
          },
          {
            hedef: () => { const b = document.querySelector('#hazirlayanModalKatman .modal-kutu > div'); return b; },
            hazirla: raporAc, temizle: raporKapat,
            baslik: 'İşyeri bilgileri (künye)',
            metin: `<p>Word ve Excel raporlarından önce bu pencere açılır. Üstteki bölüm, yönetmeliğin istediği künyedir: unvan, adres, işveren / işveren vekili, gerçekleştirildiği tarih ve geçerlilik tarihi.</p>
              <p>Geçerlilik tarihi, firmanın tehlike sınıfına göre önerilir: çok tehlikeli 2, tehlikeli 4, az tehlikeli 6 yıl. Unvan, adres ve işveren rapor oluşturulunca bu firma için hatırlanır.</p>`
          },
          {
            hedef: () => [el('raporEkipSec'), el('riskEkibiGovde') && el('riskEkibiGovde').closest('.tablo-scroll'), el('riskEkibiUyeEkleBtn')].filter(Boolean),
            hazirla: raporAc, temizle: raporKapat,
            baslik: 'Risk değerlendirme ekibi (imza tablosu)',
            metin: `<p>Raporun sonundaki imza tablosu seçilen ekipten gelir; seçili konuya atanmış ekip kendiliğinden seçilir. Ekip yoksa standart görevlerle boş bir imza tablosu basılır.</p>
              <p>Buradaki satır değişiklikleri <b>yalnızca bu rapor</b> içindir; kalıcı değişiklik Risk Değerlendirme Ekipleri sekmesinden yapılır.</p>`
          },
          {
            hedef: '#hazirlayanOnaylaBtn',
            hazirla: raporAc, temizle: raporKapat,
            baslik: 'Raporu oluşturma',
            metin: `<p>Bu düğme seçtiğiniz türe göre <b>Word Oluştur</b>, <b>Excel Oluştur</b> veya <b>Fotoğraflı Excel Oluştur</b> yazar ve dosyayı indirir. Rehber bu pencereyi bir sonraki adımda kapatır.</p>`
          },
          {
            hedef: '#formAyarlariBtn',
            hazirla: kayitlar,
            baslik: 'Form Ayarları',
            metin: `<p>Raporların üst bilgisindeki doküman no, sürüm tarihi, sürüm no ve sayfa sayısı buradan bir kez ayarlanır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ekip', ikon: '👥',
        baslik: 'Risk değerlendirme ekipleri',
        ozet: 'Görev tanımları, konulara göre ekipler, ekip kartları',
        adimlar: [
          {
            hedef: '#sekmeEkipler',
            hazirla: gorunum('ekipler'),
            baslik: 'Ekipler sekmesi',
            metin: `<p>Raporların imza tablosu burada tanımlanan ekiplerden gelir. Burada yapılan değişiklikler <b>otomatik kaydedilir</b>.</p>`
          },
          {
            hedef: () => { const g = el('ekipGorevListesi'); return g ? g.parentElement : null; },
            hazirla: gorunum('ekipler'),
            baslik: 'Görev tanımları',
            metin: `<p>Standart görevler: işveren / işveren vekili, iş güvenliği uzmanı, işyeri hekimi, çalışan temsilcisi, destek elemanı, bilgi sahibi çalışan.</p>
              <p>Bunlara ek olarak "Vardiya Amiri", "Bakım Şefi" gibi kendi görevlerinizi tanımlayabilirsiniz; üye eklerken listede çıkar.</p>`
          },
          {
            hedef: () => { const t = el('ekipKonuTablosu'); return t && t.children.length ? t : el('ekipYeniBtn'); },
            hazirla: gorunum('ekipler'),
            baslik: 'Tesis/konulara göre ekipler',
            metin: `<p>Seçili yılın her konusu için raporda hangi ekibin kullanılacağı seçilir. Konuya atanmamış genel ekip tüm konularda geçerlidir.</p>
              <p><b>+ Ayrı ekip oluştur</b> o konuya özel ekip açar: işveren, uzman ve hekim genel ekipten kopyalanır; çalışan temsilcisi, destek elemanı ve bilgi sahibi çalışan boş gelir.</p>`
          },
          {
            hedef: () => document.querySelector('#ekipKartlari .ekip-karti') || el('ekipYeniBtn'),
            hazirla: gorunum('ekipler'),
            baslik: 'Ekip kartları',
            metin: `<p><b>+ Yeni Ekip</b> standart görevlerle boş bir ekip açar. Kartta ekip adı, kullanılacağı konular ve üyeler (görev, ad soyad, unvan, belge no) düzenlenir; ↑ ↓ ile imza sırası değişir.</p>
              <p>Ad soyad yazarken personel listesinden öneri çıkar.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'inceleme', ikon: '🔎',
        baslik: 'Günlük inceleme',
        ozet: 'Her gün 10 riski gözden geçirip onaylama, turlar',
        adimlar: [
          {
            hedef: '#sekmeInceleme',
            hazirla: gorunum('inceleme'),
            baslik: 'Günlük İnceleme nedir?',
            metin: `<p>Her gün her değerlendirme yılı için, o yılın henüz onaylanmamış risklerinden <b>10 tanesi</b> en yüksek risk düzeyinden başlayarak listelenir. Liste gün içinde sabittir.</p>
              <p>Sekmedeki sayı bugün kalan risk sayısıdır; bekleyen varsa diğer sekmelerde üstte hatırlatma şeridi çıkar.</p>`
          },
          {
            hedef: () => document.querySelector('#incelemeBolumu .in-ust') || el('incelemeBolumu'),
            hazirla: gorunum('inceleme'),
            baslik: 'İlerleme',
            metin: `<p>Solda bugünkü ilerleme, sağda yılın tamamının ilerlemesi ve <b>tur</b> numarası. Yılın tüm riskleri onaylanınca inceleme baştan başlar (yeni tur).</p>
              <p><b>+10 risk daha</b> bugünün listesine yeni riskler ekler. <b>📋 İncelenenler</b> onaylananları gün gün gösterir; oradan onay geri alınabilir.</p>`
          },
          {
            hedef: () => document.querySelector('#incelemeBolumu .in-kart') || document.querySelector('#incelemeBolumu .in-tamam') || el('incelemeBolumu'),
            hazirla: gorunum('inceleme'),
            baslik: 'İnceleme kartı',
            metin: `<p>Her kartta riskin tüm alanları doğrudan düzenlenebilir: konu, lokasyon, tehlike, önlemler, puanlar, sorumlu, termin, durum ve fotoğraflar.</p>
              <p><b>✓ Kaydet ve Onayla</b> değişiklikleri kaydedip riski onaylar. <b>💾 Sadece Kaydet</b> onaylamadan kaydeder. <b>Atla</b> riski bugünkü listeden çıkarıp yerine sıradakini getirir.</p>
              <p><b>Tam formda aç</b> riski normal formda açar; <b>📦 Taşı / Kopyala</b> riski başka bir tesis/konuya ya da yıla taşır veya oraya kopyalar (risk bugünkü listede kalır); <b>🗑 Riski Sil</b> kaydı tamamen siler; silinen risk bugünkü listede "İncelendi · Silindi" olarak kalır ve günün sayısına dahil edilir (yerine yeni risk gelmez).</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'termin', ikon: '⏰',
        baslik: 'Risk terminleri',
        ozet: 'Termini geçmiş, bugün ve 7 gün içindeki açık riskler',
        adimlar: [
          {
            hedef: '#sekmeTerminler',
            hazirla: gorunum('terminler'),
            baslik: 'Risk Terminleri sekmesi',
            metin: `<p>En son değerlendirme yılında <b>termini geçmiş</b>, <b>bugün</b> veya <b>7 gün içinde</b> olan açık riskler. Sayı kırmızıysa geciken ya da bugün biten risk var.</p>
              <p>Aynı liste İş Planım'ın "Risk Terminleri" sekmesinde de hatırlatılır.</p>`
          },
          {
            hedef: () => el('terminlerBolumu'),
            hazirla: gorunum('terminler'),
            baslik: 'Termin listesi',
            metin: `<p>Satırlarda kaç gün kaldığı ya da kaç gün geciktiği yazar.</p>
              <p><b>Düzenle</b> riski açar, <b>✓ Kapat</b> önlem tamamlandığında durumu Kapalı, <b>Operasyonel</b> sürekli uygulanan önlemlerde durumu Operasyonel yapar (onay sorar).</p>
              <p>"Sürekli" gibi tarih olmayan terminler ve Kapalı / Operasyonel riskler listelenmez.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ozet', ikon: '📊',
        baslik: 'Özet',
        ozet: 'Sayılar, dağılımlar ve en yüksek 10 risk',
        adimlar: [
          {
            hedef: () => el('ozetKutusu'),
            hazirla: gorunum('ozet'),
            baslik: 'Özet sekmesi',
            metin: `<p>Seçili yılın riskleri için toplam, açık, operasyonel, kapalı ve gecikmiş sayıları; önemli/yüksek ve üzeri ile tolerans gösterilemez/kritik risk sayıları.</p>
              <p>Altında tesis/konuya, risk düzeyine ve sorumluya göre dağılım ile <b>en yüksek 10 risk</b> tablosu yer alır.</p>`
          },
          {
            hedef: '#sekmeKayitlar',
            hazirla: kayitlar,
            baslik: 'Listeye dönüş',
            metin: `<p>Risk Kayıtları sekmesine geri döndünüz. Rehbere sağ üstteki <b>📘 Nasıl Kullanılır</b> düğmesinden her zaman ulaşabilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
