/* PRATAMA SPACE — Indonesian/Japanese interface localization. */
(() => {
  'use strict';
  const STORAGE_KEY = 'pratama-settings-v1';
  const DICT = {
    'PRATAMA SPACE — Beranda':'PRATAMA SPACE — ホーム',
    'Belajar — PRATAMA SPACE':'学習 — PRATAMA SPACE',
    'Workspace — PRATAMA SPACE':'ワークスペース — PRATAMA SPACE',
    'Profil — PRATAMA SPACE':'プロフィール — PRATAMA SPACE',
    'Guestbook — PRATAMA SPACE':'ゲストブック — PRATAMA SPACE',
    'Kanji Learning — PRATAMA SPACE':'漢字学習 — PRATAMA SPACE',
    'Kosakata — PRATAMA SPACE':'語彙 — PRATAMA SPACE',
    'Tata Bahasa — PRATAMA SPACE':'文法 — PRATAMA SPACE',
    'Keahlian — PRATAMA SPACE':'スキル — PRATAMA SPACE',
    'Proyek — PRATAMA SPACE':'プロジェクト — PRATAMA SPACE',
    'Kontak — PRATAMA SPACE':'お問い合わせ — PRATAMA SPACE',
    'About the Platform — PRATAMA SPACE':'プラットフォームについて — PRATAMA SPACE',
    'Beranda':'ホーム','Belajar':'学習','Workspace':'ワークスペース','Komunitas':'コミュニティ','Profil':'プロフィール',
    '← Profil':'← プロフィール','← Pusat belajar':'← 学習センター','Kembali ke beranda ↑':'ホームに戻る ↑',
    'Buka pemutar musik':'音楽プレーヤーを開く','Pemutar musik':'音楽プレーヤー','Putar musik':'音楽を再生','Posisi musik':'再生位置',
    'NOW PLAYING':'再生中','PERSONAL AUDIO EXPERIENCE':'パーソナルオーディオ','READY':'準備完了',
    'LEWATI INTRO':'イントロをスキップ','WELCOME TO':'ようこそ','CREATIVITY':'創造性','TECHNOLOGY':'テクノロジー','CONTINUOUS LEARNING':'継続的な学び',
    'Hari ini':'今日','Halo':'こんにちは','Pengunjung':'ゲスト','Selamat pagi':'おはようございます','Selamat siang':'こんにちは','Selamat sore':'こんにちは','Selamat malam':'こんばんは',
    'Ruang belajarmu hari ini. Lanjutkan kanji, selesaikan tugas, atau mulai sesi fokus.':'今日の学習スペースです。漢字学習を続けたり、タスクを終わらせたり、集中セッションを始めましょう。',
    'Pusat Belajar':'学習センター','Pusat Belajar.':'学習センター。','Pusat':'学習センター','Belajar.':'',
    'Bingung mulai dari mana? Ikuti langkah di bawah, satu per satu.':'何から始めればよいか迷っていますか？以下のステップを一つずつ進めましょう。',
    'LANGKAH HARI INI':'今日のステップ','Mulai':'開始','Mulai belajar':'学習を始める','Lanjut belajar':'学習を続ける','Mulai kuis':'クイズを始める',
    'Belajar':'学習','Poin':'ポイント','Level':'レベル','Pemula':'初心者','Penjelajah':'探求者','Pembelajar':'学習者','Menengah':'中級','Mahir':'上級','Master':'マスター',
    'Dikumpulkan dari kuis pilihan ganda':'選択式クイズで獲得','Hari ini':'今日','Daftar tugas':'タスクリスト','Buka Workspace':'ワークスペースを開く',
    'Berita':'ニュース','Terkini':'最新','Dunia':'世界','Teknologi':'テクノロジー','Jepang':'日本','Tampilkan lainnya':'もっと見る','Tampilkan lebih sedikit':'閉じる',
    'Jalan pintas':'ショートカット','Kuis kanji':'漢字クイズ','10 soal pilihan ganda':'選択式問題10問','Timer fokus':'集中タイマー','Sesi 25 menit':'25分セッション',
    'Catatan cepat':'クイックメモ','Simpan ide sebelum lupa':'忘れる前にアイデアを保存','Komunitas':'コミュニティ','Baca dan tulis pesan':'メッセージを読む・投稿する',
    'Tentang pembuat':'制作者について','CREATOR & DEVELOPER':'制作者・開発者','Kenali saya lebih dekat ↗':'詳しくはこちら ↗',
    'Pusat':'学習','Belajar.':'する。','Bahasa Jepang.':'日本語。','Mulai dari dasar dan bangun fondasi bahasa Jepang.':'基礎から始めて、日本語の土台を築きましょう。',
    'PRATAMA ACADEMY · JAPANESE':'PRATAMAアカデミー · 日本語','LEVEL AKTIF':'現在のレベル','N5 · BEGINNER':'N5 · 初級','Dasar':'基礎','Dasar lanjutan':'基礎・応用',
    'PROGRES BELAJAR':'学習の進捗','PROGRES KOSAKATA':'語彙の進捗','PROGRES TATA BAHASA':'文法の進捗','Perkembanganmu':'学習状況',
    'TOTAL':'合計','DIPELAJARI':'学習済み','DIKUASAI':'習得済み','REVIEW':'復習','mulai streak hari ini':'今日から連続学習を始めましょう','kartu hari ini':'今日のカード',
    'Flashcard':'フラッシュカード','Hafalkan Kanji':'漢字を覚える','Hafalkan kata':'単語を覚える','Quiz':'クイズ','Uji pemahaman':'理解度を確認','Review':'復習','Ulangi materi':'教材を繰り返す',
    'Koleksi Kanji':'漢字一覧','Statistik':'統計','Koreksi Jawaban':'解答の確認','KANJI LIBRARY':'漢字ライブラリ','Materi Kanji N5':'N5漢字教材',
    'Pilih karakter untuk melihat Onyomi, Kunyomi, dan contoh kosakata.':'文字を選択すると、音読み・訓読み・単語の例を確認できます。',
    'Semua Kanji':'すべての漢字','Belum dipelajari':'未学習','Sudah dikuasai':'習得済み','Perlu review':'復習が必要',
    'Tidak ada Kanji yang cocok dengan pencarian ini.':'検索条件に一致する漢字はありません。','Tampilkan semua Kanji ↓':'すべての漢字を表示 ↓',
    'Koleksi 103 Kanji N5 berdasarkan daftar pembelajaran yang umum digunakan. Daftar JLPT tidak resmi dan dapat berbeda antar sumber.':'一般的な学習リストに基づくN5漢字103字です。JLPTの公式リストではなく、資料によって異なる場合があります。',
    'FOCUS MODE':'集中モード','Sesi Flashcard':'フラッシュカードセッション','Tutup ×':'閉じる ×','Ketuk kartu untuk melihat arti dan bacaan':'カードをタップして意味と読み方を確認','← Sebelumnya':'← 前へ','Acak ↻':'シャッフル ↻','Berikutnya →':'次へ →',
    'Belum hafal':'まだ覚えていない','Sudah hafal ✓':'覚えた ✓','KNOWLEDGE CHECK':'理解度チェック','Quiz Kanji':'漢字クイズ','Jumlah soal':'問題数','5 soal':'5問','10 soal':'10問','20 soal':'20問','30 soal':'30問',
    'Apa arti Kanji ini?':'この漢字の意味は何ですか？','Apa arti kata ini?':'この単語の意味は何ですか？','Soal berikutnya →':'次の問題 →','QUIZ REVIEW':'クイズの復習','Riwayat Koreksi N5':'N5の解答履歴',
    'Kesalahan N5 tersimpan sampai kamu menghapusnya.':'N5の間違いは削除するまで保存されます。','Filter':'絞り込み','Semua catatan':'すべての記録','Belum diperbaiki':'未修正','Sudah diperbaiki':'修正済み','Hapus semua':'すべて削除',
    'Memeriksa koneksi akun...':'アカウント接続を確認中…','Masuk dengan Google untuk sinkronisasi':'Googleでログインして同期','Belum ada jawaban salah.':'間違えた回答はまだありません。',
    'LEARNING ANALYTICS':'学習分析','Statistik belajar':'学習統計','DIPELAJARI HARI INI':'今日学習した数','JAWABAN BENAR':'正解','JAWABAN SALAH':'不正解','AKURASI':'正答率',
    'Kanji yang perlu diperhatikan':'復習が必要な漢字','Belum ada catatan pengulangan.':'復習記録はまだありません。','KANJI DETAIL · JLPT N5':'漢字詳細 · JLPT N5',
    'hari; matahari':'日；太陽','ONYOMI · 音読み':'音読み','KUNYOMI · 訓読み':'訓読み','4 goresan':'4画','Contoh kosakata':'単語の例',
    'Kosakata':'語彙','Hafalkan kata sehari-hari JLPT N5 dan N4 dengan kartu, quiz, dan pengulangan berjarak.':'カード、クイズ、間隔反復でJLPT N5・N4の日常語彙を覚えましょう。',
    '0 kata tersedia':'利用可能な単語 0語','PROGRES':'進捗','Dikuasai':'習得済み','KOSAKATA':'語彙','VOCAB LIBRARY':'語彙ライブラリ','Daftar kata':'単語一覧','0 kata':'0語',
    'Tata':'文','Bahasa.':'法。','Pola kalimat JLPT N5 dengan rumus, contoh, dan latihan isi bagian kosong.':'JLPT N5の文型を、文法ルール・例文・穴埋め練習で学びます。',
    'TOTAL POLA':'文型の合計','DIPAHAMI':'理解済み','NILAI QUIZ':'クイズ得点','Dipahami':'理解済み','Pelajari pola':'文型を学ぶ','Buka daftar di bawah':'下の一覧を開く',
    'Latihan':'練習','Isi bagian kosong':'空欄を埋める','Pilih partikel atau bentuk yang tepat':'適切な助詞または形を選んでください','POLA KALIMAT':'文型','Daftar pola':'文型一覧','0 pola':'0文型',
    'PERSONAL WORKSPACE':'パーソナルワークスペース','Ruang kerja pribadi.':'自分専用のワークスペース。','Atur fokus, simpan ide, dan pantau hal yang ingin kamu selesaikan. Catatan dan tugas tersimpan di browser perangkat ini.':'集中力を整え、アイデアを保存し、やるべきことを管理しましょう。メモとタスクはこの端末のブラウザーに保存されます。',
    'FOCUS SESSION':'集中セッション','Timer fokus':'集中タイマー','Bekerja dalam sesi singkat dengan jeda teratur.':'短い作業と定期的な休憩を組み合わせましょう。','MODE FOKUS · 25 MENIT':'集中モード · 25分',
    '25 menit':'25分','5 menit':'5分','15 menit':'15分','Atur ulang':'リセット','Tes bel':'ベルをテスト','Siap mulai? Pilih durasi lalu tekan Mulai.':'準備はできましたか？時間を選んで「開始」を押してください。',
    'QUICK NOTES':'クイックメモ','TERSIMPAN OTOMATIS':'自動保存','Catatan cepat':'クイックメモ','Tulis ide atau hal penting. Catatan disimpan secara lokal di browser.':'アイデアや大切なことを書き留めましょう。メモはブラウザーにローカル保存されます。',
    'Isi catatan pribadi':'個人メモを入力','Hapus catatan':'メモを削除','DAILY CHECKLIST':'デイリーチェックリスト','selesai':'完了','Daftar tugas':'タスクリスト','Pecah pekerjaan menjadi langkah yang jelas.':'作業を明確なステップに分けましょう。',
    'Tugas baru':'新しいタスク','Belum ada tugas':'タスクはまだありません','Hapus yang selesai':'完了した項目を削除',
    'COMMUNITY':'コミュニティ','Ruang diskusi.':'ディスカッションスペース。','Bagikan pertanyaan, pengalaman, dan ide belajar. Komentar publik dapat dibaca semua orang. Login Google diperlukan untuk menulis atau membalas.':'質問、経験、学習アイデアを共有しましょう。公開コメントは誰でも読むことができます。投稿や返信にはGoogleログインが必要です。',
    'Tulis komentar':'コメントを書く','Kirim komentar ↗':'コメントを送信 ↗','PRATAMA SPACE ACCOUNT':'PRATAMA SPACE アカウント','Selamat datang di PRATAMA SPACE':'PRATAMA SPACEへようこそ',
    'Masuk dengan akun Google untuk bergabung dalam diskusi dan menyimpan identitas profilmu.':'Googleアカウントでログインして、ディスカッションに参加し、プロフィールを保存しましょう。',
    'Masuk dengan Google untuk membuat dan mengelola profil publikmu.':'Googleでログインして公開プロフィールを作成・管理しましょう。',
    'Lanjutkan dengan Google':'Googleで続行','PUBLIC DISCUSSION':'公開ディスカッション','Memuat komentar...':'コメントを読み込み中…',
    'YOUR SPACE / ACCOUNT':'あなたのスペース / アカウント','Profil.':'プロフィール。','Kelola identitas dan preferensi pengalaman PRATAMA SPACE.':'PRATAMA SPACEのプロフィールと利用設定を管理します。',
    'EDIT PROFIL':'プロフィールを編集','Nama tampilan':'表示名','Username unik':'ユーザー名','Bio':'自己紹介','Simpan perubahan':'変更を保存','Ganti foto profil (JPG/PNG/WebP, maks. 2 MB)':'プロフィール写真を変更（JPG/PNG/WebP、最大2MB）',
    'PERSONALIZE YOUR EXPERIENCE':'利用体験をカスタマイズ','Pengaturan':'設定','Preferensi tersimpan di perangkat ini dan diterapkan saat kamu membuka PRATAMA SPACE.':'設定はこの端末に保存され、PRATAMA SPACEを開くと適用されます。',
    'Tampilan':'表示','Tema, warna aksen, dan ukuran teks.':'テーマ、アクセントカラー、文字サイズ。','Tema aplikasi':'アプリのテーマ','Gelap':'ダーク','Terang':'ライト','Ikuti perangkat':'端末の設定に合わせる',
    'Warna aksen':'アクセントカラー','Biru laut':'オーシャンブルー','Ungu':'パープル','Hijau':'グリーン','Merah muda':'ピンク','Ukuran teks':'文字サイズ','Kecil':'小','Normal':'標準','Besar':'大',
    'Pengalaman Aplikasi':'アプリの使用感','Navigasi, animasi, dan preferensi suara.':'ナビゲーション、アニメーション、サウンド設定。','Kurangi animasi':'アニメーションを減らす','Kurangi gerakan dekoratif dan transisi.':'装飾的な動きや画面遷移を減らします。',
    'Efek suara':'効果音','Simpan preferensi suara untuk fitur yang mendukung.':'対応機能で使用する効果音の設定を保存します。','Notifikasi':'通知','Izin pemberitahuan dari browser.':'ブラウザーの通知許可。',
    'Status izin notifikasi belum diperiksa.':'通知の許可状態はまだ確認されていません。','Aktifkan izin notifikasi':'通知を許可','Ini hanya meminta izin browser. Pengingat otomatis terjadwal belum tersedia.':'これはブラウザーの通知許可を求めるだけです。自動リマインダー機能はまだありません。',
    'Preferensi Belajar':'学習設定','Target harian dan level JLPT.':'毎日の目標とJLPTレベル。','Target belajar harian (menit)':'1日の学習目標（分）','10 menit':'10分','20 menit':'20分','30 menit':'30分','45 menit':'45分','60 menit':'60分',
    'Level JLPT saat ini':'現在のJLPTレベル','Bahasa antarmuka':'表示言語','Indonesia':'インドネシア語','Akun dan Privasi':'アカウントとプライバシー',
    'Kelola preferensi dan salinan data pengaturan.':'設定とそのバックアップを管理します。','Preferensi pengaturan disimpan secara lokal di browser/perangkat ini, bukan di akun cloud.':'設定はクラウドアカウントではなく、この端末のブラウザーに保存されます。',
    'Ekspor preferensi':'設定をエクスポート','Reset pengaturan':'設定をリセット','Tentang PRATAMA SPACE':'PRATAMA SPACEについて','Informasi platform, versi, dan proyek.':'プラットフォーム、バージョン、プロジェクト情報。',
    'Personal Learning Space':'パーソナル学習スペース','Versi tampilan: 1.0':'表示バージョン：1.0','Lihat proyek di GitHub ↗':'GitHubでプロジェクトを見る ↗',
    'FIND PEOPLE':'ユーザーを探す','Cari':'検索','CREATOR PROFILE':'クリエイタープロフィール','PEMBUAT PRATAMA SPACE':'PRATAMA SPACE の開発者',
    'Saya membangun PRATAMA SPACE sebagai ruang belajar personal untuk mengembangkan kemampuan, mengeksplorasi teknologi, dan bertumbuh secara bertahap.':'学び、技術を探求し、一歩ずつ成長するための個人学習スペースとしてPRATAMA SPACEを制作しています。',
    'ABOUT THE PLATFORM':'プラットフォームについて','Ruang untuk belajar, berkarya, dan terus berkembang.':'学び、創造し、成長し続ける場所。','FOUNDER & CREATOR':'創設者・クリエイター',
    'A PERSONAL SPACE, BUILT WITH PURPOSE':'目的を持って作られた個人のスペース','PRATAMA SPACE berawal dari keinginan sederhana: memiliki satu ruang digital untuk belajar hal baru, mengembangkan kemampuan, menyusun ide, dan mencoba berbagai hal melalui teknologi.':'PRATAMA SPACEは、新しいことを学び、能力を伸ばし、アイデアを整理し、テクノロジーを通じてさまざまなことに挑戦できるデジタル空間を作りたいというシンプルな思いから始まりました。',
    'Di dalamnya, proses belajar, flashcard, latihan, kuis, workspace, dan komunitas dirangkai dalam satu tempat. Bukan sekadar kumpulan fitur, tetapi ruang yang terus dibangun dan dikembangkan seiring perjalanan belajar.':'学習、フラッシュカード、練習、クイズ、ワークスペース、コミュニティを一つにまとめています。単なる機能の集合ではなく、学びの歩みとともに作り、成長させていく場所です。',
    '“Tidak harus langsung sempurna. Yang penting terus belajar, berani mencoba, dan berkembang selangkah demi selangkah.”':'「最初から完璧である必要はありません。学び続け、挑戦し、一歩ずつ成長することが大切です。」',
    'BUILT WITH CURIOSITY · GROW WITH CONSISTENCY':'好奇心を持って作り、継続して成長する',
    'Hal yang sedang saya kembangkan.':'現在、取り組んでいること。','Struktur dan tampilan web':'ウェブの構造とデザイン','JavaScript Dasar':'JavaScriptの基礎','Interaksi pada halaman web':'ウェブページの操作性','Layout dan pengalaman pengguna':'レイアウトとユーザー体験','Pembelajaran bahasa dan pengembangan diri':'語学学習と自己成長',
    'Mari terhubung.':'つながりましょう。','Terbuka untuk bertukar ide, belajar bersama, dan kolaborasi.':'アイデア交換、一緒の学習、コラボレーションを歓迎します。',
    'Chat melalui WhatsApp · 081990637492':'WhatsAppで連絡する · 081990637492','Lihat di GitHub ↗':'GitHubで見る ↗',
    'Memuat...':'読み込み中…','Memuat berita…':'ニュースを読み込み中…','Berita akan muncul setelah pembaruan otomatis pertama.':'最初の自動更新後にニュースが表示されます。',
    'Belum ada berita di kategori ini.':'このカテゴリにはまだニュースがありません。','Berita belum bisa dimuat.':'ニュースを読み込めませんでした。','Semua tugas selesai. Kerja bagus!':'すべてのタスクが完了しました。お疲れさまです！',
    'Belum ada tugas. Tambahkan dari Workspace.':'タスクはまだありません。ワークスペースから追加してください。','Belum mulai belajar':'学習はまだ始まっていません。',
    'Buka Pusat Belajar dan mulai dari 10 kartu pertama.':'学習センターを開き、最初の10枚から始めましょう。',
    'Kanji, kosakata, dan tata bahasa. Konsisten lebih penting dari cepat.':'漢字、語彙、文法。速さよりも継続が大切です。',
    'Belajar 10 kartu hari ini untuk memulai streak.':'連続学習を始めるには、今日10枚学習しましょう。','Level tertinggi!':'最高レベルです！',
    'Izin notifikasi sudah aktif.':'通知は許可されています。','Izin ditolak. Ubah melalui pengaturan situs di browser.':'通知は拒否されています。ブラウザーのサイト設定から変更してください。',
    'Izin notifikasi belum diberikan.':'通知はまだ許可されていません。','Browser ini tidak mendukung notifikasi.':'このブラウザーは通知に対応していません。',
    'Pengaturan tampilan berhasil disimpan.':'表示設定を保存しました。','Preferensi animasi disimpan.':'アニメーション設定を保存しました。','Preferensi suara disimpan untuk fitur yang mendukung.':'対応機能のサウンド設定を保存しました。',
    'Status izin notifikasi diperbarui.':'通知の許可状態を更新しました。','File preferensi berhasil disiapkan.':'設定ファイルを準備しました。','Pengaturan dikembalikan ke kondisi awal.':'設定を初期状態に戻しました。',
    'Penyimpanan perangkat tidak tersedia.':'端末のストレージを利用できません。','Kembalikan semua pengaturan aplikasi ke kondisi awal?':'すべてのアプリ設定を初期状態に戻しますか？',
    'Tulis balasan...':'返信を書く…','Balas':'返信','Hapus':'削除','Hapus balasan':'返信を削除','Kirim':'送信','Mengirim...':'送信中…','Keluar dari akun':'ログアウト','Keluar...':'ログアウト中…',
    'Profil dengan username tersebut tidak ditemukan.':'そのユーザー名のプロフィールは見つかりません。','Username 3–20 karakter: huruf kecil, angka, dan garis bawah.':'ユーザー名は3〜20文字で、英小文字・数字・アンダースコアを使用してください。',
    'Periksa panjang nama (2–40) dan bio (maksimal 240).':'名前（2〜40文字）と自己紹介（最大240文字）を確認してください。','Menyimpan...':'保存中…','Profil berhasil disimpan.':'プロフィールを保存しました。',
    'Gunakan JPG, PNG, atau WebP maksimal 2 MB.':'JPG、PNG、またはWebP形式（最大2MB）を使用してください。','Mengunggah foto...':'写真をアップロード中…',
    'Foto profil diperbarui.':'プロフィール写真を更新しました。','Pengguna tidak ditemukan.':'ユーザーが見つかりません。','Tidak ada komentar. Mulai percakapan pertama.':'コメントはまだありません。最初の会話を始めましょう。',
    'Komentar belum dapat dimuat. Jalankan SQL setup komunitas di Supabase.':'コメントを読み込めません。SupabaseでコミュニティのSQLセットアップを実行してください。',
    'Supabase belum siap. Periksa konfigurasi koneksi.':'Supabaseの準備ができていません。接続設定を確認してください。',
    'Sesi selesai. Ambil jeda sejenak sebelum melanjutkan.':'セッションが終了しました。続ける前に少し休憩しましょう。','Timer dijeda. Lanjutkan saat siap.':'タイマーを一時停止しました。準備ができたら再開してください。',
    'Tetap fokus pada satu hal.':'一つのことに集中しましょう。','Mulai lagi':'再開','Mulai Fokus':'集中を開始','Jeda':'一時停止','Lanjutkan':'続ける','Audio tidak didukung browser ini.':'このブラウザーは音声に対応していません。',
    'Izinkan audio browser untuk mendengar bel.':'ベル音を聞くにはブラウザーの音声を許可してください。',
    'hari beruntun':'連続学習日数','Kanji N5':'N5漢字','Kosakata N5':'N5語彙','Tata Bahasa N5':'N5文法','Kanji N4':'N4漢字','Kosakata N4':'N4語彙','baru saja':'たった今','Selesai':'完了','Lanjutkan di sini':'ここから続ける','Mulai di sini':'ここから始める','Buka':'開く',
    'Mulai dari Kanji N5: 10 kartu pertama':'N5漢字から始める：最初の10枚','Mulai 10 kartu pertama':'最初の10枚を始める',
    'Buka kartu pertama, ketuk untuk melihat arti, lalu tandai sudah hafal atau belum. Cukup 10 kartu untuk hari ini.':'最初のカードを開き、タップして意味を確認し、覚えたかどうかを記録しましょう。今日は10枚で十分です。',
    'Mulai review':'復習を始める','Tidak ada yang perlu diulang. Buka satu pola, pahami contohnya, lalu coba latihan.':'復習する項目はありません。文型を一つ開き、例文を理解して練習しましょう。',
    'Target hari ini tercapai 🎉':'今日の目標を達成しました 🎉','Kerja bagus. Mau lanjut? Coba latihan untuk menguji ingatanmu.':'よくできました。続けますか？練習して記憶を確認しましょう。',
    'Pelajari kartu baru':'新しいカードを学ぶ','Coba latihan':'練習する','Buka daftar pola':'文型一覧を開く',
    '103 kanji dasar: arti, bacaan, dan contoh kata.':'基礎漢字103字：意味、読み方、単語の例。','142 kata sehari-hari: angka, keluarga, makanan, kata kerja, dan lainnya.':'日常語彙142語：数字、家族、食べ物、動詞など。',
    '35 pola kalimat dengan rumus, contoh, dan latihan isi bagian kosong.':'文法ルール、例文、穴埋め練習を含む35の文型。','200 kanji tingkat dasar lanjutan. Mulai setelah N5 terasa nyaman.':'初級後半レベルの漢字200字。N5に慣れてから始めましょう。',
    '125 kata baru untuk tingkat dasar lanjutan: kegiatan, perasaan, dan pekerjaan.':'初級後半レベルの新しい語彙125語：活動、感情、仕事。',
    'Tandai belum paham':'未理解にする','Saya sudah paham ✓':'理解しました ✓','Belum ada bio.':'自己紹介はまだありません。',
    'Tidak ada kartu yang cocok':'一致するカードはありません','Belum ada kartu belajar':'学習カードはまだありません','Coba kata kunci atau kategori lain.':'別のキーワードやカテゴリを試してください。',
    'Mulai dari satu pertanyaan sederhana. Materi bisa kamu tambahkan kapan saja.':'簡単な質問を一つ作ることから始めましょう。教材はいつでも追加できます。',
    'Edit flashcard':'フラッシュカードを編集','Buat flashcard':'フラッシュカードを作成','Simpan kartu':'カードを保存','Pertanyaan dan jawaban wajib diisi.':'質問と回答を入力してください。',
    'Hapus flashcard ini?':'このフラッシュカードを削除しますか？','Belum ada kartu untuk dipelajari. Tambahkan kartu terlebih dahulu.':'学習するカードがありません。先にカードを追加してください。',
    'Kartu ini sudah kamu tandai dikuasai.':'このカードは習得済みとして記録されています。','Nilai ingatanmu setelah melihat jawaban.':'答えを見た後、記憶の定着度を評価してください。',
    'Tersimpan. Kartu ditandai sudah hafal.':'保存しました。このカードを習得済みにしました。','Tersimpan. Kartu akan perlu kamu ulangi lagi.':'保存しました。このカードは再復習が必要です。',
    'Sempurna! Pertahankan konsistensimu.':'完璧です！この調子で続けましょう。','Bagus. Terus latih materi yang belum dikuasai.':'よくできました。まだ習得していない教材を練習しましょう。',
    'Ulangi latihan untuk meningkatkan hasil.':'結果を伸ばすためにもう一度練習しましょう。','Hasil latihan kosakata':'語彙練習の結果','Hasil latihan tata bahasa':'文法練習の結果',
    'Progres dan XP sudah disimpan.':'進捗とXPを保存しました。','Pertahankan konsistensi belajar.':'学習を続けましょう。','Pola yang masih salah bisa dibuka lagi di daftar di bawah.':'間違えた文型は下の一覧からもう一度確認できます。',
    'Benar! +10 XP':'正解！+10 XP','Belum tepat. Jawaban: ':'不正解。正解：','Belum tepat. Jawaban benar sudah ditandai.':'不正解です。正解を表示しました。',
    'Sesi selesai!':'セッション終了！','Lihat hasil ↗':'結果を見る ↗','Ulangi kuis ↻':'クイズをもう一度 ↻','Ulangi latihan':'練習をもう一度',
    'Cari username...':'ユーザー名を検索…','Tulis balasan...':'返信を書く…','Isi catatan pribadi':'個人メモを入力',
    'Penyimpanan browser penuh atau tidak tersedia. Coba hapus beberapa kartu.':'ブラウザーの保存容量が不足しているか、利用できません。カードをいくつか削除してください。'
  };
  const dynamic = (s) => {
    let m;
    if ((m=s.match(/^(\d+) dari (\d+) materi dikuasai$/))) return m[1]+' / '+m[2]+' 件の教材を習得';
    if ((m=s.match(/^(\d+) poin lagi ke (.+)$/))) return m[1]+'ポイントで'+(DICT[m[2]]||m[2]);
    if ((m=s.match(/^(\d+) tersisa$/))) return '残り '+m[1]+' 件';
    if ((m=s.match(/^(\d+) selesai$/))) return m[1]+' 件完了';
    if ((m=s.match(/^(\d+) jam lalu$/))) return m[1]+'時間前';
    if ((m=s.match(/^(\d+) hari lalu$/))) return m[1]+'日前';
    if ((m=s.match(/^(\d+) menit lalu$/))) return m[1]+'分前';
    if ((m=s.match(/^(\d+) \/ (\d+) kartu hari ini(?: ✓)?$/))) return '今日のカード '+m[1]+' / '+m[2];
    if ((m=s.match(/^(\d+) (kanji|kata|pola) tersedia$/))) return ({kanji:'漢字',kata:'語',pola:'文型'})[m[2]]+' '+m[1]+' 件';
    if ((m=s.match(/^(\d+) (kata|pola)$/))) return m[1]+({kata:'語',pola:'文型'})[m[2]];
    if ((m=s.match(/^(\d+) dari (\d+) (kanji|kata|pola) dikuasai \((\d+)%\)(?: · (\d+) perlu diulang)?$/))) return m[1]+' / '+m[2]+' '+({kanji:'字',kata:'語',pola:'文型'})[m[3]]+'を習得（'+m[4]+'%）'+(m[5]?'・'+m[5]+'件復習':'');
    if ((m=s.match(/^Ulangi (\d+) (kanji|kata|pola) yang jatuh tempo$/))) return '復習期限：'+m[1]+({kanji:'字',kata:'語',pola:'文型'})[m[2]];
    if ((m=s.match(/^Tambah materi baru di (.+)$/))) return '新しい教材を追加：'+(DICT[m[1]]||m[1]);
    if ((m=s.match(/^Mengulang tepat waktu membuat hafalan bertahan lama\. Mulai dari (.+)\.$/))) return '適切なタイミングで復習すると記憶が長続きします。まずは'+(DICT[m[1]]||m[1])+'から始めましょう。';
    if ((m=s.match(/^Belum tepat\. Jawaban: (.+)$/))) return '不正解。正解：'+m[1];
    if ((m=s.match(/^Benar! \+10 XP, bonus streak \+5\.$/))) return '正解！+10 XP、連続正解ボーナス +5。';
    if ((m=s.match(/^Tepat! \+10 poin\.$/))) return '正解！+10ポイント。';
    if ((m=s.match(/^(\d+) \/ 10 kartu hari ini$/))) return '今日のカード '+m[1]+' / 10';
    if ((m=s.match(/^Diperbarui (.+)$/))) return '更新：'+m[1];
    if ((m=s.match(/^Selamat (pagi|siang|sore|malam)$/))) return ({pagi:'おはようございます',siang:'こんにちは',sore:'こんにちは',malam:'こんばんは'})[m[1]];
    if ((m=s.match(/^🔥 (\d+) hari beruntun · hari ini (\d+)\/10 kartu$/))) return '🔥 '+m[1]+'日連続 · 今日 '+m[2]+' / 10枚';
    if ((m=s.match(/^()?$/))) return s;
    return Object.prototype.hasOwnProperty.call(DICT,s) ? DICT[s] : s;
  };
  let language = 'id';
  const originals = new WeakMap();
  const attrOriginals = new WeakMap();
  const textNodes = () => {
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    const out=[];let node;
    while((node=walker.nextNode())) {
      const p=node.parentElement;
      if(!p || p.closest('script,style,textarea,pre,code,[data-no-translate],[contenteditable="true"]')) continue;
      out.push(node);
    }
    return out;
  };
  const translateNode = (node, force=false) => {
    if(!originals.has(node)) originals.set(node,node.nodeValue);
    else if(!force) { const saved=originals.get(node); const rendered=language==='ja'?dynamic(saved.trim()):saved.trim(); const lead=(saved.match(/^\s*/)||[''])[0],trail=(saved.match(/\s*$/)||[''])[0]; if(node.nodeValue!==lead+rendered+trail) originals.set(node,node.nodeValue); }
    const source=originals.get(node);
    const next=language==='ja' ? dynamic(source.trim()) : source.trim();
    const lead=(source.match(/^\s*/)||[''])[0],trail=(source.match(/\s*$/)||[''])[0];
    const value=lead+next+trail;
    if(node.nodeValue!==value) node.nodeValue=value;
  };
  const translateAttrs = () => {
    document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>{
      ['placeholder','aria-label','title'].forEach(attr=>{
        if(!el.hasAttribute(attr))return;
        let saved=attrOriginals.get(el);
        if(!saved){saved={};attrOriginals.set(el,saved);}
        if(!(attr in saved))saved[attr]=el.getAttribute(attr);
        const source=saved[attr];
        const next=language==='ja'?dynamic(source):source;
        if(el.getAttribute(attr)!==next)el.setAttribute(attr,next);
      });
    });
  };
  const originalTitle=document.title;
  const apply = () => {
    let prefs={};try{prefs=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}')||{};}catch(e){}
    language=prefs.language==='ja'?'ja':'id';
    document.documentElement.lang=language;
    document.querySelectorAll('meta[name="description"]').forEach(el=>{
      const source=el.dataset.i18nSource || el.content; if(!el.dataset.i18nSource)el.dataset.i18nSource=source;
      el.content=language==='ja'?(dynamic(source)||source):source;
    });
    const title=language==='ja'?dynamic(originalTitle):originalTitle;
    if(document.title!==title)document.title=title;
    textNodes().forEach(node=>translateNode(node,true));
    translateAttrs();
    document.querySelectorAll('.creator-name-ja').forEach(el=>{el.hidden=language!=='ja';});
    document.documentElement.dataset.appLanguage=language;
  };
  const style=document.createElement('style');
  style.textContent='.creator-name-ja:not([hidden]){display:block;margin-top:3px;color:#8fcfff;font-size:.76rem;letter-spacing:.04em}.creator-name-ja[hidden]{display:none!important}';
  document.head.append(style);
  window.PratamaI18n={apply,translate:dynamic,get language(){return language;}};
  apply();
  const observer=new MutationObserver(records=>{
    records.forEach(record=>{
      if(record.type==='characterData') translateNode(record.target);
      else record.addedNodes.forEach(node=>{
        if(node.nodeType===Node.TEXT_NODE)translateNode(node);
        else if(node.nodeType===Node.ELEMENT_NODE){
          const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let t;
          while((t=walker.nextNode()))translateNode(t);
          if(node.matches('[placeholder],[aria-label],[title]')||node.querySelector('[placeholder],[aria-label],[title]'))translateAttrs();
        }
      });
    });
  });
  observer.observe(document.body,{subtree:true,childList:true,characterData:true});
  window.addEventListener('pratama-language-change',apply);
  window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY)apply();});
})();