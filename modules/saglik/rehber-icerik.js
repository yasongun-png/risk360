// Sağlık Birimi (Revir) — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca sekme değiştirir ve boş formları açıp
// kapatır. Kaydet, Sil, toplu aşı kaydı, içe aktarma düğmelerine dokunmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => { if (typeof sgSekmeGoster === 'function' && _sgSekme !== ad) sgSekmeGoster(ad); };
  const ac = (ad, fn) => () => { sekme(ad)(); if (typeof window[fn] === 'function') window[fn](null); };
  const kapat = fn => () => { if (typeof window[fn] === 'function') window[fn](); };
  const takibe = sekme('takip');

  rehberKaydet({
    modul: 'saglik',
    baslik: 'Sağlık Birimi (Revir)',
    konular: [
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Muayene takibi, revir defteri, aşı takibi',
        adimlar: [
          {
            baslik: 'Sağlık Birimi',
            metin: `<p>İşyeri sağlık biriminin üç kaydı tek yerde: <b>işe giriş / periyodik muayeneler</b>, <b>revir (poliklinik) başvuruları</b> ve <b>grip başta olmak üzere aşılar</b>.</p>
              <p>Kişiler <b>Personel</b> modülünden seçilir. Listede olmayan biri (yüklenici çalışanı, ziyaretçi) için ad elle yazılabilir.</p>
              <p>🔒 Sağlık verisi KVKK'da <b>özel nitelikli kişisel veridir</b>. İK ve Bakım rolündeki kullanıcılar bu modüle giremez.</p>`
          },
          {
            hedef: () => [el('sgTakipKartlari'), el('sgPeriyotNotu')].filter(Boolean),
            hazirla: takibe,
            baslik: 'Muayene takibi',
            metin: `<p>Her aktif personelin <b>son muayenesi</b> ve <b>sonraki muayene tarihi</b> burada görünür. Durumlar:</p>
              <ul><li><b>Gecikmiş</b>: sonraki muayene tarihi geçmiş,</li><li><b>Yaklaşıyor</b>: 30 gün içinde doluyor,</li><li><b>Kayıt Yok</b>: hiç muayene girilmemiş,</li><li><b>Geçerli</b>.</li></ul>
              <p>Periyot firmanın tehlike sınıfından gelir: çok tehlikeli 1 yıl, tehlikeli 3 yıl, az tehlikeli 5 yıl.</p>`
          },
          {
            hedef: () => { const g = el('sgTakipGovde'); return [el('sgTakipArama'), el('sgTakipDurum'), g && g.closest('table')].filter(Boolean); },
            hazirla: takibe,
            baslik: 'Liste ve hızlı muayene girişi',
            metin: `<p>Gecikenler ve kaydı olmayanlar listenin başında. Satırdaki <b>+ Muayene</b>, o kişi seçili olarak muayene formunu açar.</p>
              <p><b>Dışa Aktar</b> Excel, <b>Listeyi Yazdır</b> muayene çağrı listesi verir.</p>`
          }
        ]
      },
      {
        id: 'muayene', ikon: '🩺',
        baslik: 'Muayene kaydı',
        ozet: 'Tür, sonuç, kısıtlama, tetkikler, EK-2',
        adimlar: [
          {
            hedef: () => Y.alan('sgmPersonel', 'sgmAdSoyad', 'sgmTarih', 'sgmTur'),
            hazirla: ac('muayene', 'sgMuayeneModalAc'),
            temizle: kapat('sgMuayeneModalKapat'),
            baslik: 'Kişi, tarih, tür',
            metin: `<p><b>Muayene Kayıtları</b> sekmesindeki <b>+ Yeni Muayene</b> bu formu açar. Personeli seçin, muayene tarihini ve türünü girin.</p>
              <p>Türler: işe giriş, periyodik, işe dönüş, görev değişikliği, gece çalışması, özel durum (gebelik vb.), işten ayrılış.</p>`
          },
          {
            hedef: () => Y.alan('sgmSonuc', 'sgmSonraki', 'sgmKisitlama'),
            hazirla: ac('muayene', 'sgMuayeneModalAc'),
            temizle: kapat('sgMuayeneModalKapat'),
            baslik: 'Sonuç ve sonraki muayene',
            metin: `<p><b>Sonuç</b>: çalışmaya elverişli, kısıtlı elverişli, elverişsiz ya da ek tetkik bekleniyor. Kısıtlı ise <b>Kısıtlama / Öneri</b> alanına yazın; bu not takip listesinde de görünür.</p>
              <p><b>Sonraki muayene</b> tarih ve türe göre otomatik önerilir. Hekim daha kısa bir süre belirlediyse elle değiştirin.</p>`
          },
          {
            hedef: () => [el('sgmTetkikler'), el('sgmTetkikNotu'), el('sgmHekim'), el('sgmBelgeAlani')].filter(Boolean),
            hazirla: ac('muayene', 'sgMuayeneModalAc'),
            temizle: kapat('sgMuayeneModalKapat'),
            baslik: 'Tetkikler ve imzalı form',
            metin: `<p>Yapılan tetkikleri işaretleyin (akciğer grafisi, SFT, odyometri, kan, EKG…) ve sonuçlarını kısaca yazın.</p>
              <p>Hekim adı bir sonraki kayıtta otomatik gelir. İmzalı <b>EK-2</b> muayene formunu PDF ya da fotoğraf olarak ekleyebilirsiniz.</p>`
          },
          {
            hedef: () => [el('sgMuayeneSablonBtn'), el('sgMuayeneIceBtn'), el('sgMuayeneExcelBtn')].filter(Boolean),
            hazirla: sekme('muayene'),
            temizle: takibe,
            baslik: 'Excel ile toplu aktarım',
            metin: `<p>OSGB'den gelen muayene listesini <b>Şablon İndir</b> ile alınan Excel'e doldurup <b>İçe Aktar</b> ile yükleyin.</p>
              <p>Kişi önce <b>sicil no</b>, yoksa <b>ad soyad</b> ile Personel'de bulunur. Sonraki muayene boş bırakılırsa tehlike sınıfına göre hesaplanır.</p>`
          }
        ]
      },
      {
        id: 'revir', ikon: '🏥',
        baslik: 'Revir başvurusu',
        ozet: 'Şikayet, işlem, ilaç, istirahat, sevk',
        adimlar: [
          {
            hedef: () => Y.alan('sgrPersonel', 'sgrTarih', 'sgrSaat', 'sgrSikayetGrubu', 'sgrSikayet'),
            hazirla: ac('revir', 'sgRevirModalAc'),
            temizle: kapat('sgRevirModalKapat'),
            baslik: 'Başvuru',
            metin: `<p><b>Revir Başvuruları</b> sekmesindeki <b>+ Yeni Başvuru</b> bu formu açar; tarih ve saat o an ile dolar.</p>
              <p><b>Şikayet grubu</b> (baş ağrısı, kas-iskelet, yaralanma…) özet istatistikleri besler; ayrıntıyı alttaki kutuya yazın.</p>`
          },
          {
            hedef: () => Y.alan('sgrBulgu', 'sgrIslem', 'sgrIlac', 'sgrSonuc', 'sgrIstirahat', 'sgrIsKazasi'),
            hazirla: ac('revir', 'sgRevirModalAc'),
            temizle: kapat('sgRevirModalKapat'),
            baslik: 'İşlem ve sonuç',
            metin: `<p>Bulgu, yapılan işlem ve verilen ilacı yazın. <b>Sonuç</b>: işe döndü, istirahat verildi, hastaneye sevk, evine gönderildi, gözlem.</p>
              <p>Başvuru bir iş kazasından kaynaklanıyorsa <b>İş kazası</b> kutusunu işaretleyin ve <b>Olay / Kaza Takibi</b>'nde de kayıt açın.</p>`
          },
          {
            hedef: () => [el('sgRevirAy'), el('sgRevirSonucFiltre'), el('sgRevirExcelBtn'), el('sgRevirYazdirBtn')].filter(Boolean),
            hazirla: sekme('revir'),
            temizle: takibe,
            baslik: 'Revir defteri',
            metin: `<p>Ay seçip <b>Listeyi Yazdır</b> ile aylık revir defterini çıkarın. <b>Dışa Aktar</b> aynı listeyi Excel olarak verir.</p>`
          }
        ]
      },
      {
        id: 'asi', ikon: '💉',
        baslik: 'Aşı takibi',
        ozet: 'Grip sezonu kapsaması, toplu kayıt',
        adimlar: [
          {
            hedef: () => [el('sgSezon'), el('sgGripKartlari')].filter(Boolean),
            hazirla: sekme('asi'),
            baslik: 'Grip sezonu',
            metin: `<p>Grip aşısı sezon bazında izlenir (Eylül–Ağustos; örneğin 2026-2027). Kartlarda o sezonun <b>aşılanma oranı</b>, aşı yapılan, reddeden, tıbbi engeli olan ve kaydı olmayan personel sayısı görünür.</p>`
          },
          {
            hedef: () => { const g = el('sgGripGovde'); return [g && g.closest('table'), el('sgAsiTopluBtn')].filter(Boolean); },
            hazirla: sekme('asi'),
            baslik: 'Toplu aşı kaydı',
            metin: `<p>Aşı günü tek tek kayıt açmanıza gerek yok: tabloda aşı yapılanları işaretleyin (başlıktaki kutu kaydı olmayanların hepsini seçer) ve <b>💉 Seçilenlere Aşı Kaydı</b> ile tarih, lot no ve uygulayanı bir kez girin.</p>
              <p>Bu sezon zaten kaydı olan kişi atlanır.</p>`
          },
          {
            hedef: () => Y.alan('sgaPersonel', 'sgaTur', 'sgaDurum', 'sgaTarih', 'sgaDoz', 'sgaLot', 'sgaSonraki'),
            hazirla: ac('asi', 'sgAsiModalAc'),
            temizle: kapat('sgAsiModalKapat'),
            baslik: 'Tek aşı kaydı ve diğer aşılar',
            metin: `<p><b>+ Yeni Aşı Kaydı</b> ile grip dışındaki aşıları da (tetanoz, hepatit B, hepatit A…) doz ve <b>sonraki doz tarihi</b> ile girebilirsiniz.</p>
              <p>Aşıyı reddeden personel için durumu <b>Reddetti</b> seçip gerekçeyi notlara yazın; bu, sezon kapsamasında ayrı sayılır.</p>`
          }
        ]
      },
      {
        id: 'ozet', ikon: '📊',
        baslik: 'Özet',
        ozet: 'Yıllık sayılar, aylık revir grafiği',
        adimlar: [
          {
            hedef: () => el('sgOzetKutusu'),
            hazirla: sekme('ozet'),
            temizle: takibe,
            baslik: 'Yıllık özet',
            metin: `<p>Bugünkü muayene durumu; seçilen yılda yapılan muayene, kısıtlı/elverişsiz sonuç, revir başvurusu, verilen istirahat günü, sevk ve iş kazası kaynaklı başvuru sayıları.</p>
              <p>Altında aylık revir grafiği, şikayet grubu ve bölüm dağılımı ile güncel grip sezonu kapsaması yer alır. Yıllık değerlendirme raporu için kullanabilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
