// Yüklenici modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca boş "Yeni ..." formlarını (firma,
// personel, birden fazla personel, araç/ekipman, değerlendirme) açar; bunlar
// adım değişince / rehber kapanınca kapanır. Mevcut kaydı açan Düzenle,
// Sil, Pasif Yap, İSG Geçici Onay, Mükerrer Firmalar, içe aktarma ve PDF/Excel
// düğmeleri tıklanmaz, yalnızca gösterilir. Firma personeli sayfası (salt
// görüntüleme) ilk firma için açılır, adım bitince Firmalar'a dönülür.
// Sekme yalnızca seçili değilse değiştirilir.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => {
    const simdiki = typeof _ykGorunum !== 'undefined' ? _ykGorunum : '';
    if (simdiki !== ad && typeof gorunumDegistir === 'function') gorunumDegistir(ad);
  };
  const dugmeler = (...idler) => () => idler.map(el).filter(Boolean);
  const tablo = govdeId => () => el(govdeId) && el(govdeId).closest('table');
  const satirDugmeleri = (govdeId, secici) => () => {
    const ilk = Y.ilkSatirDugmesi(govdeId, secici);
    const tr = ilk && ilk.closest('tr');
    return tr ? Array.from(tr.querySelectorAll('td:last-child button')) : (tablo(govdeId)() || null);
  };
  const aracCubugu = bolumId => () => { const b = el(bolumId); return b && b.querySelector('.arac-cubugu'); };

  // Boş formlar
  const kisiFormAc = () => { sekme('kayitlar')(); if (typeof kisiModalAc === 'function') kisiModalAc(); };
  const firmaFormAc = () => { sekme('firmalar')(); if (typeof firmaModalAc === 'function') firmaModalAc(); };
  const aracFormAc = () => { sekme('araclar')(); if (typeof aracModalAc === 'function') aracModalAc(); };
  const degFormAc = () => { sekme('degerlendirme')(); if (typeof degerlendirmeModalAc === 'function') degerlendirmeModalAc(null); };
  const topluAc = () => { sekme('kayitlar')(); if (typeof topluKisiAc === 'function') topluKisiAc(); };
  const kisiKapat = () => { if (typeof kisiModalKapat === 'function') kisiModalKapat(); };
  const firmaKapat = () => { if (typeof firmaModalKapat === 'function') firmaModalKapat(); };
  const aracKapat = () => { if (typeof aracModalKapat === 'function') aracModalKapat(); };
  const degKapat = () => { if (typeof degerlendirmeModalKapat === 'function') degerlendirmeModalKapat(); };
  const topluKapat = () => { if (typeof topluKisiKapat === 'function') topluKisiKapat(); };

  // Firma personeli sayfası: listedeki ilk firma (yoksa Firmalar sekmesi).
  const fpAc = () => {
    const ilk = typeof yukleniciFirmalariTumunuGetir === 'function' ? yukleniciFirmalariTumunuGetir()[0] : null;
    if (ilk && typeof firmaPersonelSayfasiniAc === 'function') firmaPersonelSayfasiniAc(ilk.id);
    else sekme('firmalar')();
  };
  const fpKapat = () => { if (typeof _ykGorunum !== 'undefined' && _ykGorunum === 'firma-personel') gorunumDegistir('firmalar'); };

  rehberKaydet({
    modul: 'yuklenici',
    baslik: 'Yüklenici',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Sekmeler, çalışma sırası ve hızlı personel ekleme',
        adimlar: [
          {
            baslik: 'Yüklenici modülüne hoş geldiniz',
            metin: `<p>Bu modülde yüklenici (taşeron) firmaları, personelini ve araç / ekipmanlarını takip edersiniz. Uygulama her kişinin belgelerine bakıp <b>girişe uygun mu, değil mi</b> hesaplar ve İSG Onaylı Listeyi hazırlar.</p>
              <p>Önerilen sıra: <b>1)</b> Firmayı ekleyin → <b>2)</b> personelini ve belgelerini girin → <b>3)</b> araç / ekipmanlarını girin → <b>4)</b> Dashboard'dan eksikleri izleyin.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => document.querySelector('.sekme-cubugu'),
            hazirla: sekme('dashboard'),
            baslik: 'Sekmeler',
            metin: `<ul>
                <li><b>Dashboard</b>: girişe kapalı / süresi dolmak üzere olanlar ve İSG Onaylı Liste.</li>
                <li><b>Personel Kayıtları</b>: tüm personel ve araçlar tek listede; içe / dışa aktarma ve toplu işlemler.</li>
                <li><b>Yüklenici Firmalar</b>: firma kartları; firma adına tıklayınca o firmanın personeli.</li>
                <li><b>Yüklenici Değerlendirme</b>: yapılan iş için İSG uyum kontrol listesi ve puan.</li>
                <li><b>Araç / Ekipman</b>, <b>Ziyaretçiler</b>, <b>Özet</b>, <b>Detaylı Arama</b> ve <b>Dokümanlar</b>.</li>
              </ul>`
          },
          {
            hedef: dugmeler('hizliPersonelEkleBtn', 'hizliTopluPersonelBtn'),
            baslik: 'Hızlı personel ekleme',
            metin: `<p>Hangi sekmede olursanız olun bu iki düğme her zaman sağ üstte durur:</p>
              <p><b>+ Personel Ekle</b> tek kişilik formu, <b>+ Birden Fazla Personel</b> yan yana 5 kişilik formu açar (bkz. "Personel ekleme" konusu).</p>`
          },
          {
            baslik: 'Otomatik uyarılar',
            metin: `<p>Sayfa açıldığında (oturum başına bir kez) iki uyarı çıkabilir:</p>
              <ul>
                <li><b>Eksik evrak / Eğitim verilecek</b>: İSG Onaylı Listede "Eksik evrak" ya da "Eğitim Verilecek" görünen kişiler, nedenleriyle. Ana sayfada gösterildiyse burada tekrar çıkmaz.</li>
                <li><b>İlk Giriş — 1 hafta doldu</b>: İlk Giriş işaretli kalan kişiler için işaretin kaldırılıp kaldırılmayacağını sorar. Geçici görevlendirme başlangıcından 2 gün sonra İlk Giriş kendiliğinden kalkar.</li>
              </ul>
              <div class="rhb-ipucu">İSG geçici onay verilen kişiler İş Planım'a bir ay termini ile takip işi olarak eklenir.</div>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'dashboard', ikon: '📊',
        baslik: 'Dashboard ve İSG Onaylı Liste',
        ozet: 'Giriş engeli, yakında dolacak belgeler, onaylı liste PDF',
        adimlar: [
          {
            hedef: '#dashOnayliListeBtn',
            hazirla: sekme('dashboard'),
            baslik: 'İSG Onaylı Liste (Personel + Araç)',
            metin: `<p>Aktif personel ve araç / ekipmanları tek PDF olarak indirir. Güvenliğe / girişe verilecek liste budur.</p>
              <p>Personelde "Girebileceği Son Tarih" ve uygun değilse nedeni (eksik evrak, eğitim verilecek) yazar. İSG geçici onaylı kişiler "Uygun (İSG geçici onay)" görünür.</p>`
          },
          {
            hedef: () => (el('ykSonGuncellemeler') && el('ykSonGuncellemeler').style.display !== 'none') ? el('ykSonGuncellemeler') : null,
            hazirla: sekme('dashboard'),
            baslik: 'Son Güncellemeler',
            metin: `<p>Son eklenen / düzenlenen personel, araç ve firmalar en yeni en üstte listelenir; kimin ne zaman değiştirdiği görünür. Eski kayıtlar kutu içinde kaydırılarak görülür.</p>`
          },
          {
            hedef: () => document.querySelector('#bolum-dashboard .istatistik-grid'),
            hazirla: sekme('dashboard'),
            baslik: 'Özet kutular',
            metin: `<p><b>Toplam Personel</b> ve <b>Toplam Araç</b> (aktifler), <b>Tam Uygun</b> ve <b>Bugün Uygunsuz</b> (bugün girişi engelli) sayıları.</p>`
          },
          {
            hedef: () => [el('dashAramaKutusu'), el('dashKapsamFiltre'), el('dashYenileBtn')].filter(Boolean),
            hazirla: sekme('dashboard'),
            baslik: 'Aksiyon Merkezi filtresi',
            metin: `<p>Firma ya da personel adına göre arayın. Kapsam:</p>
              <ul>
                <li><b>Bugün Uygunsuz (Giriş Engeli)</b>: belgesi eksik ya da süresi geçmiş olanlar.</li>
                <li><b>30 Gün İçinde Düşecek</b>: belgesinin süresi yakında dolacaklar — önceden haber verin.</li>
                <li><b>Tam Uygun</b>: sorunsuz olanlar.</li>
              </ul>`
          },
          {
            hedef: tablo('dashAksiyonGovde'),
            hazirla: sekme('dashboard'),
            baslik: 'Aksiyon listesi',
            metin: `<p>Her satırda kişi / araç, durumu, <b>sebebi</b> (hangi belge), son tarih ve kalan gün yazar.</p>
              <p><b>Pasif Yap</b>: işten ayrılan ya da sahaya gelmeyen kişiyi listelerden ve sayılardan çıkarır (silmez; istenince Aktif Yap ile geri alınır).</p>`
          },
          {
            hedef: () => [tablo('dashFirmaGovde')(), tablo('dashBelgeGovde')()].filter(Boolean),
            hazirla: sekme('dashboard'),
            baslik: 'Firma ve belge bazlı sorunlar',
            metin: `<p><b>Firma Bazlı Sorun</b>: en çok kritik / uyarısı olan ilk 10 firma — firmayla görüşürken kullanın.</p>
              <p><b>Belge Bazlı Sorun</b>: hangi belgenin en çok eksik olduğunu gösterir (ör. Sağlık Raporu).</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'firmalar', ikon: '🏢',
        baslik: 'Yüklenici firmalar',
        ozet: 'Firma ekleme, tehlike sınıfı, sözleşmeler, firma personeli',
        adimlar: [
          {
            hedef: aracCubugu('bolum-firmalar'),
            hazirla: sekme('firmalar'),
            baslik: 'Firma araç çubuğu',
            metin: `<p><b>Arama</b> ve <b>sıralama</b> (en yeni, A-Z, Z-A…). Firma Adı sütun başlığına tıklayarak da A-Z / Z-A sıralanır.</p>
              <p><b>Şablon İndir / İçe Aktar</b>: firmaları Excel'den topluca ekler. <b>Dışa Aktar</b>: firma listesini Excel'e verir.</p>
              <p><b>Mükerrer Firmalar</b>: aynı firma iki kez eklendiyse kopyaların personelini, araçlarını ve evraklarını ana firmaya taşıyıp kopyayı siler.</p>`
          },
          {
            hedef: '#firmaAdi',
            hazirla: firmaFormAc,
            temizle: firmaKapat,
            baslik: 'Yeni firma: adı',
            metin: `<p><b>+ Firma Ekle</b> bu formu açar. Firma adı yazarken benzer bir firma zaten kayıtlıysa altında uyarı çıkar — mükerrer kayıt açmamak için kontrol edin.</p>`
          },
          {
            hedef: () => Y.alan('vergiNo', 'faaliyetAlani', 'yetkiliAdi', 'firmaTelefon', 'eposta', 'firmaRiskSeviyesi'),
            hazirla: firmaFormAc,
            temizle: firmaKapat,
            baslik: 'Firma bilgileri',
            metin: `<p>Vergi no, faaliyet alanı, yetkili, telefon ve e-posta. <b>Risk Seviyesi</b> (Düşük–Kritik) firmanın yaptığı işin riskini gösterir; listede renkli rozet olarak görünür.</p>`
          },
          {
            hedef: () => Y.alan('firmaTehlikeSinifi', 'firmaDurum', 'firmaYuksekteCalisma'),
            hazirla: firmaFormAc,
            temizle: firmaKapat,
            baslik: 'Tehlike sınıfı ve yüksekte çalışma',
            metin: `<p><b>İşyeri Tehlike Sınıfı</b> seçilirse bu firmanın tüm personeline otomatik uygulanır. Sağlık raporu ve Temel İSG eğitimi geçerlilik süreleri buna göre hesaplanır (Az: 5/3 yıl, Tehlikeli: 3/2 yıl, Çok Tehlikeli: 1/1 yıl).</p>
              <p><b>Yüksekte Çalışma Yapacak mı?</b> Evet ise firmanın personelinde Yüksekte Çalışma Eğitimi zorunlu (*) görünür.</p>`
          },
          {
            hedef: () => Y.alan('firmaIsgUzmaniSozlesme', 'firmaHekimSozlesme'),
            hazirla: firmaFormAc,
            temizle: firmaKapat,
            baslik: 'Sözleşmeler',
            metin: `<p>İş güvenliği uzmanı ve işyeri hekimi sözleşmeleri firma bazında bir kez <b>Var / Yok</b> olarak girilir. "Yok" olan firma listede <b>Uygun Değil</b> görünür ve personel eklerken uyarı çıkar.</p>`
          },
          {
            hedef: satirDugmeleri('firmaTabloGovde', '[data-duzenle]'),
            hazirla: sekme('firmalar'),
            baslik: 'Firma listesi',
            metin: `<p>Sütunlarda risk, durum, uygunluk (eksik sözleşmeler) ve <b>Son Değerlendirme</b> puanı görünür; puana tıklayınca o firmanın değerlendirmeleri açılır.</p>
              <p><b>Düzenle</b> firmayı açar. <b>Sil</b> firmayı ve <b>bağlı tüm personelini</b> siler — dikkatli kullanın.</p>
              <div class="rhb-ipucu">Firma adına tıklayınca yalnızca o firmanın personelini gösteren sayfa açılır (sonraki adım).</div>`
          },
          {
            hedef: () => el('fpOzet') && el('fpOzet').children.length ? [el('fpBaslik'), el('fpOzet')] : null,
            hazirla: fpAc,
            temizle: fpKapat,
            baslik: 'Firma personeli sayfası',
            metin: `<p>Firmanın tüm çalışanları (aktif + pasif) listelenir. Üstte toplam, aktif, pasif, <b>Girişe Uygun</b>, <b>Eksik Evrak</b> ve <b>Girişe Kapalı</b> sayıları görünür.</p>
              <p><b>← Firmalar</b> ile listeye dönülür.</p>`
          },
          {
            hedef: () => _ykGorunum === 'firma-personel' ? [el('fpAramaKutusu'), el('fpPasifFiltre'), el('fpMailEksikBtn'), el('fpYeniKisiBtn')].filter(Boolean) : null,
            hazirla: fpAc,
            temizle: fpKapat,
            baslik: 'Firmaya mail ve personel ekleme',
            metin: `<p><b>Mail için Eksiklikler</b>: kutucukla seçilenlerin (seçim yoksa listedeki tüm aktif personelin) eksik belgelerini maile yapıştırılacak metin olarak verir — firmaya tek mailde gönderin.</p>
              <p><b>+ Personel Ekle</b> burada firma önceden seçili gelir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'personel', ikon: '👷',
        baslik: 'Personel ekleme ve belgeler',
        ozet: 'Firma seçimi, tehlike sınıfı, zorunlu belgeler, canlı uygunluk',
        adimlar: [
          {
            hedef: () => [el('kisiFirmaAra'), el('kisiFirmaId')].filter(Boolean),
            hazirla: kisiFormAc,
            temizle: kisiKapat,
            baslik: 'Firma seçimi',
            metin: `<p>Önce firmayı seçin; üstteki kutuya yazarak listeyi daraltabilirsiniz. Firma listede yoksa önce <b>Yüklenici Firmalar</b>'dan ekleyin.</p>
              <p>Firmanın tehlike sınıfı varsa kişiye otomatik uygulanır; sözleşmesi eksikse uyarı görünür.</p>`
          },
          {
            hedef: () => Y.alan('adSoyad', 'kisiTelefon', 'kisiDurum'),
            hazirla: kisiFormAc,
            temizle: kisiKapat,
            baslik: 'Kişi bilgileri',
            metin: `<p>Ad soyad zorunludur. Personel numarası kayıtta otomatik verilir.</p>`
          },
          {
            hedef: () => Y.alan('kisiTehlikeSinifi', 'kisiPersonelTuru'),
            hazirla: kisiFormAc,
            temizle: kisiKapat,
            baslik: 'Tehlike sınıfı ve personel türü',
            metin: `<p><b>Tehlike Sınıfı</b> sağlık raporu ve Temel İSG eğitiminin geçerlilik süresini belirler (firmadan gelir, gerekirse değiştirilebilir).</p>
              <p><b>Personel Türü</b> "Operatör" seçilirse Psikoteknik, SRC, Operatörlük Belgesi ve Ehliyet satırları da çıkar.</p>`
          },
          {
            hedef: () => [el('kisiPasif'), el('kisiIlkGiris')].filter(Boolean).map(x => x.closest('label')),
            hazirla: kisiFormAc,
            temizle: kisiKapat,
            baslik: 'Pasif ve İlk Giriş',
            metin: `<p><b>Pasif</b>: işten ayrılan kişi; listelerden ve sayılardan çıkar ama kayıt silinmez.</p>
              <p><b>İlk Giriş (Eğitim Verilecek)</b>: işe yeni başlayan, henüz firma eğitimi verilmemiş kişi. Onaylı listede "Eğitim Verilecek" görünür; SGK, adli sicil, sağlık raporu gibi evrakı da eksikse eksiklerin adı yazılır (ör. "Eksik: Adli Sicil").</p>`
          },
          {
            hedef: '#kisiCanliDurum',
            hazirla: kisiFormAc,
            temizle: kisiKapat,
            baslik: 'Canlı uygunluk durumu',
            metin: `<p>Belgeleri girdikçe burada anında görünür:</p>
              <ul>
                <li>✓ <b>Girişe Uygun</b> — sorun yok.</li>
                <li>⚠ <b>Yakında Dolacak</b> — bir belgenin süresi 30 gün içinde doluyor.</li>
                <li>⛔ <b>Girişe Kapalı</b> — zorunlu belge eksik ya da süresi geçmiş (nedeni yazar).</li>
              </ul>`
          },
          {
            hedef: '#kisiBelgeListesi',
            hazirla: kisiFormAc,
            temizle: kisiKapat,
            baslik: 'Belgeler',
            metin: `<p><b>*</b> işaretli belgeler girişi etkiler:</p>
              <ul>
                <li><b>Var / Yok</b>: SGK işe giriş bildirgesi, KKD zimmet, adli sicil, MYK belgesi (Diploma varsa MYK aranmaz; ikisi birbirinin yerine geçer).</li>
                <li><b>Geçici Görevlendirme</b>: başlangıç – bitiş tarihi; bitiş geçince giriş kapanır.</li>
                <li><b>Sağlık Raporu</b> ve <b>Temel İSG Eğitimi</b>: yalnızca veriliş tarihi girilir; geçerlilik tehlike sınıfına göre otomatik hesaplanır.</li>
                <li><b>Firma Eğitimi</b>: veriliş tarihi, geçerlilik süresi (ay) ve eğitmen.</li>
              </ul>
              <div class="rhb-ipucu">Yüksekte Çalışma Eğitimi şimdilik bilgi amaçlıdır; uygunluğu etkilemez.</div>`
          },
          {
            hedef: '#kisiEkBelgeler',
            hazirla: kisiFormAc,
            temizle: kisiKapat,
            baslik: 'Ek belgeler / sertifikalar',
            metin: `<p>Kişinin sahip olduğu ek belgelere tıklayın (forklift, vinç, platform operatörü, kaynakçı, elektrik yetki, ilkyardım…). Listede olmayanı alttaki kutuya yazıp <b>+ Ekle</b> ile ekleyin.</p>
              <p>Seçilen belgeye belge tarihi ve geçerlilik bitişi girilebilir. Bu belgeler girişi etkilemez; listelerde kişinin adının altında 🎫 ile görünür.</p>`
          },
          {
            hedef: () => { const k = el('kisiForm'); return k && k.querySelector('.modal-eylemler'); },
            hazirla: kisiFormAc,
            temizle: kisiKapat,
            baslik: 'Mail için Eksiklikler ve Kaydet',
            metin: `<p><b>Mail için Eksiklikler</b>: formda o an eksik görünen belgeleri maile yapıştırılacak metin olarak verir — kaydetmeden de kullanılabilir.</p>
              <p><b>Kaydet</b> kişiyi listeye ekler.</p>`
          },
          {
            hedef: '#topluKisiSutunlar',
            hazirla: topluAc,
            temizle: topluKapat,
            baslik: 'Birden fazla personel',
            metin: `<p>5 kişilik form yan yana açılır; istediğiniz kadarını doldurun, boş bıraktıklarınız kaydedilmez. Her sütunda firma, kişi bilgileri, belgeler ve canlı uygunluk durumu vardır.</p>
              <p>Aynı firmadan birkaç kişi gelince hızlıca girmek için kullanın. Personel Kayıtları'nda kutucukla seçilen en fazla 5 kişi <b>✎ Seçilenleri Toplu Düzenle</b> ile aynı formda düzenlenir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kayitlar', ikon: '📋',
        baslik: 'Personel kayıtları ve toplu işlemler',
        ozet: 'Arama, içe / dışa aktarma, PDF, geçici onay, toplu pasif',
        adimlar: [
          {
            hedef: () => [el('kayitAramaKutusu'), el('kayitSiralama'), el('kayitPasifFiltre')].filter(Boolean),
            hazirla: sekme('kayitlar'),
            baslik: 'Arama ve filtre',
            metin: `<p>Personel ve araç / ekipmanlar burada tek listededir. Firma, ad ya da kimliğe göre arayın; aktif / pasif filtresi ve sıralama kullanın.</p>
              <div class="rhb-ipucu">Aramaya firma adı yazıp toplu işlem düğmelerine basarsanız işlem o firmanın listelenen tüm kayıtlarına uygulanır.</div>`
          },
          {
            hedef: dugmeler('kisiSablonIndirBtn', 'kisiIceAktarBtn', 'kisiBelgeliSablonBtn', 'kisiDetayliIceAktarBtn', 'kayitIceAktarBtn'),
            hazirla: sekme('kayitlar'),
            baslik: 'İçe aktarma',
            metin: `<ul>
                <li><b>Personel Şablonu İndir / Personel İçe Aktar</b>: ad, kimlik, firma, bölüm, görev, telefon. Firma önceden kayıtlı olmalıdır.</li>
                <li><b>Belgeli Şablon İndir / Belgeleriyle Birlikte İçe Aktar</b>: açılır listeli şablonla SGK, adli sicil, KKD, sağlık, Temel İSG, geçici görev, MYK ve firma eğitimi bilgileri tek dosyadan gelir.</li>
                <li><b>İçe Aktar (Diğer Uygulamadan)</b>: eski yüklenici uygulamasının Excel çıktısını aktarır.</li>
              </ul>`
          },
          {
            hedef: dugmeler('kisiDisaAktarBtn', 'kayitTumExcelBtn', 'kayitUygunExcelBtn', 'kayitUygunsuzExcelBtn', 'kayitDetayliExcelBtn', 'kayitPdfBtn'),
            hazirla: sekme('kayitlar'),
            baslik: 'Dışa aktarma ve PDF',
            metin: `<p>Excel çıktıları: personel listesi, tüm kayıtlar, yalnız tam uygunlar, yalnız uygun olmayanlar ve belge belge kriterli <b>Detaylı Excel</b>.</p>
              <p><b>İSG Onaylı Liste</b>: aktif personelin PDF listesi.</p>`
          },
          {
            hedef: dugmeler('kayitTopluDuzenleBtn', 'kayitMailEksikBtn', 'kayitTopluPasifBtn', 'kayitTopluAktifBtn', 'kayitSecilenSilBtn'),
            hazirla: sekme('kayitlar'),
            baslik: 'Toplu işlemler',
            metin: `<p>Satırlardaki kutucuklarla seçim yapın:</p>
              <ul>
                <li><b>✎ Seçilenleri Toplu Düzenle</b>: en fazla 5 kişiyi yan yana formda açar.</li>
                <li><b>Mail için Eksiklikler</b>: seçilenlerin eksiklerini firma firma gruplanmış tek metin olarak verir.</li>
                <li><b>⏸ Toplu Pasif / ▶ Toplu Aktif</b>: seçim yoksa aramayla listelenenlerin tümüne uygulanır; önce kaç kayıt ve hangi firmalar etkileneceği sorulur.</li>
                <li><b>Seçilenleri Sil</b>: işaretli kayıtları onay sorduktan sonra siler.</li>
              </ul>`
          },
          {
            hedef: satirDugmeleri('kayitTabloGovde', '[data-duzenle-kayit]'),
            hazirla: sekme('kayitlar'),
            baslik: 'Satır düğmeleri',
            metin: `<p><b>Uygun / Toplam</b> sütunu kişinin kaç belgesinin uygun olduğunu gösterir; satır rengi durumu belirtir.</p>
              <p><b>İSG Geçici Onay Ver</b>: eksik evrağı olsa da kişi İSG Onaylı Listede "Uygun (İSG geçici onay)" görünür. Kim, ne zaman verdi kayıt altına alınır (<b>geçmiş</b> bağlantısı); İş Planım'a bir ay sonrası için takip işi düşer.</p>
              <p><b>Pasif Yap</b>, <b>Düzenle</b>, <b>Mail</b> (tek kişinin eksikleri) ve <b>Sil</b>.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'araclar', ikon: '🚚',
        baslik: 'Araç / ekipman',
        ozet: 'PTM, ruhsat, trafik sigortası, TÜVTÜRK takibi',
        adimlar: [
          {
            hedef: aracCubugu('bolum-araclar'),
            hazirla: sekme('araclar'),
            baslik: 'Araç çubuğu',
            metin: `<p>Plaka / seri no ya da firmaya göre arayın. <b>Şablon İndir / İçe Aktar</b>: araçları Excel'den ekler; aynı firmada aynı plaka varsa yeni kayıt açılmaz, dolu alanlar güncellenir. <b>Dışa Aktar</b> ile alınan liste düzenlenip geri yüklenebilir.</p>
              <p><b>İSG Onaylı Liste</b>: araç / ekipmanların PDF listesi.</p>`
          },
          {
            hedef: () => [el('aracFirmaAra'), el('aracFirmaId')].concat(Y.alan('aracTur', 'aracKimlik')).filter(Boolean),
            hazirla: aracFormAc,
            temizle: aracKapat,
            baslik: 'Yeni araç / ekipman',
            metin: `<p><b>+ Araç / Ekipman Ekle</b> bu formu açar. Firmayı seçin, türü (Araç / Ekipman / Forklift) ve plaka ya da seri numarasını girin.</p>`
          },
          {
            hedef: () => Y.alan('aracPtmVar', 'aracPtmTarih', 'aracZmsTarih', 'aracZmsGecerlilik', 'aracTuvTarih', 'aracTuvGecerlilik'),
            hazirla: aracFormAc,
            temizle: aracKapat,
            baslik: 'Muayene ve sigorta',
            metin: `<p><b>Periyodik Teknik Muayene</b>, <b>Ruhsat</b>, <b>Zorunlu Trafik Sigortası</b> ve <b>TÜVTÜRK</b> bilgileri. Geçerlilik boş bırakılırsa tarih + 1 yıl otomatik hesaplanır. Tür <b>Forklift</b> ise yalnızca periyodik kontrol aranır.</p>`
          },
          {
            hedef: '#aracCanliDurum',
            hazirla: aracFormAc,
            temizle: aracKapat,
            baslik: 'Canlı durum',
            metin: `<p>Girilen bilgilere göre aracın uygun olup olmadığı ve hangi belgenin eksik ya da süresi geçmiş olduğu anında görünür. Listede her belge ayrı rozetle gösterilir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'degerlendirme', ikon: '⭐',
        baslik: 'Yüklenici değerlendirme',
        ozet: 'Yapılan iş için İSG uyum kontrol listesi ve A / B / C puanı',
        adimlar: [
          {
            hedef: aracCubugu('bolum-degerlendirme'),
            hazirla: sekme('degerlendirme'),
            baslik: 'Değerlendirme listesi',
            metin: `<p>Yüklenicinin belirli bir tarih aralığında yaptığı iş için İSG uyum değerlendirmesi yapılır. Firma, iş ya da değerlendirene göre arayın; firma filtresiyle tek firmanın geçmişini görün.</p>
              <p>Satırda <b>Yazdır</b> değerlendirmeyi çıktı olarak verir; <b>Düzenle</b> ve <b>Sil</b>.</p>`
          },
          {
            hedef: () => Y.alan('degFirma', 'degDegerlendiren', 'degBaslangic', 'degBitis', 'degIsTanimi', 'degLokasyon', 'degKazaSayisi', 'degRamakKalaSayisi'),
            hazirla: degFormAc,
            temizle: degKapat,
            baslik: 'İş bilgileri',
            metin: `<p>Firma, değerlendiren, iş başlangıç–bitiş tarihleri, yapılan iş, lokasyon ve bu işte yaşanan iş kazası / ramak kala sayıları.</p>`
          },
          {
            hedef: () => [tablo('degKriterGovde')(), el('degTumuUygunBtn')].filter(Boolean),
            hazirla: degFormAc,
            temizle: degKapat,
            baslik: 'Kontrol listesi',
            metin: `<p>Saha uygulamaları (KKD, yüksekte çalışma, çalışma izinleri, düzen, ekipman, elektrik, kimyasal, yangın) ve yönetim / iletişim maddeleri.</p>
              <p>Her madde: <b>Uygun</b> (2), <b>Kısmen</b> (1), <b>Uygun Değil</b> (0) ya da <b>Uygulanmaz</b> (puana girmez). Açıklamaya tespiti yazın. <b>Boşları "Uygun" yap</b> doldurulmamış maddeleri Uygun işaretler.</p>`
          },
          {
            hedef: '#degCanliPuan',
            hazirla: degFormAc,
            temizle: degKapat,
            baslik: 'Puan ve sınıf',
            metin: `<p>Puan = alınan puan / (değerlendirilen madde × 2) × 100.</p>
              <ul>
                <li><b>A (≥ 85)</b>: Uygun — çalışılabilir.</li>
                <li><b>B (70–84)</b>: İyileştirme gerekli.</li>
                <li><b>C (&lt; 70)</b>: Yetersiz.</li>
              </ul>
              <p>Son değerlendirme firma listesinde "Son Değerlendirme" sütununda görünür.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'diger', ikon: '🔎',
        baslik: 'Ziyaretçiler, özet, arama ve dokümanlar',
        ozet: 'Ziyaretçi defteri, genel özet, belge bazlı arama, doküman kütüphanesi',
        adimlar: [
          {
            hedef: '#ziyaretciForm',
            hazirla: sekme('ziyaretciler'),
            baslik: 'Ziyaretçiler',
            metin: `<p>Tesise gelen ziyaretçilerin ad soyadı, firması, ziyaret ettiği kişi ve tarihi kaydedilir; altta liste olarak görünür.</p>`
          },
          {
            hedef: '#ozetKutusu',
            hazirla: sekme('ozet'),
            baslik: 'Özet',
            metin: `<p>Toplam / aktif firma, personel, girişe uygun ve kapalı sayıları, uygunluk oranı, araç sayıları; risk seviyesine göre firma ve firmaya göre personel dağılımı.</p>
              <p>Altta <b>uygun olmayan firmalar, personel ve araçlar</b> nedenleriyle listelenir.</p>`
          },
          {
            hedef: () => [el('detayliAramaKutusu'), el('detayliBelgeFiltre')].filter(Boolean),
            hazirla: sekme('detayli-arama'),
            baslik: 'Detaylı Arama',
            metin: `<p>Firma, personel adı ya da plakaya göre arayın; isteğe bağlı olarak tek belge türüne daraltın (ör. yalnız Sağlık Raporu).</p>
              <p>Sonuçlar <b>belge bazlıdır</b>: bir kişinin birden fazla belgesi her biri ayrı satırda, tarihi ve geçerliliğiyle görünür.</p>`
          },
          {
            hedef: '#bolum-formlar',
            hazirla: sekme('formlar'),
            baslik: 'Dokümanlar',
            metin: `<p>Yüklenici ile ilgili prosedür, talimat, sözleşme ve formları burada saklayın; gerektiğinde buradan açıp indirebilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
