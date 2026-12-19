import React, { useMemo } from "react";
import {
  Users,
  School,
  BookOpen,
  ClipboardCheck,
  Wand2,
  Calendar,
  Star,
  TrendingUp,
  QrCode,
  GraduationCap,
  BookMarked,
  HeartHandshake,
  Bot,
  FileText,
  Settings,
  ArrowRight,
  Sparkles,
  LayoutGrid,
  IdCard,
  Contact,
  CheckCircle2,
  ShieldAlert,
  PiggyBank,
  Utensils,
  UserCheck,
  FileSpreadsheet,
  Armchair
} from "lucide-react";
import { Siswa, Mapel, LogAbsensi, DataNilai, Jadwal, UserAccount, Pengaturan } from "../types";
import teacherKidsBgImage from "../assets/images/teacher_kids_bg_1791854882172.jpg";

interface DashboardViewProps {
  siswaList: Siswa[];
  mapelList: Mapel[];
  absensiList: LogAbsensi[];
  nilaiList: DataNilai[];
  jadwalList: Jadwal[];
  currentUser?: UserAccount | null;
  assignedKelas?: string[];
  onNavigate: (tab: string) => void;
  config?: Pengaturan;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  siswaList,
  mapelList,
  absensiList,
  nilaiList,
  jadwalList,
  currentUser,
  assignedKelas: assignedKelasProp,
  onNavigate,
  config
}) => {
  // Stat calculations
  const isGuru = currentUser?.role === "guru";
  const effectiveAssignedKelas = assignedKelasProp && assignedKelasProp.length > 0
    ? assignedKelasProp
    : (currentUser?.assignedKelas || []);

  const totalSiswa = siswaList.length;

  // Exact gender synchronization: female vs male
  const femaleCount = useMemo(() => {
    return siswaList.filter((s) => {
      const jk = (s.jenisKelamin || "").toLowerCase().trim();
      return jk === "perempuan" || jk === "p" || jk === "wanita" || jk === "female" || jk === "f";
    }).length;
  }, [siswaList]);

  const maleCount = useMemo(() => {
    return siswaList.filter((s) => {
      const jk = (s.jenisKelamin || "").toLowerCase().trim();
      return (
        jk === "laki-laki" ||
        jk === "l" ||
        jk === "laki" ||
        jk === "pria" ||
        jk === "male" ||
        jk === "m" ||
        (!["perempuan", "p", "wanita", "female", "f"].includes(jk))
      );
    }).length;
  }, [siswaList]);

  const malePct = totalSiswa > 0 ? Math.round((maleCount / totalSiswa) * 100) : 0;
  const femalePct = totalSiswa > 0 ? (100 - malePct) : 0;

  // Breakdown per class to guarantee 100% synchronicity and auditability
  const classBreakdown = useMemo(() => {
    const map = new Map<string, { total: number; l: number; p: number }>();
    siswaList.forEach((s) => {
      const k = s.kelas || "Tanpa Kelas";
      const jk = (s.jenisKelamin || "").toLowerCase().trim();
      const isFemale = jk === "perempuan" || jk === "p" || jk === "wanita" || jk === "female" || jk === "f";
      const current = map.get(k) || { total: 0, l: 0, p: 0 };
      current.total += 1;
      if (isFemale) {
        current.p += 1;
      } else {
        current.l += 1;
      }
      map.set(k, current);
    });
    return Array.from(map.entries())
      .map(([kelas, counts]) => ({ kelas, ...counts }))
      .sort((a, b) => a.kelas.localeCompare(b.kelas, "id", { numeric: true }));
  }, [siswaList]);

  const kelasSet = new Set(siswaList.map((s) => s.kelas).filter(Boolean));
  const totalKelas = kelasSet.size;
  const totalMapel = mapelList.length;

  // Today's attendance percentage
  const todayStr = new Date().toISOString().split("T")[0];
  const todayAbsensi = absensiList.filter((a) => a.waktu === todayStr || a.tanggal === todayStr);
  let attendancePercentage = 0;
  if (todayAbsensi.length > 0) {
    const hadirCount = todayAbsensi.filter((a) => a.status === "Hadir").length;
    attendancePercentage = Math.round((hadirCount / todayAbsensi.length) * 100);
  }

  // Calculate 7-day attendance trend
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split("T")[0];
  });

  const attendanceTrend = last7Days.map((date) => {
    const dayRecords = absensiList.filter((a) => a.waktu === date || a.tanggal === date);
    if (dayRecords.length === 0) return { date: date.slice(5), pct: 0 };
    const hadir = dayRecords.filter((a) => a.status === "Hadir").length;
    return {
      date: date.slice(5),
      pct: Math.round((hadir / dayRecords.length) * 100)
    };
  });

  // Calculate Average Grade per Mapel
  const subjectAverages = mapelList.map((m) => {
    const grades = nilaiList.filter((n) => n.mapel === m.namaMapel && n.nilai !== "" && typeof n.nilai === "number");
    if (grades.length === 0) return { name: m.namaMapel, avg: 0, count: 0 };
    const sum = grades.reduce((acc, curr) => acc + (curr.nilai as number), 0);
    return {
      name: m.namaMapel,
      avg: Math.round(sum / grades.length),
      count: grades.length
    };
  });

  // Full Menu Cards List matching all sidebar destinations
  const menuCards = [
    {
      id: "siswa",
      title: "Kelola Master Siswa",
      desc: "Olah data seluruh siswa, NISN, import Excel, edit & hapus data.",
      icon: Users,
      badge: "Master Data",
      color: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border-blue-200"
    },
    {
      id: "biodata",
      title: isGuru ? "Biodata Siswa Terampu" : "Biodata Lengkap Siswa",
      desc: isGuru ? "Lihat dan perbarui identitas profil siswa kelas terampu." : "Rekap data identitas, NIK, alamat & orang tua seluruh siswa.",
      icon: Contact,
      badge: "Biodata",
      color: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400 border-sky-200"
    },
    {
      id: "kartu",
      title: "Cetak Kartu Peserta & QR Code",
      desc: "Cetak kartu tanda peserta / kartu pelajar resmi ber-QR Code presensi & link login portal.",
      icon: IdCard,
      badge: "Cetak Kartu",
      color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200"
    },
    {
      id: "tempat_duduk",
      title: "Tempat Duduk Siswa",
      desc: isGuru
        ? "Atur dan lihat denah posisi tempat duduk siswa untuk kelas yang Anda ampu."
        : "Atur tata letak meja, rolling tempat duduk, dan cetak denah siswa semua kelas.",
      icon: Armchair,
      badge: "Denah Kelas",
      color: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border-blue-200"
    },
    {
      id: "mapel",
      title: "Kelola Mata Pelajaran",
      desc: "Atur daftar mapel, semester, dan alokasi jam mengajar harian.",
      icon: BookOpen,
      badge: "Kurikulum",
      color: "bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 border-purple-200"
    },
    {
      id: "jadwal",
      title: "Jadwal Mengajar",
      desc: "Kelola jadwal tatap muka kelas, jam pelajaran, dan ruang kelas.",
      icon: Calendar,
      badge: "Jadwal",
      color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 border-indigo-200"
    },
    {
      id: "absensi",
      title: "Scan & Input Absensi",
      desc: "Pencatatan presensi harian manual & scan QR Code kamera otomatis.",
      icon: ClipboardCheck,
      badge: "Presensi Siswa",
      color: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border-amber-200"
    },
    {
      id: "absensi_guru",
      title: isGuru ? "Lihat Absensi Guru" : "Presensi & Absensi Guru",
      desc: isGuru
        ? "Lihat rekapitulasi kehadiran dewan guru & daftar nama guru (Mode Lihat Saja)."
        : "Pencatatan kehadiran guru harian, rekapitulasi bulanan & kelola nama guru.",
      icon: UserCheck,
      badge: isGuru ? "Lihat Saja" : "Presensi Guru",
      color: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border-blue-200"
    },
    {
      id: "penilaian",
      title: "Input Penilaian & Leger",
      desc: "Rekap nilai harian, UTS, UAS, kalkulasi otomatis & leger siswa.",
      icon: GraduationCap,
      badge: "Nilai & Rapor",
      color: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border-rose-200"
    },
    {
      id: "tabungan",
      title: "Tabungan Siswa",
      desc: "Catat setoran & penarikan tabungan siswa serta mutasi saldo kas kelas.",
      icon: PiggyBank,
      badge: "Kas Siswa",
      color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200"
    },
    {
      id: "tabungan_guru",
      title: "Tabungan Guru & Karyawan",
      desc: "Kelola simpanan & penarikan dana seluruh guru, tersinkron real-time antar akun.",
      icon: PiggyBank,
      badge: "Kas Guru",
      color: "bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400 border-teal-200"
    },
    {
      id: "kas_sekolah",
      title: "Kas & Operasional MBG",
      desc: "Pencatatan kas pemasukan, pengeluaran & operasional program Makan Bergizi Gratis (MBG).",
      icon: Utensils,
      badge: "Program MBG",
      color: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border-amber-200"
    },
    {
      id: "agenda",
      title: "Agenda Mengajar Guru",
      desc: "Jurnal harian KBM, keterlaksanaan materi & catatan kehadiran.",
      icon: BookMarked,
      badge: "Jurnal KBM",
      color: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400 border-cyan-200"
    },
    {
      id: "bimbingan",
      title: "Bimbingan Guru Wali",
      desc: "Pencatatan konseling, apresiasi siswa & tindak lanjut orang tua.",
      icon: HeartHandshake,
      badge: "Guru Wali",
      color: "bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400 border-pink-200"
    },
    {
      id: "administrasi_guru",
      title: "Administrasi Guru AI Lengkap",
      desc: "6 Dokumen Kurikulum Merdeka, Modul Deep Learning, Asesmen Sumatif & 10 Dokumen KBC-PPRA.",
      icon: BookMarked,
      badge: "Administrasi Guru",
      color: "bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200"
    },
    {
      id: "modulai",
      title: "Modul Ajar Deep Learning AI",
      desc: "Mindful, Meaningful & Joyful Learning khusus untuk 1 Tujuan Pembelajaran Spesifik.",
      icon: Wand2,
      badge: "Deep Learning",
      color: "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300"
    },
    {
      id: "perangkat_kbc",
      title: "Perangkat Ajar KBC (10 Dokumen)",
      desc: "Paket lengkap ACP s.d. Rubrik Sumatif Qudwah terintegrasi Panca Cinta & 10 Nilai PPRA.",
      icon: HeartHandshake,
      badge: "KBC & PPRA",
      color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200"
    },
    {
      id: "asistenai",
      title: "Asisten Chatbot Guru AI",
      desc: "Konsultan pedagogi AI, pembuat soal HOTS, & draf narasi rapor.",
      icon: Bot,
      badge: "Asisten AI",
      color: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400 border-violet-200"
    },
    {
      id: "daftar1",
      title: "DAFTAR 1 (Laporan Bulanan)",
      desc: "Format resmi Laporan Keadaan Sekolah, Murid, Sarpras & Data Guru (25 Kolom) khusus Admin.",
      icon: FileSpreadsheet,
      badge: "Khusus Admin",
      color: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200"
    },
    {
      id: "laporan",
      title: "Pusat Laporan PDF",
      desc: "Cetak rekapitulasi presensi, leger nilai & jurnal resmi ke PDF.",
      icon: FileText,
      badge: "Cetak Dokumen",
      color: "bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400 border-teal-200"
    },
    {
      id: "pengaturan",
      title: isGuru ? "Profil Guru Pengampu" : "Pengaturan & Profil",
      desc: isGuru ? "Kelola identitas guru, NIP pengampu, dan kata sandi akun." : "Kelola profil guru, NIP, instansi sekolah, & gambar tanda tangan.",
      icon: Settings,
      badge: isGuru ? "Profil Saya" : "Profil & Sekolah",
      color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300"
    }
  ];

  // Filter menu cards based on user role:
  // For teacher accounts ('guru'), keep "kartu" (Cetak Kartu Peserta) so teachers have quick access to student cards!
  const visibleMenuCards = menuCards.filter((item) => {
    if (isGuru) {
      if (item.id === "siswa" || item.id === "mapel" || item.id === "daftar1") {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6 max-w-2xl mx-auto w-full select-none">
      {/* Hero Welcome Banner Bertema Animasi Guru & Anak-Anak SD */}
      <div className="relative overflow-hidden rounded-3xl border border-white/60 dark:border-slate-700/80 shadow-xl bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 text-white min-h-[175px] sm:min-h-[195px] flex items-center p-5 sm:p-7">
        {/* Animated Teacher & Kids Background Image Layer */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-overlay pointer-events-none transform scale-105 transition-transform duration-1000 hover:scale-100"
          style={{ backgroundImage: `url(${teacherKidsBgImage})` }}
        />
        
        {/* Soft Depth & Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-blue-950/92 via-indigo-950/75 to-transparent pointer-events-none" />

        {/* Ambient Decorative Glows */}
        <div className="absolute -right-8 -bottom-8 w-48 h-48 rounded-full bg-sky-400/20 blur-2xl pointer-events-none" />
        <div className="absolute right-1/3 -top-8 w-36 h-36 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />

        {/* Content Details */}
        <div className="relative z-10 max-w-md sm:max-w-lg space-y-2.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-black border border-white/30 text-sky-100 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
            <span>Portal Administrasi {config?.Nama_Sekolah || "SDN 1 Sinarancang"}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-md">
            Selamat Datang, {currentUser?.nama || "Bapak / Ibu Guru"}!
          </h2>

          <p className="text-xs sm:text-sm text-sky-100 font-medium leading-relaxed drop-shadow-xs">
            {isGuru 
              ? `Semangat membimbing siswa kelas ${effectiveAssignedKelas.join(", ") || "terampu"}. Mari bersama mencetak generasi berkarakter, cerdas, dan berakhlak mulia!`
              : "Kelola data akademik, presensi, kurikulum, dan perangkat ajar terintegrasi dengan mudah & transparan."}
          </p>

          <div className="pt-1.5 flex flex-wrap items-center gap-2">
            <button
              onClick={() => onNavigate("absensi")}
              className="px-3.5 py-1.5 rounded-xl bg-white text-blue-900 font-bold text-xs shadow-md hover:bg-sky-50 transition-all active:scale-95 flex items-center space-x-1.5 cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Input Presensi</span>
            </button>
            <button
              onClick={() => onNavigate("penilaian")}
              className="px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold text-xs border border-white/30 transition-all active:scale-95 flex items-center space-x-1.5 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
              <span>Rekap Nilai</span>
            </button>
            <button
              onClick={() => onNavigate("asistenguru")}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95 flex items-center space-x-1.5 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Asisten AI</span>
            </button>
          </div>
        </div>

        {/* Thumbnail Preview Badge of the Cartoon Teacher & Kids */}
        <div className="hidden sm:block absolute right-4 bottom-3 z-10 pointer-events-none">
          <div className="w-36 h-26 sm:w-44 sm:h-30 rounded-2xl overflow-hidden border-2 border-white/70 shadow-2xl backdrop-blur-xs transform rotate-2 hover:rotate-0 transition-transform duration-300">
            <img 
              src={teacherKidsBgImage} 
              alt="Guru dan Murid SD Animasi" 
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {/* Total Siswa */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Siswa</p>
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                  isGuru ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                }`}>
                  {isGuru ? `Kelas ${effectiveAssignedKelas.join(", ") || "Terampu"}` : "Semua Kelas"}
                </span>
              </div>
              <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">{totalSiswa}</h3>
            </div>
          </div>
        </div>

        {/* Siswa Laki-Laki */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 rounded-2xl flex items-center justify-center shrink-0 font-black text-lg">
              L
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Siswa Laki-laki</p>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                  {malePct}%
                </span>
              </div>
              <h3 className="text-2xl font-black text-sky-600 dark:text-sky-400 mt-0.5">{maleCount}</h3>
            </div>
          </div>
        </div>

        {/* Siswa Perempuan */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 bg-pink-50 dark:bg-pink-950/50 text-pink-600 dark:text-pink-400 rounded-2xl flex items-center justify-center shrink-0 font-black text-lg">
              P
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Siswa Perempuan</p>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300">
                  {femalePct}%
                </span>
              </div>
              <h3 className="text-2xl font-black text-pink-600 dark:text-pink-400 mt-0.5">{femaleCount}</h3>
            </div>
          </div>
        </div>

        {/* Total Kelas */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex items-center space-x-4">
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center shrink-0">
            <School className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Kelas</p>
            <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">{totalKelas}</h3>
          </div>
        </div>

        {/* Total Mapel */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex items-center space-x-4">
          <div className="w-12 h-12 bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mata Pelajaran</p>
            <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">{totalMapel}</h3>
          </div>
        </div>

        {/* Kehadiran */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex items-center space-x-4">
          <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Hadir Hari Ini</p>
            <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">{attendancePercentage}%</h3>
          </div>
        </div>
      </div>

      {/* Widget Sinkronisasi Jumlah Siswa Laki-Laki & Perempuan */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 dark:border-slate-800 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-white flex items-center gap-1.5">
                <span>Sinkronisasi Data Siswa &amp; Rasio Gender</span>
                <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  100% Sinkron
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isGuru 
                  ? `Data siswa sinkron untuk Kelas ${effectiveAssignedKelas.join(", ") || "Terampu"} (${totalSiswa} Siswa Terdata)`
                  : `Data seluruh siswa (${totalSiswa} siswa) sinkron otomatis dengan Database Master Siswa.`}
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate(isGuru ? "biodata" : "siswa")}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center space-x-1 self-start sm:self-auto cursor-pointer"
          >
            <span>{isGuru ? "Lihat Biodata Siswa" : "Buka Master Siswa"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Visual Progress Ratio Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" />
              Laki-laki: {maleCount} Siswa ({malePct}%)
            </span>
            <span className="text-pink-600 dark:text-pink-400 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500 inline-block" />
              Perempuan: {femaleCount} Siswa ({femalePct}%)
            </span>
          </div>

          <div className="w-full h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden flex shadow-inner">
            <div
              style={{ width: `${totalSiswa > 0 ? (maleCount / totalSiswa) * 100 : 50}%` }}
              className="bg-gradient-to-r from-sky-400 to-sky-600 h-full transition-all duration-500"
              title={`Laki-laki: ${maleCount} siswa`}
            />
            <div
              style={{ width: `${totalSiswa > 0 ? (femaleCount / totalSiswa) * 100 : 50}%` }}
              className="bg-gradient-to-r from-pink-400 to-pink-600 h-full transition-all duration-500"
              title={`Perempuan: ${femaleCount} siswa`}
            />
          </div>
        </div>

        {/* Per-Class Breakdown Pills */}
        {classBreakdown.length > 0 && (
          <div className="pt-1 border-t border-slate-100 dark:border-slate-700/60 mt-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Rincian Siswa Per Rombel / Kelas (L/P):
            </p>
            <div className="flex flex-wrap gap-2">
              {classBreakdown.map((item) => (
                <div
                  key={item.kelas}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center space-x-2 text-xs"
                >
                  <span className="font-extrabold text-slate-800 dark:text-white">
                    Kelas {item.kelas}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600">|</span>
                  <span className="text-sky-600 dark:text-sky-400 font-bold text-[11px]">
                    {item.l} L
                  </span>
                  <span className="text-pink-600 dark:text-pink-400 font-bold text-[11px]">
                    {item.p} P
                  </span>
                  <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                    {item.total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick Action Banner */}
      <div className="bg-gradient-to-r from-blue-800 via-indigo-800 to-purple-900 rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-col items-start justify-between gap-4 sm:gap-5 border border-blue-700/50">
        <div className="space-y-2.5">
          <div className="flex items-center space-x-2">
            <span className="bg-amber-400 text-slate-950 text-[10px] sm:text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
              Deep Learning AI Pro
            </span>
            <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          </div>
          <h2 className="text-lg sm:text-xl lg:text-2xl font-black leading-snug">Buat Modul Ajar Deep Learning Otomatis</h2>
          <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
            Susun modul pembelajaran Kurikulum Merdeka lengkap dengan skenario kegiatan per pertemuan (hingga 5 pertemuan), tabel diagnostik, rubrik asesmen, dan LKPD interaktif siap cetak.
          </p>
        </div>
        <button
          onClick={() => onNavigate("modulai")}
          className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-slate-950 px-6 py-3 rounded-2xl text-xs sm:text-sm font-extrabold shadow-md transition-transform active:scale-95 flex items-center justify-center space-x-2 shrink-0 cursor-pointer"
        >
          <Wand2 className="w-4 h-4" />
          <span>Buka Modul Ajar AI</span>
        </button>
      </div>

      {/* ALL SIDEBAR MENUS IN DASHBOARD GRID - Single Column for Mobile */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <LayoutGrid className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="font-extrabold text-sm sm:text-base text-slate-800 dark:text-white tracking-tight">
              Akses Cepat Modul & Menu Administrasi Guru
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">{visibleMenuCards.length} Menu Lengkap</span>
        </div>

        {/* Banner Akses Cepat Cetak Kartu Peserta */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-700 rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 border border-emerald-500/40">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white shrink-0 shadow-inner">
              <IdCard className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded-md">
                  Akses Cepat Guru
                </span>
                <span className="text-xs text-emerald-100 font-semibold">Cetak Kartu Ujian / Pelajar</span>
              </div>
              <h4 className="text-base sm:text-lg font-black text-white mt-0.5">
                Cetak Kartu Peserta &amp; QR Code
              </h4>
              <p className="text-xs text-emerald-100 line-clamp-1">
                {isGuru 
                  ? `Cetak kartu tanda peserta siswa Kelas ${effectiveAssignedKelas.join(", ") || "Terampu"} dengan QR Code & link login portal.`
                  : "Cetak kartu tanda peserta & kartu pelajar resmi format Portrait 3 deret A4."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("kartu")}
            className="px-4 py-2.5 bg-white text-emerald-900 hover:bg-emerald-50 active:scale-95 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 shrink-0 cursor-pointer"
          >
            <IdCard className="w-4 h-4 text-emerald-700" />
            <span>Cetak Kartu Peserta &rarr;</span>
          </button>
        </div>

        {/* Quick Toolbar Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("kartu")}
            className="flex items-center space-x-2.5 p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 transition-all active:scale-95 text-left cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              <IdCard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-black block truncate">Cetak Kartu</span>
              <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 block truncate">Kartu Peserta QR</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("absensi")}
            className="flex items-center space-x-2.5 p-3 rounded-xl bg-blue-50 hover:bg-blue-100/80 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800/60 text-blue-800 dark:text-blue-300 transition-all active:scale-95 text-left cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              <ClipboardCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-black block truncate">Presensi Siswa</span>
              <span className="text-[10px] text-blue-600/80 dark:text-blue-400/80 block truncate">Scan & Input</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("penilaian")}
            className="flex items-center space-x-2.5 p-3 rounded-xl bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 transition-all active:scale-95 text-left cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-black block truncate">Nilai & Leger</span>
              <span className="text-[10px] text-rose-600/80 dark:text-rose-400/80 block truncate">Formatif & Sumatif</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("modulai")}
            className="flex items-center space-x-2.5 p-3 rounded-xl bg-purple-50 hover:bg-purple-100/80 dark:bg-purple-950/40 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-800/60 text-purple-800 dark:text-purple-300 transition-all active:scale-95 text-left cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              <Wand2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-black block truncate">Modul Ajar AI</span>
              <span className="text-[10px] text-purple-600/80 dark:text-purple-400/80 block truncate">Kurikulum Merdeka</span>
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {visibleMenuCards.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="group bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 p-4 sm:p-5 rounded-2xl shadow-xs hover:shadow-md border border-slate-200 dark:border-slate-800 transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-3.5 active:scale-[0.99]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                      {item.badge}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-slate-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center text-xs font-extrabold text-blue-600 dark:text-blue-400 group-hover:translate-x-1 transition-transform pt-1">
                  <span>Buka Fitur</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Visual Charts Section - Single Column Mobile Stack */}
      <div className="grid grid-cols-1 gap-4">
        {/* Attendance Trend Chart */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Tren Kehadiran (7 Hari Terakhir)</h3>
              <p className="text-xs text-slate-500">Persentase kehadiran siswa harian</p>
            </div>
            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>

          <div className="h-44 flex items-end justify-between gap-2 pt-6 pb-2 px-1 border-b border-slate-200 dark:border-slate-700">
            {attendanceTrend.map((item, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 group-hover:text-blue-600">
                  {item.pct}%
                </span>
                <div className="w-full bg-slate-100 dark:bg-slate-700/50 rounded-t-lg h-28 flex items-end overflow-hidden p-1">
                  <div
                    className="w-full bg-blue-600 rounded-t-md transition-all duration-500 group-hover:bg-indigo-600"
                    style={{ height: `${Math.max(item.pct, 5)}%` }}
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-500 truncate max-w-full">
                  {item.date}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Subject Average Chart */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Rata-rata Nilai per Mata Pelajaran</h3>
              <p className="text-xs text-slate-500">Nilai akumulasi akademik kelas</p>
            </div>
            <Star className="w-5 h-5 text-amber-500" />
          </div>

          <div className="space-y-3 max-h-48 overflow-y-auto custom-scrollbar pr-1">
            {subjectAverages.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">Belum ada data nilai mata pelajaran.</p>
            ) : (
              subjectAverages.map((sub, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700 dark:text-slate-300">{sub.name}</span>
                    <span className="text-blue-600 dark:text-blue-400 font-bold">{sub.avg} / 100</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-400 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(sub.avg, 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Teaching Schedule Preview */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="font-bold text-slate-800 dark:text-white text-sm">Jadwal Mengajar Terdaftar</h3>
          </div>
          <button
            onClick={() => onNavigate("jadwal")}
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            Lihat Semua &rarr;
          </button>
        </div>

        {jadwalList.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">Belum ada jadwal mengajar yang ditambahkan.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            {jadwalList.slice(0, 3).map((j) => (
              <div
                key={j.id}
                className="p-3 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1"
              >
                <div className="flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400">
                  <span>{j.hari}</span>
                  <span className="text-[10px] bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded-md">
                    {j.jam}
                  </span>
                </div>
                <p className="font-extrabold text-sm text-slate-800 dark:text-white truncate">{j.mapel}</p>
                <p className="text-xs text-slate-500">Kelas: {j.kelas}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
