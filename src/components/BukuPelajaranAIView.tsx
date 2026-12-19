import React, { useState, useEffect, useRef } from "react";
import {
  BookOpen,
  Sparkles,
  Gamepad2,
  Award,
  Volume2,
  VolumeX,
  Printer,
  Search,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Lightbulb,
  Check,
  BookMarked,
  Layers,
  ArrowRight,
  Flame,
  Trophy,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Clock,
  Sparkle,
  Presentation,
  MessageSquareCode,
  Wand2,
  FileText,
  Sliders,
  Copy,
  SlidersHorizontal,
  Target,
  Compass,
  Palette,
  BrainCircuit,
  Settings2,
  X,
  LayoutGrid,
  Trash2,
  Play,
  Filter,
  FolderOpen
} from "lucide-react";
import { Pengaturan } from "../types";
import { showToastSuccess, notifySimpanError } from "../lib/swal";
import {
  ALL_KURIKULUM_BOOKS,
  ALL_KURIKULUM_GAMES
} from "../data/kurikulumLengkapData";

interface SubMateri {
  subJudul: string;
  uraian: string;
  contohKonkret: string;
  tipsPenting: string;
  gambarUrl?: string;
  gambarCaption?: string;
  videoUrl?: string;
  videoTitle?: string;
}

interface GlosariumItem {
  istilah: string;
  arti: string;
}

interface BabBuku {
  id: string;
  nomorBab: string;
  judulBab: string;
  mapel: string;
  kelas: string;
  jenjang: string;
  fase: string;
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

interface KuisTriviaItem {
  pertanyaan: string;
  pilihan: string[];
  jawabanBenar: number;
  pembahasan: string;
  poin: number;
  gambarClue?: string;
  videoClue?: string;
}

interface CocokkanItem {
  id: string;
  istilah: string;
  definisi: string;
  gambarUrl?: string;
  emoji?: string;
}

interface SusunKataItem {
  kataAsli: string;
  petunjuk: string;
  gambarClue?: string;
  emoji?: string;
}

interface BenarSalahItem {
  pernyataan: string;
  jawaban: boolean;
  penjelasan: string;
  gambarClue?: string;
}

interface GameSet {
  kuisTrivia: KuisTriviaItem[];
  cocokkanKonsep: CocokkanItem[];
  susunKata: SusunKataItem[];
  benarSalah: BenarSalahItem[];
}

interface BukuPelajaranAIViewProps {
  config: Pengaturan;
  onOpenPpt?: (book?: BabBuku) => void;
}

// Sound Synthesizer via Web Audio API for rewarding game audio
const playTone = (type: "correct" | "wrong" | "win" | "click") => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "correct") {
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.15); // G5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else if (type === "wrong") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === "win") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.2);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    }
  } catch (e) {
    // Audio might be blocked by browser autoplay policy before user gesture
  }
};

// Initial Library of comprehensive textbooks according to Kurikulum Merdeka
const INITIAL_BOOKS: BabBuku[] = [
  {
    id: "ipas-4-bab1",
    nomorBab: "Bab 1",
    judulBab: "Tumbuhan, Sumber Kehidupan di Bumi",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    deskripsi:
      "Tumbuhan memiliki peran sangat vital bagi kelangsungan hidup di bumi. Dalam bab ini, peserta didik akan menyelidiki bagian-bagian tubuh tumbuhan, bagaimana proses fotosintesis menghasilkan oksigen dan makanan, serta pentingnya menjaga kelestarian flora.",
    tujuanPembelajaran: [
      "Mengidentifikasi bagian-bagian tubuh tumbuhan (akar, batang, daun, bunga, buah, dan biji) beserta fungsinya.",
      "Menganalisis proses fotosintesis dan mengaitkannya dengan pentingnya tumbuhan bagi makhluk hidup lain.",
      "Menumbuhkan rasa syukur dan kepedulian dalam merawat serta melestarikan tumbuhan di lingkungan sekitar."
    ],
    petaKonsep: [
      "Bagian Tubuh Tumbuhan",
      "Proses Fotosintesis",
      "Oksigen & Glukosa",
      "Peran Produsen Bumi"
    ],
    ringkasanMateri:
      "Tumbuhan adalah organisme autotrof yang mampu memproduksi makanannya sendiri melalui proses fotosintesis. Setiap organ tumbuhan memiliki fungsi khusus: akar menyerap air dan mineral dari tanah, batang menyalurkan nutrisi ke seluruh bagian, dan daun menjadi tempat utama memasak makanan dengan bantuan sinar matahari. Fotosintesis mengubah air dan karbon dioksida menjadi gula (glukosa) dan melepaskan oksigen yang sangat kita butuhkan untuk bernapas.",
    subMateri: [
      {
        subJudul: "A. Bagian Tubuh Tumbuhan dan Fungsinya",
        uraian:
          "Sama halnya dengan tubuh manusia yang memiliki tangan dan kaki, tumbuhan juga memiliki organ yang saling bekerja sama. Akar berfungsi menopang tumbuhan agar berdiri kokoh di dalam tanah sekaligus menyerap air serta unsur hara. Batang berperan sebagai jalur transportasi cairan dari akar ke daun serta menopang daun, bunga, dan buah. Daun merupakan lembaran hijau yang kaya akan klorofil untuk menangkap cahaya matahari.",
        contohKonkret:
          "Ketika kamu menyiram tanaman di pot, air yang diserap akar akan naik melewati pembuluh batang hingga membuat daun yang tadinya layu menjadi segar dan tegak kembali.",
        tipsPenting:
          "Ingat: Akar = Penyerap & Penopang, Batang = Penyalur & Penegak, Daun = Dapur Tempat Memasak Makanan."
      },
      {
        subJudul: "B. Keajaiban Proses Fotosintesis",
        uraian:
          "Fotosintesis berasal dari kata 'foto' (cahaya) dan 'sintesis' (penggabungan). Klorofil di daun menangkap energi cahaya matahari. Daun juga menyerap gas karbon dioksida (CO2) dari udara melalui lubang kecil bernama stomata. Dengan tambahan air dari akar, tumbuhan mengubah semua bahan tersebut menjadi glukosa (zat gula) sebagai sumber energinya, dan membuang gas oksigen (O2) ke udara bebas.",
        contohKonkret:
          "Duduk di bawah pohon rindang pada siang hari terasa sangat sejuk karena pohon sedang aktif berfotosintesis dan melepaskan oksigen segar.",
        tipsPenting:
          "Rumus Cepat: Air + Karbon Dioksida + Cahaya Matahari + Klorofil = Glukosa + Oksigen."
      },
      {
        subJudul: "C. Mengapa Tumbuhan Disebut Paru-Paru Bumi?",
        uraian:
          "Hewan dan manusia bernapas menghirup oksigen dan menghembuskan karbon dioksida. Tumbuhan menyerap karbon dioksida tersebut dan menggantinya kembali dengan oksigen bersih. Tanpa tumbuhan, kadar karbon dioksida di bumi akan menumpuk dan makhluk hidup akan kehabisan oksigen untuk bernapas.",
        contohKonkret:
          "Hutan hujan tropis di Indonesia merupakan salah satu paru-paru dunia terbesar yang menjaga keseimbangan iklim global.",
        tipsPenting:
          "Menanam satu pohon kecil di pekarangan rumah sudah berkontribusi menyediakan udara bersih bagi keluargamu."
      }
    ],
    faktaMenarik:
      "Tahukah kamu? Sekitar 20% oksigen di bumi dihasilkan oleh hutan Amazon, dan fitoplankton di lautan bahkan memproduksi lebih dari 50% pasokan oksigen seluruh dunia!",
    glosarium: [
      { istilah: "Fotosintesis", arti: "Proses pembuatan makanan oleh tumbuhan hijau menggunakan sinar matahari." },
      { istilah: "Klorofil", arti: "Zat hijau daun yang berfungsi menangkap energi cahaya matahari." },
      { istilah: "Stomata", arti: "Mulut daun atau pori-pori mikroskopis untuk pertukaran gas O2 dan CO2." },
      { istilah: "Glukosa", arti: "Zat gula sederhana hasil fotosintesis yang menjadi energi bagi tumbuhan." },
      { istilah: "Autotrof", arti: "Makhluk hidup yang mampu menghasilkan makanannya sendiri." }
    ],
    rangkuman: [
      "Tumbuhan memiliki organ penting: akar, batang, daun, bunga, buah, dan biji.",
      "Daun adalah tempat terjadinya fotosintesis dengan bantuan zat hijau klorofil dan cahaya matahari.",
      "Hasil akhir fotosintesis adalah glukosa (makanan tumbuhan) dan oksigen (untuk makhluk hidup bernapas).",
      "Melestarikan pohon dan tumbuhan sangat penting untuk menjaga ketersediaan oksigen dan mencegah pemanasan global."
    ],
    pertanyaanPemantik: [
      "Mengapa daun pohon umumnya berwarna hijau?",
      "Apa yang akan terjadi pada kehidupan bumi jika matahari tidak bersinar selama berbulan-bulan?",
      "Bagaimana caramu ikut merawat tanaman di sekolah dan di rumah?"
    ]
  },
  {
    id: "mat-4-bab1",
    nomorBab: "Bab 1",
    judulBab: "Bilangan Cacah Sampai 10.000 & Nilai Tempat",
    mapel: "Matematika",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    deskripsi:
      "Mengenal, membaca, menulis, menentukan nilai tempat, serta membandingkan bilangan cacah hingga 10.000 melalui situasi kontekstual sehari-hari seperti harga barang dan populasi.",
    tujuanPembelajaran: [
      "Membaca dan menulis bilangan cacah sampai dengan 10.000 dengan benar.",
      "Menentukan nilai tempat (ribuan, ratusan, puluhan, satuan) suatu bilangan.",
      "Membandingkan dan mengurutkan bilangan cacah dalam konteks belanja dan kehidupan nyata."
    ],
    petaKonsep: [
      "Membaca Bilangan",
      "Nilai Tempat (Ribuan, Ratusan, Puluhan, Satuan)",
      "Dekomposisi Bilangan",
      "Membandingkan Angka"
    ],
    ringkasanMateri:
      "Bilangan empat angka terdiri atas tempat ribuan, ratusan, puluhan, dan satuan. Angka yang sama dapat memiliki nilai yang sangat berbeda tergantung pada letak posisinya. Menguasai nilai tempat mempermudah kita melakukan penjumlahan, pengurangan, estimasi, dan bertransaksi menggunakan uang rupiah.",
    subMateri: [
      {
        subJudul: "A. Membaca dan Menuliskan Angka",
        uraian:
          "Sebuah bilangan yang terdiri dari 4 angka ditulis dengan menggunakan tanda titik pemisah ribuan. Misalnya bilangan 4.750 dibaca 'Empat ribu tujuh ratus lima puluh'. Setiap kelipatan 1.000 mewakili satu bundel ribuan.",
        contohKonkret:
          "Harga sebotol minuman jus di kantin sekolah adalah Rp4.500, dibaca empat ribu lima ratus rupiah.",
        tipsPenting:
          "Jangan lupa letakkan titik setelah tiga angka dari belakang, contoh: 2.350, 7.825."
      },
      {
        subJudul: "B. Memahami Nilai Tempat Bilangan",
        uraian:
          "Pada bilangan 6.382: Angka 6 bernilai 6.000 (ribuan), angka 3 bernilai 300 (ratusan), angka 8 bernilai 80 (puluhan), dan angka 2 bernilai 2 (satuan). Bentuk panjangnya adalah 6.000 + 300 + 80 + 2.",
        contohKonkret:
          "Jika kamu memiliki 5 lembar uang seribuan, 2 keping lima ratusan, dan 1 keping seratusan, nilai tempat membantumu menghitung total dengan cepat.",
        tipsPenting:
          "Nilai tempat selalu dihitung dari kanan: Satuan -> Puluhan -> Ratusan -> Ribuan."
      }
    ],
    faktaMenarik:
      "Tahukah kamu? Angka nol (0) pertama kali diperkenalkan secara sistematis oleh matematikawan muslim Al-Khawarizmi, yang membuat sistem nilai tempat ribuan menjadi sangat mudah digunakan!",
    glosarium: [
      { istilah: "Bilangan Cacah", arti: "Himpunan bilangan bulat yang dimulai dari angka nol ke atas (0, 1, 2, 3...)." },
      { istilah: "Nilai Tempat", arti: "Nilai dari suatu angka berdasarkan posisinya dalam suatu bilangan." },
      { istilah: "Dekomposisi", arti: "Menguraikan bilangan menjadi komponen ribuan, ratusan, puluhan, dan satuan." }
    ],
    rangkuman: [
      "Bilangan hingga 10.000 memiliki 4 digit angka dengan nilai tempat ribuan, ratusan, puluhan, dan satuan.",
      "Untuk membandingkan dua bilangan ribuan, periksa terlebih dahulu angka ribuan di posisi paling depan."
    ],
    pertanyaanPemantik: [
      "Mana yang lebih besar, 4.390 atau 4.930? Jelaskan alasanmu.",
      "Berapa banyak uang ribuan yang diperlukan untuk mengumpulkan Rp10.000?"
    ]
  },
  {
    id: "bind-4-bab1",
    nomorBab: "Bab 1",
    judulBab: "Sudah Besar (Mengenal Diri Sendiri & Kalimat Transitif)",
    mapel: "Bahasa Indonesia",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    deskripsi:
      "Peserta didik mengeksplorasi perubahan diri seiring bertambahnya usia, fobia dan emosi, serta memahami struktur kalimat transitif (membutuhkan objek) dan intransitif (tanpa objek).",
    tujuanPembelajaran: [
      "Memahami isi teks narasi tentang pertumbuhan diri dan emosi.",
      "Membedakan kalimat transitif dan intransitif dalam percakapan sehari-hari.",
      "Menceritakan pengalaman pribadi dengan percaya diri dan santun."
    ],
    petaKonsep: [
      "Teks Cerita 'Tak Muat Lagi'",
      "Mengenal Fobia & Emosi",
      "Kalimat Transitif (S-P-O)",
      "Kalimat Intransitif (S-P-K)"
    ],
    ringkasanMateri:
      "Seiring bertambahnya usia, tubuh kita bertumbuh besar dan tanggung jawab kita pun meningkat. Dalam berbahasa Indonesia yang baik, kalimat dasar tersusun atas Subjek dan Predikat. Apabila predikat memerlukan objek penderita, dinamakan kalimat transitif. Jika predikat tidak memerlukan objek, dinamakan kalimat intransitif.",
    subMateri: [
      {
        subJudul: "A. Memahami Kalimat Transitif",
        uraian:
          "Kalimat transitif adalah kalimat yang predikatnya (kata kerja) membutuhkan kehadiran objek (O) agar maknanya utuh dan jelas. Polanya adalah S - P - O. Biasanya predikatnya menggunakan kata kerja berimbuhan me-.",
        contohKonkret:
          "'Lani (S) membaca (P) buku cerita (O).' Tanpa kata 'buku cerita', pendengar akan bertanya 'membaca apa?'.",
        tipsPenting:
          "Uji dengan pertanyaan: 'Membaca apa?' Jika ada jawabannya, kata itu adalah Objek, maka kalimatnya Transitif."
      },
      {
        subJudul: "B. Memahami Kalimat Intransitif",
        uraian:
          "Kalimat intransitif adalah kalimat yang kata kerjanya sudah memiliki makna lengkap tanpa membutuhkan objek langsung. Polanya biasanya S - P atau S - P - Keterangan. Biasanya kata kerjanya berimbuhan ber- atau kata kerja pasif/keadaan.",
        contohKonkret:
          "'Adik (S) menangis (P).' atau 'Burung (S) terbang (P) di udara (Keterangan).'",
        tipsPenting:
          "Kata setelah kata kerja intransitif bukanlah objek penderita, melainkan keterangan tempat atau suasana."
      }
    ],
    faktaMenarik:
      "Tahukah kamu? Kata 'fobia' berasal dari nama dewa ketakutan Yunani kuno, 'Phobos'. Fobia adalah rasa takut yang sangat berlebihan dan tidak wajar terhadap suatu hal tertentu.",
    glosarium: [
      { istilah: "Transitif", arti: "Kata kerja yang memerlukan objek penderita untuk melengkapi maknanya." },
      { istilah: "Intransitif", arti: "Kata kerja yang tidak memerlukan objek langsung." },
      { istilah: "Fobia", arti: "Ketakutan yang berlebihan dan terus-menerus terhadap benda atau situasi tertentu." }
    ],
    rangkuman: [
      "Kalimat transitif memerlukan objek: Subjek + Predikat + Objek.",
      "Kalimat intransitif tidak memerlukan objek: Subjek + Predikat (+ Keterangan).",
      "Menghargai emosi dan perasaan teman adalah wujud kematangan diri."
    ],
    pertanyaanPemantik: [
      "Buatlah satu contoh kalimat transitif dengan kata kerja 'memasak'!",
      "Mengapa kita tidak boleh menertawakan teman yang memiliki fobia tertentu?"
    ]
  },
  {
    id: "pancasila-4-bab1",
    nomorBab: "Bab 1",
    judulBab: "Aku Anak yang Patuh Aturan & Norma di Masyarakat",
    mapel: "Pendidikan Pancasila",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    deskripsi:
      "Mempelajari arti norma, aturan di rumah, di sekolah, dan di lingkungan masyarakat, serta pentingnya hak dan kewajiban secara seimbang.",
    tujuanPembelajaran: [
      "Mengidentifikasi macam-macam norma (agama, kesusilaan, kesopanan, dan hukum).",
      "Menerapkan aturan di lingkungan keluarga dan sekolah dengan penuh kesadaran.",
      "Menjelaskan perbedaan hak dan kewajiban peserta didik."
    ],
    petaKonsep: [
      "Pengertian Norma",
      "4 Macam Norma",
      "Hak dan Kewajiban",
      "Penerapan di Sekolah"
    ],
    ringkasanMateri:
      "Norma adalah kaidah atau pedoman hidup yang mengatur tingkah laku manusia dalam masyarakat agar tercipta ketertiban, kedamaian, dan keadilan. Melaksanakan kewajiban dengan baik harus didahulukan sebelum menuntut hak.",
    subMateri: [
      {
        subJudul: "A. Empat Macam Norma dalam Kehidupan",
        uraian:
          "Dalam masyarakat Indonesia terdapat 4 jenis norma: Norma Agama (bersumber dari wahyu Tuhan), Norma Kesusilaan (bersumber dari hati nurani), Norma Kesopanan (bersumber dari adat istiadat dan tata krama), serta Norma Hukum (peraturan resmi yang dibuat oleh negara dan bersifat memaksa).",
        contohKonkret:
          "Mengucapkan salam dan mencium tangan orang tua sebelum berangkat sekolah adalah contoh penerapan norma kesopanan.",
        tipsPenting:
          "Pelanggaran norma kesopanan berakibat dicela atau ditegur, sedangkan pelanggaran norma hukum berakibat sanksi denda atau hukuman pidana."
      }
    ],
    faktaMenarik:
      "Indonesia memiliki semboyan Bhinneka Tunggal Ika yang tercantum pada lambang Garuda Pancasila, mengajarkan bahwa meskipun norma adat tiap daerah berbeda, kita tetap satu kesatuan bangsa.",
    glosarium: [
      { istilah: "Norma", arti: "Aturan atau ketentuan yang mengikat warga kelompok dalam masyarakat." },
      { istilah: "Hak", arti: "Segala sesuatu yang harus diterima oleh setiap orang setelah menunaikan kewajiban." },
      { istilah: "Kewajiban", arti: "Sesuatu yang harus dikerjakan dengan penuh rasa tanggung jawab." }
    ],
    rangkuman: [
      "Norma menjaga kehidupan bersama agar aman, rukun, dan tertib.",
      "Laksanakan kewajiban dengan ikhlas sebelum menuntut hakmu sebagai siswa dan anak."
    ],
    pertanyaanPemantik: [
      "Apa yang akan terjadi jika di jalan raya tidak ada lampu lalu lintas dan aturan?",
      "Sebutkan 2 contoh kewajibanmu di ruang kelas!"
    ]
  }
];

