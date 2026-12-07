(() => {
  'use strict';

  let PROGRESS_KEY = 'pratama-kanji-progress-v1';
  const LEGACY_CARDS_KEY = 'pusatkita-flashcards-v1';
  const SCORE_KEY = 'pusatkita-flashcards-score-v1';
  let CORRECTION_KEY = 'pratama-kanji-corrections-n5-v1';
  const LEVELS = [['Pemula',0],['Penjelajah',100],['Pembelajar',250],['Menengah',500],['Mahir',800],['Master',1200]];

  // 103 karakter Kanji N5 dari daftar pembelajaran rekonstruksi; JLPT tidak menerbitkan daftar resmi sejak 2010.
  const KANJI_N5 = [
    {k:'一',meaning:'satu',on:['イチ','イツ'],kun:['ひと','ひと.つ'],strokes:1,words:[['一つ','ひとつ','satu buah'],['一日','いちにち','satu hari']]},
    {k:'二',meaning:'dua',on:['ニ'],kun:['ふた','ふた.つ'],strokes:2,words:[['二人','ふたり','dua orang'],['二月','にがつ','Februari']]},
    {k:'三',meaning:'tiga',on:['サン'],kun:['み','み.つ','みっ.つ'],strokes:3,words:[['三つ','みっつ','tiga buah'],['三月','さんがつ','Maret']]},
    {k:'四',meaning:'empat',on:['シ'],kun:['よ','よ.つ','よっ.つ','よん'],strokes:5,words:[['四つ','よっつ','empat buah'],['四月','しがつ','April']]},
    {k:'五',meaning:'lima',on:['ゴ'],kun:['いつ','いつ.つ'],strokes:4,words:[['五つ','いつつ','lima buah'],['五月','ごがつ','Mei']]},
    {k:'六',meaning:'enam',on:['ロク'],kun:['む','む.つ','むっ.つ','むい'],strokes:4,words:[['六つ','むっつ','enam buah'],['六月','ろくがつ','Juni']]},
    {k:'七',meaning:'tujuh',on:['シチ'],kun:['なな','なな.つ','なの'],strokes:2,words:[['七つ','ななつ','tujuh buah'],['七月','しちがつ','Juli']]},
    {k:'八',meaning:'delapan',on:['ハチ'],kun:['や','や.つ','やっ.つ','よう'],strokes:2,words:[['八つ','やっつ','delapan buah'],['八月','はちがつ','Agustus']]},
    {k:'九',meaning:'sembilan',on:['キュウ','ク'],kun:['ここの','ここの.つ'],strokes:2,words:[['九つ','ここのつ','sembilan buah'],['九月','くがつ','September']]},
    {k:'十',meaning:'sepuluh',on:['ジュウ','ジッ'],kun:['とお','と'],strokes:2,words:[['十','じゅう','sepuluh'],['十月','じゅうがつ','Oktober']]},
    {k:'百',meaning:'seratus',on:['ヒャク'],kun:[],strokes:6,words:[['百円','ひゃくえん','seratus yen'],['三百','さんびゃく','tiga ratus']]},
    {k:'千',meaning:'seribu',on:['セン'],kun:['ち'],strokes:3,words:[['千円','せんえん','seribu yen'],['三千','さんぜん','tiga ribu']]},
    {k:'万',meaning:'sepuluh ribu',on:['マン','バン'],kun:[],strokes:3,words:[['一万','いちまん','sepuluh ribu'],['一万円','いちまんえん','sepuluh ribu yen']]},
    {k:'円',meaning:'yen; lingkaran',on:['エン'],kun:['まる.い'],strokes:4,words:[['百円','ひゃくえん','seratus yen'],['円','えん','yen']]},
    {k:'日',meaning:'hari; matahari',on:['ニチ','ジツ'],kun:['ひ','か'],strokes:4,words:[['日本','にほん','Jepang'],['日曜日','にちようび','Minggu'],['毎日','まいにち','setiap hari']]},
    {k:'月',meaning:'bulan',on:['ゲツ','ガツ'],kun:['つき'],strokes:4,words:[['月曜日','げつようび','Senin'],['一月','いちがつ','Januari']]},
    {k:'火',meaning:'api',on:['カ'],kun:['ひ'],strokes:4,words:[['火曜日','かようび','Selasa'],['火山','かざん','gunung berapi']]},
    {k:'水',meaning:'air',on:['スイ'],kun:['みず'],strokes:4,words:[['水曜日','すいようび','Rabu'],['水','みず','air']]},
    {k:'木',meaning:'pohon; kayu',on:['モク','ボク'],kun:['き','こ'],strokes:4,words:[['木曜日','もくようび','Kamis'],['木','き','pohon']]},
    {k:'金',meaning:'emas; uang',on:['キン','コン'],kun:['かね','かな'],strokes:8,words:[['金曜日','きんようび','Jumat'],['お金','おかね','uang']]},
    {k:'土',meaning:'tanah',on:['ド','ト'],kun:['つち'],strokes:3,words:[['土曜日','どようび','Sabtu'],['土','つち','tanah']]},
    {k:'年',meaning:'tahun',on:['ネン'],kun:['とし'],strokes:6,words:[['今年','ことし','tahun ini'],['一年','いちねん','satu tahun']]},
    {k:'時',meaning:'waktu; jam',on:['ジ'],kun:['とき'],strokes:10,words:[['時間','じかん','waktu'],['三時','さんじ','pukul tiga']]},
    {k:'分',meaning:'menit; bagian',on:['ブン','フン','ブ'],kun:['わ.かる','わ.ける'],strokes:4,words:[['五分','ごふん','lima menit'],['十分','じゅっぷん','sepuluh menit']]},
    {k:'半',meaning:'setengah',on:['ハン'],kun:['なか.ば'],strokes:5,words:[['半分','はんぶん','setengah'],['三時半','さんじはん','pukul setengah empat']]},
    {k:'今',meaning:'sekarang',on:['コン','キン'],kun:['いま'],strokes:4,words:[['今日','きょう','hari ini'],['今週','こんしゅう','minggu ini']]},
    {k:'人',meaning:'orang',on:['ジン','ニン'],kun:['ひと'],strokes:2,words:[['日本人','にほんじん','orang Jepang'],['三人','さんにん','tiga orang']]},
    {k:'子',meaning:'anak',on:['シ','ス'],kun:['こ'],strokes:3,words:[['子ども','こども','anak-anak'],['女の子','おんなのこ','anak perempuan']]},
    {k:'大',meaning:'besar',on:['ダイ','タイ'],kun:['おお.きい','おお'],strokes:3,words:[['大学','だいがく','universitas'],['大きい','おおきい','besar']]},
    {k:'小',meaning:'kecil',on:['ショウ'],kun:['ちい.さい','こ','お'],strokes:3,words:[['小学校','しょうがっこう','sekolah dasar'],['小さい','ちいさい','kecil']]},

    {k:'国',meaning:'negara',on:['コク'],kun:['くに'],strokes:8,words:[['国','くに','negara'],['外国','がいこく','negara asing']]},
    {k:'会',meaning:'bertemu; pertemuan',on:['カイ','エ'],kun:['あ.う'],strokes:6,words:[['会社','かいしゃ','perusahaan'],['会う','あう','bertemu']]},
    {k:'本',meaning:'buku; asal',on:['ホン'],kun:['もと'],strokes:5,words:[['本','ほん','buku'],['日本','にほん','Jepang']]},
    {k:'中',meaning:'dalam; tengah',on:['チュウ'],kun:['なか','うち'],strokes:4,words:[['中','なか','di dalam'],['中国','ちゅうごく','Tiongkok']]},
    {k:'長',meaning:'panjang; ketua',on:['チョウ'],kun:['なが.い','おさ'],strokes:8,words:[['長い','ながい','panjang'],['社長','しゃちょう','direktur']]},
    {k:'出',meaning:'keluar; muncul',on:['シュツ','スイ'],kun:['で.る','だ.す'],strokes:5,words:[['出る','でる','keluar'],['出口','でぐち','pintu keluar']]},
    {k:'行',meaning:'pergi; melakukan',on:['コウ','ギョウ'],kun:['い.く','おこな.う'],strokes:6,words:[['行く','いく','pergi'],['銀行','ぎんこう','bank']]},
    {k:'社',meaning:'perusahaan; kuil',on:['シャ'],kun:['やしろ'],strokes:7,words:[['会社','かいしゃ','perusahaan'],['神社','じんじゃ','kuil Shinto']]},
    {k:'見',meaning:'melihat',on:['ケン'],kun:['み.る','み.える','み.せる'],strokes:7,words:[['見る','みる','melihat'],['見学','けんがく','kunjungan belajar']]},
    {k:'後',meaning:'belakang; setelah',on:['ゴ','コウ'],kun:['あと','うし.ろ','のち'],strokes:9,words:[['後ろ','うしろ','belakang'],['午後','ごご','sore; PM']]},
    {k:'前',meaning:'depan; sebelum',on:['ゼン'],kun:['まえ'],strokes:9,words:[['前','まえ','depan'],['午前','ごぜん','pagi; AM']]},
    {k:'生',meaning:'hidup; lahir',on:['セイ','ショウ'],kun:['い.きる','う.まれる','なま'],strokes:5,words:[['学生','がくせい','pelajar'],['先生','せんせい','guru']]},
    {k:'間',meaning:'ruang; antara; waktu',on:['カン','ケン'],kun:['あいだ','ま'],strokes:12,words:[['時間','じかん','waktu'],['一週間','いっしゅうかん','satu minggu']]},
    {k:'上',meaning:'atas; naik',on:['ジョウ','ショウ'],kun:['うえ','あ.がる','のぼ.る'],strokes:3,words:[['上','うえ','atas'],['上手','じょうず','pandai']]},
    {k:'東',meaning:'timur',on:['トウ'],kun:['ひがし'],strokes:8,words:[['東','ひがし','timur'],['東京','とうきょう','Tokyo']]},
    {k:'新',meaning:'baru',on:['シン'],kun:['あたら.しい','あら.た','にい'],strokes:13,words:[['新しい','あたらしい','baru'],['新聞','しんぶん','koran']]},
    {k:'入',meaning:'masuk',on:['ニュウ'],kun:['い.る','い.れる','はい.る'],strokes:2,words:[['入る','はいる','masuk'],['入口','いりぐち','pintu masuk']]},
    {k:'立',meaning:'berdiri',on:['リツ','リュウ'],kun:['た.つ','た.てる'],strokes:5,words:[['立つ','たつ','berdiri'],['立入禁止','たちいりきんし','dilarang masuk']]},
    {k:'手',meaning:'tangan',on:['シュ'],kun:['て','た'],strokes:4,words:[['手','て','tangan'],['上手','じょうず','pandai']]},
    {k:'学',meaning:'belajar; ilmu',on:['ガク'],kun:['まな.ぶ'],strokes:8,words:[['学校','がっこう','sekolah'],['学生','がくせい','pelajar']]},
    {k:'高',meaning:'tinggi; mahal',on:['コウ'],kun:['たか.い','たか'],strokes:10,words:[['高い','たかい','tinggi; mahal'],['高校','こうこう','SMA']]},
    {k:'目',meaning:'mata; urutan',on:['モク','ボク'],kun:['め','ま'],strokes:5,words:[['目','め','mata'],['目的','もくてき','tujuan']]},
    {k:'外',meaning:'luar',on:['ガイ','ゲ'],kun:['そと','ほか','はず.す'],strokes:5,words:[['外国','がいこく','negara asing'],['外','そと','luar']]},
    {k:'言',meaning:'berkata; kata',on:['ゲン','ゴン'],kun:['い.う','こと'],strokes:7,words:[['言う','いう','berkata'],['言葉','ことば','kata; bahasa']]},
    {k:'下',meaning:'bawah; turun',on:['カ','ゲ'],kun:['した','さ.がる','くだ.る'],strokes:3,words:[['下','した','bawah'],['地下鉄','ちかてつ','kereta bawah tanah']]},
    {k:'来',meaning:'datang; berikutnya',on:['ライ'],kun:['く.る','き.ます','こ.ない'],strokes:7,words:[['来る','くる','datang'],['来年','らいねん','tahun depan']]},
    {k:'気',meaning:'semangat; udara; perasaan',on:['キ','ケ'],kun:['いき'],strokes:6,words:[['元気','げんき','sehat; bersemangat'],['天気','てんき','cuaca']]},
    {k:'山',meaning:'gunung',on:['サン','セン'],kun:['やま'],strokes:3,words:[['山','やま','gunung'],['富士山','ふじさん','Gunung Fuji']]},
    {k:'話',meaning:'bicara; cerita',on:['ワ'],kun:['はな.す','はなし'],strokes:13,words:[['話す','はなす','berbicara'],['電話','でんわ','telepon']]},
    {k:'多',meaning:'banyak',on:['タ'],kun:['おお.い'],strokes:6,words:[['多い','おおい','banyak'],['多分','たぶん','mungkin']]},
    {k:'安',meaning:'murah; aman; tenang',on:['アン'],kun:['やす.い'],strokes:6,words:[['安い','やすい','murah'],['安全','あんぜん','aman']]},
    {k:'女',meaning:'perempuan; wanita',on:['ジョ','ニョ'],kun:['おんな','め'],strokes:3,words:[['女','おんな','perempuan'],['女の子','おんなのこ','anak perempuan']]},
    {k:'北',meaning:'utara',on:['ホク'],kun:['きた'],strokes:5,words:[['北','きた','utara'],['北海道','ほっかいどう','Hokkaido']]},
    {k:'午',meaning:'siang; tengah hari',on:['ゴ'],kun:['うま'],strokes:4,words:[['午前','ごぜん','pagi; AM'],['午後','ごご','sore; PM']]},
    {k:'書',meaning:'menulis',on:['ショ'],kun:['か.く'],strokes:10,words:[['書く','かく','menulis'],['辞書','じしょ','kamus']]},
    {k:'先',meaning:'sebelum; depan; lebih dahulu',on:['セン'],kun:['さき'],strokes:6,words:[['先生','せんせい','guru'],['先週','せんしゅう','minggu lalu']]},
    {k:'名',meaning:'nama; terkenal',on:['メイ','ミョウ'],kun:['な'],strokes:6,words:[['名前','なまえ','nama'],['有名','ゆうめい','terkenal']]},
    {k:'川',meaning:'sungai',on:['セン'],kun:['かわ'],strokes:3,words:[['川','かわ','sungai'],['小川','おがわ','sungai kecil']]},
    {k:'道',meaning:'jalan; arah',on:['ドウ','トウ'],kun:['みち'],strokes:12,words:[['道','みち','jalan'],['北海道','ほっかいどう','Hokkaido']]},
    {k:'男',meaning:'laki-laki; pria',on:['ダン','ナン'],kun:['おとこ'],strokes:7,words:[['男','おとこ','laki-laki'],['男の子','おとこのこ','anak laki-laki']]},
    {k:'西',meaning:'barat',on:['セイ','サイ'],kun:['にし'],strokes:6,words:[['西','にし','barat'],['西口','にしぐち','pintu barat']]},
    {k:'電',meaning:'listrik',on:['デン'],kun:[],strokes:13,words:[['電話','でんわ','telepon'],['電車','でんしゃ','kereta listrik']]},
    {k:'口',meaning:'mulut; pintu masuk',on:['コウ','ク'],kun:['くち'],strokes:3,words:[['口','くち','mulut'],['入口','いりぐち','pintu masuk']]},
    {k:'少',meaning:'sedikit',on:['ショウ'],kun:['すく.ない','すこ.し'],strokes:4,words:[['少し','すこし','sedikit'],['少ない','すくない','sedikit jumlahnya']]},
    {k:'校',meaning:'sekolah',on:['コウ'],kun:[],strokes:10,words:[['学校','がっこう','sekolah'],['高校','こうこう','SMA']]},
    {k:'語',meaning:'bahasa; kata',on:['ゴ'],kun:['かた.る','かた.らう'],strokes:14,words:[['日本語','にほんご','bahasa Jepang'],['英語','えいご','bahasa Inggris']]},
    {k:'空',meaning:'langit; kosong',on:['クウ'],kun:['そら','あ.く','から'],strokes:8,words:[['空','そら','langit'],['空港','くうこう','bandara']]},
    {k:'聞',meaning:'mendengar; bertanya',on:['ブン','モン'],kun:['き.く','き.こえる'],strokes:14,words:[['聞く','きく','mendengar; bertanya'],['新聞','しんぶん','koran']]},
    {k:'食',meaning:'makan; makanan',on:['ショク','ジキ'],kun:['た.べる','く.う'],strokes:9,words:[['食べる','たべる','makan'],['食事','しょくじ','makan; hidangan']]},
    {k:'車',meaning:'mobil; kendaraan',on:['シャ'],kun:['くるま'],strokes:7,words:[['車','くるま','mobil'],['電車','でんしゃ','kereta listrik']]},
    {k:'何',meaning:'apa',on:['カ'],kun:['なに','なん'],strokes:7,words:[['何','なに','apa'],['何人','なんにん','berapa orang']]},
    {k:'南',meaning:'selatan',on:['ナン','ナ'],kun:['みなみ'],strokes:9,words:[['南','みなみ','selatan'],['南口','みなみぐち','pintu selatan']]},
    {k:'足',meaning:'kaki; cukup',on:['ソク'],kun:['あし','た.りる','た.す'],strokes:7,words:[['足','あし','kaki'],['足りる','たりる','cukup']]},
    {k:'店',meaning:'toko',on:['テン'],kun:['みせ'],strokes:8,words:[['店','みせ','toko'],['店員','てんいん','pegawai toko']]},
    {k:'毎',meaning:'setiap',on:['マイ'],kun:['ごと'],strokes:6,words:[['毎日','まいにち','setiap hari'],['毎週','まいしゅう','setiap minggu']]},
    {k:'白',meaning:'putih',on:['ハク','ビャク'],kun:['しろ','しろ.い'],strokes:5,words:[['白い','しろい','putih'],['白紙','はくし','kertas kosong']]},
    {k:'古',meaning:'lama; kuno',on:['コ'],kun:['ふる.い'],strokes:5,words:[['古い','ふるい','lama'],['中古','ちゅうこ','bekas']]},
    {k:'天',meaning:'langit; surga',on:['テン'],kun:['あめ','あま'],strokes:4,words:[['天気','てんき','cuaca'],['天国','てんごく','surga']]},
    {k:'買',meaning:'membeli',on:['バイ'],kun:['か.う'],strokes:12,words:[['買う','かう','membeli'],['買い物','かいもの','belanja']]},
    {k:'週',meaning:'minggu (pekan)',on:['シュウ'],kun:[],strokes:11,words:[['今週','こんしゅう','minggu ini'],['来週','らいしゅう','minggu depan']]},
    {k:'母',meaning:'ibu',on:['ボ'],kun:['はは','かあ'],strokes:5,words:[['母','はは','ibu (sendiri)'],['お母さん','おかあさん','ibu']]},
    {k:'花',meaning:'bunga',on:['カ'],kun:['はな'],strokes:7,words:[['花','はな','bunga'],['花火','はなび','kembang api']]},
    {k:'右',meaning:'kanan',on:['ウ','ユウ'],kun:['みぎ'],strokes:5,words:[['右','みぎ','kanan'],['右手','みぎて','tangan kanan']]},
    {k:'読',meaning:'membaca',on:['ドク','トク','トウ'],kun:['よ.む'],strokes:14,words:[['読む','よむ','membaca'],['読書','どくしょ','membaca buku']]},
    {k:'友',meaning:'teman',on:['ユウ'],kun:['とも'],strokes:4,words:[['友だち','ともだち','teman'],['友人','ゆうじん','teman']]},
    {k:'左',meaning:'kiri',on:['サ','シャ'],kun:['ひだり'],strokes:5,words:[['左','ひだり','kiri'],['左手','ひだりて','tangan kiri']]},
    {k:'休',meaning:'istirahat; libur',on:['キュウ'],kun:['やす.む','やす.まる','やす.める'],strokes:6,words:[['休む','やすむ','beristirahat'],['休日','きゅうじつ','hari libur']]},
    {k:'父',meaning:'ayah',on:['フ'],kun:['ちち','とう'],strokes:4,words:[['父','ちち','ayah (sendiri)'],['お父さん','おとうさん','ayah']]},
    {k:'駅',meaning:'stasiun',on:['エキ'],kun:[],strokes:14,words:[['駅','えき','stasiun'],['駅前','えきまえ','depan stasiun']]},
    {k:'雨',meaning:'hujan',on:['ウ'],kun:['あめ','あま'],strokes:8,words:[['雨','あめ','hujan'],['大雨','おおあめ','hujan deras']]},
    {k:'飲',meaning:'minum',on:['イン'],kun:['の.む'],strokes:12,words:[['飲む','のむ','minum'],['飲み物','のみもの','minuman']]},
    {k:'魚',meaning:'ikan',on:['ギョ'],kun:['うお','さかな'],strokes:11,words:[['魚','さかな','ikan'],['金魚','きんぎょ','ikan mas']]},
    {k:'耳',meaning:'telinga',on:['ジ'],kun:['みみ'],strokes:6,words:[['耳','みみ','telinga'],['耳鼻科','じびか','klinik THT']]}

  ];
  let KANJI = KANJI_N5;
  let currentLevel = 'N5';

  const $ = id => document.getElementById(id);
  const readJSON = (key, fallback) => { try { const v=localStorage.getItem(key); return v===null?fallback:JSON.parse(v); } catch (_) { return fallback; } };
  const saveJSON = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; } };
  function syncDashboardCards(){ const make=(level,items,key)=>{const p=readJSON(key,{});return items.map(k=>({id:'kanji-'+level.toLowerCase()+'-'+k.k,question:k.k+' — arti dan bacaan?',answer:k.meaning,category:'JLPT '+level+' Kanji',mastered:!!p[k.k]?.mastered}));}; const cards=make('N5',KANJI_N5,'pratama-kanji-progress-v1').concat(make('N4',window.PRATAMA_KANJI_N4||[],'pratama-kanji-progress-n4-v1')); const old=readJSON(LEGACY_CARDS_KEY,[]); const extras=Array.isArray(old)?old.filter(item=>item && !['kanji-n5-','kanji-n4-','n5-','n4-'].some(prefix=>String(item.id||'').startsWith(prefix))):[]; saveJSON(LEGACY_CARDS_KEY,cards.concat(extras)); }
  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  const today = () => dayKey(new Date());
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };
  /* Pengulangan berjarak: benar naik satu kotak (jeda makin panjang), salah kembali ke kotak 0 dan muncul lagi hari ini. */
  const BOX_DAYS = [0, 1, 2, 4, 8, 16, 32];
  const STREAK_KEY = 'pratama-streak-v1', DAILY_GOAL = 10;
  let streakData = readJSON(STREAK_KEY, {days:{}});
  if (!streakData || typeof streakData.days !== 'object') streakData = {days:{}};
  function grade(p, ok){
    p.box = Math.max(0, Math.min(6, Number(p.box) || 0));
    if (ok) { p.box = Math.min(6, p.box + 1); p.due = inDays(BOX_DAYS[p.box]); }
    else { p.box = 0; p.due = today(); }
    recordStudy();
  }
  function recordStudy(){
    streakData.days[today()] = (streakData.days[today()] || 0) + 1;
    const keep = Object.keys(streakData.days).sort().slice(-60), days = {};
    keep.forEach(k => days[k] = streakData.days[k]);
    streakData = {days};
    saveJSON(STREAK_KEY, streakData);
    renderStreak();
  }
  function streakCount(){
    let n = 0; const d = new Date();
    if (!streakData.days[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (streakData.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function renderStreak(){
    const box = $('streakStrip'); if (!box) return;
    const done = streakData.days[today()] || 0, n = streakCount();
    $('streakCount').textContent = n;
    $('streakLabel').textContent = n ? 'hari beruntun' : 'mulai streak hari ini';
    $('goalText').textContent = Math.min(done, DAILY_GOAL) + ' / ' + DAILY_GOAL + ' kartu hari ini' + (done >= DAILY_GOAL ? ' ✓' : '');
    $('goalBar').style.width = Math.min(100, done / DAILY_GOAL * 100) + '%';
    const wrap = $('streakDots'); wrap.replaceChildren();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const s = document.createElement('i'); s.className = 'streak-dot' + (streakData.days[dayKey(d)] ? ' on' : '') + (i === 0 ? ' today' : '');
      s.title = dayKey(d); s.textContent = ['M','S','S','R','K','J','S'][d.getDay()]; wrap.append(s);
    }
  }
  const safe = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let progress = readJSON(PROGRESS_KEY, {});
  let score = readJSON(SCORE_KEY, {points:0});
  let session = [];
  let sessionIndex = 0;
  let flipped = false;
  let quiz = [];
  let quizIndex = 0;
  let quizCorrect = 0;
  let quizLocked = false;
  let quizSize = 10;
  let quizRetryMode = false;
  let corrections = readJSON(CORRECTION_KEY, []);
  if (!Array.isArray(corrections)) corrections = [];
  let selectedFilter = 'all';
  let libraryExpanded = false;

  function loadLevel(level){
    currentLevel = level === 'N4' ? 'N4' : 'N5';
    KANJI = currentLevel === 'N4' ? (window.PRATAMA_KANJI_N4 || []) : KANJI_N5;
    PROGRESS_KEY = currentLevel === 'N4' ? 'pratama-kanji-progress-n4-v1' : 'pratama-kanji-progress-v1';
    CORRECTION_KEY = currentLevel === 'N4' ? 'pratama-kanji-corrections-n4-v1' : 'pratama-kanji-corrections-n5-v1';
    progress = readJSON(PROGRESS_KEY, {});
    corrections = readJSON(CORRECTION_KEY, []);
    if (!Array.isArray(corrections)) corrections = [];
    KANJI.forEach(item => { if (!progress[item.k]) progress[item.k] = {seen:0,correct:0,wrong:0,mastered:false,due:'9999-12-31',lastStudied:null}; });
    saveJSON(PROGRESS_KEY, progress);
    $('jlptLevelSelect').value = currentLevel;
    document.querySelectorAll('.level-opt').forEach(b => { const on = b.dataset.level === currentLevel; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    $('activeLevelTitle').textContent = currentLevel + (currentLevel === 'N5' ? ' · BEGINNER' : ' · ELEMENTARY');
    $('activeLevelNote').textContent = KANJI.length + ' Kanji tersedia';
    $('heroDescription').textContent = currentLevel === 'N5' ? 'Mulai dari dasar dan bangun fondasi bahasa Jepang.' : 'Perluas kemampuan membaca Kanji untuk tingkat dasar lanjutan.';
    $('libraryTitle').textContent = 'Materi Kanji ' + currentLevel;
    $('libraryNote').textContent = 'Pilih karakter untuk melihat Onyomi, Kunyomi, dan contoh kosakata.';
    $('dataNote').textContent = currentLevel === 'N5'
      ? 'Koleksi 103 Kanji N5 berdasarkan daftar pembelajaran yang umum digunakan. Daftar JLPT tidak resmi dan dapat berbeda antar sumber.'
      : 'Koleksi 200 Kanji N4 kurasi PRATAMA ACADEMY: 169 Kanji dari OpenJLPT dan 31 Kanji pelengkap. Daftar JLPT tidak resmi.';
    $('correctionHeading').textContent = 'Riwayat Koreksi ' + currentLevel;
    $('correctionDescription').textContent = 'Kesalahan ' + currentLevel + ' tersimpan sampai kamu menghapusnya.';
    $('flashLevelLabel').textContent = 'FLASHCARD ' + currentLevel;
    $('kanjiSearch').value = '';
    $('kanjiFilter').value = 'all';
    $('correctionFilter').value = 'all';
    selectedFilter = 'all';
    libraryExpanded = false;
    $('flashcardPanel').hidden = true;
    $('quizPanel').hidden = true;
    $('detailModal').hidden = true;
    $('reviewMessage').textContent = '';
    syncDashboardCards();
    renderStats();
    renderLibrary();
    renderHistory();
    renderCorrections();
    initializeCloudCorrections();
  }

  // Level-specific state is loaded by loadLevel().

  function masteredCount(){ return KANJI.filter(k=>progress[k.k].mastered).length; }
  function renderStats(){
    const mastered=masteredCount(), studied=KANJI.filter(k=>progress[k.k].seen>0).length;
    $('statTotal').textContent=KANJI.length;
    $('statStudied').textContent=studied;
    $('statMastered').textContent=mastered;
    $('statReview').textContent=KANJI.filter(k=>progress[k.k].due<=today() && progress[k.k].seen>0).length;
    $('mainProgress').style.width=(mastered/KANJI.length*100)+'%';
    $('mainProgressText').textContent=Math.round(mastered/KANJI.length*100)+'% dikuasai';
    $('xpValue').textContent=Number(score.points)||0;
    const points=Number(score.points)||0;
    let level=LEVELS[0]; LEVELS.forEach(l=>{if(points>=l[1])level=l;});
    $('levelValue').textContent=level[0];
  }

  function renderLibrary(){
    const query=$('kanjiSearch').value.trim().toLowerCase();
    const list=KANJI.filter(k=>(selectedFilter==='all'||(selectedFilter==='mastered'?progress[k.k].mastered:selectedFilter==='new'?progress[k.k].seen===0:selectedFilter==='review'?progress[k.k].due<=today()&&!progress[k.k].mastered:true)) && (!query || (k.k+k.meaning+k.on.join(' ')+k.kun.join(' ')+k.words.map(w=>w.join(' ')).join(' ')).toLowerCase().includes(query)));
    const visible=libraryExpanded?list:list.slice(0,12);
    $('kanjiGrid').innerHTML=visible.map(k=>'<button class="kanji-tile" type="button" data-kanji="'+k.k+'"><span class="kanji-tile-char">'+k.k+'</span><span class="kanji-tile-meaning">'+safe(k.meaning)+'</span><span class="kanji-tile-status">'+(progress[k.k].mastered?'Dikuasai':progress[k.k].seen?'Dipelajari':'Belum dipelajari')+'</span></button>').join('');
    $('libraryCount').textContent=list.length+' Kanji';
    $('libraryEmpty').hidden=list.length>0;
    $('libraryExpand').hidden=list.length<=12;
    $('libraryExpand').textContent=libraryExpanded?'Tampilkan lebih sedikit ↑':'Tampilkan semua '+list.length+' Kanji ↓';
  }

  function openDetail(character){
    const k=KANJI.find(x=>x.k===character); if(!k)return;
    progress[k.k].seen++;
    progress[k.k].lastStudied=today();
    saveJSON(PROGRESS_KEY,progress);
    $('detailCharacter').textContent=k.k;
    $('detailMeaning').textContent=k.meaning;
    $('detailOnyomi').textContent=k.on.length?k.on.join(' ・ '):'—';
    $('detailKunyomi').textContent=k.kun.length?k.kun.join(' ・ '):'—';
    $('detailStrokes').textContent=k.strokes+' goresan';
    $('detailWords').innerHTML=k.words.map(w=>'<div class="word-row"><strong>'+safe(w[0])+'</strong><span>'+safe(w[1])+'</span><small>'+safe(w[2])+'</small></div>').join('');
    $('detailModal').hidden=false;
    renderStats(); renderLibrary();
  }
  function closeDetail(){ $('detailModal').hidden=true; }

  function beginFlashcards(items){
    window.PratamaSound?.play('quizStart');
    session=(items||KANJI).slice(); if(!session.length)return;
    sessionIndex=0;flipped=false;
    $('flashcardPanel').hidden=false;
    $('quizPanel').hidden=true;
    $('flashcardPanel').scrollIntoView({behavior:'smooth',block:'start'});
    drawFlashcard();
  }
  function drawFlashcard(){
    const k=session[sessionIndex]; if(!k)return;
    $('flashIndex').textContent=(sessionIndex+1)+' / '+session.length;
    $('flashProgress').style.width=((sessionIndex+1)/session.length*100)+'%';
    $('flashCharacter').textContent=flipped?k.meaning:k.k;
    $('flashLabel').textContent=flipped?'ARTI KANJI':'KANJI';
    $('flashHint').textContent=flipped?'Ketuk kartu untuk kembali':'Ketuk kartu untuk melihat arti dan bacaan';
    $('flashReadings').hidden=!flipped;
    $('flashOnyomi').textContent=k.on.length?'Onyomi: '+k.on.join(' ・ '):'Onyomi: —';
    $('flashKunyomi').textContent=k.kun.length?'Kunyomi: '+k.kun.join(' ・ '):'Kunyomi: —';
    $('flashExamples').textContent=k.words.slice(0,2).map(w=>w[0]+' ('+w[1]+')').join(' · ');
  }
  function moveFlash(step){
    if(!session.length)return;
    window.PratamaSound?.play(step>0?'next':'previous');
    sessionIndex=(sessionIndex+step+session.length)%session.length;flipped=false;drawFlashcard();
  }
  function markFlash(mastered){
    window.PratamaSound?.play(mastered?'correct':'wrong');
    const k=session[sessionIndex],p=progress[k.k];
    p.seen++;p.lastStudied=today();
    if(mastered){p.correct++;p.mastered=p.correct>=2;grade(p,true);}
    else{p.wrong++;p.mastered=false;grade(p,false);}
    saveJSON(PROGRESS_KEY,progress);syncDashboardCards();
    renderStats();renderLibrary();
    if(sessionIndex<session.length-1)moveFlash(1);else{$('flashMessage').textContent='Sesi selesai. Status hafalan sudah disimpan.';}
  }

  function buildQuiz(sourceItems, retryMode){
    window.PratamaSound?.play('quizStart');
    const pool=(Array.isArray(sourceItems)&&sourceItems.length?sourceItems:KANJI).slice().sort(()=>Math.random()-.5);
    quizRetryMode=!!retryMode;
    quiz=pool.slice(0,Math.min(quizRetryMode?1:quizSize,pool.length)).map(k=>{
      const modes=['meaning']; if(k.on.length)modes.push('onyomi'); if(k.kun.length)modes.push('kunyomi');
      const type=modes[Math.floor(Math.random()*modes.length)];
      const readings=type==='onyomi'?k.on:type==='kunyomi'?k.kun:[];
      const correct=type==='meaning'?k.meaning:readings[Math.floor(Math.random()*readings.length)];
      const distractors=KANJI.filter(x=>x.k!==k.k).sort(()=>Math.random()-.5).map(x=>type==='meaning'?x.meaning:(type==='onyomi'?x.on[0]:x.kun[0])).filter(Boolean).slice(0,3);
      const choices=[...new Set([correct,...distractors])].sort(()=>Math.random()-.5);
      return {kanji:k,type,correct,choices};
    });
    quizIndex=0;quizCorrect=0;quizLocked=false;
    $('quizPanel').hidden=false;$('flashcardPanel').hidden=true;
    $('quizPanel').scrollIntoView({behavior:'smooth',block:'start'});
    drawQuiz();
  }
  function drawQuiz(){
    const q=quiz[quizIndex];if(!q)return;
    $('quizNumber').textContent='SOAL '+(quizIndex+1)+' / '+quiz.length;
    $('quizPrompt').textContent=q.type==='meaning'?'Apa arti Kanji ini?':q.type==='onyomi'?'Pilih bacaan Onyomi (音読み).':'Pilih bacaan Kunyomi (訓読み).';
    $('quizKanji').textContent=q.kanji.k;
    $('quizChoices').innerHTML=q.choices.map((v,i)=>'<button class="quiz-choice" type="button" data-choice="'+safe(v)+'"><b>'+String.fromCharCode(65+i)+'</b><span>'+safe(v)+'</span></button>').join('');
    $('quizFeedback').textContent='';
    $('quizNext').disabled=true;
    $('quizProgress').style.width=(quizIndex/quiz.length*100)+'%';
    quizLocked=false;
  }
  function answerQuiz(button){
    if(quizLocked)return;quizLocked=true;
    const q=quiz[quizIndex],chosen=button.dataset.choice,correct=chosen===q.correct;
    $('quizChoices').querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.dataset.choice===q.correct)b.classList.add('is-correct');else if(b===button)b.classList.add('is-wrong');});
    const p=progress[q.kanji.k];p.seen++;p.lastStudied=today();
    if(correct){window.PratamaSound?.play((quizCorrect+1)%5===0?'streak':'correct');quizCorrect++;p.correct++;score.points=(Number(score.points)||0)+10;p.mastered=p.correct>=2;grade(p,true);$('quizFeedback').textContent='Benar! +10 XP';$('quizFeedback').className='quiz-feedback is-good';}
    else{window.PratamaSound?.play('wrong');p.wrong++;p.mastered=false;grade(p,false);
      let record=corrections.find(item=>item.kanji===q.kanji.k && item.type===q.type);
      if(!record){record={id:q.kanji.k+'-'+q.type,kanji:q.kanji.k,type:q.type,chosen,correct:q.correct,wrongCount:0,resolved:false,firstWrong:new Date().toISOString(),lastWrong:new Date().toISOString()};corrections.push(record);}
      record.chosen=chosen;record.correct=q.correct;record.wrongCount=(record.wrongCount||0)+1;record.resolved=false;record.lastWrong=new Date().toISOString();saveCorrections();
      $('quizFeedback').textContent='Belum tepat. Jawaban: '+q.correct;$('quizFeedback').className='quiz-feedback is-bad';}
    if(correct){const record=corrections.find(item=>item.kanji===q.kanji.k && item.type===q.type);if(record){record.resolved=true;record.retryCorrectCount=(record.retryCorrectCount||0)+(quizRetryMode?1:0);record.lastCorrect=new Date().toISOString();saveCorrections();}}
    saveJSON(PROGRESS_KEY,progress);syncDashboardCards();saveJSON(SCORE_KEY,score);
    $('quizNext').disabled=false;
    renderStats();renderLibrary();
  }
  function nextQuiz(){
    if(quizIndex<quiz.length-1)window.PratamaSound?.play('next');
    if(quizIndex<quiz.length-1){quizIndex++;drawQuiz();return;}
    if(quizRetryMode){
      const q=quiz[quizIndex];
      const record=corrections.find(item=>item.kanji===q.kanji.k && item.type===q.type);
      if(record && !record.resolved){buildQuiz([q.kanji],true);return;}
      window.PratamaSound?.play('perfect');$('quizNumber').textContent='SELESAI';$('quizPrompt').textContent='Latihan ulang berhasil';$('quizKanji').textContent='✓';$('quizChoices').innerHTML='<p class="quiz-result-copy">Jawaban sudah benar. Riwayat kesalahan tetap tersimpan.</p>';$('quizFeedback').textContent='Kanji berhasil diperbaiki.';$('quizNext').textContent='Tutup latihan';$('quizNext').disabled=false;$('quizNext').onclick=()=>{$('quizNext').onclick=null;$('quizNext').textContent='Soal berikutnya';$('quizPanel').hidden=true;};return;
    }
    window.PratamaSound?.play(quizCorrect===quiz.length?'perfect':'quizComplete');
    $('quizNumber').textContent='SELESAI';
    $('quizPrompt').textContent='Hasil latihan Kanji';
    $('quizKanji').textContent=quizCorrect+' / '+quiz.length;
    $('quizChoices').innerHTML='<p class="quiz-result-copy">Jawaban benar. Progres dan XP sudah disimpan.</p>';
    $('quizFeedback').textContent='Pertahankan konsistensi belajar.';
    $('quizNext').textContent='Ulangi quiz';$('quizNext').disabled=false;
    $('quizNext').onclick=()=>{ $('quizNext').onclick=null;$('quizNext').textContent='Soal berikutnya';buildQuiz(); };
  }

  function startReview(){
    const due=KANJI.filter(k=>progress[k.k].seen>0 && progress[k.k].due<=today());
    const items=due;
    if(!items.length){$('reviewMessage').textContent='Belum ada Kanji yang perlu diulang. Pelajari materi baru terlebih dahulu.';return;}
    $('reviewMessage').textContent=items.length+' Kanji masuk sesi review.';
    beginFlashcards(items);
  }


  function setCorrectionSyncStatus(message, needsLogin){
    const status=$('correctionSyncStatus');
    if(status) status.textContent=message;
    const login=$('correctionCloudLogin');
    if(login) login.hidden=!needsLogin;
  }
  function saveCorrections(){
    saveJSON(CORRECTION_KEY,corrections);
    const cloud=window.PratamaAcademy;
    if(cloud && cloud.ready && corrections.length){
      cloud.save(currentLevel,corrections).then(result=>{
        if(result.saved) setCorrectionSyncStatus('Tersinkron ke akun Supabase.',false);
        else setCorrectionSyncStatus('Data tersimpan di perangkat. Masuk untuk sinkronisasi.',true);
      }).catch(error=>setCorrectionSyncStatus('Sinkronisasi gagal: '+error.message,false));
    }
  }
  async function initializeCloudCorrections(){
    const cloud=window.PratamaAcademy;
    if(!cloud || !cloud.ready){setCorrectionSyncStatus('Penyimpanan akun belum tersedia. Data tetap tersimpan di perangkat.',false);return;}
    try{
      const result=await cloud.load(currentLevel);
      if(!result.user){setCorrectionSyncStatus('Data tersimpan di perangkat. Masuk untuk sinkronisasi lintas perangkat.',true);return;}
      const merged=new Map();
      result.records.forEach(item=>merged.set(item.id,item));
      corrections.forEach(item=>{
        const remote=merged.get(item.id);
        if(!remote || String(item.lastWrong||'')>String(remote.lastWrong||'')) merged.set(item.id,item);
      });
      corrections=Array.from(merged.values());
      saveJSON(CORRECTION_KEY,corrections);
      await cloud.save(currentLevel,corrections);
      renderCorrections();
      setCorrectionSyncStatus('Terhubung. Riwayat '+currentLevel+' tersinkron ke akunmu.',false);
    }catch(error){setCorrectionSyncStatus('Gagal memuat riwayat akun: '+error.message,false);}
  }

  function renderCorrections(){
    const filter=$('correctionFilter').value;
    const list=corrections.filter(item=>filter==='all'||(filter==='resolved'?item.resolved:!item.resolved));
    $('correctionCount').textContent=corrections.length+' catatan';
    $('correctionList').innerHTML=list.length?list.slice().sort((a,b)=>String(b.lastWrong).localeCompare(String(a.lastWrong))).map(item=>{
      const k=KANJI.find(entry=>entry.k===item.kanji);if(!k)return '';
      const prompt=item.type==='meaning'?'Arti Kanji':item.type==='onyomi'?'Onyomi':'Kunyomi';
      return '<article class="correction-card"><div class="correction-kanji">'+safe(k.k)+'</div><div class="correction-copy"><strong>'+safe(k.meaning)+'</strong><small>'+prompt+' · Salah '+(item.wrongCount||1)+' kali · Berhasil diulang '+(item.retryCorrectCount||0)+' kali</small><span class="correction-answer">Jawabanmu: '+safe(item.chosen)+'</span><span class="correction-answer is-correct">Jawaban benar: '+safe(item.correct)+'</span><span class="correction-answer">Onyomi: '+safe(k.on.join('、')||'—')+' · Kunyomi: '+safe(k.kun.join('、')||'—')+'</span><small class="correction-vocab">Contoh: '+safe((k.words||[]).slice(0,2).map(w=>w[0]+' ('+w[1]+') — '+w[2]).join(' · '))+'</small><small class="correction-status '+(item.resolved?'is-resolved':'')+'">'+(item.resolved?'Sudah diperbaiki':'Belum diperbaiki')+'</small></div><div class="correction-actions"><button type="button" data-retry-correction="'+safe(item.id)+'">Latihan ulang</button><button type="button" class="correction-delete" data-delete-correction="'+safe(item.id)+'" aria-label="Hapus catatan">Hapus</button></div></article>';
    }).join(''):'<p class="muted">'+(corrections.length?'Tidak ada catatan untuk filter ini.':'Belum ada jawaban salah. Catatan kesalahan dari kuis akan muncul di sini.')+'</p>';
  }

  function renderHistory(){
    const learned=KANJI.filter(k=>progress[k.k].lastStudied===today()).length;
    const correct=KANJI.reduce((n,k)=>n+progress[k.k].correct,0);
    const wrong=KANJI.reduce((n,k)=>n+progress[k.k].wrong,0);
    $('todayLearned').textContent=learned;
    $('totalCorrect').textContent=correct;
    $('totalWrong').textContent=wrong;
    $('accuracyValue').textContent=(correct+wrong?Math.round(correct/(correct+wrong)*100):0)+'%';
    $('reviewList').innerHTML=KANJI.filter(k=>progress[k.k].wrong>0&&!progress[k.k].mastered).slice(0,8).map(k=>'<div class="review-row"><strong>'+k.k+'</strong><span>'+safe(k.meaning)+'</span><small>'+progress[k.k].wrong+' kali salah</small></div>').join('')||'<p class="muted">Belum ada catatan pengulangan.</p>';
  }

  $('kanjiGrid').addEventListener('click',e=>{const b=e.target.closest('[data-kanji]');if(b){window.PratamaSound?.play('open');openDetail(b.dataset.kanji);}});
  $('closeDetail').addEventListener('click',()=>{window.PratamaSound?.play('close');closeDetail();});
  $('detailModal').addEventListener('click',e=>{if(e.target===$('detailModal'))closeDetail();});
  $('kanjiSearch').addEventListener('input',()=>{libraryExpanded=false;renderLibrary();});
  $('kanjiFilter').addEventListener('change',e=>{selectedFilter=e.target.value;libraryExpanded=false;renderLibrary();});
  $('libraryExpand').addEventListener('click',()=>{window.PratamaSound?.play('open');libraryExpanded=!libraryExpanded;renderLibrary();});
  document.querySelectorAll('[data-learning-tab]').forEach(button=>button.addEventListener('click',()=>{
    window.PratamaSound?.play('navigation');
    const target=button.dataset.learningTab;
    document.querySelectorAll('[data-learning-tab]').forEach(tab=>{
      const active=tab===button;
      tab.classList.toggle('is-active',active);
      tab.setAttribute('aria-selected',String(active));
    });
    document.querySelectorAll('[data-learning-panel]').forEach(panel=>{panel.hidden=panel.dataset.learningPanel!==target;});
  }));
  $('startFlashcards').addEventListener('click',()=>beginFlashcards());
  $('startQuiz').addEventListener('click',buildQuiz);
  $('startReview').addEventListener('click',startReview);
  $('flashCard').addEventListener('click',()=>{window.PratamaSound?.play('flip');flipped=!flipped;drawFlashcard();});
  $('flashPrev').addEventListener('click',()=>moveFlash(-1));
  $('flashNext').addEventListener('click',()=>moveFlash(1));
  $('flashShuffle').addEventListener('click',()=>{window.PratamaSound?.play('tap');session.sort(()=>Math.random()-.5);sessionIndex=0;flipped=false;drawFlashcard();});
  $('flashKnown').addEventListener('click',()=>markFlash(true));
  $('flashAgain').addEventListener('click',()=>markFlash(false));
  $('flashClose').addEventListener('click',()=>{window.PratamaSound?.play('close');$('flashcardPanel').hidden=true;});
  $('quizChoices').addEventListener('click',e=>{const b=e.target.closest('.quiz-choice');if(b)answerQuiz(b);});
  $('correctionFilter').addEventListener('change',renderCorrections);
  $('jlptLevelSelect').addEventListener('change',e=>loadLevel(e.target.value));
  document.querySelectorAll('.level-opt').forEach(b => b.addEventListener('click', () => { if (b.dataset.level !== currentLevel) { window.PratamaSound?.play('navigation'); loadLevel(b.dataset.level); } }));
  $('correctionCloudLogin')?.addEventListener('click',async()=>{try{await window.PratamaAcademy.signIn();}catch(error){setCorrectionSyncStatus('Login gagal: '+error.message,false);}});

  $('correctionList').addEventListener('click',e=>{
    const retry=e.target.closest('[data-retry-correction]');
    const remove=e.target.closest('[data-delete-correction]');
    if(retry){const item=corrections.find(entry=>entry.id===retry.dataset.retryCorrection);const k=item&&KANJI.find(entry=>entry.k===item.kanji);if(k)buildQuiz([k],true);}
    if(remove){const item=corrections.find(entry=>entry.id===remove.dataset.deleteCorrection);if(item&&confirm('Hapus catatan kesalahan Kanji '+item.kanji+'?')){corrections=corrections.filter(entry=>entry.id!==item.id);saveCorrections();window.PratamaAcademy?.remove?.(currentLevel,item.kanji,item.type)?.then(result=>setCorrectionSyncStatus(result.deleted?'Catatan dihapus dari akun.':'Catatan dihapus dari perangkat; login untuk menghapus salinan akun.',!result.deleted)).catch(error=>setCorrectionSyncStatus('Gagal menghapus dari akun: '+error.message,false));renderCorrections();}}
  });
  $('clearCorrections').addEventListener('click',()=>{if(corrections.length&&confirm('Hapus seluruh riwayat kesalahan '+currentLevel+'? Tindakan ini tidak bisa dibatalkan.')){corrections=[];saveCorrections();window.PratamaAcademy?.clear?.(currentLevel)?.then(result=>setCorrectionSyncStatus(result.deleted?'Seluruh riwayat akun berhasil dihapus.':'Riwayat lokal dihapus; login untuk menghapus salinan akun.',!result.deleted)).catch(error=>setCorrectionSyncStatus('Gagal menghapus riwayat akun: '+error.message,false));renderCorrections();}});
  $('quizNext').addEventListener('click',nextQuiz);
  $('quizClose').addEventListener('click',()=>{window.PratamaSound?.play('close');$('quizPanel').hidden=true;});
  $('quizSize').addEventListener('change',e=>{quizSize=Number(e.target.value)||10;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDetail();$('flashcardPanel').hidden=true;$('quizPanel').hidden=true;}});
  $('year').textContent=new Date().getFullYear();
  loadLevel(currentLevel);
  renderStreak();
  if(/n4/.test(location.hash))loadLevel('N4');
  if(/review/.test(location.hash))startReview();
  if(/kuis/.test(location.hash))buildQuiz();
  if(/belajar/.test(location.hash))beginFlashcards();
})();