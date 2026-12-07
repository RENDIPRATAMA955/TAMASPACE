(()=>{
'use strict';
const STORAGE_KEY='pusatkita-flashcards-v1';
const SCORE_KEY='pusatkita-flashcards-score-v1';
const LEVELS=[['Pemula',0],['Penjelajah',100],['Pembelajar',250],['Menengah',500],['Mahir',800],['Master',1200]];
const N5_KANJI=[
['一','いち・ひと(つ)','satu','一つ（ひとつ）— satu buah'],
['二','に・ふた(つ)','dua','二人（ふたり）— dua orang'],
['三','さん・み(っつ)','tiga','三月（さんがつ）— Maret'],
['四','し・よん・よ(っつ)','empat','四時（よじ）— pukul empat'],
['五','ご・いつ(つ)','lima','五月（ごがつ）— Mei'],
['六','ろく・む(っつ)','enam','六日（むいか）— tanggal enam'],
['七','しち・なな(つ)','tujuh','七時（しちじ）— pukul tujuh'],
['八','はち・や(っつ)','delapan','八月（はちがつ）— Agustus'],
['九','きゅう・く・ここの(つ)','sembilan','九時（くじ）— pukul sembilan'],
['十','じゅう・とお','sepuluh','十分（じゅっぷん）— sepuluh menit'],
['百','ひゃく','seratus','百円（ひゃくえん）— 100 yen'],
['千','せん','seribu','千円（せんえん）— 1.000 yen'],
['万','まん','sepuluh ribu','一万円（いちまんえん）— 10.000 yen'],
['円','えん・まる(い)','yen; lingkaran','百円（ひゃくえん）— 100 yen'],
['日','にち・じつ・ひ・か','hari; matahari','日本（にほん）— Jepang'],
['月','げつ・がつ・つき','bulan; bulan di langit','月曜日（げつようび）— Senin'],
['火','か・ひ','api','火曜日（かようび）— Selasa'],
['水','すい・みず','air','水曜日（すいようび）— Rabu'],
['木','もく・き','pohon; kayu','木曜日（もくようび）— Kamis'],
['金','きん・かね','emas; uang','金曜日（きんようび）— Jumat'],
['土','ど・つち','tanah','土曜日（どようび）— Sabtu'],
['年','ねん・とし','tahun','今年（ことし）— tahun ini'],
['時','じ・とき','waktu; jam','三時（さんじ）— pukul tiga'],
['分','ぶん・ふん・わ(かる)','menit; bagian','五分（ごふん）— lima menit'],
['半','はん','setengah','三時半（さんじはん）— setengah empat'],
['今','こん・いま','sekarang','今日（きょう）— hari ini'],
['毎','まい','setiap','毎日（まいにち）— setiap hari'],
['先','せん・さき','sebelumnya; depan','先生（せんせい）— guru'],
['何','なに・なん','apa; berapa','何時（なんじ）— jam berapa'],
['人','じん・にん・ひと','orang','日本人（にほんじん）— orang Jepang'],
['男','だん・おとこ','laki-laki','男の子（おとこのこ）— anak laki-laki'],
['女','じょ・おんな','perempuan','女の人（おんなのひと）— perempuan'],
['子','し・こ','anak','子ども（こども）— anak-anak'],
['父','ふ・ちち','ayah','父（ちち）— ayah saya'],
['母','ぼ・はは','ibu','母（はは）— ibu saya'],
['友','ゆう・とも','teman','友だち（ともだち）— teman'],
['学','がく・まな(ぶ)','belajar; ilmu','学生（がくせい）— pelajar'],
['校','こう','sekolah','学校（がっこう）— sekolah'],
['生','せい・しょう・い(きる)','hidup; lahir; murid','学生（がくせい）— pelajar'],
['小','しょう・ちい(さい)','kecil','小学校（しょうがっこう）— SD'],
['中','ちゅう・なか','tengah; dalam','中学校（ちゅうがっこう）— SMP'],
['大','だい・おお(きい)','besar','大学（だいがく）— universitas'],
['上','じょう・うえ・あ(がる)','atas','上手（じょうず）— mahir'],
['下','か・した・さ(がる)','bawah','下手（へた）— kurang mahir'],
['左','さ・ひだり','kiri','左手（ひだりて）— tangan kiri'],
['右','う・みぎ','kanan','右手（みぎて）— tangan kanan'],
['前','ぜん・まえ','depan; sebelum','名前（なまえ）— nama'],
['後','ご・こう・あと・うし(ろ)','belakang; sesudah','午後（ごご）— sore'],
['外','がい・そと','luar','外国（がいこく）— negara asing'],
['東','とう・ひがし','timur','東京（とうきょう）— Tokyo'],
['西','せい・にし','barat','西口（にしぐち）— pintu barat'],
['南','なん・みなみ','selatan','南口（みなみぐち）— pintu selatan'],
['北','ほく・きた','utara','北海道（ほっかいどう）— Hokkaido'],
['山','さん・やま','gunung','富士山（ふじさん）— Gunung Fuji'],
['川','せん・かわ','sungai','川（かわ）— sungai'],
['田','でん・た','sawah','田中（たなか）— Tanaka'],
['天','てん','langit; surga','天気（てんき）— cuaca'],
['気','き・け','energi; suasana','元気（げんき）— sehat/bersemangat'],
['雨','う・あめ','hujan','雨（あめ）— hujan'],
['電','でん','listrik','電車（でんしゃ）— kereta listrik'],
['車','しゃ・くるま','mobil; kendaraan','電車（でんしゃ）— kereta listrik'],
['駅','えき','stasiun','駅（えき）— stasiun'],
['道','どう・みち','jalan','道（みち）— jalan'],
['店','てん・みせ','toko','店（みせ）— toko'],
['社','しゃ・やしろ','perusahaan; kuil','会社（かいしゃ）— perusahaan'],
['国','こく・くに','negara','外国（がいこく）— negara asing'],
['語','ご・かた(る)','bahasa; kata','日本語（にほんご）— bahasa Jepang'],
['本','ほん・もと','buku; asal','本（ほん）— buku'],
['名','めい・みょう・な','nama','名前（なまえ）— nama'],
['白','はく・しろ(い)','putih','白い（しろい）— putih'],
['黒','こく・くろ(い)','hitam','黒い（くろい）— hitam'],
['赤','せき・あか(い)','merah','赤い（あかい）— merah'],
['青','せい・あお(い)','biru','青い（あおい）— biru'],
['見','けん・み(る)','melihat','見る（みる）— melihat'],
['聞','ぶん・き(く)','mendengar; bertanya','聞く（きく）— mendengar/bertanya'],
['読','どく・よ(む)','membaca','読む（よむ）— membaca'],
['書','しょ・か(く)','menulis','書く（かく）— menulis'],
['話','わ・はな(す)・はなし','berbicara; cerita','話す（はなす）— berbicara'],
['言','げん・ごん・い(う)','berkata','言う（いう）— berkata'],
['食','しょく・た(べる)','makan','食べる（たべる）— makan'],
['飲','いん・の(む)','minum','飲む（のむ）— minum'],
['行','こう・ぎょう・い(く)','pergi','行く（いく）— pergi'],
['来','らい・く(る)','datang','来る（くる）— datang'],
['帰','き・かえ(る)','pulang','帰る（かえる）— pulang'],
['入','にゅう・はい(る)・い(れる)','masuk','入口（いりぐち）— pintu masuk'],
['出','しゅつ・で(る)・だ(す)','keluar','出口（でぐち）— pintu keluar'],
['休','きゅう・やす(む)','istirahat','休み（やすみ）— libur'],
['買','ばい・か(う)','membeli','買う（かう）— membeli'],
['会','かい・あ(う)','bertemu; pertemuan','会社（かいしゃ）— perusahaan'],
['長','ちょう・なが(い)','panjang; ketua','長い（ながい）— panjang'],
['高','こう・たか(い)','tinggi; mahal','高い（たかい）— tinggi/mahal'],
['安','あん・やす(い)','murah; aman','安い（やすい）— murah'],
['新','しん・あたら(しい)','baru','新しい（あたらしい）— baru'],
['古','こ・ふる(い)','lama; tua','古い（ふるい）— lama'],
['多','た・おお(い)','banyak','多い（おおい）— banyak'],
['少','しょう・すく(ない)・すこ(し)','sedikit','少ない（すくない）— sedikit'],
['早','そう・はや(い)','awal; cepat','早い（はやい）— cepat/awal']
];

const $=id=>document.getElementById(id);
const state={cards:[],editingId:null,studyCards:[],studyIndex:0,flipped:false,filter:'all',search:'',points:0,streak:0,quiz:[],quizIndex:0,answered:false,correct:0};
const uid=()=>window.crypto&&crypto.randomUUID?crypto.randomUUID():'card-'+Date.now()+'-'+Math.random().toString(16).slice(2);
const escapeHTML=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function load(){try{const raw=localStorage.getItem(STORAGE_KEY);if(raw===null){state.cards=N5_KANJI.map(([kanji,reading,meaning,example],i)=>({id:'n5-'+String(i+1).padStart(3,'0'),question:kanji+'\nBacaan dan arti?',answer:reading+'\n'+meaning+'\nContoh: '+example,category:'JLPT N5 Kanji',mastered:false}));save();return}const saved=JSON.parse(raw);state.cards=Array.isArray(saved)?saved.filter(c=>c&&typeof c.question==='string'&&typeof c.answer==='string').map(c=>({...c,category:String(c.category||'Umum'),mastered:!!c.mastered})):[]}catch(error){state.cards=[]}}
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state.cards));return true}catch(error){alert('Penyimpanan browser penuh atau tidak tersedia. Coba hapus beberapa kartu.');return false}}
function categories(){return [...new Set(state.cards.map(c=>c.category.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id'))}
function renderStats(){$('totalCards').textContent=state.cards.length;$('totalCategories').textContent=categories().length;$('masteredCards').textContent=state.cards.filter(c=>c.mastered).length}
function renderCategories(){const cats=categories(),filter=$('categoryFilter'),current=state.filter;filter.innerHTML='<option value="all">Semua kategori</option>'+cats.map(c=>'<option value="'+escapeHTML(c)+'">'+escapeHTML(c)+'</option>').join('');filter.value=cats.includes(current)||current==='all'?current:'all';$('categorySuggestions').innerHTML=cats.map(c=>'<option value="'+escapeHTML(c)+'"></option>').join('')}
function renderCards(){renderStats();renderCategories();const list=state.cards.filter(c=>(state.filter==='all'||c.category===state.filter)&&(!state.search||(c.question+' '+c.answer+' '+c.category).toLowerCase().includes(state.search)));$('cardGrid').innerHTML=list.map((c,i)=>'<article class="flash-card"><div class="card-top"><span class="category-pill">'+escapeHTML(c.category)+'</span><span class="card-number">'+String(i+1).padStart(2,'0')+'</span></div><p class="card-question">'+escapeHTML(c.question)+'</p><div class="card-bottom"><span>'+ (c.mastered?'✓ DIKUASAI':'SIAP DIPELAJARI')+'</span><div><button type="button" data-action="study" data-id="'+c.id+'">Belajar</button><button type="button" data-action="edit" data-id="'+c.id+'">Edit</button><button type="button" data-action="delete" data-id="'+c.id+'">Hapus</button></div></div></article>').join('');const empty=list.length===0;$('emptyState').classList.toggle('show',empty);$('emptyState').querySelector('h3').textContent=state.cards.length?'Tidak ada kartu yang cocok':'Belum ada kartu belajar';$('emptyState').querySelector('p').textContent=state.cards.length?'Coba kata kunci atau kategori lain.':'Mulai dari satu pertanyaan sederhana. Materi bisa kamu tambahkan kapan saja.';$('emptyCreateBtn').style.display=state.cards.length?'none':'inline-flex'}
function openEditor(card){state.editingId=card?card.id:null;$('modalTitle').textContent=card?'Edit flashcard':'Buat flashcard';$('cardQuestion').value=card?.question||'';$('cardAnswer').value=card?.answer||'';$('cardCategory').value=card?.category||'';$('formMessage').textContent='';$('saveCardBtn').textContent=card?'Simpan perubahan':'Simpan kartu';$('cardModal').hidden=false;setTimeout(()=>$('cardQuestion').focus(),30)}
function closeEditor(){$('cardModal').hidden=true;state.editingId=null}
function showStudy(cards){if(!cards.length){alert('Belum ada kartu untuk dipelajari. Tambahkan kartu terlebih dahulu.');return}state.studyCards=cards.slice();state.studyIndex=0;state.flipped=false;$('studySection').hidden=false;$('librarySection').scrollIntoView({behavior:'smooth',block:'start'});renderStudy()}
function currentStudyCard(){return state.studyCards[state.studyIndex]}
function renderStudy(){const card=currentStudyCard();if(!card)return;$('studyCategory').textContent=card.category.toUpperCase();$('studyCount').textContent=(state.studyIndex+1)+' / '+state.studyCards.length;$('studyProgress').style.width=((state.studyIndex+1)/state.studyCards.length*100)+'%';$('studyCard').classList.toggle('flipped',state.flipped);$('studySideLabel').textContent=state.flipped?'JAWABAN':'PERTANYAAN';$('studyContent').textContent=state.flipped?card.answer:card.question;$('studyHint').textContent=state.flipped?'BALIK LAGI UNTUK MELIHAT PERTANYAAN':'KETUK KARTU UNTUK MEMBALIK';$('studyNote').textContent=card.mastered?'Kartu ini sudah kamu tandai dikuasai.':'Nilai ingatanmu setelah melihat jawaban.'}
function flip(){if(!currentStudyCard())return;state.flipped=!state.flipped;renderStudy()}
function moveStudy(step){if(!state.studyCards.length)return;state.studyIndex=(state.studyIndex+step+state.studyCards.length)%state.studyCards.length;state.flipped=false;renderStudy()}
function markMastered(value){const card=currentStudyCard();if(!card)return;const original=state.cards.find(c=>c.id===card.id);if(original)original.mastered=value;card.mastered=value;save();renderCards();$('studyNote').textContent=value?'Tersimpan. Kartu ditandai sudah hafal.':'Tersimpan. Kartu akan perlu kamu ulangi lagi.';moveStudy(1)}
$('newCardBtn').addEventListener('click',()=>openEditor());$('emptyCreateBtn').addEventListener('click',()=>openEditor());$('closeModal').addEventListener('click',closeEditor);$('cancelModal').addEventListener('click',closeEditor);
$('cardModal').addEventListener('click',event=>{if(event.target===$('cardModal'))closeEditor()});
$('cardForm').addEventListener('submit',event=>{event.preventDefault();const question=$('cardQuestion').value.trim(),answer=$('cardAnswer').value.trim(),category=$('cardCategory').value.trim()||'Umum';if(!question||!answer){$('formMessage').textContent='Pertanyaan dan jawaban wajib diisi.';return}if(state.editingId){const card=state.cards.find(c=>c.id===state.editingId);if(card)Object.assign(card,{question,answer,category})}else state.cards.unshift({id:uid(),question,answer,category,mastered:false,createdAt:new Date().toISOString()});if(save()){closeEditor();renderCards()}});
$('cardGrid').addEventListener('click',event=>{const button=event.target.closest('button[data-action]');if(!button)return;const card=state.cards.find(c=>c.id===button.dataset.id);if(!card)return;switch(button.dataset.action){case'edit':openEditor(card);break;case'delete':if(confirm('Hapus flashcard ini?')){state.cards=state.cards.filter(c=>c.id!==card.id);save();renderCards()}break;case'study':showStudy([card,...state.cards.filter(c=>c.id!==card.id&&c.category===card.category)]);break}});
$('searchInput').addEventListener('input',event=>{state.search=event.target.value.toLowerCase();renderCards()});$('categoryFilter').addEventListener('change',event=>{state.filter=event.target.value;renderCards()});
$('startStudyBtn').addEventListener('click',()=>{const cards=state.cards.filter(c=>state.filter==='all'||c.category===state.filter);showStudy(cards)});$('exitStudyBtn').addEventListener('click',()=>{$('studySection').hidden=true;$('librarySection').scrollIntoView({behavior:'smooth'})});$('studyCard').addEventListener('click',flip);$('previousCard').addEventListener('click',()=>moveStudy(-1));$('nextCard').addEventListener('click',()=>moveStudy(1));$('markKnown').addEventListener('click',()=>markMastered(true));$('markUnsure').addEventListener('click',()=>markMastered(false));$('shuffleCards').addEventListener('click',()=>{for(let i=state.studyCards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[state.studyCards[i],state.studyCards[j]]=[state.studyCards[j],state.studyCards[i]]}state.studyIndex=0;state.flipped=false;renderStudy()});
document.addEventListener('keydown',event=>{if(!$('cardModal').hidden){if(event.key==='Escape')closeEditor();return}if($('studySection').hidden||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;if(event.code==='Space'){event.preventDefault();flip()}else if(event.key==='ArrowRight')moveStudy(1);else if(event.key==='ArrowLeft')moveStudy(-1)});

function level(){return LEVELS.filter(x=>state.points>=x[1]).at(-1)||LEVELS[0]}
function scoreUI(){const lv=level(),next=LEVELS.find(x=>x[1]>state.points);$('quizPoints').textContent=state.points;$('quizLevel').textContent=lv[0];$('quizStreak').textContent=state.streak;$('quizPointsHint').textContent=next?'Butuh '+(next[1]-state.points)+' poin ke level '+next[0]:'Level tertinggi tercapai!'}
function savePoints(){try{localStorage.setItem(SCORE_KEY,JSON.stringify({points:state.points}))}catch(e){}}
function startQuiz(){if(state.cards.length<2){alert('Tambahkan minimal 2 flashcard untuk memulai kuis.');return}window.PratamaSound?.play('quizStart');state.quiz=state.cards.slice().sort(()=>Math.random()-.5).slice(0,Math.min(10,state.cards.length));state.quizIndex=0;state.answered=false;state.correct=0;state.streak=0;$('quizSection').hidden=false;$('studySection').hidden=true;$('librarySection').scrollIntoView({behavior:'smooth'});scoreUI();drawQuiz()}
function drawQuiz(){const card=state.quiz[state.quizIndex];if(!card)return;state.answered=false;$('quizCategory').textContent=card.category.toUpperCase();$('quizCount').textContent='SOAL '+(state.quizIndex+1)+' / '+state.quiz.length;$('quizProgress').style.width=(state.quizIndex/state.quiz.length*100)+'%';$('quizQuestion').textContent=card.question;$('quizFeedback').textContent='';$('quizFeedback').className='quiz-feedback';$('nextQuizQuestion').disabled=true;$('nextQuizQuestion').dataset.restart='';$('nextQuizQuestion').textContent=state.quizIndex===state.quiz.length-1?'Lihat hasil ↗':'Soal berikutnya →';const wrong=state.cards.filter(x=>x.id!==card.id&&x.answer!==card.answer).sort(()=>Math.random()-.5).slice(0,3);const opts=[{answer:card.answer,correct:true},...wrong.map(x=>({answer:x.answer,correct:false}))].sort(()=>Math.random()-.5);$('quizOptions').innerHTML=opts.map((o,i)=>'<button type="button" class="quiz-option" data-correct="'+o.correct+'"><b class="option-letter">'+String.fromCharCode(65+i)+'</b><span>'+escapeHTML(o.answer)+'</span></button>').join('');scoreUI()}
function chooseAnswer(btn){if(state.answered)return;state.answered=true;const ok=btn.dataset.correct==='true';$('quizOptions').querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.dataset.correct==='true')b.classList.add('correct');else if(b===btn)b.classList.add('incorrect')});if(ok){window.PratamaSound?.play(state.streak%5===4?'streak':'correct');state.points+=10;state.streak++;state.correct++;let bonus=0;if(state.streak%5===0){state.points+=5;bonus=5}$('quizFeedback').textContent=bonus?'Benar! +10 poin, bonus streak +5.':'Tepat! +10 poin.';$('quizFeedback').className='quiz-feedback good'}else{window.PratamaSound?.play('wrong');state.streak=0;$('quizFeedback').textContent='Belum tepat. Jawaban benar sudah ditandai.';$('quizFeedback').className='quiz-feedback bad'}savePoints();scoreUI();$('nextQuizQuestion').disabled=false}
function advanceQuiz(){if(state.quizIndex===state.quiz.length-1&&!$('nextQuizQuestion').dataset.restart)window.PratamaSound?.play(state.correct===state.quiz.length?'perfect':'quizComplete');if($('nextQuizQuestion').dataset.restart==='yes'){startQuiz();return}if(state.quizIndex<state.quiz.length-1){state.quizIndex++;drawQuiz();return}const total=state.quiz.length;$('quizProgress').style.width='100%';$('quizQuestion').textContent='Sesi selesai!';$('quizCategory').textContent='HASIL KUIS';$('quizCount').textContent='SELESAI';$('quizOptions').innerHTML='<div class="quiz-result"><strong>'+state.correct+' / '+total+'</strong><span>jawaban benar</span><p>'+(state.correct===total?'Sempurna! Pertahankan konsistensimu.':state.correct>=Math.ceil(total*.7)?'Bagus. Terus latih materi yang belum dikuasai.':'Ulangi latihan untuk meningkatkan hasil.')+'</p></div>';$('quizFeedback').textContent='Total poin: '+state.points+' · Level: '+level()[0];$('quizFeedback').className='quiz-feedback good';$('nextQuizQuestion').disabled=false;$('nextQuizQuestion').textContent='Ulangi kuis ↻';$('nextQuizQuestion').dataset.restart='yes'}
$('startQuizBtn').addEventListener('click',startQuiz);$('exitQuizBtn').addEventListener('click',()=>{$('quizSection').hidden=true;$('librarySection').scrollIntoView({behavior:'smooth'})});$('quizOptions').addEventListener('click',e=>{const b=e.target.closest('.quiz-option');if(b)chooseAnswer(b)});$('nextQuizQuestion').addEventListener('click',advanceQuiz);
try{state.points=Math.max(0,Number(JSON.parse(localStorage.getItem(SCORE_KEY)||'{}').points)||0)}catch(e){state.points=0}

$('year').textContent=new Date().getFullYear();load();scoreUI();renderCards();
// Jalan pintas dari dashboard: flashcards.html#kuis atau #belajar
if(location.hash==='#kuis')startQuiz();else if(location.hash==='#belajar')$('startStudyBtn').click();
})();