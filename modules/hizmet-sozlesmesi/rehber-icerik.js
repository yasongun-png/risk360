// Hizmet Sözleşmeleri — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca sekme değiştirir ve boş "Yeni Hizmet
// Sözleşmesi" formunu açıp kapatır. Kaydet, Sil, Yazdır, Sicil Bilgileri ve
// içe aktarma düğmelerine dokunmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => { if (typeof _hsGorunumDegistir === 'function' && _hsGorunum !== ad) _hsGorunumDegistir(ad); };
  const kayitlara = sekme('kayitlar');
  const formAc = () => { kayitlara(); if (typeof hsKayitModalAc === 'function') hsKayitModalAc(null); };
  const formKapat = () => { if (typeof hsKayitModalKapat === 'function') hsKayitModalKapat(); };
  const tablo = id => { const g = el(id); return g ? g.closest('table') : null; };

  rehberKaydet({
    modul: 'hizmet-sozlesmesi',
    baslik: 'Hizmet Sözleşmeleri',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'İG uzmanı, hekim, DSP sözleşmeleri',
        adimlar: [
          {
            baslik: 'Hizmet Sözleşmeleri',
            metin: `<p>İş güvenliği uzmanı, işyeri hekimi ve diğer sağlık personeli (DSP) sözleşmelerinin kaydı: kim, hangi sicile, hangi tarihler arasında, ayda kaç dakika.</p>
              <p><b>Sicil Özeti</b> sekmesi bu kayıtlardan her sicil için <b>yasal asgari süreye uygunluğu</b> hesaplar.</p>`
          },
          {
            hedef: () => el('ozetKutusu'),
            hazirla: kayitlara,
            baslik: 'Özet kartlar',
            metin: `<p>Toplam ve aktif sözleşme, <b>yenileme yaklaşan</b> ve <b>süresi geçen</b> sözleşme sayıları. Süresi geçen sözleşmeyi yenilediğinizde İSG-KATİP kaydını da güncellemeyi unutmayın.</p>`
          },
          {
            hedef: () => [el('aramaKutusu'), el('gorevFiltre'), el('durumFiltre'), tablo('tabloGovde')].filter(Boolean),
            hazirla: kayitlara,
            baslik: 'Liste',
            metin: `<p>Ad, belge no ya da sözleşme no ile arayın; görev türü ve duruma göre süzün. Satırdaki <b>Yazdır</b> sözleşme özetini yazdırır.</p>
              <p><b>Şablon İndir</b> / <b>İçe Aktar</b> ile mevcut sözleşmelerinizi Excel'den toplu yükleyebilirsiniz.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'kayit', ikon: '➕',
        baslik: 'Yeni sözleşme',
        ozet: 'Görev, firma/sicil, süre, belge',
        adimlar: [
          {
            hedef: () => Y.alan('gorevTuru', 'adSoyad', 'belgeSinifi', 'hizmetFirmaId'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Kim, hangi sicile',
            metin: `<p><b>+ Yeni Kayıt</b> bu formu açar. Görev türü (İG Uzmanı, İşyeri Hekimi, Diğer Sağlık Personeli) ve ad soyad zorunludur; İG uzmanı için belge sınıfını (A/B/C) yazın.</p>
              <p><b>Hizmet Verilen Firma / Sicil</b>: kaydı Firma Yönetimi'ndeki sicile bağlar. Bağlanmayan kayıtlar Sicil Özeti hesabına girmez.</p>`
          },
          {
            hedef: () => Y.alan('sozlesmeBaslangicTarihi', 'sozlesmeBitisTarihi', 'ayrilanSure', 'ayrilanDakika'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'Tarihler ve ayrılan süre',
            metin: `<p>Sözleşme başlangıç ve bitiş tarihleri; bitişe yaklaşınca "yenileme yaklaşan" olarak görünür.</p>
              <p><b>Ayrılan Süre</b> serbest metindir ("Ayda 8 saat"). <b>Ayrılan Dakika/Ay</b> ise Sicil Özeti'ndeki uygunluk hesabında kullanılır — mutlaka sayı olarak girin.</p>`
          },
          {
            hedef: () => Y.alan('telefon', 'eposta', 'sozlesmeBelgesiDosya', 'notlar', 'durum'),
            hazirla: formAc,
            temizle: formKapat,
            baslik: 'İletişim, belge, durum',
            metin: `<p>İmzalı sözleşmenin fotoğrafını ya da taramasını ekleyin; listede küçük resim olarak görünür. Durum boş bırakılırsa tarihlere göre hesaplanır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'sicil', ikon: '🏢',
        baslik: 'Sicil özeti',
        ozet: 'Yasal asgari süreye uygunluk',
        adimlar: [
          {
            hedef: () => tablo('soTabloGovde') || el('bolum-sicil-ozeti'),
            hazirla: sekme('sicil-ozeti'),
            temizle: kayitlara,
            baslik: 'Sicil bazında uygunluk',
            metin: `<p>Hizmet kaydı bağlanmış her sicil için İG uzmanı, işyeri hekimi ve DSP'nin atanan dakikaları; personel sayısı ve tehlike sınıfına göre gereken asgari dakika ile karşılaştırılır. <b>Uygunluk Durumu</b> eksik süreyi gösterir.</p>
              <p>Satırdaki <b>Sicil Bilgileri</b> ile sicil no, işveren vekili ve personel sayısını girin (tehlike sınıfı Firma Yönetimi'nden gelir).</p>`
          },
          {
            hedef: () => [el('soSablonIndirBtn'), el('soIceAktarBtn'), el('soDisaAktarBtn')].filter(Boolean),
            hazirla: sekme('sicil-ozeti'),
            temizle: kayitlara,
            baslik: 'Excel raporu',
            metin: `<p><b>Dışa Aktar (Excel)</b> sicil özetini OSGB/işveren raporu biçiminde indirir. Elinizdeki aynı formattaki raporu <b>İçe Aktar</b> ile yükleyerek sicil bilgilerini toplu doldurabilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
