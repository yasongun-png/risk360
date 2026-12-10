// Olay / Kaza Takibi modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni Olay/Kaza Kaydı" formunu ve
// "Bölümleri Standartlaştır" penceresini gösterir; bunlar adım değişince kapanır.
// Formda rehberin açtığı katlanır bölümler adım bitince yeniden kapatılır.
// Mevcut kaydı açan Düzenle, "Olaylardan Risk Analizi" (gerçek kayıtlardan
// öneri listeler) ve Ramak Kala Bildir (yeni sekme) açılmaz, yalnızca düğmeleri
// gösterilir. Aylık çalışma saati tablosuna dokunulmaz (değişiklik anında kaydedilir).
// Sekme yalnızca seçili değilse değiştirilir.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => {
    // Kayıt sekmeleri (İş Kazaları/Ramak Kala/...) arasında geçiş yapılmaz;
    // yalnızca RCA'dan kayıt listesine (veya tersi) dönülür.
    const simdiki = typeof _okGorunum !== 'undefined' ? _okGorunum : 'kayitlar';
    if (simdiki !== ad && typeof gorunumDegistir === 'function') gorunumDegistir(ad);
  };
  const tablo = () => el('tabloGovde') && el('tabloGovde').closest('table');
  const satir = sec => () => Y.ilkSatirDugmesi('tabloGovde', sec) || tablo();
  const dugmeler = (...idler) => () => idler.map(el).filter(Boolean);

  // Kayıt formu: her adımda boş form açılır; istenen katlanır bölüm kapalıysa
  // açılır ve adım bitince yeniden kapatılır.
  let _acilanBolumler = [];
  const bolumBaslik = metin => Array.from(document.querySelectorAll('#kayitForm [data-bolum-toggle]')).find(b => b.textContent.trim().startsWith(metin));
  const formAc = (...bolumler) => () => {
    sekme('kayitlar')();
    if (typeof kayitModalAc === 'function') kayitModalAc();
    // Ramak Kala/Tehlike sekmesinde form o tiple açılır ve türe bağlı bölümler
    // gizlenir; rehberde tüm bölümler görünsün diye tip boşaltılır.
    if (el('temelOlayTipi') && el('temelOlayTipi').value && typeof _okKisiBolumleriniGuncelle === 'function') {
      el('temelOlayTipi').value = '';
      _okKisiBolumleriniGuncelle();
    }
    bolumler.forEach(m => {
      const b = bolumBaslik(m);
      if (b && b.classList.contains('kapali')) { b.click(); _acilanBolumler.push(b); }
    });
  };
  const formKapat = () => {
    _acilanBolumler.forEach(b => { if (!b.classList.contains('kapali')) b.click(); });
    _acilanBolumler = [];
    if (typeof kayitModalKapat === 'function') kayitModalKapat();
  };
  const bolumIcerik = metin => () => {
    const b = bolumBaslik(metin);
    return b ? [b, b.nextElementSibling].filter(Boolean) : null;
  };
  const bolumStdAc = () => { sekme('kayitlar')(); if (typeof bolumStandartlastirmaAc === 'function') bolumStandartlastirmaAc(); };
  const bolumStdKapat = () => { if (typeof bolumStandartlastirmaKapat === 'function') bolumStandartlastirmaKapat(); };

  rehberKaydet({
    modul: 'olay-kaza',
    baslik: 'Olay / Kaza Takibi',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Sekmeler, kayıt listesi ve diğer modüllerle bağlantı',
        adimlar: [
          {
            baslik: 'Olay / Kaza Takibi modülüne hoş geldiniz',
            metin: `<p>İş kazaları, ramak kala olaylar, tehlike bildirimleri, maddi hasar, çevre ve acil durum olayları bu modülde kaydedilir, araştırılır ve raporlanır.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: dugmeler('sekmeIsKazasi', 'sekmeRamakKala', 'sekmeTehlike', 'sekmeDiger', 'sekmeTumu', 'sekmeRCA'),
            hazirla: sekme('kayitlar'),
            baslik: 'Sekmeler',
            metin: `<p>Kayıtlar türüne göre ayrı sekmelerde listelenir; parantez içindeki sayı o sekmedeki kayıt sayısıdır:</p>
              <p><b>🩹 İş Kazaları</b> (İlk Yardım, Tıbbi Tedavi, Kayıp Gün, Ölüm), <b>⚠️ Ramak Kala</b>, <b>🚧 Tehlike Bildirimi</b>, <b>📋 Diğer Olaylar</b> (maddi hasar, çevre, yangın ve diğer acil durumlar) ve hepsini birlikte gösteren <b>Tümü</b>.</p>
              <p>Ramak Kala veya Tehlike Bildirimi sekmesinde <b>+ Yeni Kayıt</b> o türle açılır. Kaydettiğiniz kayıt başka bir türdeyse liste kendi sekmesine geçer.</p>
              <p><b>RCA İstatistik</b>: 5 yıllık iş kazası karşılaştırması, OSHA / Avrupa oranları, aylık çalışma saatleri ve dağılımlar.</p>`
          },
          {
            hedef: tablo,
            hazirla: sekme('kayitlar'),
            baslik: 'Kayıt listesi',
            metin: `<p>Liste olay tarihine göre en yeniden eskiye sıralanır. Yaralanmalı olaylarda olay tipinin üstünde kırmızı <b>İş Kazası</b> rozeti görünür.</p>
              <p>Olay anlatımı satırda kısaltılmış görünür; üzerine gelince tamamı okunur.</p>`
          },
          {
            baslik: 'Kaydettiğiniz olay başka modüllere de gider',
            metin: `<p><b>Risk Değerlendirmesi</b>: Her yeni kayıt, "İş Kazaları" konusu altında bir risk olarak da eklenir.</p>
              <p><b>Uygunsuzluk</b>: formdaki her uygunsuzluk satırı, kaynağı "İş Kazası" olan bir uygunsuzluk kaydı olarak açılır.</p>
              <p><b>İş Planım</b>: kayıp günlü iş kazasında işe dönüş eğitimi hatırlatması kendiliğinden eklenir; Eğitim modülüne işe dönüş eğitimi girilince tamamlanır.</p>`
          },
          {
            hedef: () => ['#dkmAcBtn', '#yoAcBtn'].map(s => document.querySelector(s)).filter(Boolean),
            hazirla: sekme('kayitlar'),
            baslik: 'Dokümanlar ve Yıllık Özet',
            metin: `<p><b>📁 Dokümanlar</b> bu modülün form, talimat ve prosedür dosyalarını, <b>📊 Yıllık Özet</b> seçilen yılın sayılarını gösterir.</p>`
          },
          {
            hedef: '#rhbAcBtn',
            baslik: 'Rehbere her zaman buradan dönebilirsiniz',
            metin: `<p>Diğer konular: yeni kayıt, araştırma ve analiz, uygunsuzluklar, rapor ve kapanış, liste işlemleri, Excel, bölüm standartlaştırma, olaylardan risk analizi ve RCA istatistik.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'yeni', ikon: '➕',
        baslik: 'Yeni olay / kaza kaydı',
        ozet: 'Temel bilgiler, fotoğraflar, kazazede ve olay anlatımı',
        adimlar: [
          {
            hedef: '#yeniKayitBtn',
            hazirla: sekme('kayitlar'),
            baslik: '+ Yeni Kayıt',
            metin: `<p>Her olay için bir kayıt açılır. Form bölümlere ayrılmıştır; başlığa tıklayınca bölüm açılır ya da kapanır.</p>
              <p>Zorunlu alanlar: <b>Olay Tipi</b>, <b>Tarih</b>, <b>Çalıştığı Bölüm</b> ve <b>Kaza Özeti / Açıklama</b>. İş kazası tiplerinde <b>Personel</b> de zorunludur.</p>`
          },
          {
            hedef: () => Y.alan('temelKayitNo'),
            hazirla: formAc(), temizle: formKapat,
            baslik: 'Kayıt No',
            metin: `<p>Boş bırakılırsa kaydederken türe göre ayrı sırayla verilir: <b>KZ01/2026</b> iş kazası, <b>RK01/2026</b> ramak kala, <b>TB01/2026</b> tehlike bildirimi, <b>OL01/2026</b> diğer olaylar. Yıl olay tarihinden alınır; her yıl sıra 1'den başlar.</p>
              <p>Kendi numaranızı da yazabilirsiniz; düzenlemede boş bırakılırsa mevcut numara korunur.</p>`
          },
          {
            hedef: () => Y.alan('temelOlayTipi', 'temelBolum'),
            hazirla: formAc(), temizle: formKapat,
            baslik: 'Olay tipi ve çalıştığı bölüm',
            metin: `<p>Olay tipleri gruplanmıştır: <b>Bildirim</b> (Ramak Kala, Tehlike Bildirimi), <b>İş Kazası</b> (İlk Yardım, Tıbbi Tedavi, Kayıp Gün, Ölüm), <b>Hasar / Çevre</b> ve <b>Acil Durum</b> (yangın, patlama, gaz kaçağı vb.).</p>
              <p>İş kazası dışındaki bir tip seçilince <b>Kişi Bilgileri</b> ve <b>Yaralanma Bilgileri</b> bölümleri gizlenir.</p>
              <p>Standart bölüm listesi tanımlıysa bölüm alanları listeden seçilir (bkz. "Bölümleri standartlaştırma" konusu).</p>`
          },
          {
            hedef: () => Y.alan('temelKazaTarihi', 'temelKazaSaati', 'temelKazaBolumu', 'temelKazaYeri'),
            hazirla: formAc(), temizle: formKapat,
            baslik: 'Tarih, saat ve olay yeri',
            metin: `<p><b>Kazanın Olduğu Bölüm</b>, çalışanın kendi bölümünden farklı olabilir; istatistikte ikisi ayrı sayılır.</p>
              <p><b>Olay Yeri</b> ayrıntılı serbest metindir (ör. "Buhar ventili platformu merdiveni"). Zorunlu değildir; boş bırakılırsa Risk Değerlendirmesi'ne aktarılan kayıtta yer olarak Kazanın Olduğu Bölüm, o da boşsa Çalıştığı Bölüm yazılır.</p>`
          },
          {
            hedef: bolumIcerik('Olay Yeri Fotoğrafları'),
            hazirla: formAc('Olay Yeri Fotoğrafları'), temizle: formKapat,
            baslik: 'Olay yeri fotoğrafları',
            metin: `<p>En fazla <b>3 fotoğraf</b> eklenir; her birinin altına açıklama yazılabilir.</p>
              <p>Fotoğraflar listede küçük resim olarak, Word raporunda açıklamalarıyla birlikte görünür.</p>`
          },
          {
            hedef: bolumIcerik('Kişi Bilgileri'),
            hazirla: formAc('Kişi Bilgileri'), temizle: formKapat,
            baslik: 'Kişi Bilgileri (Mağdur)',
            metin: `<p>Personel, Personel modülünden seçilir; sicil no, görev ve işe giriş tarihi kendiliğinden dolar. Çalıştığı Bölüm boşsa o da dolar.</p>
              <p>Yönettiğiniz diğer firmaların personeli de firma adıyla listede çıkar. Başka firmadan seçilen kişinin kaydı, kaydedildiği anda o firmanın listesine de kendi sıra numarasıyla kopyalanır. Sonraki düzenlemeler kopyaya yansımaz.</p>`
          },
          {
            hedef: bolumIcerik('Olay Anlatımı'),
            hazirla: formAc('Olay Anlatımı'), temizle: formKapat,
            baslik: 'Olay anlatımı',
            metin: `<p><b>Kaza Özeti / Açıklama</b> zorunludur ve listede de görünür. <b>Potansiyel Sonuç</b>, özellikle ramak kalada "ne olabilirdi" sorusunun cevabıdır.</p>
              <p>Tehlikeli madde ve tanık sayısı Word raporunun Genel Bilgiler tablosuna yazılır.</p>`
          },
          {
            hedef: bolumIcerik('Yaralanma Bilgileri'),
            hazirla: formAc('Yaralanma Bilgileri'), temizle: formKapat,
            baslik: 'Yaralanma bilgileri',
            metin: `<p>Yaralanma türü listeden seçilir; yaralanan bölge serbest yazılır.</p>
              <p><b>Kayıp Gün</b> kaza oranlarında (LTIFR, şiddet oranı) kullanılır. Kayıp günü olan Tıbbi Tedavi kazası da istatistikte kayıp günlü kaza sayılır.</p>`
          },
          {
            hedef: bolumIcerik('Yasal Bildirim'),
            hazirla: formAc('Yasal Bildirim'), temizle: formKapat,
            baslik: 'Yasal bildirim ve sağlık süreci',
            metin: `<p>Yalnız iş kazası tiplerinde görünür. SGK bildirim tarihi, sevk edilen sağlık kuruluşu ve işe dönüş tarihi girilir.</p>
              <p>Raporda bildirimin kazadan sonraki kaçıncı iş gününde yapıldığı ve 3 iş günlük yasal süre içinde olup olmadığı yazılır (hafta sonları sayılmaz, resmî tatiller hesaba katılmaz). Tarih girilmemişse raporda hatırlatma notu çıkar.</p>`
          },
          {
            hedef: () => document.querySelector('#kayitForm .modal-eylemler'),
            hazirla: formAc(), temizle: formKapat,
            baslik: 'Kaydet',
            metin: `<p>Zorunlu alan boşsa altında kırmızı uyarı çıkar ve kayıt yapılmaz.</p>
              <p>Yeni kayıt kaydedilince olay, Risk Değerlendirmesi'ne "İş Kazaları" konusu altında risk olarak da eklenir. Olay Yeri boşsa yer olarak bölüm bilgisi kullanılır. Fine-Kinney puanı girilmişse o puanlar, girilmemişse olay tipine göre bir başlangıç puanı kullanılır; puanı Risk Değerlendirmesi'nde düzeltebilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'analiz', ikon: '🔎',
        baslik: 'Araştırma ve analiz',
        ozet: 'Kronoloji, tanıklar, Fine-Kinney, 5N1K, mevzuat',
        adimlar: [
          {
            hedef: bolumIcerik('Olay Kronolojisi'),
            hazirla: formAc('Olay Kronolojisi'), temizle: formKapat,
            baslik: 'Olay kronolojisi',
            metin: `<p><b>+ Kronoloji Satırı Ekle</b> ile saat ve gelişme yazılır (ör. 14:25 Bobin değişimine başlandı).</p>
              <p>Gelişmesi boş satırlar kaydedilmez.</p>`
          },
          {
            hedef: bolumIcerik('Tanık İfadeleri'),
            hazirla: formAc('Tanık İfadeleri'), temizle: formKapat,
            baslik: 'Tanık ifadeleri',
            metin: `<p>Her tanık için ad soyad, unvan ve ifade girilir. Word raporunda her ifade tanık adıyla ayrı paragraf olarak yazılır.</p>`
          },
          {
            hedef: bolumIcerik('Fine-Kinney'),
            hazirla: formAc('Fine-Kinney'), temizle: formKapat,
            baslik: 'Fine-Kinney risk puanlaması',
            metin: `<p>Olasılık, Frekans ve Şiddet seçilince risk puanı (O × F × Ş) ve risk düzeyi hemen hesaplanır.</p>
              <p>Puan listedeki <b>Fine-Kinney RP</b> sütununda, RCA İstatistik'teki "En Yüksek Riskli Olaylar" tablosunda ve üçü de doluysa Word raporunda görünür.</p>`
          },
          {
            hedef: bolumIcerik('5N1K'),
            hazirla: formAc('5N1K'), temizle: formKapat,
            baslik: '5N1K analizi',
            metin: `<p>Ne, Nerede, Ne Zaman, Kim, Nasıl, Neden sorularıyla olay çözümlenir.</p>
              <p><b>Neden</b> cevabı, bu kayıttan açılan uygunsuzluklara <b>kök neden</b> olarak taşınır.</p>`
          },
          {
            hedef: bolumIcerik('Doğrudan ve Kök'),
            hazirla: formAc('Doğrudan ve Kök'), temizle: formKapat,
            baslik: 'Doğrudan ve kök nedenler',
            metin: `<p><b>Güvensiz davranış</b> ve <b>güvensiz durum</b> olayı doğrudan tetikleyen nedenlerdir. <b>Kök neden</b> bunlara izin veren yönetim eksikliğidir: talimat, eğitim, denetim, bakım, tasarım gibi.</p>
              <p>Üçü raporda ayrı bir bölümde yazılır. Önlemler kök nedene yönelikse olayın tekrarı önlenir.</p>`
          },
          {
            hedef: bolumIcerik('İlgili Mevzuat'),
            hazirla: formAc('İlgili Mevzuat'), temizle: formKapat,
            baslik: 'İlgili mevzuat',
            metin: `<p>İSG kanun ve yönetmelikleri listeden işaretlenir. Listede olmayan madde <b>Diğer</b> kutusuna, her satıra bir madde olacak şekilde yazılır.</p>
              <p>Seçilenler Word raporunda madde madde listelenir ve uygunsuzluklara yasal dayanak olarak taşınır.</p>`
          },
          {
            hedef: bolumIcerik('Sonuç ve Değerlendirme'),
            hazirla: formAc('Sonuç ve Değerlendirme'), temizle: formKapat,
            baslik: 'Sonuç ve değerlendirme',
            metin: `<p>Araştırmanın genel sonucu buraya yazılır; Word raporunun son bölümü olur.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'dof', ikon: '🛠️',
        baslik: 'Uygunsuzluklar (DÖF)',
        ozet: 'Düzeltici faaliyetler, Uygunsuzluk modülüne aktarım, İş Planım',
        adimlar: [
          {
            hedef: bolumIcerik('Uygunsuzluk'),
            hazirla: formAc('Uygunsuzluk'), temizle: formKapat,
            baslik: 'Uygunsuzluk satırları',
            metin: `<p><b>+ Uygunsuzluk Ekle</b> ile her satıra uygunsuzluk tanımı, düzeltici faaliyet, sorumlu, termin, durum ve kanıt girilir. 📷 ile satıra bir kanıt fotoğrafı eklenir.</p>
              <p>Satırın altında <b>Önlem Türü</b> (kontrol hiyerarşisi: Ortadan Kaldırma, İkame, Mühendislik Önlemi, İdari Önlem, KKD) ve <b>etkinlik kontrol tarihi</b> seçilir. Etkinlik kontrolü, önlemin gerçekten işe yaradığının kontrol edildiği tarihtir.</p>
              <p>Durumlar: Açık, Devam, Tamamlandı, İptal. Tamamlanmamış ve iptal edilmemiş satırlar RCA İstatistik'te <b>Açık Aksiyon</b>, termini geçmişse <b>Gecikmiş Aksiyon</b> sayılır.</p>`
          },
          {
            hedef: bolumIcerik('Risk Değerlendirmesiyle'),
            hazirla: formAc('Risk Değerlendirmesiyle'), temizle: formKapat,
            baslik: 'Risk değerlendirmesiyle ilişki',
            metin: `<p>Bu tehlikenin risk değerlendirmesinde tanımlı olup olmadığı ve önlemlerin yeterliliği seçilir; ilgili risk numarası yazılır.</p>
              <p>Kayıt <b>⚠ Riske Aktar</b> ile aktarılmışsa risk no kendiliğinden önerilir. "Revizyon gerekli" seçildiyse risk değerlendirmesini güncellemeyi unutmayın.</p>`
          },
          {
            hedef: bolumIcerik('Bildirene Geri'),
            hazirla: formAc('Bildirene Geri'), temizle: formKapat,
            baslik: 'Bildirene geri bildirim',
            metin: `<p>Yalnız Ramak Kala ve Tehlike Bildirimi kayıtlarında görünür. Bildirimi yapan kişiye ne zaman ve ne söylendiği yazılır.</p>
              <p>Bildirene dönüş yapılması, çalışanların bildirim yapmaya devam etmesini sağlar. Bilgi raporda ayrı bölüm olarak yer alır.</p>`
          },
          {
            hedef: bolumIcerik('Uygunsuzluk'),
            hazirla: formAc('Uygunsuzluk'), temizle: formKapat,
            baslik: 'Uygunsuzluk modülüne otomatik aktarım',
            metin: `<p>Kaydedince tanımı ya da faaliyeti dolu her satır, Uygunsuzluk modülünde kaynağı <b>İş Kazası</b> olan ayrı bir kayıt olarak açılır. Bölüm, olay yeri, Fine-Kinney puanı, 5N1K "Neden" ve seçilen mevzuat da taşınır.</p>
              <p>Kaydı sonradan düzenlerseniz yalnızca <b>yeni eklenen</b> satırlar aktarılır; eski satırlar ikinci kez açılmaz. Aktarılan uygunsuzluğun takibi Uygunsuzluk modülünde yapılır.</p>`
          },
          {
            hedef: satir('[data-plana-ekle]'),
            hazirla: sekme('kayitlar'),
            baslik: '📝 Plana Ekle',
            metin: `<p>Satırdaki bu düğme kaydı İş Planım'a hatırlatma olarak ekler. Bitiş tarihi, açık uygunsuzlukların en yakın terminidir; açıklamaya açık uygunsuzluklar yazılır.</p>
              <p>Kayıt planda varsa düğme <b>📝 Planımda</b> olur.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'rapor', ikon: '📄',
        baslik: 'Rapor ve kapanış',
        ozet: 'Soruşturma ekibi, türe göre Word raporu, imzalı belge',
        adimlar: [
          {
            hedef: bolumIcerik('Rapor Bilgileri'),
            hazirla: formAc('Rapor Bilgileri'), temizle: formKapat,
            baslik: 'Rapor bilgileri',
            metin: `<p>Hazırlayan, soruşturma ekibi, bölüm yöneticisi, kaza sınıfı ve soruşturma tarihleri raporun üst bilgisi ve imza alanları için girilir.</p>
              <p><b>+ Ekip Üyesi Ekle</b> ile istediğiniz kadar üye eklenir. Ad yazarken personel listesi önerilir; seçilen kişinin görevi unvana yazılır. Listede olmayan biri (ör. OSGB uzmanı) elle yazılabilir.</p>
              <p><b>Dağıtım</b> raporun gönderileceği yerlerdir; yeni kayıtta varsayılan liste gelir. <b>Ekler</b>e her satıra bir ek yazılır; fotoğraflar, tanık ifadeleri ve imzalı belge listeye kendiliğinden eklenir.</p>`
          },
          {
            hedef: bolumIcerik('Kapanış'),
            hazirla: formAc('Kapanış'), temizle: formKapat,
            baslik: 'Kapanış',
            metin: `<p><b>Genel Durum</b> Açık ya da Kapalı'dır; kapanış tarihi ayrıca girilir.</p>
              <p>Islak imzalı ya da taranmış Olay Araştırma Raporu bu bölümden kayda yüklenir.</p>`
          },
          {
            hedef: satir('[data-rapor-word]'),
            hazirla: sekme('kayitlar'),
            baslik: 'Rapor Word',
            metin: `<p>Satırdaki <b>Rapor Word</b> düğmesi kaydın raporunu Word olarak indirir. Rapor olay türüne göre düzenlenir:</p>
              <p><b>İş kazası</b> → İş Kazası Araştırma Raporu (kazazede, kıdem, yaralanma, kayıp gün); <b>Ramak Kala</b> → Ramak Kala Olay Raporu ("yaralanma veya hasar oluşmamıştır" notu, gerçekleşseydi olası sonuç); <b>Tehlike Bildirimi</b> → Tehlike Tespit ve Bildirim Raporu ("olay değil, tespit edilen tehlike" notu, bildiren imzası); diğer olaylar → Olay Araştırma Raporu.</p>
              <p>Her sayfanın üstünde firma logosu, rapor adı ve doküman bilgileri (Doküman No, Sürüm Tarihi, Sürüm No, Sayfa) yer alır. Doküman bilgileri <b>Form Ayarları</b>ndan gelir.</p>
              <p>Rapor; genel bilgiler, olay özeti, fotoğraflar, yasal bildirim (iş kazası), kronoloji, tanık ifadeleri, 5N1K, doğrudan ve kök nedenler, risk değerlendirmesiyle ilişki, mevzuat, önlem türlü faaliyetler, bildirene geri bildirim, sonuç ile dağıtım ve eklerden oluşur.</p>
              <p>Doldurulmamış bölümler başlıklarıyla birlikte hiç yazılmaz, numaralar kaymaz. Sonda her kişi için ayrı imza kutusu (ad, unvan, imza, tarih) bulunur.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'liste', ikon: '📋',
        baslik: 'Liste, filtre ve satır işlemleri',
        ozet: 'Arama, filtreler, Ramak Kala Bildir, Düzenle / Riske Aktar / Sil',
        adimlar: [
          {
            hedef: () => ['aramaKutusu', 'olayTipiFiltre', 'durumFiltre'].map(el).filter(e => e && e.offsetParent),
            hazirla: sekme('kayitlar'),
            baslik: 'Arama ve filtreler',
            metin: `<p>Arama kutusu açık sekmede kayıt no, kişi, bölüm ve olay anlatımında arar.</p>
              <p>Olay tipi filtresi yalnızca o sekmenin tiplerini gösterir (ör. İş Kazaları'nda İlk Yardım, Tıbbi Tedavi, Kayıp Gün, Ölüm). Ramak Kala ve Tehlike Bildirimi tek tip olduğu için orada bu filtre görünmez, Yaralanma Türü sütunu da gizlenir.</p>`
          },
          {
            hedef: '#ramakKalaBildirBtn',
            hazirla: sekme('kayitlar'),
            baslik: '📷 Ramak Kala Bildir',
            metin: `<p>Sahadaki barkod/QR ile açılan basit bildirim sayfasını yeni sekmede açar: Ramak Kala ya da Tehlike Bildirimi seçilir, ne olduğu yazılır, isteğe bağlı bölüm, ad ve fotoğraf eklenir.</p>
              <p>Bu sayfa giriş istemez ve ad yazmak zorunlu değildir. Gelen bildirim bu listeye düşer; ayrıntıyı Düzenle ile tamamlarsınız.</p>`
          },
          {
            hedef: satir('[data-duzenle]'),
            hazirla: sekme('kayitlar'),
            baslik: 'Düzenle',
            metin: `<p>Kaydı aynı formda açar. Formda yaptığınız değişiklik ancak <b>Kaydet</b>'e basınca kaydedilir.</p>`
          },
          {
            hedef: satir('[data-riske-aktar]'),
            hazirla: sekme('kayitlar'),
            baslik: '⚠ Riske Aktar',
            metin: `<p>Kaydı Risk Değerlendirmesi'ne yeni bir risk olarak aktarma penceresini açar. Olay yeri, anlatım, yaralanma, Fine-Kinney puanları, düzeltici faaliyetler ve ilk fotoğraf forma taşınır; konu ve değerleri aktarmadan önce düzeltebilirsiniz.</p>
              <p>Aktarılan kayıtta düğme <b>⚠ Riskte: risk no</b> olur.</p>`
          },
          {
            hedef: satir('[data-sil]'),
            hazirla: sekme('kayitlar'),
            baslik: 'Sil',
            metin: `<p>Onay sorulduktan sonra kaydı siler. Silme yetkisi olmayan kullanıcıda işlem yapılmaz.</p>
              <p>Bu kayıttan daha önce açılmış uygunsuzluklar ve riskler kendi modüllerinde kalır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'excel', ikon: '📊',
        baslik: 'Excel, JSON ve yazdırma',
        ozet: 'Şablon, içe / dışa aktarım, yedekleme, liste yazdırma',
        adimlar: [
          {
            hedef: dugmeler('sablonIndirBtn', 'iceAktarBtn'),
            hazirla: sekme('kayitlar'),
            baslik: 'Şablon İndir ve İçe Aktar',
            metin: `<p>Şablonda üç sayfa vardır: veri girilen <b>Olaylar</b>, her sütunun nasıl doldurulacağını anlatan <b>Açıklama</b> ve seçilebilir değerlerin bulunduğu <b>Listeler</b>.</p>
              <p>Kronoloji, tanıklar, ekip ve faaliyetler aynı hücrede Alt+Enter ile alt alta, parçaları "|" ile ayrılarak yazılır. Her satır formdaki gibi doğrulanır; içe aktarılan kayıtlar da formdaki gibi Uygunsuzluk'a ve Risk Değerlendirmesi'ne aktarılır.</p>`
          },
          {
            hedef: '#disaAktarBtn',
            hazirla: sekme('kayitlar'),
            baslik: 'Dışa Aktar',
            metin: `<p>Açık sekmedeki kayıtları (Tümü sekmesinde hepsini) şablonla aynı sütunlarla Excel'e verir; arama ve filtreler dikkate alınmaz; dosya düzeltilip yeniden içe aktarılabilir. Sondaki "Fine-Kinney RP" sütunu yalnızca bilgi içindir.</p>`
          },
          {
            hedef: dugmeler('jsonDisaAktarBtn', 'jsonIceAktarBtn'),
            hazirla: sekme('kayitlar'),
            baslik: 'JSON yedekleme',
            metin: `<p>JSON, kaydın tüm ayrıntısını (fotoğraflar, kronoloji, ekip, faaliyetler) olduğu gibi taşır; yedekleme ve firmalar arası taşıma içindir. Dışa aktarım açık sekmeye, arama ve filtrelere uyar.</p>
              <p>İçe aktarımda aynı kayıt ikinci kez yüklenmez; kayıt no'lar korunur. Eski "KazaPaneli" yedek dosyaları da tanınır.</p>`
          },
          {
            hedef: '#listeYazdirBtn',
            hazirla: sekme('kayitlar'),
            baslik: 'Listeyi Yazdır',
            metin: `<p>Açık sekmede arama ve filtrelere uyan kayıtları yazdırılabilir liste olarak açar; başlık sekmeye göre verilir (ör. "Ramak Kala Listesi").</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'bolum', ikon: '🏷️',
        baslik: 'Bölümleri standartlaştırma',
        ozet: 'Standart bölüm listesi ve farklı yazımların eşlenmesi',
        adimlar: [
          {
            hedef: '#bolumStdBtn',
            hazirla: sekme('kayitlar'),
            baslik: '🏷️ Bölümleri Standartlaştır',
            metin: `<p>Aynı bölüm farklı yazılınca (ör. "Paketleme", "paketleme hattı") istatistikte ayrı satırlara bölünür. Bu pencere bunu düzeltir.</p>`
          },
          {
            hedef: () => [el('bolumStdListe'), el('bolumStdListeKaydetBtn')].filter(Boolean),
            hazirla: bolumStdAc, temizle: bolumStdKapat,
            baslik: '1. Standart bölüm listesi',
            metin: `<p>Her satıra bir bölüm yazılıp <b>Listeyi Kaydet</b>'e basılır. Liste henüz yoksa kayıtlardaki yazımlardan bir öneri hazırlanır; kaydetmeden önce düzeltebilirsiniz.</p>
              <p>Liste kaydedilince formdaki iki bölüm alanı bu listeden seçilir hâle gelir.</p>`
          },
          {
            hedef: () => { const t = el('bolumStdGovde'); return [t && t.closest('table'), el('bolumStdUygulaBtn')].filter(Boolean); },
            hazirla: bolumStdAc, temizle: bolumStdKapat,
            baslik: '2. Farklı yazımları eşleştir',
            metin: `<p>Listede olmayan her yazım, kaç alanda geçtiğiyle birlikte gösterilir ve en yakın standart bölüm önerilir.</p>
              <p><b>Uygula</b>'ya basınca seçilen yazımlar tüm kayıtlarda (Çalıştığı Bölüm ve Kazanın Olduğu Bölüm) standart ada çevrilir. "— Değiştirme —" bırakılan yazımlara dokunulmaz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'riskanalizi', ikon: '⚠️',
        baslik: 'Olaylardan risk analizi',
        ozet: 'Bir yılın olaylarından toplu Fine-Kinney risk önerisi',
        adimlar: [
          {
            hedef: '#olayRiskAnaliziBtn',
            hazirla: sekme('kayitlar'),
            baslik: '⚠️ Olaylardan Risk Analizi',
            metin: `<p>Seçilen yılın iş kazası, ramak kala ve tehlike bildirimi kayıtlarından her biri için bir risk satırı önerisi hazırlar. Türler kutucuklarla seçilir.</p>
              <p>Riskler hangi yıla ve tek bir konu altına mı (varsayılan "İş Kazası Değerlendirmesi"), yoksa her olayın kendi bölümünün konusuna mı aktarılacağı seçilir.</p>`
          },
          {
            hedef: '#olayRiskAnaliziBtn',
            hazirla: sekme('kayitlar'),
            baslik: 'Öneri puanları ve aktarım',
            metin: `<p>Kayıtta Fine-Kinney girilmişse o puanlar gelir. Girilmemişse olasılık iş kazasında 6, ramak kala ve tehlike bildiriminde 3; frekans 3 önerilir. Şiddet; ölüm, kayıp gün ve yaralanma türüne göre önerilir.</p>
              <p>Planlanan önlem varsa önlem sonrası olasılık 1 önerilir. Bunlar başlangıç değerleridir; özellikle frekansı işin sıklığına göre düzeltin.</p>
              <p>Daha önce aktarılan olaylar işaretsiz gelir. <b>Seçilenleri Risk Değerlendirmesine Aktar</b> ile işaretli satırlar risk numaralarıyla eklenir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'rca', ikon: '📈',
        baslik: 'RCA İstatistik',
        ozet: '5 yıllık karşılaştırma, OSHA / Avrupa oranları, çalışma saatleri',
        adimlar: [
          {
            hedef: () => [el('kazaIstYil'), el('kazaIstatistikKutusu')].filter(Boolean),
            hazirla: sekme('rca'),
            baslik: 'İş kazası istatistikleri — 5 yıllık karşılaştırma',
            metin: `<p>Seçilen yıl ve önceki 4 yıl aynı dönem için (bu yılsa Ocak'tan bu aya kadar) karşılaştırılır: iş kazası sayısı, kayıp günlü kaza ve toplam iş günü kaybı.</p>
              <p>Altında son kazadan bu yana geçen kazasız gün, yıllık trend grafiği, yaralanma türü ve uzuv dağılımı, bölüm dağılımı ve yılın kaza listesi yer alır.</p>`
          },
          {
            hedef: '#kazaKiyasKutusu',
            hazirla: sekme('rca'),
            baslik: 'OSHA ve Avrupa yöntemleri',
            metin: `<p>Kaza oranları iki yöntemle hesaplanır: <b>OSHA</b> (200.000 çalışma saatine göre) ve <b>ILO / Eurostat</b> (sıklık ve ağırlık oranları 1.000.000 saate göre, ESAW insidansı çalışan başına).</p>
              <p>Ayrıca bölüm × yıl ısı haritası, kaza saati ve vardiya, haftanın günleri, kendi bölümü dışında kaza ve olay piramidi gösterilir.</p>`
          },
          {
            hedef: () => { const t = el('calismaSaatiTabloGovde'); return [el('calismaSaatiYil'), t && t.closest('table')].filter(Boolean); },
            hazirla: sekme('rca'),
            baslik: 'Aylık çalışma saati',
            metin: `<p>Oranların paydası bu tablodaki aylık toplam çalışma saatleridir. Bir hücreyi değiştirdiğiniz anda kaydedilir; ayrıca Kaydet düğmesi yoktur.</p>
              <p>Henüz gerçekleşmemiş aylar <b>Tahmini mi?</b> ile işaretlenir; gerçek veri gelince üzerine yazıp işareti kaldırın.</p>`
          },
          {
            hedef: '#rcaKutusu',
            hazirla: sekme('rca'),
            baslik: 'Göstergeler ve dağılımlar',
            metin: `<p>Tüm kayıtlar üzerinden TRIR, LTIFR, şiddet oranı, DART oranı, açık ve gecikmiş aksiyon sayıları ile olay tiplerinin adetleri gösterilir.</p>
              <p>Altında bölüme, kazanın olduğu bölüme, kişiye, olay tipine, yaralanma türüne, tehlikeli maddeye göre dağılımlar, aylık trend ve en yüksek Fine-Kinney puanlı 10 olay yer alır.</p>`
          },
          {
            hedef: dugmeler('sekmeIsKazasi', 'sekmeRamakKala', 'sekmeTehlike', 'sekmeDiger', 'sekmeTumu'),
            hazirla: sekme('kayitlar'),
            baslik: 'Kayıtlara dönüş',
            metin: `<p>Kayıt listesine bu sekmelerden dönülür. Rehbere sağ üstteki <b>📘 Nasıl Kullanılır</b> düğmesinden her zaman ulaşabilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
