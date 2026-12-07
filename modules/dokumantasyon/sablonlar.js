// Hazır doküman şablonları. Kullanıcının İSG_İSG klasöründeki gerçek
// dokümanlardan (P001, P002, T001, T003, T004, F005) yapı ve içerik
// alınmış, firma adları {FIRMA} yer tutucusuna çevrilmiştir (şablondan
// doküman oluşturulurken aktif firmanın adı yazılır). Boş şablonlar ise
// klasördeki bölüm düzenini (Amaç, Kapsam, Referanslar ...) hazır getirir.

const _DKM_REFERANSLAR = 'TS EN ISO 9001:2015 Standardı\nTS EN ISO 14001:2015 Standardı\nTS EN ISO 45001:2018 Standardı\n6331 sayılı İş Sağlığı ve Güvenliği Kanunu ve bu kanuna bağlı olarak yayımlanan yönetmelik, tebliğ ve genelgelerin tümü';
const _DKM_PROSEDUR_GOZDEN = 'Bu prosedürün gözden geçirme ve güncelleştirme sorumluluğu İSG Birimi ve Entegre Yönetim Sistemleri Departmanı\'na aittir. Gözden geçirme en az yılda bir kere yapılır.';
const _DKM_TALIMAT_GOZDEN = 'Bu talimatın gözden geçirme ve güncelleştirme sorumluluğu İSG Birimi\'ne aittir. Gözden geçirme en az yılda bir kere yapılır.';
const _DKM_KAYIT_METNI = 'Geçerli doküman takip formu sürekli güncellenerek, sorumlusu olan bölümlerde ve bilgisayarda süresiz olarak saklanır.';

const _DKM_IZIN_DENETIM = `5.2. Çalışmanın Denetlenmesi ve Durdurulması
Sorumlu Çalışan (Teknik Emniyet, Alan Sorumlusu, Bakım Sorumlusu):
- İzin gerektiren, sürmekte olan çalışmayı yönetir.
- İzin gerektiren, sürmekte olan çalışmayı denetler.
İzni düzenleyenler:
- Çalışmayı gerçekleştiren çalışanlarla düzenli iletişimi sürdürür.
- Çalışmanın denetlendiğini onaylar.
Tesis koşullarının izin gerekliliklerine uygunluğu sürdürüp sürdürmediğini belirlemek için gerekli yeterliğe sahip sorumlu çalışan, tesisi denetlemek üzere görevlendirilir.
Tesis, şu amaçlarla, belirlenmiş aralıklarda denetlenir:
- Çalışanların izin koşullarına uyduğunun doğrulanması.
- Orijinal iznin, sürmekte olan işi hâlâ kapsayıp kapsamadığının değerlendirilmesi.
Sürmekte olan işi denetlemekten sorumlu çalışan:
- İzinde ayrıntıları verilen koşullardan ödün verilmediğini doğrular.
- Orijinal iznin, görevi doğru bir şekilde kapsamaya devam edip etmediğini değerlendirir.
- Sadece izinde tanımlanan çalışmanın gerçekleştirildiğini doğrular.
- Çalışmanın güvenli bir şekilde devam edebileceğini doğrular.
- Güvenli olmayan uygulama veya koşulların gözlemlenmesi ya da çalışma izninin incelenmesini gerektiren koşulların ortaya çıkması durumunda çalışmayı durdurur ve yeniden değerlendirme ister.
Durdurmanın ardından çalışma yeniden başlatılmadan önce, tesis, koşulların ve kontrol tedbirlerinin işin güvenli bir şekilde başlatılmasına izin verdiğini onaylamak amacıyla teftiş edilir. Koşullar ve kontrol tedbirleri iznin gerektirdiği hallerine geri döndürülemiyorsa, izin verilen çalışma için yeni izin gerekir.
Vardiya değişiminde, devam eden çalışmaya ait iş izinlerinin takibi yeni gelen vardiya tarafından yapılır, yeniden iş izni düzenlenir ve tesis koşulları yeniden değerlendirilir.
5.3. Çalışmanın Tamamlanması ve Sonlandırılması
İzin ile kontrol edilen bir çalışmanın tamamlanmasından sonra, izin, düzenleyici makam tarafından aşağıdakilerin onaylandığını belirterek sonlandırılır:
- Tesis, temiz, düzenli ve güvenli bir durumda bırakılır.
- Çalışma sırasında kaldırılan veya sökülen teçhizat ve ekipman yeniden kurulur veya güvenli bir şekilde kaldırılır.
- Ekipman veya üniteden demonte edilen koruyucu teçhizat yerine monte edilir, uygunluğu kontrol edilir.
- Sorumlu çalışan, çalışmanın tamamlandığını ve iznin sonlandırılabileceğini onaylar.`;

