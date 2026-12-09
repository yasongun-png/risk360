// İş Planım ve Notlarım — "📘 Nasıl Kullanılır" rehber içeriği (bkz. core/rehber.js).
// Rehber hiçbir kayıt yapmaz: yalnızca sekme değiştirir, boş "Yeni İş" ve
// "Yeni Not" pencerelerini açıp kapatır. Hızlı ekleme kutusuna yazmaz, Enter'a
// basmaz; işlerdeki tamamla kutusuna, sil ve sabitle düğmelerine dokunmaz.

(function () {
  const Y = rehberYardim;
  const el = id => document.getElementById(id);
  const sekme = ad => () => {
    const b = document.querySelector(`[data-sekme="${ad}"]`);
    if (b && b.classList.contains('sekme-seciliDegil') && typeof _plSekmeDegistir === 'function') _plSekmeDegistir(ad);
  };
  const islereDon = sekme('isler');
  const gorevAc = () => { islereDon(); if (typeof gorevModalAc === 'function') gorevModalAc(null); };
  const gorevKapat = () => { if (typeof gorevModalKapat === 'function') gorevModalKapat(); };
  const notAc = () => { sekme('notlar')(); if (typeof notModalAc === 'function') notModalAc(null); };
  const notKapat = () => { if (typeof notModalKapat === 'function') notModalKapat(); islereDon(); };
  const ilkGorev = () => document.querySelector('#gorevListesi .pl-gorev') || el('gorevListesi');

  rehberKaydet({
    modul: 'planlayici',
    baslik: 'İş Planım ve Notlarım',
    konular: [
      // ------------------------------------------------------------------
      {
        id: 'genel', ikon: '🧭',
        baslik: 'Modüle genel bakış',
        ozet: 'Kişisel iş listesi, risk terminleri, notlar',
        adimlar: [
          {
            baslik: 'İş Planım ve Notlarım',
            metin: `<p>Uzmanın kişisel yapılacaklar listesi ve not defteridir. Saha denetimi, eğitim, toplantı, rapor gibi işlerinizi tarihle planlar; geciken ve son günü gelen işleri öne çıkarır.</p>
              <p>Diğer modüllerdeki <b>📝 Plana Ekle</b> düğmeleri (uygunsuzluk, periyodik kontrol, eğitim vb.) kaydı buraya hatırlatma olarak ekler.</p>
              <p>İleri ile adım adım gezebilir, klavyede ◀ ▶ ok tuşlarını kullanabilirsiniz.</p>`
          },
          {
            hedef: () => document.querySelector('.sekme-cubugu'),
            hazirla: islereDon,
            baslik: 'Sekmeler',
            metin: `<ul>
                <li><b>🗓️ İş Planı</b>: işleriniz.</li>
                <li><b>⚠️ Risk Terminleri</b>: Risk Değerlendirmesi'nde termini 7 gün içinde gelen ya da geçen açık riskler (sekme adında sayısı görünür).</li>
                <li><b>🗒️ Notlar</b>: renkli yapışkan notlar.</li>
              </ul>`
          },
          {
            hedef: () => el('planOzeti'),
            hazirla: islereDon,
            baslik: 'Özet',
            metin: `<p><b>Gecikmiş</b> (kırmızı), <b>Bugün</b>, <b>Önümüzdeki 7 Gün</b>, <b>Açık İş</b> ve <b>Bu Ay Tamamlanan</b> sayıları.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'isler', ikon: '🗓️',
        baslik: 'İş eklemek ve takip etmek',
        ozet: 'Hızlı ekleme, ayrıntılı iş, tekrar, erteleme',
        adimlar: [
          {
            hedef: () => el('hizliEkleForm'),
            hazirla: islereDon,
            baslik: 'Hızlı ekleme',
            metin: `<p>İşi yazıp <b>Enter</b>'a basın; başlangıç ve bitiş tarihi yanındaki kutulardan alınır (varsayılan bugün). Tarihler eklemeden sonra korunur, aynı günler için art arda iş girebilirsiniz.</p>
              <div class="rhb-ipucu">Bitiş tarihini boşaltırsanız iş tarihsiz eklenir.</div>`
          },
          {
            hedef: () => Y.alan('gBaslik', 'gBaslangic', 'gTarih', 'gTekrar', 'gSaat'),
            hazirla: gorevAc,
            temizle: gorevKapat,
            baslik: 'Ayrıntılı iş',
            metin: `<p><b>+ Ayrıntılı İş</b> bu pencereyi açar. Başlık zorunludur.</p>
              <p><b>Tekrar</b> (her gün / hafta / ay / yıl): iş tamamlandığında bir sonraki tarih için kendiliğinden yeniden eklenir — aylık saha turu, yıllık tatbikat gibi işler için.</p>`
          },
          {
            hedef: () => Y.alan('gKategori', 'gOncelik', 'gSorumlu', 'gDurum', 'gAciklama'),
            hazirla: gorevAc,
            temizle: gorevKapat,
            baslik: 'Kategori, öncelik, sorumlu',
            metin: `<p><b>Kategori</b> listeden seçilir ya da yazılır (Saha Denetimi, Eğitim, Toplantı…). <b>Yüksek</b> öncelikli işlerin başında ünlem görünür. <b>Sorumlu</b> personel ya da kullanıcılardan seçilebilir; listeyi sorumluya göre süzebilirsiniz.</p>
              <div class="rhb-ipucu">Var olan bir işi açınca <b>1 hafta / 1 ay…</b> erteleme düğmeleri çıkar; bitiş tarihini ileri alır, Kaydet ile kalıcı olur.</div>`
          },
          {
            hedef: ilkGorev,
            hazirla: islereDon,
            baslik: 'Liste',
            metin: `<p>En üstte <b>Termini Geçmiş</b> (mor) ve <b>Termini Bugün Olan</b> (kırmızı) işler, sonra tarihe göre gruplar, ardından her gün / haftalık / aylık / yıllık tekrarlayan işler gelir. Soldaki kutu işi tamamlar; işin üzerine tıklamak düzenler, ✕ siler.</p>
              <p>Son günü gelen ve geciken işler yanıp söner; üzerine tıklayınca o gün için durur. Tamamlananlar en altta kapalı grupta durur.</p>`
          },
          {
            hedef: () => [el('gorevArama'), el('kategoriFiltre'), el('sorumluFiltre'), el('planExcelBtn')].filter(Boolean),
            hazirla: islereDon,
            baslik: 'Arama, filtre, Excel',
            metin: `<p>Kategoriye ve sorumluya göre süzün. <b>📊 Excel İndir</b> ekrandaki filtreye göre "Açık İşler" ve "Tamamlanan" sayfalarından oluşan bir dosya verir — haftalık/aylık faaliyet raporu için kullanışlıdır.</p>`
          }
        ]
      },
      // ------------------------------------------------------------------
      {
        id: 'diger', ikon: '🗒️',
        baslik: 'Risk terminleri ve notlar',
        ozet: 'Yaklaşan risk terminleri, yapışkan notlar',
        adimlar: [
          {
            hedef: () => el('riskTerminListesi'),
            hazirla: sekme('riskler'),
            temizle: islereDon,
            baslik: 'Risk terminleri',
            metin: `<p>Risk Değerlendirmesi'ndeki açık risklerden termini yaklaşan ya da geçenler burada kendiliğinden listelenir; ayrıca eklemenize gerek yoktur. Risk kapatılınca listeden düşer.</p>`
          },
          {
            hedef: () => Y.alan('nBaslik', 'nIcerik').concat([el('nRenkler'), el('nSabit') && el('nSabit').closest('label')].filter(Boolean)),
            hazirla: notAc,
            temizle: notKapat,
            baslik: 'Notlar',
            metin: `<p><b>+ Yeni Not</b> ile başlık ve içerik yazın, renk seçin. <b>Üste sabitle</b> önemli notları başta tutar (kart üzerindeki 📌 ile de yapılır).</p>
              <p>Notun üzerine tıklayınca düzenlenir, 🗑️ siler. Notlar yalnızca bu firma için tutulur.</p>`
          }
        ]
      }
    ]
  });
})();
