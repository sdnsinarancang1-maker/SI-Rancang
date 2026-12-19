// Database Materi Buku Pelajaran, Game Edukasi, dan Slide Presentasi (PPT) Lengkap KHUSUS JENJANG SD (Kelas 1 - 6) - Kurikulum Merdeka

export interface SubMateri {
  subJudul: string;
  uraian: string;
  contohKonkret: string;
  tipsPenting: string;
  gambarUrl?: string; // High-resolution child-friendly educational illustration
  gambarCaption?: string;
  videoUrl?: string; // Interactive video explanation / animation
  videoTitle?: string;
}

export interface GlosariumItem {
  istilah: string;
  arti: string;
}

export interface BabBuku {
  id: string;
  nomorBab: string;
  judulBab: string;
  mapel: string;
  kelas: "Kelas 1" | "Kelas 2" | "Kelas 3" | "Kelas 4" | "Kelas 5" | "Kelas 6";
  jenjang: "SD";
  fase: "Fase A" | "Fase B" | "Fase C";
  deskripsi: string;
  coverImage?: string;
  videoPengantar?: string;
  videoTitle?: string;
  tujuanPembelajaran: string[];
  petaKonsep: string[];
  ringkasanMateri: string;
  subMateri: SubMateri[];
  faktaMenarik: string;
  glosarium: GlosariumItem[];
  rangkuman: string[];
  pertanyaanPemantik: string[];
  isAIGenerated?: boolean;
  createdAt?: string;
  promptUsed?: string;
}

export interface KuisTriviaItem {
  pertanyaan: string;
  pilihan: string[];
  jawabanBenar: number;
  pembahasan: string;
  poin: number;
  gambarClue?: string;
  videoClue?: string;
}

export interface CocokkanItem {
  id: string;
  istilah: string;
  definisi: string;
  gambarUrl?: string;
  emoji?: string;
}

export interface SusunKataItem {
  kataAsli: string;
  petunjuk: string;
  gambarClue?: string;
  emoji?: string;
}

export interface BenarSalahItem {
  pernyataan: string;
  jawaban: boolean;
  penjelasan: string;
  gambarClue?: string;
}

export interface GameSet {
  kuisTrivia: KuisTriviaItem[];
  cocokkanKonsep: CocokkanItem[];
  susunKata: SusunKataItem[];
  benarSalah: BenarSalahItem[];
}

export interface SlideHighlight {
  label: string;
  text: string;
}

export interface SlideQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SlidePpt {
  id: string;
  slideNumber: number;
  slideType: "title" | "objective" | "pemantik" | "concept" | "content" | "deepdive" | "activity" | "quiz" | "summary";
  title: string;
  subtitle?: string;
  tag?: string;
  points: string[];
  highlightBox?: SlideHighlight;
  speakerNotes?: string;
  quiz?: SlideQuiz;
  imageUrl?: string;
  imageCaption?: string;
}

export interface DeckPpt {
  id: string;
  judulDeck: string;
  mapel: string;
  kelas: string;
  jenjang: "SD";
  fase: "Fase A" | "Fase B" | "Fase C";
  semester: string;
  topik: string;
  deskripsi: string;
  profilPancasila: string[];
  durasiMenit: number;
  targetAudiens: string;
  themeColor?: string;
  slides: SlidePpt[];
}