const DKM_SABLONLARI = [
  // ---------- Boş şablonlar ----------
  {
    id: 'bos-prosedur', grup: 'Boş şablon', tur: 'prosedur', ad: 'Yeni Prosedür',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: 'Bu prosedürün amacı, ' },
      { baslik: 'KAPSAM', tip: 'metin', metin: 'Bu prosedür, {FIRMA} bünyesindeki tüm iş birimleri ve çalışanlarını, faaliyet ve uygulamalarını kapsar.' },
      { baslik: 'REFERANSLAR', tip: 'metin', metin: _DKM_REFERANSLAR },
      { baslik: 'TANIMLAR', tip: 'metin', metin: '' },
      { baslik: 'YÖNTEM', tip: 'metin', metin: '' },
      { baslik: 'SORUMLULUKLAR', tip: 'metin', metin: '' },
      { baslik: 'GÖZDEN GEÇİRME', tip: 'metin', metin: _DKM_PROSEDUR_GOZDEN },
      { baslik: 'YÖNETİM SİSTEMLERİ KAYITLARI ve EKLER', tip: 'metin', metin: _DKM_KAYIT_METNI }
    ]
  },
  {
    id: 'bos-talimat', grup: 'Boş şablon', tur: 'talimat', ad: 'Yeni Talimat',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: 'Bu talimatın amacı; ' },
      { baslik: 'KAPSAM', tip: 'metin', metin: 'Bu talimat; {FIRMA} sahasında ' },
      { baslik: 'TANIMLAR', tip: 'metin', metin: '' },
      { baslik: 'YÖNTEM', tip: 'metin', metin: '' },
      { baslik: 'SORUMLULUK', tip: 'metin', metin: '' },
      { baslik: 'KULLANILACAK KİŞİSEL KORUYUCU DONANIMLAR', tip: 'metin', metin: '' },
      { baslik: 'ÇEVRE ETKİ DEĞERLENDİRMESİ', tip: 'metin', metin: '' },
      { baslik: 'GÖZDEN GEÇİRME', tip: 'metin', metin: _DKM_TALIMAT_GOZDEN },
      { baslik: 'YÖNETİM SİSTEMLERİ KAYITLARI ve EKLER', tip: 'metin', metin: '' }
    ]
  },
  {
    id: 'bos-form', grup: 'Boş şablon', tur: 'form', ad: 'Yeni Form',
    bolumler: [
      { baslik: '', tip: 'alanlar', metin: 'Tarih: | Bölüm:\nAd Soyad: | Görev:' },
      { baslik: 'AÇIKLAMA', tip: 'kutu', metin: '', satir: 6 },
      { baslik: '', tip: 'imza', metin: 'Hazırlayan\nİSG Uzmanı\nBölüm Sorumlusu' }
    ]
  },
  {
    id: 'bos-liste', grup: 'Boş şablon', tur: 'liste', ad: 'Yeni Liste',
    bolumler: [
      { baslik: '', tip: 'tablo', metin: 'Sıra No | Adı | Açıklama | Sorumlu | Tarih', satir: 15 }
    ]
  },
  {
    id: 'bos-plan', grup: 'Boş şablon', tur: 'plan', ad: 'Yeni Plan',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: '' },
      { baslik: 'KAPSAM', tip: 'metin', metin: '' },
      { baslik: 'PLAN', tip: 'tablo', metin: 'Faaliyet | Sorumlu | Planlanan Tarih | Gerçekleşme | Açıklama', satir: 10 },
      { baslik: 'GÖZDEN GEÇİRME', tip: 'metin', metin: 'Bu plan en az yılda bir kere gözden geçirilir.' }
    ]
  },
  {
    id: 'bos-defter', grup: 'Boş şablon', tur: 'defter', ad: 'Yeni Kayıt Defteri',
    bolumler: [
      { baslik: '', tip: 'tablo', metin: 'Tarih | Kayıt / Değer | Açıklama | Kaydı Yapan | İmza', satir: 20 }
    ]
  },
  {
    id: 'bos-sema', grup: 'Boş şablon', tur: 'sema', ad: 'Yeni Şema',
    bolumler: [
      { baslik: '', tip: 'gorsel', metin: '' },
      { baslik: 'AÇIKLAMA', tip: 'metin', metin: '' }
    ]
  },
  {
    id: 'bos-surec', grup: 'Boş şablon', tur: 'surec', ad: 'Yeni Süreç',
    bolumler: [
      { baslik: 'SÜRECİN AMACI', tip: 'metin', metin: '' },
      { baslik: 'SÜREÇ SAHİBİ', tip: 'metin', metin: '' },
      { baslik: 'GİRDİLER', tip: 'metin', metin: '' },
      { baslik: 'SÜREÇ ADIMLARI', tip: 'tablo', metin: 'Adım | Faaliyet | Sorumlu | Kayıt / Doküman', satir: 8 },
      { baslik: 'ÇIKTILAR', tip: 'metin', metin: '' },
      { baslik: 'PERFORMANS GÖSTERGELERİ', tip: 'metin', metin: '' }
    ]
  },
  {
    id: 'bos-yonetmelik', grup: 'Boş şablon', tur: 'yonetmelik', ad: 'Yeni İç Yönetmelik',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: '' },
      { baslik: 'KAPSAM', tip: 'metin', metin: '' },
      { baslik: 'DAYANAK', tip: 'metin', metin: _DKM_REFERANSLAR },
      { baslik: 'TANIMLAR', tip: 'metin', metin: '' },
      { baslik: 'HÜKÜMLER', tip: 'metin', metin: '' },
      { baslik: 'YÜRÜRLÜK', tip: 'metin', metin: 'Bu yönetmelik onay tarihinde yürürlüğe girer.' }
    ]
  },

  // ---------- Örnek dokümanlar (İSG_İSG klasöründen) ----------
  {
    id: 'p-is-izin', grup: 'Örnek doküman', tur: 'prosedur', ad: 'İş İzin Prosedürü',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: 'Bu prosedürün amacı, {FIRMA} bünyesinde bulunan çalışanlar ve yükleniciler için iş riskini yönetmek, risklerin ortadan kaldırılması veya en aza indirilmesi için alınacak tedbirlerin yöntem, yasal sorumlulukları yerine getirme, yetki ve sorumluluklarının belirlenmesidir.' },
      { baslik: 'KAPSAM', tip: 'metin', metin: 'Bu prosedür, {FIRMA} yerleşkesindeki tüm iş birimleri ve çalışanlarını, faaliyet ve uygulamalarını kapsar.' },
      { baslik: 'REFERANSLAR', tip: 'metin', metin: _DKM_REFERANSLAR },
      { baslik: 'TANIMLAR', tip: 'metin', metin: '' },
      { baslik: 'YÖNTEM', tip: 'metin', metin: `Potansiyel tehlikeli olan işlere başlanmadan önce, işletme/alan sorumlusu, işi yapacak kişi ve İSG biriminin gerekli olan kontrol ve onayıyla İş İzin Formları doldurulur.
5.1. Çalışma İzni
Aşağıdaki işlerin yürütülmesinden önce çalışma izni alınır:
- Kapalı alana giriş.
- Enerji sistemlerinde çalışma.
- Kazı çalışmaları.
- Sıcak işler.
- Soğuk işler.
- Yüksekte çalışma.
- Diğer potansiyel olarak tehlikeli görevler.
Çalışma izni dokümantasyonu;
- Yer ve süre dahil kapsamını tanımlar.
- Potansiyel tehlikeleri belirler.
- İşin yürütülmesi için gereken enerji kaynaklarının izolasyonunu belirler.
- Riskleri ortadan kaldırmak veya hafifletmek için alınacak kontrol tedbirlerini tanımlar.
- İşi gerçekleştirecek çalışanları belirler.
- Görevlere ilişkin risklerin ve kontrol tedbirlerinin işi gerçekleştiren tüm çalışanlara iletildiğini kaydeder.
- Sorumlu çalışan tarafından yetkilendirilir, denetlenir ve gerektiğinde geçerlilik süresi uzatılır.
İzin, sadece görev açıklamasında tanımlanan işleri yetkilendirir.
${_DKM_IZIN_DENETIM}
5.4. Çalışma İzni Uygulamaları
5.4.1. Kapalı Alan / Kap Çalışmaları
Kapalı alan/kap giriş iş izni formu: Gerekli ölçümler yapılarak, kontrollü bir şekilde çalışılmasına izin verilen belgedir. Bu form doldurulup imzalatılmadan kapalı alan çalışmalarına başlanılmaz.
- Çalışanlar iş izninde belirtilen risklerle ilgili kontrol tedbirlerini alır.
- Ortam ölçümü yapılıp yeterli oksijen sağlandığından emin olunur ve iş tamamlanana kadar ortamın havası sürekli kontrol edilir.
- Kapalı kaba giren çalışanların kontrolü amacıyla kabın giriş ağzında gözetmen bulundurulur.
- Aydınlatma uygun enerji ile sağlanır; kabloların ve bağlantılarının uygunluğu kontrol edilir.
5.4.2. Kazı Çalışmaları
Kazı iş izni formu: Gerekli birimlerden izin alınarak kazı yapılmasına verilen izin belgesidir. Bu form doldurulup imzalatılmadan kazı işlemine başlanılmaz.
- Yer altı kabloları, gaz boruları, su, kanalizasyon ve diğer dağıtım sistemlerinin yerleri belirlenir ve gerekli tedbirler alınır.
- Kazıların kenarlarına uyarı şeritleri çekilerek ikaz levhaları asılır.
- Kazı üzerinden geçişler için asgari 80 cm eninde, her iki tarafı korkuluklu geçitler kullanılır.
- Kazı alanından çıkartılan hafriyat ile kazı kenarı arasında yeterli mesafe bulundurulur.
- Çukur içerisinde potansiyel oksijen eksikliği tespiti için gaz ölçümü yapılır.
- Periyodik muayene raporu uygun olmayan iş makinası çalışmaya başlatılmaz.
5.4.3. Sıcak Çalışmalar
Sıcak / soğuk çalışma iş izni formu: Isıl işlem uygulanarak yapılan işlere verilen izin belgesidir. Bu form doldurulup imzalatılmadan sıcak işlere başlanılmaz.
- İşin başlatılmasından önce tesisin gaz testi gerçekleştirilir ve atmosfer sürekli olarak denetlenir.
- Çalışma alanı çevresinde yanma potansiyeli olan ekipmanların önlemleri alınır.
- İş izninde belirtilen kişisel koruyucu donanımlar kullanılarak işe başlanılır.
5.4.4. Soğuk Çalışmalar
Sıcak işlem yapılmadan gerekli araç-gereç kullanılarak yapılan işler için de aynı form düzenlenir; iş izninde belirtilen kontrol tedbirleri alınır ve KKD kullanılır.
5.4.5. Yüksekte Çalışmalar
Yüksekte çalışma iş izni formu doldurulup imzalatılmadan yüksekte çalışmalara başlanılmaz. Seviye farkı bulunan ve düşme sonucu yaralanma ihtimalinin oluşabileceği her türlü alanda yapılan çalışma yüksekte çalışma olarak kabul edilir.
- Yüksekte yapılması zorunlu olmayan montaj ve benzeri çalışmalar öncelikle yerde yapılır.
- Öncelikle korkuluk, platform, iskele, güvenlik ağı gibi toplu koruma tedbirleri uygulanır.
- Toplu korumanın yeterli olmadığı hallerde ankraj noktaları veya yaşam hatları oluşturularak tam vücut kemer sistemleri kullanılır.
- Yaşam hatlarının oluşturulamadığı bölgelerde sepetli vinç veya taşınabilir yüksek çalışma platformları kullanılır.
- Yüksekte güvenli çalışma donanımlarının düzenli kontrol ve bakımları yapılır.` },
      { baslik: 'SORUMLULUKLAR', tip: 'metin', metin: '{FIRMA} bünyesindeki tüm süreç yöneticileri prosedürün uygulanmasından ve uygulatılmasından sorumludur. Tüm çalışanlar (alt yükleniciler dahil) emniyetsiz işi yetkilisine bildirmekle yükümlüdür.' },
      { baslik: 'GÖZDEN GEÇİRME', tip: 'metin', metin: _DKM_PROSEDUR_GOZDEN },
      { baslik: 'YÖNETİM SİSTEMLERİ KAYITLARI ve EKLER', tip: 'metin', metin: _DKM_KAYIT_METNI + '\nKapalı Alan / Kaba Giriş İş İzni Formu\nKazı İş İzni Formu\nSıcak / Soğuk Çalışma İş İzni Formu\nYüksekte Çalışma İş İzni Formu' }
    ]
  },
  {
    id: 'p-sicak-is', grup: 'Örnek doküman', tur: 'prosedur', ad: 'Sıcak İş Prosedürü',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: 'Bu prosedürün amacı, {FIRMA} sahası içerisinde yapılan sıcak işlerde, çevreyi ve çalışanları açık alev ve parlamanın oluşturabileceği büyük tehlikelere karşı korumak, alınacak tedbirlerin yöntem, yasal sorumlulukları yerine getirme, yetki ve sorumluluklarının belirlenmesidir.' },
      { baslik: 'KAPSAM', tip: 'metin', metin: 'Bu prosedür, {FIRMA} yerleşkesindeki tüm iş birimleri ve çalışanlarını, faaliyet ve uygulamalarını kapsar.' },
      { baslik: 'REFERANSLAR', tip: 'metin', metin: _DKM_REFERANSLAR },
      { baslik: 'TANIMLAR', tip: 'metin', metin: 'Sıcak çalışma: Açık alev ve kıvılcım oluşturan kaynak, oksijenle kesme, taşlama ve benzeri tüm çalışmalar.' },
      { baslik: 'YÖNTEM', tip: 'metin', metin: `Sıcak işler başlamadan planlanır; gerekli izin formları (Sıcak / Soğuk İş İzni) hazırlanıp onay alındıktan sonra işlemlere başlanır.
Kaynak yapacak kişilerin kaynakçı sertifikalarına sahip olmaları gerekir.
Liman sahalarındaki gemi ve deniz araçlarında yapılacak sıcak çalışmalarda Limanlar Yönetmeliği madde 22 gereği liman başkanlığından izin alınır ve kıyı tesisi işletmesiyle koordinasyon sağlanır.
Sıcak çalışma alanında tedbir alındıktan sonra iş izni imzalanır.
Yarıçapı 10 m olan dairenin içinde yanıcı, parlayıcı ve patlayıcı bir madde yoksa sıcak çalışma sakıncalı değildir.
Parlama veya patlama riski varsa kaynakçının yanında yangın söndürme tüpü ve bir gözlemci bulunur. Gözlemci iş bitene kadar elinde yangın tüpü bulundurur ve çevreyi sürekli kontrol eder; iş bitiminde 15 dakika alandan ayrılmaz, 15 dakika sonra ikinci kontrol için tekrar alana döner.
Sıcak çalışma yapılan alandaki riskli bölgeler gerektiğinde yanmaz branda ile kaplanır; zemin kontrol edilir, gerekirse ıslatılır.
Kaynak yapılan yerde doğal havalandırma yetmiyorsa egzoz fanlı havalandırma yapılır.
Sıcak çalışma yapılan alana çakmak sokmak yasaktır; ortam düzenli ve temiz tutulur, toz ortadan kaldırılır.
Çalışma yerinde yangın söndürücü ve mümkünse yangın hattına bağlı su hortumu hazır bulundurulur; tüpün dolu olduğu kontrol edilir.
İşe başlamadan sıcak çalışma formu okunur, belirtilen kişisel koruyucu donanımlar (baret, reflektif yelek, emniyet ayakkabısı, kulaklık, emniyet kemeri, kaynakçı koruyucuları, yanmaz önlük, maske, eldiven) kullanılır.
İş bitiminde ekipman toplanır, alan kontrol edilip temizlenir.
Sıcak çalışma izinleri sadece 1 vardiya geçerlidir.
Yaralanma olaylarında kaza prosedürü uygulanır ve iş kazası bildirim formu doldurulur.
${_DKM_IZIN_DENETIM}` },
      { baslik: 'SORUMLULUKLAR', tip: 'metin', metin: 'Sıcak işlemin yapıldığı bölümün sorumluları, Bakım ve Onarım Müdürlüğü, işi yapan kişiler, işlemi yapan alt yükleniciler, liman sahasında gemilerde yapılan sıcak işlerde gemi kaptanları, iş sağlığı ve güvenliği uzmanları ve fabrika güvenlik birimi sorumluları.' },
      { baslik: 'GÖZDEN GEÇİRME', tip: 'metin', metin: _DKM_PROSEDUR_GOZDEN },
      { baslik: 'YÖNETİM SİSTEMLERİ KAYITLARI ve EKLER', tip: 'metin', metin: _DKM_KAYIT_METNI + '\nSıcak / Soğuk Çalışma İş İzni Formu' }
    ]
  },
  {
    id: 't-yuksekte', grup: 'Örnek doküman', tur: 'talimat', ad: 'Yüksekte Çalışma Talimatı',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: 'Yüksekte yapılan çalışmalarda çalışanların düşme veya nesne düşmesi sonucu yaralanmalarını önlemek, emniyetli çalışma koşullarını sağlamak ve koruyucu tedbirleri belirlemektir.' },
      { baslik: 'KAPSAM', tip: 'metin', metin: 'Bu talimat, {FIRMA} tesis sahası içerisinde 2 metreden daha fazla seviye farkı olan alanlarda yapılan bakım, onarım, temizlik, montaj, boyama, kontrol ve benzeri tüm işleri kapsar.' },
      { baslik: 'TANIMLAR', tip: 'metin', metin: 'Yüksekte çalışma: Düşme halinde yaralanma riski bulunan 2 m üzerindeki çalışmalar.\nYaşam hattı: Kişisel düşüş durdurma sistemlerinin bağlandığı yatay veya dikey hat.\nEmniyet kemeri: Düşmeyi durdurma sisteminin bir parçası olan tam vücut tipi donanım.\nToplu koruma sistemi: Düşmeyi önleyen korkuluk, platform, iskele, güvenlik ağı vb. düzenekler.' },
      { baslik: 'YÖNTEM', tip: 'metin', metin: `4.1. Genel Kurallar
a) Yüksekte çalışacak personel yüksekte çalışma eğitimi almış, sağlık raporu uygun olan kişilerden seçilir.
b) Çalışma alanı düzenli, temiz ve kaymaz olmalıdır; yağ, malzeme artığı, kablo vb. engeller kaldırılır.
c) Zorunlu olmayan montaj işlemleri zeminde hazırlanarak yükseğe kaldırılır.
d) Çalışma sırasında şakalaşmak, koşmak, tırmanmak, emniyetsiz geçişler yapmak yasaktır.
e) Hava şartları çalışma güvenliğini engelliyorsa çalışma durdurulur.
4.2. Koruma Hiyerarşisi
a) Toplu Koruma Tedbirleri: Korkuluk, platform, bariyer, iskele, güvenlik ağı, hava yastığı.
b) Kişisel Koruma: Tam vücut tipi emniyet kemeri, enerji sönümleyici, yaşam hattı bağlantısı.
4.3. Ekipman Kontrolleri
a) Emniyet kemerleri, karabinalar, halat tutucular her işe başlamadan önce kontrol edilir.
b) Hasar, yıpranma, deformasyon tespit edilirse ekipman kullanılmadan yenisiyle değiştirilir.
c) Yaşam hatları yetkili kişi tarafından testten geçmiş olmalıdır.
d) Ekipmanların yıllık periyodik kontrolleri yapılmış ve kayıt altına alınmış olmalıdır.
4.4. Çalışma Organizasyonu
a) Çalışmaya başlanmadan önce Yüksekte Çalışma İzni Formu düzenlenir.
b) Gözcü personel, çalışma süresince gözlem yapar ve iletişimi sağlar.
c) Gerektiğinde mobil platform, sepetli vinç veya iskele kullanılır; operatör yetkinliği aranır.
4.5. İskele Kullanımı ve Güvenliği
a) İskele kurulumu, sökümü ve değişiklikleri yalnızca eğitimli ve yetkilendirilmiş personel tarafından yapılır.
b) İskeleler İSG onayı olmadan kullanılmaz; her iskeleye görünür bir yere iskele etiketi asılır.
c) Yeşil Etiket: Kurulumu tamamlanmış, denetimden geçmiş, güvenli kullanıma uygun.
d) Sarı Etiket: Eksiklikler tespit edilmiş, sınırlı veya kontrollü kullanım izni var.
e) Kırmızı Etiket: Tamamlanmamış veya güvensiz; kullanmak kesinlikle yasak.
f) İskeleler ilk kurulum sonrası, haftalık olarak ve şiddetli hava olayları sonrasında denetlenir.
g) Çalışma platformlarında korkuluklar, topuk levhaları ve bağlantı elemanları tam olmalıdır.
h) İskeleye aşırı yükleme yapılmaz; her iskelede emniyetli erişim yolu bulunur.` },
      { baslik: 'SORUMLULUK', tip: 'metin', metin: 'İSG Birimi: Eğitim, denetim ve periyodik kontrol süreçlerini koordine eder.\nBölüm Amirleri: Çalışma öncesinde risk analizi yapar, gerekli izinleri alır.\nÇalışanlar: Talimatta belirtilen tüm güvenlik önlemlerine uyar, uygunsuzlukları bildirir.\nYüklenici Firmalar: {FIRMA} İSG kurallarına ve talimatlarına tam olarak uymakla yükümlüdür.' },
      { baslik: 'KULLANILACAK KİŞİSEL KORUYUCU DONANIMLAR', tip: 'metin', metin: 'Baret, Tam Vücut Tipi Emniyet Kemeri, Kaymaz Tabanlı Güvenlik Ayakkabısı, Eldiven (kaymaz yüzeyli)' },
      { baslik: 'ÇEVRE ETKİ DEĞERLENDİRMESİ', tip: 'metin', metin: '' },
      { baslik: 'GÖZDEN GEÇİRME', tip: 'metin', metin: _DKM_TALIMAT_GOZDEN },
      { baslik: 'YÖNETİM SİSTEMLERİ KAYITLARI ve EKLER', tip: 'metin', metin: 'Yüksekte Çalışma İş İzni Formu' }
    ]
  },
  {
    id: 't-kkd', grup: 'Örnek doküman', tur: 'talimat', ad: 'Kişisel Koruyucu Donanım Talimatı',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: 'Bu talimatın amacı; {FIRMA} ve bağlı sahalarında yürütülen tüm faaliyetlerde, çalışanların maruz kalabileceği risklere karşı kişisel koruyucu donanımların (KKD) doğru seçilmesi, eksiksiz kullanılması, denetlenmesi ve kullanımının zorunlu hale getirilmesi esaslarını belirlemektir. KKD kullanımı bir tercih değil, yasal zorunluluktur.' },
      { baslik: 'KAPSAM', tip: 'metin', metin: 'Bu talimat; {FIRMA} bünyesinde çalışan tüm kadrolu personeli, alt işveren çalışanlarını, geçici personel, stajyer ve çırakları ve tesis sahasına giren ziyaretçileri kapsar.\nDayanak: 6331 sayılı İş Sağlığı ve Güvenliği Kanunu, Kişisel Koruyucu Donanımların İşyerlerinde Kullanılması Hakkında Yönetmelik, İş Sağlığı ve Güvenliği Risk Değerlendirmesi Yönetmeliği.' },
      { baslik: 'TANIMLAR', tip: 'metin', metin: 'KKD: Çalışanı, yapılan işten kaynaklanan bir veya birden fazla riske karşı koruyan kişisel koruyucu donanımlar.\nKKD İhlali: Risk değerlendirmesi ve talimatlarla belirlenmiş KKD\'nin kullanılmaması, eksik veya yanlış kullanılması.' },
      { baslik: 'YÖNTEM', tip: 'metin', metin: `Bu talimat, saha uygulamaları, risk değerlendirmeleri ve iş izin sistemi esas alınarak uygulanır.
4.1. KKD Seçimi ve Zorunluluğu
Kullanılacak KKD'ler risk değerlendirmesine göre belirlenir. Tüm KKD'ler CE belgeli ve ilgili EN standartlarına uygun olur. Risk bulunan alanlarda KKD'siz çalışma kesinlikle yasaktır; KKD kullanmayan personelin çalışması durdurulur.
4.2. KKD Teslimi ve Kayıt
KKD'ler zimmet karşılığı teslim edilir. Teslim edilen KKD'lerin kullanımı çalışanın sorumluluğundadır. Kaybolan veya hasar gören KKD derhal amire bildirilir.
4.3. Denetim
KKD kullanımı saha denetimleri ile sürekli kontrol edilir. Amirler KKD kullanımından birinci derecede sorumludur. Denetimlerde tespit edilen uygunsuzluklar kayıt altına alınır.
4.4. KKD İhlali ve Disiplin
KKD kullanmayan veya eksik kullanan personel uyarılır. İhlaller İSG Birimi tarafından tutanak altına alınır. Tekrar eden ihlaller disiplin hükümlerine göre değerlendirilir.
4.5. İş İzni ile Yapılan Çalışmalarda KKD Kullanımı
İş izinli çalışmalarda kullanılacak KKD'ler İş İzin Formu üzerinde açıkça belirtilir; eksiksiz kullanılmadan işe başlanamaz, kullanılmaması durumunda çalışma derhal durdurulur.
4.6. Kimyasal Hatlarda ve Ekipmanlarda Bakım-Onarım Çalışmaları
Kimyasal madde bulunan veya bulunma ihtimali olan hat, tank, pompa, vana ve ekipmanlarda asgari olarak:
- Kimyasala dayanıklı tam yüz siperi,
- Kimyasala dayanıklı tam yüz maskesi (gaz/buhar riskine uygun filtreli veya temiz hava sistemli),
- Kimyasala dayanıklı koruyucu tulum, çizme ve eldiven kullanılır.
Kimyasal hatlarda yalnızca gözlük yeterli kabul edilmez; yüz, vücut, göz ve solunum koruması birlikte sağlanır.
4.7. Gaz Çıkışı, Sızıntı ve Atmosferik Risk Bulunan Çalışmalar
Zararlı gaz, buhar veya oksijen yetersizliği riski bulunan alanlarda tam yüz maskesi veya uygun solunum sistemi kullanılır; filtre tipi gazın cinsine uygun belirlenir. Solunum koruyucu olmadan bu alanlara girilmesi kesinlikle yasaktır.
4.8. Toz Çıkaran İşlerde KKD Kullanımı
Kesme, taşlama, söküm, yükleme ve boşaltma gibi toz oluşan işlerde uygun tip toz maskesi kullanılır; kirlenmiş veya hasar görmüş maskeler derhal değiştirilir.
4.9. KKD'lerin Doğru Kullanımının Öğrenilmesi
Çalışanlar kendilerine verilen KKD'lerin doğru kullanımını öğrenmekle yükümlüdür. KKD'nin yanlış kullanımı, KKD takılmış olsa dahi ihlal kabul edilir.` },
      { baslik: 'SORUMLULUK', tip: 'metin', metin: 'İşveren / İşveren Vekili: Risklere uygun KKD\'leri temin etmek, denetlemek ve yaptırım uygulamak.\nYöneticiler ve Amirler: KKD\'siz çalışmaya izin vermemek.\nÇalışanlar: Kendilerine teslim edilen KKD\'leri talimatlara uygun kullanmak ve muhafaza etmek.' },
      { baslik: 'KULLANILACAK KİŞİSEL KORUYUCU DONANIMLAR', tip: 'metin', metin: 'Baret, koruyucu gözlük, yüz siperi, kaynakçı maskesi, toz maskesi, filtreli yarım/tam yüz maskesi, temiz hava solunum seti, kimyasala ve ısıya dayanıklı eldiven, koruyucu burunlu emniyet ayakkabısı, kimyasala dayanıklı çizme ve tulum, emniyet kemeri, kulak tıkacı, kulaklık, reflektif yelek ve yapılacak işe özel diğer KKD\'ler.' },
      { baslik: 'ÇEVRE ETKİ DEĞERLENDİRMESİ', tip: 'metin', metin: '' },
      { baslik: 'GÖZDEN GEÇİRME', tip: 'metin', metin: _DKM_TALIMAT_GOZDEN },
      { baslik: 'YÖNETİM SİSTEMLERİ KAYITLARI ve EKLER', tip: 'metin', metin: '' }
    ]
  },
  {
    id: 't-basincli-su', grup: 'Örnek doküman', tur: 'talimat', ad: 'Basınçlı Su Makinası Güvenli Kullanım Talimatı',
    bolumler: [
      { baslik: 'AMAÇ', tip: 'metin', metin: 'Bu talimatın amacı; {FIRMA} bünyesinde kullanılan basınçlı su makinelerinin, çalışanların sağlığı ve güvenliği gözetilerek doğru ve güvenli şekilde kullanılmasını sağlamak, olası iş kazalarının önüne geçmektir.' },
      { baslik: 'KAPSAM', tip: 'metin', metin: 'Bu talimat; {FIRMA} sahasında bulunan tüm basınçlı su makineleri ile yapılan araç, ekipman ve saha temizlik çalışmalarını kapsar.' },
      { baslik: 'TANIMLAR', tip: 'metin', metin: 'Basınçlı Su Makinesi: Suyu yüksek basınçla püskürterek temizlik yapılmasını sağlayan elektrikli temizlik ekipmanı.\nKKD: Çalışanların karşılaşabileceği risklere karşı kullanılan kişisel koruyucu donanımlar.' },
      { baslik: 'YÖNTEM', tip: 'metin', metin: `1) Çalışmaya başlamadan önce makinenin genel durumu, hortumlar ve bağlantı noktaları kontrol edilir.
2) Arıza, hasar veya kaçak görülmesi durumunda makine kullanılmaz, durum ilgili birime bildirilir.
3) Hortumlar, çalışanların takılmasına, ezilmesine veya araç geçişlerinde hasar görmesine neden olmayacak şekilde yerleştirilir.
4) Su giriş vanası açılarak suyun düzgün ve kesintisiz geldiği kontrol edilir.
5) Elektrik ara kablosunda ezilme, kesik, yanık, izolasyon zafiyeti veya ek yeri varsa makine çalıştırılmaz.
6) Ara kablo su birikintilerinden, ıslak zeminlerden ve keskin kenarlardan uzak yerleştirilir.
7) Elektrik panosundan makineye ait şalter kuru elle ve güvenli şekilde açılır.
8) Basınç göstergesi kontrol edilir; çalışma basıncı dışına çıkılırsa makine durdurulur.
9) Su tabancası güvenli bir yöne tutulur, çevrede başka çalışan bulunmadığından emin olunduktan sonra makine çalıştırılır.
10) Temizlik sırasında su jeti yüzeye en az 40 cm mesafeden uygulanır.
11) Basınçlı su insanlara, hayvanlara, elektrikli ekipmanlara ve elektrik panolarına kesinlikle yöneltilmez.
12) Çalışma sırasında su tabancası kontrolsüz bırakılmaz, tetik kilidi varsa kullanılır.
13) İş tamamlandığında makine kapatılır, elektrik şalteri ve su vanası kapatılır.
14) Basınç tamamen düştükten sonra hortum ve tabanca sökülür; ekipmanlar temizlenerek uygun yerlere kaldırılır.` },
      { baslik: 'SORUMLULUK', tip: 'metin', metin: 'Makineyi kullanan personel, bu talimata uygun çalışmaktan ve gerekli kontrolleri yapmaktan sorumludur.\nBirim amirleri, talimatın sahada uygulanmasını sağlamak ve denetlemekle sorumludur.\nBakım birimi, makinenin güvenli ve çalışır durumda olmasını sağlamakla sorumludur.' },
      { baslik: 'KULLANILACAK KİŞİSEL KORUYUCU DONANIMLAR', tip: 'metin', metin: 'Çizme, su geçirmez tulum, koruyucu gözlük veya yüz siperi, eldiven.' },
      { baslik: 'ÇEVRE ETKİ DEĞERLENDİRMESİ', tip: 'metin', metin: 'Temizlik sırasında gereksiz su kullanımından kaçınılır.\nKullanılan deterjan ve temizlik malzemeleri kontrollü şekilde kullanılır.\nAtık suların çevreye zarar vermeden uygun drenaj sistemlerine verilmesi sağlanır.' },
      { baslik: 'GÖZDEN GEÇİRME', tip: 'metin', metin: _DKM_TALIMAT_GOZDEN },
      { baslik: 'YÖNETİM SİSTEMLERİ KAYITLARI ve EKLER', tip: 'metin', metin: '' }
    ]
  },
  {
    id: 'f-ramak-kala', grup: 'Örnek doküman', tur: 'form', ad: 'Tehlike ve Ramak Kala Bildirim Formu',
    bolumler: [
      { baslik: '', tip: 'secenek', metin: 'RAMAK KALA BİLDİRİMİ\nTEHLİKE BİLDİRİMİ' },
      { baslik: '', tip: 'alanlar', metin: 'Ad Soyad: | Görev:' },
      { baslik: 'OLAYI VEYA TEHLİKEYİ ANLATINIZ, ÖNERİNİZ VARSA BELİRTİNİZ.', tip: 'kutu', metin: '', satir: 6 },
      { baslik: 'İSG GÖRÜŞÜ', tip: 'kutu', metin: '', satir: 6 },
      { baslik: 'YAPILACAK FAALİYETLER', tip: 'kutu', metin: '', satir: 6 },
      { baslik: '', tip: 'alanlar', metin: 'Termin Tarihi:' },
      { baslik: 'YAPILAN FAALİYET UYGUN MU? (İSG TARAFINDAN KONTROL EDİLİR)', tip: 'secenek', metin: 'EVET\nHAYIR' },
      { baslik: '', tip: 'alanlar', metin: 'Kontrol Tarihi:\nAçıklama:' },
      { baslik: '', tip: 'imza', metin: 'Bildiren\nİSG Uzmanı\nİşin Sorumlusu' }
    ]
  },
  {
    id: 'l-dokuman-listesi', grup: 'Örnek doküman', tur: 'liste', ad: 'Geçerli Doküman Takip Listesi',
    bolumler: [
      { baslik: '', tip: 'tablo', metin: 'Doküman No | Doküman Adı | Sürüm No | Sürüm Tarihi | Sorumlu Birim | Dağıtım', satir: 20 }
    ]
  }
];
