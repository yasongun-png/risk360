// KKD Takibi modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni Envanter / Zimmet / İhlal /
// Numune Denemesi / Malzeme" pencerelerini gösterir; bunlar adım değişince
// kapanır. Mevcut kaydı açan Düzenle pencereleri açılmaz, yalnızca satırdaki
// düğme gösterilir. Malzeme Talep'teki satır içi talep formuna dokunulmaz
// (yarım kalmış talep silinmesin diye "Temizle / Yeni" çağrılmaz).
// Sekme yalnızca seçili değilse değiştirilir.

(function () {
  const Y = rehberYardim;
  const kapat = ad => () => { if (typeof window[ad] === 'function') window[ad](); };
  const el = id => document.getElementById(id);
  const sekme = ad => () => {
    const b = document.querySelector(`.sekme-cubugu [data-sekme="${ad}"]`);
    if (b && b.classList.contains('sekme-seciliDegil') && typeof kkdGorunumDegistir === 'function') kkdGorunumDegistir(ad);
  };
  const mtSekme = ad => () => {
    sekme('malzeme')();
    const b = document.querySelector(`[data-mt-sekme="${ad}"]`);
    if (b && b.classList.contains('sekme-seciliDegil') && typeof mtGorunumDegistir === 'function') mtGorunumDegistir(ad);
  };
  const tablo = govdeId => () => el(govdeId) && el(govdeId).closest('table');
  const satir = (govdeId, sec) => () => Y.ilkSatirDugmesi(govdeId, sec) || tablo(govdeId)();
  const dugmeler = (...idler) => () => idler.map(el).filter(Boolean);
  const formAc = (ad, fn) => () => { sekme(ad)(); if (typeof window[fn] === 'function') window[fn](); };

  const envanterAc = formAc('envanter', 'envanterModalAc');
  const envanterKapat = kapat('envanterModalKapat');
  const zimmetAc = formAc('zimmet', 'zimmetModalAc');
  const zimmetKapat = kapat('zimmetModalKapat');
  const ihlalAc = formAc('ihlal', 'ihlalModalAc');
  const ihlalKapat = kapat('ihlalModalKapat');
  const numuneAc = formAc('numune', 'numuneModalAc');
  const numuneKapat = kapat('numuneModalKapat');
  const malzemeAc = () => { mtSekme('katalog')(); if (typeof malzemeModalAc === 'function') malzemeModalAc(); };
  const malzemeKapat = kapat('malzemeModalKapat');
  const talepBaslik = metin => () => {
    const b = Array.from(document.querySelectorAll('#talepForm .form-bolum-baslik')).find(x => x.textContent.includes(metin));
    return b || null;
  };

  rehberKaydet({
    modul: 'kkd',
    baslik: 'KKD Takibi',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Sekmeler, KKD kataloğu ve personel bağlantısı',
        adimlar: [
          {
            baslik: 'KKD Takibi modülüne hoş geldiniz',
            metin: `<p>Kişisel koruyucu donanımların stoku, personele zimmeti, kullanılmama ihlalleri, yeni ürün numune denemeleri ve İSG malzeme talepleri bu modülde tutulur.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => Array.from(document.querySelectorAll('.icerik > .sekme-cubugu [data-sekme]')),
            hazirla: sekme('envanter'),
            baslik: 'Sekmeler',
            metin: `<p><b>Envanter</b>: depodaki KKD çeşitleri ve stok. <b>Zimmet</b>: kime ne verildi, ne zaman değişecek. <b>İhlal Takibi</b>: KKD kullanmama tespitleri ve tutanaklar.</p>
              <p><b>Numune Değerlendirme</b>: yeni ürünün sahada denenmesi ve imzalı form. <b>Malzeme Talep</b>: satın alma için talep oluru. <b>Özet</b>: değişim, stok ve ihlal sayıları.</p>`
          },
          {
            hedef: () => Y.alan('envanterAd', 'envanterTur', 'envanterEnStandartlari'),
            hazirla: envanterAc, temizle: envanterKapat,
            baslik: 'Hazır KKD kataloğu',
            metin: `<p>Envanter, zimmet, ihlal ve numune formlarında <b>KKD Adı</b> yazarken hazır katalogdan öneri çıkar (ör. "Baret", "FFP2 toz maskesi").</p>
              <p>Katalogdan bir ad seçilince <b>KKD Türü</b> ve <b>EN standartları</b> kendiliğinden dolar (ör. baret → EN 397). Listede olmayan bir ad da yazılabilir.</p>`
          },
          {
            hedef: () => Y.alan('zimmetPersonelAdi', 'zimmetBolum', 'zimmetGorev'),
            hazirla: zimmetAc, temizle: zimmetKapat,
            baslik: 'Personel listesinden seçim',
            metin: `<p>Personel adları Personel modülünden önerilir. Listeden bir kişi seçilince zimmette bölüm ve görev, ihlalde sicil no ve çalıştığı bölüm, numunede bölüm kendiliğinden dolar.</p>
              <p>Bu yüzden önce Personel modülünün doldurulması işi kolaylaştırır.</p>`
          },
          {
            hedef: () => ['#dkmAcBtn', '#yoAcBtn'].map(s => document.querySelector(s)).filter(Boolean),
            hazirla: sekme('envanter'),
            baslik: 'Dokümanlar ve Yıllık Özet',
            metin: `<p><b>📁 Dokümanlar</b> bu modülün form, talimat ve prosedür dosyalarını, <b>📊 Yıllık Özet</b> seçilen yılın sayılarını gösterir.</p>`
          },
          {
            hedef: '#rhbAcBtn',
            baslik: 'Rehbere her zaman buradan dönebilirsiniz',
            metin: `<p>Diğer konular: envanter, zimmet, ihlal takibi, numune değerlendirme, malzeme talep, malzeme kataloğu ve özet.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'envanter', ikon: '📦',
        baslik: 'Envanter ve stok',
        ozet: 'KKD çeşitleri, stok ve minimum stok, Excel',
        adimlar: [
          {
            hedef: '#yeniEnvanterBtn',
            hazirla: sekme('envanter'),
            baslik: '+ Yeni Envanter',
            metin: `<p>Depoda tutulan her KKD çeşidi (ör. "Baret – beyaz", "Nitril eldiven 9 numara") bir envanter kaydıdır. KKD No kaydederken kendiliğinden verilir.</p>`
          },
          {
            hedef: () => Y.alan('envanterAd', 'envanterTur', 'envanterEnStandartlari'),
            hazirla: envanterAc, temizle: envanterKapat,
            baslik: 'Ad, tür ve EN standartları',
            metin: `<p><b>KKD Adı</b> ve <b>KKD Türü</b> zorunludur. EN standartları birden çoksa noktalı virgülle ayrılır (ör. EN 388; EN 374).</p>
              <p>EN standardı girilmeyen kayıtlar listede <b>(Eksik)</b> uyarısıyla ve Özet'te ayrı listede görünür.</p>`
          },
          {
            hedef: () => Y.alan('envanterMarka', 'envanterModel', 'envanterBeden'),
            hazirla: envanterAc, temizle: envanterKapat,
            baslik: 'Marka, model, beden',
            metin: `<p>Farklı beden veya model ayrı stok olarak izlenecekse ayrı envanter kaydı açın.</p>`
          },
          {
            hedef: () => Y.alan('envanterStok', 'envanterMinimumStok', 'envanterDegisimPeriyoduGun'),
            hazirla: envanterAc, temizle: envanterKapat,
            baslik: 'Stok ve minimum stok',
            metin: `<p>Stok, minimum stoka eşit veya altına düşünce listede kırmızı <b>Düşük Stok</b> rozeti çıkar ve kayıt Özet'teki "Minimum Stok Altındaki Envanter" listesine girer.</p>
              <p>Stok bu formdan güncellenir; zimmet vermek stoktan kendiliğinden düşmez. <b>Değişim Periyodu</b> ürünün kaç günde bir yenileneceğidir.</p>`
          },
          {
            hedef: () => Y.alan('envanterBolum', 'envanterLokasyon', 'envanterTedarikci', 'envanterSatinAlmaTarihi', 'envanterSonKullanmaTarihi', 'envanterDurum'),
            hazirla: envanterAc, temizle: envanterKapat,
            baslik: 'Yer, tedarikçi, tarihler, durum',
            metin: `<p>Bölüm, depo/lokasyon, tedarikçi, satın alma ve son kullanma tarihi bilgi amaçlıdır.</p>
              <p><b>Durum</b>: Aktif, Pasif, Stok Yok, İptal. İptal kayıtlar düşük stok uyarısı vermez. Rehber kaydetmez; pencere sonraki adımda kapanır.</p>`
          },
          {
            hedef: () => [el('envanterAramaKutusu'), el('envanterTurFiltre'), el('envanterDurumFiltre'), el('envanterSablonIndirBtn'), el('envanterIceAktarBtn'), el('envanterDisaAktarBtn')].filter(Boolean),
            hazirla: sekme('envanter'),
            baslik: 'Arama, süzgeç ve Excel',
            metin: `<p>Ad, no, marka veya bölüme göre arayabilir; türe ve duruma göre süzebilirsiniz.</p>
              <p>Toplu giriş için <b>Şablon İndir</b> ile boş Excel'i alıp doldurun, <b>İçe Aktar</b> ile yükleyin. <b>Dışa Aktar</b> tüm envanteri Excel'e verir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'zimmet', ikon: '🧤',
        baslik: 'Zimmet ve değişim takibi',
        ozet: 'Personele KKD verme, değişim tarihi, iade, zimmet tutanağı',
        adimlar: [
          {
            hedef: '#yeniZimmetBtn',
            hazirla: sekme('zimmet'),
            baslik: '+ Yeni Zimmet',
            metin: `<p>Bir personele verilen her KKD bir zimmet kaydıdır. Zimmet No kaydederken kendiliğinden verilir.</p>`
          },
          {
            hedef: () => Y.alan('zimmetPersonelAdi', 'zimmetKkdAdi', 'zimmetKkdTuru', 'zimmetEnStandartlari'),
            hazirla: zimmetAc, temizle: zimmetKapat,
            baslik: 'Personel ve KKD',
            metin: `<p><b>Personel</b> ve <b>KKD Adı</b> zorunludur. Personel listeden seçilirse bölüm ve görev, KKD katalogdan seçilirse tür ve EN standartları dolar.</p>`
          },
          {
            hedef: () => Y.alan('zimmetMarka', 'zimmetModel', 'zimmetBeden', 'zimmetAdet'),
            hazirla: zimmetAc, temizle: zimmetKapat,
            baslik: 'Marka, beden, adet',
            metin: `<p>Verilen ürünün marka/modeli, beden veya numarası ve adedi. Bu bilgiler zimmet tutanağına basılır.</p>`
          },
          {
            hedef: () => Y.alan('zimmetVerilisTarihi', 'zimmetDegisimPeriyoduGun', 'zimmetDegisimTarihi'),
            hazirla: zimmetAc, temizle: zimmetKapat,
            baslik: 'Veriliş ve değişim tarihi',
            metin: `<p><b>Veriliş Tarihi</b> zorunludur, bugünle gelir. Tür seçilince değişim periyodu türün varsayılanıyla dolar (ör. baret 1095, eldiven 90, solunum koruyucu 180 gün).</p>
              <p><b>Değişim Tarihi</b> boş bırakılırsa veriliş tarihi + periyot olarak hesaplanır.</p>`
          },
          {
            hedef: () => Y.alan('zimmetKondisyon', 'zimmetTeslimEden', 'zimmetTeslimAlanImza'),
            hazirla: zimmetAc, temizle: zimmetKapat,
            baslik: 'Kondisyon ve teslim bilgisi',
            metin: `<p>Kondisyon: Yeni, Kullanılabilir, Hasarlı, Hurda / Kullanılamaz. Teslim eden ve teslim alan onayı tutanağa yazılır. Rehber kaydetmez; pencere sonraki adımda kapanır.</p>`
          },
          {
            hedef: tablo('zimmetTabloGovde'),
            hazirla: sekme('zimmet'),
            baslik: 'Zimmet durumu kendiliğinden hesaplanır',
            metin: `<p>Değişim tarihi geçmişse <b>Değişim Süresi Geçti</b>, 30 gün içindeyse <b>Değişim Yaklaşıyor</b>, değilse <b>Aktif</b> görünür. İade Edildi, Kayıp, Hasarlı ve İptal kalıcı durumlardır.</p>
              <p>Üstteki durum süzgeciyle örneğin yalnızca değişimi geçenleri listeleyebilirsiniz.</p>`
          },
          {
            hedef: satir('zimmetTabloGovde', '[data-form]'),
            hazirla: sekme('zimmet'),
            baslik: 'Zimmet tutanağı ve iade',
            metin: `<p><b>Zimmet Tutanağı (Word)</b>, o personelin üzerindeki tüm açık zimmetleri tek tutanakta listeler; elle ekleme için boş satırlar da bırakır.</p>
              <p><b>İade Et</b> kaydı iade tarihiyle "İade Edildi" yapar (onay sorar). Satırda Düzenle ve Sil de bulunur.</p>`
          },
          {
            hedef: dugmeler('zimmetSablonIndirBtn', 'zimmetIceAktarBtn', 'zimmetDisaAktarBtn'),
            hazirla: sekme('zimmet'),
            baslik: 'Excel ile toplu zimmet',
            metin: `<p>Şablondaki sütunlar: Personel, Bölüm, KKD Adı, KKD Türü, Beden, Veriliş Tarihi, Adet. Değişim tarihi her satır için türün periyoduyla hesaplanır. <b>Dışa Aktar</b> tüm zimmetleri verir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ihlal', ikon: '⚠️',
        baslik: 'İhlal takibi',
        ozet: 'KKD kullanmama tespiti, tekrar takibi, tutanak',
        adimlar: [
          {
            hedef: '#yeniIhlalBtn',
            hazirla: sekme('ihlal'),
            baslik: '+ Yeni İhlal',
            metin: `<p>Sahada KKD kullanmayan, yanlış ya da eksik kullanan çalışan tespit edildiğinde kayıt açılır. İhlal No kaydederken verilir.</p>`
          },
          {
            hedef: () => Y.alan('ihlalTarih', 'ihlalSaat', 'ihlalAdSoyad', 'ihlalSicil', 'ihlalFirma'),
            hazirla: ihlalAc, temizle: ihlalKapat,
            baslik: 'Tarih ve çalışan',
            metin: `<p><b>Tarih</b> (bugünle gelir) ve <b>Çalışan Ad Soyad</b> zorunludur. Personel listeden seçilirse sicil no ve çalıştığı bölüm dolar. Yüklenici çalışanı için <b>Firma</b> alanına firmasını yazın.</p>`
          },
          {
            hedef: () => Y.alan('ihlalBolum', 'ihlalCalismaBolumu', 'ihlalKkd'),
            hazirla: ihlalAc, temizle: ihlalKapat,
            baslik: 'Yer ve KKD',
            metin: `<p><b>Bölüm / Lokasyon</b> tespitin yapıldığı yerdir; çalışanın kendi bölümü ayrı alandadır. Kullanılmayan veya uygunsuz kullanılan KKD katalogdan seçilebilir.</p>`
          },
          {
            hedef: () => Y.alan('ihlalIhlalTuru', 'ihlalIslem', 'ihlalTespitEden', 'ihlalAciklama'),
            hazirla: ihlalAc, temizle: ihlalKapat,
            baslik: 'İhlal türü ve uygulanan işlem',
            metin: `<p><b>İhlal Türü</b>, <b>Uygulanan İşlem</b> (sözlü/yazılı uyarı, tutanak, eğitim tekrarı, sahadan uzaklaştırma, amire bildirim) ve <b>Tespiti Yapan</b> zorunludur. Rehber kaydetmez; pencere sonraki adımda kapanır.</p>`
          },
          {
            hedef: () => [el('ihlalTekrarFiltre'), satir('ihlalTabloGovde', '[data-tutanak]')()].filter(Boolean),
            hazirla: sekme('ihlal'),
            baslik: 'Tekrar takibi ve tutanak',
            metin: `<p>Aynı sicil no (sicil yoksa aynı ad soyad) için daha önce ihlal varsa kayıt kendiliğinden <b>Tekrar: Evet</b> olur ve önceki ihlal tarihi yazılır. Süzgeçle yalnızca tekrar edenleri görebilirsiniz.</p>
              <p>Satırdaki <b>Tutanak</b>, ihlal tutanağını Word olarak indirir; tekrar ise tutanakta önceki ihlal tarihiyle belirtilir.</p>`
          },
          {
            hedef: dugmeler('ihlalSablonIndirBtn', 'ihlalIceAktarBtn', 'ihlalDisaAktarBtn'),
            hazirla: sekme('ihlal'),
            baslik: 'Excel ile toplu ihlal',
            metin: `<p>Eski ihlal listelerini şablonla içe aktarabilir, tüm ihlalleri tekrar bilgisiyle Excel'e alabilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'numune', ikon: '🧪',
        baslik: 'Numune değerlendirme',
        ozet: 'Yeni ürünün sahada denenmesi, kriterler, fotoğraf, imzalı form',
        adimlar: [
          {
            hedef: '#yeniNumuneBtn',
            hazirla: sekme('numune'),
            baslik: '+ Yeni Numune Denemesi',
            metin: `<p>Yeni bir KKD satın alınmadan önce bir çalışana sahada denetilir; sonunda çalışan ve İG uzmanı imzalı <b>Numune Değerlendirme Formu</b> çıkar.</p>`
          },
          {
            hedef: () => Y.alan('numuneKkdAdi', 'numuneKkdTuru', 'numuneMarka', 'numunePersonelAdi', 'numuneBolum'),
            hazirla: numuneAc, temizle: numuneKapat,
            baslik: 'Ürün ve deneyen personel',
            metin: `<p><b>KKD Adı</b> zorunludur. Deneyen personel listeden seçilirse bölümü dolar.</p>`
          },
          {
            hedef: () => Y.alan('numuneGonderenFirma', 'numuneIlgiliKisi', 'numuneIlgiliKisiTel', 'numuneDeneyBaslangic', 'numuneDeneyBitis'),
            hazirla: numuneAc, temizle: numuneKapat,
            baslik: 'Gönderen firma ve deney süresi',
            metin: `<p>Numuneyi gönderen tedarikçi, ilgili kişi ve telefonu. <b>Deney Başlangıç</b> zorunludur (bugünle gelir), bitiş isteğe bağlıdır.</p>`
          },
          {
            hedef: () => { const b = el('numuneKriterler'); return b ? [b.previousElementSibling, b] : null; },
            hazirla: numuneAc, temizle: numuneKapat,
            baslik: 'Değerlendirme kriterleri',
            metin: `<p>Beden uyumu, konfor, kullanım kolaylığı, görüş/işitme/hareketi kısıtlamama, diğer KKD'lerle uyum, saha koşulları, dayanıklılık, CE/standart/kılavuz ve temizlik kolaylığı için <b>Uygun / Uygun Değil</b> seçilip açıklama yazılır.</p>
              <p>Cevaplar Word formunda işaretli olarak basılır.</p>`
          },
          {
            hedef: () => Y.alan('numuneCalisanGorusu', 'numuneIsgDegerlendirmesi', 'numuneSonuc'),
            hazirla: numuneAc, temizle: numuneKapat,
            baslik: 'Görüşler ve sonuç',
            metin: `<p>Çalışanın görüşü, İG uzmanının değerlendirmesi ve <b>Sonuç</b>: Uygun, Şartlı Uygun veya Uygun Değil. Liste sonuca göre süzülebilir.</p>`
          },
          {
            hedef: () => [el('numuneFoto1CekBtn') && el('numuneFoto1CekBtn').closest('.form-satir-ikili'), el('numuneCalisanImzaBtn') && el('numuneCalisanImzaBtn').closest('.uc-imza-rol-satir'), el('numuneIsgImzaBtn') && el('numuneIsgImzaBtn').closest('.uc-imza-rol-satir')].filter(Boolean),
            hazirla: numuneAc, temizle: numuneKapat,
            baslik: 'Fotoğraflar ve imzalar',
            metin: `<p>Ürüne ait iki fotoğraf telefonla çekilebilir veya galeriden seçilebilir.</p>
              <p><b>Çalışan</b> ve <b>İG Uzmanı</b> imzası ekranda parmakla/fareyle atılır. İmza düğmeleri, kayıt bir kez kaydedildikten sonra Düzenle ile açıldığında etkin olur. Rehber kaydetmez; pencere sonraki adımda kapanır.</p>`
          },
          {
            hedef: () => [el('numuneFormAyarlariBtn'), Y.ilkSatirDugmesi('numuneTabloGovde', '[data-form]')].filter(Boolean),
            hazirla: sekme('numune'),
            baslik: 'Word formu ve Form Ayarları',
            metin: `<p>Satırdaki <b>Word</b>, numune değerlendirme formunu kriterler, fotoğraflar ve imzalarla indirir. Listedeki "İmzalar" sütunu hangi imzanın atıldığını gösterir.</p>
              <p><b>Form Ayarları</b>'nda girilen doküman no, sürüm tarihi, sürüm no ve sayfa sayısı; numune, zimmet ve ihlal Word belgelerinin üst bilgisine basılır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'talep', ikon: '📝',
        baslik: 'Malzeme talep oluru',
        ozet: 'Katalogdan malzeme seçme, talep metni, Word olur, takip',
        adimlar: [
          {
            hedef: () => document.querySelector('.sekme-cubugu [data-sekme="malzeme"]'),
            hazirla: mtSekme('yeniTalep'),
            baslik: 'Malzeme Talep sekmesi',
            metin: `<p>Satın alma birimine gönderilecek İSG malzeme talep olurları burada hazırlanır ve satın alma süreci boyunca takip edilir. Üstte toplam, bu yıl, açık ve geciken talep sayıları yazar.</p>`
          },
          {
            hedef: '#mtAyarlarBtn',
            hazirla: mtSekme('yeniTalep'),
            baslik: '⚙️ Ayarlar',
            metin: `<p>Müdürlük, hitap (ör. "GENEL MÜDÜRLÜK MAKAMI'NA"), imza yetkilisi, unvan ve paraf bir kez buraya girilir; her yeni talepte kendiliğinden gelir.</p>`
          },
          {
            hedef: () => Y.alan('tTarih', 'tAciliyet', 'tBelgeNo', 'tKonu', 'tBirim', 'tKullanimBolumu'),
            hazirla: mtSekme('yeniTalep'),
            baslik: 'Talep bilgileri',
            metin: `<p><b>Talep Tarihi</b> ve <b>Konu / Özü</b> zorunludur. <b>Belge No</b> boş bırakılırsa sıradaki numara verilir (ör. İSG.003); elle değiştirirseniz sonraki talepler o numaradan devam eder.</p>`
          },
          {
            hedef: () => { const b = talepBaslik('Malzeme Seçimi')(); return b ? [b, el('pickAramaKutusu'), el('malzemePicker'), el('secilenMalzemeler')] : null; },
            hazirla: mtSekme('yeniTalep'),
            baslik: 'Malzeme seçimi',
            metin: `<p>Katalogda arayıp malzemeye tıklayınca talebe eklenir; miktar, birim, renk, beden, numara, marka ve açıklama girilir.</p>
              <p>Bir malzeme için girilen değerler ve gerekçe kaydedince hatırlanır; aynı malzeme sonraki talepte seçilince kendiliğinden dolar. Malzeme açık başka bir talepte varsa uyarı verir.</p>`
          },
          {
            hedef: () => { const b = talepBaslik('Talep Metni')(); return b ? [b, ...Y.alan('tGerekce', 'tOzelGerekce'), el('metinOnerBtn'), ...Y.alan('tMetin')] : null; },
            hazirla: mtSekme('yeniTalep'),
            baslik: 'Talep metni',
            metin: `<p>Hazır gerekçelerden birini seçin ya da özel gerekçe yazın; <b>Talep Metnini Oluştur</b> seçilen malzemelerle resmi talep metnini yazar. Metin elle düzenlenebilir.</p>`
          },
          {
            hedef: () => { const b = talepBaslik('İmza')(); return b ? [b, ...Y.alan('tMudurluk', 'tHitap', 'tImzaYetkilisi', 'tUnvan', 'tDurum')] : null; },
            hazirla: mtSekme('yeniTalep'),
            baslik: 'Başlık, imza ve durum',
            metin: `<p>Ayarlardan gelen müdürlük, hitap ve imza bilgileri bu talep için değiştirilebilir. Sağdaki <b>Önizleme</b> olurun basılacak halini canlı gösterir.</p>`
          },
          {
            hedef: () => document.querySelector('#talepForm .modal-eylemler'),
            hazirla: mtSekme('yeniTalep'),
            baslik: 'Kaydet, Word, Yazdır',
            metin: `<p><b>Kaydet</b> talebi belge numarasıyla kaydeder. <b>Word İndir</b> ve <b>Yazdır</b> kayıtlı talep için çalışır. <b>Temizle / Yeni</b> formu boşaltıp yeni talebe başlar.</p>`
          },
          {
            hedef: () => [el('takipDurumFiltre'), el('gecikenlerFiltre') && el('gecikenlerFiltre').closest('label'), tablo('takipTabloGovde')()].filter(Boolean),
            hazirla: mtSekme('takip'),
            baslik: 'Olurlar takip listesi',
            metin: `<p>Her talebin durumu satırdaki listeden doğrudan değiştirilir: Olur Hazırlandı, İmzaya Gönderildi, Satın Almaya İletildi, Teklif Bekleniyor, Sipariş Verildi … Teslim Edildi.</p>
              <p><b>Sadece Gecikenler</b>: teslim edilmemiş, tamamlanmamış veya iptal edilmemiş, tarihi geçmiş talepler.</p>
              <p>Satırda: <b>Düzenle</b>, <b>Tekrarla</b> (aynı malzemelerle yeni talep), <b>Word</b>, <b>Yazdır</b>, <b>📎 Belge</b> (imzalı olurun taranmış halini ekleme) ve <b>Sil</b>.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'katalog', ikon: '📚',
        baslik: 'Malzeme kataloğu',
        ozet: 'Talep edilebilecek malzemeler, hazır KKD kataloğu',
        adimlar: [
          {
            hedef: '#kkdKatalogYukleBtn',
            hazirla: mtSekme('katalog'),
            baslik: 'KKD Kataloğunu Yükle',
            metin: `<p>Talep formunda seçilecek malzemeler bu katalogdan gelir. Bu düğme hazır KKD listesini standartlarıyla birlikte kataloğa ekler; zaten olanlar atlanır.</p>`
          },
          {
            hedef: () => Y.alan('mAd', 'mKod', 'mResmiAdi', 'mKategori', 'mAltKategori', 'mBirim', 'mVarsayilanMiktar'),
            hazirla: malzemeAc, temizle: malzemeKapat,
            baslik: '+ Yeni Malzeme',
            metin: `<p>Kendi malzemenizi ekleyin: ad, kod, olur metninde kullanılacak <b>resmî adı</b>, kategori, birim ve varsayılan miktar.</p>`
          },
          {
            hedef: () => Y.alan('mStandartlar', 'mTeknikOzellikler', 'mMarkaAlternatifleri', 'mAltKalemler', 'mAktifMi'),
            hazirla: malzemeAc, temizle: malzemeKapat,
            baslik: 'Standartlar ve teknik özellikler',
            metin: `<p>Standartlar, teknik özellikler, marka alternatifleri ve alt kalemler her satıra bir tane yazılır; talep metninde ve olurda kullanılır.</p>
              <p>Pasif yapılan malzeme talep formunda listelenmez. Rehber kaydetmez; pencere sonraki adımda kapanır.</p>`
          },
          {
            hedef: dugmeler('katalogSablonIndirBtn', 'katalogIceAktarBtn', 'katalogDisaAktarBtn'),
            hazirla: mtSekme('katalog'),
            baslik: 'Katalog Excel işlemleri',
            metin: `<p>Firmanın malzeme listesini şablonla toplu yükleyebilir, kataloğu Excel'e alabilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ozet', ikon: '📊',
        baslik: 'Özet',
        ozet: 'Değişim, stok ve ihlal istatistikleri',
        adimlar: [
          {
            hedef: () => el('ozetKutusu'),
            hazirla: sekme('ozet'),
            baslik: 'Özet sekmesi',
            metin: `<p>Envanter kalemi, aktif zimmet, değişim süresi geçen, bu ay ve toplam ihlal, tekrar eden ihlal sayıları.</p>
              <p>Altında: değişim süresi geçen ve 30 gün içinde değişecek zimmetler, minimum stok altındaki ve EN standardı eksik envanter, bölüme ve türe göre ihlaller, tekrar eden çalışanlar.</p>`
          },
          {
            hedef: () => document.querySelector('.sekme-cubugu [data-sekme="envanter"]'),
            hazirla: sekme('envanter'),
            baslik: 'Listeye dönüş',
            metin: `<p>Envanter sekmesine geri döndünüz. Rehbere sağ üstteki <b>📘 Nasıl Kullanılır</b> düğmesinden her zaman ulaşabilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