// ============================================================================
// 1. KOLEKSI BUKU PELAJARAN KHUSUS SEKOLAH DASAR (SD KELAS 1 S/D 6)
// ============================================================================
export const ALL_KURIKULUM_BOOKS: BabBuku[] = [
  // --- KELAS 1 SD (FASE A) ---
  {
    id: "bind-1-bab1",
    nomorBab: "Bab 1",
    judulBab: "Mengenal Bunyi dan Bentuk Huruf Ceria",
    mapel: "Bahasa Indonesia",
    kelas: "Kelas 1",
    jenjang: "SD",
    fase: "Fase A",
    deskripsi: "Mengenal aneka bunyi alam dan bunyi buatan di sekitar, merangkai huruf vokal dan konsonan, serta melatih pelafalan suku kata dasar secara ceria.",
    coverImage: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/6i3P9yv8x18",
    videoTitle: "Lagu Ceria Mengenal Bunyi dan Huruf Alfabet",
    tujuanPembelajaran: [
      "Peserta didik mampu membedakan bunyi alam dan bunyi buatan di sekitar kita.",
      "Peserta didik mampu mengenali bentuk dan melafalkan huruf alfabet A-Z dengan tepat.",
      "Peserta didik dapat merangkai suku kata terbuka (B-A = Ba, B-I = Bi, B-U = Bu)."
    ],
    petaKonsep: ["Bunyi Alam vs Buatan", "Huruf Vokal (A, I, U, E, O)", "Huruf Konsonan", "Suku Kata Ceria"],
    ringkasanMateri: "Di dunia ini ada banyak sekali bunyi. Ada bunyi alam seperti deru angin (wuuush) dan kicau burung (cuit-cuit). Ada juga bunyi buatan seperti klakson motor (tin-tin) dan bel sekolah (teng-teng). Huruf adalah tanda untuk menuliskan bunyi suara kita.",
    subMateri: [
      {
        subJudul: "A. Bunyi Alam dan Bunyi Buatan",
        uraian: "Bunyi alam dihasilkan oleh alam atau hewan ciptaan Tuhan tanpa bantuan mesin. Bunyi buatan dihasilkan oleh alat musik, kendaraan, atau benda yang dipukul oleh manusia.",
        contohKonkret: "Suara ayam berkokok 'kukuruyuk' adalah bunyi alam; suara bel sepeda 'kring-kring' adalah bunyi buatan.",
        tipsPenting: "Tutup matamu dan dengarkan suara di sekitar kelasmu!",
        gambarUrl: "https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Kicau burung gereja di pagi hari merupakan contoh bunyi alam yang merdu.",
        videoUrl: "https://www.youtube.com/embed/6i3P9yv8x18",
        videoTitle: "Animasi Edukasi: Bunyi Alam dan Bunyi Buatan di Sekitar Kita"
      },
      {
        subJudul: "B. Huruf Vokal dan Suku Kata",
        uraian: "Ada lima huruf vokal utama: A, I, U, E, O. Jika huruf konsonan bertemu huruf vokal, maka terciptalah bunyi suku kata yang merdu.",
        contohKonkret: "B + O + L + A menjadi Bo-la; B + U + K + U menjadi Bu-ku.",
        tipsPenting: "Buka mulut lebar saat mengucap huruf A!",
        gambarUrl: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Membaca kartu alfabet bergambar warna-warni bersama teman sekelas.",
        videoUrl: "https://www.youtube.com/embed/6i3P9yv8x18",
        videoTitle: "Animasi Cara Merangkai Huruf Menjadi Suku Kata Ceria"
      }
    ],
    faktaMenarik: "Tahukah kamu? Suara detak jantung kita berbunyi 'deg-deg-deg' dan merupakan musik alami tubuh manusia!",
    glosarium: [
      { istilah: "Vokal", arti: "Huruf hidup (A, I, U, E, O) yang melancarkan aliran udara suara." },
      { istilah: "Konsonan", arti: "Huruf mati seperti B, C, D yang diucapkan dengan hambatan bibir atau lidah." }
    ],
    rangkuman: [
      "Bunyi ada dua jenis: bunyi alam dan bunyi buatan.",
      "Huruf vokal terdiri dari A, I, U, E, dan O.",
      "Membaca suku kata dengan nyaring melatih kelancaran bicara kita."
    ],
    pertanyaanPemantik: [
      "Suara apakah yang paling sering kamu dengar di pagi hari saat bangun tidur?",
      "Coba sebutkan nama benda di kelas yang diawali dengan huruf B!"
    ]
  },
  {
    id: "mat-1-bab1",
    nomorBab: "Bab 1",
    judulBab: "Ayo Berhitung Bilangan 1 Sampai 20",
    mapel: "Matematika",
    kelas: "Kelas 1",
    jenjang: "SD",
    fase: "Fase A",
    deskripsi: "Mengenal lambang bilangan, menghitung banyak benda konkret, serta perkenalan penjumlahan sederhana melalui benda-benda di kelas.",
    coverImage: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/D0Ajq682yrA",
    videoTitle: "Lagu Berhitung Angka 1 sampai 20 Bersama Sahabat Cilik",
    tujuanPembelajaran: [
      "Peserta didik mampu membilang secara urut dari angka 1 sampai 20.",
      "Peserta didik mampu memasangkan lambang bilangan dengan jumlah benda nyata.",
      "Peserta didik dapat menjumlahkan dua kelompok benda sampai dengan 10."
    ],
    petaKonsep: ["Membilang 1-10", "Membilang 11-20", "Membandingkan Lebih Banyak/Sedikit", "Penjumlahan Konkret"],
    ringkasanMateri: "Bilangan membantu kita menghitung benda-benda yang kita miliki. Kita menggunakan jari tangan kita untuk menghitung satu per satu dari satu sampai sepuluh.",
    subMateri: [
      {
        subJudul: "A. Membilang Banyak Benda",
        uraian: "Setiap satu benda dihitung dengan satu sebutan angka. Menghitung harus urut dari kiri ke kanan tanpa ada benda yang terlewat atau dihitung dua kali.",
        contohKonkret: "Menghitung 5 pensil warna di atas meja satu per satu.",
        tipsPenting: "Tunjuk bendanya dengan telunjuk sambil menyebutkan angkanya!",
        gambarUrl: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Balok warna-warni dan krayon untuk menghitung jumlah benda secara nyata.",
        videoUrl: "https://www.youtube.com/embed/D0Ajq682yrA",
        videoTitle: "Petualangan Angka Ceria: Belajar Membilang Benda Konkret"
      },
      {
        subJudul: "B. Menggabungkan Dua Kelompok Benda",
        uraian: "Penjumlahan artinya menggabungkan dua kumpulan benda menjadi satu kelompok yang lebih banyak. Tanda tambah (+) digunakan untuk menggabungkan.",
        contohKonkret: "2 apel merah ditambah 3 apel hijau menjadi 5 apel manis.",
        tipsPenting: "Simpan angka yang lebih besar di mulut, lalu hitung maju dengan jarimu!",
        gambarUrl: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Buah apel segar: 2 apel + 3 apel = 5 buah apel lezat.",
        videoUrl: "https://www.youtube.com/embed/D0Ajq682yrA",
        videoTitle: "Animasi Penjumlahan Buah dan Benda Sederhana"
      }
    ],
    faktaMenarik: "Jari tangan kanan kita ada 5, dan jari tangan kiri ada 5. Jika digabungkan, jumlahnya tepat 10 jari!",
    glosarium: [
      { istilah: "Membilang", arti: "Menyebutkan urutan bilangan untuk mengetahui jumlah benda." },
      { istilah: "Jumlah", arti: "Hasil akhir setelah dua kelompok benda disatukan." }
    ],
    rangkuman: [
      "Angka 1 sampai 20 disusun urut dari yang terkecil ke terbesar.",
      "Tanda (+) berarti digabungkan sehingga jumlah benda bertambah banyak."
    ],
    pertanyaanPemantik: [
      "Berapa jumlah buku tulis yang ada di dalam tas sekolahmu hari ini?",
      "Jika kamu punya 3 permen lalu diberi ibu 2 permen lagi, berapa permenmu sekarang?"
    ]
  },
  {
    id: "pancasila-1-bab1",
    nomorBab: "Bab 1",
    judulBab: "Aku Cinta Pancasila dan Simbol Garuda",
    mapel: "Pendidikan Pancasila",
    kelas: "Kelas 1",
    jenjang: "SD",
    fase: "Fase A",
    deskripsi: "Mengenal lambang negara Garuda Pancasila, 5 simbol sila Pancasila, dan penerapan sikap rukun saling menyayangi di rumah dan sekolah.",
    coverImage: "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/0T26t-XWw08",
    videoTitle: "Animasi Sahabat Pemberani: Nilai-Nilai Luhur Pancasila",
    tujuanPembelajaran: [
      "Peserta didik mampu mengenali lambang Garuda Pancasila dan 5 simbol perisainya.",
      "Peserta didik mampu melafalkan 5 sila Pancasila secara lantang dan berani.",
      "Peserta didik dapat menunjukkan perilaku saling menyayangi teman tanpa membeda-bedakan."
    ],
    petaKonsep: ["Garuda Pancasila", "5 Simbol Sila", "Sikap Hidup Rukun", "Tolong Menolong"],
    ringkasanMateri: "Pancasila adalah dasar negara kita Indonesia. Lambang negara kita adalah burung Garuda yang gagah perkasa. Di dadanya terdapat perisai berisi lima simbol sila: Bintang, Rantai, Pohon Beringin, Kepala Banteng, serta Padi dan Kapas.",
    subMateri: [
      {
        subJudul: "A. Lima Simbol Sila Pancasila",
        uraian: "Sila ke-1 simbolnya Bintang Emas. Sila ke-2 Rantai Emas. Sila ke-3 Pohon Beringin. Sila ke-4 Kepala Banteng. Sila ke-5 Padi dan Kapas.",
        contohKonkret: "Berdoa sebelum makan dan belajar adalah wujud sila pertama Pancasila.",
        tipsPenting: "Ingat urutannya: Bintang, Rantai, Pohon, Banteng, Padi-Kapas!",
        gambarUrl: "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Burung Garuda Pancasila dengan pita semboyan Bhinneka Tunggal Ika.",
        videoUrl: "https://www.youtube.com/embed/0T26t-XWw08",
        videoTitle: "Menghafal 5 Simbol Sila Pancasila dengan Lagu Ceria"
      },
      {
        subJudul: "B. Sikap Rukun dan Menyayangi Teman",
        uraian: "Di sekolah kita memiliki banyak teman yang berbeda suku, agama, dan hobi. Kita harus selalu bermain bersama dengan rukun dan saling berbagi.",
        contohKonkret: "Meminjamkan pensil kepada teman yang lupa membawa alat tulis.",
        tipsPenting: "Ucapkan kata tolong saat meminta bantuan, dan terima kasih setelah dibantu!",
        gambarUrl: "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Anak-anak sekolah dasar bermain dan belajar bersama dengan rukun dan bahagia.",
        videoUrl: "https://www.youtube.com/embed/0T26t-XWw08",
        videoTitle: "Cerita Animasi: Indahnya Hidup Rukun di Sekolah"
      }
    ],
    faktaMenarik: "Tahukah kamu? Jumlah bulu pada sayap Garuda Pancasila ada 17, ekor ada 8, pangkal ekor 19, dan leher 45, melambangkan tanggal kemerdekaan 17 Agustus 1945!",
    glosarium: [
      { istilah: "Perisai", arti: "Tameng pelindung di dada burung Garuda yang memuat simbol-simbol sila." },
      { istilah: "Bhinneka Tunggal Ika", arti: "Berbeda-beda tetapi tetap satu jua." }
    ],
    rangkuman: [
      "Pancasila terdiri dari lima sila yang menjadi pedoman hidup bangsa.",
      "Sikap rukun membuat suasana belajar di kelas menjadi nyaman dan menyenangkan."
    ],
    pertanyaanPemantik: [
      "Apa simbol sila pertama Pancasila yang ada di tengah perisai Garuda?",
      "Bagaimana caramu membantu teman yang terjatuh di halaman sekolah?"
    ]
  },

  // --- KELAS 2 SD (FASE A) ---
  {
    id: "mat-2-bab1",
    nomorBab: "Bab 1",
    judulBab: "Penjumlahan & Pengurangan Bilangan Sampai 100",
    mapel: "Matematika",
    kelas: "Kelas 2",
    jenjang: "SD",
    fase: "Fase A",
    deskripsi: "Mengurai nilai tempat puluhan dan satuan, penjumlahan bersusun pendek, serta pengurangan tanpa meminjam dan dengan meminjam sederhana.",
    coverImage: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/qg_vF49lW0A",
    videoTitle: "Konsep Rumah Puluhan dan Satuan Matematika Kelas 2 SD",
    tujuanPembelajaran: [
      "Peserta didik mampu menguraikan bilangan dua angka menjadi puluhan dan satuan.",
      "Peserta didik mampu melakukan operasi penjumlahan dua bilangan sampai 100 dengan cara bersusun.",
      "Peserta didik mampu menyelesaikan soal cerita pengurangan dalam kehidupan sehari-hari."
    ],
    petaKonsep: ["Nilai Tempat Puluhan & Satuan", "Penjumlahan Bersusun", "Pengurangan Bersusun", "Soal Cerita Belanja"],
    ringkasanMateri: "Setiap bilangan dua angka terdiri dari kamar puluhan dan kamar satuan. Contohnya angka 47: angka 4 bernilai 40 (puluhan) dan angka 7 bernilai 7 (satuan). Saat menghitung bersusun, selalu mulai dari kamar satuan terlebih dahulu.",
    subMateri: [
      {
        subJudul: "A. Mengurai Puluhan dan Satuan",
        uraian: "Angka sebelah kiri menempati puluhan, angka sebelah kanan menempati satuan. Mengurai angka memudahkan kita berhitung cepat.",
        contohKonkret: "35 = 3 puluhan + 5 satuan (30 + 5). 24 = 2 puluhan + 4 satuan (20 + 4).",
        tipsPenting: "Bayangkan puluhan seperti ikatan 10 batang lidi, dan satuan adalah lidi lepas!",
        gambarUrl: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Balok susun sepuluhan dan balok satuan untuk membongkar nilai tempat.",
        videoUrl: "https://www.youtube.com/embed/qg_vF49lW0A",
        videoTitle: "Belajar Nilai Tempat Puluhan dan Satuan Secara Visual"
      },
      {
        subJudul: "B. Berhitung Penjumlahan Bersusun Pendek",
        uraian: "Tulis angka secara sejajar ke bawah. Satuan lurus dengan satuan, puluhan lurus dengan puluhan. Hitung dari kanan ke kiri.",
        contohKonkret: "23 + 14 = (3+4=7 pada satuan) dan (2+1=3 pada puluhan), hasilnya 37.",
        tipsPenting: "Tarik garis lurus di bawah angka dan tulis tanda tambah (+) di sebelah kiri!",
        gambarUrl: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Latihan menulis penjumlahan bersusun rapi di buku kotak matematika.",
        videoUrl: "https://www.youtube.com/embed/qg_vF49lW0A",
        videoTitle: "Cara Mudah Penjumlahan Bersusun Pendek Tanpa Bingung"
      }
    ],
    faktaMenarik: "Tahukah kamu? Angka nol (0) pertama kali diperkenalkan oleh ilmuwan muslim Al-Khawarizmi dan membuat matematika dunia menjadi sangat praktis!",
    glosarium: [
      { istilah: "Nilai Tempat", arti: "Nilai yang dimiliki suatu angka berdasarkan posisi tempatnya dalam bilangan." },
      { istilah: "Selisih", arti: "Hasil pengurangan antara bilangan yang lebih besar dengan bilangan yang lebih kecil." }
    ],
    rangkuman: [
      "Bilangan dua angka disusun oleh nilai puluhan dan satuan.",
      "Menghitung bersusun dimulai dari kolom satuan paling kanan."
    ],
    pertanyaanPemantik: [
      "Berapa hasil dari 40 ditambah 25 jika kamu hitung di dalam pikiranmu?",
      "Jika Doni punya 30 kelereng lalu memberikan 10 kelereng ke adiknya, berapa sisanya?"
    ]
  },

  // --- KELAS 3 SD (FASE B) ---
  {
    id: "ipas-3-bab1",
    nomorBab: "Bab 1",
    judulBab: "Mari Kenali Hewan dan Tumbuhan di Sekitar Kita",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 3",
    jenjang: "SD",
    fase: "Fase B",
    deskripsi: "Mengidentifikasi ciri-ciri makhluk hidup, siklus daur hidup hewan (metamorfosis), bagian tubuh tumbuhan serta fungsinya bagi kelestarian lingkungan.",
    coverImage: "https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/Fw0Ww7k5qJ4",
    videoTitle: "Animasi Ciri-Ciri Makhluk Hidup dan Metamorfosis Kupu-Kupu",
    tujuanPembelajaran: [
      "Peserta didik mampu menyebutkan 6 ciri utama makhluk hidup (bernapas, makan, tumbuh, bergerak, peka rangsang, berkembang biak).",
      "Peserta didik mampu membedakan metamorfosis sempurna dan tidak sempurna pada hewan.",
      "Peserta didik dapat merawat tanaman pot di halaman sekolah dengan penuh kasih sayang."
    ],
    petaKonsep: ["Ciri Makhluk Hidup", "Kebutuhan Nutrisi", "Metamorfosis Kupu-Kupu & Katak", "Peduli Lingkungan"],
    ringkasanMateri: "Makhluk hidup bernapas untuk menghasilkan energi, membutuhkan makanan dan air, bertumbuh dari kecil menjadi besar, serta berkembang biak untuk mempertahankan keturunannya.",
    subMateri: [
      {
        subJudul: "A. Enam Ciri Khas Makhluk Hidup",
        uraian: "Semua makhluk hidup (manusia, hewan, tumbuhan) memiliki ciri yang membedakannya dari benda mati: bernapas, memerlukan makanan, bergerak, tumbuh, berkembang biak, dan peka rangsang.",
        contohKonkret: "Tanaman putri malu mengatupkan daunnya saat disentuh; ayam bertelur untuk menghasilkan anak ayam.",
        tipsPenting: "Tumbuhan bernapas melalui lubang kecil di daun bernama stomata!",
        gambarUrl: "https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Kucing dan anak-anaknya menunjukkan ciri makhluk hidup berkembang biak.",
        videoUrl: "https://www.youtube.com/embed/Fw0Ww7k5qJ4",
        videoTitle: "Animasi Sains: Membedakan Makhluk Hidup dan Benda Mati"
      },
      {
        subJudul: "B. Daur Hidup dan Metamorfosis Kupu-kupu",
        uraian: "Daur hidup adalah tahapan perubahan bentuk tubuh hewan sejak lahir hingga dewasa. Kupu-kupu mengalami metamorfosis sempurna: Telur -> Ulat -> Kepompong -> Kupu-kupu cantik.",
        contohKonkret: "Ulat yang rakus memakan daun hijau akan membungkus diri menjadi kepompong sebelum berubah jadi kupu-kupu bersayap indah.",
        tipsPenting: "Jangan merusak kepompong di dahan pohon agar kupu-kupu bisa lahir selamat!",
        gambarUrl: "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Metamorfosis kupu-kupu dari ulat hijau hingga menjadi serangga bersayap memikat.",
        videoUrl: "https://www.youtube.com/embed/Fw0Ww7k5qJ4",
        videoTitle: "Keajaiban Metamorfosis: Daur Hidup Kupu-Kupu dan Katak"
      }
    ],
    faktaMenarik: "Tahukah kamu? Kupu-kupu mencicipi rasa makanan bukan dengan lidah, melainkan dengan reseptor perasa di telapak kakinya!",
    glosarium: [
      { istilah: "Metamorfosis", arti: "Perubahan bentuk tubuh hewan dari masa muda menuju masa dewasa secara bertahap." },
      { istilah: "Stomata", arti: "Mulut daun tempat pertukaran udara pernapasan pada tumbuhan." }
    ],
    rangkuman: [
      "Makhluk hidup membutuhkan oksigen, makanan, dan air untuk bertahan hidup.",
      "Kupu-kupu mengalami metamorfosis sempurna melalui 4 tahap kehidupan."
    ],
    pertanyaanPemantik: [
      "Mengapa batu di sungai tidak bertambah besar sementara anak kucing bertambah besar?",
      "Pernahkah kamu melihat ulat dan kepompong di tanaman halaman rumahmu?"
    ]
  },

  // --- KELAS 4 SD (FASE B) ---
  {
    id: "ipas-4-bab1",
    nomorBab: "Bab 1",
    judulBab: "Tumbuhan, Sumber Kehidupan di Bumi",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    deskripsi: "Menganalisis bagian tubuh tumbuhan (akar, batang, daun, bunga, buah), proses fotosintesis sebagai pabrik oksigen bumi, serta perkembangbiakan tumbuhan.",
    coverImage: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/D1Ymc311XS8",
    videoTitle: "Bagaimana Tumbuhan Memasak Makanan? Sains Fotosintesis Kelas 4 SD",
    tujuanPembelajaran: [
      "Peserta didik mampu mengidentifikasi bagian-bagian tubuh tumbuhan beserta fungsi spesifiknya.",
      "Peserta didik memahami proses fotosintesis dan bahan-bahan yang dibutuhkannya.",
      "Peserta didik dapat menyimpulkan bahwa tumbuhan hijau adalah produsen utama penghasil makanan dan oksigen di bumi."
    ],
    petaKonsep: ["Akar, Batang, Daun", "Klorofil & Sinar Matahari", "Karbon Dioksida & Air", "Glukosa & Oksigen"],
    ringkasanMateri: "Tumbuhan adalah makhluk hidup ajaib yang dapat memasak makanannya sendiri melalui proses fotosintesis. Daun yang hijau mengandung klorofil untuk menangkap cahaya matahari, menyerap air dari akar, dan gas karbon dioksida dari udara, lalu menghasilkan zat gula serta gas oksigen.",
    subMateri: [
      {
        subJudul: "A. Bagian Tubuh Tumbuhan dan Fungsinya",
        uraian: "Akar menyerap air dan mineral dari tanah. Batang mengalirkan air dan menegakkan tumbuhan. Daun tempat memasak makanan. Bunga sebagai alat perkembangbiakan.",
        contohKonkret: "Wortel dan singkong menyimpan cadangan makanan di dalam akarnya.",
        tipsPenting: "Akar tunggang dimiliki tanaman berkeping dua (dikotil), sedangkan akar serabut dimiliki tanaman berkeping satu (monokotil).",
        gambarUrl: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Struktur anatomi tumbuhan: akar kokoh di dalam tanah dan batang menjulang tinggi.",
        videoUrl: "https://www.youtube.com/embed/D1Ymc311XS8",
        videoTitle: "Menjelajah Organ Tumbuhan: Dari Ujung Akar Sampai Mahkota Bunga"
      },
      {
        subJudul: "B. Keajaiban Proses Fotosintesis",
        uraian: "Rumus fotosintesis: Air + Karbon Dioksida + Cahaya Matahari + Klorofil -> Glukosa (Makanan) + Oksigen (O2). Hasil oksigen dilepaskan ke udara agar kita bisa bernapas segar.",
        contohKonkret: "Duduk di bawah pohon rindang pada siang hari terasa sangat sejuk karena pohon sedang melepaskan gas oksigen murni.",
        tipsPenting: "Fotosintesis hanya terjadi saat ada cahaya, umumnya pada siang hari!",
        gambarUrl: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Klorofil pada helai daun hijau bekerja menyerap foton cahaya mentari.",
        videoUrl: "https://www.youtube.com/embed/D1Ymc311XS8",
        videoTitle: "Laboratorium Dapur Alami: Animasi Lengkap Proses Fotosintesis"
      }
    ],
    faktaMenarik: "Satu pohon besar berdaun lebat mampu memproduksi oksigen yang cukup untuk kebutuhan bernapas 4 orang manusia dewasa setiap harinya!",
    glosarium: [
      { istilah: "Klorofil", arti: "Zat hijau daun yang berfungsi menangkap energi cahaya matahari untuk fotosintesis." },
      { istilah: "Glukosa", arti: "Zat gula sederhana hasil fotosintesis yang menjadi makanan sumber tenaga tumbuhan." }
    ],
    rangkuman: [
      "Bagian tumbuhan saling bekerja sama mendukung kehidupan tanaman.",
      "Fotosintesis menghasilkan zat makanan bagi tumbuhan dan gas oksigen bagi seluruh makhluk hidup di bumi."
    ],
    pertanyaanPemantik: [
      "Apa yang akan terjadi pada bumi jika semua tumbuhan hijau ditebang habis?",
      "Mengapa daun yang tertutup karton hitam selama 3 hari warnanya menjadi pucat kekuningan?"
    ]
  },
  {
    id: "ipas-4-bab2",
    nomorBab: "Bab 2",
    judulBab: "Wujud Zat dan Perubahannya",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    deskripsi: "Mengenal sifat partikel zat padat, cair, dan gas, serta 6 peristiwa perubahan wujud zat (mencair, membeku, menguap, mengembun, menyublim, mengkristal).",
    coverImage: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/bMbmj0F4zXg",
    videoTitle: "Eksperimen Seru Perubahan Wujud Zat Padat, Cair, dan Gas SD",
    tujuanPembelajaran: [
      "Peserta didik mampu membedakan karakteristik zat padat, zat cair, dan zat gas.",
      "Peserta didik mampu mendemonstrasikan proses perubahan wujud zat akibat pengaruh kalor (panas).",
      "Peserta didik dapat mengaitkan peristiwa perubahan wujud dalam siklus air hujan di alam."
    ],
    petaKonsep: ["Zat Padat, Cair, Gas", "Mencair & Membeku", "Menguap & Mengembun", "Menyublim & Mengkristal"],
    ringkasanMateri: "Semua benda di sekitar kita adalah materi yang memiliki massa dan menempati ruang. Materi berwujud padat (bentuk tetap), cair (bentuk berubah mengikuti wadah), atau gas (mengisi seluruh ruangan). Kalor atau panas dapat mengubah wujud suatu materi.",
    subMateri: [
      {
        subJudul: "A. Sifat Zat Padat, Cair, dan Gas",
        uraian: "Zat padat memiliki bentuk dan volume tetap. Zat cair memiliki volume tetap tetapi bentuknya berubah mengikuti bentuk wadahnya. Zat gas bentuk dan volumenya berubah-ubah memenuhi seluruh ruangan.",
        contohKonkret: "Batu bentuknya tetap di mana saja (padat). Air dituang ke botol berbentuk seperti botol (cair). Udara ditiupkan ke balon memenuhi seluruh ruang balon (gas).",
        tipsPenting: "Zat cair selalu mengalir dari tempat tinggi ke tempat yang lebih rendah!",
        gambarUrl: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Balok es padat mencair menjadi air ketika diletakkan di suhu ruangan hangat.",
        videoUrl: "https://www.youtube.com/embed/bMbmj0F4zXg",
        videoTitle: "Animasi Partikel Mikroskopis: Zat Padat, Cair, dan Gas"
      },
      {
        subJudul: "B. Enam Macam Perubahan Wujud Zat",
        uraian: "Mencair (padat -> cair), Membeku (cair -> padat), Menguap (cair -> gas), Mengembun (gas -> cair), Menyublim (padat -> gas), Mengkristal (gas -> padat).",
        contohKonkret: "Kapur barus di lemari mengecil karena menyublim; titik air di luar gelas berisi es adalah peristiwa mengembun.",
        tipsPenting: "Mencair, menguap, dan menyublim menyerap kalor; membeku, mengembun, dan mengkristal melepaskan kalor.",
        gambarUrl: "https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Air mendidih mengeluarkan kepulan uap air (peristiwa menguap akibat panas).",
        videoUrl: "https://www.youtube.com/embed/bMbmj0F4zXg",
        videoTitle: "Visualisasi 6 Perubahan Wujud Zat dalam Kehidupan Sehari-hari"
      }
    ],
    faktaMenarik: "Air adalah satu-satunya zat alami di planet bumi yang secara melimpah dapat dijumpai dalam 3 wujud sekaligus: padat (es kutub), cair (lautan), dan gas (awan/uap udara)!",
    glosarium: [
      { istilah: "Kalor", arti: "Energi panas yang berpindah dari benda bersuhu tinggi ke benda bersuhu rendah." },
      { istilah: "Kondensasi (Mengembun)", arti: "Perubahan wujud dari uap gas menjadi butiran air cair." }
    ],
    rangkuman: [
      "Materi memiliki 3 wujud utama: padat, cair, dan gas.",
      "Perubahan wujud dipicu oleh penyerapan atau pelepasan energi panas (kalor)."
    ],
    pertanyaanPemantik: [
      "Mengapa es krim yang kamu pegang di tempat panas cepat meleleh?",
      "Dari mana asal titik-titik air di bagian luar gelas yang berisi air es dingin?"
    ]
  },

  // --- KELAS 5 SD (FASE C) ---
  {
    id: "ipas-5-bab1",
    nomorBab: "Bab 1",
    judulBab: "Melihat karena Cahaya, Mendengar karena Bunyi",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 5",
    jenjang: "SD",
    fase: "Fase C",
    deskripsi: "Mengeksplorasi sifat-sifat gelombang cahaya (merambat lurus, dipantulkan, dibiaskan, diuraikan) serta perambatan bunyi dan anatomi organ indra mata & telinga.",
    coverImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/9B01d7g_U18",
    videoTitle: "Sains Spektakuler: Sifat-Sifat Cahaya dan Bunyi SD Kelas 5",
    tujuanPembelajaran: [
      "Peserta didik mampu menganalisis sifat-sifat cahaya melalui percobaan pembiasan, cermin, dan prisma.",
      "Peserta didik mampu menjelaskan bagian-bagian mata dan telinga manusia beserta mekanismenya.",
      "Peserta didik menerapkan cara merawat kesehatan indra penglihatan dan pendengaran di era digital."
    ],
    petaKonsep: ["Sifat Cahaya", "Anatomi Mata", "Perambatan Bunyi", "Anatomi Telinga"],
    ringkasanMateri: "Cahaya memungkinkan kita melihat indahnya warna-warni dunia. Cahaya merambat lurus, dapat dipantulkan cermin, dan dibiaskan saat melewati medium berbeda kerapatan. Bunyi adalah getaran yang merambat melalui partikel udara menuju gendang telinga kita.",
    subMateri: [
      {
        subJudul: "A. Sifat Gelombang Cahaya dan Pelangi",
        uraian: "Cahaya merambat lurus dengan kecepatan 300.000 km/detik. Ketika cahaya melewati air dari udara, arah rambatnya dibelokkan (pembiasan/refraksi). Tetesan air hujan dapat menguraikan cahaya putih menjadi 7 warna pelangi.",
        contohKonkret: "Pensil yang dimasukkan ke dalam gelas bening berisi air tampak patah karena pembiasan cahaya.",
        tipsPenting: "Ingat susunan 7 warna pelangi: Me-Ji-Ku-Hi-Bi-Ni-U (Merah, Jingga, Kuning, Hijau, Biru, Nila, Ungu)!",
        gambarUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Pelangi spektakuler terurai di langit setelah hujan gerimis terkena sinar mentari.",
        videoUrl: "https://www.youtube.com/embed/9B01d7g_U18",
        videoTitle: "Animasi Pembiasan Cahaya dan Terbentuknya Pelangi Indah"
      },
      {
        subJudul: "B. Bunyi dan Mekanisme Pendengaran",
        uraian: "Getaran benda menggetarkan partikel udara. Bunyi merambat paling cepat pada zat padat, lalu zat cair, dan paling lambat pada gas. Daun telinga menangkap getaran menuju gendang telinga.",
        contohKonkret: "Permainan telepon kaleng dengan benang kasur membuktikan bunyi merambat dengan baik melalui zat padat.",
        tipsPenting: "Bunyi tidak dapat merambat di ruang hampa udara (luar angkasa) karena tidak ada partikel zat perantara!",
        gambarUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Senar gitar yang dipetik bergetar hebat menciptakan gelombang bunyi harmonis.",
        videoUrl: "https://www.youtube.com/embed/9B01d7g_U18",
        videoTitle: "Bagaimana Telinga Kita Mendengar Suara? Anatomi Telinga Manusia"
      }
    ],
    faktaMenarik: "Kecepatan cahaya jauh lebih cepat daripada kecepatan bunyi. Itulah sebabnya saat hujan badai, kilatan petir selalu terlihat lebih dulu sebelum terdengar suara gemuruh petir!",
    glosarium: [
      { istilah: "Pembiasan", arti: "Pembelokan arah rambat cahaya saat memasuki medium zat yang berbeda kerapatan optiknya." },
      { istilah: "Gendang Telinga", arti: "Selaput tipis di dalam telinga yang bergetar saat menerima gelombang bunyi." }
    ],
    rangkuman: [
      "Cahaya dapat merambat lurus, menembus benda bening, dipantulkan, dibiaskan, dan diuraikan.",
      "Bunyi dihasilkan oleh getaran dan memerlukan medium penghantar untuk merambat."
    ],
    pertanyaanPemantik: [
      "Mengapa kita bisa melihat bayangan wajah kita di cermin kamar tetapi tidak di dinding kayu?",
      "Mengapa para penyelam di dalam air masih bisa mendengar suara mesin perahu di atasnya?"
    ]
  },
  {
    id: "ipas-5-bab2",
    nomorBab: "Bab 2",
    judulBab: "Harmoni dalam Ekosistem & Rantai Makanan",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 5",
    jenjang: "SD",
    fase: "Fase C",
    deskripsi: "Mempelajari interaksi antar makhluk hidup dalam ekosistem, rantai makanan, jaring-jaring makanan, piramida makanan, serta peran pengurai (dekomposer).",
    coverImage: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/pas8p5uJ7cQ",
    videoTitle: "Rantai Makanan dan Jaring-Jaring Kehidupan Ekosistem Alam",
    tujuanPembelajaran: [
      "Peserta didik mampu menguraikan hubungan makan dan dimakan antar makhluk hidup dalam rantai makanan.",
      "Peserta didik mampu mengidentifikasi peran produsen, konsumen primer, konsumen sekunder, dan dekomposer.",
      "Peserta didik memiliki kesadaran menjaga kelestarian ekosistem dan mencegah kepunahan hewan langka."
    ],
    petaKonsep: ["Produsen (Tumbuhan Hijau)", "Konsumen I, II, III", "Dekomposer (Pengurai)", "Jaring-Jaring Makanan"],
    ringkasanMateri: "Semua makhluk hidup saling bergantung untuk memperoleh energi. Tumbuhan hijau berperan sebagai produsen karena menghasilkan makanan sendiri. Konsumen herbivora memakan tumbuhan, dan konsumen karnivora memangsa herbivora. Jamur dan bakteri berperan sebagai pengurai bangkai.",
    subMateri: [
      {
        subJudul: "A. Rantai Makanan di Sawah dan Hutan",
        uraian: "Rantai makanan adalah peristiwa makan dan dimakan dengan urutan tertentu. Energi matahari mengalir dari produsen hingga konsumen puncak.",
        contohKonkret: "Padi dimakan tikus, tikus dimangsa ular sawah, ular dimangsa burung elang, elang mati diurai jamur.",
        tipsPenting: "Jika populasi ular sawah dibasmi manusia, maka populasi tikus akan meledak dan memakan habis tanaman padi petani!",
        gambarUrl: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Keseimbangan ekosistem padang rumput: produsen rumput dan hewan pemangsa.",
        videoUrl: "https://www.youtube.com/embed/pas8p5uJ7cQ",
        videoTitle: "Animasi Rantai Makanan Sawah, Hutan, dan Lautan"
      },
      {
        subJudul: "B. Peran Vital Pengurai (Dekomposer)",
        uraian: "Bakteri dan jamur menguraikan bangkai hewan dan tumbuhan busuk menjadi unsur hara yang menyuburkan tanah kembali.",
        contohKonkret: "Daun gugur yang membusuk di tanah akan berubah menjadi kompos alami penyubur bibit pohon baru.",
        tipsPenting: "Tanpa pengurai, bumi akan dipenuhi timbunan sampah sisa makhluk hidup yang tak pernah hancur!",
        gambarUrl: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Tanah hutan subur kaya humus hasil kerja dekomposer alami bumi.",
        videoUrl: "https://www.youtube.com/embed/pas8p5uJ7cQ",
        videoTitle: "Pahlawan Tersembunyi Bumi: Peran Dekomposer dan Jamur Pengurai"
      }
    ],
    faktaMenarik: "Tahukah kamu? Dalam satu sendok teh tanah subur di kebun sekolahmu, terdapat lebih dari 1 miliar bakteri baik yang bekerja mengurai bahan organik!",
    glosarium: [
      { istilah: "Produsen", arti: "Makhluk hidup penghasil makanan sendiri melalui fotosintesis (tumbuhan hijau)." },
      { istilah: "Dekomposer", arti: "Organisme pengurai sisa makhluk hidup menjadi zat hara penyubur tanah." }
    ],
    rangkuman: [
      "Rantai makanan menjaga keseimbangan populasi makhluk hidup di alam.",
      "Keseimbangan alam terganggu jika salah satu rantai mata rantai makanan diputus atau diburu liar."
    ],
    pertanyaanPemantik: [
      "Apa akibatnya bagi petani jika burung hantu dan ular sawah diburu habis oleh pemburu liar?",
      "Mengapa tumbuhan hijau selalu berada di dasar piramida makanan?"
    ]
  },

  // --- KELAS 6 SD (FASE C) ---
  {
    id: "ipas-6-bab1",
    nomorBab: "Bab 1",
    judulBab: "Bumi, Tata Surya, dan Fenomena Gerhana",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 6",
    jenjang: "SD",
    fase: "Fase C",
    deskripsi: "Mempelajari sistem tata surya, orbit 8 planet mengelilingi matahari, dampak rotasi dan revolusi bumi, serta peristiwa gerhana matahari dan gerhana bulan.",
    coverImage: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/libKVRa01L8",
    videoTitle: "Menjelajah 8 Planet Tata Surya dan Fenomena Gerhana Kelas 6 SD",
    tujuanPembelajaran: [
      "Peserta didik mampu mendeskripsikan planet-planet penyusun tata surya dan ciri khasnya.",
      "Peserta didik mampu menganalisis akibat rotasi bumi (siang-malam) dan revolusi bumi (pergantian musim).",
      "Peserta didik mampu menggambarkan posisi matahari, bumi, dan bulan saat terjadi gerhana matahari dan bulan."
    ],
    petaKonsep: ["Matahari sebagai Bintang Induk", "8 Planet Utama", "Rotasi & Revolusi", "Gerhana Matahari & Bulan"],
    ringkasanMateri: "Tata surya kita berpusat pada Matahari karena gravitasi masifnya. Delapan planet mengorbit matahari dalam lintasan elips. Bumi berputar pada porosnya selama 24 jam mengakibatkan siang dan malam, serta mengitari matahari selama 365,25 hari mengakibatkan pergantian musim.",
    subMateri: [
      {
        subJudul: "A. Delapan Planet dalam Tata Surya",
        uraian: "Planet Dalam (Berbatu): Merkurius (terdekat), Venus (terpanas), Bumi (satu-satunya berkehidupan), Mars (planet merah). Planet Luar (Gas Raksasa): Yupiter (terbesar), Saturnus (cincin es megah), Uranus (rotasi menggelinding miring), Neptunus (terjauh dan terdingin).",
        contohKonkret: "Planet Yupiter memiliki bintik merah raksasa yang sebenarnya adalah badai angin topan raksasa berumur ratusan tahun.",
        tipsPenting: "Hafalkan urutan planet dari yang terdekat ke matahari: Me-Ve-Bu-Ma-Yu-Sa-U-Ne!",
        gambarUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Potret megah planet-planet mengelilingi sang surya dalam orbit tata surya kita.",
        videoUrl: "https://www.youtube.com/embed/libKVRa01L8",
        videoTitle: "Tur Antariksa Virtual: Mengenal 8 Planet Tata Surya dengan Animasi 3D"
      },
      {
        subJudul: "B. Rotasi Bumi dan Terjadinya Gerhana",
        uraian: "Rotasi bumi mengakibatkan perbedaan waktu di Indonesia (WIB, WITA, WIT). Gerhana Matahari terjadi saat Bulan berada di antara Matahari dan Bumi. Gerhana Bulan terjadi saat Bumi berada di antara Matahari dan Bulan pada malam bulan purnama.",
        contohKonkret: "Saat wilayah barat Indonesia (WIB) pukul 07.00 pagi, di wilayah timur (WIT) sudah pukul 09.00 pagi karena rotasi bumi dari barat ke timur.",
        tipsPenting: "Rumus Gerhana: Jika Bulan di tengah = Gerhana Matahari; jika Bumi di tengah = Gerhana Bulan!",
        gambarUrl: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Fase gerhana bulan saat bayangan umbra bumi menutupi piringan bulan purnama.",
        videoUrl: "https://www.youtube.com/embed/libKVRa01L8",
        videoTitle: "Animasi Mengapa Terjadi Gerhana Matahari dan Gerhana Bulan?"
      }
    ],
    faktaMenarik: "Tahukah kamu? Satu tahun di planet Neptunus membutuhkan waktu selama 165 tahun waktu di Bumi untuk mengitari matahari satu putaran penuh!",
    glosarium: [
      { istilah: "Revolusi", arti: "Peredaran bumi atau planet mengitari matahari selama 365,25 hari (1 tahun)." },
      { istilah: "Umbra", arti: "Daerah bayangan inti paling gelap yang terbentuk saat terjadi peristiwa gerhana." }
    ],
    rangkuman: [
      "Tata surya terdiri dari matahari sebagai pusat dan 8 planet pengorbitnya.",
      "Rotasi bumi menyebabkan siang-malam dan perbedaan zona waktu.",
      "Gerhana terjadi ketika matahari, bulan, dan bumi sejajar pada satu garis lurus."
    ],
    pertanyaanPemantik: [
      "Mengapa matahari tampak terbit di sebelah timur dan terbenam di sebelah barat?",
      "Apakah aman melihat gerhana matahari total dengan mata telanjang tanpa kacamata filter khusus?"
    ]
  }
];

