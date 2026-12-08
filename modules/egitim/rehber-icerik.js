// Eğitim modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz, dosya üretmez: yalnızca boş "Yeni Kayıt",
// "Toplu Giriş", "Yeni Soru", "Yeni Sınav" formlarını ve ayar pencerelerini
// (Eğitim Türleri, Hazır Soru Bankası, İmza Listesi) gösterir; bunlar adım
// değişince kapanır. Gerçek bir kaydı açan pencereler (Sertifika Ayarları,
// Sınav Sonuçları, materyal önizleme) açılmaz, yalnızca satırdaki düğme
// gösterilir.

(function () {
  const Y = rehberYardim;
  const kapat = ad => () => { if (typeof window[ad] === 'function') window[ad](); };
  const ipucu = m => `<div class="rhb-ipucu">💡 ${m}</div>`;
  const el = id => document.getElementById(id);
  const secili = id => el(id) && !el(id).classList.contains('sekme-seciliDegil');
  const gorunum = (id, ad) => () => { if (el(id) && !secili(id) && typeof gorunumDegistir === 'function') gorunumDegistir(ad); };
  const kayitlar = gorunum('sekmeKayitlar', 'kayitlar');
  const durum = gorunum('sekmeDurum', 'durum');
  const temelIsg = gorunum('sekmeTemelIsg', 'temelIsg');
  const materyal = gorunum('sekmeMateryal', 'materyal');
  const sinavAlt = (id, ad) => () => {
    gorunum('sekmeSinav', 'sinav')();
    if (el(id) && !secili(id) && typeof sinavSekmeDegistir === 'function') sinavSekmeDegistir(ad);
  };
  const sorular = sinavAlt('sekmeSorular', 'sorular');
  const sinavlar = sinavAlt('sekmeSinavlar', 'sinavlar');
  const sonuclar = sinavAlt('sekmeSonuclar', 'sonuclar');
  const tablo = govdeId => () => el(govdeId) && el(govdeId).closest('table');
  const satir = (govdeId, sec) => () => Y.ilkSatirDugmesi(govdeId, sec) || tablo(govdeId)();

  const yeniForm = () => { kayitlar(); if (typeof modalAc === 'function') modalAc(); };
  const temelIsgFormu = () => {
    yeniForm();
    const s = el('egitimTuruId');
    if (s && s.querySelector('option[value="temel_isg"]')) { s.value = 'temel_isg'; if (typeof turAlanlariniGuncelle === 'function') turAlanlariniGuncelle(); }
  };
  const mykFormu = () => { kayitlar(); if (typeof mykKaydiModalAc === 'function') mykKaydiModalAc(); };
  const formKapat = kapat('modalKapat');
  const topluAc = () => { kayitlar(); if (typeof topluModalAc === 'function') topluModalAc(); };
  const topluKapat = kapat('topluModalKapat');
  const turAc = () => { kayitlar(); if (typeof turYonetModalAc === 'function') turYonetModalAc(); };
  const turKapat = kapat('turYonetModalKapat');
  const soruAc = () => { sorular(); if (typeof soruModalAc === 'function') soruModalAc(); };
  const soruKapat = kapat('soruModalKapat');
  const hazirAc = () => { sorular(); if (typeof hazirSoruBankasiModalAc === 'function') hazirSoruBankasiModalAc(); };
  const hazirKapat = kapat('hazirSoruBankasiModalKapat');
  const sinavAc = () => { sinavlar(); if (typeof sinavModalAc === 'function') sinavModalAc(); };
  const sinavKapat = kapat('sinavModalKapat');
  const imzaAc = () => { sinavlar(); if (typeof sinavImzaListesiModalAc === 'function') sinavImzaListesiModalAc(); };
  const imzaKapat = kapat('sinavImzaListesiModalKapat');
  const etiketli = (id, kap) => { const e = el(id); return e ? [e.closest('label') || e, kap ? el(kap) : null].filter(Boolean) : null; };

  rehberKaydet({
    modul: 'egitim',
    baslik: 'Eğitim',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Sekmeler, kayıt listesi, arama ve süzgeçler',
        adimlar: [
          {
            baslik: 'Eğitim modülüne hoş geldiniz',
            metin: `<p>Personele verilen İSG eğitimleri ve sahip oldukları belge/sertifikalar (MYK, ilkyardım, operatörlük vb.) burada tutulur. Program her kaydın <b>geçerlilik bitişini ve durumunu</b> kendisi hesaplar.</p>
              <p>Ayrıca sınav hazırlayabilir, sertifika basabilir ve eğitim materyallerinizi saklayabilirsiniz.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: '.icerik > .sekme-cubugu',
            baslik: 'Sekmeler',
            metin: `<p><b>Eğitim Kayıtları</b>: tüm kayıtların listesi. <b>Durum Tablosu</b>: personel × eğitim türü özeti. <b>Temel İSG Eğitimleri</b>: tüm personelin Temel İSG geçmişi. <b>Sınav Oluşturucu</b>: soru bankası, sınavlar ve sonuçlar. <b>Eğitim Materyalleri</b>: dosya kütüphanesi.</p>
              <p>Sağdaki <b>👤 Personel</b> ve <b>📊 Raporlar</b> ilgili modüllere geçer; <b>📁 Dokümanlar</b> bu modülün form ve talimat dosyalarını, <b>📊 Yıllık Özet</b> seçilen yılın sayılarını gösterir.</p>`
              + ipucu('Kayıp günlü bir iş kazası sonrası işe dönüş eğitimi bekleyen kişi varsa sekmelerin üstünde kırmızı bir uyarı kutusu çıkar; kişiye "İşe Dönüş Eğitimi" girildiğinde kendiliğinden kapanır.')
          },
          {
            hedef: () => [el('aramaKutusu'), el('turFiltre'), el('siralamaSecim')],
            hazirla: kayitlar,
            baslik: 'Arama, tür süzgeci ve sıralama',
            metin: `<p>Personel adı veya eğitim türüne göre arayabilir, tek bir eğitim türünü süzebilirsiniz.</p>
              <p>Sıralama listesiyle eğitim tarihine, geçerlilik bitişine veya personel adına göre sıralanır; tablo başlıklarına tıklayarak da sıralayabilirsiniz.</p>`
          },
          {
            hedef: tablo('tabloGovde'),
            hazirla: kayitlar,
            baslik: 'Kayıt listesi',
            metin: `<p>Her satırda personel, işyeri sicili, eğitim/sertifika, tarih, süre, <b>geçerlilik bitişi</b> ve <b>durum</b> görünür.</p>
              <p>Durumlar: <b>Geçerli</b>, <b>Yakında Bitecek</b> (bitişe 30 gün veya daha az kaldı), <b>Süresi Dolmuş</b>, <b>Süresiz</b>. Tek seferlik eğitimlerde (İş Başı, İşe Dönüş, Risk Değerlendirmesi Ekip) "Verildi" yazar.</p>
              <p>"listede yok" rozeti adı elle yazılan kişiyi, "ayrıldı" rozeti işten çıkmış personeli gösterir.</p>`
          },
          {
            hedef: '#rhbAcBtn',
            baslik: 'Rehbere her zaman buradan dönebilirsiniz',
            metin: `<p>Diğer konular: yeni kayıt ve MYK belgesi, toplu giriş, eğitim türleri ve geçerlilik kuralları, sertifika ve raporlar, durum tablosu ve Temel İSG, soru bankası, sınav hazırlama, eğitim materyalleri.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'yeni', ikon: '➕',
        baslik: 'Yeni eğitim / belge kaydı',
        ozet: 'Personel seçimi, tür, belge ekleme, tarihler, MYK',
        adimlar: [
          {
            hedef: '#yeniKayitBtn',
            hazirla: kayitlar,
            baslik: '+ Yeni Kayıt',
            metin: `<p>Tek bir kişinin eğitimini veya belgesini girmek için kullanılır. Birden çok kişi aynı eğitimi aldıysa <b>+ Toplu Eğitim Girişi</b> daha hızlıdır.</p>`
          },
          {
            hedef: () => [el('personelAramaKutusu'), el('personelId')],
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Personel',
            metin: `<p>Üstteki kutuya isim veya sicil no yazarak listeyi daraltın, sonra kişiyi seçin. İşten ayrılmış personel de listede ayrı bir grupta yer alır.</p>`
          },
          {
            hedef: () => etiketli('serbestAdMi', 'serbestAd'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Listede olmayan kişi',
            metin: `<p>Kişi personel listesinde yoksa (ör. taşeron çalışanı, kazadan sonra ayrılan biri) bu kutuyu işaretleyip adını elle yazabilirsiniz.</p>
              <p>Bu kayıtlar tabloda "listede yok" rozetiyle görünür.</p>`
          },
          {
            hedef: () => Y.alan('egitimTuruId'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Eğitim / Sertifika türü',
            metin: `<p>Standart katalog (Temel İSG, İş Başı, İşe Dönüş, Acil Durum Ekip, Yüksekte Çalışma, Kapalı Alan, İş İzni, Risk Değerlendirmesi Ekip, MYK, İlkyardım, Forklift, İş Makinası) ile firmaya özel tanımladığınız türler buradadır.</p>
              <p>Türe göre form değişir: Temel İSG'de 2. gün tarihi açılır, belgelerde tarih alanının adı "Son Geçerlilik Tarihi" olur.</p>`
          },
          {
            hedef: () => { const b = el('belgePdfSecBtn'); return b ? [b.parentElement, el('belgeDosyasiOnizleme')] : null; },
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Belge / kanıt ekleme',
            metin: `<p>İsterseniz sertifikanın, katılım formunun veya belgenin <b>PDF'ini</b> ya da <b>fotoğrafını</b> kayda ekleyebilirsiniz. Telefonda "Fotoğraf Çek" kamerayı açar.</p>
              <p>Eklenen dosya tabloda <b>📄 Belge</b> düğmesiyle açılır.</p>`
          },
          {
            hedef: () => [Y.alan('tarih'), Y.alan('tarih2')].flat(),
            hazirla: temelIsgFormu, temizle: formKapat,
            baslik: 'Tarihler',
            metin: `<p>Temel İSG Eğitimi iki gün sürdüğü için <b>1. Gün</b> ve <b>2. Gün</b> tarihleri ayrı girilir; geçerlilik 2. günden itibaren hesaplanır.</p>
              <p>Süre (saat) alanı, türe "Eğitim Türlerini Yönet" penceresinde varsayılan süre tanımladıysanız gizlenir ve otomatik doldurulur.</p>`
          },
          {
            hedef: '#mykBelgeEkleBtn',
            hazirla: kayitlar,
            baslik: '+ MYK Belgesi Ekle',
            metin: `<p>Aynı formu türü <b>MYK Belgesi</b> seçili olarak açar.</p>`
          },
          {
            hedef: () => [el('aciklamaSatiri'), Y.alan('tarih')].flat(),
            hazirla: mykFormu, temizle: formKapat,
            baslik: 'MYK belgesi alanları',
            metin: `<p><b>Belge Adı</b>na belgenin meslek ve seviyesini yazın (ör. "Çelik Kaynakçısı Seviye 3").</p>
              <p>MYK, İlkyardım, Forklift ve İş Makinası belgelerinde girilen tarih <b>belgenin son geçerlilik tarihidir</b>. Süresiz düzenlenen MYK belgelerinde "Süresiz" kutusunu işaretleyin.</p>`
          },
          {
            hedef: '#egitimForm .modal-eylemler',
            hazirla: yeniForm, temizle: formKapat,
            baslik: 'Kaydet',
            metin: `<p>Kaydettiğinizde geçerlilik bitişi ve durum hemen hesaplanır. Kaydı sonradan satırdaki <b>Düzenle</b> ile değiştirebilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'toplu', ikon: '👥',
        baslik: 'Toplu eğitim girişi',
        ozet: 'Aynı eğitimi alan çok kişiyi tek seferde kaydetme',
        adimlar: [
          {
            hedef: '#topluGirisBtn',
            hazirla: kayitlar,
            baslik: '+ Toplu Eğitim Girişi',
            metin: `<p>Bir sınıf eğitimine katılan herkesi tek seferde, aynı tarih ve süreyle kaydeder.</p>`
          },
          {
            hedef: () => [Y.alan('topluTuruId'), Y.alan('topluTarih'), Y.alan('topluTarih2')].flat(),
            hazirla: topluAc, temizle: topluKapat,
            baslik: 'Tür ve tarih',
            metin: `<p>Türü seçin, tarihi girin. Temel İSG'de 2. gün tarihi, MYK gibi belgelerde belge adı alanı açılır — tekli formla aynı kurallar geçerlidir.</p>`
          },
          {
            hedef: () => { const a = el('topluPersonelArama'); return a ? [a.parentElement, el('topluPersonelListesi'), el('topluSeciliSayisi')] : null; },
            hazirla: topluAc, temizle: topluKapat,
            baslik: 'Katılımcılar',
            metin: `<p>İsim veya sicil no ile arayıp katılanları işaretleyin; <b>Tümünü Seç</b> o an listede görünen herkesi seçer. Altta seçilen kişi sayısı görünür.</p>`
          },
          {
            hedef: '#topluForm .modal-eylemler',
            hazirla: topluAc, temizle: topluKapat,
            baslik: 'Kaydet',
            metin: `<p>Seçilen her kişi için ayrı bir eğitim kaydı oluşturulur. Sonra kayıtlar tabloda tek tek düzenlenebilir veya seçilip toplu sertifika basılabilir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'turler', ikon: '🗂️',
        baslik: 'Eğitim türleri ve geçerlilik',
        ozet: 'Özel tür, varsayılan süreler, yenileme kuralları',
        adimlar: [
          {
            hedef: '#turYonetBtn',
            hazirla: kayitlar,
            baslik: 'Eğitim Türlerini Yönet',
            metin: `<p>Standart kataloğa ek olarak firmaya özel türler tanımlamak ve her tür için varsayılan süre (saat) belirlemek için kullanılır.</p>`
          },
          {
            hedef: () => { const a = el('yeniTurAdi'); return a ? [el('ozelTurListesi'), a.closest('div[style*="align-items"]')] : null; },
            hazirla: turAc, temizle: turKapat,
            baslik: 'Firmaya özel tür',
            metin: `<p>Adını ve geçerlilik süresini (yıl) yazıp <b>Ekle</b>'ye basın (ör. "Kimyasal Madde Eğitimi", 1 yıl). Geçerlilik eğitim tarihinden itibaren bu kadar yıl sayılır.</p>`
          },
          {
            hedef: '#turSureListesi',
            hazirla: turAc, temizle: turKapat,
            baslik: 'Varsayılan eğitim süreleri',
            metin: `<p>Bir türe saat tanımlarsanız kayıt girerken (tekli veya toplu) süre artık sorulmaz, bu değer otomatik yazılır.</p>`
          },
          {
            hedef: tablo('tabloGovde'),
            hazirla: kayitlar,
            baslik: 'Geçerlilik nasıl hesaplanır?',
            metin: `<p><b>Temel İSG</b>: Az Tehlikeli 3 yıl, Tehlikeli 2 yıl, Çok Tehlikeli 1 yılda yenilenir. Tehlike sınıfı kişinin işyeri sicilinden, yoksa firmadan alınır.</p>
              <p><b>Acil Durum Ekip, Yüksekte Çalışma, Kapalı Alan, İş İzni</b>: 1 yıl.</p>
              <p><b>MYK, İlkyardım, Forklift, İş Makinası</b>: girilen tarih doğrudan son geçerlilik tarihidir.</p>
              <p><b>İş Başı, İşe Dönüş, Risk Değerlendirmesi Ekip</b>: tek seferliktir, bitişi yoktur.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'cikti', ikon: '🖨️',
        baslik: 'Sertifika, rapor ve Excel',
        ozet: 'Sertifika, toplu sertifika, MYK raporu, içe/dışa aktarma',
        adimlar: [
          {
            hedef: satir('tabloGovde', '[data-sertifika-word]'),
            hazirla: kayitlar,
            baslik: 'Sertifika',
            metin: `<p>Satırdaki <b>Sertifika</b> düğmesi kişinin sertifikasını Word dosyası olarak hazırlar.</p>
              <p>Temel İSG'de önce tehlike sınıfı ve <b>ilk / tekrar</b> eğitim seçimi sorulur; ikinci sayfadaki konu–süre tablosu buna göre hesaplanır.</p>`
          },
          {
            hedef: () => [el('tumunuSecCheckbox'), el('topluSertifikaBtn')].filter(Boolean),
            hazirla: kayitlar,
            baslik: 'Toplu sertifika',
            metin: `<p>Soldaki kutularla kayıt seçtiğinizde <b>Seçilenlere Sertifika Bas</b> ve <b>Seçilenleri Sil</b> düğmeleri çıkar.</p>
              <p>Toplu sertifikada seçilen kayıtların hepsi <b>tek bir Word dosyasında</b> art arda gelir.</p>`
          },
          {
            hedef: '#mykRaporuBtn',
            hazirla: kayitlar,
            baslik: 'İSG Eğitim ve MYK Raporu',
            metin: `<p>Aktif personel için Temel İSG, Yüksekte Çalışma, Kapalı Alan, İş İzni, İlkyardım, Forklift, İş Makinası durumlarını ve MYK belgelerini tek bir PDF raporda toplar.</p>
              <p>Raporda firmanın tehlike sınıfına göre <b>gerekli ilkyardımcı sayısı</b> ve eksik olup olmadığı da yer alır.</p>`
          },
          {
            hedef: () => [el('sablonIndirBtn'), el('iceAktarBtn'), el('disaAktarBtn')],
            hazirla: kayitlar,
            baslik: 'Excel ile içe / dışa aktarma',
            metin: `<p><b>Şablon İndir</b> ile boş Excel'i alın, doldurup <b>İçe Aktar</b> ile yükleyin. <b>Dışa Aktar</b> listedeki kayıtları Excel'e verir.</p>`
          },
          {
            hedef: '#eskiMatrisIceAktarBtn',
            hazirla: kayitlar,
            baslik: 'Eski sistemden içe aktarma',
            metin: `<p>Eski İSG programından alınan personel Excel'inde her kişinin <b>"Eğitim Geçmişi"</b> sütunu (ve MYK / İlkyardım bilgileri) okunur ve ayrı ayrı eğitim kayıtlarına dönüştürülür. İlk kurulumda geçmişi taşımak içindir.</p>`
          },
          {
            hedef: satir('tabloGovde', '[data-belge-ac]'),
            hazirla: kayitlar,
            baslik: 'Eklenen belgeyi açma',
            metin: `<p>Kayda PDF veya fotoğraf eklendiyse satırda <b>📄 Belge</b> düğmesi görünür; belge uygulama içinde açılır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'durum', ikon: '📋',
        baslik: 'Durum tablosu ve Temel İSG',
        ozet: 'Kimde hangi eğitim eksik, Temel İSG dönem takibi',
        adimlar: [
          {
            hedef: '#durumTablosuKutusu',
            hazirla: durum,
            baslik: 'Durum Tablosu',
            metin: `<p>Satırlar personel, sütunlar eğitim türleridir. Her hücre kişinin o türdeki <b>en güncel kaydına</b> göre durumu gösterir; böylece kimin hangi eğitimi eksik veya süresi dolmuş tek bakışta görülür.</p>`
          },
          {
            hedef: '#sekmeTemelIsg',
            baslik: 'Temel İSG Eğitimleri sekmesi',
            metin: `<p>Burada <b>tüm aktif personel</b> listelenir — hiç Temel İSG almamış olanlar dahil. Her satırda kişinin bugüne kadarki tüm Temel İSG tarihleri ve her birinin ilk mi tekrar mı olduğu yazar.</p>`
          },
          {
            hedef: () => [el('temelIsgAramaKutusu'), el('temelIsgYilFiltre'), el('temelIsgBolumFiltre')],
            hazirla: temelIsg,
            baslik: 'Arama, yıl ve bölüm',
            metin: `<p>Sicil no, ad, bölüm veya göreve göre arayabilir; yıl ve bölüm seçerek süzebilirsiniz. Sicil No ve Ad Soyad başlıklarına tıklayarak sıralanır.</p>`
          },
          {
            hedef: () => { const b = el('temelIsgBaslangic'); return b ? b.closest('.arac-cubugu') : null; },
            hazirla: temelIsg,
            baslik: 'Dönem takibi',
            metin: `<p>Tekrar eğitimlerini belirli bir dönemde yapıyorsanız (ör. Eylül–Kasım) tarih aralığını seçin; <b>Eylül–Kasım</b> düğmesi bu yılın 1 Eylül–30 Kasım aralığını hazır seçer.</p>
              <p>Sonra <b>ilk / tekrar</b> ve <b>alanlar / almayanlar</b> süzgeçleriyle o dönemde kimlere eğitim verildiğini ve kimlerin kaldığını görebilirsiniz.</p>`
          },
          {
            hedef: () => [el('temelIsgOzet'), el('temelIsgDisaAktarBtn')],
            hazirla: temelIsg,
            baslik: 'Özet ve Excel',
            metin: `<p>Tablonun üstünde seçilen döneme göre kişi sayıları özetlenir. <b>Dışa Aktar</b> o an görünen listeyi Excel'e verir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'soru', ikon: '❓',
        baslik: 'Soru bankası',
        ozet: 'Hazır soru bankası, yeni soru, Excel, süzgeçler',
        adimlar: [
          {
            hedef: () => el('sekmeSorular') && el('sekmeSorular').parentElement,
            hazirla: sorular,
            baslik: 'Sınav Oluşturucu',
            metin: `<p>Üç bölümden oluşur: <b>Soru Bankası</b> (sorularınız), <b>Sınavlar</b> (soru bankasından hazırlanan sınav kağıtları) ve <b>Sonuçlar</b> (girilen puanlar).</p>`
          },
          {
            hedef: '#hazirSoruBankasiBtn',
            hazirla: sorular,
            baslik: 'Hazır soru bankası',
            metin: `<p>Uygulamayla gelen, konu ve zorluğa göre etiketlenmiş hazır İSG sorularını tek tıkla soru bankanıza ekler. Başlamak için en hızlı yol budur.</p>`
          },
          {
            hedef: () => Y.alan('hazirSoruBankasiKonuId'),
            hazirla: hazirAc, temizle: hazirKapat,
            baslik: 'Hangi konuya eklensin?',
            metin: `<p>Soruların bağlanacağı eğitim türünü seçip <b>Yükle</b>'ye basın. Mevcut sorularınız silinmez, yenileri üzerine eklenir.</p>`
          },
          {
            hedef: () => [el('soruKonuFiltre'), el('soruAltKonuFiltre'), el('soruZorlukFiltre'), el('soruAramaKutusu')],
            hazirla: sorular,
            baslik: 'Süzgeçler',
            metin: `<p>Soruları eğitim türüne, alt konuya, zorluğa ve metne göre süzebilirsiniz.</p>`
          },
          {
            hedef: () => [Y.alan('soruKonuId'), Y.alan('soruAltKonu'), Y.alan('soruZorluk'), Y.alan('soruMetni')].flat(),
            hazirla: soruAc, temizle: soruKapat,
            baslik: 'Yeni soru',
            metin: `<p><b>+ Yeni Soru</b> ile kendi sorunuzu ekleyin: eğitim türü, isteğe bağlı alt konu, zorluk ve soru metni.</p>`
          },
          {
            hedef: () => [Y.alan('secenekA'), Y.alan('secenekD'), Y.alan('dogruCevap')].flat(),
            hazirla: soruAc, temizle: soruKapat,
            baslik: 'Şıklar ve doğru cevap',
            metin: `<p>Dört şıkkı yazın ve doğru cevabı seçin. Açıklama alanı isteğe bağlıdır.</p>`
          },
          {
            hedef: () => [el('soruSablonIndirBtn'), el('soruIceAktarBtn'), el('soruDisaAktarBtn')],
            hazirla: sorular,
            baslik: 'Excel ile soru aktarma',
            metin: `<p>Çok sayıda soruyu Excel şablonuyla toplu yükleyebilir, soru bankanızı Excel'e alabilirsiniz.</p>`
          },
          {
            hedef: () => { const c = el('soruTumunuSecCheckbox'); return c ? c.closest('table') : null; },
            hazirla: sorular,
            baslik: 'Seçilenlerden sınav',
            metin: `<p>Tablodan soruları işaretlediğinizde <b>Seçilenlerden Sınav Oluştur</b> düğmesi çıkar; sınav formu bu sorular seçili olarak açılır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'sinav', ikon: '📝',
        baslik: 'Sınav hazırlama',
        ozet: 'Otomatik/manuel seçim, ön-son test, kağıt, cevap anahtarı, sonuçlar',
        adimlar: [
          {
            hedef: '#yeniSinavBtn',
            hazirla: sinavlar,
            baslik: '+ Yeni Sınav Oluştur',
            metin: `<p>Soru bankasından sınav kağıdı hazırlar.</p>`
          },
          {
            hedef: () => [Y.alan('sinavBaslik'), Y.alan('sinavKonuId'), el('sinavAltKonuKutulari'), el('sinavZorlukKutulari')].flat(),
            hazirla: sinavAc, temizle: sinavKapat,
            baslik: 'Başlık, konu, alt konu, zorluk',
            metin: `<p>Başlığı yazıp eğitim türünü seçin. Alt konu ve zorluk işaretlemek isteğe bağlıdır; hiçbiri işaretlenmezse hepsi dahil edilir.</p>`
          },
          {
            hedef: () => { const r = el('sinavYontemOtomatik'); return r ? r.closest('div') : null; },
            hazirla: sinavAc, temizle: sinavKapat,
            baslik: 'Otomatik veya manuel',
            metin: `<p><b>Otomatik</b>: sorular rastgele seçilir; <b>🔀 Soruları Getir</b> ile önce tam metinleriyle görürsünüz, beğenmediğiniz soruyu yanındaki <b>Alternatif</b> ile değiştirebilirsiniz.</p>
              <p><b>Manuel</b>: soruları listeden kendiniz tek tek işaretlersiniz.</p>`
          },
          {
            hedef: () => [Y.alan('sinavTarih'), Y.alan('sinavSoruSayisi'), el('sinavOnSonTestAlani')].flat().filter(e => e && e.offsetParent !== null),
            hazirla: sinavAc, temizle: sinavKapat,
            baslik: 'Tarih, soru sayısı, ön/son test',
            metin: `<p>Tarih isteğe bağlıdır; boş bırakılırsa kağıtta elle doldurulacak boşluk basılır.</p>
              <p>Otomatik yöntemde <b>Ön Test + Son Test</b> kutusu işaretlenirse soru sayısı kadar sorudan, birbirinden farklı iki sınav ("… - Ön Test" ve "… - Son Test") birlikte oluşturulur.</p>`
          },
          {
            hedef: () => [Y.alan('sinavGecmeNotu'), document.querySelector('#sinavForm .modal-eylemler')].flat(),
            hazirla: sinavAc, temizle: sinavKapat,
            baslik: 'Geçme notu ve oluştur',
            metin: `<p>Geçme notu sonuçlarda "Geçti / Kaldı" ayrımı için kullanılır. <b>Oluştur</b> ile sınav kaydedilir ve Sınavlar listesine eklenir.</p>`
          },
          {
            hedef: satir('sinavTabloGovde', '[data-kagit]'),
            hazirla: sinavlar,
            baslik: 'Sınav kağıdı ve cevap anahtarı',
            metin: `<p>Satırdaki <b>Sınav Kağıdı</b> yazdırılabilir kağıdı, <b>Cevap Anahtarı</b> doğru cevapları hazırlar. Ön/son test çiftlerinde <b>📄 Ön+Son Test Kağıdı</b> ikisini birlikte verir.</p>
              <p><b>Düzenle</b> ile sınavın sorularını sonradan değiştirebilirsiniz.</p>`
          },
          {
            hedef: satir('sinavTabloGovde', '[data-sonuc]'),
            hazirla: sinavlar,
            baslik: 'Sonuç girme',
            metin: `<p><b>Sonuçlar</b> düğmesi o sınavın sonuç penceresini açar; personeli seçip puanını girersiniz. Geçme notuna göre Geçti/Kaldı yazılır.</p>`
          },
          {
            hedef: '#sinavImzaListesiBtn',
            hazirla: sinavlar,
            baslik: 'İmza listesi',
            metin: `<p>Sınava katılanların elle dolduracağı boş satırlı bir imza listesi PDF'i hazırlar.</p>`
          },
          {
            hedef: () => [Y.alan('sinavImzaKonu'), Y.alan('sinavImzaBolum'), Y.alan('sinavImzaKisiSayisi')].flat(),
            hazirla: imzaAc, temizle: imzaKapat,
            baslik: 'Konu, bölüm, kişi sayısı',
            metin: `<p>Konuyu, isteğe bağlı bölümü ve katılımcı sayısını girin; o kadar boş satır basılır. Kayıt oluşturmaz.</p>`
          },
          {
            hedef: tablo('sonucTabloGovde'),
            hazirla: sonuclar,
            baslik: 'Sonuçlar sekmesi',
            metin: `<p>Tüm sınavların sonuçları burada bir arada listelenir; personel veya sınava göre arayıp Excel'e aktarabilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'materyal', ikon: '📚',
        baslik: 'Eğitim materyalleri',
        ozet: 'Toolbox, PDF, PPTX dosyalarını saklama ve açma',
        adimlar: [
          {
            hedef: '#materyalYukleBtn',
            hazirla: materyal,
            baslik: '+ Materyal Yükle',
            metin: `<p>Hazırladığınız Toolbox Talk, PDF, PowerPoint veya Word eğitim dosyalarını burada saklarsınız. Dosyayı bu alana sürükleyip bırakarak da yükleyebilirsiniz.</p>
              <p>Bu bölüm yalnızca dosya kütüphanesidir; eğitim kaydı veya sertifika oluşturmaz.</p>`
          },
          {
            hedef: satir('materyalTabloGovde', '[data-materyal-ac]'),
            hazirla: materyal,
            baslik: 'Açma ve indirme',
            metin: `<p><b>Aç</b> dosyayı indirmeden uygulama içinde gösterir; PowerPoint'lerde <b>⛶ Tam Ekran</b> ile sunum yapabilir, ←/→ ile slayt değiştirebilirsiniz. <b>İndir</b> dosyanın kendisini yeni sekmede açar/indirir.</p>`
          }
        ]
      }
    ]
  });
})();
