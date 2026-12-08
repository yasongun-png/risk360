// Periyodik Kontrol modülü — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: açtığı formlar boş "Yeni ..." formlarıdır ve adım
// değişince kapanır. Uyarı (alert) çıkaran düğmelere rehber tıklamaz.

(function () {
  const Y = rehberYardim;
  const kapat = ad => () => { if (typeof window[ad] === 'function') window[ad](); };
  const ipucu = m => `<div class="rhb-ipucu">💡 ${m}</div>`;
  const el = id => document.getElementById(id);
  // Sekme zaten açıksa yeniden tıklamaz (hijyen tablosu büyük olabilir).
  const sekme = ad => {
    const b = document.querySelector(`.sekme-cubugu [data-sekme="${ad}"]`);
    if (b && b.classList.contains('sekme-seciliDegil')) b.click();
  };
  const ekipmanFormu = () => { sekme('ekipman'); if (typeof ekipmanModalAc === 'function') ekipmanModalAc(); };
  const kontrolFormu = () => { sekme('kontrol'); if (typeof kontrolModalAc === 'function') kontrolModalAc(); };
  const firmaListesi = () => { sekme('ekipman'); if (typeof periyodikFirmaListesiAc === 'function') periyodikFirmaListesiAc(); };
  const flKapat = () => { if (typeof _flModalKapat === 'function') _flModalKapat(); };
  const hjKapat = () => { if (typeof _hjModalKapat === 'function') _hjModalKapat(); };
  const raporVar = () => typeof hijyenRaporlariGetir === 'function' && hijyenRaporlariGetir().length > 0;
  const raporFormu = () => { sekme('hijyen'); if (typeof hijyenRaporModalAc === 'function') hijyenRaporModalAc(); };
  // Rapor yoksa ölçüm formu uyarı verir; o durumda form açılmaz, düğme gösterilir.
  const olcumFormu = () => { sekme('hijyen'); if (raporVar() && typeof hijyenOlcumModalAc === 'function') hijyenOlcumModalAc(); };
  const hjAcik = () => el('hjModalKatman') && el('hjModalKatman').classList.contains('acik');
  const hjAlan = (...ids) => hjAcik() ? Y.alan(...ids) : [el('hjYeniOlcumBtn')];
  const flKutu = () => el('flModalKutu') || (el('flModalKatman') && el('flModalKatman').querySelector('.modal-kutu'));
  const flParca = id => { const k = el(id); if (!k) return null; const b = k.previousElementSibling; return b && b.classList.contains('form-bolum-baslik') ? [b, k] : k; };

  rehberKaydet({
    modul: 'periyodik-kontrol',
    baslik: 'Periyodik Kontrol',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Sekmeler, ekipman listesi, durum renkleri ve üst düğmeler',
        adimlar: [
          {
            baslik: 'Periyodik Kontrol modülüne hoş geldiniz',
            metin: `<p>Bu modülde periyodik kontrole tabi iş ekipmanları ve muayene kayıtları tutulur:</p>
              <ul><li><b>Ekipmanlar</b>: basınçlı kap, vinç, forklift, elektrik/topraklama tesisatı, paratoner, iskele vb.</li>
              <li><b>Kontrol kayıtları</b>: muayene firmasının her raporu (tarih, rapor no, sonuç)</li>
              <li><b>İş hijyeni ölçümleri</b>: gürültü, toz, aydınlatma, titreşim, termal konfor vb. laboratuvar ölçümleri</li></ul>
              <p>Program kontrol tarihlerini kendisi hesaplar, süresi geçen ve yaklaşan ekipmanları renkle gösterir.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: '.sekme-cubugu',
            hazirla: () => sekme('ekipman'),
            baslik: 'Sekmeler',
            metin: `<ul><li><b>Ekipmanlar</b>: kontrole tabi ekipman envanteri</li>
              <li><b>Kontrol Kayıtları</b>: yapılan tüm muayeneler, en yeniden eskiye</li>
              <li><b>🔬 İş Hijyeni Ölçümleri</b>: ölçüm raporları ve sonuçları</li>
              <li><b>Özet</b>: süresi geçen, yaklaşan ve uygun olmayan ekipmanların toplu görünümü</li></ul>`
          },
          {
            hedef: () => el('ekipmanTabloGovde') && el('ekipmanTabloGovde').closest('table'),
            hazirla: () => sekme('ekipman'),
            baslik: 'Ekipman listesi',
            metin: `<p>Liste <b>sonraki kontrol tarihi en yakın olandan</b> başlayarak sıralanır; böylece önce yapılması gerekenler üstte görünür.</p>
              <p><b>Durum</b> sütunu kendiliğinden hesaplanır:</p>
              <ul><li><b>Süresi Geçti</b>: sonraki kontrol tarihi geçmiş</li>
              <li><b>Yaklaşıyor</b>: 30 gün içinde kontrol zamanı geliyor</li>
              <li><b>Uygun Değil</b>: son kontrolün sonucu "Uygun Değil" (tarih ne olursa olsun)</li>
              <li><b>Aktif</b>: süresi içinde ya da henüz kontrol tarihi girilmemiş</li>
              <li><b>Pasif / Bakımda / Hurda</b>: ekipman kaydında elle seçilen durum; bu ekipmanlar için uyarı verilmez</li></ul>`
          },
          {
            hedef: () => [el('ekipmanAramaKutusu'), el('kategoriFiltre'), el('ekipmanDurumFiltre')],
            hazirla: () => sekme('ekipman'),
            baslik: 'Arama ve süzgeçler',
            metin: `<p>Ekipman adı, ekipman no, demirbaş no veya bölüme göre arayabilirsiniz.</p>
              <p>Kategori ve durum süzgeçleriyle örneğin yalnızca <b>süresi geçen forkliftleri</b> listeleyebilirsiniz.</p>`
          },
          {
            hedef: () => [el('dkmAcBtn'), el('yoAcBtn')].filter(Boolean),
            baslik: 'Dokümanlar ve Yıllık Özet',
            metin: `<p><b>📁 Dokümanlar</b>: Muayene raporlarının PDF'leri, talimatlar ve sunumlar gibi bu modüle ait dosyaları saklar; uygulama içinde açılır.</p>
              <p><b>📊 Yıllık Özet</b>: Seçilen yılın kontrol ve ölçüm sayılarını verir; Yıllık Değerlendirme Raporu'na eklenir.</p>`
          },
          {
            hedef: '#rhbAcBtn',
            baslik: 'Rehbere her zaman buradan dönebilirsiniz',
            metin: `<p>Diğer konular: ekipman ekleme, Excel'den toplu aktarma, kontrol kaydı girme, süre takibi, kontrol firmasına liste ve iş hijyeni ölçümleri.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'ekipman', ikon: '🏗️',
        baslik: 'Ekipman ekleme',
        ozet: 'Kontrole tabi bir ekipmanı tek tek kaydetmek',
        adimlar: [
          {
            hedef: '#yeniEkipmanBtn',
            hazirla: () => sekme('ekipman'),
            baslik: '1. "+ Yeni Ekipman"',
            metin: `<p>Ekipmanlar sekmesinde <b>+ Yeni Ekipman</b> düğmesine basın. Boş ekipman formu açılır.</p>
              ${ipucu('Çok sayıda ekipmanınız varsa tek tek girmek yerine Excel\'den aktarabilirsiniz ("Excel\'den toplu ekipman aktarma" konusu).')}`
          },
          {
            hedef: () => Y.alan('ekAd', 'ekDemirbasNo'),
            hazirla: ekipmanFormu, temizle: kapat('ekipmanModalKapat'),
            baslik: '2. Ekipman adı ve demirbaş no',
            metin: `<p><b>Ekipman Adı</b> zorunludur (ör. "Hava Tankı 500 L", "Forklift 3 ton").</p>
              <p><b>Demirbaş No</b> işletmenin kendi numarasıdır; aramada da kullanılır.</p>`
          },
          {
            hedef: () => Y.alan('ekKategori', 'ekRiskSeviyesi'),
            hazirla: ekipmanFormu, temizle: kapat('ekipmanModalKapat'),
            baslik: '3. Kategori ve risk seviyesi',
            metin: `<p><b>Kategori</b>: basınçlı kaplar, kaldırma araçları, forkliftler, elektrik ve topraklama tesisatı, paratoner, yangın söndürme sistemleri, iskeleler vb.</p>
              <p>Kategori; listede süzgeç, Özet sekmesinde dağılım ve kontrol firması listesinde seçim için kullanılır.</p>
              <p><b>Risk Seviyesi</b> (Düşük–Kritik) ekipmanın önemini not etmek içindir.</p>`
          },
          {
            hedef: () => Y.alan('ekMarka', 'ekModel', 'ekSeriNo', 'ekImalYili'),
            hazirla: ekipmanFormu, temizle: kapat('ekipmanModalKapat'),
            baslik: '4. Marka, model, seri no, imal yılı',
            metin: `<p>Muayene raporundaki bilgilerle aynı yazılması, raporu ekipmanla eşleştirmeyi kolaylaştırır. Bu alanlar isteğe bağlıdır.</p>`
          },
          {
            hedef: () => Y.alan('ekBolum', 'ekLokasyon', 'ekSorumluPersonel'),
            hazirla: ekipmanFormu, temizle: kapat('ekipmanModalKapat'),
            baslik: '5. Bölüm, lokasyon, sorumlu',
            metin: `<p><b>Bölüm</b> zorunludur. <b>Ekipman No</b> bölüm adının ilk üç harfinden otomatik verilir: ör. "Bakım" bölümündeki ilk ekipman <b>BAK0001</b> olur.</p>
              <p><b>Lokasyon</b> ekipmanın tam yerini (ör. "Kompresör odası"), <b>Sorumlu Personel</b> ekipmandan sorumlu kişiyi gösterir.</p>`
          },
          {
            hedef: () => Y.alan('ekPeriyotAy', 'ekDurum'),
            hazirla: ekipmanFormu, temizle: kapat('ekipmanModalKapat'),
            baslik: '6. Kontrol periyodu ve durum',
            metin: `<p><b>Periyodik Kontrol Süresi (Ay)</b> varsayılan olarak <b>12 ay</b> gelir. Ekipmanın tabi olduğu mevzuata ve risk değerlendirmesine göre değiştirin (ör. basınçlı kap tanklarında 60 ay gibi).</p>
              <p><b>Durum</b>: Aktif / Pasif / Bakımda / Hurda. Pasif, bakımda veya hurda olan ekipman için süre uyarısı verilmez.</p>`
          },
          {
            hedef: () => Y.alan('ekSonKontrolTarihi', 'ekSonrakiKontrolTarihi'),
            hazirla: ekipmanFormu, temizle: kapat('ekipmanModalKapat'),
            baslik: '7. Son ve sonraki kontrol tarihi',
            metin: `<p>Ekipman daha önce muayene edildiyse <b>Son Kontrol Tarihi</b>'ni girin; <b>Sonraki Kontrol Tarihi</b> periyoda göre otomatik hesaplanır.</p>
              <p>Gerekirse sonraki tarihi elle değiştirebilirsiniz (ör. raporda farklı bir tarih yazıyorsa).</p>
              ${ipucu('Sonraki kontrollerde tarihleri elle değiştirmeniz gerekmez: kontrol kaydı girdiğinizde bu iki tarih en son kontrole göre kendiliğinden güncellenir.')}`
          },
          {
            hedef: () => document.querySelector('#ekipmanForm .modal-eylemler'),
            hazirla: ekipmanFormu, temizle: kapat('ekipmanModalKapat'),
            baslik: '8. Kaydet',
            metin: `<p><b>Kaydet</b> ile ekipman listeye eklenir. Ad veya bölüm boşsa alanın altında kırmızı uyarı çıkar.</p>
              <p>Kayıtlı bir ekipmanı değiştirmek için listede satırdaki <b>Düzenle</b> düğmesini kullanın.</p>`
          },
          {
            hedef: () => Y.ilkSatirDugmesi('ekipmanTabloGovde', 'td:last-child') || (el('ekipmanTabloGovde') && el('ekipmanTabloGovde').closest('table')),
            hazirla: () => sekme('ekipman'),
            baslik: 'Satırdaki düğmeler',
            metin: `<ul><li><b>Kontrol Ekle</b>: bu ekipman için yeni muayene kaydı (ekipman seçili gelir)</li>
              <li><b>Geçmiş</b>: ekipmanın tüm kontrol geçmişini PDF olarak indirir</li>
              <li><b>Düzenle</b>: ekipman bilgilerini değiştirir</li>
              <li><b>Sil</b>: ekipmanı ve tüm kontrol geçmişini siler (onay istenir; Çöp Kutusu'ndan geri alınabilir)</li></ul>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'excel', ikon: '📥',
        baslik: 'Excel\'den toplu ekipman aktarma',
        ozet: 'Şablonu indirip doldurmak, içe ve dışa aktarmak, form ayarları',
        adimlar: [
          {
            hedef: '#ekipmanSablonIndirBtn',
            hazirla: () => sekme('ekipman'),
            baslik: '1. Şablonu indirin',
            metin: `<p><b>Şablon İndir</b> boş bir Excel dosyası verir. Sütunlar: Ekipman Adı, Demirbaş No, Kategori, Marka, Model, Bölüm, Lokasyon, Periyot (Ay), Son Kontrol Tarihi.</p>
              <p>Her satıra bir ekipman yazın. <b>Ekipman Adı</b> ve <b>Bölüm</b> dolu olmalıdır; diğerleri boş kalabilir.</p>
              ${ipucu('Kategoriyi uygulamadaki listeyle aynı yazın (ör. "Forkliftler", "Basınçlı Kaplar"); farklı yazılırsa süzgeçte ayrı bir kategori olarak görünür. Boş kategori "Diğer", boş periyot 12 ay sayılır.')}`
          },
          {
            hedef: '#ekipmanIceAktarBtn',
            hazirla: () => sekme('ekipman'),
            baslik: '2. İçe aktarın',
            metin: `<p><b>İçe Aktar</b> ile doldurduğunuz dosyayı seçin. İşlem bitince kaç satırın eklendiği, hangi satırların neden eklenemediği bildirilir.</p>
              <p>Her ekipmana bölümüne göre ekipman no verilir; son kontrol tarihi varsa sonraki kontrol tarihi hesaplanır.</p>`
          },
          {
            hedef: '#ekipmanDisaAktarBtn',
            hazirla: () => sekme('ekipman'),
            baslik: '3. Dışa aktarın',
            metin: `<p><b>Dışa Aktar</b> tüm ekipman listesini, hesaplanan durumlarıyla birlikte Excel'e alır.</p>
              <p>Kontrol Kayıtları sekmesindeki <b>Dışa Aktar</b> da tüm muayene kayıtlarını Excel'e alır.</p>`
          },
          {
            hedef: () => document.querySelector('#formAyarlariKatmani .modal-kutu') || el('formAyarlariBtn'),
            hazirla: () => { sekme('ekipman'); if (typeof formAyarlariModalAc === 'function') formAyarlariModalAc('periyodik-kontrol', 'Periyodik Kontrol'); },
            temizle: () => { const k = el('formAyarlariKatmani'); if (k) k.classList.remove('acik'); },
            baslik: '4. Form Ayarları',
            metin: `<p><b>Form Ayarları</b>'nda modülün çıktılarında üst bilgiye basılacak <b>Doküman No, Sürüm Tarihi, Sürüm No ve Sayfa</b> bilgisi girilir (ör. F010 İSG).</p>
              <p>Bu numaralar Dokümantasyon modülündeki "Uygulama Formları" sekmesinde de görünür.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kontrol', ikon: '✅',
        baslik: 'Kontrol kaydı girme',
        ozet: 'Muayene raporunu işlemek; tarihlerin kendiliğinden güncellenmesi',
        adimlar: [
          {
            hedef: () => Y.ilkSatirDugmesi('ekipmanTabloGovde', '[data-kontrol-ekle]') || el('yeniKontrolBtn'),
            // Ekipman yoksa satır düğmesi olmaz; o zaman Kontrol Kayıtları sekmesindeki düğme gösterilir.
            hazirla: () => sekme(periyodikEkipmanTumunuGetir().length ? 'ekipman' : 'kontrol'),
            baslik: '1. Kontrol kaydını başlatın',
            metin: `<p>İki yol vardır:</p>
              <ul><li>Ekipmanlar listesinde satırdaki <b>Kontrol Ekle</b>: ekipman formda seçili gelir</li>
              <li><b>Kontrol Kayıtları</b> sekmesindeki <b>+ Yeni Kontrol Kaydı</b>: ekipmanı formda seçersiniz</li></ul>`
          },
          {
            hedef: () => Y.alan('koEkipmanId'),
            hazirla: kontrolFormu, temizle: kapat('kontrolModalKapat'),
            baslik: '2. Ekipman',
            metin: `<p>Raporun ait olduğu ekipmanı seçin; listede ekipman no ve adı birlikte yazar.</p>
              <p>Ekipman listede yoksa önce ekipmanı ekleyin.</p>`
          },
          {
            hedef: () => Y.alan('koKontrolTarihi', 'koKontrolTuru'),
            hazirla: kontrolFormu, temizle: kapat('kontrolModalKapat'),
            baslik: '3. Kontrol tarihi ve türü',
            metin: `<p><b>Kontrol Tarihi</b> zorunludur ve bugünün tarihiyle gelir; raporda yazan <b>muayene tarihini</b> girin.</p>
              <p><b>Tür</b>: Periyodik Kontrol, İlk Kontrol, Tekrar Kontrol veya Özel Muayene.</p>`
          },
          {
            hedef: () => Y.alan('koRaporNo', 'koSonuc'),
            hazirla: kontrolFormu, temizle: kapat('kontrolModalKapat'),
            baslik: '4. Rapor no ve sonuç',
            metin: `<p><b>Sonuç</b>: Uygun, Şartlı Uygun veya Uygun Değil.</p>
              <p><b>Uygun Değil</b> seçilirse ekipmanın durumu, kontrol tarihi ne olursa olsun <b>"Uygun Değil"</b> görünür. Eksikler giderilip yeniden yapılan kontrol "Uygun" girilince durum düzelir.</p>`
          },
          {
            hedef: () => Y.alan('koFirma', 'koUzman', 'koAciklama'),
            hazirla: kontrolFormu, temizle: kapat('kontrolModalKapat'),
            baslik: '5. Firma, uzman ve açıklama',
            metin: `<p><b>Kontrol Firması</b> zorunludur; <b>Kontrol Uzmanı</b> raporu imzalayan mühendis/teknikerdir.</p>
              <p><b>Açıklama</b>ya rapordaki eksiklikleri ve önerileri yazın; şartlı uygun ve uygun olmayan sonuçlarda özellikle önemlidir.</p>`
          },
          {
            hedef: () => Y.alan('koBelgeDosya'),
            hazirla: kontrolFormu, temizle: kapat('kontrolModalKapat'),
            baslik: '6. Rapor görseli',
            metin: `<p>Raporun veya sertifikanın fotoğrafını ekleyebilirsiniz (görsel dosyası).</p>
              ${ipucu('Raporun PDF\'ini saklamak için üstteki 📁 Dokümanlar düğmesini kullanın.')}`
          },
          {
            hedef: () => document.querySelector('#kontrolForm .modal-eylemler'),
            hazirla: kontrolFormu, temizle: kapat('kontrolModalKapat'),
            baslik: '7. Kaydet: tarihler kendiliğinden güncellenir',
            metin: `<p><b>Kaydet</b>'e bastığınızda ekipmanın <b>son kontrol tarihi</b> en son kontrolün tarihi olur, <b>sonraki kontrol tarihi</b> de ekipmanın periyoduna göre yeniden hesaplanır.</p>
              <p>Eski bir raporu geçmiş kaydı olarak girerseniz, daha yeni bir kontrol varsa tarihler o yeni kontrole göre kalır.</p>`
          },
          {
            hedef: () => [el('kontrolAramaKutusu'), el('sonucFiltre'), el('kontrolDisaAktarBtn')],
            hazirla: () => sekme('kontrol'),
            baslik: 'Kontrol kayıtları listesi',
            metin: `<p>Tüm muayeneler burada en yeniden eskiye listelenir. Ekipman adı, rapor no veya firmaya göre arayabilir, sonuca göre süzebilirsiniz (ör. yalnızca "Uygun Değil" olanlar).</p>
              <p>Satırdaki <b>Düzenle / Sil</b> ile kaydı değiştirebilirsiniz; bir kontrol silinince ekipmanın tarihleri, varsa kalan en son kontrole göre yeniden hesaplanır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'takip', ikon: '⏰',
        baslik: 'Süre takibi ve özet',
        ozet: 'Süresi geçen ve yaklaşan kontrolleri bulmak, ekipman geçmişi',
        adimlar: [
          {
            hedef: '#ekipmanDurumFiltre',
            hazirla: () => sekme('ekipman'),
            baslik: 'Durum süzgeci',
            metin: `<p>Takip için en hızlı yol: <b>Süresi Geçti</b> veya <b>Yaklaşıyor</b> seçin. Yaklaşıyor, sonraki kontrol tarihinin <b>30 gün içinde</b> olduğu anlamına gelir.</p>
              <p><b>Uygun Değil</b> seçerseniz son muayenesinde uygun bulunmayan ekipmanlar listelenir.</p>`
          },
          {
            hedef: () => Y.ilkSatirDugmesi('ekipmanTabloGovde', '[data-gecmis]') || (el('ekipmanTabloGovde') && el('ekipmanTabloGovde').closest('table')),
            hazirla: () => sekme('ekipman'),
            baslik: 'Ekipman geçmişi',
            metin: `<p>Satırdaki <b>Geçmiş</b> düğmesi, ekipmanın bilgilerini ve yapılmış tüm kontrollerini tek bir PDF'te verir. Denetimde bir ekipmanın muayene geçmişini göstermek için kullanılır.</p>`
          },
          {
            hedef: () => el('periyodikOzetKutusu') && el('periyodikOzetKutusu').querySelector('.istatistik-grid') || el('periyodikOzetKutusu'),
            hazirla: () => sekme('ozet'),
            baslik: 'Özet sekmesi',
            metin: `<p>Toplam ekipman, süresi geçen, 30 gün içinde yaklaşan ve uygun olmayan ekipman sayıları.</p>`
          },
          {
            hedef: () => el('periyodikOzetKutusu') && el('periyodikOzetKutusu').querySelector('.modul-grid') || el('periyodikOzetKutusu'),
            hazirla: () => sekme('ozet'),
            baslik: 'Özet listeleri',
            metin: `<p>Süresi geçen ekipmanlar (sonraki kontrol tarihiyle), "Uygun Değil" sonuçlu ekipmanlar ve ekipmanların kategori ve bölüm dağılımı.</p>
              ${ipucu('Ayın başında Özet sekmesine bakıp süresi geçenler için Kontrol Firması Listesi hazırlamak pratik bir takip yöntemidir.')}`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'firma', ikon: '📋',
        baslik: 'Kontrol firmasına ekipman listesi',
        ozet: 'Muayene firmasından teklif almak için süzülmüş liste',
        adimlar: [
          {
            hedef: '#pkFirmaListeBtn',
            hazirla: () => sekme('ekipman'),
            baslik: '1. "📋 Kontrol Firması Listesi"',
            metin: `<p>Muayene firmasından <b>teklif</b> veya <b>iş emri</b> istemek için hangi ekipmanların kontrol edileceğini gösteren bir liste hazırlar.</p>`
          },
          {
            hedef: () => [flParca('flKat'), flParca('flBol'), flParca('flDur')].flat().filter(Boolean),
            hazirla: firmaListesi, temizle: flKapat,
            baslik: '2. Kategori, bölüm, durum',
            metin: `<p>Listeye girecek ekipmanları işaretleyerek seçin; hiç işaretlemediğiniz grup "tümü" sayılır.</p>
              <p>Ör. yalnızca <b>Basınçlı Kaplar</b> + <b>Süresi Geçti</b> ve <b>Yaklaşıyor</b>. Pasif ve hurda ekipmanlar listeye girmez.</p>`
          },
          {
            hedef: () => { const t = el('flSonTarih'); return t ? t.closest('div[style*="grid"]') || t : null; },
            hazirla: firmaListesi, temizle: flKapat,
            baslik: '3. Tarih ve liste başlığı',
            metin: `<p><b>Sonraki kontrolü şu tarihe kadar olanlar</b>: ör. önümüzdeki 3 ayda kontrolü gelecek ekipmanlar için <b>"3 ay içinde"</b> bağlantısına basın.</p>
              <p>Liste başlığını değiştirebilirsiniz.</p>`
          },
          {
            hedef: () => { const n = el('flNot'); const e = el('flEkKolon'); return [n, n && n.previousElementSibling, e && e.closest('label')].filter(Boolean); },
            hazirla: firmaListesi, temizle: flKapat,
            baslik: '4. Firmaya not ve ek sütunlar',
            metin: `<p>Not listenin üstüne yazılır (ör. "Aşağıdaki ekipmanların periyodik kontrolleri için teklifinizi rica ederiz.").</p>
              <p>İsterseniz son kontrol firması, son rapor no ve durum sütunlarını da ekleyin.</p>`
          },
          {
            hedef: () => { const y = el('flYazdir'); return y ? [el('flSayi'), y.parentElement] : null; },
            hazirla: firmaListesi, temizle: flKapat,
            baslik: '5. Yazdır / PDF veya Excel',
            metin: `<p>Üstte kaç ekipmanın listeleneceği görünür. <b>Yazdır / PDF</b> firma adı ve liste tarihiyle çıktı verir; <b>Excel</b> düzenlenebilir dosya indirir.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'hijyen', ikon: '🔬',
        baslik: 'İş hijyeni ölçümleri',
        ozet: 'Laboratuvar raporunu ve ölçüm sonuçlarını girmek, uygun olmayanları bulmak',
        adimlar: [
          {
            hedef: '.sekme-cubugu [data-sekme="hijyen"]',
            hazirla: () => sekme('hijyen'),
            baslik: 'İş Hijyeni Ölçümleri sekmesi',
            metin: `<p>Gürültü, toz, aydınlatma, titreşim, termal konfor, gaz ve kimyasal maruziyet ölçümleri burada tutulur.</p>
              <p>Yapı iki katmanlıdır: önce laboratuvarın <b>ölçüm raporu</b>, sonra o rapora bağlı tek tek <b>ölçüm sonuçları</b>.</p>`
          },
          {
            hedef: '#hjRaporlar',
            hazirla: () => sekme('hijyen'),
            baslik: 'Rapor kartları',
            metin: `<p>Her rapor bir kartta görünür: laboratuvar, rapor no, ölçüm tarihi, <b>sonraki ölçüm tarihi</b>, ölçüm sayısı ve uygun olmayanların sayısı.</p>
              <p>Kart rozeti: <b>Geçerli</b>, <b>Ölçüm zamanı yaklaşıyor</b> (1 ay kala), <b>Ölçüm süresi geçti</b> veya daha yeni rapor girildiyse <b>Yenilendi</b>.</p>
              <p>Bir karta tıklayınca aşağıdaki tablo yalnızca o raporun ölçümlerini gösterir.</p>`
          },
          {
            hedef: '#hjYeniRaporBtn',
            hazirla: () => sekme('hijyen'),
            baslik: '1. "+ Yeni Ölçüm Raporu"',
            metin: `<p>Ölçüm girmeden önce laboratuvar raporunu ekleyin.</p>`
          },
          {
            hedef: () => Y.alan('hjrlaboratuvar', 'hjrraporNo', 'hjryeterlikBelgeNo', 'hjrraporTarihi'),
            hazirla: raporFormu, temizle: hjKapat,
            baslik: '2. Laboratuvar ve rapor bilgileri',
            metin: `<p><b>Laboratuvar</b> zorunludur. Rapor no, laboratuvarın ÇSGB yeterlik belge no'su ve rapor tarihi rapordan aynen yazılır.</p>`
          },
          {
            hedef: () => Y.alan('hjrolcumBaslangic', 'hjrolcumBitis', 'hjrperiyotAy', 'hjrsonrakiOlcumTarihi'),
            hazirla: raporFormu, temizle: hjKapat,
            baslik: '3. Ölçüm tarihleri ve periyot',
            metin: `<p><b>Ölçüm Başlangıç</b> zorunludur. Ölçüm birkaç gün sürdüyse bitiş tarihini de girin.</p>
              <p><b>Tekrar Periyodu</b> varsayılan 12 aydır; <b>Sonraki Ölçüm Tarihi</b> boş bırakılırsa bitiş (yoksa başlangıç) tarihine periyot eklenerek hesaplanır.</p>`
          },
          {
            hedef: () => { const c = document.querySelector('.hjr-param'); const g = c && c.closest('div[style*="grid"]'); return g ? [g.previousElementSibling, g] : null; },
            hazirla: raporFormu, temizle: hjKapat,
            baslik: '4. Ölçülen parametreler',
            metin: `<p>Raporda hangi ölçümler varsa işaretleyin. Bu parametreler kartta etiket olarak görünür.</p>
              <p>Sonradan başka bir parametrede ölçüm girerseniz rapora kendiliğinden eklenir.</p>
              ${ipucu('Raporun PDF\'i, rapor kaydedildikten sonra kartta <b>Düzenle</b> ile yüklenir; kartta "📎 Raporu aç" bağlantısı çıkar.')}`
          },
          {
            hedef: () => hjAcik() ? el('hjModalKutu') : el('hjYeniOlcumBtn'),
            hazirla: olcumFormu, temizle: hjKapat,
            baslik: '5. "+ Yeni Ölçüm"',
            metin: `<p>Rapor eklendikten sonra <b>+ Yeni Ölçüm</b> ile sonuçları tek tek girersiniz; rapor kartındaki <b>+ Ölçüm</b> düğmesi de aynı formu o rapor seçili olarak açar.</p>
              ${ipucu('Henüz rapor yoksa bu düğme önce rapor eklemenizi ister.')}`
          },
          {
            hedef: () => hjAlan('hjoparametre', 'hjobirim', 'hjosinir', 'hjoeylem'),
            hazirla: olcumFormu, temizle: hjKapat,
            baslik: '6. Parametre, birim, sınır ve eylem değeri',
            metin: `<p>Parametreyi seçince <b>birim</b>, <b>sınır değer</b> ve <b>eylem değeri</b> mevzuattan otomatik gelir:</p>
              <ul><li>Kişisel gürültü: eylem 80, sınır 87 dB(A)</li>
              <li>Solunabilir toz (kişisel): 5 mg/m³</li>
              <li>Tüm vücut titreşimi: eylem 0,5, sınır 1,15 m/s²; el-kol: eylem 2,5, sınır 5 m/s²</li></ul>
              <p>Aydınlatmada sınır <b>en az</b> değerdir (TS EN 12464-1); raporda yazan lux değerini girin.</p>`
          },
          {
            hedef: () => hjAlan('hjoyer', 'hjopersonel', 'hjogorev'),
            hazirla: olcumFormu, temizle: hjKapat,
            baslik: '7. Ölçüm yeri ve personel',
            metin: `<p><b>Ölçüm yeri</b> veya <b>personel</b>den en az biri zorunludur. Kişisel ölçümlerde (gürültü, toz, titreşim) personel adı ve görevi yazılır.</p>
              ${ipucu('Yer adlarını her raporda aynı yazmak ("1. Ambar" gibi) ölçüm noktası listesini düzgün çıkarır.')}`
          },
          {
            hedef: () => hjAcik() ? [Y.alan('hjodeger', 'hjouygunlukElle'), el('hjoHesap')].flat().filter(Boolean) : [el('hjYeniOlcumBtn')],
            hazirla: olcumFormu, temizle: hjKapat,
            baslik: '8. Ölçülen değer ve uygunluk',
            metin: `<p>Değeri girdiğiniz anda <b>Hesaplanan</b> sonuç görünür: <b>Uygun</b>, <b>Eylem Değeri Aşıldı</b>, <b>Uygun Değil</b> veya sınır yoksa <b>Değerlendirilmedi</b>.</p>
              <p>Laboratuvarın kararı farklıysa <b>Uygunluk</b> alanından elle seçebilirsiniz. "Tespit edilmedi" gibi değer olmayan sonuçlarda değeri boş bırakıp uygunluğu elle seçin.</p>`
          },
          {
            hedef: () => hjAcik() ? document.querySelector('#hjModalKutu .modal-eylemler') : el('hjYeniOlcumBtn'),
            hazirla: olcumFormu, temizle: hjKapat,
            baslik: '9. "Kaydet ve Yeni"',
            metin: `<p>Çok sayıda ölçümü elle girerken <b>Kaydet ve Yeni</b> kullanın: aynı rapor, parametre, tarih ve sınırla yeni form açılır, ölçüm no bir artar. Yalnızca yeri ve değeri yazmanız yeter.</p>`
          },
          {
            hedef: () => [el('hjSablonBtn'), el('hjIceAktarBtn')],
            hazirla: () => sekme('hijyen'),
            baslik: 'Excel\'den ölçüm aktarma',
            metin: `<p>Yüzlerce ölçüm için: <b>Şablon İndir</b> ile Excel'i alın, laboratuvar raporundaki tabloyu yapıştırın, <b>İçe Aktar</b> ile yükleyin.</p>
              <p>Ölçümler seçili rapora (tek rapor varsa ona) aktarılır; birden çok rapor varsa hangisine aktarılacağı sorulur. Boş bırakılan birim/sınır değerleri parametreden doldurulur.</p>`
          },
          {
            hedef: () => [el('hjOzet'), el('hjHizliFiltre')].filter(e => e && e.innerHTML.trim()).concat([el('hjUygunlukFiltre')]),
            hazirla: () => sekme('hijyen'),
            baslik: 'Uygun olmayanları bulmak',
            metin: `<p>Özet tablo her parametrenin uygun, eylem değeri aşılan ve uygun olmayan sayılarını verir; <b>bir sayıya tıklayınca</b> o ölçümler listelenir.</p>
              <p>Renkli hızlı süzgeç düğmeleri (Uygun Değil, Eylem Değeri Aşıldı…) ile de liste süzülür. <b>Dışa Aktar</b> ve <b>Yazdır</b> o an listelenen ölçümleri alır.</p>`
          },
          {
            hedef: '#hjNoktaListeBtn',
            hazirla: () => sekme('hijyen'),
            baslik: 'Laboratuvara ölçüm noktası listesi',
            metin: `<p><b>📋 Ölçüm Noktası Listesi</b>, önceki raporlardaki yer ve görevlerden tekrarsız bir liste çıkarır; laboratuvardan yeni ölçüm teklifi istemek için kullanılır.</p>
              <ul><li><b>Alan bazında özet</b>: "Ambar-1…5" gibi noktaları tek alan satırında, nokta sayısıyla toplar</li>
              <li><b>Nokta bazında detay</b>: her noktanın önceki değeri ve sonucuyla</li></ul>
              <p>İsterseniz yalnızca son ölçümü uygun olmayan noktaları alabilirsiniz.</p>`
          },
          {
            hedef: '#hjTopluSilBtn',
            hazirla: () => sekme('hijyen'),
            baslik: 'Toplu silme',
            metin: `<p>Yanlış aktarılan ölçümleri tablonun solundaki kutularla seçip <b>Seçilenleri Sil</b> ile silebilirsiniz. Silinenler Çöp Kutusu'ndan geri alınabilir.</p>`
          }
        ]
      }
    ]
  });
})();