// Preloaded Interactive Games for the books
const INITIAL_GAMES: Record<string, GameSet> = {
  "ipas-4-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Bagian tubuh tumbuhan yang berfungsi menyerap air dan mineral dari dalam tanah adalah...",
        pilihan: ["A. Daun", "B. Akar", "C. Bunga", "D. Batang"],
        jawabanBenar: 1,
        pembahasan: "Akar menancap di dalam tanah dan memiliki bulu-bulu akar yang menyerap air serta unsur hara.",
        poin: 100
      },
      {
        pertanyaan: "Zat hijau pada daun yang berfungsi menyerap energi sinar matahari adalah...",
        pilihan: ["A. Klorofil", "B. Kambium", "C. Sitoplasma", "D. Stomata"],
        jawabanBenar: 0,
        pembahasan: "Klorofil adalah zat warna hijau daun yang menangkap energi cahaya matahari untuk proses fotosintesis.",
        poin: 100
      },
      {
        pertanyaan: "Gas yang dihasilkan oleh tumbuhan saat fotosintesis dan bermanfaat untuk bernapas manusia adalah...",
        pilihan: ["A. Karbon Dioksida", "B. Nitrogen", "C. Oksigen (O2)", "D. Karbon Monoksida"],
        jawabanBenar: 2,
        pembahasan: "Fotosintesis menghasilkan gas oksigen (O2) yang dilepaskan ke udara dan dihirup seluruh makhluk hidup.",
        poin: 100
      },
      {
        pertanyaan: "Tempat pertukaran gas oksigen dan karbon dioksida di permukaan daun disebut...",
        pilihan: ["A. Kloroplas", "B. Stomata", "C. Pembuluh Xilem", "D. Mahkota"],
        jawabanBenar: 1,
        pembahasan: "Stomata adalah pori-pori mikroskopis di daun yang berfungsi sebagai organ pernapasan tumbuhan.",
        poin: 100
      },
      {
        pertanyaan: "Bahan-bahan yang dibutuhkan tumbuhan untuk melakukan fotosintesis secara lengkap adalah...",
        pilihan: [
          "A. Oksigen, pupuk, dan tanah kering",
          "B. Air, karbon dioksida, cahaya matahari, dan klorofil",
          "C. Glukosa, madu, dan air hujan",
          "D. Karbon monoksida dan pupuk urea"
        ],
        jawabanBenar: 1,
        pembahasan: "Fotosintesis membutuhkan air dari tanah, CO2 dari udara, cahaya matahari, serta klorofil di daun.",
        poin: 100
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Akar", definisi: "Menyerap air & penopang utama tumbuhan di tanah" },
      { id: "2", istilah: "Klorofil", definisi: "Zat hijau daun penangkap energi cahaya matahari" },
      { id: "3", istilah: "Stomata", definisi: "Mulut daun tempat keluar masuk pertukaran gas" },
      { id: "4", istilah: "Oksigen", definisi: "Gas bersih hasil fotosintesis yang dihirup manusia" },
      { id: "5", istilah: "Glukosa", definisi: "Zat gula sumber makanan utama tumbuhan" }
    ],
    susunKata: [
      { kataAsli: "FOTOSINTESIS", petunjuk: "Proses tumbuhan memasak makanan menggunakan sinar matahari" },
      { kataAsli: "KLOROFIL", petunjuk: "Zat hijau daun untuk menangkap energi matahari" },
      { kataAsli: "STOMATA", petunjuk: "Mulut daun tempat pertukaran udara O2 dan CO2" },
      { kataAsli: "OKSIGEN", petunjuk: "Gas segar yang dihasilkan oleh daun hijau" }
    ],
    benarSalah: [
      {
        pernyataan: "Tumbuhan menghasilkan oksigen pada siang hari saat terjadi proses fotosintesis.",
        jawaban: true,
        penjelasan: "Benar! Fotosintesis dengan bantuan sinar matahari melepaskan oksigen bersih ke atmosfer."
      },
      {
        pernyataan: "Fotosintesis dapat berlangsung secara maksimal di ruangan gelap gulita tanpa cahaya.",
        jawaban: false,
        penjelasan: "Salah! Fotosintesis mutlak membutuhkan energi cahaya (terutama sinar matahari)."
      },
      {
        pernyataan: "Akar tumbuhan menyerap karbon dioksida langsung dari dalam batu padas.",
        jawaban: false,
        penjelasan: "Salah! Karbon dioksida diserap oleh daun lewat stomata, sedangkan akar menyerap air dan mineral."
      },
      {
        pernyataan: "Tumbuhan disebut produsen karena mampu membuat makanannya sendiri.",
        jawaban: true,
        penjelasan: "Benar! Tumbuhan adalah organisme autotrof yang menjadi produsen rantai makanan di bumi."
      }
    ]
  },
  "mat-4-bab1": {
    kuisTrivia: [
      {
        pertanyaan: "Pada bilangan 7.425, angka yang menempati nilai ratusan adalah...",
        pilihan: ["A. 7", "B. 4", "C. 2", "D. 5"],
        jawabanBenar: 1,
        pembahasan: "7 menempati ribuan, 4 menempati ratusan, 2 menempati puluhan, dan 5 menempati satuan.",
        poin: 100
      },
      {
        pertanyaan: "Lambang bilangan 'Delapan ribu sembilan puluh lima' dituliskan...",
        pilihan: ["A. 8.950", "B. 8.095", "C. 8.905", "D. 8.955"],
        jawabanBenar: 1,
        pembahasan: "Delapan ribu (8.000) + sembilan puluh (90) + lima (5) = 8.095.",
        poin: 100
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Ribuan", definisi: "Nilai tempat untuk angka 4 digit di urutan keempat dari belakang" },
      { id: "2", istilah: "Ratusan", definisi: "Nilai tempat untuk kelompok 100" },
      { id: "3", istilah: "Dekomposisi", definisi: "Menguraikan bilangan ke dalam bentuk panjang" }
    ],
    susunKata: [
      { kataAsli: "BILANGAN", petunjuk: "Konsep matematika yang digunakan untuk pencacahan dan pengukuran" },
      { kataAsli: "RIBUAN", petunjuk: "Nilai tempat kelipatan seribu" }
    ],
    benarSalah: [
      {
        pernyataan: "Bilangan 6.500 lebih besar daripada 6.050.",
        jawaban: true,
        penjelasan: "Benar! Angka ratusan pada 6.500 (yaitu 5) lebih besar daripada angka ratusan pada 6.050 (yaitu 0)."
      },
      {
        pernyataan: "Angka nol (0) tidak memiliki pengaruh dalam nilai tempat.",
        jawaban: false,
        penjelasan: "Salah! Angka nol sangat penting sebagai penentu tempat kosong, contoh 1.050 berbeda dengan 150."
      }
    ]
  }
};

// Preset Prompt Cepat Siap Pakai untuk Materi Buku Pelajaran
const PROMPT_PRESETS_BUKU = [
  {
    title: "Eksperimen Rumah Sederhana",
    icon: "🧪",
    prompt: "Tambahkan instruksi eksperimen sains sederhana yang aman dan bisa dipraktikkan langsung oleh peserta didik dengan bahan-bahan di dapur/rumah. Sertakan langkah kerja berurutan dan pertanyaan pengamatan reflektif."
  },
  {
    title: "Kearifan Budaya Lokal Nusantara",
    icon: "🇮🇩",
    prompt: "Hubungkan materi bab ini dengan kekayaan alam, budaya, dan kearifan lokal di Indonesia. Berikan contoh nyata keanekaragaman hayati dan tradisi gotong royong masyarakat nusantara."
  },
  {
    title: "Peduli Lingkungan & Ekologi",
    icon: "🌱",
    prompt: "Sertakan bahasan mendalam tentang pentingnya menjaga kelestarian alam, pencegahan kerusakan lingkungan, dan aksi nyata hemat energi yang dapat dilakukan oleh anak di sekolah."
  },
  {
    title: "Diferensiasi & Analogi Seru",
    icon: "💡",
    prompt: "Gunakan analogi cerita visual ramah anak untuk menjelaskan konsep yang rumit. Buat tingkatan materi dari pemahaman dasar, menengah, hingga tantangan bernalar kritis (HOTS) yang inklusif."
  },
  {
    title: "Profil Pelajar Pancasila",
    icon: "⭐",
    prompt: "Integrasikan pembiasaan karakter Profil Pelajar Pancasila (Bernalar Kritis, Mandiri, Kreatif, Bergotong Royong) ke dalam narasi dan pertanyaan pemantik bab ini."
  }
];

// Preset Prompt Cepat Siap Pakai untuk Game Edukasi AI
const PROMPT_PRESETS_GAME = [
  {
    title: "Cerdas Cermat Cepat & Seru",
    icon: "⚡",
    prompt: "Buat pertanyaan trivia yang memicu reflek cepat dan daya ingat, dengan pilihan jawaban pengecoh yang masuk akal namun tetap menghibur dan mendidik."
  },
  {
    title: "Misteri Detektif Sains",
    icon: "🔍",
    prompt: "Kemas soal dalam susun kata dan cocokkan konsep seperti petunjuk penyelidikan detektif ilmiah untuk mengungkap fenomena alam sekitar."
  },
  {
    title: "Tantangan Penalaran HOTS",
    icon: "🧠",
    prompt: "Fokuskan pada pertanyaan analitis sebab-akibat (mengapa hal ini terjadi dan bagaimana dampaknya jika kondisi berubah), bukan sekadar pertanyaan hafalan teks."
  },
  {
    title: "Remedial Ramah & Apresiatif",
    icon: "🤝",
    prompt: "Gunakan kalimat pembuka yang menyemangati, berikan feedback pembahasan yang lengkap dan mudah dimengerti pada setiap jawaban kuis."
  },
  {
    title: "Kuis Apersepsi 5 Menit",
    icon: "🎯",
    prompt: "Pilih 5 konsep kunci terpenting sebagai bahan apersepsi pemanasan kelas sebelum masuk ke sesi pembelajaran lebih dalam."
  }
];

// Contoh Awal Materi Buku Hasil Kurasi AI Khusus SD
const INITIAL_AI_BOOKS: BabBuku[] = [
  {
    id: "buku-ai-sample-tatasurya",
    nomorBab: "Bab Khusus AI",
    judulBab: "Eksplorasi Tata Surya & Misteri Planet Ekstrem",
    mapel: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelas: "Kelas 5",
    jenjang: "SD",
    fase: "Fase C",
    deskripsi: "Petualangan interaktif mengarungi tata surya dari Merkurius hingga sabuk Kuiper, meneliti planet gas raksasa, cincin Saturnus, dan misteri luar angkasa.",
    coverImage: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/libKVRa01L8",
    videoTitle: "Menjelajah 8 Planet Tata Surya dengan Animasi Menakjubkan",
    tujuanPembelajaran: [
      "Mengenal urutan dan karakteristik unik 8 planet di tata surya.",
      "Menganalisis perbedaan planet batuan (kebumian) dan planet gas raksasa.",
      "Mengagumi keteraturan dan kedahsyatan alam semesta sebagai wujud rasa syukur."
    ],
    petaKonsep: ["Matahari Sebagai Pusat", "Planet Kebumian (Dalam)", "Planet Gas Raksasa (Luar)", "Benda Langit Lainnya"],
    ringkasanMateri: "Tata surya kita dipimpin oleh Matahari sebagai bintang induk yang menahan 8 planet dengan gaya gravitasi dahsyat. Empat planet dalam (Merkurius, Venus, Bumi, Mars) tersusun dari batuan padat, sedangkan empat planet luar (Jupiter, Saturnus, Uranus, Neptunus) merupakan raksasa gas dengan cincin spektakuler dan puluhan satelit alami.",
    subMateri: [
      {
        subJudul: "A. Mengapa Planet Mengorbit Matahari?",
        uraian: "Gravitasi Matahari bekerja seperti tali tak kasat mata yang terus menarik planet agar berputar pada jalur orbit elipsnya. Kecepatan orbit planet menjaga agar mereka tidak jatuh menabrak Matahari.",
        contohKonkret: "Seperti memutar ember berisi air menggunakan tali: saat diputar kencang, air di dalam ember tidak akan tumpah karena gaya sentripetal.",
        tipsPenting: "Semakin jauh posisi planet dari Matahari, semakin lambat gerak orbitnya dan semakin dingin suhu permukaannya.",
        gambarUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Matahari di pusat tata surya dengan garis edar orbit planet-planet pengelilingnya.",
        videoUrl: "https://www.youtube.com/embed/libKVRa01L8",
        videoTitle: "Animasi Orbit dan Gravitasi Tata Surya untuk Anak SD"
      },
      {
        subJudul: "B. Keajaiban Planet Raksasa Saturnus & Jupiter",
        uraian: "Jupiter adalah planet terbesar yang bisa memuat 1.300 planet Bumi di dalamnya! Sedangkan Saturnus terkenal dengan cincin es spektakuler selebar ratusan ribu kilometer namun setebal beberapa meter saja.",
        contohKonkret: "Bintik Merah Raksasa di Jupiter sebenarnya adalah badai topan abadi yang sudah berputar selama lebih dari 300 tahun.",
        tipsPenting: "Jupiter dan Saturnus tidak memiliki tanah padat untuk diinjak manusia, permukaannya berupa lautan gas hidrogen dan helium.",
        gambarUrl: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Cincin es berkilauan melingkari planet Saturnus yang megah.",
        videoUrl: "https://www.youtube.com/embed/libKVRa01L8",
        videoTitle: "Tur Antariksa: Mengunjungi Planet Jupiter dan Saturnus"
      }
    ],
    faktaMenarik: "Di planet Venus, satu hari (waktu rotasi) berlangsung lebih lama daripada satu tahun (waktu revolusi mengitari Matahari)! Selain itu matahari terbit dari barat dan terbenam di timur di Venus.",
    glosarium: [
      { istilah: "Orbit", arti: "Jalur edar lengkung tertutup yang dilalui benda langit mengelilingi pusat massa gravitasi." },
      { istilah: "Gravitasi", arti: "Gaya tarik-menarik antara dua benda yang memiliki massa." },
      { istilah: "Revolusi", arti: "Gerakan planet mengelilingi Matahari dalam satu putaran penuh." }
    ],
    rangkuman: [
      "Matahari adalah pusat tata surya yang menahan semua planet dengan gaya gravitasi.",
      "Planet dibagi dua: Planet Dalam (berbatu) dan Planet Luar (raksasa gas).",
      "Bumi adalah satu-satunya planet yang terbukti mendukung kehidupan air cair dan oksigen berlimpah."
    ],
    pertanyaanPemantik: [
      "Mengapa manusia tidak bisa hidup di planet Merkurius atau Venus?",
      "Bagaimana para astronaut bertahan hidup di stasiun luar angkasa (ISS) tanpa gravitasi?"
    ],
    isAIGenerated: true,
    createdAt: "23 Sep 2026",
    promptUsed: "Jelaskan keajaiban planet di tata surya dengan analogi ramah anak dan misteri luar angkasa."
  },
  {
    id: "buku-ai-sample-pecahankue",
    nomorBab: "Bab Khusus AI",
    judulBab: "Petualangan Pecahan Kue Ceria Nusantara",
    mapel: "Matematika",
    kelas: "Kelas 4",
    jenjang: "SD",
    fase: "Fase B",
    deskripsi: "Belajar pecahan senilai, membandingkan pecahan, dan penjumlahan pecahan berpenyebut sama lewat analogi memotong kue bolu dan pizza lezat.",
    coverImage: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80",
    videoPengantar: "https://www.youtube.com/embed/D0Ajq682yrA",
    videoTitle: "Animasi Matematika Ceria: Belajar Pecahan Sederhana Lewat Kue Bolu",
    tujuanPembelajaran: [
      "Memahami arti pembilang dan penyebut pada bilangan pecahan sederhana.",
      "Menentukan pecahan senilai menggunakan gambar konkret arsiran lingkaran kue.",
      "Menyelesaikan masalah penjumlahan pecahan berpenyebut sama dalam kehidupan sehari-hari."
    ],
    petaKonsep: ["Pembilang & Penyebut", "Pecahan Senilai", "Membandingkan Pecahan", "Penjumlahan Pecahan"],
    ringkasanMateri: "Pecahan adalah bagian dari satu kesatuan yang utuh. Jika satu loyang kue dipotong menjadi 4 bagian sama besar, maka 1 potong kue bernilai 1/4 (satu per empat). Angka atas disebut pembilang (bagian yang diambil) dan angka bawah disebut penyebut (seluruh bagian potongan).",
    subMateri: [
      {
        subJudul: "A. Mengenal Pembilang dan Penyebut",
        uraian: "Pecahan ditulis a/b. Huruf 'a' adalah pembilang, yaitu berapa bagian yang sedang kita bicarakan atau makan. Huruf 'b' adalah penyebut, yaitu total seluruh potongan sama besar.",
        contohKonkret: "Siti memakan 2 dari 6 potong martabak manis. Bagian yang dimakan Siti adalah 2/6 (dua per enam).",
        tipsPenting: "Ingat: Pembilang di atas, Penyebut di bawah!",
        gambarUrl: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Kue lezat dipotong menjadi beberapa bagian sama besar untuk memahami pecahan.",
        videoUrl: "https://www.youtube.com/embed/D0Ajq682yrA",
        videoTitle: "Konsep Dasar Pecahan untuk Kelas 4 SD dengan Alat Peraga"
      },
      {
        subJudul: "B. Pecahan Senilai yang Mengagumkan",
        uraian: "Pecahan senilai adalah pecahan yang memiliki nilai sama meskipun ditulis dengan angka berbeda. Contohnya: 1/2 nilainya persis sama besar dengan 2/4 dan 4/8.",
        contohKonkret: "Memotong kue jadi 2 lalu mengambil 1 potong sama kenyangnya dengan memotong kue jadi 4 lalu mengambil 2 potong.",
        tipsPenting: "Untuk mencari pecahan senilai, kalikan pembilang dan penyebut dengan angka yang sama!",
        gambarUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
        gambarCaption: "Irisan pizza menunjukkan pecahan senilai: setengah pizza sama dengan dua perempat pizza.",
        videoUrl: "https://www.youtube.com/embed/D0Ajq682yrA",
        videoTitle: "Cara Mudah Mencari Pecahan Senilai Tanpa Hafalan"
      }
    ],
    faktaMenarik: "Tahukah kamu? Bangsa Mesir Kuno pada 3.500 tahun lalu menulis pecahan hanya dengan pembilang angka 1, yang dikenal sebagai 'Egyptian Fractions'!",
    glosarium: [
      { istilah: "Pembilang", arti: "Bilangan yang di atas tanda bagi pada pecahan yang menunjukkan jumlah bagian yang diambil." },
      { istilah: "Penyebut", arti: "Bilangan di bawah tanda bagi yang menunjukkan total seluruh bagian pembagi." },
      { istilah: "Pecahan Senilai", arti: "Dua atau lebih pecahan yang nilainya sama besar meskipun lambang angkanya berbeda." }
    ],
    rangkuman: [
      "Pecahan mewakili bagian dari keseluruhan objek yang utuh.",
      "Pecahan senilai diperoleh dengan mengalikan atau membagi pembilang dan penyebut dengan angka yang sama."
    ],
    pertanyaanPemantik: [
      "Jika kamu membagi semangka menjadi 8 potong sama rata, berapa nilai pecahan untuk 3 potong semangka?",
      "Manakah yang lebih banyak: 1/2 loyang pizza atau 2/4 loyang pizza?"
    ],
    isAIGenerated: true,
    createdAt: "24 Sep 2026",
    promptUsed: "Rancang materi pecahan kelas 4 SD Kurikulum Merdeka dengan analogi kue bolu dan pizza lezat bergambar ceria."
  }
];

