// Uygunsuzluk modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz ve mail göndermez: yalnızca boş "Yeni Kayıt"
// formunu ve ayar pencerelerini (mail metni, kapak metni, e-posta listesi)
// gösterir; bunlar adım değişince kapanır. Gerçek bir kaydı açan pencereler
// (Kaşe/İmza, Konu Taşı) açılmaz, yalnızca satırdaki düğme gösterilir.

(function () {
  const Y = rehberYardim;
  const kapat = ad => () => { if (typeof window[ad] === 'function') window[ad](); };
  const ipucu = m => `<div class="rhb-ipucu">💡 ${m}</div>`;
  const el = id => document.getElementById(id);
  const kayitlar = () => { if (el('sekmeKayitlar') && el('sekmeKayitlar').classList.contains('sekme-seciliDegil')) el('sekmeKayitlar').click(); };
  const ozet = () => { if (el('sekmeOzet') && el('sekmeOzet').classList.contains('sekme-seciliDegil')) el('sekmeOzet').click(); };
  const tablo = () => el('tabloGovde') && el('tabloGovde').closest('table');
  const satir = sec => Y.ilkSatirDugmesi('tabloGovde', sec) || tablo();
  const yeniForm = () => { kayitlar(); if (typeof kayitModalAc === 'function') kayitModalAc(null); };
  const formKapat = kapat('kayitModalKapat');
  // Formun içindeki bir bölüm başlığı ile sonraki öğeleri birlikte döndürür.
  const bolumBaslik = metin => Array.from(document.querySelectorAll('#kayitForm .form-bolum-baslik')).find(b => b.textContent.trim().startsWith(metin));
  const isg = typeof UYG_CEVRE_MODU === 'undefined' || !UYG_CEVRE_MODU;

  rehberKaydet({
    modul: 'uygunsuzluk',
    baslik: 'Uygunsuzluk',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'İSG/Çevre sekmeleri, konu defterleri, liste ve süzgeçler',
        adimlar: [
          {
            baslik: 'Uygunsuzluk modülüne hoş geldiniz',
            metin: `<p>Sahada, denetimde, kazada veya kurulda tespit edilen uygunsuzluklar ve bunlar için yapılacak <b>düzeltici/önleyici faaliyetler (DÖF)</b> burada takip edilir.</p>
              <p>Her kayıtta tanım, risk seviyesi, sorumlu, termin, öncesi/sonrası fotoğrafı ve kapanış bilgisi bulunur. Kayıt Word formu olarak alınabilir, sorumluya mail ile gönderilebilir.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: '#uygAlanSekmeleri',
            baslik: 'İSG ve Çevre',
            metin: `<p><b>🦺 İSG</b> ve <b>🌿 Çevre</b> uygunsuzlukları ayrı tutulur; her sekmenin kayıtları ve konu defterleri kendinedir.</p>
              <p>Çevre sekmesinde kaynak listesi çevreye göredir; harita ve Risk Değerlendirmesi'ne aktarma yalnızca İSG sekmesinde vardır.</p>`
          },
          {
            hedef: () => el('konuSecim') && el('konuSecim').closest('div[style*="border-radius"]'),
            hazirla: kayitlar,
            baslik: 'Konu / Defter',
            metin: `<p>Kayıtlar <b>konulara (defterlere)</b> ayrılabilir: ör. "Saha Kontrolü Uygunsuzlukları", "ÇSGB Denetimi 2026", "Yangın Denetimi".</p>
              <p>Bir konu seçildiğinde tablo, Excel, Word ve sunum çıktıları yalnızca o konunun kayıtlarıyla çalışır. "Saha Kontrolü Uygunsuzlukları" adlı bir konu varsa sayfa açılışta onu seçer.</p>`
          },
          {
            hedef: () => [el('aramaKutusu'), el('durumFiltre'), el('riskFiltre'), el('bolumFiltre')],
            hazirla: kayitlar,
            baslik: 'Arama ve süzgeçler',
            metin: `<p>Aksiyon no, tanım, bölüm veya sorumluya göre arayabilir; durum, risk seviyesi ve bölüme göre süzebilirsiniz.</p>
              <p><b>Gecikmiş</b>: termini geçmiş ama kapanmamış kayıtlardır; program bunu kendisi hesaplar.</p>`
          },
          {
            hedef: tablo,
            hazirla: kayitlar,
            baslik: 'Kayıt listesi',
            metin: `<p>Açık kayıtlar üstte, <b>en son eklenen en üstte</b>; kapalı ve iptal kayıtlar altta, <b>en son kapatılan en üstte</b> sıralanır.</p>
              <p>İşlemler sütunu kaydırmadan erişilsin diye en baştadır. Soldaki kutularla kayıt seçip yalnızca seçilenlerden sunum hazırlayabilirsiniz.</p>`
          },
          {
            hedef: () => [el('dkmAcBtn'), el('yoAcBtn'), document.querySelector('.dashboard-ust a[href="../harita/index.html"]')].filter(Boolean),
            baslik: 'Harita, Dokümanlar ve Yıllık Özet',
            metin: `<p><b>🗺️ Haritayı Aç</b>: uygunsuzlukları tesis haritası üzerinde görmek için.</p>
              <p><b>📁 Dokümanlar</b>: bu modüle ait form, talimat ve sunum dosyaları; uygulama içinde açılır.</p>
              <p><b>📊 Yıllık Özet</b>: seçilen yılın sayıları ve grafikleri; Yıllık Değerlendirme Raporu'na eklenir.</p>`
          },
          {
            hedef: '#rhbAcBtn',
            baslik: 'Rehbere her zaman buradan dönebilirsiniz',
            metin: `<p>Diğer konular: konu defterleri, yeni kayıt, kapatma ve onay, Word/PPTX çıktıları ve imza, mail ile bildirme, Excel ve diğer modüllere aktarım, özet.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'konu', ikon: '📁',
        baslik: 'Konu / defter yönetimi',
        ozet: 'Konu açmak, yeniden adlandırmak, silmek ve kaydı başka konuya taşımak',
        adimlar: [
          {
            hedef: '#konuSecim',
            hazirla: kayitlar,
            baslik: 'Konu seçimi',
            metin: `<p><b>Tüm Konular</b> seçiliyken bütün kayıtlar listelenir. Bir konu seçince yalnızca o konunun kayıtları görünür.</p>
              ${ipucu('Yeni kayıt, o an seçili olan konuya eklenir. "Tüm Konular" seçiliyken eklenen kayıt hiçbir konuya bağlanmaz.')}`
          },
          {
            hedef: () => [el('konuYeniBtn'), el('konuYenidenAdlandirBtn')],
            hazirla: kayitlar,
            baslik: 'Yeni konu ve yeniden adlandırma',
            metin: `<p><b>+ Yeni Konu</b> ile ad verip yeni bir defter açarsınız; açılan konu hemen seçili hâle gelir.</p>
              <p><b>Konuyu Yeniden Adlandır</b> seçili konunun adını değiştirir; kayıtlar yerinde kalır.</p>`
          },
          {
            hedef: '#konuSilBtn',
            hazirla: kayitlar,
            baslik: 'Konuyu silme',
            metin: `<p><b>🗑 Konuyu Sil</b>, seçili konuyu <b>ve içindeki tüm uygunsuzlukları</b> siler. Yanlışlıkla silinmesin diye önce uyarı çıkar, sonra konunun adını aynen yazmanız istenir.</p>`
          },
          {
            hedef: () => satir('[data-konu-tasi]'),
            hazirla: kayitlar,
            baslik: 'Kaydı başka konuya taşıma',
            metin: `<p>Satırdaki <b>📁 Konu Taşı</b> ile bir kaydı başka deftere taşıyabilirsiniz.</p>
              <p>Hiçbir konuya bağlı olmayan kayıtlarda bu düğme <b style="color:#d97706;">turuncu</b> görünür; böylece sahipsiz kayıtları kolayca fark edersiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'yeni', ikon: '➕',
        baslik: 'Yeni uygunsuzluk kaydı',
        ozet: 'Tanım, risk puanı, sorumlu, termin ve fotoğraflarla kayıt açmak',
        adimlar: [
          {
            hedef: '#yeniKayitBtn',
            hazirla: kayitlar,
            baslik: '1. "+ Yeni Kayıt"',
            metin: `<p>Önce kaydın gireceği konuyu seçin, sonra <b>+ Yeni Kayıt</b>'a basın. Boş kayıt formu açılır.</p>`
          },
          {
            hedef: () => Y.alan('baslik', 'aciklama'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '2. Uygunsuzluk tanımı',
            metin: `<p><b>Uygunsuzluk Tanımı</b> tek zorunlu alandır. Gördüğünüz durumu kısa ve net yazın (ör. "Kompresör kayış kasnağında koruyucu yok").</p>
              <p><b>Ek Açıklama</b>'ya ayrıntıları yazabilirsiniz.</p>`
          },
          {
            hedef: () => Y.alan('bolum', 'lokasyon'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '3. Tesis / birim ve lokasyon',
            metin: `<p><b>Aksiyon No</b> tesis/birim adının ilk üç harfinden ve sıra numarasından otomatik verilir; numaralar <b>her yıl 1'den</b> başlar.</p>
              <p><b>Lokasyon / Ekipman</b> uygunsuzluğun tam yerini gösterir (ör. "Kompresör odası, K-2").</p>`
          },
          {
            hedef: () => Y.alan('kaynakTuru', 'riskSeviyesi'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '4. Kaynak ve risk seviyesi',
            metin: `<p><b>Kaynak</b>: saha denetimi, iş kazası, ramak kala, yasal şart, risk değerlendirmesi, İSG kurulu, JSA veya manuel bildirim.</p>
              <p><b>Risk Seviyesi</b> Fine-Kinney düzeyleridir (Önemsiz → Tolerans Gösterilemez). Aşağıda puanlama yaparsanız seviye puandan gelir ve elle değiştirilemez.</p>`
          },
          {
            hedef: () => [bolumBaslik('Fine-Kinney'), el('fkO') && el('fkO').closest('.form-satir-ikili'), el('fkHesapKutusu')].filter(Boolean),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '5. Fine-Kinney puanlaması',
            metin: `<p>İsteğe bağlıdır. <b>Olasılık × Frekans × Şiddet</b> seçince risk puanı ve düzeyi hesaplanır, Risk Seviyesi'ne yazılır.</p>
              <p>Bu puanlar kayıt Risk Değerlendirmesi'ne aktarılırken de forma hazır gelir.</p>`
          },
          {
            hedef: () => [bolumBaslik('Kök Neden'), ...Y.alan('kokNeden', 'duzelticiFaaliyet')].filter(Boolean),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '6. Kök neden ve faaliyet önerisi',
            metin: `<p><b>Kök Neden</b>: uygunsuzluğun asıl sebebi (ör. "Bakım sonrası koruyucu takılmamış").</p>
              <p><b>Faaliyet Önerisi</b>: düzeltici/önleyici faaliyet (ör. "Koruyucu takılmalı, bakım talimatına kontrol maddesi eklenmelidir").</p>`
          },
          {
            hedef: () => Y.alan('sorumlu', 'atayan').concat([el('sorumluBolumButonlari')]).filter(Boolean),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '7. Sorumlu ve bildiren',
            metin: `<p><b>Sorumlu</b>'yu elle yazabilir ya da altındaki bölüm düğmelerinden seçebilirsiniz. <b>Atayan / Bildiren</b> kaydı açan kişidir.</p>
              <p>Bu iki ad Word formunun onay bölümünde "Tespit Eden" ve "Bölüm Sorumlusu" olarak yer alır.</p>`
          },
          {
            hedef: () => el('ilgiliKime') && el('ilgiliKime').closest('div[style*="dashed"]'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '8. İlgililer (mail adresleri)',
            metin: `<p>Yalnızca <b>✉️ Mail Gönder</b> için kullanılır. <b>Kime</b>, sorumlu adına göre e-posta listesinden kendiliğinden dolar; <b>Bilgi</b> için listeden işaretleyip ek adres yazabilirsiniz.</p>
              <p><b>📇 E-posta Listesini Yönet</b> ile pozisyon/kişi adlarını ve adreslerini bir kez girersiniz.</p>
              ${ipucu('Kime doldurulmazsa satırda Mail Gönder düğmesi çıkmaz.')}`
          },
          {
            hedef: () => Y.alan('bildirimTarihi', 'termin').concat([el('onayGerekliMi') && el('onayGerekliMi').closest('label')]).filter(Boolean),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '9. Bildirim tarihi ve termin',
            metin: `<p><b>Bildirim Tarihi</b> bugünle gelir; geriye dönük girebilirsiniz.</p>
              <p><b>Termin</b> girilirse, termin geçtiği hâlde kapanmayan kayıt <b>Gecikmiş</b> görünür ve Özet'te 7 gün kala uyarı listesine girer.</p>`
          },
          {
            hedef: () => { const b = bolumBaslik('Fotoğraflar'); const f = el('fotoOncesiDosya'); return [b, f && f.closest('.form-satir-ikili')].filter(Boolean); },
            hazirla: yeniForm, temizle: formKapat,
            baslik: '10. Öncesi / sonrası fotoğrafları',
            metin: `<p>Tespit anındaki <b>öncesi</b> ve düzeltme sonrası <b>sonrası</b> fotoğraflarını ekleyin. 4 çifte kadar fotoğraf eklenebilir.</p>
              <p>İlk çift listede küçük resim olarak görünür. Word formunda tüm çiftler "görsel kanıtlar" bölümünde öncesi/sonrası yan yana basılır.</p>`
          },
          {
            hedef: () => [bolumBaslik('Ek Bilgiler'), ...Y.alan('maliyet', 'satinAlmaDurumu', 'yasalSartlar', 'yasalDayanak')].filter(Boolean),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '11. Ek bilgiler ve yasal şartlar',
            metin: `<p>Maliyet ve satın alma durumu isteğe bağlıdır.</p>
              <p><b>İlgili Yasal Şartlar</b> listesinden Ctrl ile birden fazla mevzuat seçebilir, madde numarasını serbest alana yazabilirsiniz.</p>`
          },
          {
            hedef: () => document.querySelector('#kayitForm .modal-eylemler'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '12. Kaydet',
            metin: `<p><b>Kaydet</b> ile kayıt "Açık" durumda listeye eklenir ve aksiyon numarası verilir.</p>
              ${isg ? ipucu('Haritada konum eklemek için kaydı oluşturduktan sonra tekrar açın; formun sonundaki <b>📍 Haritada Konum Ekle</b> düğmesi çıkar.') : ''}`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kapanis', ikon: '✔️',
        baslik: 'Kapatma ve onay',
        ozet: 'Faaliyet tamamlanınca kaydı kapatmak; onaya göndermek',
        adimlar: [
          {
            hedef: () => satir('[data-duzenle]'),
            hazirla: kayitlar,
            baslik: '1. Kaydı açın: "Düzenle"',
            metin: `<p>Faaliyet tamamlandığında satırdaki <b>Düzenle</b> ile kaydı açın.</p>`
          },
          {
            hedef: () => Y.alan('durum', 'kapanisTarihi', 'kanitAciklamasi'),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '2. Durum, kapanış tarihi ve açıklaması',
            metin: `<p><b>Durum</b>: Açık → Devam Ediyor → Kapalı (gerekirse İptal).</p>
              <p>Kapatırken <b>Kapanış Tarihi</b>'ni ve <b>Kapanış Açıklaması</b>'nı (ne yapıldığı, kanıt) doldurun; <b>sonrası fotoğrafını</b> eklemeyi unutmayın.</p>`
          },
          {
            hedef: () => [el('durum'), el('onayGerekliMi') && el('onayGerekliMi').closest('label')].filter(Boolean),
            hazirla: yeniForm, temizle: formKapat,
            baslik: '3. Yönetici onayı',
            metin: `<p><b>Kapanış için yönetici onayı gereksin</b> işaretliyse (yeni kayıtta işaretli gelir), Durum'u <b>Kapalı</b> seçip kaydettiğinizde kayıt doğrudan kapanmaz, <b>Onay Bekliyor</b>'a geçer.</p>
              <p>Onay istemediğiniz kayıtlarda işareti kaldırın; o zaman Kapalı seçince kayıt hemen kapanır.</p>
              <p>Onay bekleyen kayıtta satırda <b>Onayla</b> ve <b>Reddet</b> düğmeleri çıkar:</p>
              <ul><li><b>Onayla</b>: onaylayanın adı sorulur, kayıt <b>Kapalı</b> olur</li>
              <li><b>Reddet</b>: red sebebi sorulur, kayıt <b>Devam Ediyor</b>'a döner</li></ul>`
          },
          {
            hedef: () => el('durumFiltre'),
            hazirla: kayitlar,
            baslik: 'Takip',
            metin: `<p>Durum süzgecinden <b>Gecikmiş</b> veya <b>Onay Bekliyor</b> seçerek bekleyen işleri listeleyebilirsiniz.</p>
              <p>Kapanan kayıtlar listenin altına iner, en son kapatılan üstte durur.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'cikti', ikon: '📄',
        baslik: 'Word, PPTX çıktıları ve imza',
        ozet: 'Uygunsuzluk formu, kaşe/imza, liste, kurul sunumu',
        adimlar: [
          {
            hedef: () => satir('[data-word]'),
            hazirla: kayitlar,
            baslik: 'Uygunsuzluk formu (Word)',
            metin: `<p>Satırdaki <b>Word</b>, kaydın uygunsuzluk/DÖF formunu indirir: firma logosu, doküman no, tanım, risk, faaliyet, öncesi/sonrası fotoğrafları, kaşe/imza bölümü ve kayıt haritada işaretliyse konum krokisi.</p>`
          },
          {
            hedef: () => satir('[data-imza]'),
            hazirla: kayitlar,
            baslik: 'Kaşe / İmza',
            metin: `<p><b>✍️ Kaşe/İmza</b> penceresinde <b>Bildiren</b> ve <b>Sorumlu</b> ekranda parmak veya fareyle imza atar. İmzalar Word formunun onay bölümüne basılır.</p>
              <p>En az bir imza atılmış kayıtta düğme <b style="color:#16a34a;">yeşil</b> görünür.</p>`
          },
          {
            hedef: () => [el('disaAktarBtn'), el('listeYazdirBtn'), el('wordRaporBtn')],
            hazirla: kayitlar,
            baslik: 'Liste çıktıları',
            metin: `<p>Üçü de tablonun <b>o anki konu, süzgeç ve aramasıyla</b> çalışır:</p>
              <ul><li><b>Dışa Aktar</b>: Excel listesi</li>
              <li><b>Listeyi Yazdır</b>: yazdırma / PDF</li>
              <li><b>Uygunsuzluklar Listesi (Word)</b>: kapak sayfalı, öncesi/sonrası fotoğraflı toplu rapor; açık ve kapalı kayıtlar ayrı bölümlerde</li></ul>`
          },
          {
            hedef: () => document.querySelector('#raporMetniKatmani .modal-kutu') || el('raporMetniBtn'),
            hazirla: () => { kayitlar(); if (typeof raporMetniModalAc === 'function') raporMetniModalAc(); },
            temizle: kapat('raporMetniModalKapat'),
            baslik: 'Rapor kapak metni',
            metin: `<p>Word listesinin ilk sayfasındaki <b>başlık</b> ve <b>giriş metni</b> burada bir kez yazılır; değiştirene kadar her raporda kullanılır.</p>`
          },
          {
            hedef: () => [el('kurulPptxBtn'), el('usTumunuSec')],
            hazirla: kayitlar,
            baslik: 'Kurul sunumu (PPTX)',
            metin: `<p><b>📊 Kurul Sunumu</b>, uygunsuzlukları İSG Kurulu sunumuna uygun slaytlara çevirir.</p>
              <p>Tablonun solundaki kutularla seçtiğiniz kayıtlar alınır; hiç seçim yapmazsanız listelenen kayıtların tamamı için onay istenir.</p>`
          },
          {
            hedef: '#formAyarlariBtn',
            hazirla: kayitlar,
            baslik: 'Form Ayarları',
            metin: `<p>Word formunun üst bilgisine basılacak <b>Doküman No, Sürüm Tarihi, Sürüm No ve Sayfa</b> bilgisi burada girilir (ör. F012 İSG).</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'mail', ikon: '✉️',
        baslik: 'Mail ile bildirme',
        ozet: 'Sorumluya kayıt maili, listeyi mail atma, mail metinleri',
        adimlar: [
          {
            baslik: 'Önce: e-posta ayarı',
            metin: `<p>Mail gönderimi için <b>Ayarlar</b> sayfasında EmailJS bilgilerinin girilip etkinleştirilmiş olması gerekir. Ayar yoksa mail düğmeleri bunu bildiren bir uyarı verir.</p>
              <p>Mailler EmailJS üzerinden gider; formlar mailin içine ek olarak değil, <b>indirme bağlantısı</b> olarak konur.</p>`
          },
          {
            hedef: () => document.querySelector('#ilgiliEpostaListesiKatmani .modal-kutu'),
            hazirla: () => { kayitlar(); if (typeof ilgiliEpostaListesiModalAc === 'function') ilgiliEpostaListesiModalAc(); },
            temizle: kapat('ilgiliEpostaListesiModalKapat'),
            baslik: 'İlgili e-posta listesi',
            metin: `<p>Her satıra <code>Ad; e-posta</code> yazın. Bir pozisyonun birden çok adresi varsa virgülle ayırın.</p>
              <p>Kayıt formunda Sorumlu'ya bu addan biri yazıldığında <b>Kime</b> kendiliğinden dolar.</p>
              ${ipucu('Bu pencere kayıt formundaki <b>📇 E-posta Listesini Yönet</b> düğmesiyle açılır.')}`
          },
          {
            hedef: () => document.querySelector('#mailMetniKatmani .modal-kutu'),
            hazirla: () => { kayitlar(); if (typeof mailMetniModalAc === 'function') mailMetniModalAc(); },
            temizle: kapat('mailMetniModalKapat'),
            baslik: 'Kayıt mailinin metni',
            metin: `<p><b>✉️ Mail Metni</b>: satırdaki Mail Gönder ile giden tüm maillerin gövdesi. Bir kez yazılır.</p>
              <p><code>{aksiyonNo}</code>, <code>{baslik}</code>, <code>{termin}</code> gibi yer tutucular her kayıtta o kaydın bilgisiyle değiştirilir.</p>`
          },
          {
            hedef: () => satir('[data-mail]'),
            hazirla: kayitlar,
            baslik: 'Satırdaki "✉️ Mail Gönder"',
            metin: `<p>Yalnızca <b>Kime</b> adresi girilmiş kayıtlarda görünür. Basınca kime gideceği yazan bir onay penceresi çıkar; onaylarsanız mail gönderilir.</p>
              <p>Mailde iki bağlantı olur: kaydın <b>Uygunsuzluk Formu</b> ve o anki <b>Uygunsuzluk Listesi</b> (Word).</p>`
          },
          {
            hedef: '#listeMailBtn',
            hazirla: kayitlar,
            baslik: '"✉️ Listeyi Mail Gönder"',
            metin: `<p>Tek bir kayıt yerine, tablodaki o anki konu/süzgeçle hazırlanan <b>Uygunsuzluk Listesi</b>'ni (Word) gönderir.</p>
              <p>Pencerede alıcıları listeden seçer, metni düzenlersiniz. Metin ve alıcılar bir sonraki gönderim için hatırlanır; <code>{toplam}</code>, <code>{acik}</code>, <code>{kapali}</code> yer tutucuları sayılarla dolar.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'aktarim', ikon: '🔗',
        baslik: 'Excel ve diğer modüllere aktarım',
        ozet: 'Excel\'den toplu kayıt, Riske Aktar, Plana Ekle, harita',
        adimlar: [
          {
            hedef: () => [el('sablonIndirBtn'), el('iceAktarBtn')],
            hazirla: kayitlar,
            baslik: 'Excel\'den toplu kayıt',
            metin: `<p><b>Şablon İndir</b> ile boş Excel'i alın; her satıra bir uygunsuzluk yazın. Uygunsuzluk Tanımı dolu olmalıdır.</p>
              <p><b>İçe Aktar (Excel)</b> ile yükleyin. Kayıtlar <b>o an seçili konuya</b> eklenir ve numaralanır; eski sistemden gelen kapalı kayıtların durumu ve kapanış tarihi korunur.</p>`
          },
          ...(isg ? [{
            hedef: () => satir('[data-riske-aktar]'),
            hazirla: kayitlar,
            baslik: '⚠ Riske Aktar',
            metin: `<p>Uygunsuzluğu <b>Risk Değerlendirmesi</b>'ne yeni bir risk satırı olarak aktarır. Yer, tehlike, kök neden, Fine-Kinney puanları, faaliyet, sorumlu, termin ve öncesi fotoğrafı forma hazır gelir.</p>
              <p>Aktarılan kayıtta düğme <b>⚠ Riskte: (risk no)</b> olarak görünür.</p>`
          }] : []),
          {
            hedef: () => satir('[data-plana-ekle]'),
            hazirla: kayitlar,
            baslik: '📝 Plana Ekle',
            metin: `<p>Kaydı kişisel <b>İş Planım</b>'a hatırlatma olarak ekler; bitiş tarihi kaydın termini olur. Planda olan kayıtta düğme <b>📝 Planımda</b> yazar.</p>`
          },
          ...(isg ? [{
            hedef: () => satir('a[href*="../harita/"]'),
            hazirla: kayitlar,
            baslik: '🗺️ Harita',
            metin: `<p>Kayıt haritada işaretli değilse <b>konum eklemek</b> için haritaya gider; işaretliyse haritada o noktayı gösterir. Konum, Word formunda kroki olarak da basılır.</p>`
          }] : [])
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ozet', ikon: '📊',
        baslik: 'Özet sekmesi',
        ozet: 'Sayılar, dağılımlar, yaklaşan terminler ve öncelikli kayıtlar',
        adimlar: [
          {
            hedef: () => el('ozetKutusu') && (el('ozetKutusu').querySelector('.istatistik-grid') || el('ozetKutusu')),
            hazirla: ozet,
            baslik: 'Özet kartları',
            metin: `<p>Seçili konuya göre toplam, açık, kapalı, gecikmiş, onay bekleyen ve <b>Esaslı Risk ve üstü</b> kayıt sayıları.</p>`
          },
          {
            hedef: () => el('ozetKutusu') && (el('ozetKutusu').querySelector('.modul-grid') || el('ozetKutusu')),
            hazirla: ozet,
            baslik: 'Dağılımlar',
            metin: `<p>Kayıtların bölüme, duruma, risk seviyesine ve sorumluya göre dağılımı. Hangi bölümde veya kimde iş biriktiğini gösterir.</p>`
          },
          {
            hedef: () => { const t = el('ozetKutusu') && el('ozetKutusu').querySelectorAll('table'); return t && t.length ? Array.from(t) : el('ozetKutusu'); },
            hazirla: ozet,
            baslik: 'Yaklaşan terminler ve öncelikli kayıtlar',
            metin: `<p><b>Önümüzdeki 7 gün içinde termini dolacaklar</b> ve risk seviyesine göre <b>en öncelikli açık kayıtlar</b>.</p>
              ${ipucu('Haftalık takipte bu iki tabloya bakıp sorumlulara Mail Gönder ile hatırlatma yapabilirsiniz.')}`
          }
        ]
      }
    ]
  });
})();