// ============================================================================
// 2. KOLEKSI GAME EDUKASI KHUSUS SEKOLAH DASAR (SD KELAS 1 S/D 6)
// ============================================================================
export const ALL_KURIKULUM_GAMES: Record<string, GameSet> = {
  "bind-1-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Manakah di bawah ini yang merupakan BUNYI ALAM ciptaan Tuhan?",
        pilihan: ["A. Suara bel sepeda (kring-kring)", "B. Suara ayam berkokok (kukuruyuk)", "C. Suara klakson mobil (tin-tin)", "D. Suara peluit ditiup (prit-prit)"],
        jawabanBenar: 1,
        pembahasan: "Ayam berkokok adalah suara alami yang dikeluarkan oleh hewan tanpa buatan manusia.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Huruf vokal apa saja yang ada pada kata 'B U K U'?",
        pilihan: ["A. Huruf A dan I", "B. Huruf U", "C. Huruf O dan E", "D. Huruf B dan K"],
        jawabanBenar: 1,
        pembahasan: "Kata 'BUKU' memiliki dua huruf vokal yaitu U.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Kukuruyuk", definisi: "Bunyi kokok ayam jantan di pagi hari", emoji: "🐓", gambarUrl: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Kring-kring", definisi: "Bunyi bel sepeda anak saat dikayuh", emoji: "🚲", gambarUrl: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Huruf A, I, U, E, O", definisi: "Lima huruf vokal utama bahasa Indonesia", emoji: "🔤", gambarUrl: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "BUNYI", petunjuk: "Sesuatu yang didengar oleh telinga kita", emoji: "🔊", gambarClue: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "HURUF", petunjuk: "Lambang tanda bunyi A sampai Z", emoji: "📝", gambarClue: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Suara deru angin ribut 'Wuuush' adalah contoh bunyi buatan manusia.",
        jawaban: false,
        penjelasan: "Salah! Angin berhembus adalah gejala alam ciptaan Tuhan, jadi merupakan bunyi alam.",
        gambarClue: "https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=600&q=80"
      },
      {
        pernyataan: "Huruf vokal dalam alfabet bahasa Indonesia terdiri dari 5 huruf: A, I, U, E, dan O.",
        jawaban: true,
        penjelasan: "Benar! Lima huruf tersebut adalah huruf vokal (huruf hidup).",
        gambarClue: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "mat-1-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Ibu memetik 4 apel merah, lalu adik memetik 3 apel hijau. Berapa jumlah apel semuanya?",
        pilihan: ["A. 5 apel", "B. 6 apel", "C. 7 apel", "D. 8 apel"],
        jawabanBenar: 2,
        pembahasan: "4 + 3 = 7 buah apel.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Lambang bilangan untuk sebutan kata 'DUA BELAS' adalah...",
        pilihan: ["A. 21", "B. 12", "C. 20", "D. 11"],
        jawabanBenar: 1,
        pembahasan: "Dua belas ditulis dengan angka 1 diikuti angka 2 (12).",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Angka 5", definisi: "Jumlah jari jemari pada satu belah tangan kita", emoji: "✋", gambarUrl: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Angka 10", definisi: "Jumlah jari pada kedua belah tangan kita", emoji: "👐", gambarUrl: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Tanda Tambah (+)", definisi: "Simbol untuk menjumlahkan kelompok benda", emoji: "➕", gambarUrl: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "HITUNG", petunjuk: "Membilang banyak benda dengan teliti satu per satu", emoji: "🔢", gambarClue: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "JUMLAH", petunjuk: "Hasil penggabungan dua kumpulan benda", emoji: "🧮", gambarClue: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Bilangan 15 bernilai lebih banyak daripada bilangan 9.",
        jawaban: true,
        penjelasan: "Benar! 15 lebih besar daripada 9.",
        gambarClue: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "pancasila-1-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Simbol pada perisai Garuda Pancasila yang melambangkan Sila Pertama adalah...",
        pilihan: ["A. Pohon Beringin", "B. Bintang Emas", "C. Kepala Banteng", "D. Rantai Emas"],
        jawabanBenar: 1,
        pembahasan: "Bintang emas di tengah perisai melambangkan Ketuhanan Yang Maha Esa.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Contoh sikap rukun di lingkungan kelas adalah...",
        pilihan: ["A. Mengejek teman yang kalah", "B. Meminjamkan pensil kepada teman yang butuh", "C. Membuang sampah di laci meja", "D. Berkelahi saat jam istirahat"],
        jawabanBenar: 1,
        pembahasan: "Saling tolong menolong dan meminjamkan alat tulis mencerminkan kerukunan.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Bintang Emas", definisi: "Simbol sila ke-1: Ketuhanan Yang Maha Esa", emoji: "⭐", gambarUrl: "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Pohon Beringin", definisi: "Simbol sila ke-3: Persatuan Indonesia", emoji: "🌳", gambarUrl: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Padi dan Kapas", definisi: "Simbol sila ke-5: Keadilan Sosial", emoji: "🌾", gambarUrl: "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "GARUDA", petunjuk: "Burung gagah perkasa lambang negara kita", emoji: "🦅", gambarClue: "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "RUKUN", petunjuk: "Hidup damai saling menyayangi antar teman", emoji: "🤝", gambarClue: "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Kita hanya boleh berteman dengan teman yang satu suku saja.",
        jawaban: false,
        penjelasan: "Salah! Bhinneka Tunggal Ika mengajarkan kita untuk berteman dengan siapa saja tanpa membedakan.",
        gambarClue: "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "mat-2-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Pada bilangan 74, angka 7 menempati nilai tempat...",
        pilihan: ["A. Satuan", "B. Puluhan", "C. Ratusan", "D. Ribuan"],
        jawabanBenar: 1,
        pembahasan: "Angka 7 di depan pada bilangan dua angka menempati nilai tempat Puluhan (nilainya 70).",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Berapa hasil dari 35 + 23?",
        pilihan: ["A. 58", "B. 68", "C. 57", "D. 48"],
        jawabanBenar: 0,
        pembahasan: "Satuan 5 + 3 = 8. Puluhan 3 + 2 = 5. Hasilnya 58.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "3 Puluhan + 6 Satuan", definisi: "Sama dengan bilangan 36", emoji: "🔢", gambarUrl: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Kamar Kanan", definisi: "Tempat meletakkan angka Satuan", emoji: "🚪", gambarUrl: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "50 - 20", definisi: "Menghasilkan selisih 30", emoji: "➖", gambarUrl: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "PULUHAN", petunjuk: "Nilai tempat untuk kelipatan sepuluh", emoji: "🔟", gambarClue: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "SATUAN", petunjuk: "Nilai tempat paling kanan pada bilangan bulat", emoji: "1️⃣", gambarClue: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Bilangan 85 terdiri dari 8 puluhan dan 5 satuan.",
        jawaban: true,
        penjelasan: "Benar! 80 + 5 = 85.",
        gambarClue: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "ipas-3-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Makhluk hidup bernapas untuk mengambil gas...",
        pilihan: ["A. Oksigen", "B. Karbon monoksida", "C. Asap motor", "D. Gas helium"],
        jawabanBenar: 0,
        pembahasan: "Makhluk hidup memerlukan oksigen untuk mengolah sari makanan menjadi tenaga gerak.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Urutan daur hidup metamorfosis kupu-kupu yang benar adalah...",
        pilihan: ["A. Telur -> Ulat -> Kepompong -> Kupu-kupu", "B. Kupu-kupu -> Ulat -> Telur", "C. Telur -> Kepompong -> Ulat", "D. Ulat -> Telur -> Kupu-kupu"],
        jawabanBenar: 0,
        pembahasan: "Metamorfosis kupu-kupu dimulai dari telur, menetas jadi ulat, membungkus jadi kepompong, lalu keluar jadi kupu-kupu.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Ayam & Bebek", definisi: "Hewan bertelur (ovipar)", emoji: "🥚", gambarUrl: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Sapi & Kucing", definisi: "Hewan melahirkan anak (vivipar)", emoji: "🐄", gambarUrl: "https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Putri Malu", definisi: "Tumbuhan yang menguncup saat disentuh", emoji: "🌿", gambarUrl: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "BERNAPAS", petunjuk: "Menghirup udara bersih oksigen", emoji: "🫁", gambarClue: "https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "KEPOMPONG", petunjuk: "Tahapan ulat tidur sebelum menjadi kupu-kupu", emoji: "🐛", gambarClue: "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Batu dan pasir adalah makhluk hidup karena bisa menggelinding di bukit.",
        jawaban: false,
        penjelasan: "Salah! Batu adalah benda mati karena tidak bernapas, tidak makan, dan tidak tumbuh.",
        gambarClue: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "ipas-4-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Bagian tumbuhan yang berfungsi menyerap air dan zat hara dari dalam tanah adalah...",
        pilihan: ["A. Daun", "B. Akar", "C. Bunga", "D. Buah"],
        jawabanBenar: 1,
        pembahasan: "Akar menancap di dalam tanah dan memiliki bulu akar penyerap air tanah.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Zat hijau daun yang bertugas menangkap sinar matahari saat fotosintesis adalah...",
        pilihan: ["A. Klorofil", "B. Stomata", "C. Batang", "D. Floem"],
        jawabanBenar: 0,
        pembahasan: "Klorofil adalah zat hijau daun penangkap energi foton sinar matahari.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Klorofil", definisi: "Zat hijau daun penangkap sinar mentari", emoji: "🍃", gambarUrl: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Akar", definisi: "Penyerap air dan jangkar pengokoh tumbuhan", emoji: "🌱", gambarUrl: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Oksigen (O2)", definisi: "Gas segar hasil fotosintesis untuk manusia bernapas", emoji: "💨", gambarUrl: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "FOTOSINTESIS", petunjuk: "Proses tumbuhan memasak makanannya dengan bantuan sinar mentari", emoji: "☀️", gambarClue: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "KLOROFIL", petunjuk: "Pigmen hijau pada helai daun", emoji: "🌿", gambarClue: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Tumbuhan menghasilkan gas karbon dioksida sebagai hasil akhir dari proses fotosintesis.",
        jawaban: false,
        penjelasan: "Salah! Fotosintesis menyerap karbon dioksida dan melepaskan gas oksigen murni.",
        gambarClue: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "ipas-4-bab2": {
    kuisTrivia: [
      {
        pertanyaan: "Perubahan wujud zat dari cair menjadi gas saat air dipanaskan sampai mendidih disebut...",
        pilihan: ["A. Membeku", "B. Mencair", "C. Menguap", "D. Mengembun"],
        jawabanBenar: 2,
        pembahasan: "Menguap adalah perubahan wujud dari zat cair menjadi uap gas karena menerima panas.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Kapur barus yang disimpan di lemari lama-kelamaan mengecil dan habis karena peristiwa...",
        pilihan: ["A. Menyublim", "B. Membeku", "C. Mengembun", "D. Mencair"],
        jawabanBenar: 0,
        pembahasan: "Menyublim adalah perubahan wujud dari padat langsung menjadi gas.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Mencair", definisi: "Es batu padat berubah menjadi air minum", emoji: "💧", gambarUrl: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Membeku", definisi: "Air dimasukkan ke dalam freezer kulkas", emoji: "🧊", gambarUrl: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Mengembun", definisi: "Titik air di bagian luar gelas berisi es dingin", emoji: "🍶", gambarUrl: "https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "MENCAIR", petunjuk: "Perubahan wujud es padat menjadi air cair", emoji: "🍧", gambarClue: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "MENYUBLIM", petunjuk: "Perubahan wujud padat langsung menjadi gas", emoji: "💨", gambarClue: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Benda padat memiliki bentuk yang mudah berubah-ubah mengikuti wadahnya.",
        jawaban: false,
        penjelasan: "Salah! Benda padat bentuknya selalu tetap. Benda yang bentuknya berubah mengikuti wadah adalah zat cair dan gas.",
        gambarClue: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "ipas-5-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Pensil yang dimasukkan ke dalam gelas berisi air tampak patah karena sifat cahaya dapat...",
        pilihan: ["A. Dipantulkan", "B. Dibiaskan", "C. Menembus benda gelap", "D. Mengkristal"],
        jawabanBenar: 1,
        pembahasan: "Pembiasan (refraksi) terjadi karena cahaya merambat melalui dua zat yang berbeda kerapatannya (udara dan air).",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Di manakah bunyi TIDAK DAPAT merambat sama sekali?",
        pilihan: ["A. Di dalam air laut", "B. Di rel kereta api padat", "C. Di ruang hampa udara (luar angkasa)", "D. Di dalam ruangan kelas"],
        jawabanBenar: 2,
        pembahasan: "Bunyi membutuhkan medium perantara partikel zat. Ruang hampa tidak memiliki partikel udara sehingga bunyi tidak terdengar.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Cermin Datar", definisi: "Memantulkan bayangan tegak dan sama besar", emoji: "🪞", gambarUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Gendang Telinga", definisi: "Selaput pendengaran yang bergetar saat menerima suara", emoji: "👂", gambarUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Pelangi", definisi: "Penguraian cahaya putih matahari oleh butir air hujan", emoji: "🌈", gambarUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "PEMBIASAN", petunjuk: "Pembelokan arah berkas sinar cahaya", emoji: "📐", gambarClue: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "GETARAN", petunjuk: "Gerakan bolak-balik yang menghasilkan bunyi", emoji: "📳", gambarClue: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Kecepatan cahaya merambat jauh lebih cepat dibandingkan kecepatan gelombang bunyi.",
        jawaban: true,
        penjelasan: "Benar! Kilatan petir selalu terlihat terlebih dahulu sebelum suara guntur menggelegar.",
        gambarClue: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "ipas-5-bab2": {
    kuisTrivia: [
      {
        pertanyaan: "Dalam rantai makanan di ekosistem sawah, peran padi adalah sebagai...",
        pilihan: ["A. Konsumen I", "B. Produsen", "C. Pengurai", "D. Predator puncak"],
        jawabanBenar: 1,
        pembahasan: "Padi adalah tumbuhan hijau yang memproduksi makanannya sendiri, sehingga bertindak sebagai produsen.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Makhluk hidup yang berperan menguraikan bangkai hewan menjadi zat hara tanah adalah...",
        pilihan: ["A. Jamur dan bakteri", "B. Elang dan singa", "C. Ular dan katak", "D. Tikus dan kelinci"],
        jawabanBenar: 0,
        pembahasan: "Dekomposer seperti jamur dan bakteri membusukkan materi organik menjadi humus penyubur tanah.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Tumbuhan Hijau", definisi: "Produsen pertama penghasil makanan dan energi", emoji: "🌾", gambarUrl: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Burung Elang", definisi: "Konsumen puncak pemangsa ular di sawah", emoji: "🦅", gambarUrl: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Bakteri & Jamur", definisi: "Pengurai (dekomposer) alami bumi", emoji: "🍄", gambarUrl: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "EKOSISTEM", petunjuk: "Hubungan timbal balik antara makhluk hidup dengan lingkungannya", emoji: "🏞️", gambarClue: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "PRODUSEN", petunjuk: "Penghasil makanan pertama dalam rantai makanan", emoji: "🌱", gambarClue: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Jika ular sawah diburu habis oleh manusia, populasi tikus akan berkurang drastis.",
        jawaban: false,
        penjelasan: "Salah! Karena pemangsa alaminya hilang, populasi tikus justru akan membludak dan merusak panen padi petani.",
        gambarClue: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },

  "ipas-6-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Planet terbesar dalam sistem tata surya kita yang memiliki badai bintik merah raksasa adalah...",
        pilihan: ["A. Mars", "B. Saturnus", "C. Yupiter", "D. Merkurius"],
        jawabanBenar: 2,
        pembahasan: "Planet Yupiter adalah planet gas raksasa terbesar di tata surya.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Gerhana Matahari terjadi ketika susunan garis lurus posisi benda langit adalah...",
        pilihan: ["A. Matahari - Bulan - Bumi", "B. Matahari - Bumi - Bulan", "C. Bumi - Matahari - Bulan", "D. Bulan - Bumi - Matahari"],
        jawabanBenar: 0,
        pembahasan: "Bulan berada di tengah-tengah antara Matahari dan Bumi sehingga bayangan Bulan jatuh ke permukaan Bumi.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Rotasi Bumi", definisi: "Bumi berputar 24 jam menyebabkan siang dan malam", emoji: "🌍", gambarUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Saturnus", definisi: "Planet yang memiliki lingkaran cincin es terindah", emoji: "🪐", gambarUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Gerhana Bulan", definisi: "Terjadi saat bumi berada di antara matahari dan bulan", emoji: "🌑", gambarUrl: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "ASTRONOMI", petunjuk: "Ilmu yang mempelajari bintang dan planet di luar angkasa", emoji: "🔭", gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "REVOLUSI", petunjuk: "Peredaran bumi mengelilingi matahari selama satu tahun", emoji: "☀️", gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Planet Venus adalah planet terpanas di tata surya akibat efek rumah kaca atmosfernya yang sangat tebal.",
        jawaban: true,
        penjelasan: "Benar! Meskipun Merkurius lebih dekat ke Matahari, suhu Venus lebih panas mencapai lebih dari 460 derajat Celsius.",
        gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=600&q=80"
      }
    ]
  }
};

// ============================================================================
// 3. KOLEKSI SLIDE PRESENTASI (PPT) KHUSUS SD (KELAS 1 S/D 6) LENGKAP DENGAN GAMBAR
// ============================================================================
export const ALL_KURIKULUM_DECKS: DeckPpt[] = [
  // --- KELAS 1 SD ---
  {
    id: "deck-bind-1-bab1",
    judulDeck: "Mengenal Bunyi dan Bentuk Huruf Ceria",
    mapel: "Bahasa Indonesia",
    kelas: "Kelas 1",
    jenjang: "SD",
    fase: "Fase A",
    semester: "Semester 1",
    topik: "Bunyi Alam, Bunyi Buatan, dan Suku Kata Ceria",
    deskripsi: "Presentasi interaktif dengan ilustrasi penuh warna untuk peserta didik kelas 1 SD mengenal aneka bunyi di sekitar dan merangkai huruf alfabet.",
    profilPancasila: ["Mandiri", "Bernalar Kritis"],
    durasiMenit: 60,
    targetAudiens: "Peserta Didik Kelas 1 SD (Fase A)",
    themeColor: "emerald",
    slides: [
      {
        id: "b1_1",
        slideNumber: 1,
        slideType: "title",
        title: "Mengenal Bunyi dan Bentuk Huruf",
        subtitle: "Bahasa Indonesia Fase A - Kelas 1 SD | Kurikulum Merdeka",
        tag: "KELAS 1 SD CERIA",
        points: [
          "Mendengarkan aneka bunyi alam dan bunyi buatan di sekitar kita",
          "Mengenal bentuk huruf vokal A, I, U, E, dan O",
          "Merangkai suku kata terbuka dengan nyaring dan gembira"
        ],
        highlightBox: {
          label: "Pesan Guru",
          text: "Membaca buku bergambar adalah jendela petualangan melihat dunia yang luas!"
        },
        speakerNotes: "Ajak siswa menirukan suara ayam berkokok bersama-sama sebelum memulai slide.",
        imageUrl: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Anak-anak kelas 1 SD ceria belajar mengenal huruf alfabet bergambar."
      },
      {
        id: "b1_2",
        slideNumber: 2,
        slideType: "content",
        title: "Dua Jenis Bunyi di Sekitar Kita",
        subtitle: "Bunyi Alam dan Bunyi Buatan",
        tag: "MATERI INTI",
        points: [
          "Bunyi Alam: Dihasilkan oleh alam atau hewan ciptaan Tuhan. Contoh: Kicau burung 'cuit-cuit', angin bertiup 'wuuush'.",
          "Bunyi Buatan: Dihasilkan oleh benda buatan manusia. Contoh: Bel sepeda 'kring-kring', klakson motor 'tin-tin'.",
          "Telinga kita adalah anugerah Tuhan untuk mendengarkan bunyi-bunyian indah."
        ],
        highlightBox: {
          label: "Tebak Suara Cepat",
          text: "Suara ayam berkokok di pagi hari adalah bunyi alam atau bunyi buatan?"
        },
        speakerNotes: "Minta siswa menirukan bunyi bel sepeda 'kring-kring' secara kompak.",
        imageUrl: "https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Burung berkicau merdu di dahan pepohonan sebagai contoh bunyi alam."
      },
      {
        id: "b1_3",
        slideNumber: 3,
        slideType: "quiz",
        title: "Kuis Ceria: Tebak Bunyi!",
        subtitle: "Ayo Pilih Jawaban yang Tepat Bersama!",
        tag: "KUIS INTERAKTIF",
        points: [
          "Dengarkan pertanyaannya baik-baik:",
          "Manakah di bawah ini yang merupakan BUNYI ALAM?"
        ],
        quiz: {
          question: "Manakah yang termasuk BUNYI ALAM?",
          options: [
            "A. Bunyi klakson mobil (tin-tin)",
            "B. Bunyi ayam berkokok (kukuruyuk)",
            "C. Bunyi peluit ditiup (prit-prit)",
            "D. Bunyi bel sekolah (teng-teng)"
          ],
          correctIndex: 1,
          explanation: "Hebat! Suara ayam jago berkokok adalah suara alami yang dikeluarkan hewan ciptaan Tuhan."
        },
        speakerNotes: "Tunjuk salah satu siswa untuk maju memilih jawaban pada layar proyektor.",
        imageUrl: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Ayam jago berkokok kukuruyuk menyapa terbitnya matahari pagi."
      }
    ]
  },

  // --- KELAS 2 SD ---
  {
    id: "deck-mat-2-bab1",
    judulDeck: "Penjumlahan & Pengurangan Bilangan Sampai 100",
    mapel: "Matematika",
    kelas: "Kelas 2",
    jenjang: "SD",
    fase: "Fase A",
    semester: "Semester 1",
    topik: "Mengurai Puluhan, Satuan, dan Berhitung Bersusun",
    deskripsi: "Media presentasi matematika kelas 2 SD berfokus pada visualisasi rumah puluhan dan satuan, cara penjumlahan bersusun, serta pemecahan masalah soal cerita.",
    profilPancasila: ["Bernalar Kritis", "Mandiri"],
    durasiMenit: 60,
    targetAudiens: "Peserta Didik Kelas 2 SD",
    themeColor: "indigo",
    slides: [
      {
        id: "m2_1",
        slideNumber: 1,
        slideType: "title",
        title: "Penjumlahan & Pengurangan Sampai 100",
        subtitle: "Matematika Fase A - Kelas 2 SD | Kurikulum Merdeka",
        tag: "MATEMATIKA CERDAS",
        points: [
          "Mengenal kamar nilai tempat Puluhan dan Satuan",
          "Menghitung penjumlahan bersusun pendek tanpa ragu",
          "Menyelesaikan teka-teki soal cerita belanja di kantin"
        ],
        highlightBox: {
          label: "Mutiara Matematika",
          text: "Berhitung itu seru dan mudah jika kita meletakkan angka di kamar nilai tempat yang tepat!"
        },
        speakerNotes: "Buka kelas dengan menunjukkan 2 kantong lidi atau balok susun puluhan.",
        imageUrl: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Alat peraga balok matematika untuk membongkar nilai tempat puluhan dan satuan."
      },
      {
        id: "m2_2",
        slideNumber: 2,
        slideType: "content",
        title: "Kamar Puluhan dan Kamar Satuan",
        subtitle: "Mengurai Bilangan 2 Angka",
        tag: "NILAI TEMPAT",
        points: [
          "Angka sebelah kanan = Kamar SATUAN (menghitung satuan lepas 1-9).",
          "Angka sebelah kiri = Kamar PULUHAN (menghitung kelompok sepuluh).",
          "Contoh bilangan 53: artinya 5 Puluhan (50) + 3 Satuan (3)."
        ],
        highlightBox: {
          label: "Aturan Emas Bersusun",
          text: "Saat menjumlahkan bersusun, selalu hitung kamar SATUAN terlebih dahulu baru pindah ke kamar PULUHAN!"
        },
        speakerNotes: "Tuliskan contoh 24 + 13 di papan tulis menggunakan kapur atau spidol berwarna beda.",
        imageUrl: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Kamar puluhan dan satuan yang tersusun rapi memudahkan penjumlahan."
      }
    ]
  },

  // --- KELAS 4 SD ---
  {
    id: "deck-ipas-4-bab1",
    judulDeck: "Tumbuhan, Sumber Kehidupan di Bumi",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    semester: "Semester 1",
    topik: "Bagian Tubuh Tumbuhan & Keajaiban Fotosintesis",
    deskripsi: "Media presentasi interaktif lengkap membahas bagian tubuh tumbuhan, proses fotosintesis, serta peran vital tumbuhan bagi kelangsungan hidup bumi.",
    profilPancasila: ["Bernalar Kritis", "Mandiri", "Bergotong Royong"],
    durasiMenit: 70,
    targetAudiens: "Peserta Didik Kelas 4 SD (Fase B)",
    themeColor: "emerald",
    slides: [
      {
        id: "s1",
        slideNumber: 1,
        slideType: "title",
        title: "Tumbuhan, Sumber Kehidupan di Bumi",
        subtitle: "IPAS Fase B - Kelas 4 SD | Kurikulum Merdeka",
        tag: "MODUL AJAR & PPT INTERAKTIF",
        points: [
          "Menyelidiki organ dan struktur tubuh tumbuhan di sekitar kita",
          "Membongkar rahasia dapur alami tumbuhan: Fotosintesis",
          "Menumbuhkan kepedulian menjaga paru-paru hijau bumi"
        ],
        highlightBox: {
          label: "Pesan Inspiratif",
          text: "Setiap helai daun hijau yang terkena sinar mentari adalah laboratorium ajaib penghasil oksigen untuk kita bernapas."
        },
        speakerNotes: "Buka sesi presentasi dengan membawa satu tanaman pot kecil ke depan kelas.",
        imageUrl: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Helai daun hijau menangkap sinar mentari pagi untuk proses fotosintesis."
      },
      {
        id: "s2",
        slideNumber: 2,
        slideType: "content",
        title: "Bagian Tubuh Tumbuhan & Fungsinya",
        subtitle: "Akar, Batang, Daun, Bunga, dan Buah",
        tag: "STRUKTUR TANAMAN",
        points: [
          "Akar: Menancap di dalam tanah menyerap air dan unsur hara mineral.",
          "Batang: Menopang tubuh tumbuhan dan menyalurkan air dari akar ke daun.",
          "Daun: Pabrik tempat terjadinya proses fotosintesis memasak makanan.",
          "Bunga: Organ perkembangbiakan generatif melalui penyerbukan serbuk sari."
        ],
        highlightBox: {
          label: "Fakta Ilmiah",
          text: "Akar serabut dimiliki oleh padi dan jagung, sedangkan akar tunggang dimiliki mangga dan durian."
        },
        speakerNotes: "Ajak siswa mengamati perbedaan akar pada tanaman monokotil dan dikotil.",
        imageUrl: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Sistem perakaran pohon kokoh menyerap air dan nutrisi dari tanah."
      },
      {
        id: "s3",
        slideNumber: 3,
        slideType: "deepdive",
        title: "Dapur Ajaib: Proses Fotosintesis",
        subtitle: "Bagaimana Tumbuhan Hijau Menghasilkan Makanan?",
        tag: "FOTOSINTESIS",
        points: [
          "Bahan Masak: Air (H2O) diserap akar + Karbon Dioksida (CO2) diserap stomata daun.",
          "Kompor Energi: Cahaya matahari diserap oleh pigmen hijau daun bernama Klorofil.",
          "Hasil Masakan: Zat tepung/Glukosa sebagai sumber energi tumbuhan + Gas Oksigen (O2) yang dilepaskan ke udara."
        ],
        highlightBox: {
          label: "Penyegar Udara Alami",
          text: "Duduk di bawah pohon rindang saat siang hari terasa sejuk karena tumbuhan melepaskan oksigen murni!"
        },
        speakerNotes: "Tanyakan kepada siswa: Mengapa fotosintesis pada tumbuhan umumnya terjadi di siang hari?",
        imageUrl: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Sinar mentari menyinari daun hijau untuk menghasilkan oksigen segar."
      },
      {
        id: "s4",
        slideNumber: 4,
        slideType: "quiz",
        title: "Kuis Interaktif: Uji Pemahamanmu!",
        subtitle: "Cek Pemahaman Materi Fotosintesis",
        tag: "KUIS INTERAKTIF",
        points: [
          "Jawab pertanyaan di bawah ini dengan tepat:",
          "Gas apakah yang dihasilkan oleh tumbuhan pada akhir proses fotosintesis?"
        ],
        quiz: {
          question: "Gas apakah yang dihasilkan oleh daun tumbuhan hijau dari hasil fotosintesis?",
          options: [
            "A. Karbon Dioksida",
            "B. Gas Oksigen (O2)",
            "C. Gas Karbon Monoksida",
            "D. Gas Metana"
          ],
          correctIndex: 1,
          explanation: "Benar sekali! Hasil utama fotosintesis adalah Karbon Karbohidrat (Glukosa) dan Gas Oksigen yang sangat berguna bagi pernapasan makhluk hidup."
        },
        speakerNotes: "Minta perwakilan kelompok menjawab pertanyaan dengan menekan tombol opsi.",
        imageUrl: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Pabrik oksigen dunia: tanaman hijau yang sehat dan terawat."
      }
    ]
  },

  // --- KELAS 5 SD ---
  {
    id: "deck-ipas-5-bab1",
    judulDeck: "Melihat karena Cahaya, Mendengar karena Bunyi",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 5",
    jenjang: "SD",
    fase: "Fase C",
    semester: "Semester 1",
    topik: "Sifat Gelombang Cahaya, Bunyi, dan Organ Penglihatan-Pendengaran",
    deskripsi: "Presentasi fisika dan biologi kelas 5 SD membahas pembiasan cahaya, spektrum warna pelangi, perambatan getaran bunyi, dan cara merawat indra tubuh.",
    profilPancasila: ["Bernalar Kritis", "Kreatif"],
    durasiMenit: 70,
    targetAudiens: "Peserta Didik Kelas 5 SD",
    themeColor: "amber",
    slides: [
      {
        id: "c5_1",
        slideNumber: 1,
        slideType: "title",
        title: "Melihat karena Cahaya, Mendengar karena Bunyi",
        subtitle: "IPAS Fase C - Kelas 5 SD | Kurikulum Merdeka",
        tag: "GELOMBANG & INDRA MANUSIA",
        points: [
          "Menginvestigasi sifat cahaya merambat lurus, memantul, dan membiaskan",
          "Menelusuri bagaimana mata kita menangkap spektrum warna dunia",
          "Memahami perambatan gelombang bunyi melalui zat padat, cair, dan gas"
        ],
        highlightBox: {
          label: "Keajaiban Cahaya",
          text: "Cahaya menempuh perjalanan 300.000 km hanya dalam 1 detik, menjadi entitas tercepat di jagat raya!"
        },
        speakerNotes: "Gunakan senter dan prisma kaca atau gelas bening berisi air untuk mendemonstrasikan pembiasan.",
        imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Warna-warni spektrum cahaya pelangi indah membiaskan keajaiban alam."
      },
      {
        id: "c5_2",
        slideNumber: 2,
        slideType: "content",
        title: "Sifat-Sifat Gelombang Cahaya",
        subtitle: "Mengapa Pensil di Dalam Gelas Air Terlihat Patah?",
        tag: "OPTIK FISIKA",
        points: [
          "1. Merambat Lurus: Membentuk bayangan gelap jika terhalang benda tak tembus cahaya.",
          "2. Menembus Benda Bening: Seperti kaca jendela dan plastik transparan.",
          "3. Dapat Dipantulkan: Cermin datar menghasilkan bayangan maya, tegak, sama besar.",
          "4. Dapat Dibiaskan: Terjadi pembelokan arah rambat saat melewati medium beda kerapatan.",
          "5. Dapat Diuraikan: Tetesan air hujan menguraikan cahaya putih matahari menjadi pelangi 7 warna."
        ],
        highlightBox: {
          label: "Tips Anatomi Mata",
          text: "Retina adalah layar di belakang bola mata yang dipenuhi sel batang dan kerucut peka warna."
        },
        speakerNotes: "Jelaskan pentingnya menjaga jarak baca minimal 30 cm dari layar gawai untuk melindungi otot mata.",
        imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Percobaan sifat gelombang cahaya dan getaran bunyi di laboratorium sekolah."
      }
    ]
  },

  // --- KELAS 6 SD ---
  {
    id: "deck-ipas-6-bab1",
    judulDeck: "Bumi, Tata Surya, dan Fenomena Gerhana",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 6",
    jenjang: "SD",
    fase: "Fase C",
    semester: "Semester 1",
    topik: "Sistem Tata Surya, Rotasi-Revolusi Bumi, dan Gerhana",
    deskripsi: "Presentasi astronomi kelas 6 SD: 8 planet tata surya, revolusi bumi penentu musim, zona waktu dunia, serta mekanisme gerhana matahari dan bulan.",
    profilPancasila: ["Bernalar Kritis", "Kreatif"],
    durasiMenit: 70,
    targetAudiens: "Peserta Didik Kelas 6 SD",
    themeColor: "cyber",
    slides: [
      {
        id: "t6_1",
        slideNumber: 1,
        slideType: "title",
        title: "Bumi, Tata Surya, dan Fenomena Gerhana",
        subtitle: "IPAS Fase C - Kelas 6 SD | Kurikulum Merdeka",
        tag: "ASTRONOMI TATA SURYA",
        points: [
          "Menjelajahi matahari dan 8 planet pengorbitnya dalam orbit elips",
          "Menganalisis dampak rotasi (24 jam) dan revolusi bumi (365 hari)",
          "Menyelidiki garis lurus fenomena gerhana matahari dan gerhana bulan"
        ],
        highlightBox: {
          label: "Skala Semesta",
          text: "Bumi adalah titik biru mungil yang sempurna menyediakan oksigen dan air bagi jutaan spesies makhluk hidup."
        },
        speakerNotes: "Gunakan model bola dunia (globe) dan senter untuk memperagakan pergantian siang-malam.",
        imageUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Planet Bumi yang indah berputar dalam orbit tata surya mengelilingi matahari."
      },
      {
        id: "t6_2",
        slideNumber: 2,
        slideType: "content",
        title: "Delapan Planet Pengeliling Matahari",
        subtitle: "Dari Merkurius hingga Neptunus",
        tag: "PLANET KITA",
        points: [
          "Planet Dalam (Terestrial Berbatu): Merkurius (terdekat), Venus (terpanas), Bumi (berkehidupan), Mars (planet merah).",
          "Planet Luar (Raksasa Gas Dingin): Yupiter (terbesar), Saturnus (bercincin indah), Uranus (berotasi miring), Neptunus (terjauh dan berangin kencang).",
          "Semua planet terikat oleh tarikan gaya gravitasi matahari yang sangat masif."
        ],
        highlightBox: {
          label: "Gerhana Matahari vs Bulan",
          text: "Gerhana Matahari: Matahari - BULAN - Bumi | Gerhana Bulan: Matahari - BUMI - Bulan"
        },
        speakerNotes: "Tekankan posisi objek penengah: jika Bulan di tengah = Gerhana Matahari; jika Bumi di tengah = Gerhana Bulan.",
        imageUrl: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=800&q=80",
        imageCaption: "Bayangan gerhana saat garis edar matahari, bumi, dan bulan sejajar."
      }
    ]
  }
];
