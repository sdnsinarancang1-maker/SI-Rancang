import React, { useState, useEffect, useRef } from "react";
import {
  Presentation,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Download,
  Printer,
  Search,
  BookOpen,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  FileText,
  Clock,
  Layers,
  Sparkle,
  Eye,
  Check,
  Compass,
  Palette,
  Target,
  Users,
  Award,
  Share2,
  Sliders,
  ShieldCheck,
  Flame,
  ExternalLink,
  Image as ImageIcon,
  Camera,
  FileImage,
  ZoomIn
} from "lucide-react";
import pptxgen from "pptxgenjs";
import html2canvas from "html2canvas";
import { Pengaturan } from "../types";
import { showToastSuccess, notifySimpanError } from "../lib/swal";
import { ALL_KURIKULUM_DECKS } from "../data/kurikulumLengkapData";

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
  jenjang: string;
  fase: string;
  semester: string;
  topik: string;
  deskripsi: string;
  profilPancasila: string[];
  durasiMenit: number;
  targetAudiens: string;
  themeColor?: string;
  slides: SlidePpt[];
}

interface PptPresentasiAIViewProps {
  config: Pengaturan;
  initialDeckId?: string;
}

// Koleksi Awal Slide Presentasi Resmi Kurikulum Merdeka Terupdate
const INITIAL_DECKS: DeckPpt[] = [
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
        speakerNotes: "Guru menyapa siswa dengan hangat, mengajak mengamati pot tanaman di sudut kelas, lalu mengaitkannya dengan topik hari ini."
      },
      {
        id: "s2",
        slideNumber: 2,
        slideType: "objective",
        title: "Tujuan Pembelajaran Hari Ini",
        subtitle: "Capaian Pembelajaran (CP) Esensial Fase B",
        tag: "TARGET BELAJAR",
        points: [
          "Mengidentifikasi bagian tubuh tumbuhan (akar, batang, daun, bunga, buah, biji) dan fungsinya masing-masing.",
          "Menganalisis proses fotosintesis dan zat-zat yang dibutuhkan serta dihasilkannya.",
          "Menjelaskan pentingnya tumbuhan bagi kelangsungan hidup manusia dan hewan di bumi.",
          "Mempraktikkan sikap peduli dan syukur dengan merawat tanaman di sekolah."
        ],
        highlightBox: {
          label: "Fokus Profil Pelajar Pancasila",
          text: "Bernalar Kritis saat menganalisis proses fotosintesis & Bergotong Royong saat diskusi kelompok."
        },
        speakerNotes: "Jelaskan tujuan pembelajaran secara lugas agar siswa paham arah kegiatan dan target kompetensi yang dicapai."
      },
      {
        id: "s3",
        slideNumber: 3,
        slideType: "pemantik",
        title: "Pernahkah Kamu Berpikir?",
        subtitle: "Apersepsi & Pertanyaan Pemantik Kontekstual",
        tag: "APERSEPSI NYATA",
        points: [
          "Dari mana pohon beringin yang sangat raksasa mendapatkan makanan padahal ia tidak punya mulut?",
          "Mengapa saat kita berteduh di bawah pohon rindang pada siang terik terasa jauh lebih sejuk?",
          "Apa jadinya jika di seluruh permukaan bumi tiba-tiba semua tumbuhan hijau musnah?"
        ],
        highlightBox: {
          label: "Tantangan Berpikir Cepat",
          text: "Diskusikan dengan teman sebangkumu selama 2 menit: Apakah tumbuhan juga butuh makan dan minum seperti kita?"
        },
        speakerNotes: "Beri kesempatan 2-3 siswa untuk mengutarakan pendapat spontan mereka. Jangan salahkan jawaban awal siswa."
      },
      {
        id: "s4",
        slideNumber: 4,
        slideType: "concept",
        title: "Peta Konsep Pembelajaran",
        subtitle: "Alur Pembahasan Bab 1 IPAS",
        tag: "ALUR BELAJAR",
        points: [
          "Organ Tubuh Tumbuhan: Akar, Batang, Daun, Bunga, Buah, dan Biji",
          "Bahan Fotosintesis: Air (H2O), Karbon Dioksida (CO2), Klorofil, dan Cahaya Matahari",
          "Hasil Fotosintesis: Glukosa (Zat Gula Makanan) dan Oksigen Segar (O2)",
          "Peran Global: Produsen Utama Rantai Makanan & Penjaga Keseimbangan Iklim Bumi"
        ],
        highlightBox: {
          label: "Konsep Kunci",
          text: "Tumbuhan adalah organisme AUTOTROF (mampu memproduksi makanan sendiri tanpa memangsa organisme lain)."
        },
        speakerNotes: "Perlihatkan gambaran besar peta konsep agar struktur pengetahuan siswa tertata dengan runtut."
      },
      {
        id: "s5",
        slideNumber: 5,
        slideType: "content",
        title: "Organ Tubuh Tumbuhan & Fungsinya",
        subtitle: "Kerja Sama Sempurna Bagian-Bagian Tumbuhan",
        tag: "MATERI INTI 1",
        points: [
          "Akar: Menopang tanaman agar kokoh di tanah serta menyerap air dan mineral unsur hara.",
          "Batang: Menegakkan tanaman dan menjadi jalur pipa transportasi (xilem & floem) air dan nutrisi.",
          "Daun: Dapur utama tempat berlangsungnya fotosintesis karena memiliki zat hijau klorofil.",
          "Bunga, Buah & Biji: Alat perkembangbiakan generatif untuk melanjutkan keturunan spesies tumbuhan."
        ],
        highlightBox: {
          label: "Tips Cepat Hafal",
          text: "Akar = Penyerap & Penopang | Batang = Penyalur & Penegak | Daun = Dapur Tempat Memasak"
        },
        speakerNotes: "Bisa ditunjukkan contoh fisik tanaman asli berakar serabut atau tunggang yang dibawa guru ke ruang kelas."
      },
      {
        id: "s6",
        slideNumber: 6,
        slideType: "deepdive",
        title: "Keajaiban Proses Fotosintesis",
        subtitle: "Bagaimana Daun Hijau Memasak Makanan?",
        tag: "MATERI INTI 2",
        points: [
          "1. Akar menyerap air dan garam mineral dari dalam tanah, dialirkan ke daun melalui pembuluh batang.",
          "2. Stomata (mulut daun mikroskopis) menyerap gas karbon dioksida (CO2) dari udara bebas.",
          "3. Klorofil menangkap energi sinar matahari dan memicu reaksi penggabungan kimiawi.",
          "4. Reaksi menghasilkan Glukosa (zat gula untuk tumbuh) serta Oksigen (O2) yang dilepaskan ke udara."
        ],
        highlightBox: {
          label: "Rumus Sederhana Fotosintesis",
          text: "Air (Tanah) + Karbon Dioksida (Udara) + Cahaya Matahari + Klorofil => Glukosa (Energi) + Oksigen (O2)"
        },
        speakerNotes: "Tekankan bahwa fotosintesis hanya terjadi secara efektif bila ada cahaya matahari dan klorofil."
      },
      {
        id: "s7",
        slideNumber: 7,
        slideType: "content",
        title: "Mengapa Tumbuhan Adalah Paru-Paru Bumi?",
        subtitle: "Siklus Oksigen dan Keseimbangan Ekosistem",
        tag: "KONTEKS DUNIA NYATA",
        points: [
          "Manusia dan hewan bernapas menghirup O2 dan mengeluarkan CO2 setiap detik tanpa henti.",
          "Tumbuhan membersihkan udara kotor tersebut dengan menyerap CO2 dan menggantinya dengan O2 murni.",
          "Hutan hujan tropis di Indonesia merupakan salah satu paru-paru dunia terbesar di bumi.",
          "Akar pepohonan lebat juga menahan air hujan di dalam tanah untuk mencegah tanah longsor dan banjir."
        ],
        highlightBox: {
          label: "Fakta Mengagumkan",
          text: "Satu pohon dewasa yang rindang mampu menghasilkan pasokan oksigen bersih untuk 4 orang bernapas setiap harinya!"
        },
        speakerNotes: "Ajak siswa bersyukur atas anugerah alam dan hutan Indonesia yang subur dan hijau."
      },
      {
        id: "s8",
        slideNumber: 8,
        slideType: "activity",
        title: "Aktivitas Kelompok: Misi Dokter Tanaman",
        subtitle: "Investigasi dan Diskusi Kolaboratif di Kelas",
        tag: "DISKUSI & PRAKTIK",
        points: [
          "Bentuk kelompok kecil beranggotakan 4-5 siswa bersama teman sekelas.",
          "Diskusikan kasus: Tanaman cabai milik Budi daunnya menguning dan layu meski sering disiram di dalam kamar gelap. Apa penyebabnya?",
          "Tuliskan 3 resep tindakan yang harus dilakukan Budi agar tanamannya kembali hijau dan subur.",
          "Presentasikan kesimpulan kelompokmu di depan kelas (2 menit per perwakilan)!"
        ],
        highlightBox: {
          label: "Panduan Penyelidikan",
          text: "Gunakan konsep kebutuhan fotosintesis (cahaya matahari, air yang cukup tidak berlebih, sirkulasi udara)."
        },
        speakerNotes: "Beri waktu 10-15 menit untuk kelompok berdiskusi sambil guru berkeliling memandu jalannya penyelidikan."
      },
      {
        id: "s9",
        slideNumber: 9,
        slideType: "quiz",
        title: "Kuis Cepat Pemahaman!",
        subtitle: "Uji Daya Ingat dan Logika Materi Fotosintesis",
        tag: "CEK PEMAHAMAN SISWA",
        points: [
          "Simak pertanyaan di bawah ini dengan cermat bersama seluruh siswa di kelas.",
          "Pilih satu opsi yang paling tepat!"
        ],
        quiz: {
          question: "Gas apa yang diserap oleh daun tumbuhan dari udara untuk bahan fotosintesis, dan gas apa yang dikeluarkan sebagai hasilnya?",
          options: [
            "A. Menyerap Oksigen, Mengeluarkan Karbon Dioksida",
            "B. Menyerap Karbon Dioksida, Mengeluarkan Oksigen",
            "C. Menyerap Nitrogen, Mengeluarkan Karbon Monoksida",
            "D. Menyerap Air, Mengeluarkan Klorofil"
          ],
          correctIndex: 1,
          explanation: "Tepat sekali! Daun menyerap gas Karbon Dioksida (CO2) lewat stomata dan menghasilkan Oksigen (O2) yang sangat bermanfaat bagi pernapasan makhluk hidup."
        },
        speakerNotes: "Minta siswa mengangkat tangan secara serentak untuk opsi A, B, C, atau D. Kemudian tekan tombol jawaban benar."
      },
      {
        id: "s10",
        slideNumber: 10,
        slideType: "summary",
        title: "Rangkuman & Aksi Peduli Nyata",
        subtitle: "Refleksi Karakter Profil Pelajar Pancasila",
        tag: "KESIMPULAN & REFLEKSI",
        points: [
          "Tumbuhan memiliki organ khusus yang saling melengkapi: akar, batang, daun, bunga, buah, dan biji.",
          "Melalui fotosintesis, tumbuhan menjadi produsen makanan pertama dan penyuplai oksigen utama bumi.",
          "Merawat tanaman pekarangan dan menjaga kebersihan lingkungan adalah ibadah dan wujud syukur kita.",
          "Komitmen Kelas: Mari kita menyiram tanaman kelas dan tidak memetik daun sembarangan!"
        ],
        highlightBox: {
          label: "Tugas Refleksi di Rumah",
          text: "Siramlah 1 tanaman di halaman rumahmu dan amati bagian daun serta batangnya bersama orang tua."
        },
        speakerNotes: "Guru memberikan apresiasi kepada seluruh siswa atas kerja samanya yang luar biasa hari ini, lalu menutup dengan doa."
      }
    ]
  },
  {
    id: "deck-mat-4-bab1",
    judulDeck: "Bilangan Cacah Sampai 10.000 & Nilai Tempat",
    mapel: "Matematika",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    semester: "Semester 1",
    topik: "Membaca, Menulis & Menentukan Nilai Tempat Ribuan",
    deskripsi: "Presentasi visual interaktif matematika kelas 4 tentang membaca lambang bilangan 4 angka, dekomposisi nilai tempat, dan membandingkan harga barang kontekstual.",
    profilPancasila: ["Bernalar Kritis", "Mandiri"],
    durasiMenit: 70,
    targetAudiens: "Peserta Didik Kelas 4 SD",
    themeColor: "indigo",
    slides: [
      {
        id: "m1",
        slideNumber: 1,
        slideType: "title",
        title: "Bilangan Cacah Sampai 10.000 & Nilai Tempat",
        subtitle: "Matematika Fase B - Kelas 4 SD | Kurikulum Merdeka",
        tag: "MATEMATIKA KONTEKSTUAL",
        points: [
          "Mengenal, membaca, dan menuliskan lambang bilangan 4 digit dengan benar",
          "Membongkar rahasia nilai tempat: Ribuan, Ratusan, Puluhan, dan Satuan",
          "Penerapan praktis belanja dan uang rupiah di kehidupan nyata"
        ],
        highlightBox: {
          label: "Inspirasi Matematika",
          text: "Angka yang sama dapat bernilai sangat besar atau kecil tergantung di mana rumah nilainya berada!"
        },
        speakerNotes: "Buka pelajaran dengan memperlihatkan selembar uang mainan nominal Rp5.000 atau Rp10.000."
      },
      {
        id: "m2",
        slideNumber: 2,
        slideType: "objective",
        title: "Tujuan Pembelajaran Matematika",
        subtitle: "Capaian Pembelajaran Elemen Bilangan",
        tag: "TARGET KOMPETENSI",
        points: [
          "Membaca bilangan cacah hingga 10.000 yang disajikan dalam bentuk angka dan kata.",
          "Menentukan nilai tempat dan nilai angka setiap digit (ribuan, ratusan, puluhan, satuan).",
          "Melakukan dekomposisi bilangan ke dalam bentuk penjumlahan panjang.",
          "Membandingkan dan mengurutkan harga barang dari yang termurah hingga termahal."
        ],
        highlightBox: {
          label: "Profil Pelajar Pancasila",
          text: "Bernalar Kritis dalam menganalisis posisi angka dan ketelitian berhitung."
        },
        speakerNotes: "Jelaskan target pembelajaran agar siswa termotivasi menguasai materi nilai tempat."
      },
      {
        id: "m3",
        slideNumber: 3,
        slideType: "pemantik",
        title: "Kasus Kantin Sekolah: Mana yang Lebih Besar?",
        subtitle: "Apersepsi Berbelanja di Kehidupan Sehari-hari",
        tag: "APERSEPSI BELANJA",
        points: [
          "Di kantin kejujuran sekolah, harga satu kotak susu adalah Rp4.350.",
          "Sedangkan harga satu bungkus roti keju adalah Rp4.530.",
          "Keduanya memiliki angka 4, 3, 5, dan 0. Apakah harganya sama persis?",
          "Mengapa letak angka yang berbeda membuat harganya menjadi berbeda?"
        ],
        highlightBox: {
          label: "Pertanyaan Detektif",
          text: "Di manakah letak perbedaan angka 5 dan 3 pada kedua harga tersebut?"
        },
        speakerNotes: "Ajak siswa membandingkan kedua bilangan secara interaktif dari depan ke belakang."
      },
      {
        id: "m4",
        slideNumber: 4,
        slideType: "concept",
        title: "Empat Rumah Nilai Tempat (4 Digit)",
        subtitle: "Dari Kanan ke Kiri: Satuan hingga Ribuan",
        tag: "KONSEP NILAI TEMPAT",
        points: [
          "Rumah ke-1 (Paling Kanan): Satuan (Nilainya 1 sampai 9)",
          "Rumah ke-2: Puluhan (Kelipatan 10, nilainya 10 sampai 90)",
          "Rumah ke-3: Ratusan (Kelipatan 100, nilainya 100 sampai 900)",
          "Rumah ke-4: Ribuan (Kelipatan 1.000, nilainya 1.000 sampai 9.000)"
        ],
        highlightBox: {
          label: "Tanda Titik Pemisah",
          text: "Gunakan tanda titik (.) setelah tiga angka dari belakang untuk memudahkan pembacaan ribuan: 4.750"
        },
        speakerNotes: "Gunakan analogi rumah bertingkat atau kantong nilai tempat bergradasi warna."
      },
      {
        id: "m5",
        slideNumber: 5,
        slideType: "deepdive",
        title: "Contoh Dekomposisi Bilangan: 7.642",
        subtitle: "Menguraikan Bilangan Menjadi Bentuk Panjang",
        tag: "LATIHAN BERSAMA",
        points: [
          "Angka 7 menempati Ribuan => Nilai angkanya = 7.000",
          "Angka 6 menempati Ratusan => Nilai angkanya = 600",
          "Angka 4 menempati Puluhan => Nilai angkanya = 40",
          "Angka 2 menempati Satuan => Nilai angkanya = 2",
          "Bentuk Panjang: 7.642 = 7.000 + 600 + 40 + 2",
          "Dibaca: 'Tujuh ribu enam ratus empat puluh dua'"
        ],
        highlightBox: {
          label: "Hati-hati dengan Angka Nol (0)",
          text: "Pada bilangan 8.045: angka ratusannya 0, dibaca 'Delapan ribu empat puluh lima'."
        },
        speakerNotes: "Minta 2 siswa maju ke depan kelas untuk menuliskan bentuk panjang bilangan 5.823."
      },
      {
        id: "m6",
        slideNumber: 6,
        slideType: "quiz",
        title: "Tantangan Kuis Nilai Tempat!",
        subtitle: "Siapa Cepat dan Teliti Menjawab?",
        tag: "KUIS CEPAT",
        points: [
          "Perhatikan bilangan berikut: 9.385",
          "Berapa nilai tempat dan nilai angka dari digit 3?"
        ],
        quiz: {
          question: "Pada bilangan 9.385, angka 3 menempati nilai tempat ... dan bernilai ...",
          options: [
            "A. Puluhan, bernilai 30",
            "B. Ribuan, bernilai 3.000",
            "C. Ratusan, bernilai 300",
            "D. Satuan, bernilai 3"
          ],
          correctIndex: 2,
          explanation: "Tepat! Digit 3 berada pada urutan ketiga dari belakang sehingga menempati nilai tempat Ratusan dengan nilai 300."
        },
        speakerNotes: "Tekan tombol jawaban setelah siswa kelas menjawab secara serentak."
      },
      {
        id: "m7",
        slideNumber: 7,
        slideType: "summary",
        title: "Rangkuman Matematika Hari Ini",
        subtitle: "Kesimpulan & Aplikasi Kehidupan",
        tag: "RANGKUMAN",
        points: [
          "Bilangan 4 digit terdiri dari ribuan, ratusan, puluhan, dan satuan.",
          "Nilai tempat ditentukan oleh letak angka dalam suatu susunan bilangan.",
          "Untuk membandingkan dua bilangan ribuan, bandingkan angka terdepan (ribuan) terlebih dahulu.",
          "Menguasai nilai tempat mempermudah kita menabung, berhitung, dan menghargai uang rupiah."
        ],
        highlightBox: {
          label: "Misi Mandiri",
          text: "Catatlah harga 3 barang belanjaan di warung dekat rumahmu, lalu urutkan dari yang paling murah!"
        },
        speakerNotes: "Tutup pelajaran dengan tepuk anak pintar dan berikan apresiasi atas ketelitian siswa berhitung."
      }
    ]
  },
  {
    id: "deck-bind-4-bab1",
    judulDeck: "Sudah Besar (Kalimat Transitif & Intransitif)",
    mapel: "Bahasa Indonesia",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    semester: "Semester 1",
    topik: "Mengenal Pertumbuhan Diri & Struktur Kalimat SPOK",
    deskripsi: "Presentasi interaktif Bahasa Indonesia Fase B membahas pertumbuhan kedewasaan, mengenali emosi/fobia, serta menguasai kalimat transitif dan intransitif.",
    profilPancasila: ["Mandiri", "Kreatif", "Bernalar Kritis"],
    durasiMenit: 70,
    targetAudiens: "Peserta Didik Kelas 4 SD",
    themeColor: "amber",
    slides: [
      {
        id: "b1",
        slideNumber: 1,
        slideType: "title",
        title: "Sudah Besar: Mengenal Diri & Struktur Kalimat",
        subtitle: "Bahasa Indonesia Fase B - Kelas 4 SD | Kurikulum Merdeka",
        tag: "BAHASA INDONESIA TERPADU",
        points: [
          "Mengeksplorasi perubahan diri seiring bertambahnya usia",
          "Mengenali emosi, rasa takut yang wajar, dan fobia",
          "Menguasai pembeda kalimat transitif (S-P-O) dan intransitif (S-P-K)"
        ],
        highlightBox: {
          label: "Semangat Belajar",
          text: "Bahasa yang santun dan kalimat yang teratur mencerminkan pribadi anak Indonesia yang cerdas dan berbudi."
        },
        speakerNotes: "Awali dengan bertanya kepada siswa: Baju apa saat TK yang sekarang sudah tidak muat lagi?"
      },
      {
        id: "b2",
        slideNumber: 2,
        slideType: "content",
        title: "Perbedaan Kalimat Transitif & Intransitif",
        subtitle: "Kunci Terletak pada Kehadiran Objek (O)",
        tag: "TATA BAHASA DASAR",
        points: [
          "Kalimat Transitif: Kalimat yang predikatnya (kata kerja) MEMERLUKAN Objek penderita agar maknanya lengkap (Pola: S - P - O). Contoh: 'Lani (S) membaca (P) buku cerita (O)'.",
          "Kalimat Intransitif: Kalimat yang predikatnya TIDAK MEMERLUKAN Objek, maknanya sudah utuh atau hanya ditambah keterangan (Pola: S - P atau S - P - K). Contoh: 'Adik (S) tertawa (P) riang (K)'.",
          "Uji Praktis: Tanyakan 'Membaca apa?' Jika ada jawabannya, itu adalah Objek, maka kalimatnya Transitif!"
        ],
        highlightBox: {
          label: "Ciri Imbuhan",
          text: "Transitif umumnya berimbuhan me- (menulis, memakan). Intransitif umumnya berimbuhan ber- (berlari, bermain) atau kata keadaan."
        },
        speakerNotes: "Ajak siswa membuat 1 contoh kalimat dengan kata kerja 'menyiram' dan 'melompat'."
      },
      {
        id: "b3",
        slideNumber: 3,
        slideType: "quiz",
        title: "Cek Pemahaman Kalimat!",
        subtitle: "Uji Ketepatan Menentukan Jenis Kalimat",
        tag: "KUIS INTERAKTIF",
        points: [
          "Manakah kalimat di bawah ini yang merupakan KALIMAT TRANSITIF?"
        ],
        quiz: {
          question: "Pilihlah kalimat yang termasuk Kalimat Transitif (memiliki objek penderita):",
          options: [
            "A. Burung gereja berkicau merdu di dahan pohon.",
            "B. Kaka tertidur lelap di sofa ruang tamu.",
            "C. Ibu membelikan adik sepatu sekolah baru.",
            "D. Ombak laut bergulung-gulung ke pantai."
          ],
          correctIndex: 2,
          explanation: "Tepat! Pilihan C memiliki objek penderita: Ibu (S) membelikan (P) adik (O1) sepatu sekolah baru (O2). Sedangkan kalimat lainnya tidak memiliki objek penderita melainkan keterangan suasana/tempat."
        },
        speakerNotes: "Minta siswa menganalisis unsur S-P-O-K dari setiap opsi kalimat sebelum melihat jawaban."
      }
    ]
  },
  {
    id: "deck-pancasila-4-bab1",
    judulDeck: "Aku Anak yang Patuh Aturan & Norma di Masyarakat",
    mapel: "Pendidikan Pancasila",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    semester: "Semester 1",
    topik: "Empat Norma Kehidupan, Hak, dan Kewajiban Warga",
    deskripsi: "Presentasi interaktif Pendidikan Pancasila tentang pembiasaan hidup beraturan, jenis norma (agama, susila, kesopanan, hukum), serta menyeimbangkan hak dan kewajiban.",
    profilPancasila: ["Beriman, Bertakwa & Berakhlak Mulia", "Bergotong Royong"],
    durasiMenit: 70,
    targetAudiens: "Peserta Didik Kelas 4 SD",
    themeColor: "rose",
    slides: [
      {
        id: "p1",
        slideNumber: 1,
        slideType: "title",
        title: "Aku Anak yang Patuh Aturan & Norma di Masyarakat",
        subtitle: "Pendidikan Pancasila Fase B - Kelas 4 SD | Kurikulum Merdeka",
        tag: "KARAKTER BANGSA",
        points: [
          "Memahami hakikat aturan dan norma dalam kehidupan sehari-hari",
          "Mengenal 4 jenis norma: Agama, Kesusilaan, Kesopanan, dan Hukum",
          "Menunaikan kewajiban dengan ikhlas sebelum menuntut hak kita"
        ],
        highlightBox: {
          label: "Nilai Luhur Pancasila",
          text: "Ketertiban dan kerukunan bermula dari kepatuhan kita menaati aturan sederhana di rumah dan di sekolah."
        },
        speakerNotes: "Buka sesi dengan mengajak menyanyikan lagu nasional 'Garuda Pancasila'."
      },
      {
        id: "p2",
        slideNumber: 2,
        slideType: "content",
        title: "Empat Jenis Norma dalam Kehidupan Kita",
        subtitle: "Pedoman Bersama untuk Ketenteraman Masyarakat",
        tag: "NORMA & ATURAN",
        points: [
          "Norma Agama: Berasal dari wahyu Tuhan Yang Maha Esa. Sanksinya berupa dosa atau penyesalan batin.",
          "Norma Kesusilaan: Berasal dari bisikan hati nurani manusia mengenai baik dan buruk. Sanksinya rasa malu dan bersalah.",
          "Norma Kesopanan: Berasal dari tata krama, adat istiadat, dan kesepakatan pergaulan masyarakat. Sanksinya teguran atau dicela.",
          "Norma Hukum: Peraturan resmi tertulis yang dibuat pemerintah dan bersifat memaksa. Sanksinya denda atau hukuman pidana."
        ],
        highlightBox: {
          label: "Contoh Konkret Kesopanan",
          text: "Mencium tangan kedua orang tua saat pamit berangkat sekolah adalah wujud norma kesopanan Indonesia."
        },
        speakerNotes: "Tanyakan pada siswa: Pernahkah kalian ditegur karena melanggar aturan di kelas?"
      },
      {
        id: "p3",
        slideNumber: 3,
        slideType: "summary",
        title: "Kewajiban Dulu, Baru Menuntut Hak!",
        subtitle: "Prinsip Keadilan Peserta Didik Berkarakter",
        tag: "AKSI NYATA",
        points: [
          "Kewajiban Siswa: Mendengarkan guru, menjaga ketertiban kelas, mengerjakan tugas, dan menghormati teman.",
          "Hak Siswa: Mendapatkan ilmu pengetahuan, bimbingan yang ramah, ruang kelas yang nyaman, dan perlakuan adil.",
          "Melaksanakan kewajiban dengan sungguh-sungguh adalah kunci keberhasilan masa depan kita."
        ],
        highlightBox: {
          label: "Komitmen Diri",
          text: "Aku berjanji akan selalu mematuhi tata tertib sekolah dengan penuh rasa tanggung jawab!"
        },
        speakerNotes: "Ajak siswa membaca janji komitmen secara serentak dengan sikap tegap."
      }
    ]
  }
];