// Contoh Awal Game Edukasi AI Khusus SD
const INITIAL_AI_GAMES: Record<string, GameSet> = {
  "buku-ai-sample-tatasurya": {
    kuisTrivia: [
      {
        pertanyaan: "Planet manakah yang dijuluki sebagai 'Planet Merah' dan memiliki gunung tertinggi di tata surya?",
        pilihan: ["A. Venus", "B. Mars", "C. Merkurius", "D. Jupiter"],
        jawabanBenar: 1,
        pembahasan: "Mars kaya akan besi oksida (karat) sehingga tampak merah, dan memiliki Gunung Olympus Mons setinggi 21 km!",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Berapa banyak planet resmi yang mengitari Matahari di tata surya kita saat ini?",
        pilihan: ["A. 7 Planet", "B. 8 Planet", "C. 9 Planet", "D. 10 Planet"],
        jawabanBenar: 1,
        pembahasan: "Sejak Pluto diklasifikasikan sebagai planet kerdil pada tahun 2006, tata surya resmi memiliki 8 planet.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Planet terbesar di tata surya yang memiliki 'Bintik Merah Raksasa' adalah...",
        pilihan: ["A. Saturnus", "B. Neptunus", "C. Jupiter", "D. Uranus"],
        jawabanBenar: 2,
        pembahasan: "Jupiter adalah raksasa gas terbesar di tata surya dengan diameter lebih dari 11 kali diameter Bumi.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Saturnus", definisi: "Planet yang memiliki cincin es terindah dan termegah", emoji: "🪐", gambarUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Merkurius", definisi: "Planet terdekat dengan Matahari tanpa atmosfer tebal", emoji: "☀️", gambarUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "Neptunus", definisi: "Planet terluar berwarna biru dengan badai angin kencang", emoji: "🌀", gambarUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "GRAVITASI", petunjuk: "Gaya tarik penahan orbit planet mengitari matahari", emoji: "🧲", gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "MATAHARI", petunjuk: "Bintang induk pusat tata surya kita", emoji: "☀️", gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Bulan menghasilkan cahaya terangnya sendiri dari proses pembakaran gas seperti matahari.",
        jawaban: false,
        penjelasan: "Salah! Bulan tidak memancarkan cahaya sendiri, cahaya bulan adalah pantulan sinar matahari.",
        gambarClue: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=600&q=80"
      },
      {
        pernyataan: "Bumi adalah planet ketiga terdekat dari Matahari di zona layak huni.",
        jawaban: true,
        penjelasan: "Benar! Posisi Bumi berada di zona Goldilocks di mana air dapat berbentuk cair.",
        gambarClue: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=600&q=80"
      }
    ]
  },
  "buku-ai-sample-pecahankue": {
    kuisTrivia: [
      {
        pertanyaan: "Pada bilangan pecahan 3/5, angka 3 disebut sebagai...",
        pilihan: ["A. Penyebut", "B. Pembilang", "C. Hasil kali", "D. Pengurang"],
        jawabanBenar: 1,
        pembahasan: "Angka yang berada di bagian atas tanda bagi pada pecahan dinamakan Pembilang.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=600&q=80"
      },
      {
        pertanyaan: "Pecahan manakah di bawah ini yang SENILAI dengan pecahan 1/2?",
        pilihan: ["A. 2/4", "B. 2/3", "C. 3/5", "D. 1/4"],
        jawabanBenar: 0,
        pembahasan: "1/2 dikalikan 2/2 menghasilkan 2/4. Nilainya sama-sama mewakili setengah bagian utuh.",
        poin: 100,
        gambarClue: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80"
      }
    ],
    cocokkanKonsep: [
      { id: "1", istilah: "Pembilang", definisi: "Angka di sebelah atas yang menyatakan bagian yang diambil", emoji: "⬆️", gambarUrl: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=200&q=80" },
      { id: "2", istilah: "Penyebut", definisi: "Angka di sebelah bawah yang menyatakan total potongan utuh", emoji: "⬇️", gambarUrl: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=200&q=80" },
      { id: "3", istilah: "1/2 Senilai 2/4", definisi: "Memiliki nilai porsi yang persis sama besar", emoji: "🍕", gambarUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=200&q=80" }
    ],
    susunKata: [
      { kataAsli: "PECAHAN", petunjuk: "Bilangan yang menyatakan bagian dari satu kesatuan utuh", emoji: "🍰", gambarClue: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80" },
      { kataAsli: "SENILAI", petunjuk: "Pecahan yang memiliki besar ukuran yang sama", emoji: "⚖️", gambarClue: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&q=80" }
    ],
    benarSalah: [
      {
        pernyataan: "Pecahan 1/4 bernilai lebih besar daripada pecahan 1/2.",
        jawaban: false,
        penjelasan: "Salah! Semakin banyak kue dipotong (penyebut makin besar), ukuran tiap potong justru makin kecil. Jadi 1/2 lebih besar dari 1/4.",
        gambarClue: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=600&q=80"
      },
      {
        pernyataan: "Hasil penjumlahan dari 2/7 + 3/7 adalah 5/7.",
        jawaban: true,
        penjelasan: "Benar! Karena penyebutnya sudah sama (7), kita cukup menjumlahkan pembilangnya: 2 + 3 = 5.",
        gambarClue: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80"
      }
    ]
  }
};

export const BukuPelajaranAIView: React.FC<BukuPelajaranAIViewProps> = ({ config, onOpenPpt }) => {
  // Navigation View Tab: "buku" | "game" | "generator"
  const [activeTab, setActiveTab] = useState<"buku" | "game" | "generator">("buku");

  // Books State (Persisted in LocalStorage for AI generated books)
  const [booksList, setBooksList] = useState<BabBuku[]>(() => {
    try {
      const raw = localStorage.getItem("edadmin_ai_books");
      let savedAi: BabBuku[] = [];
      if (raw) {
        savedAi = JSON.parse(raw);
      } else {
        savedAi = INITIAL_AI_BOOKS;
        localStorage.setItem("edadmin_ai_books", JSON.stringify(INITIAL_AI_BOOKS));
      }
      return [...savedAi, ...ALL_KURIKULUM_BOOKS];
    } catch {
      return [...INITIAL_AI_BOOKS, ...ALL_KURIKULUM_BOOKS];
    }
  });

  const [selectedBookId, setSelectedBookId] = useState<string>("buku-ai-sample-tatasurya");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterOrigin, setFilterOrigin] = useState<"Semua" | "AI" | "Kurikulum">("Semua");
  const [filterJenjang, setFilterJenjang] = useState("Semua");
  const [filterMapel, setFilterMapel] = useState("Semua");
  const [filterKelas, setFilterKelas] = useState("Semua");

  // Catalog / Selector Modal State
  const [isSelectorModalOpen, setIsSelectorModalOpen] = useState(false);
  const [selectorTargetType, setSelectorTargetType] = useState<"all" | "materi" | "game">("all");
  const [selectorFilterOrigin, setSelectorFilterOrigin] = useState<"Semua" | "AI" | "Kurikulum">("Semua");
  const [selectorSearch, setSelectorSearch] = useState("");
  const [selectorJenjang, setSelectorJenjang] = useState("Semua");
  const [selectorMapel, setSelectorMapel] = useState("Semua");
  const [selectorKelas, setSelectorKelas] = useState("Semua");

  // Reader Settings State
  const [fontSize, setFontSize] = useState<"normal" | "large" | "xlarge">("normal");
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const [activeVideoModal, setActiveVideoModal] = useState<{ url: string; title: string } | null>(null);

  // Studio Prompt & Generator State
  const [generatorSubTab, setGeneratorSubTab] = useState<"buku" | "game">("buku");

  // Advanced Prompt State for Buku Pelajaran
  const [genMapel, setGenMapel] = useState("Ilmu Pengetahuan Alam dan Sosial (IPAS)");
  const [genKelas, setGenKelas] = useState("Kelas 4");
  const [genJenjang, setGenJenjang] = useState("SD");
  const [genFase, setGenFase] = useState("Fase B");
  const [genBab, setGenBab] = useState("Bab 2");
  const [genTopik, setGenTopik] = useState("Wujud Zat dan Perubahannya");
  const [genFokus, setGenFokus] = useState("Penjelasan mendalam sifat zat padat, cair, gas dan contoh percobaan seru");
  const [genCustomPrompt, setGenCustomPrompt] = useState("");
  const [genPendekatan, setGenPendekatan] = useState("Kontekstual & Saintifik Kurikulum Merdeka");
  const [genGayaBahasa, setGenGayaBahasa] = useState("Ramah Anak, Jelas & Inspiratif");
  const [genTargetOutput, setGenTargetOutput] = useState("Buku Teks Bab Lengkap");
  const [showPromptPreviewBuku, setShowPromptPreviewBuku] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Advanced Prompt State for Game AI
  const [gameGenSource, setGameGenSource] = useState<"current" | "custom">("current");
  const [gameGenMapel, setGameGenMapel] = useState("Ilmu Pengetahuan Alam dan Sosial (IPAS)");
  const [gameGenKelas, setGameGenKelas] = useState("Kelas 4");
  const [gameGenTopik, setGameGenTopik] = useState("Tumbuhan, Sumber Kehidupan di Bumi");
  const [gameGenCustomPrompt, setGameGenCustomPrompt] = useState("");
  const [gameGenKesulitan, setGameGenKesulitan] = useState("Sedang (C3 - Aplikasi Konsep)");
  const [gameGenTema, setGameGenTema] = useState("Petualangan Penjelajah Alam");
  const [gameGenModePilihan, setGameGenModePilihan] = useState("Semua Mode (4 Jenis Game)");
  const [showPromptPreviewGame, setShowPromptPreviewGame] = useState(false);
  const [isGamePromptModalOpen, setIsGamePromptModalOpen] = useState(false);

  // Game Engine State (Persisted in LocalStorage)
  const [gamesData, setGamesData] = useState<Record<string, GameSet>>(() => {
    try {
      const raw = localStorage.getItem("edadmin_ai_games");
      let savedGames: Record<string, GameSet> = {};
      if (raw) {
        savedGames = JSON.parse(raw);
      } else {
        savedGames = INITIAL_AI_GAMES;
        localStorage.setItem("edadmin_ai_games", JSON.stringify(INITIAL_AI_GAMES));
      }
      return { ...ALL_KURIKULUM_GAMES, ...INITIAL_AI_GAMES, ...savedGames };
    } catch {
      return { ...ALL_KURIKULUM_GAMES, ...INITIAL_AI_GAMES };
    }
  });
  const [activeGameMode, setActiveGameMode] = useState<"trivia" | "cocokkan" | "susunkata" | "benarsalah">("trivia");
  const [isGeneratingGame, setIsGeneratingGame] = useState(false);

  // Trivia State
  const [triviaIndex, setTriviaIndex] = useState(0);
  const [triviaSelectedOpt, setTriviaSelectedOpt] = useState<number | null>(null);
  const [triviaIsAnswered, setTriviaIsAnswered] = useState(false);
  const [triviaScore, setTriviaScore] = useState(0);
  const [triviaStreak, setTriviaStreak] = useState(0);
  const [triviaCompleted, setTriviaCompleted] = useState(false);
  const [triviaTimer, setTriviaTimer] = useState(20);

  // Cocokkan Konsep State
  const [matchSelectedIstilah, setMatchSelectedIstilah] = useState<string | null>(null);
  const [matchSolvedIds, setMatchSolvedIds] = useState<string[]>([]);
  const [matchMoves, setMatchMoves] = useState(0);

  // Susun Kata State
  const [scrambleIndex, setScrambleIndex] = useState(0);
  const [scrambleLetters, setScrambleLetters] = useState<{ id: string; char: string; used: boolean }[]>([]);
  const [scrambleAnswer, setScrambleAnswer] = useState<{ id: string; char: string }[]>([]);
  const [scrambleCompleted, setScrambleCompleted] = useState(false);
  const [scrambleShowHint, setScrambleShowHint] = useState(false);

  // Benar Salah State
  const [bsIndex, setBsIndex] = useState(0);
  const [bsScore, setBsScore] = useState(0);
  const [bsFeedback, setBsFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [bsCompleted, setBsCompleted] = useState(false);

  // Currently Selected Book
  const currentBook = booksList.find((b) => b.id === selectedBookId) || booksList[0];
  const currentGameSet =
    gamesData[selectedBookId] ||
    ALL_KURIKULUM_GAMES[selectedBookId] ||
    ALL_KURIKULUM_GAMES["bind-1-bab1"] ||
    ALL_KURIKULUM_GAMES["ipas-4-bab1"];

  // Filtered Books List for Reader Sidebar
  const filteredBooks = booksList.filter((b) => {
    const matchOrigin =
      filterOrigin === "Semua" ||
      (filterOrigin === "AI" ? Boolean(b.isAIGenerated) : !b.isAIGenerated);
    const matchQ =
      !searchQuery ||
      b.judulBab.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.mapel.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.deskripsi.toLowerCase().includes(searchQuery.toLowerCase());
    const matchJenjang = filterJenjang === "Semua" || b.jenjang === filterJenjang;
    const matchMapel = filterMapel === "Semua" || b.mapel.toLowerCase().includes(filterMapel.toLowerCase());
    const matchKelas = filterKelas === "Semua" || b.kelas === filterKelas;
    return matchOrigin && matchQ && matchJenjang && matchMapel && matchKelas;
  });

  const aiBooksCount = booksList.filter((b) => b.isAIGenerated).length;
  const kurikulumBooksCount = booksList.filter((b) => !b.isAIGenerated).length;

  // Filtered Books & Games List for Selector Modal
  const selectorFilteredBooks = booksList.filter((b) => {
    const matchOrigin =
      selectorFilterOrigin === "Semua" ||
      (selectorFilterOrigin === "AI" ? Boolean(b.isAIGenerated) : !b.isAIGenerated);
    const matchQ =
      !selectorSearch ||
      b.judulBab.toLowerCase().includes(selectorSearch.toLowerCase()) ||
      b.mapel.toLowerCase().includes(selectorSearch.toLowerCase()) ||
      b.deskripsi.toLowerCase().includes(selectorSearch.toLowerCase()) ||
      (b.promptUsed && b.promptUsed.toLowerCase().includes(selectorSearch.toLowerCase()));
    const matchJenjang = selectorJenjang === "Semua" || b.jenjang === selectorJenjang;
    const matchMapel = selectorMapel === "Semua" || b.mapel.toLowerCase().includes(selectorMapel.toLowerCase());
    const matchKelas = selectorKelas === "Semua" || b.kelas === selectorKelas;
    return matchOrigin && matchQ && matchJenjang && matchMapel && matchKelas;
  });

  // Available Filter options (Khusus Jenjang SD Kurikulum Merdeka)
  const jenjangFilterOptions = ["SD"];
  const mapelFilterOptions = [
    "Semua",
    "IPAS",
    "Matematika",
    "Bahasa Indonesia",
    "Pendidikan Pancasila"
  ];
  const kelasFilterOptions = [
    "Semua",
    "Kelas 1",
    "Kelas 2",
    "Kelas 3",
    "Kelas 4",
    "Kelas 5",
    "Kelas 6"
  ];

  // Audio Speech Synthesis Reader Handler
  const handleToggleSpeech = () => {
    if (!("speechSynthesis" in window)) {
      alert("Browser Anda belum mendukung pembaca suara bawaan (Web Speech API).");
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    // Construct text to read
    const textToRead = `${currentBook.judulBab}. ${currentBook.deskripsi}. Intisari materi: ${currentBook.ringkasanMateri}. ` +
      currentBook.subMateri.map((s) => `${s.subJudul}. ${s.uraian}. Contoh konkret: ${s.contohKonkret}.`).join(" ");

    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = "id-ID";
    utterance.rate = speechRate;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Timer for Trivia Quiz
  useEffect(() => {
    let interval: any;
    if (activeTab === "game" && activeGameMode === "trivia" && !triviaIsAnswered && !triviaCompleted && triviaTimer > 0) {
      interval = setInterval(() => {
        setTriviaTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            handleTimeOutTrivia();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeTab, activeGameMode, triviaIsAnswered, triviaCompleted, triviaTimer, triviaIndex]);

  const handleTimeOutTrivia = () => {
    setTriviaIsAnswered(true);
    setTriviaStreak(0);
    playTone("wrong");
  };

  // Reset Word Scramble when switching or changing index
  useEffect(() => {
    const wordList = currentGameSet.susunKata;
    if (!wordList || wordList.length === 0) return;
    const currentWord = wordList[scrambleIndex % wordList.length];
    if (!currentWord) return;

    const chars = currentWord.kataAsli.split("");
    // Shuffle characters
    const shuffled = chars
      .map((c, i) => ({ id: `${c}-${i}-${Math.random()}`, char: c, used: false }))
      .sort(() => Math.random() - 0.5);

    setScrambleLetters(shuffled);
    setScrambleAnswer([]);
    setScrambleShowHint(false);
  }, [scrambleIndex, selectedBookId, currentGameSet]);

  // Trivia Answer Handler
  const handleSelectTriviaOption = (index: number) => {
    if (triviaIsAnswered || triviaCompleted) return;

    setTriviaSelectedOpt(index);
    setTriviaIsAnswered(true);

    const q = currentGameSet.kuisTrivia[triviaIndex];
    if (index === q.jawabanBenar) {
      playTone("correct");
      const bonusStreak = triviaStreak * 20;
      setTriviaScore((prev) => prev + q.poin + bonusStreak);
      setTriviaStreak((prev) => prev + 1);
    } else {
      playTone("wrong");
      setTriviaStreak(0);
    }
  };

  const handleNextTriviaQuestion = () => {
    if (triviaIndex + 1 < currentGameSet.kuisTrivia.length) {
      setTriviaIndex((prev) => prev + 1);
      setTriviaSelectedOpt(null);
      setTriviaIsAnswered(false);
      setTriviaTimer(20);
    } else {
      setTriviaCompleted(true);
      playTone("win");
    }
  };

  const handleResetTrivia = () => {
    setTriviaIndex(0);
    setTriviaSelectedOpt(null);
    setTriviaIsAnswered(false);
    setTriviaScore(0);
    setTriviaStreak(0);
    setTriviaCompleted(false);
    setTriviaTimer(20);
  };

  // Cocokkan Konsep Click Handlers
  const handleSelectIstilah = (id: string) => {
    if (matchSolvedIds.includes(id)) return;
    playTone("click");
    setMatchSelectedIstilah(id);
  };

  const handleSelectDefinisi = (id: string) => {
    if (!matchSelectedIstilah || matchSolvedIds.includes(id)) return;
    setMatchMoves((prev) => prev + 1);

    if (matchSelectedIstilah === id) {
      playTone("correct");
      setMatchSolvedIds((prev) => [...prev, id]);
      setMatchSelectedIstilah(null);
      if (matchSolvedIds.length + 1 === currentGameSet.cocokkanKonsep.length) {
        setTimeout(() => playTone("win"), 300);
      }
    } else {
      playTone("wrong");
      setMatchSelectedIstilah(null);
    }
  };

  const handleResetCocokkan = () => {
    setMatchSelectedIstilah(null);
    setMatchSolvedIds([]);
    setMatchMoves(0);
  };

  // Susun Kata Handlers
  const handlePickLetter = (item: { id: string; char: string; used: boolean }) => {
    if (item.used) return;
    playTone("click");
    setScrambleLetters((prev) => prev.map((l) => (l.id === item.id ? { ...l, used: true } : l)));
    setScrambleAnswer((prev) => [...prev, { id: item.id, char: item.char }]);
  };

  const handleRemoveLetter = (index: number) => {
    const target = scrambleAnswer[index];
    playTone("click");
    setScrambleAnswer((prev) => prev.filter((_, i) => i !== index));
    setScrambleLetters((prev) => prev.map((l) => (l.id === target.id ? { ...l, used: false } : l)));
  };

  const handleCheckScramble = () => {
    const currentWord = currentGameSet.susunKata[scrambleIndex % currentGameSet.susunKata.length];
    const userString = scrambleAnswer.map((a) => a.char).join("");

    if (userString.toUpperCase() === currentWord.kataAsli.toUpperCase()) {
      playTone("correct");
      if (scrambleIndex + 1 < currentGameSet.susunKata.length) {
        showToastSuccess("Tepat sekali! Lanjut ke kata berikutnya.");
        setTimeout(() => setScrambleIndex((prev) => prev + 1), 600);
      } else {
        playTone("win");
        setScrambleCompleted(true);
      }
    } else {
      playTone("wrong");
      showToastSuccess("Susunan belum tepat, coba periksa kembali!");
    }
  };

  // Benar Salah Handlers
  const handleAnswerBenarSalah = (userChoice: boolean) => {
    if (bsFeedback !== null || bsCompleted) return;
    const currentQ = currentGameSet.benarSalah[bsIndex];

    const isCorrect = userChoice === currentQ.jawaban;
    if (isCorrect) {
      playTone("correct");
      setBsScore((prev) => prev + 100);
      setBsFeedback({ isCorrect: true, text: `Tepat Sekali! ${currentQ.penjelasan}` });
    } else {
      playTone("wrong");
      setBsFeedback({ isCorrect: false, text: `Kurang Tepat. ${currentQ.penjelasan}` });
    }
  };

  const handleNextBenarSalah = () => {
    if (bsIndex + 1 < currentGameSet.benarSalah.length) {
      setBsIndex((prev) => prev + 1);
      setBsFeedback(null);
    } else {
      setBsCompleted(true);
      playTone("win");
    }
  };

  const handleResetBenarSalah = () => {
    setBsIndex(0);
    setBsScore(0);
    setBsFeedback(null);
    setBsCompleted(false);
  };

  // AI Generator: Buat / Update Materi Buku dengan Gemini AI
  const handleGenerateMateriAI = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isGenerating) return;

    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/buku-pelajaran/generate-materi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mapel: genMapel,
          kelas: genKelas,
          jenjang: genJenjang,
          fase: genFase,
          bab: genBab,
          topik: genTopik,
          fokus: genFokus,
          customPrompt: genCustomPrompt,
          pendekatan: genPendekatan,
          gayaBahasa: genGayaBahasa,
          targetOutput: genTargetOutput
        })
      });

      const json = await res.json();
      if (!res.ok || json.status !== "success" || !json.data) {
        throw new Error(json.message || "Gagal menyusun materi buku pelajaran AI.");
      }

      const generatedData = json.data;
      const newBookId = `buku-ai-${Date.now()}`;
      const newBook: BabBuku = {
        id: newBookId,
        nomorBab: genBab,
        judulBab: generatedData.judulBab || `${genBab}: ${genTopik}`,
        mapel: genMapel,
        kelas: genKelas,
        jenjang: genJenjang,
        fase: genFase,
        deskripsi: generatedData.deskripsi || "Materi buku pelajaran Kurikulum Merdeka terupdate hasil kurasi AI.",
        tujuanPembelajaran: Array.isArray(generatedData.tujuanPembelajaran) ? generatedData.tujuanPembelajaran : [],
        petaKonsep: Array.isArray(generatedData.petaKonsep) ? generatedData.petaKonsep : [],
        ringkasanMateri: generatedData.ringkasanMateri || "",
        subMateri: Array.isArray(generatedData.subMateri) ? generatedData.subMateri : [],
        faktaMenarik: generatedData.faktaMenarik || "",
        glosarium: Array.isArray(generatedData.glosarium) ? generatedData.glosarium : [],
        rangkuman: Array.isArray(generatedData.rangkuman) ? generatedData.rangkuman : [],
        pertanyaanPemantik: Array.isArray(generatedData.pertanyaanPemantik) ? generatedData.pertanyaanPemantik : [],
        isAIGenerated: true,
        createdAt: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
        promptUsed: genCustomPrompt || `${genFokus} (${genPendekatan})`
      };

      // Simpan ke State dan LocalStorage
      setBooksList((prev) => {
        const next = [newBook, ...prev];
        try {
          const raw = localStorage.getItem("edadmin_ai_books");
          const existing: BabBuku[] = raw ? JSON.parse(raw) : [];
          localStorage.setItem("edadmin_ai_books", JSON.stringify([newBook, ...existing.filter((b) => b.id !== newBook.id)]));
        } catch {}
        return next;
      });

      setSelectedBookId(newBookId);
      setActiveTab("buku");
      showToastSuccess(`Buku Pelajaran "${newBook.judulBab}" berhasil dibuat & siap dipelajari!`);

      // Otomatis buatkan game edukasi untuk bab baru ini
      handleGenerateGameCustom({
        topik: `${newBook.nomorBab}: ${newBook.judulBab}`,
        mapel: newBook.mapel,
        kelas: newBook.kelas,
        customPrompt: genCustomPrompt ? `Sesuaikan dengan fokus materi: ${genCustomPrompt}` : "",
        targetBookId: newBook.id
      });
    } catch (err: any) {
      console.error(err);
      notifySimpanError(err.message || "Gagal menyusun materi buku AI.");
    } finally {
      setIsGenerating(false);
    }
  };

  // AI Generator: Buat Game Edukasi Interaktif dari Materi Bab dengan Kustomisasi Prompt
  const handleGenerateGameCustom = async (customOptions?: {
    topik?: string;
    mapel?: string;
    kelas?: string;
    customPrompt?: string;
    tingkatKesulitan?: string;
    temaGame?: string;
    modePilihan?: string;
    targetBookId?: string;
  }) => {
    if (isGeneratingGame) return;
    setIsGeneratingGame(true);

    try {
      const isCurrent = (customOptions?.topik === undefined && gameGenSource === "current");
      const targetTopik =
        customOptions?.topik ||
        (isCurrent ? `${currentBook.nomorBab}: ${currentBook.judulBab}` : gameGenTopik);
      const targetMapel =
        customOptions?.mapel ||
        (isCurrent ? currentBook.mapel : gameGenMapel);
      const targetKelas =
        customOptions?.kelas ||
        (isCurrent ? currentBook.kelas : gameGenKelas);
      const customP = customOptions?.customPrompt !== undefined ? customOptions.customPrompt : gameGenCustomPrompt;
      const kesulitan = customOptions?.tingkatKesulitan || gameGenKesulitan;
      const tema = customOptions?.temaGame || gameGenTema;
      const mode = customOptions?.modePilihan || gameGenModePilihan;
      const bookKey = customOptions?.targetBookId || (isCurrent ? currentBook.id : selectedBookId);

      const res = await fetch("/api/ai/buku-pelajaran/generate-game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topik: targetTopik,
          mapel: targetMapel,
          kelas: targetKelas,
          customPrompt: customP,
          tingkatKesulitan: kesulitan,
          temaGame: tema,
          modePilihan: mode
        })
      });

      const json = await res.json();
      if (!res.ok || json.status !== "success" || !json.data) {
        throw new Error(json.message || "Gagal menyusun game edukasi AI.");
      }

      const generatedGames: GameSet = json.data;
      setGamesData((prev) => {
        const next = { ...prev, [bookKey]: generatedGames };
        try {
          const raw = localStorage.getItem("edadmin_ai_games");
          const existing = raw ? JSON.parse(raw) : {};
          localStorage.setItem("edadmin_ai_games", JSON.stringify({ ...existing, [bookKey]: generatedGames }));
        } catch {}
        return next;
      });

      // Reset game states
      handleResetTrivia();
      handleResetCocokkan();
      setScrambleIndex(0);
      handleResetBenarSalah();

      setIsGamePromptModalOpen(false);
      showToastSuccess(`Game edukasi AI untuk ${targetTopik} berhasil dibuat!`);
    } catch (err: any) {
      console.error(err);
      notifySimpanError(err?.message || "Gagal memperbarui game edukasi AI.");
    } finally {
      setIsGeneratingGame(false);
    }
  };

  // Handler memilih materi buku dari modal / dropdown / list
  const handleSelectBook = (bookId: string) => {
    setSelectedBookId(bookId);
    setActiveTab("buku");
    setIsSelectorModalOpen(false);
  };

  // Handler memilih game edukasi dari modal / selector
  const handleSelectGame = (bookId: string) => {
    setSelectedBookId(bookId);
    setActiveTab("game");
    handleResetTrivia();
    handleResetCocokkan();
    setScrambleIndex(0);
    handleResetBenarSalah();
    setIsSelectorModalOpen(false);
  };

  // Handler menghapus materi AI kustom
  const handleDeleteAiBook = (bookId: string, bookTitle: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Hapus materi buku & game buatan AI "${bookTitle}"?`)) return;

    const updated = booksList.filter((b) => b.id !== bookId);
    setBooksList(updated);

    try {
      const raw = localStorage.getItem("edadmin_ai_books");
      if (raw) {
        const saved: BabBuku[] = JSON.parse(raw);
        localStorage.setItem("edadmin_ai_books", JSON.stringify(saved.filter((b) => b.id !== bookId)));
      }
    } catch {}

    if (selectedBookId === bookId) {
      setSelectedBookId(updated[0]?.id || "bind-1-bab1");
    }
    showToastSuccess(`Materi AI "${bookTitle}" berhasil dihapus.`);
  };

  const handleGenerateGameForBook = (targetBook?: BabBuku) => {
    const book = targetBook || currentBook;
    handleGenerateGameCustom({
      topik: `${book.nomorBab}: ${book.judulBab}`,
      mapel: book.mapel,
      kelas: book.kelas,
      targetBookId: book.id
    });
  };

  return (
    <div className="space-y-6">
      {/* Hero Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-xl border border-blue-800/80 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="inline-flex items-center space-x-2 bg-amber-400 text-slate-950 font-black px-3.5 py-1.5 rounded-full text-xs uppercase tracking-wider shadow-sm">
            <Sparkles className="w-4 h-4" />
            <span>Kecerdasan Buatan (AI) Kurikulum Merdeka</span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white">
            Buku Pelajaran Terupdate & <span className="text-amber-400">Game Edukasi AI</span>
          </h1>

          <p className="text-slate-200 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl">
            Akses materi pembelajaran buku teks nasional lengkap, narasi suara otomatis, glosarium, serta game edukasi interaktif (Kuis Cerdas Tangkas, Cocokkan Konsep, Susun Kata, dan Benar/Salah) untuk meningkatkan pemahaman siswa secara menyenangkan.
          </p>

          {/* Quick Action Navigation Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              onClick={() => setActiveTab("buku")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer shadow-sm ${
                activeTab === "buku"
                  ? "bg-amber-400 text-slate-950 shadow-amber-400/20"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Baca Buku Pelajaran</span>
            </button>

            <button
              onClick={() => setActiveTab("game")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer shadow-sm ${
                activeTab === "game"
                  ? "bg-amber-400 text-slate-950 shadow-amber-400/20"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Arena Game Edukasi</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-500 text-white font-black animate-pulse">
                Hot
              </span>
            </button>

            <button
              onClick={() => setActiveTab("generator")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer shadow-sm ${
                activeTab === "generator"
                  ? "bg-amber-400 text-slate-950 shadow-amber-400/20"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>✨ Studio Prompt & Generator AI</span>
            </button>

            <button
              onClick={() => {
                setSelectorTargetType("all");
                setIsSelectorModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white transition-all cursor-pointer shadow-lg shadow-emerald-500/20 border border-emerald-400/30"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Pilih Materi & Game AI</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20 text-white font-extrabold flex items-center gap-1">
                <span>{booksList.length}</span>
                {aiBooksCount > 0 && <span className="text-amber-300">({aiBooksCount} AI)</span>}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: BACA BUKU PELAJARAN LENGKAP */}
      {activeTab === "buku" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Book Selector & Filter Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-1.5">
                    <BookMarked className="w-4 h-4 text-amber-500" />
                    Koleksi Buku & Bab ({filteredBooks.length})
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Fase A - F • Kurikulum & AI
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectorTargetType("materi");
                    setIsSelectorModalOpen(true);
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 transition-all flex items-center space-x-1.5 shadow-xs cursor-pointer shrink-0"
                  title="Buka Menu Dialog Lengkap Pemilihan Materi & Game"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Katalog</span>
                </button>
              </div>

              {/* Source Origin Tabs (Semua / Buatan AI / Kurikulum) */}
              <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setFilterOrigin("Semua")}
                  className={`py-1.5 rounded-lg text-center transition cursor-pointer ${
                    filterOrigin === "Semua"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-black"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  Semua ({booksList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterOrigin("AI")}
                  className={`py-1.5 rounded-lg text-center transition cursor-pointer flex items-center justify-center space-x-1 ${
                    filterOrigin === "AI"
                      ? "bg-amber-400 text-slate-950 shadow-xs font-black"
                      : "text-amber-600 dark:text-amber-400 hover:text-amber-700"
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>AI ({aiBooksCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterOrigin("Kurikulum")}
                  className={`py-1.5 rounded-lg text-center transition cursor-pointer ${
                    filterOrigin === "Kurikulum"
                      ? "bg-blue-600 text-white shadow-xs font-black"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  Kurikulum ({kurikulumBooksCount})
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Cari materi, bab, mapel, prompt..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-8 py-2 text-xs font-semibold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="space-y-2">
                {/* Jenjang Filter */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Jenjang:</span>
                  {jenjangFilterOptions.map((j) => (
                    <button
                      key={j}
                      onClick={() => setFilterJenjang(j)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                        filterJenjang === j
                          ? "bg-emerald-500 text-white shadow-xs"
                          : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      }`}
                    >
                      {j}
                    </button>
                  ))}
                </div>

                {/* Mapel Filter */}
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-700">
                  {mapelFilterOptions.map((m) => (
                    <button
                      key={m}
                      onClick={() => setFilterMapel(m)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                        filterMapel === m
                          ? "bg-amber-500 text-slate-950 shadow-xs"
                          : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                {/* Kelas Filter */}
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-700">
                  {kelasFilterOptions.map((k) => (
                    <button
                      key={k}
                      onClick={() => setFilterKelas(k)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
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

              {/* Book List Items */}
              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {filteredBooks.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 space-y-2">
                    <p>Tidak ada bab buku yang sesuai dengan pencarian atau filter.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setFilterOrigin("Semua");
                        setSearchQuery("");
                        setFilterJenjang("Semua");
                        setFilterMapel("Semua");
                        setFilterKelas("Semua");
                      }}
                      className="px-3 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  filteredBooks.map((book) => {
                    const isSelected = book.id === selectedBookId;
                    return (
                      <div
                        key={book.id}
                        onClick={() => setSelectedBookId(book.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? "bg-amber-50/80 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600 shadow-sm"
                            : "bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] gap-1 flex-wrap">
                          <div className="flex items-center gap-1">
                            <span className="font-extrabold uppercase text-amber-600 dark:text-amber-400">
                              {book.mapel}
                            </span>
                            <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-bold">
                              {book.kelas}
                            </span>
                          </div>

                          {book.isAIGenerated ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 flex items-center space-x-1 shadow-xs">
                              <Sparkles className="w-2.5 h-2.5" />
                              <span>AI Generated</span>
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                              Kurikulum
                            </span>
                          )}
                        </div>

                        <h4 className="text-xs font-bold text-slate-800 dark:text-white line-clamp-2">
                          {book.nomorBab}: {book.judulBab.replace(/^Bab\s*\d+:\s*/i, "")}
                        </h4>

                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {book.deskripsi}
                        </p>

                        {/* Quick Action Footer in Card */}
                        <div className="pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-1 text-[11px]">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectGame(book.id);
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold flex items-center space-x-1 transition cursor-pointer"
                            title="Langsung Mainkan Game Edukasi Bab Ini"
                          >
                            <Gamepad2 className="w-3 h-3" />
                            <span>Game AI</span>
                          </button>

                          {book.isAIGenerated && (
                            <button
                              type="button"
                              onClick={(e) => handleDeleteAiBook(book.id, book.judulBab, e)}
                              className="p-1 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer"
                              title="Hapus materi buku & game buatan AI ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Reader Area */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6">
              {/* Reader Control Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 uppercase">
                      {currentBook.jenjang} / {currentBook.fase} / {currentBook.kelas}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      {currentBook.mapel}
                    </span>
                  </div>
                  <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                    {currentBook.judulBab}
                  </h2>
                </div>

                {/* Toolbar: Font Size, Audio Reader & Direct Game Trigger */}
                <div className="flex items-center space-x-2 shrink-0">
                  {/* Font Size Adjuster */}
                  <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                    <button
                      onClick={() => setFontSize("normal")}
                      className={`p-1.5 rounded-lg text-xs font-bold ${
                        fontSize === "normal"
                          ? "bg-white dark:bg-slate-800 text-amber-600 shadow-xs"
                          : "text-slate-500"
                      }`}
                      title="Ukuran Normal"
                    >
                      A
                    </button>
                    <button
                      onClick={() => setFontSize("large")}
                      className={`p-1.5 rounded-lg text-sm font-bold ${
                        fontSize === "large"
                          ? "bg-white dark:bg-slate-800 text-amber-600 shadow-xs"
                          : "text-slate-500"
                      }`}
                      title="Ukuran Sedang"
                    >
                      A+
                    </button>
                    <button
                      onClick={() => setFontSize("xlarge")}
                      className={`p-1.5 rounded-lg text-base font-bold ${
                        fontSize === "xlarge"
                          ? "bg-white dark:bg-slate-800 text-amber-600 shadow-xs"
                          : "text-slate-500"
                      }`}
                      title="Ukuran Besar"
                    >
                      A++
                    </button>
                  </div>

                  {/* Speech Narration Button */}
                  <button
                    onClick={handleToggleSpeech}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs ${
                      isSpeaking
                        ? "bg-red-600 hover:bg-red-700 text-white animate-pulse"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                    }`}
                    title="Dengarkan Suara Pembaca Materi"
                  >
                    {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    <span>{isSpeaking ? "Hentikan Suara" : "Dengarkan Audio"}</span>
                  </button>

                  {/* Jump to Game Button */}
                  <button
                    onClick={() => setActiveTab("game")}
                    className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                    title="Mainkan Game Terkait Bab Ini"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    <span>Main Game</span>
                  </button>

                  {/* Jump to Prompt Studio for this Book */}
                  <button
                    onClick={() => {
                      setGenMapel(currentBook.mapel);
                      setGenKelas(currentBook.kelas);
                      setGenJenjang(currentBook.jenjang);
                      setGenFase(currentBook.fase);
                      setGenBab(currentBook.nomorBab);
                      setGenTopik(currentBook.judulBab.replace(/^Bab\s+\d+:\s*/i, ""));
                      setGenFokus(`Perbarui dan perdalam isi materi ${currentBook.judulBab}`);
                      setGeneratorSubTab("buku");
                      setActiveTab("generator");
                    }}
                    className="px-3 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                    title="Kembangkan / Perbarui Materi ini dengan Prompt AI"
                  >
                    <MessageSquareCode className="w-4 h-4" />
                    <span>Prompt AI</span>
                  </button>

                  {/* Jump to Slide PPT Presentation Button */}
                  {onOpenPpt && (
                    <button
                      onClick={() => onOpenPpt(currentBook)}
                      className="px-3 py-2 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white font-black rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                      title="Tayangkan Slide Presentasi (PPT) Interaktif Bab Ini"
                    >
                      <Presentation className="w-4 h-4" />
                      <span>Slide PPT</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Reader Body Content */}
              <div
                className={`space-y-6 ${
                  fontSize === "normal"
                    ? "text-xs md:text-sm"
                    : fontSize === "large"
                    ? "text-sm md:text-base"
                    : "text-base md:text-lg"
                }`}
              >
                {/* Cover Banner & Video Pengantar Card */}
                <div className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
                  <div className="absolute inset-0 opacity-35 mix-blend-overlay">
                    <img
                      src={
                        currentBook.coverImage ||
                        (currentBook.mapel.toLowerCase().includes("matematika")
                          ? "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=1200&q=80"
                          : currentBook.mapel.toLowerCase().includes("pancasila")
                          ? "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=1200&q=80"
                          : currentBook.mapel.toLowerCase().includes("bahasa")
                          ? "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80"
                          : "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80")
                      }
                      alt={currentBook.judulBab}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="relative p-6 md:p-8 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-xl text-xs font-black bg-amber-400 text-slate-950 shadow-sm flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>KHUSUS SD • {currentBook.kelas}</span>
                      </span>
                      <span className="px-3 py-1 rounded-xl text-xs font-bold bg-white/20 backdrop-blur-md text-white border border-white/20">
                        {currentBook.fase}
                      </span>
                      <span className="px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/30 backdrop-blur-md text-blue-200 border border-blue-400/30">
                        {currentBook.mapel}
                      </span>
                    </div>

                    <div className="space-y-2 max-w-3xl">
                      <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-white leading-tight drop-shadow">
                        {currentBook.nomorBab}: {currentBook.judulBab.replace(/^Bab\s*\d+:\s*/i, "")}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
                        "{currentBook.deskripsi}"
                      </p>
                    </div>

                    {/* Video Pengantar Trigger */}
                    {currentBook.videoPengantar && (
                      <div className="pt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveVideoModal({
                              url: currentBook.videoPengantar!,
                              title: currentBook.videoTitle || `Video Pengantar ${currentBook.judulBab}`
                            })
                          }
                          className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-black text-xs sm:text-sm flex items-center space-x-2 shadow-lg cursor-pointer transform active:scale-95 transition"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Tonton Video Pengantar Materi</span>
                        </button>
                        {currentBook.coverImage && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                url: currentBook.coverImage!,
                                title: `Sampul Pembelajaran: ${currentBook.judulBab}`
                              })
                            }
                            className="px-3.5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white font-bold text-xs flex items-center space-x-1.5 cursor-pointer border border-white/20 transition"
                          >
                            <ZoomIn className="w-4 h-4" />
                            <span>Lihat Sampul HD</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Tujuan Pembelajaran Card */}
                {currentBook.tujuanPembelajaran?.length > 0 && (
                  <div className="p-4 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 rounded-2xl space-y-2">
                    <h3 className="font-extrabold text-blue-900 dark:text-blue-300 flex items-center gap-2 text-xs md:text-sm uppercase tracking-wider">
                      <TargetIcon className="w-4 h-4" />
                      Tujuan Pembelajaran (Capaian Materi)
                    </h3>
                    <ul className="space-y-1.5 list-disc list-inside text-slate-700 dark:text-slate-300">
                      {currentBook.tujuanPembelajaran.map((tp, i) => (
                        <li key={i} className="leading-relaxed">
                          {tp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Peta Konsep Inti */}
                {currentBook.petaKonsep?.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Peta Konsep Pembahasan:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {currentBook.petaKonsep.map((pk, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-600 flex items-center gap-1.5"
                        >
                          <ChevronRight className="w-3.5 h-3.5 text-amber-500" />
                          {pk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Intisari Materi Pokok */}
                <div className="space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-white text-sm md:text-base border-b border-slate-200 dark:border-slate-700 pb-1">
                    Ringkasan Utama
                  </h3>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed text-justify">
                    {currentBook.ringkasanMateri}
                  </p>
                </div>

                {/* Sub Materi Detail dengan Gambar & Video di Setiap Materi */}
                <div className="space-y-6">
                  {currentBook.subMateri?.map((sub, idx) => {
                    const fallbackImg =
                      currentBook.mapel.toLowerCase().includes("matematika")
                        ? "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80"
                        : currentBook.mapel.toLowerCase().includes("pancasila")
                        ? "https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=800&q=80"
                        : currentBook.mapel.toLowerCase().includes("bahasa")
                        ? "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80"
                        : "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80";
                    const imageUrl = sub.gambarUrl || fallbackImg;

                    return (
                      <div
                        key={idx}
                        className="p-6 rounded-3xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                          <h4 className="font-black text-slate-900 dark:text-white text-base md:text-lg text-amber-600 dark:text-amber-400 flex items-center gap-2">
                            <span className="w-7 h-7 rounded-xl bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span>{sub.subJudul}</span>
                          </h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                            Materi SD
                          </span>
                        </div>

                        {/* Uraian Penjelasan Materi */}
                        <p className="text-slate-700 dark:text-slate-200 leading-relaxed text-justify">
                          {sub.uraian}
                        </p>

                        {/* 1. Gambar Ilustrasi Edukatif Menarik di Setiap Materi */}
                        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm space-y-2">
                          <div className="relative group overflow-hidden bg-slate-950">
                            <img
                              src={imageUrl}
                              alt={sub.subJudul}
                              className="w-full h-56 sm:h-72 object-cover group-hover:scale-103 transition-transform duration-300"
                              loading="lazy"
                            />
                            <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-slate-950/75 text-white backdrop-blur-md text-[11px] font-extrabold flex items-center gap-1.5 shadow">
                              <Palette className="w-3.5 h-3.5 text-amber-400" />
                              <span>🎨 Ilustrasi Visual Pembelajaran SD</span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewImage({
                                  url: imageUrl,
                                  title: `${sub.subJudul} - ${currentBook.judulBab}`
                                })
                              }
                              className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-white backdrop-blur-md text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                              <span>Perbesar Gambar</span>
                            </button>
                          </div>
                          <div className="px-4 pb-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span className="italic">
                              📸 {sub.gambarCaption || `Ilustrasi kontekstual materi: ${sub.subJudul}`}
                            </span>
                            <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400">
                              HD Ilustrasi
                            </span>
                          </div>
                        </div>

                        {/* 2. Video Penjelasan Edukatif Interaktif jika tersedia */}
                        {sub.videoUrl && (
                          <div className="rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-2.5">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center shadow">
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                </div>
                                <span className="text-xs sm:text-sm font-black text-blue-950 dark:text-blue-200">
                                  {sub.videoTitle || `Video Animasi Edukasi: ${sub.subJudul}`}
                                </span>
                              </div>
                              <span className="text-[10px] uppercase font-black bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2.5 py-0.5 rounded-full">
                                🎬 Video Pembelajaran SD
                              </span>
                            </div>
                            <div className="rounded-2xl overflow-hidden shadow-md aspect-video bg-black">
                              <iframe
                                src={sub.videoUrl}
                                title={sub.videoTitle || sub.subJudul}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          </div>
                        )}

                        {/* Contoh Konkret */}
                        {sub.contohKonkret && (
                          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1">
                            <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <Lightbulb className="w-3.5 h-3.5" />
                              Contoh Nyata / Penerapan Sehari-hari:
                            </span>
                            <p className="text-slate-600 dark:text-slate-300 text-xs italic">
                              {sub.contohKonkret}
                            </p>
                          </div>
                        )}

                        {/* Tips Penting */}
                        {sub.tipsPenting && (
                          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-2xl text-amber-800 dark:text-amber-200 text-xs font-semibold flex items-start gap-2 border border-amber-200/60 dark:border-amber-900/40">
                            <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>{sub.tipsPenting}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Tahukah Kamu? (Fakta Menarik) */}
                {currentBook.faktaMenarik && (
                  <div className="p-4 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 border border-purple-300 dark:border-purple-800 rounded-2xl flex items-start space-x-3">
                    <div className="p-2 bg-purple-500 text-white rounded-xl shrink-0 mt-0.5">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-black text-purple-900 dark:text-purple-300 text-xs md:text-sm uppercase tracking-wider">
                        Tahukah Kamu? (Fun Facts)
                      </h4>
                      <p className="text-slate-700 dark:text-slate-300 text-xs md:text-sm leading-relaxed">
                        {currentBook.faktaMenarik}
                      </p>
                    </div>
                  </div>
                )}

                {/* Glosarium Istilah */}
                {currentBook.glosarium?.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm md:text-base flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-500" />
                      Glosarium (Daftar Istilah Penting)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {currentBook.glosarium.map((g, i) => (
                        <div
                          key={i}
                          className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1"
                        >
                          <span className="font-bold text-amber-600 dark:text-amber-400 text-xs block">
                            {g.istilah}
                          </span>
                          <span className="text-[11px] text-slate-600 dark:text-slate-400 block leading-relaxed">
                            {g.arti}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rangkuman Bab */}
                {currentBook.rangkuman?.length > 0 && (
                  <div className="p-5 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm md:text-base">
                      Rangkuman Intisari
                    </h3>
                    <ul className="space-y-1.5 list-disc list-inside text-slate-700 dark:text-slate-300">
                      {currentBook.rangkuman.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Pertanyaan Pemantik Diskusi */}
                {currentBook.pertanyaanPemantik?.length > 0 && (
                  <div className="p-5 bg-amber-500/10 border border-amber-400/40 rounded-2xl space-y-2">
                    <h3 className="font-bold text-amber-900 dark:text-amber-300 text-sm md:text-base flex items-center gap-2">
                      <HelpCircle className="w-4 h-4" />
                      Pertanyaan Pemantik Diskusi Kelas
                    </h3>
                    <ol className="space-y-1.5 list-decimal list-inside text-slate-800 dark:text-slate-200">
                      {currentBook.pertanyaanPemantik.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>

              {/* Reader Footer Actions */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak / Simpan PDF Bab Ini</span>
                </button>

                <button
                  onClick={() => setActiveTab("game")}
                  className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black rounded-xl text-xs sm:text-sm flex items-center space-x-2 transition shadow-md cursor-pointer transform active:scale-95"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Uji Pemahaman di Game Edukasi Bab Ini</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: ARENA GAME EDUKASI INTERAKTIF */}
      {activeTab === "game" && (
        <div className="space-y-6">
          {/* Game Top Control Bar */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase">
                  Arena Game Edukasi
                </span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded font-bold">
                  {currentBook.mapel} - {currentBook.kelas}
                </span>
                {currentBook.isAIGenerated ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 flex items-center space-x-1 shadow-xs">
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>Game Buatan AI</span>
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                    Game Kurikulum Nasional
                  </span>
                )}
              </div>
              <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">
                {currentBook.nomorBab}: {currentBook.judulBab.replace(/^Bab\s*\d+:\s*/i, "")}
              </h2>
            </div>

            {/* Top Bar Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Button Pilih Game & Materi AI */}
              <button
                type="button"
                onClick={() => {
                  setSelectorTargetType("game");
                  setIsSelectorModalOpen(true);
                }}
                className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black rounded-xl text-xs flex items-center space-x-1.5 shadow-md shadow-emerald-600/20 cursor-pointer shrink-0 transition"
                title="Buka Menu Dialog Lengkap Pemilihan Game AI & Kurikulum"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Pilih Game & Materi AI</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20 text-white font-extrabold">
                  {booksList.length}
                </span>
              </button>

              {/* Custom Prompt Game Modal Trigger */}
              <button
                onClick={() => {
                  setGameGenSource("current");
                  setGameGenTopik(`${currentBook.nomorBab}: ${currentBook.judulBab}`);
                  setGameGenMapel(currentBook.mapel);
                  setGameGenKelas(currentBook.kelas);
                  setIsGamePromptModalOpen(true);
                }}
                className="px-3.5 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                title="Buka Menu Kustomisasi Prompt Game AI"
              >
                <MessageSquareCode className="w-3.5 h-3.5" />
                <span>Prompt Game AI</span>
              </button>

              {/* AI Generator Game Trigger */}
              <button
                onClick={() => handleGenerateGameForBook()}
                disabled={isGeneratingGame}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                title="Buat Variasi Soal Game Baru dengan AI"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingGame ? "animate-spin" : ""}`} />
                <span>{isGeneratingGame ? "Menyusun..." : "Update Soal AI"}</span>
              </button>

              {/* Jump to Full Prompt Studio */}
              <button
                onClick={() => {
                  setGameGenSource("current");
                  setGameGenTopik(`${currentBook.nomorBab}: ${currentBook.judulBab}`);
                  setGameGenMapel(currentBook.mapel);
                  setGameGenKelas(currentBook.kelas);
                  setGeneratorSubTab("game");
                  setActiveTab("generator");
                }}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shrink-0"
                title="Buka Studio Prompt Lengkap Game"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Studio Prompt</span>
              </button>
            </div>
          </div>

          {/* Quick Game Switcher Row: Langsung Pilih Bab/Game yang Diinginkan */}
          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center space-x-2">
              <Gamepad2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Pilih Cepat Game yang Ingin Dimainkan:
              </span>
            </div>

            <div className="flex flex-1 max-w-xl items-center gap-2">
              <select
                value={selectedBookId}
                onChange={(e) => handleSelectGame(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <optgroup label="✨ Materi & Game Buatan AI">
                  {booksList
                    .filter((b) => b.isAIGenerated)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        ✨ [AI] {b.nomorBab}: {b.judulBab.replace(/^Bab\s*\d+:\s*/i, "")} ({b.mapel} - {b.kelas})
                      </option>
                    ))}
                </optgroup>
                <optgroup label="🏛️ Game Kurikulum Nasional">
                  {booksList
                    .filter((b) => !b.isAIGenerated)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        🏛️ {b.nomorBab}: {b.judulBab.replace(/^Bab\s*\d+:\s*/i, "")} ({b.mapel} - {b.kelas})
                      </option>
                    ))}
                </optgroup>
              </select>

              <button
                type="button"
                onClick={() => handleSelectBook(selectedBookId)}
                className="px-3 py-2 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-bold flex items-center space-x-1 shrink-0 cursor-pointer"
                title="Baca materi buku lengkap untuk bab ini"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Baca Materi</span>
              </button>
            </div>
          </div>

          {/* Game Mode Selector */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto gap-1">
            <button
              onClick={() => setActiveGameMode("trivia")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                activeGameMode === "trivia"
                  ? "bg-amber-400 text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Kuis Cerdas Tangkas</span>
            </button>

            <button
              onClick={() => setActiveGameMode("cocokkan")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                activeGameMode === "cocokkan"
                  ? "bg-amber-400 text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Cocokkan Konsep</span>
            </button>

            <button
              onClick={() => setActiveGameMode("susunkata")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                activeGameMode === "susunkata"
                  ? "bg-amber-400 text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Susun Kata / Istilah</span>
            </button>

            <button
              onClick={() => setActiveGameMode("benarsalah")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                activeGameMode === "benarsalah"
                  ? "bg-amber-400 text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Benar atau Salah</span>
            </button>
          </div>

          {/* GAME MODE 1: KUIS CERDAS TANGKAS (TRIVIA) */}
          {activeGameMode === "trivia" && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 max-w-3xl mx-auto">
              {triviaCompleted ? (
                /* Trivia Complete Card */
                <div className="text-center py-8 space-y-4">
                  <div className="w-20 h-20 mx-auto rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-xl animate-bounce">
                    <Trophy className="w-10 h-10" />
                  </div>

                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                    Luar Biasa! Kuis Selesai! 🎉
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Kamu telah menyelesaikan semua pertanyaan kuis untuk {currentBook.judulBab}.
                  </p>

                  <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl max-w-xs mx-auto border border-slate-200 dark:border-slate-700">
                    <span className="text-xs font-bold text-slate-400 uppercase">Total Skor Kamu</span>
                    <p className="text-4xl font-black text-amber-500 mt-1">{triviaScore}</p>
                    <span className="text-[11px] text-slate-500">Hebat! Pertahankan prestasimu!</span>
                  </div>

                  <div className="pt-4 flex justify-center gap-3">
                    <button
                      onClick={handleResetTrivia}
                      className="px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs sm:text-sm transition cursor-pointer"
                    >
                      Mainkan Lagi
                    </button>
                    <button
                      onClick={() => setActiveGameMode("cocokkan")}
                      className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs sm:text-sm transition cursor-pointer"
                    >
                      Lanjut Mode Cocokkan
                    </button>
                  </div>
                </div>
              ) : (
                /* Question Card */
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-500">
                        Soal {triviaIndex + 1} dari {currentGameSet.kuisTrivia.length}
                      </span>
                      {triviaStreak >= 2 && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300 text-[10px] font-black flex items-center gap-1 animate-pulse">
                          <Flame className="w-3 h-3" />
                          Combo x{triviaStreak}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-4">
                      {/* Timer */}
                      <div
                        className={`flex items-center space-x-1 text-xs font-black ${
                          triviaTimer <= 5 ? "text-red-500 animate-ping" : "text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        <Clock className="w-4 h-4" />
                        <span>{triviaTimer}s</span>
                      </div>

                      {/* Score */}
                      <div className="text-xs font-black text-amber-500">
                        Skor: {triviaScore}
                      </div>
                    </div>
                  </div>

                  {/* Question Text & Visual Image / Video Clue */}
                  <div className="space-y-3">
                    {/* Clue Visual / Video Illustration */}
                    {(currentGameSet.kuisTrivia[triviaIndex]?.gambarClue || currentGameSet.kuisTrivia[triviaIndex]?.videoClue) && (
                      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950 shadow-sm max-h-56 sm:max-h-64">
                        {currentGameSet.kuisTrivia[triviaIndex]?.videoClue ? (
                          <div className="aspect-video w-full">
                            <iframe
                              src={currentGameSet.kuisTrivia[triviaIndex]?.videoClue}
                              title="Petunjuk Video Soal"
                              className="w-full h-full border-0"
                              allowFullScreen
                            />
                          </div>
                        ) : (
                          <div className="relative group">
                            <img
                              src={currentGameSet.kuisTrivia[triviaIndex]?.gambarClue}
                              alt="Petunjuk Gambar Soal"
                              className="w-full h-44 sm:h-52 object-cover group-hover:scale-103 transition-transform"
                            />
                            <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-slate-950/75 text-white backdrop-blur-md text-[10px] font-bold flex items-center gap-1.5 shadow">
                              <Palette className="w-3 h-3 text-amber-400" />
                              <span>🎨 Petunjuk Gambar Kuis SD</span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewImage({
                                  url: currentGameSet.kuisTrivia[triviaIndex]!.gambarClue!,
                                  title: `Petunjuk Soal ${triviaIndex + 1}: ${currentGameSet.kuisTrivia[triviaIndex]?.pertanyaan}`
                                })
                              }
                              className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-semibold flex items-center gap-1 transition shadow cursor-pointer"
                            >
                              <ZoomIn className="w-3 h-3" />
                              <span>Perbesar</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-relaxed">
                      {currentGameSet.kuisTrivia[triviaIndex]?.pertanyaan}
                    </h3>
                  </div>

                  {/* Multiple Choice Options */}
                  <div className="space-y-2.5">
                    {currentGameSet.kuisTrivia[triviaIndex]?.pilihan.map((opt, oIdx) => {
                      const isCorrect = oIdx === currentGameSet.kuisTrivia[triviaIndex].jawabanBenar;
                      const isSelected = triviaSelectedOpt === oIdx;

                      let btnStyle = "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-amber-400";
                      if (triviaIsAnswered) {
                        if (isCorrect) {
                          btnStyle = "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-300 font-bold";
                        } else if (isSelected) {
                          btnStyle = "bg-red-50 dark:bg-red-950/40 border-red-500 text-red-800 dark:text-red-300 font-bold";
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          disabled={triviaIsAnswered}
                          onClick={() => handleSelectTriviaOption(oIdx)}
                          className={`w-full text-left p-3.5 rounded-2xl border text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-between ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {triviaIsAnswered && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                          {triviaIsAnswered && isSelected && !isCorrect && (
                            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Pembahasan Box if answered */}
                  {triviaIsAnswered && (
                    <div className="p-4 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl space-y-1.5 animate-in fade-in">
                      <span className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-400 block">
                        Pembahasan Jawaban:
                      </span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {currentGameSet.kuisTrivia[triviaIndex]?.pembahasan}
                      </p>
                    </div>
                  )}

                  {/* Next Button */}
                  {triviaIsAnswered && (
                    <div className="flex justify-end pt-2">
                      <button
                        onClick={handleNextTriviaQuestion}
                        className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs sm:text-sm flex items-center space-x-2 transition cursor-pointer shadow-md"
                      >
                        <span>
                          {triviaIndex + 1 < currentGameSet.kuisTrivia.length ? "Soal Berikutnya" : "Lihat Hasil Akhir"}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* GAME MODE 2: COCOKKAN KONSEP (MEMORY / MATCH) */}
          {activeGameMode === "cocokkan" && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 max-w-4xl mx-auto">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Cocokkan Istilah dan Definisinya
                  </h3>
                  <p className="text-xs text-slate-500">
                    Klik satu kartu istilah di sebelah kiri, lalu klik kartu definisi yang pas di sebelah kanan.
                  </p>
                </div>
                <div className="flex items-center space-x-3 text-xs">
                  <span className="font-bold text-slate-500">Langkah: {matchMoves}</span>
                  <button
                    onClick={handleResetCocokkan}
                    className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                    title="Mulai Ulang"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {matchSolvedIds.length === currentGameSet.cocokkanKonsep.length ? (
                <div className="text-center py-8 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg animate-bounce">
                    <Check className="w-8 h-8" />
                  </div>
                  <h4 className="text-xl font-black text-slate-900 dark:text-white">
                    Hebat! Semua Konsep Terhubung Sempurna!
                  </h4>
                  <p className="text-xs text-slate-500">
                    Kamu berhasil mencocokkan semua istilah dalam {matchMoves} langkah.
                  </p>
                  <button
                    onClick={handleResetCocokkan}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs cursor-pointer"
                  >
                    Mainkan Lagi
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left: Istilah Cards */}
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-bold uppercase text-slate-400 block">
                      1. Pilih Istilah Kunci:
                    </span>
                    {currentGameSet.cocokkanKonsep.map((item) => {
                      const isSolved = matchSolvedIds.includes(item.id);
                      const isSelected = matchSelectedIstilah === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleSelectIstilah(item.id)}
                          className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-between ${
                            isSolved
                              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 text-emerald-800 dark:text-emerald-300 opacity-60 pointer-events-none"
                              : isSelected
                              ? "bg-amber-400 text-slate-950 border-amber-500 shadow-md scale-102"
                              : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-amber-400"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            {item.gambarUrl ? (
                              <img
                                src={item.gambarUrl}
                                alt={item.istilah}
                                className="w-8 h-8 rounded-lg object-cover border border-slate-300 dark:border-slate-700 shrink-0"
                              />
                            ) : item.emoji ? (
                              <span className="text-xl shrink-0">{item.emoji}</span>
                            ) : (
                              <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-xs font-black flex items-center justify-center shrink-0">
                                🎯
                              </span>
                            )}
                            <span>{item.istilah}</span>
                          </div>
                          {isSolved && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-1.5" />}
                        </div>
                      );
                    })}
                  </div>

                  {/* Right: Definisi Cards */}
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-bold uppercase text-slate-400 block">
                      2. Cocokkan dengan Definisinya:
                    </span>
                    {currentGameSet.cocokkanKonsep.map((item) => {
                      const isSolved = matchSolvedIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleSelectDefinisi(item.id)}
                          className={`p-3.5 rounded-2xl border text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-between ${
                            isSolved
                              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 text-emerald-800 dark:text-emerald-300 opacity-60 pointer-events-none"
                              : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                          }`}
                        >
                          <span className="leading-relaxed">{item.definisi}</span>
                          {isSolved && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* GAME MODE 3: SUSUN KATA / ISTILAH (WORD SCRAMBLE) */}
          {activeGameMode === "susunkata" && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 max-w-2xl mx-auto">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                <span className="text-xs font-bold text-slate-500">
                  Kata {scrambleIndex + 1} dari {currentGameSet.susunKata.length}
                </span>
                <button
                  onClick={() => setScrambleShowHint(!scrambleShowHint)}
                  className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{scrambleShowHint ? "Sembunyikan Petunjuk" : "Lihat Petunjuk"}</span>
                </button>
              </div>

              {/* Petunjuk Gambar & Emoji Edukatif */}
              {(currentGameSet.susunKata[scrambleIndex]?.gambarClue || currentGameSet.susunKata[scrambleIndex]?.emoji) && (
                <div className="flex items-center justify-center p-3.5 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 rounded-2xl border border-amber-200 dark:border-slate-700 gap-4">
                  {currentGameSet.susunKata[scrambleIndex]?.gambarClue && (
                    <div className="relative group shrink-0">
                      <img
                        src={currentGameSet.susunKata[scrambleIndex].gambarClue}
                        alt="Petunjuk Gambar"
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shadow border-2 border-amber-400 group-hover:scale-105 transition-transform"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            url: currentGameSet.susunKata[scrambleIndex].gambarClue!,
                            title: `Petunjuk Tebak Kata: ${currentGameSet.susunKata[scrambleIndex].petunjuk}`
                          })
                        }
                        className="absolute bottom-1 right-1 p-1 rounded-lg bg-slate-950/70 text-white text-[10px]"
                      >
                        <ZoomIn className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <div className="space-y-1">
                    <span className="text-[11px] font-black uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <span>{currentGameSet.susunKata[scrambleIndex]?.emoji || "🧩"}</span>
                      <span>Petunjuk Gambar & Kata Kunci:</span>
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                      {currentGameSet.susunKata[scrambleIndex]?.petunjuk}
                    </p>
                  </div>
                </div>
              )}

              {scrambleShowHint && !currentGameSet.susunKata[scrambleIndex]?.gambarClue && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                  Petunjuk: {currentGameSet.susunKata[scrambleIndex]?.petunjuk}
                </div>
              )}

              {/* Answer Box */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase block text-center">
                  Susunan Kata Kamu (Klik huruf untuk membatalkan):
                </span>
                <div className="min-h-[56px] p-2 bg-slate-100 dark:bg-slate-900 rounded-2xl flex flex-wrap items-center justify-center gap-2 border-2 border-dashed border-slate-300 dark:border-slate-700">
                  {scrambleAnswer.length === 0 ? (
                    <span className="text-xs text-slate-400">Pilih huruf-huruf di bawah ini</span>
                  ) : (
                    scrambleAnswer.map((item, idx) => (
                      <button
                        key={item.id}
                        onClick={() => handleRemoveLetter(idx)}
                        className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 font-black text-sm shadow-sm flex items-center justify-center transform active:scale-90 transition cursor-pointer"
                      >
                        {item.char}
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Available Shuffled Letter Pool */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase block text-center">
                  Pilihan Huruf Acak:
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {scrambleLetters.map((item) => (
                    <button
                      key={item.id}
                      disabled={item.used}
                      onClick={() => handlePickLetter(item)}
                      className={`w-10 h-10 rounded-xl font-black text-sm flex items-center justify-center transition-all cursor-pointer ${
                        item.used
                          ? "bg-slate-200 dark:bg-slate-700 text-slate-400 opacity-40 pointer-events-none"
                          : "bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-white shadow-xs hover:border-amber-400 active:scale-95"
                      }`}
                    >
                      {item.char}
                    </button>
                  ))}
                </div>
              </div>

              {/* Check Answer Button */}
              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={handleCheckScramble}
                  disabled={scrambleAnswer.length === 0}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center space-x-1.5 transition cursor-pointer shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>Cek Jawaban</span>
                </button>
              </div>
            </div>
          )}

          {/* GAME MODE 4: BENAR ATAU SALAH (TRUE / FALSE BLITZ) */}
          {activeGameMode === "benarsalah" && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 max-w-2xl mx-auto">
              {bsCompleted ? (
                <div className="text-center py-8 space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg animate-bounce">
                    <Trophy className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                    Tantangan Benar/Salah Selesai!
                  </h3>
                  <p className="text-xs text-slate-500">
                    Total Skor Kamu: <strong className="text-amber-500 text-base">{bsScore}</strong> poin
                  </p>
                  <button
                    onClick={handleResetBenarSalah}
                    className="px-6 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs cursor-pointer"
                  >
                    Mainkan Lagi
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3 text-xs">
                    <span className="font-bold text-slate-500">
                      Tantangan {bsIndex + 1} dari {currentGameSet.benarSalah.length}
                    </span>
                    <span className="font-black text-amber-500">Skor: {bsScore}</span>
                  </div>

                  <div className="p-6 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 text-center space-y-3">
                    {currentGameSet.benarSalah[bsIndex]?.gambarClue && (
                      <div className="relative rounded-2xl overflow-hidden shadow-sm border border-slate-200 dark:border-slate-700 max-h-48 sm:max-h-56 mx-auto">
                        <img
                          src={currentGameSet.benarSalah[bsIndex].gambarClue}
                          alt="Ilustrasi Soal Benar Salah"
                          className="w-full h-44 sm:h-52 object-cover"
                        />
                        <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-slate-950/70 text-white backdrop-blur-md text-[10px] font-bold">
                          🔍 Amati Gambar Ilustrasi
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="text-[11px] font-bold uppercase text-slate-400">Pernyataan Soal:</span>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed mt-1">
                        "{currentGameSet.benarSalah[bsIndex]?.pernyataan}"
                      </h3>
                    </div>
                  </div>

                  {bsFeedback === null ? (
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        onClick={() => handleAnswerBenarSalah(true)}
                        className="py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm rounded-2xl transition-all cursor-pointer shadow-md flex items-center justify-center space-x-2 active:scale-95"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        <span>BENAR</span>
                      </button>

                      <button
                        onClick={() => handleAnswerBenarSalah(false)}
                        className="py-4 bg-red-600 hover:bg-red-500 text-white font-black text-sm rounded-2xl transition-all cursor-pointer shadow-md flex items-center justify-center space-x-2 active:scale-95"
                      >
                        <XCircle className="w-5 h-5" />
                        <span>SALAH</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4 animate-in fade-in">
                      <div
                        className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-start space-x-2.5 ${
                          bsFeedback.isCorrect
                            ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-400"
                            : "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300 border border-red-400"
                        }`}
                      >
                        {bsFeedback.isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
                        )}
                        <span className="leading-relaxed">{bsFeedback.text}</span>
                      </div>

                      <div className="flex justify-end">
                        <button
                          onClick={handleNextBenarSalah}
                          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs sm:text-sm flex items-center space-x-2 cursor-pointer shadow-md"
                        >
                          <span>Lanjut Tantangan</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: STUDIO PROMPT & GENERATOR AI (BUKU PELAJARAN & GAME EDUKASI) */}
      {activeTab === "generator" && (
        <div className="space-y-6 max-w-4xl mx-auto">
          {/* Header Card */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black px-3 py-1 rounded-full text-[11px] uppercase tracking-wider shadow-xs">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Studio Prompt Generator Kurikulum Merdeka</span>
                </div>
                <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  Studio Prompt Materi Buku Pelajaran & Game Edukasi AI
                </h2>
                <p className="text-xs text-slate-500 max-w-2xl">
                  Rancang dan atur prompt kustom guru untuk menyusun bab materi Kurikulum Merdeka terlengkap, peta konsep, uraian komprehensif, serta 4 mode game interaktif otomatis.
                </p>
              </div>
            </div>

            {/* Quick Access to Already Generated AI Materials & Games */}
            <div className="bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-600/10 border border-amber-300 dark:border-amber-700/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-xs shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>Materi & Game yang Sudah Dibuat oleh AI</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-black">
                      {aiBooksCount} Tersimpan
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Buka atau mainkan langsung materi dan game edukasi hasil kurasi AI Anda kapan saja.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectorFilterOrigin("AI");
                    setSelectorTargetType("all");
                    setIsSelectorModalOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-black bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Lihat & Pilih Koleksi AI ({aiBooksCount})</span>
                </button>
              </div>
            </div>

            {/* Sub-Tab Navigation Switcher */}
            <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setGeneratorSubTab("buku")}
                className={`py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  generatorSubTab === "buku"
                    ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Prompt Materi Buku Pelajaran</span>
              </button>

              <button
                type="button"
                onClick={() => setGeneratorSubTab("game")}
                className={`py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  generatorSubTab === "game"
                    ? "bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                <span>Prompt Game Edukasi AI</span>
              </button>
            </div>
          </div>

          {/* SUB-TAB 1: PROMPT MATERI BUKU PELAJARAN */}
          {generatorSubTab === "buku" && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6">
              <form onSubmit={handleGenerateMateriAI} className="space-y-6">
                {/* 1. Identitas Mata Pelajaran & Kurikulum */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider flex items-center gap-1.5">
                    <BookMarked className="w-4 h-4" />
                    1. Identitas Materi & Kurikulum Merdeka
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Mata Pelajaran *
                      </label>
                      <input
                        type="text"
                        required
                        value={genMapel}
                        onChange={(e) => setGenMapel(e.target.value)}
                        placeholder="Contoh: Ilmu Pengetahuan Alam dan Sosial (IPAS)"
                        className="w-full px-3.5 py-2.5 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Jenjang, Kelas & Fase *
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={genJenjang}
                          disabled
                          className="w-full px-2.5 py-2.5 text-xs font-bold border rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 outline-none cursor-not-allowed"
                          title="Aplikasi ini khusus dirancang untuk jenjang Sekolah Dasar (SD)"
                        >
                          <option value="SD">SD (Sekolah Dasar)</option>
                        </select>

                        <select
                          value={genKelas}
                          onChange={(e) => {
                            const val = e.target.value;
                            setGenKelas(val);
                            if (val === "Kelas 1" || val === "Kelas 2") setGenFase("Fase A");
                            else if (val === "Kelas 3" || val === "Kelas 4") setGenFase("Fase B");
                            else if (val === "Kelas 5" || val === "Kelas 6") setGenFase("Fase C");
                          }}
                          className="w-full px-2.5 py-2.5 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                        >
                          <option value="Kelas 1">Kelas 1 (Fase A)</option>
                          <option value="Kelas 2">Kelas 2 (Fase A)</option>
                          <option value="Kelas 3">Kelas 3 (Fase B)</option>
                          <option value="Kelas 4">Kelas 4 (Fase B)</option>
                          <option value="Kelas 5">Kelas 5 (Fase C)</option>
                          <option value="Kelas 6">Kelas 6 (Fase C)</option>
                        </select>

                        <select
                          value={genFase}
                          onChange={(e) => setGenFase(e.target.value)}
                          className="w-full px-2.5 py-2.5 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                        >
                          <option value="Fase A">Fase A (Kelas 1-2)</option>
                          <option value="Fase B">Fase B (Kelas 3-4)</option>
                          <option value="Fase C">Fase C (Kelas 5-6)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Nomor Bab *
                      </label>
                      <input
                        type="text"
                        required
                        value={genBab}
                        onChange={(e) => setGenBab(e.target.value)}
                        placeholder="Contoh: Bab 2"
                        className="w-full px-3.5 py-2.5 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Topik / Judul Bab Pembelajaran *
                      </label>
                      <input
                        type="text"
                        required
                        value={genTopik}
                        onChange={(e) => setGenTopik(e.target.value)}
                        placeholder="Contoh: Wujud Zat dan Perubahannya"
                        className="w-full px-3.5 py-2.5 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Pengaturan Pedagogi & Gaya Materi */}
                <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <h3 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" />
                    2. Pendekatan Pedagogi & Gaya Penyampaian
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Pendekatan Pedagogi
                      </label>
                      <select
                        value={genPendekatan}
                        onChange={(e) => setGenPendekatan(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      >
                        <option value="Kontekstual & Saintifik Kurikulum Merdeka">Kontekstual & Saintifik</option>
                        <option value="Pembelajaran Berdiferensiasi (Multi-level)">Pembelajaran Berdiferensiasi</option>
                        <option value="Pendekatan STEAM Terpadu">Pendekatan STEAM Terpadu</option>
                        <option value="Inkuiri & Eksperimen Praktis Langsung">Inkuiri & Eksperimen Praktik</option>
                        <option value="Penguatan Profil Pelajar Pancasila">Profil Pelajar Pancasila</option>
                        <option value="Pendekatan Cerita Naratif Kontekstual">Cerita Naratif Kontekstual</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Gaya Bahasa
                      </label>
                      <select
                        value={genGayaBahasa}
                        onChange={(e) => setGenGayaBahasa(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      >
                        <option value="Ramah Anak, Jelas & Inspiratif">Ramah Anak, Jelas & Inspiratif</option>
                        <option value="Bahasa Baku & Ilmiah Populer">Bahasa Baku & Ilmiah Populer</option>
                        <option value="Interaktif, Bertanya & Mengajak Refleksi">Interaktif & Penuh Refleksi</option>
                        <option value="Ringkas, Padat & Kaya Analogi">Ringkas, Padat & Kaya Analogi</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Target Dokumen
                      </label>
                      <select
                        value={genTargetOutput}
                        onChange={(e) => setGenTargetOutput(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      >
                        <option value="Buku Teks Bab Lengkap">Buku Teks Bab Lengkap</option>
                        <option value="Rangkuman Intisari & Peta Konsep">Rangkuman & Peta Konsep</option>
                        <option value="Materi Esensial & Lembar Diskusi">Materi Esensial & Lembar Diskusi</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 3. Preset Cepat & Prompt Kustom Guru */}
                <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="text-xs font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1.5">
                      <MessageSquareCode className="w-4 h-4" />
                      3. Prompt Kustom & Arahan Spesifik Guru
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      Klik preset di bawah untuk mengisi prompt instan
                    </span>
                  </div>

                  {/* Preset Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {PROMPT_PRESETS_BUKU.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setGenCustomPrompt(p.prompt);
                          showToastSuccess(`Preset "${p.title}" dimuat ke prompt kustom!`);
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition cursor-pointer flex items-center space-x-1.5"
                      >
                        <span>{p.icon}</span>
                        <span>{p.title}</span>
                      </button>
                    ))}
                  </div>

                  {/* Custom Prompt Textarea */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-500 uppercase">
                        Ketik Prompt Kustom Anda:
                      </label>
                      {genCustomPrompt && (
                        <button
                          type="button"
                          onClick={() => setGenCustomPrompt("")}
                          className="text-[11px] text-red-500 hover:underline font-bold cursor-pointer"
                        >
                          Hapus Prompt
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={4}
                      value={genCustomPrompt}
                      onChange={(e) => setGenCustomPrompt(e.target.value)}
                      placeholder="Contoh instruksi kustom: 'Sertakan analogi memasak di dapur saat menjelaskan perubahan wujud menguap dan membeku. Tambahkan 3 contoh benda padat di sekitar kelas, dan buat pertanyaan pemantik yang merangsang anak berdiskusi gotong royong...'"
                      className="w-full px-4 py-3 text-xs font-semibold border rounded-2xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none leading-relaxed focus:ring-2 focus:ring-amber-400"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>Tip: Anda bisa menentukan studi kasus lingkungan lokal, jumlah contoh konkret, hingga batasan istilah.</span>
                      <span>{genCustomPrompt.length} karakter</span>
                    </div>
                  </div>

                  {/* Fokus Tambahan */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                      Fokus Pembahasan / Ringkasan Inti Materi
                    </label>
                    <input
                      type="text"
                      value={genFokus}
                      onChange={(e) => setGenFokus(e.target.value)}
                      placeholder="Misal: Penjelasan mendalam sifat zat padat, cair, gas dan contoh percobaan seru"
                      className="w-full px-3.5 py-2 text-xs font-semibold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                    />
                  </div>
                </div>

                {/* Prompt Preview Accordion */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 bg-slate-50 dark:bg-slate-900/60">
                  <div
                    onClick={() => setShowPromptPreviewBuku(!showPromptPreviewBuku)}
                    className="flex items-center justify-between cursor-pointer select-none"
                  >
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Pratinjau Format Prompt yang Dikirim ke AI
                    </span>
                    <span className="text-xs text-blue-600 dark:text-blue-400 font-bold">
                      {showPromptPreviewBuku ? "Sembunyikan ▲" : "Lihat Pratinjau ▼"}
                    </span>
                  </div>

                  {showPromptPreviewBuku && (
                    <div className="mt-3 p-3 bg-slate-950 text-slate-200 font-mono text-[11px] rounded-xl overflow-x-auto whitespace-pre-wrap leading-relaxed border border-slate-800">
                      {`Mata Pelajaran: ${genMapel}
Jenjang / Fase / Kelas: ${genJenjang} / ${genFase} / ${genKelas}
Bab / Topik: ${genBab} - ${genTopik}
Fokus Pembahasan: ${genFokus}
Pendekatan Pedagogi: ${genPendekatan}
Gaya Bahasa: ${genGayaBahasa}
Format Target: ${genTargetOutput}
${genCustomPrompt ? `\n--- PROMPT KHUSUS GURU ---\n${genCustomPrompt}\n--------------------------` : "\n[Tidak ada prompt khusus guru]"}`}
                    </div>
                  )}
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isGenerating}
                    className="w-full py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 disabled:opacity-50 text-white font-black rounded-2xl text-sm flex items-center justify-center space-x-2 shadow-xl shadow-blue-500/20 transition-all cursor-pointer transform active:scale-95"
                  >
                    <Sparkles className={`w-4 h-4 ${isGenerating ? "animate-spin" : ""}`} />
                    <span>
                      {isGenerating
                        ? "Sedang Menyusun Materi Buku & Game Edukasi dengan AI..."
                        : "🚀 Susun Materi Buku Pelajaran AI dengan Prompt Ini"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* SUB-TAB 2: PROMPT GAME EDUKASI AI */}
          {generatorSubTab === "game" && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6">
              <div className="space-y-6">
                {/* 1. Sumber Materi Game */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1.5">
                    <Target className="w-4 h-4" />
                    1. Sumber Acuan Materi Game Edukasi
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      onClick={() => setGameGenSource("current")}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-start space-x-3 ${
                        gameGenSource === "current"
                          ? "border-amber-500 bg-amber-50/50 dark:bg-amber-950/20"
                          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      }`}
                    >
                      <input
                        type="radio"
                        checked={gameGenSource === "current"}
                        onChange={() => setGameGenSource("current")}
                        className="mt-1 text-amber-500 focus:ring-amber-400"
                      />
                      <div className="space-y-1">
                        <span className="text-xs font-black text-slate-800 dark:text-white block">
                          Buku yang Sedang Aktif Dipilih
                        </span>
                        <p className="text-[11px] text-slate-500">
                          {currentBook.judulBab} ({currentBook.mapel} - {currentBook.kelas})
                        </p>
                      </div>
                    </label>

                    <label
                      onClick={() => setGameGenSource("custom")}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-start space-x-3 ${
                        gameGenSource === "custom"
                          ? "border-amber-500 bg-amber-50/50 dark:bg-amber-950/20"
                          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      }`}
                    >
                      <input
                        type="radio"
                        checked={gameGenSource === "custom"}
                        onChange={() => setGameGenSource("custom")}
                        className="mt-1 text-amber-500 focus:ring-amber-400"
                      />
                      <div className="space-y-1">
                        <span className="text-xs font-black text-slate-800 dark:text-white block">
                          Topik / Materi Baru Mandiri
                        </span>
                        <p className="text-[11px] text-slate-500">
                          Ketik topik bebas tanpa harus memilih buku yang tersimpan
                        </p>
                      </div>
                    </label>
                  </div>

                  {gameGenSource === "custom" && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                          Mata Pelajaran
                        </label>
                        <input
                          type="text"
                          value={gameGenMapel}
                          onChange={(e) => setGameGenMapel(e.target.value)}
                          placeholder="Contoh: Matematika / IPAS"
                          className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                          Kelas
                        </label>
                        <input
                          type="text"
                          value={gameGenKelas}
                          onChange={(e) => setGameGenKelas(e.target.value)}
                          placeholder="Contoh: Kelas 4"
                          className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                          Topik Materi Game
                        </label>
                        <input
                          type="text"
                          value={gameGenTopik}
                          onChange={(e) => setGameGenTopik(e.target.value)}
                          placeholder="Contoh: Pecahan Senilai & Desimal"
                          className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Format Game, Kesulitan, Tema */}
                <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <h3 className="text-xs font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" />
                    2. Pengaturan Mode Game & Mekanisme
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Mode Permainan
                      </label>
                      <select
                        value={gameGenModePilihan}
                        onChange={(e) => setGameGenModePilihan(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      >
                        <option value="Semua Mode (4 Jenis Game)">Semua Mode (4 Jenis Game)</option>
                        <option value="Fokus Kuis Trivia Cerdas Tangkas">Kuis Trivia Saja</option>
                        <option value="Fokus Cocokkan Konsep">Cocokkan Konsep Saja</option>
                        <option value="Fokus Susun Kata / Tebak Istilah">Susun Kata Saja</option>
                        <option value="Fokus Benar atau Salah">Benar / Salah Saja</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Tingkat Kesulitan
                      </label>
                      <select
                        value={gameGenKesulitan}
                        onChange={(e) => setGameGenKesulitan(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      >
                        <option value="Mudah (C1-C2 Pemahaman Dasar)">Mudah (Pemahaman C1-C2)</option>
                        <option value="Sedang (C3 - Aplikasi Konsep)">Sedang (Aplikasi C3)</option>
                        <option value="Menantang (C4-C6 HOTS & Penalaran Analitis)">Menantang / HOTS (C4-C6)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Tema Nuansa Permainan
                      </label>
                      <select
                        value={gameGenTema}
                        onChange={(e) => setGameGenTema(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                      >
                        <option value="Petualangan Penjelajah Alam">Petualangan Penjelajah Alam</option>
                        <option value="Detektif Sains & Pemecah Misteri">Detektif Sains & Misteri</option>
                        <option value="Cerdas Cermat Bintang Kelas">Cerdas Cermat Bintang Kelas</option>
                        <option value="Misi Antariksa Intergalaktik">Misi Antariksa Intergalaktik</option>
                        <option value="Edukasi Ceria & Santai">Edukasi Ceria & Santai</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 3. Preset Game & Prompt Kustom Game Guru */}
                <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="text-xs font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1.5">
                      <MessageSquareCode className="w-4 h-4" />
                      3. Prompt Kustom & Instruksi Khusus Game AI
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      Pilih preset instan atau ketik instruksi khusus game Anda
                    </span>
                  </div>

                  {/* Preset Game Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {PROMPT_PRESETS_GAME.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setGameGenCustomPrompt(p.prompt);
                          showToastSuccess(`Preset Game "${p.title}" dimuat!`);
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition cursor-pointer flex items-center space-x-1.5"
                      >
                        <span>{p.icon}</span>
                        <span>{p.title}</span>
                      </button>
                    ))}
                  </div>

                  {/* Custom Prompt Game Textarea */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-500 uppercase">
                        Ketik Prompt / Instruksi Khusus untuk Game AI:
                      </label>
                      {gameGenCustomPrompt && (
                        <button
                          type="button"
                          onClick={() => setGameGenCustomPrompt("")}
                          className="text-[11px] text-red-500 hover:underline font-bold cursor-pointer"
                        >
                          Hapus Prompt
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={4}
                      value={gameGenCustomPrompt}
                      onChange={(e) => setGameGenCustomPrompt(e.target.value)}
                      placeholder="Contoh instruksi game AI: 'Buatkan 5 kuis trivia dengan opsi pengecoh yang menguji pemahaman mendalam tentang fungsi klorofil dan stomata. Untuk susun kata, gunakan kata-kata ilmiah yang seru. Tambahkan pembahasan ramah anak yang memberikan pujian positif...'"
                      className="w-full px-4 py-3 text-xs font-semibold border rounded-2xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none leading-relaxed focus:ring-2 focus:ring-amber-400"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>Tip: Anda dapat meminta tingkat jebakan opsi, kata kunci istilah spesifik, atau gaya humor edukatif.</span>
                      <span>{gameGenCustomPrompt.length} karakter</span>
                    </div>
                  </div>
                </div>

                {/* Prompt Preview Accordion */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 bg-slate-50 dark:bg-slate-900/60">
                  <div
                    onClick={() => setShowPromptPreviewGame(!showPromptPreviewGame)}
                    className="flex items-center justify-between cursor-pointer select-none"
                  >
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Pratinjau Format Prompt Game yang Dikirim ke AI
                    </span>
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                      {showPromptPreviewGame ? "Sembunyikan ▲" : "Lihat Pratinjau ▼"}
                    </span>
                  </div>

                  {showPromptPreviewGame && (
                    <div className="mt-3 p-3 bg-slate-950 text-slate-200 font-mono text-[11px] rounded-xl overflow-x-auto whitespace-pre-wrap leading-relaxed border border-slate-800">
                      {`Topik / Materi Game: ${gameGenSource === "current" ? `${currentBook.nomorBab}: ${currentBook.judulBab}` : gameGenTopik}
Mata Pelajaran: ${gameGenSource === "current" ? currentBook.mapel : gameGenMapel}
Kelas: ${gameGenSource === "current" ? currentBook.kelas : gameGenKelas}
Tingkat Kesulitan: ${gameGenKesulitan}
Tema Nuansa Permainan: ${gameGenTema}
Fokus Mode: ${gameGenModePilihan}
${gameGenCustomPrompt ? `\n--- PROMPT KHUSUS GURU UNTUK GAME ---\n${gameGenCustomPrompt}\n------------------------------------` : "\n[Tidak ada prompt khusus game]"}`}
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleGenerateGameCustom()}
                    disabled={isGeneratingGame}
                    className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:to-yellow-700 disabled:opacity-50 text-slate-950 font-black rounded-2xl text-sm flex items-center justify-center space-x-2 shadow-xl shadow-amber-500/20 transition-all cursor-pointer transform active:scale-95"
                  >
                    <Gamepad2 className={`w-4 h-4 ${isGeneratingGame ? "animate-spin" : ""}`} />
                    <span>
                      {isGeneratingGame
                        ? "Sedang Merancang & Menyusun Game Edukasi AI..."
                        : "🎮 Rancang & Buat Game Edukasi AI dengan Prompt Ini"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* QUICK MODAL: KUSTOMISASI PROMPT GAME AI */}
      {isGamePromptModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageSquareCode className="w-5 h-5 text-amber-500" />
                  Kustomisasi Prompt Game AI
                </h3>
                <p className="text-xs text-slate-500">
                  Untuk: {currentBook.nomorBab} - {currentBook.judulBab}
                </p>
              </div>
              <button
                onClick={() => setIsGamePromptModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Presets */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Pilih Template Prompt Cepat:</span>
              <div className="flex flex-wrap gap-1.5">
                {PROMPT_PRESETS_GAME.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setGameGenCustomPrompt(p.prompt);
                      showToastSuccess(`Preset "${p.title}" dipilih!`);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition cursor-pointer flex items-center gap-1"
                  >
                    <span>{p.icon}</span>
                    <span>{p.title}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Prompt Input */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase">
                Prompt / Arahan Tambahan Guru:
              </label>
              <textarea
                rows={3}
                value={gameGenCustomPrompt}
                onChange={(e) => setGameGenCustomPrompt(e.target.value)}
                placeholder="Misal: Buat pertanyaan yang berfokus pada contoh nyata di Indonesia, gunakan bahasa santai dan ceria..."
                className="w-full px-3 py-2 text-xs font-semibold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none leading-relaxed"
              />
            </div>

            {/* Difficulty & Theme */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Tingkat Kesulitan
                </label>
                <select
                  value={gameGenKesulitan}
                  onChange={(e) => setGameGenKesulitan(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="Mudah (C1-C2 Pemahaman Dasar)">Mudah (C1-C2)</option>
                  <option value="Sedang (C3 - Aplikasi Konsep)">Sedang (C3)</option>
                  <option value="Menantang (C4-C6 HOTS & Penalaran Analitis)">Menantang (HOTS)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Tema Nuansa
                </label>
                <select
                  value={gameGenTema}
                  onChange={(e) => setGameGenTema(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="Petualangan Penjelajah Alam">Penjelajah Alam</option>
                  <option value="Detektif Sains & Pemecah Misteri">Detektif Sains</option>
                  <option value="Cerdas Cermat Bintang Kelas">Cerdas Cermat</option>
                  <option value="Misi Antariksa Intergalaktik">Misi Antariksa</option>
                  <option value="Edukasi Ceria & Santai">Ceria & Santai</option>
                </select>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex justify-end gap-2.5 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setIsGamePromptModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={() => handleGenerateGameCustom()}
                disabled={isGeneratingGame}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 disabled:opacity-50 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-1.5 transition cursor-pointer shadow-md"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingGame ? "animate-spin" : ""}`} />
                <span>{isGeneratingGame ? "Sedang Menyusun..." : "Update Game dengan Prompt Ini"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LENGKAP: PILIH MATERI PELAJARAN & GAME EDUKASI AI */}
      {isSelectorModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-5xl w-full p-5 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 shadow-md shadow-amber-500/20">
                  <LayoutGrid className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <span>Pilih Materi Pelajaran & Game Edukasi AI</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-bold">
                      {booksList.length} Total
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pilih bab kurikulum nasional resmi atau materi & game kustom hasil karya AI
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSelectorModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Controls Row */}
            <div className="space-y-3 shrink-0">
              {/* Row 1: Target Mode & Origin Filters */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                {/* Asal Materi (Semua / AI / Kurikulum) */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Sumber:</span>
                  <button
                    type="button"
                    onClick={() => setSelectorFilterOrigin("Semua")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      selectorFilterOrigin === "Semua"
                        ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    Semua ({booksList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectorFilterOrigin("AI")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                      selectorFilterOrigin === "AI"
                        ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-xs font-black"
                        : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>✨ Buatan AI ({aiBooksCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectorFilterOrigin("Kurikulum")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      selectorFilterOrigin === "Kurikulum"
                        ? "bg-blue-600 text-white shadow-xs font-black"
                        : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100"
                    }`}
                  >
                    🏛️ Kurikulum Merdeka ({kurikulumBooksCount})
                  </button>
                </div>

                {/* Target Shortcut Mode */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setSelectorTargetType("all")}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      selectorTargetType === "all"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    Semua Aksi
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectorTargetType("materi")}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center space-x-1 ${
                      selectorTargetType === "materi"
                        ? "bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Materi Buku</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectorTargetType("game")}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center space-x-1 ${
                      selectorTargetType === "game"
                        ? "bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>Game AI</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Search & Filter Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-5 relative">
                  <input
                    type="text"
                    placeholder="Cari materi, bab, topik, kata kunci prompt..."
                    value={selectorSearch}
                    onChange={(e) => setSelectorSearch(e.target.value)}
                    className="w-full pl-8 pr-7 py-2 text-xs font-semibold border rounded-xl bg-slate-50 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 outline-none"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                  {selectorSearch && (
                    <button
                      onClick={() => setSelectorSearch("")}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <select
                    value={selectorJenjang}
                    onChange={(e) => setSelectorJenjang(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="Semua">Semua Jenjang</option>
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA">SMA</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={selectorMapel}
                    onChange={(e) => setSelectorMapel(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="Semua">Semua Mapel</option>
                    {mapelFilterOptions.filter(m => m !== "Semua").map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <select
                    value={selectorKelas}
                    onChange={(e) => setSelectorKelas(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="Semua">Semua Kelas</option>
                    {kelasFilterOptions.filter(k => k !== "Semua").map(k => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Modal Body: Cards Grid */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3 min-h-[300px]">
              {selectorFilteredBooks.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto">
                    <Search className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                    Tidak ditemukan materi atau game yang cocok
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Coba sesuaikan kata kunci pencarian atau reset filter untuk melihat koleksi lengkap.
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectorFilterOrigin("Semua");
                        setSelectorSearch("");
                        setSelectorJenjang("Semua");
                        setSelectorMapel("Semua");
                        setSelectorKelas("Semua");
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                    >
                      Reset Filter
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSelectorModalOpen(false);
                        setActiveTab("generator");
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 transition cursor-pointer flex items-center space-x-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Buat Baru dengan AI</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {selectorFilteredBooks.map((b) => {
                    const isCurrent = b.id === selectedBookId;
                    return (
                      <div
                        key={b.id}
                        className={`rounded-2xl p-4 border transition-all flex flex-col justify-between space-y-3 ${
                          isCurrent
                            ? "border-amber-400 dark:border-amber-500 bg-amber-50/40 dark:bg-amber-950/20 shadow-sm ring-2 ring-amber-400/20"
                            : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="space-y-2">
                          {/* Top Badges */}
                          <div className="flex items-center justify-between gap-1 flex-wrap">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">
                                {b.mapel}
                              </span>
                              <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                {b.kelas}
                              </span>
                            </div>

                            {b.isAIGenerated ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 flex items-center space-x-1 shadow-xs">
                                <Sparkles className="w-2.5 h-2.5" />
                                <span>AI ({b.createdAt || "Baru"})</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                Kurikulum
                              </span>
                            )}
                          </div>

                          {/* Judul Bab */}
                          <h4 className="text-xs font-black text-slate-900 dark:text-white line-clamp-2 leading-snug">
                            {b.nomorBab}: {b.judulBab.replace(/^Bab\s*\d+:\s*/i, "")}
                          </h4>

                          {/* Deskripsi */}
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {b.deskripsi}
                          </p>

                          {/* Prompt Used Pill if AI */}
                          {b.isAIGenerated && b.promptUsed && (
                            <div className="p-2 rounded-xl bg-amber-100/60 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[10px] text-amber-900 dark:text-amber-200 leading-snug line-clamp-2">
                              <span className="font-bold">💡 Prompt: </span>
                              <span>"{b.promptUsed}"</span>
                            </div>
                          )}
                        </div>

                        {/* Card Action Buttons */}
                        <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 flex-1">
                            <button
                              type="button"
                              onClick={() => handleSelectBook(b.id)}
                              className="flex-1 py-1.5 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center space-x-1 transition shadow-xs cursor-pointer"
                              title="Buka Materi Pembelajaran Lengkap"
                            >
                              <BookOpen className="w-3 h-3" />
                              <span>Materi</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSelectGame(b.id)}
                              className="flex-1 py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs flex items-center justify-center space-x-1 transition shadow-xs cursor-pointer"
                              title="Mainkan Game Interaktif Bab Ini"
                            >
                              <Gamepad2 className="w-3 h-3" />
                              <span>Main Game</span>
                            </button>
                          </div>

                          {b.isAIGenerated && (
                            <button
                              type="button"
                              onClick={(e) => handleDeleteAiBook(b.id, b.judulBab, e)}
                              className="p-1.5 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/50 transition cursor-pointer"
                              title="Hapus materi buku & game buatan AI ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0 text-xs">
              <div className="text-slate-500 flex items-center space-x-2">
                <span>
                  Menampilkan <strong className="text-slate-800 dark:text-slate-200">{selectorFilteredBooks.length}</strong> materi/game
                </span>
                <span>•</span>
                <span className="text-amber-600 dark:text-amber-400 font-bold">
                  {aiBooksCount} dibuat AI
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsSelectorModalOpen(false);
                    setActiveTab("generator");
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 font-bold transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Rancang Materi/Game Baru</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsSelectorModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold transition cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal: Perbesar Gambar Ilustrasi Pembelajaran */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden max-w-3xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 cursor-default p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
                  <Palette className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {previewImage.title}
                  </h3>
                  <span className="text-[11px] text-slate-500">Pratinjau Gambar Edukatif Pembelajaran SD</span>
                </div>
              </div>
              <button
                onClick={() => setPreviewImage(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden max-h-[65vh] bg-slate-950 flex items-center justify-center border border-slate-800">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[65vh] w-auto object-contain rounded-xl"
              />
            </div>

            <div className="flex justify-between items-center pt-2 text-xs text-slate-500">
              <span className="text-amber-600 dark:text-amber-400 font-bold">
                ⭐ Gambar Resolusi Jernih Khusus SD
              </span>
              <button
                onClick={() => setPreviewImage(null)}
                className="px-5 py-2 bg-slate-900 text-white font-bold rounded-xl cursor-pointer hover:bg-slate-800 transition"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Player: Video Edukasi & Animasi Pembelajaran */}
      {activeVideoModal && (
        <div
          onClick={() => setActiveVideoModal(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden max-w-4xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 cursor-default p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center font-black shadow-md">
                  <Play className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {activeVideoModal.title}
                  </h3>
                  <span className="text-[11px] text-blue-600 dark:text-blue-400 font-bold">
                    🎬 Video Pembelajaran Animasi Jenjang SD (Kurikulum Merdeka)
                  </span>
                </div>
              </div>
              <button
                onClick={() => setActiveVideoModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-xl border border-slate-800">
              <iframe
                src={activeVideoModal.url}
                title={activeVideoModal.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            <div className="flex justify-between items-center pt-1 text-xs text-slate-500">
              <span>Materi visual ramah anak untuk kemudahan memahami konsep</span>
              <button
                onClick={() => setActiveVideoModal(null)}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl cursor-pointer transition shadow"
              >
                Tutup Video
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Target icon mini component
const TargetIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);
