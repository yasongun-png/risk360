// Raporlar — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Sayfa yalnızca okuma amaçlıdır (diğer modüllerden hesaplanan özet);
// rehber sadece bölümleri gösterir, "Özet Raporu Yazdır"a basmaz.

(function () {
  const el = id => document.getElementById(id);
  // Başlık + ardından gelen kart ızgarası (ve varsa hemen sonraki açıklama).
  const bolum = metin => () => {
    const b = Array.from(document.querySelectorAll('#rpIcerik .form-bolum-baslik')).find(d => d.textContent.trim().startsWith(metin));
    if (!b) return null;
    const liste = [b];
    let s = b.nextElementSibling;
    while (s && !s.classList.contains('form-bolum-baslik') && liste.length < 3) {
      liste.push(s);
      if (s.classList.contains('istatistik-grid')) break;
      s = s.nextElementSibling;
    }
    return liste;
  };

  rehberKaydet({
    modul: 'raporlar',
    baslik: 'Raporlar',
    konular: [
      {
        id: 'genel', ikon: '📊',
        baslik: 'Raporlar sayfası',
        ozet: 'Firma genel İSG durumu tek sayfada',
        adimlar: [
          {
            baslik: 'Raporlar',
            metin: `<p>Firmanın İSG durumunu tek sayfada özetler. Burada veri girilmez: sayılar Personel, Eğitim, Risk, Olay/Kaza, Uygunsuzluk, KKD, Kimyasal, Periyodik Kontrol, İş İzni, Malzeme Talep ve Acil Durum modüllerinden <b>sayfa açıldığı anda</b> hesaplanır.</p>
              <div class="rhb-ipucu">Kırmızı vurgulu kartlar dikkat gerektiren durumları gösterir (gecikmiş, süresi geçmiş, eksik). Bir sayı yanlışsa ilgili modüldeki kayda bakın.</div>`
          },
          {
            hedef: bolum('Genel Bakış'),
            baslik: 'Genel bakış',
            metin: `<p>İşverene ya da yönetime sunulacak en kısa özet: aktif personel, eğitim uyum oranı, açık risk/uygunsuzluk, son 12 ay olay/kaza, açık iş izni, acil durum ekip yeterliliği ve engelli kotası.</p>`
          },
          {
            hedef: bolum('Eğitim ve Personel'),
            baslik: 'Eğitim ve personel',
            metin: `<p><b>Eğitim Uyum Oranı</b>: zorunlu eğitimleri geçerli olan personelin oranı. <b>30 Gün İçinde Yenilenecek</b> ve <b>Süresi Geçmiş / Eksik</b> sayıları eğitim planlaması için kullanılır.</p>`
          },
          {
            hedef: bolum('Personel Devir Daim'),
            baslik: 'Devir daim',
            metin: `<p>İşe başlayan ve ayrılan sayıları ile aylık ve yıllık devir daim oranı; altında yılbaşından bugüne aylık tablo. Personel modülündeki işe giriş / çıkış tarihlerinden hesaplanır.</p>`
          },
          {
            hedef: bolum('Olay / Kaza'),
            baslik: 'Risk, olay/kaza, uygunsuzluk',
            metin: `<p>Açık risklerin düzeye göre dağılımı, olay/kazaların aylık ve tipe göre dağılımı, toplam kayıp gün; uygunsuzlukların açık ve gecikmiş sayıları.</p>`
          },
          {
            hedef: bolum('Acil Durum Ekipleri'),
            baslik: 'Acil durum ekip yeterliliği',
            metin: `<p>Tehlike sınıfı ve çalışan sayısına göre gereken söndürme, kurtarma, koruma ve ilk yardım ekibi sayısı ile atanan sayının karşılaştırması (Acil Durumlar Yönetmeliği Md.11, İlkyardım Yönetmeliği Md.19).</p>
              <p>İlkyardımcı sayısı Eğitim modülündeki geçerli <b>İlkyardım Sertifikası</b> kayıtlarından gelir.</p>`
          },
          {
            hedef: bolum('Engelli Çalışan Kotası'),
            baslik: 'Engelli çalışan kotası',
            metin: `<p>50 ve üzeri çalışanı olan işyerlerinde %3 engelli çalışan zorunluluğu (İş Kanunu Md.30). Her işyeri sicili ayrı hesaplanır; sicili girilmemiş personel hiçbir işverenin kotasına sayılmaz.</p>`
          },
          {
            hedef: () => el('rpYazdirBtn'),
            baslik: 'Yazdırma',
            metin: `<p><b>Özet Raporu Yazdır</b> bu sayfanın yazdırılabilir hâlini açar; PDF olarak kaydedip işverene iletebilir ya da kurul dosyasına ekleyebilirsiniz.</p>`
          }
        ]
      }
    ]
  });
})();