// Helper to strictly ensure decks are unique by id
const deduplicateDecks = (deckList: DeckPpt[]): DeckPpt[] => {
  const seen = new Set<string>();
  const result: DeckPpt[] = [];
  for (const d of deckList) {
    if (!d || !d.id) continue;
    if (!seen.has(d.id)) {
      seen.add(d.id);
      result.push(d);
    }
  }
  return result;
};

export const PptPresentasiAIView: React.FC<PptPresentasiAIViewProps> = ({ config, initialDeckId }) => {
  // Navigation tabs: "tayang" | "koleksi" | "generator"
  const [activeTab, setActiveTab] = useState<"tayang" | "koleksi" | "generator">("tayang");

  // Decks State (Load from localStorage if available, merge & deduplicate strictly)
  const [decks, setDecks] = useState<DeckPpt[]>(() => {
    try {
      const saved =
        localStorage.getItem("edadmin_ai_ppt_decks_v3") ||
        localStorage.getItem("edadmin_ai_ppt_decks_v2") ||
        localStorage.getItem("edadmin_ai_ppt_decks");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge to ensure ALL_KURIKULUM_DECKS exist while strictly deduplicating
          return deduplicateDecks([...parsed, ...ALL_KURIKULUM_DECKS]);
        }
      }
    } catch (e) {
      console.warn("Error loading saved PPT decks", e);
    }
    return deduplicateDecks(ALL_KURIKULUM_DECKS);
  });

  const [selectedDeckId, setSelectedDeckId] = useState<string>(() => {
    return initialDeckId || ALL_KURIKULUM_DECKS[0]?.id || "deck-ipas-4-bab1";
  });

  // Sync if initialDeckId changes
  useEffect(() => {
    if (initialDeckId) {
      setSelectedDeckId(initialDeckId);
      setActiveTab("tayang");
    }
  }, [initialDeckId]);

  // Current Active Deck & Slide
  const currentDeck = decks.find((d) => d.id === selectedDeckId) || decks[0] || ALL_KURIKULUM_DECKS[0];
  const [currentSlideIndex, setCurrentSlideIndex] = useState<number>(0);

  // Presenter Display Controls
  const [themeStyle, setThemeStyle] = useState<"emerald" | "navy" | "amber" | "cyber" | "clean">("emerald");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showNotes, setShowNotes] = useState<boolean>(false);
  const [isLaserActive, setIsLaserActive] = useState<boolean>(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [isPlayingSlideshow, setIsPlayingSlideshow] = useState<boolean>(false);
  const [slideshowInterval, setSlideshowInterval] = useState<number>(8); // seconds

  // Quiz Interaction State for the current slide
  const [quizSelectedOption, setQuizSelectedOption] = useState<number | null>(null);
  const [quizRevealed, setQuizRevealed] = useState<boolean>(false);

  // Search & Filters in Koleksi Tab (Khusus Jenjang SD)
  const [searchQuery, setSearchQuery] = useState("");
  const [filterJenjang, setFilterJenjang] = useState("SD");
  const [filterMapel, setFilterMapel] = useState("Semua");
  const [filterKelas, setFilterKelas] = useState("Semua");
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string; caption?: string } | null>(null);
  const [isDownloadingIllustration, setIsDownloadingIllustration] = useState(false);

  // AI Generator Form State
  const [genTopik, setGenTopik] = useState("Wujud Zat dan Perubahannya");
  const [genMapel, setGenMapel] = useState("Ilmu Pengetahuan Alam dan Sosial (IPAS)");
  const [genKelas, setGenKelas] = useState("Kelas 4");
  const [genJenjang, setGenJenjang] = useState("SD");
  const [genFase, setGenFase] = useState("Fase B");
  const [genSemester, setGenSemester] = useState("Semester 1");
  const [genJumlahSlide, setGenJumlahSlide] = useState(10);
  const [genFokus, setGenFokus] = useState("Ciri zat padat, cair, gas, perubahan wujud mencair, membeku, menguap, mengembun, dan percobaan nyata di kelas");
  const [isGenerating, setIsGenerating] = useState(false);

  const presentationRef = useRef<HTMLDivElement>(null);

  // Save decks to localStorage when changed
  useEffect(() => {
    try {
      localStorage.setItem("edadmin_ai_ppt_decks_v3", JSON.stringify(decks));
    } catch (e) {
      console.warn("Could not save PPT decks to localStorage", e);
    }
  }, [decks]);

  // Reset slide index & quiz when changing deck
  useEffect(() => {
    setCurrentSlideIndex(0);
    setQuizSelectedOption(null);
    setQuizRevealed(false);
  }, [selectedDeckId]);

  // Reset quiz state when changing slide
  useEffect(() => {
    setQuizSelectedOption(null);
    setQuizRevealed(false);
  }, [currentSlideIndex]);

  // Auto-slideshow effect
  useEffect(() => {
    let timer: any;
    if (isPlayingSlideshow && activeTab === "tayang") {
      timer = setInterval(() => {
        setCurrentSlideIndex((prev) => {
          if (prev + 1 < currentDeck.slides.length) {
            return prev + 1;
          } else {
            setIsPlayingSlideshow(false);
            return prev;
          }
        });
      }, slideshowInterval * 1000);
    }
    return () => clearInterval(timer);
  }, [isPlayingSlideshow, slideshowInterval, currentDeck.slides.length, activeTab]);

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== "tayang") return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)) return;

      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        handleNextSlide();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        handlePrevSlide();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTab, currentSlideIndex, currentDeck.slides.length, isFullscreen]);

  // Navigation handlers
  const handleNextSlide = () => {
    if (currentSlideIndex + 1 < currentDeck.slides.length) {
      setCurrentSlideIndex((prev) => prev + 1);
    }
  };

  const handlePrevSlide = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex((prev) => prev - 1);
    }
  };

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    if (!presentationRef.current) return;

    if (!document.fullscreenElement) {
      presentationRef.current
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => setIsFullscreen(true));
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  };

  // Sync fullscreen change event
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Laser Pointer Mouse Tracker
  const handleMouseMoveCanvas = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isLaserActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setLaserPos({ x, y });
  };

  // Current Slide
  const currentSlide = currentDeck.slides[currentSlideIndex] || currentDeck.slides[0];

  // Export to Native Microsoft PowerPoint (.pptx)
  const handleDownloadPptx = async () => {
    try {
      showToastSuccess("Sedang menyusun file PowerPoint (.pptx)...");

      const pptx = new pptxgen();
      pptx.layout = "LAYOUT_16x9";
      pptx.author = config?.namaGuru || "Guru Pengampu";
      pptx.company = config?.namaSekolah || "SD Negeri Sinarancang";
      pptx.title = currentDeck.judulDeck;
      pptx.subject = `${currentDeck.mapel} ${currentDeck.kelas}`;

      // Color pallete based on theme
      const bgColors: Record<string, string> = {
        emerald: "064E3B",
        navy: "0F172A",
        amber: "451A03",
        cyber: "020617",
        clean: "F8FAFC"
      };
      const textColors: Record<string, string> = {
        emerald: "F0FDF4",
        navy: "F8FAFC",
        amber: "FFFBEB",
        cyber: "F0F9FF",
        clean: "0F172A"
      };
      const accentColors: Record<string, string> = {
        emerald: "34D399",
        navy: "38BDF8",
        amber: "FBBF24",
        cyber: "22D3EE",
        clean: "2563EB"
      };

      const selectedBg = bgColors[themeStyle] || "0F172A";
      const selectedText = textColors[themeStyle] || "F8FAFC";
      const selectedAccent = accentColors[themeStyle] || "38BDF8";

      currentDeck.slides.forEach((s) => {
        const slide = pptx.addSlide();
        slide.background = { color: selectedBg };

        // Header Tag & Metadata
        slide.addText(
          `${s.tag || "KURIKULUM MERDEKA"} | ${currentDeck.mapel} - ${currentDeck.kelas} (${currentDeck.fase})`,
          {
            x: 0.8,
            y: 0.4,
            w: 11.5,
            h: 0.4,
            fontSize: 10,
            bold: true,
            color: selectedAccent,
            fontFace: "Arial"
          }
        );

        // Slide Title
        slide.addText(s.title, {
          x: 0.8,
          y: 0.8,
          w: 11.5,
          h: 0.8,
          fontSize: 24,
          bold: true,
          color: selectedText,
          fontFace: "Arial"
        });

        // Slide Subtitle if any
        if (s.subtitle) {
          slide.addText(s.subtitle, {
            x: 0.8,
            y: 1.5,
            w: 11.5,
            h: 0.4,
            fontSize: 13,
            italic: true,
            color: selectedAccent,
            fontFace: "Arial"
          });
        }

        // Bullet points
        if (s.points && s.points.length > 0) {
          const bulletItems = s.points.map((pt) => ({
            text: pt,
            options: { fontSize: 13, color: selectedText, breakLine: true }
          }));

          slide.addText(bulletItems, {
            x: 0.8,
            y: s.subtitle ? 2.1 : 1.8,
            w: s.highlightBox || s.quiz ? 6.8 : 11.5,
            h: 3.5,
            bullet: true,
            lineSpacing: 26,
            fontFace: "Calibri"
          });
        }

        // Highlight Box or Quiz Area on right column
        if (s.highlightBox) {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 8.0,
            y: 2.1,
            w: 4.3,
            h: 3.0,
            fill: { color: "1E293B" },
            line: { color: selectedAccent, width: 2 }
          });

          slide.addText(s.highlightBox.label.toUpperCase(), {
            x: 8.2,
            y: 2.3,
            w: 3.9,
            h: 0.4,
            fontSize: 11,
            bold: true,
            color: selectedAccent,
            fontFace: "Arial"
          });

          slide.addText(s.highlightBox.text, {
            x: 8.2,
            y: 2.7,
            w: 3.9,
            h: 2.2,
            fontSize: 12,
            italic: true,
            color: selectedText,
            fontFace: "Calibri"
          });
        } else if (s.quiz) {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 8.0,
            y: 2.0,
            w: 4.3,
            h: 3.8,
            fill: { color: "1E293B" },
            line: { color: selectedAccent, width: 2 }
          });

          slide.addText("KUIS INTERAKTIF", {
            x: 8.2,
            y: 2.2,
            w: 3.9,
            h: 0.3,
            fontSize: 10,
            bold: true,
            color: selectedAccent,
            fontFace: "Arial"
          });

          slide.addText(s.quiz.question, {
            x: 8.2,
            y: 2.5,
            w: 3.9,
            h: 0.9,
            fontSize: 11,
            bold: true,
            color: selectedText,
            fontFace: "Arial"
          });

          const quizOptions = s.quiz.options.map((opt) => ({
            text: opt,
            options: { fontSize: 10, color: selectedText, breakLine: true }
          }));

          slide.addText(quizOptions, {
            x: 8.2,
            y: 3.5,
            w: 3.9,
            h: 1.8,
            bullet: { type: "bullet" },
            lineSpacing: 18,
            fontFace: "Calibri"
          });
        }

        // Footer: School Name & Page
        slide.addText(
          `${config?.namaSekolah || "SD Negeri Sinarancang"} - Guru: ${config?.namaGuru || "Pengampu Kelas"} | Slide ${s.slideNumber} dari ${currentDeck.slides.length}`,
          {
            x: 0.8,
            y: 6.8,
            w: 11.5,
            h: 0.3,
            fontSize: 9,
            color: "94A3B8",
            fontFace: "Arial"
          }
        );

        // Speaker Notes
        if (s.speakerNotes) {
          slide.addNotes(s.speakerNotes);
        }
      });

      const safeFilename = `Slide_PPT_${currentDeck.mapel.replace(/[^a-zA-Z0-9]/g, "_")}_${currentDeck.topik.replace(/[^a-zA-Z0-9]/g, "_")}.pptx`;
      await pptx.writeFile({ fileName: safeFilename });
      showToastSuccess(`File PowerPoint "${safeFilename}" berhasil diunduh!`);
    } catch (err: any) {
      console.error("Gagal export PPTX:", err);
      notifySimpanError("Gagal mengekspor file PowerPoint (.pptx).");
    }
  };

  // Unduh Slide Presentasi sebagai Gambar Resolusi Tinggi (.PNG)
  const handleDownloadSlideImage = async () => {
    if (!presentationRef.current) return;
    try {
      setIsExportingImage(true);
      showToastSuccess("Sedang merender slide gambar resolusi tinggi...");

      const canvas = await html2canvas(presentationRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null
      });

      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      const safeDeck = (currentDeck.judulDeck || "Slide_PPT").replace(/[^a-zA-Z0-9]/g, "_");
      a.href = dataUrl;
      a.download = `Slide_${currentSlideIndex + 1}_${safeDeck}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      showToastSuccess(`Slide ke-${currentSlideIndex + 1} berhasil diunduh sebagai gambar PNG!`);
    } catch (err: any) {
      console.error("Gagal download slide image:", err);
      notifySimpanError("Gagal mengunduh gambar slide: " + (err?.message || ""));
    } finally {
      setIsExportingImage(false);
    }
  };

  // Unduh Gambar Materi Edukasi Slide Langsung (.jpg/.png)
  const handleDownloadMaterialImage = async (url: string, title: string) => {
    try {
      setIsDownloadingIllustration(true);
      showToastSuccess("Mengunduh gambar materi edukasi...");
      const response = await fetch(url, { mode: "cors" });
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeTitle = (title || "gambar_materi_sd").replace(/[^a-zA-Z0-9]/g, "_");
      a.href = blobUrl;
      a.download = `Gambar_${safeTitle}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      showToastSuccess("Gambar materi edukasi berhasil diunduh!");
    } catch (err: any) {
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.download = `Gambar_${(title || "materi").replace(/[^a-zA-Z0-9]/g, "_")}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToastSuccess("Gambar materi dibuka untuk disimpan.");
    } finally {
      setIsDownloadingIllustration(false);
    }
  };

  // AI Generator: Generate Slide Presentasi Kurikulum Merdeka Baru
  const handleGeneratePptAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) return;

    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/ppt/generate-slides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topik: genTopik,
          mapel: genMapel,
          kelas: genKelas,
          jenjang: genJenjang,
          fase: genFase,
          semester: genSemester,
          jumlahSlide: genJumlahSlide,
          fokus: genFokus
        })
      });

      const json = await res.json();
      if (!res.ok || json.status !== "success" || !json.data) {
        throw new Error(json.message || "Gagal menyusun slide presentasi PPT AI.");
      }

      const generatedData = json.data;
      const newDeckId = `deck-ai-${Date.now()}`;
      const newDeck: DeckPpt = {
        id: newDeckId,
        judulDeck: generatedData.judulDeck || genTopik,
        mapel: genMapel,
        kelas: genKelas,
        jenjang: genJenjang,
        fase: genFase,
        semester: genSemester,
        topik: genTopik,
        deskripsi: generatedData.deskripsi || "Slide presentasi terupdate hasil rancangan AI sinkron Kurikulum Merdeka.",
        profilPancasila: Array.isArray(generatedData.profilPancasila) ? generatedData.profilPancasila : ["Bernalar Kritis", "Mandiri"],
        durasiMenit: Number(generatedData.durasiMenit) || 70,
        targetAudiens: generatedData.targetAudiens || `Peserta Didik ${genKelas} ${genJenjang}`,
        themeColor: "emerald",
        slides: Array.isArray(generatedData.slides) ? generatedData.slides : []
      };

      setDecks((prev) => deduplicateDecks([newDeck, ...prev]));
      setSelectedDeckId(newDeckId);
      setCurrentSlideIndex(0);
      setActiveTab("tayang");

      showToastSuccess(`Slide PPT "${newDeck.judulDeck}" berhasil disusun & siap ditayangkan!`);
    } catch (err: any) {
      console.error(err);
      notifySimpanError(err.message || "Gagal menyusun slide presentasi AI.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Filtered decks for Koleksi Tab
  const filteredDecks = decks.filter((d) => {
    const matchQ =
      !searchQuery ||
      d.judulDeck.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.mapel.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.topik.toLowerCase().includes(searchQuery.toLowerCase());
    const matchJenjang = filterJenjang === "Semua" || d.jenjang === filterJenjang;
    const matchMapel = filterMapel === "Semua" || d.mapel.toLowerCase().includes(filterMapel.toLowerCase());
    const matchKelas = filterKelas === "Semua" || d.kelas === filterKelas;
    return matchQ && matchJenjang && matchMapel && matchKelas;
  });

  // Themes Color Palette Mapping
  const themeClasses: Record<string, { bg: string; text: string; accent: string; card: string; border: string }> = {
    emerald: {
      bg: "bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950",
      text: "text-emerald-50",
      accent: "text-emerald-400",
      card: "bg-emerald-900/40 border-emerald-700/50 text-emerald-100",
      border: "border-emerald-600/40"
    },
    navy: {
      bg: "bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950",
      text: "text-slate-50",
      accent: "text-sky-400",
      card: "bg-indigo-900/40 border-indigo-700/50 text-slate-100",
      border: "border-indigo-600/40"
    },
    amber: {
      bg: "bg-gradient-to-br from-stone-950 via-amber-950 to-orange-950",
      text: "text-amber-50",
      accent: "text-amber-400",
      card: "bg-amber-900/40 border-amber-700/50 text-amber-100",
      border: "border-amber-600/40"
    },
    cyber: {
      bg: "bg-gradient-to-br from-slate-950 via-purple-950 to-cyan-950",
      text: "text-white",
      accent: "text-cyan-400",
      card: "bg-purple-900/40 border-cyan-500/40 text-cyan-100",
      border: "border-cyan-500/50"
    },
    clean: {
      bg: "bg-gradient-to-br from-slate-100 via-white to-slate-200",
      text: "text-slate-900",
      accent: "text-blue-700",
      card: "bg-white border-slate-300 text-slate-800 shadow-sm",
      border: "border-slate-300"
    }
  };

  const activeTheme = themeClasses[themeStyle] || themeClasses.emerald;

  return (
    <div className="space-y-6">
      {/* Hero Header Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-indigo-900 to-slate-950 text-white rounded-3xl p-6 md:p-8 shadow-xl border border-teal-800/70 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="inline-flex items-center space-x-2 bg-teal-400 text-slate-950 font-black px-3.5 py-1.5 rounded-full text-xs uppercase tracking-wider shadow-sm">
            <Sparkles className="w-4 h-4" />
            <span>Kecerdasan Buatan (AI) & Kurikulum Merdeka</span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white">
            Slide Presentasi (PPT) AI <span className="text-teal-400">& Proyektor Interaktif</span>
          </h1>

          <p className="text-slate-200 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl">
            Tampilkan media ajar visual terstandar nasional untuk setiap materi pelajaran. Dilengkapi mode proyektor layar penuh (16:9), kuis interaktif di slide, catatan guru, tombol laser pointer, serta ekspor file Microsoft PowerPoint (.pptx) asli siap pakai.
          </p>

          {/* Quick Action Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              onClick={() => setActiveTab("tayang")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer shadow-sm ${
                activeTab === "tayang"
                  ? "bg-teal-400 text-slate-950 shadow-teal-400/20 font-black"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Presentation className="w-4 h-4" />
              <span>Tayangkan Slide Proyektor</span>
            </button>

            <button
              onClick={() => setActiveTab("koleksi")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer shadow-sm ${
                activeTab === "koleksi"
                  ? "bg-teal-400 text-slate-950 shadow-teal-400/20 font-black"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Koleksi PPT Materi ({decks.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("generator")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer shadow-sm ${
                activeTab === "generator"
                  ? "bg-teal-400 text-slate-950 shadow-teal-400/20 font-black"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>✨ Buat / Sinkronkan Slide AI Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: TAYANG SLIDE PROYEKTOR / PRESENTER MODE */}
      {activeTab === "tayang" && (
        <div className="space-y-4">
          {/* Deck Switcher & Quick Export Toolbar */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 overflow-x-auto">
              <span className="text-xs font-bold text-slate-500 shrink-0">Pilih Materi:</span>
              <select
                value={selectedDeckId}
                onChange={(e) => setSelectedDeckId(e.target.value)}
                className="text-xs font-bold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 outline-none max-w-xs md:max-w-md text-slate-800 dark:text-slate-100"
              >
                {decks.map((d, dIdx) => (
                  <option key={`deck-opt-${d.id}-${dIdx}`} value={d.id}>
                    [{d.mapel} {d.kelas}] {d.judulDeck}
                  </option>
                ))}
              </select>
            </div>

            {/* Toolbar Buttons */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Theme Color Selector */}
              <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 px-1">Tema:</span>
                {(["emerald", "navy", "amber", "cyber", "clean"] as const).map((t) => (
                  <button
                    key={`theme-btn-${t}`}
                    onClick={() => setThemeStyle(t)}
                    title={`Tema ${t}`}
                    className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                      t === "emerald"
                        ? "bg-emerald-600 border-emerald-400"
                        : t === "navy"
                        ? "bg-blue-600 border-blue-400"
                        : t === "amber"
                        ? "bg-amber-600 border-amber-400"
                        : t === "cyber"
                        ? "bg-purple-600 border-cyan-400"
                        : "bg-slate-200 border-slate-400"
                    } ${themeStyle === t ? "ring-2 ring-teal-400 scale-110" : "opacity-70 hover:opacity-100"}`}
                  />
                ))}
              </div>

              {/* Speaker Notes Toggle */}
              <button
                onClick={() => setShowNotes(!showNotes)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 border transition-all cursor-pointer ${
                  showNotes
                    ? "bg-amber-100 text-amber-900 border-amber-400 dark:bg-amber-950 dark:text-amber-200"
                    : "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                }`}
                title="Catatan Pembicara / Guru"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Catatan Guru</span>
              </button>

              {/* Laser Pointer Toggle */}
              <button
                onClick={() => setIsLaserActive(!isLaserActive)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 border transition-all cursor-pointer ${
                  isLaserActive
                    ? "bg-red-500 text-white border-red-600 shadow-sm"
                    : "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                }`}
                title="Simulasi Laser Pointer untuk Mengajar"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Laser</span>
              </button>

              {/* Fullscreen Button */}
              <button
                onClick={toggleFullscreen}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all flex items-center space-x-1.5 cursor-pointer shadow-sm"
                title="Layar Penuh Proyektor (F)"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh (F)"}</span>
              </button>

              {/* Download Slide Image Button (.png) */}
              <button
                onClick={handleDownloadSlideImage}
                disabled={isExportingImage}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                title="Unduh Tampilan Slide Ini Sebagai Gambar Resolusi Tinggi (.png)"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{isExportingImage ? "Menyusun..." : "Download Slide .png"}</span>
              </button>

              {/* Download Material Image Button (.jpg) */}
              <button
                onClick={() => {
                  const fallbackSlideImage =
                    currentDeck.mapel.toLowerCase().includes("matematika")
                      ? "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80"
                      : currentDeck.mapel.toLowerCase().includes("pancasila")
                      ? "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=800&q=80"
                      : currentDeck.mapel.toLowerCase().includes("bahasa")
                      ? "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80"
                      : "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80";
                  const imgUrl = currentSlide.imageUrl || fallbackSlideImage;
                  handleDownloadMaterialImage(imgUrl, currentSlide.title);
                }}
                disabled={isDownloadingIllustration}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                title="Unduh Gambar Materi Edukasi yang Sedang Ditampilkan (.jpg)"
              >
                <FileImage className="w-3.5 h-3.5" />
                <span>{isDownloadingIllustration ? "Mengunduh..." : "Download Gambar Materi"}</span>
              </button>

              {/* Download PPTX Button */}
              <button
                onClick={handleDownloadPptx}
                className="px-3 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
                title="Unduh File PowerPoint Asli (.pptx)"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .pptx</span>
              </button>
            </div>
          </div>

          {/* MAIN PRESENTATION 16:9 PROJECTION CANVAS */}
          <div
            ref={presentationRef}
            onMouseMove={handleMouseMoveCanvas}
            className={`relative rounded-3xl shadow-2xl overflow-hidden border transition-all ${activeTheme.bg} ${activeTheme.border} ${
              isFullscreen ? "fixed inset-0 z-50 rounded-none border-none flex flex-col justify-between p-6 md:p-10" : "p-6 md:p-10 min-h-[520px] md:min-h-[580px] flex flex-col justify-between"
            }`}
            style={{ aspectRatio: isFullscreen ? "auto" : "16/9" }}
          >
            {/* Laser Pointer Simulated Dot */}
            {isLaserActive && (
              <div
                className="pointer-events-none absolute z-50 transform -translate-x-1/2 -translate-y-1/2 transition-none"
                style={{
                  left: `${laserPos.x}%`,
                  top: `${laserPos.y}%`
                }}
              >
                <div className="w-4 h-4 rounded-full bg-red-500 shadow-[0_0_15px_6px_rgba(239,68,68,0.9)] animate-pulse" />
              </div>
            )}

            {/* Slide Header: Subject Tag, Kurikulum Merdeka Badge & School Name */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center space-x-2.5">
                <span className={`px-2.5 py-1 rounded-lg text-[10px] md:text-xs font-black uppercase tracking-wider ${activeTheme.card} border`}>
                  {currentSlide.tag || "KURIKULUM MERDEKA"}
                </span>
                <span className="text-xs md:text-sm font-bold opacity-80 flex items-center gap-1.5 text-white">
                  <span>{currentDeck.mapel}</span>
                  <span>•</span>
                  <span>{currentDeck.kelas} ({currentDeck.fase})</span>
                </span>
              </div>

              <div className="flex items-center space-x-3">
                <span className="text-[11px] md:text-xs font-semibold opacity-70 hidden sm:inline text-white">
                  {config?.namaSekolah || "SD Negeri Sinarancang"}
                </span>
                <span className="text-xs font-black bg-white/10 text-white px-2.5 py-1 rounded-full">
                  {currentSlideIndex + 1} / {currentDeck.slides.length}
                </span>
              </div>
            </div>

            {/* Slide Body: Dynamic Content by Slide Type */}
            <div className="my-auto py-6 md:py-8 space-y-6 max-w-5xl mx-auto w-full">
              {/* Slide Title & Subtitle */}
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-white drop-shadow-md">
                  {currentSlide.title}
                </h2>
                {currentSlide.subtitle && (
                  <p className={`text-sm sm:text-base md:text-lg font-semibold ${activeTheme.accent}`}>
                    {currentSlide.subtitle}
                  </p>
                )}
              </div>

              {/* Slide Content Grid: Points & Highlight / Quiz / Illustrative Image */}
              {(() => {
                const fallbackSlideImage =
                  currentDeck.mapel.toLowerCase().includes("matematika")
                    ? "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80"
                    : currentDeck.mapel.toLowerCase().includes("pancasila")
                    ? "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=800&q=80"
                    : currentDeck.mapel.toLowerCase().includes("bahasa")
                    ? "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80"
                    : "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80";
                const slideImageUrl = currentSlide.imageUrl || fallbackSlideImage;

                return (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    {/* Left Side: Bullet Points & Quiz */}
                    <div className="md:col-span-7 space-y-4">
                      <div className="space-y-3.5">
                        {currentSlide.points.map((pt, idx) => (
                          <div
                            key={`pt-${currentDeck.id}-${currentSlide.id || currentSlideIndex}-${idx}`}
                            className="flex items-start space-x-3 text-sm sm:text-base md:text-lg leading-relaxed text-white/90"
                          >
                            <div className={`w-2.5 h-2.5 rounded-full mt-2 shrink-0 ${activeTheme.accent} bg-current shadow-xs`} />
                            <p className="font-medium">{pt}</p>
                          </div>
                        ))}
                      </div>

                      {/* Interactive Quiz if quiz slide */}
                      {currentSlide.quiz && (
                        <div className="bg-slate-900/90 border border-teal-500/50 p-4 rounded-2xl shadow-xl space-y-3 backdrop-blur-md">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-teal-500/20 text-teal-300">
                              Kuis Cek Pemahaman
                            </span>
                            <HelpCircle className="w-4 h-4 text-teal-400" />
                          </div>

                          <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">
                            {currentSlide.quiz.question}
                          </p>

                          {/* Interactive Options */}
                          <div className="space-y-1.5">
                            {currentSlide.quiz.options.map((opt, optIdx) => {
                              const isSelected = quizSelectedOption === optIdx;
                              const isCorrect = optIdx === currentSlide.quiz!.correctIndex;
                              const showCorrectColor = quizRevealed && isCorrect;
                              const showWrongColor = quizRevealed && isSelected && !isCorrect;

                              return (
                                <button
                                  key={`quiz-opt-${currentDeck.id}-${currentSlide.id || currentSlideIndex}-${optIdx}`}
                                  onClick={() => {
                                    setQuizSelectedOption(optIdx);
                                    setQuizRevealed(true);
                                  }}
                                  className={`w-full text-left p-2.5 rounded-xl text-xs sm:text-sm font-medium border transition-all cursor-pointer ${
                                    showCorrectColor
                                      ? "bg-emerald-500/30 border-emerald-400 text-emerald-100 font-bold"
                                      : showWrongColor
                                      ? "bg-red-500/30 border-red-400 text-red-100"
                                      : isSelected
                                      ? "bg-white/20 border-teal-400 text-white"
                                      : "bg-white/5 hover:bg-white/10 border-white/10 text-white/90"
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span>{opt}</span>
                                    {showCorrectColor && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* Quiz Explanation Reveal */}
                          {quizRevealed && (
                            <div className="p-3 rounded-xl bg-teal-950/70 border border-teal-700/60 text-xs text-teal-200 space-y-1 animate-fadeIn">
                              <p className="font-bold text-teal-300">Pembahasan Jawaban:</p>
                              <p className="leading-relaxed">{currentSlide.quiz.explanation}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right Side: Illustrative Picture Card & Highlight Box */}
                    <div className="md:col-span-5 space-y-3.5">
                      {/* Illustrative Image for the slide */}
                      <div className="overflow-hidden rounded-2xl border border-white/25 bg-black/45 backdrop-blur-md shadow-2xl space-y-2">
                        <div className="relative group overflow-hidden bg-slate-950">
                          <img
                            src={slideImageUrl}
                            alt={currentSlide.title}
                            className="w-full h-44 sm:h-52 md:h-56 object-cover group-hover:scale-104 transition-transform duration-300"
                            crossOrigin="anonymous"
                          />
                          <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-md text-[10px] font-extrabold text-white flex items-center gap-1.5 shadow">
                            <Palette className="w-3 h-3 text-amber-400" />
                            <span>Gambar Materi SD</span>
                          </div>

                          {/* Quick action buttons on image card */}
                          <div className="absolute top-2 right-2 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewImage({ url: slideImageUrl, title: currentSlide.title, caption: currentSlide.imageCaption })}
                              className="px-2 py-1 rounded-lg bg-black/75 hover:bg-black/90 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1 shadow transition cursor-pointer"
                              title="Perbesar Tampilan Gambar"
                            >
                              <ZoomIn className="w-3.5 h-3.5 text-sky-400" />
                              <span className="text-[10px] hidden sm:inline">Perbesar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadMaterialImage(slideImageUrl, currentSlide.title)}
                              disabled={isDownloadingIllustration}
                              className="px-2 py-1 rounded-lg bg-emerald-600/90 hover:bg-emerald-600 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1 shadow transition cursor-pointer disabled:opacity-50"
                              title="Unduh File Gambar Materi Ini (.jpg)"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span className="text-[10px] hidden sm:inline">Unduh</span>
                            </button>
                          </div>
                        </div>
                        <div className="px-3 pb-2 flex items-center justify-between gap-2">
                          {(currentSlide.imageCaption || currentSlide.title) && (
                            <p className="text-[11px] font-medium text-white/85 italic leading-snug truncate">
                              📸 {currentSlide.imageCaption || currentSlide.title}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDownloadMaterialImage(slideImageUrl, currentSlide.title)}
                            disabled={isDownloadingIllustration}
                            className="shrink-0 text-[10px] font-bold text-amber-300 hover:text-amber-200 underline flex items-center gap-1 cursor-pointer"
                            title="Unduh Gambar Materi"
                          >
                            <Download className="w-3 h-3" />
                            <span>Unduh Gambar</span>
                          </button>
                        </div>
                      </div>

                      {/* Highlight Box if present */}
                      {currentSlide.highlightBox && (
                        <div className={`p-4 rounded-2xl border backdrop-blur-md shadow-lg space-y-1.5 ${activeTheme.card}`}>
                          <div className="flex items-center space-x-2">
                            <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">
                              {currentSlide.highlightBox.label}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm leading-relaxed font-semibold italic text-white/95">
                            "{currentSlide.highlightBox.text}"
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Slide Footer: Bottom Control Bar & Progress */}
            <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Teacher Info */}
              <div className="text-[11px] text-white/70 hidden md:block">
                Guru: <span className="font-bold text-white">{config?.namaGuru || "Pengampu Kelas"}</span> | NIP: {config?.nipGuru || "-"}
              </div>

              {/* Slide Navigation Buttons */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrevSlide}
                  disabled={currentSlideIndex === 0}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none text-white text-xs font-bold flex items-center space-x-1 cursor-pointer transition-all"
                  title="Slide Sebelumnya (Panah Kiri)"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Sebelumnya</span>
                </button>

                {/* Slideshow Auto-Play Toggle */}
                <button
                  onClick={() => setIsPlayingSlideshow(!isPlayingSlideshow)}
                  className={`p-2 rounded-xl text-white text-xs font-bold transition-all cursor-pointer ${
                    isPlayingSlideshow ? "bg-amber-500 hover:bg-amber-600 shadow-md" : "bg-white/10 hover:bg-white/20"
                  }`}
                  title={isPlayingSlideshow ? "Jeda Slideshow Otomatis" : "Mulai Slideshow Otomatis (8 detik)"}
                >
                  {isPlayingSlideshow ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>

                <button
                  onClick={handleNextSlide}
                  disabled={currentSlideIndex + 1 === currentDeck.slides.length}
                  className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 disabled:opacity-30 disabled:pointer-events-none text-slate-950 text-xs font-black flex items-center space-x-1 cursor-pointer transition-all shadow-sm"
                  title="Slide Berikutnya (Panah Kanan / Spasi)"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Progress Indicator */}
              <div className="flex items-center space-x-2">
                <div className="w-24 sm:w-32 bg-white/20 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-teal-400 h-full transition-all duration-300 rounded-full"
                    style={{
                      width: `${((currentSlideIndex + 1) / currentDeck.slides.length) * 100}%`
                    }}
                  />
                </div>
                <span className="text-xs font-bold text-white/80">
                  {currentSlideIndex + 1}/{currentDeck.slides.length}
                </span>
              </div>
            </div>
          </div>

          {/* SPEAKER NOTES DRAWER */}
          {showNotes && (
            <div className="bg-amber-50 dark:bg-slate-900 border border-amber-300 dark:border-amber-700/50 rounded-2xl p-5 shadow-md space-y-2 animate-fadeIn">
              <div className="flex items-center justify-between text-amber-900 dark:text-amber-300 font-bold text-xs uppercase tracking-wider">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-amber-500" />
                  <span>Catatan Guru / Pembicara (Speaker Notes) - Slide {currentSlide.slideNumber}</span>
                </div>
                <button
                  onClick={() => setShowNotes(false)}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                {currentSlide.speakerNotes || "Tidak ada catatan khusus untuk slide ini. Guru dapat memfasilitasi tanya jawab santai dengan siswa."}
              </p>
            </div>
          )}

          {/* SLIDE THUMBNAILS CAROUSEL */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                <Layers className="w-4 h-4 text-teal-500" />
                <span>Daftar Slide ({currentDeck.slides.length} Slide)</span>
              </h4>
              <span className="text-[10px] text-slate-400">Klik slide untuk melompat langsung</span>
            </div>

            <div className="flex items-center space-x-3 overflow-x-auto pb-2 scrollbar-thin">
              {currentDeck.slides.map((s, idx) => {
                const isActive = idx === currentSlideIndex;
                const slideKey = `thumb-${currentDeck.id}-${s.id || idx}-${idx}`;
                return (
                  <div
                    key={slideKey}
                    onClick={() => setCurrentSlideIndex(idx)}
                    className={`shrink-0 w-36 sm:w-44 p-2.5 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                      isActive
                        ? "bg-teal-50 dark:bg-teal-950/40 border-teal-500 ring-2 ring-teal-400 shadow-md"
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 opacity-80 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-extrabold text-teal-600 dark:text-teal-400">#{s.slideNumber}</span>
                      <span className="text-[9px] uppercase px-1 rounded bg-slate-200 dark:bg-slate-700 font-bold text-slate-600 dark:text-slate-300">
                        {s.slideType}
                      </span>
                    </div>
                    <p className="text-xs font-bold line-clamp-1 text-slate-800 dark:text-white">
                      {s.title}
                    </p>
                    <p className="text-[10px] text-slate-500 line-clamp-1">
                      {s.subtitle || s.points[0]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: KOLEKSI LENGKAP PPT KURIKULUM MERDEKA */}
      {activeTab === "koleksi" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center space-x-2">
                  <Presentation className="w-5 h-5 text-teal-500" />
                  <span>Koleksi Slide Presentasi Kurikulum Merdeka</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Slide PPT interaktif siap tayang khusus jenjang Sekolah Dasar (SD/MI) Kelas 1 s.d. 6 dengan visual ilustrasi berkualitas.
                </p>
              </div>

              {/* Search input */}
              <div className="relative w-full md:w-72">
                <input
                  type="text"
                  placeholder="Cari materi, bab, mapel..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs font-semibold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
              </div>
            </div>

            {/* Filter Buttons (Khusus SD) */}
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              {/* Jenjang Filter */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-slate-500 mr-1">Jenjang:</span>
                {["SD"].map((j, jIdx) => (
                  <button
                    key={`filter-jenjang-${j}-${jIdx}`}
                    onClick={() => setFilterJenjang(j)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filterJenjang === j
                        ? "bg-emerald-500 text-slate-950 shadow-xs"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    {j} (Sekolah Dasar)
                  </button>
                ))}
              </div>

              {/* Mapel Filter */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-slate-500 mr-1">Mapel:</span>
                {["Semua", "IPAS", "Matematika", "Bahasa Indonesia", "Pendidikan Pancasila", "PAI", "PJOK", "Seni Budaya"].map((m, mIdx) => (
                  <button
                    key={`filter-mapel-${m}-${mIdx}`}
                    onClick={() => setFilterMapel(m)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filterMapel === m
                        ? "bg-teal-500 text-slate-950 shadow-xs"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {/* Kelas Filter */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-slate-500 mr-1">Kelas:</span>
                {[
                  "Semua",
                  "Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"
                ].map((k, kIdx) => (
                  <button
                    key={`filter-kelas-${k}-${kIdx}`}
                    onClick={() => setFilterKelas(k)}
                    className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filterKelas === k
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>

            {/* Decks Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {filteredDecks.length === 0 ? (
                <div className="col-span-full p-8 text-center text-xs text-slate-400">
                  Tidak ada materi presentasi yang cocok dengan pencarian.
                </div>
              ) : (
                filteredDecks.map((deck, deckIdx) => (
                  <div
                    key={`deck-card-${deck.id}-${deckIdx}`}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 hover:border-teal-400 dark:hover:border-teal-500 transition-all flex flex-col justify-between space-y-4 shadow-xs hover:shadow-md"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-extrabold text-teal-600 dark:text-teal-400 uppercase">
                          {deck.mapel}
                        </span>
                        <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded font-bold">
                          {deck.kelas}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {deck.judulDeck}
                      </h4>

                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {deck.deskripsi}
                      </p>

                      <div className="flex flex-wrap gap-1 pt-1">
                        {deck.profilPancasila.map((p, i) => (
                          <span
                            key={`pancasila-${deck.id}-${i}-${p}`}
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400">
                        {deck.slides.length} Slide
                      </span>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            setSelectedDeckId(deck.id);
                            setActiveTab("tayang");
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 flex items-center space-x-1 cursor-pointer transition-all shadow-xs"
                        >
                          <Play className="w-3 h-3" />
                          <span>Tayangkan</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: AI PPT GENERATOR & SINKRONISASI KURIKULUM */}
      {activeTab === "generator" && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center space-x-2 text-teal-600 dark:text-teal-400 font-black text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Otomatisasi Kecerdasan Buatan (Gemini AI)</span>
            </div>
            <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              Buat & Sinkronkan Slide Presentasi Baru
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Ketik topik materi apapun sesuai buku pelajaran atau kurikulum yang ingin Anda ajarkan. AI akan menyusun seluruh struktur alur slide lengkap: identitas modul, capaian & TP, pemantik, konsep kunci, analogi kontekstual, aktivitas kelompok, kuis interaktif, dan rangkuman.
            </p>
          </div>

          <form onSubmit={handleGeneratePptAI} className="space-y-4 max-w-4xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Mata Pelajaran:
                </label>
                <select
                  value={genMapel}
                  onChange={(e) => setGenMapel(e.target.value)}
                  className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="Ilmu Pengetahuan Alam dan Sosial (IPAS)">IPAS</option>
                  <option value="Matematika">Matematika</option>
                  <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                  <option value="Pendidikan Pancasila">Pendidikan Pancasila</option>
                  <option value="Pendidikan Agama Islam (PAI)">Pendidikan Agama Islam (PAI)</option>
                  <option value="PJOK">PJOK</option>
                  <option value="Seni Budaya">Seni Budaya</option>
                  <option value="Bahasa Inggris">Bahasa Inggris</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Kelas & Jenjang:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={genKelas}
                    onChange={(e) => setGenKelas(e.target.value)}
                    className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="Kelas 1">Kelas 1</option>
                    <option value="Kelas 2">Kelas 2</option>
                    <option value="Kelas 3">Kelas 3</option>
                    <option value="Kelas 4">Kelas 4</option>
                    <option value="Kelas 5">Kelas 5</option>
                    <option value="Kelas 6">Kelas 6</option>
                  </select>

                  <select
                    value={genJenjang}
                    disabled
                    className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 outline-none cursor-not-allowed"
                  >
                    <option value="SD">SD (Sekolah Dasar)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Fase Kurikulum & Semester:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={genFase}
                    onChange={(e) => setGenFase(e.target.value)}
                    className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="Fase A">Fase A (Kls 1-2)</option>
                    <option value="Fase B">Fase B (Kls 3-4)</option>
                    <option value="Fase C">Fase C (Kls 5-6)</option>
                  </select>

                  <select
                    value={genSemester}
                    onChange={(e) => setGenSemester(e.target.value)}
                    className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="Semester 1">Semester 1 (Ganjil)</option>
                    <option value="Semester 2">Semester 2 (Genap)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Topik / Judul Bab Materi Pembelajaran:
                </label>
                <input
                  type="text"
                  required
                  value={genTopik}
                  onChange={(e) => setGenTopik(e.target.value)}
                  placeholder="Contoh: Wujud Zat dan Perubahannya"
                  className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Jumlah Slide:
                </label>
                <select
                  value={genJumlahSlide}
                  onChange={(e) => setGenJumlahSlide(Number(e.target.value))}
                  className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value={7}>7 Slide (Ringkas / Kilat)</option>
                  <option value={10}>10 Slide (Standar Lengkap)</option>
                  <option value={12}>12 Slide (Mendalam & Kaya Kuis)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Fokus Pembahasan & Konteks Pembelajaran:
              </label>
              <textarea
                rows={2}
                value={genFokus}
                onChange={(e) => setGenFokus(e.target.value)}
                placeholder="Tuliskan poin khusus yang ingin ditekankan, contoh praktikum, atau studi kasus sehari-hari..."
                className="w-full text-xs font-semibold p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isGenerating}
                className="px-6 py-3 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 text-white flex items-center space-x-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Sedang Menyusun Slide Kurikulum Merdeka dengan AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Slide Presentasi (PPT) AI</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox Modal: Perbesar & Unduh Gambar Materi Slide */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden max-w-4xl w-full shadow-2xl border border-slate-700 flex flex-col max-h-[90vh]"
          >
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Palette className="w-5 h-5 text-amber-400" />
                <h4 className="font-bold text-sm md:text-base line-clamp-1">
                  {previewImage.title || "Gambar Materi Edukasi SD"}
                </h4>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleDownloadMaterialImage(previewImage.url, previewImage.title)}
                  disabled={isDownloadingIllustration}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Gambar</span>
                </button>
                <button
                  onClick={() => setPreviewImage(null)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-4 overflow-auto flex items-center justify-center bg-slate-950 flex-1 min-h-[300px]">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[65vh] w-auto object-contain rounded-xl shadow-lg"
              />
            </div>

            {previewImage.caption && (
              <div className="p-4 bg-slate-900 border-t border-slate-800 text-xs text-slate-300">
                <p className="leading-relaxed">📸 {previewImage.caption}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
