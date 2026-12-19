import React, { useState, useEffect, useMemo } from "react";
import { 
  PieChart, 
  GraduationCap, 
  Sparkles, 
  Printer,
  Clock, 
  ClipboardCheck, 
  Star, 
  Calendar, 
  HeartHandshake, 
  PiggyBank,
  Download, 
  FileCheck, 
  Wand2, 
  Bot, 
  Globe, 
  Settings,
  ChevronRight,
  X,
  SlidersHorizontal,
  Users,
  Coins,
  Building,
  Utensils,
  BookOpen,
  Presentation,
  PenTool,
  IdCard,
  Palette,
  UserCheck,
  FolderKanban,
  ClipboardList,
  Heart,
  FileSpreadsheet,
  Armchair
} from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { DashboardView } from "./components/DashboardView";
import { KelolaSiswaView } from "./components/KelolaSiswaView";
import { BiodataSiswaView } from "./components/BiodataSiswaView";
import { CetakKartuQRView } from "./components/CetakKartuQRView";
import { KelolaMapelView } from "./components/KelolaMapelView";
import { JadwalMengajarView } from "./components/JadwalMengajarView";
import { InputAbsensiView } from "./components/InputAbsensiView";
import { InputAbsensiGuruView } from "./components/InputAbsensiGuruView";
import { InputPenilaianView } from "./components/InputPenilaianView";
import { TabunganSiswaView } from "./components/TabunganSiswaView";
import { TabunganGuruView } from "./components/TabunganGuruView";
import { KasSekolahView } from "./components/KasSekolahView";
import { InfaqView } from "./components/InfaqView";
import { AgendaMengajarView } from "./components/AgendaMengajarView";
import { BimbinganWaliView } from "./components/BimbinganWaliView";
import { DownloadPerangkatAjarView } from "./components/DownloadPerangkatAjarView";
import { PptPresentasiAIView } from "./components/PptPresentasiAIView";
import { AdministrasiGuruHubView } from "./components/AdministrasiGuruHubView";
import { BukuPelajaranAIView } from "./components/BukuPelajaranAIView";
import { AsistenGuruAIView } from "./components/AsistenGuruAIView";
import { GeneratorLkpdAIView } from "./components/GeneratorLkpdAIView";
import { GeneratorAILainnyaView } from "./components/GeneratorAILainnyaView";
import { PusatLaporanView } from "./components/PusatLaporanView";
import { PengaturanView } from "./components/PengaturanView";
import { PengaturanKelasView } from "./components/PengaturanKelasView";
import { ResetDatabaseView } from "./components/ResetDatabaseView";
import { LoginView } from "./components/LoginView";
import { WaliMuridView } from "./components/WaliMuridView";
import { KritikSaranAdminView } from "./components/KritikSaranAdminView";
import { Daftar1View } from "./components/Daftar1View";
import { TempatDudukSiswaView } from "./components/TempatDudukSiswaView";

import { 
  subscribeCollection, 
  subscribePengaturan, 
  batchSaveDocuments, 
  savePengaturan,
  COLLECTIONS 
} from "./lib/firebase";

import { 
  Siswa, 
  Tabungan,
  TabunganGuru,
  KasSekolah,
  InfaqRecord,
  Mapel, 
  Jadwal, 
  LogAbsensi, 
  DataNilai, 
  JurnalAgenda, 
  SiswaBimbingan, 
  BimbinganWali, 
  Pengaturan,
  UserAccount,
  PengaturanKelas,
  KritikSaran,
  UserThemeConfig,
  Guru,
  LogAbsensiGuru,
  Daftar1Record,
  DenahTempatDuduk
} from "./types";
import { getUserTheme, DEFAULT_THEME, applyThemeToDOM } from "./data/themePresets";

const DEFAULT_CONFIG: Pengaturan = {
  Nama_Guru: "Drs. Yefri Haryanto, M.Pd.",
  NIP_Guru: "19850312 201001 1 008",
  Pemerintah: "PEMERINTAH KABUPATEN CIREBON",
  Nama_Sekolah: "SDN 1 SINARANCANG",
  Alamat_Sekolah: "Jalan Sinarancang, Kec. Mundu, Kab. Cirebon",
  Nama_Kepsek: "Hamdani, S.Pd., M.Si.",
  NIP_Kepsek: "19780514 200212 1 003",
  Tempat_Tanda_Tangan: "Cirebon",
  Logo_Kiri: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
  Logo_Kanan: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
  Logo_Sekolah: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU"
};

// Sub-Menu Categories Definitions for Mobile Navigation
const AKADEMIK_ITEMS = [
  { id: "kartu", label: "Cetak Kartu Peserta", icon: IdCard, desc: "Cetak kartu tanda peserta & QR Code", badge: "QR" },
  { id: "jadwal", label: "Jadwal Mengajar", icon: Clock, desc: "Kelola & cetak jadwal pelajaran" },
  { id: "absensi", label: "Input Absensi", icon: ClipboardCheck, desc: "Pencatatan kehadiran harian siswa" },
  { id: "absensi_guru", label: "Absensi Guru", icon: UserCheck, desc: "Pencatatan presensi harian & rekap guru" },
  { id: "penilaian", label: "Input Penilaian", icon: Star, desc: "Rekap & input nilai formatif/sumatif" },
  { id: "tabungan", label: "Tabungan Siswa", icon: PiggyBank, desc: "Pencatatan tabungan & saldo siswa" },
  { id: "tabungan_guru", label: "Tabungan Guru", icon: PiggyBank, desc: "Tabungan khusus guru & laporan bulanan" },
  { id: "kas_sekolah", label: "MBG", icon: Utensils, desc: "Pencatatan kas operasional Makan Bergizi Gratis (MBG)" },
  { id: "infaq", label: "Infaq Sekolah", icon: Coins, desc: "Pencatatan & rekap infaq per kelas" },
  { id: "agenda", label: "Agenda Mengajar", icon: Calendar, desc: "Jurnal kegiatan belajar harian guru" },
  { id: "bimbingan", label: "Bimbingan Guru Wali", icon: HeartHandshake, desc: "Catatan bimbingan & konseling wali kelas" },
  { id: "downloadperangkat", label: "Download Perangkat Ajar", icon: Download, desc: "Download RPP/Modul Ajar terlengkap" },
];

const AI_TOOLS_ITEMS = [
  { id: "administrasi_guru", label: "Administrasi Guru", icon: FolderKanban, desc: "Hub lengkap Kurikulum Merdeka, Deep Learning, Asesmen & KBC", badge: "Terpadu" },
  { id: "perangkat_ai", label: "Perangkat Ajar AI (6 Dok)", icon: FileCheck, desc: "ADM-CP, TP, ATP, PROTA, PROSEM & KKTP otomatis AI", badge: "6 Dok" },
  { id: "modulai", label: "Modul Ajar Deep Learning", icon: Wand2, desc: "Mindful, Meaningful, Joyful Learning untuk 1 TP Spesifik", badge: "Deep Learning" },
  { id: "asesmen_sumatif", label: "Asesmen Sumatif AI", icon: ClipboardList, desc: "Bank Soal PG/Isian/Uraian HOTS, Kisi-Kisi & Rubrik", badge: "Asesmen" },
  { id: "perangkat_kbc", label: "Perangkat Ajar KBC (10 Dok)", icon: Heart, desc: "10 Dokumen terintegrasi Panca Cinta & 10 Nilai PPRA", badge: "KBC & PPRA" },
  { id: "ppt_ai", label: "Slide Presentasi (PPT) AI", icon: Presentation, desc: "Slide presentasi interaktif siap tayang proyektor & ekspor PPTX", badge: "PPT" },
  { id: "bukupelajaranai", label: "Buku Pelajaran & Game AI", icon: BookOpen, desc: "Buku materi kurikulum terupdate & game edukasi", badge: "Update" },
  { id: "asistenai", label: "Asisten Guru AI", icon: Bot, desc: "Tanya jawab & konsultasi materi mengajar", badge: "Chatbot" },
  { id: "lkpdai", label: "Generator LKPD AI", icon: Sparkles, desc: "Buat Lembar Kerja Peserta Didik interaktif", badge: "LKPD" },
  { id: "ailainnya", label: "Generator AI Lainnya", icon: Globe, desc: "Generator Soal, Silabus, Rubrik Asesmen & Media", badge: "Multi-Tool" },
];

const LAPORAN_ITEMS = [
  { id: "daftar1", label: "DAFTAR 1 (Laporan Bulan)", icon: FileSpreadsheet, desc: "Rekap keadaan sekolah, murid, sarpras & data guru resmi", badge: "Admin" },
  { id: "laporan", label: "Pusat Laporan", icon: Printer, desc: "Cetak Rekap Absensi, Leger & Jurnal PDF" },
  { id: "pengaturan", label: "Pengaturan Profil & Kop", icon: Settings, desc: "Atur data guru, sekolah & kop dokumen" },
  { id: "tema", label: "Warna Tema & Background AI", icon: Palette, desc: "Kustomisasi warna tema & latar belakang AI", badge: "AI" },
  { id: "ttd_cap_kepsek", label: "Upload TTD & Cap Sekolah", icon: PenTool, desc: "Upload tanda tangan kepsek & cap stempel resmi", badge: "Admin" },
];

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return Boolean(localStorage.getItem("edadmin_auth_token"));
  });
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const raw = localStorage.getItem("edadmin_user");
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeCategorySheet, setActiveCategorySheet] = useState<"akademik" | "ai" | "laporan" | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("edadmin_theme") === "dark";
  });
  const [isConnected, setIsConnected] = useState(false);

  // Sync dark class on documentElement and body for Tailwind CSS theme switching
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      document.body.classList.add("dark");
      localStorage.setItem("edadmin_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.body.classList.remove("dark");
      localStorage.setItem("edadmin_theme", "light");
    }
  }, [isDarkMode]);

  // Firestore Data Collections
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [tabunganList, setTabunganList] = useState<Tabungan[]>([]);
  const [tabunganGuruList, setTabunganGuruList] = useState<TabunganGuru[]>([]);
  const [kasSekolahList, setKasSekolahList] = useState<KasSekolah[]>([]);
  const [infaqList, setInfaqList] = useState<InfaqRecord[]>([]);
  const [mapelList, setMapelList] = useState<Mapel[]>([]);
  const [jadwalList, setJadwalList] = useState<Jadwal[]>([]);
  const [absensiList, setAbsensiList] = useState<LogAbsensi[]>([]);
  const [nilaiList, setNilaiList] = useState<DataNilai[]>([]);
  const [agendaList, setAgendaList] = useState<JurnalAgenda[]>([]);
  const [siswaBimbinganList, setSiswaBimbinganList] = useState<SiswaBimbingan[]>([]);
  const [bimbinganList, setBimbinganList] = useState<BimbinganWali[]>([]);
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [pengaturanKelasList, setPengaturanKelasList] = useState<PengaturanKelas[]>([]);
  const [kritikSaranList, setKritikSaranList] = useState<KritikSaran[]>([]);
  const [guruList, setGuruList] = useState<Guru[]>([]);
  const [absensiGuruList, setAbsensiGuruList] = useState<LogAbsensiGuru[]>([]);
  const [daftar1List, setDaftar1List] = useState<Daftar1Record[]>([]);
  const [denahList, setDenahList] = useState<DenahTempatDuduk[]>([]);
  const [config, setConfig] = useState<Pengaturan>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("edadmin_pengaturan_isolated");
        if (cached) {
          return { ...DEFAULT_CONFIG, ...JSON.parse(cached) };
        }
      } catch {
        // ignore
      }
    }
    return DEFAULT_CONFIG;
  });
  const [activePptDeckId, setActivePptDeckId] = useState<string | undefined>(undefined);

  // User-Specific & Global Theme State
  const [currentTheme, setCurrentTheme] = useState<UserThemeConfig>(() => {
    return getUserTheme(currentUser, config);
  });

  // Keep theme synced with the active logged-in user's profile and dark mode
  useEffect(() => {
    const userTheme = getUserTheme(currentUser, config);
    setCurrentTheme(userTheme);
    applyThemeToDOM(userTheme, isDarkMode);
  }, [currentUser?.id, currentUser?.themeConfig?.id, currentUser?.themeConfig?.updatedAt, config?.themeConfig?.id, isDarkMode]);

  const handleUpdateTheme = (newTheme: UserThemeConfig) => {
    setCurrentTheme(newTheme);
    applyThemeToDOM(newTheme, isDarkMode);
    if (currentUser) {
      const updatedUser: UserAccount = {
        ...currentUser,
        themeConfig: newTheme
      };
      setCurrentUser(updatedUser);
      localStorage.setItem("edadmin_user", JSON.stringify(updatedUser));
    }
  };

  // Subscribe to Firebase real-time collections
  useEffect(() => {
    let unsubs: Array<() => void> = [];

    unsubs.push(subscribeCollection<Siswa>(COLLECTIONS.SISWA, (data) => {
      setSiswaList(data);
      setIsConnected(true);
    }));

    unsubs.push(subscribeCollection<Tabungan>(COLLECTIONS.TABUNGAN, (data) => {
      setTabunganList(data);
    }));

    unsubs.push(subscribeCollection<TabunganGuru>(COLLECTIONS.TABUNGAN_GURU, (data) => {
      setTabunganGuruList(data);
    }));

    unsubs.push(subscribeCollection<KasSekolah>(COLLECTIONS.KAS_SEKOLAH, (data) => {
      setKasSekolahList(data);
    }));

    unsubs.push(subscribeCollection<InfaqRecord>(COLLECTIONS.INFAQ, (data) => {
      setInfaqList(data);
    }));

    unsubs.push(subscribeCollection<Mapel>(COLLECTIONS.MAPEL, (data) => {
      setMapelList(data);
    }));

    unsubs.push(subscribeCollection<Jadwal>(COLLECTIONS.JADWAL, (data) => {
      setJadwalList(data);
    }));

    unsubs.push(subscribeCollection<LogAbsensi>(COLLECTIONS.LOG_ABSENSI, (data) => {
      setAbsensiList(data);
    }));

    unsubs.push(subscribeCollection<DataNilai>(COLLECTIONS.DATA_NILAI, (data) => {
      setNilaiList(data);
    }));

    unsubs.push(subscribeCollection<JurnalAgenda>(COLLECTIONS.JURNAL_AGENDA, (data) => {
      setAgendaList(data);
    }));

    unsubs.push(subscribeCollection<SiswaBimbingan>(COLLECTIONS.SISWA_BIMBINGAN, (data) => {
      setSiswaBimbinganList(data);
    }));

    unsubs.push(subscribeCollection<BimbinganWali>(COLLECTIONS.BIMBINGAN_WALI, (data) => {
      setBimbinganList(data);
    }));

    unsubs.push(subscribeCollection<KritikSaran>(COLLECTIONS.KRITIK_SARAN, (data) => {
      setKritikSaranList(data);
    }));

    unsubs.push(subscribeCollection<UserAccount>(COLLECTIONS.USERS, (data) => {
      setUsersList(data);
      // Keep currentUser synced if user's record changed in background
      const rawUser = localStorage.getItem("edadmin_user");
      if (rawUser) {
        try {
          const parsed = JSON.parse(rawUser);
          const updated = data.find((u) => u.id === parsed.id || u.username.toLowerCase() === parsed.username?.toLowerCase());
          if (updated) {
            setCurrentUser(updated);
            localStorage.setItem("edadmin_user", JSON.stringify(updated));
          }
        } catch {
          // Ignore
        }
      }
    }));

    unsubs.push(subscribeCollection<PengaturanKelas>(COLLECTIONS.PENGATURAN_KELAS, (data) => {
      setPengaturanKelasList(data);
    }));

    unsubs.push(subscribeCollection<Guru>(COLLECTIONS.DATA_GURU, (data) => {
      setGuruList(data);
    }));

    unsubs.push(subscribeCollection<LogAbsensiGuru>(COLLECTIONS.LOG_ABSENSI_GURU, (data) => {
      setAbsensiGuruList(data);
    }));

    unsubs.push(subscribeCollection<Daftar1Record>(COLLECTIONS.DAFTAR_1, (data) => {
      setDaftar1List(data);
    }));

    unsubs.push(subscribeCollection<DenahTempatDuduk>(COLLECTIONS.DENAH_TEMPAT_DUDUK, (data) => {
      setDenahList(data);
    }));

    unsubs.push(subscribePengaturan((cfg) => {
      if (cfg && Object.keys(cfg).length > 0) {
        setConfig((prev) => ({ ...prev, ...cfg }));
      }
    }));

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, []);

  // Compute available list of classes dynamically
  const availableKelasList = useMemo(() => {
    const deletedSet = new Set<string>();
    pengaturanKelasList.forEach((p) => {
      if (p.isDeleted) {
        deletedSet.add(p.namaKelas);
      }
    });

    const base = new Set<string>(["VII A", "VII B", "VIII A", "VIII B", "IX A", "IX B"]);
    const result = new Set<string>();

    base.forEach((k) => {
      if (!deletedSet.has(k)) result.add(k);
    });

    siswaList.forEach((s) => {
      if (s.kelas && !deletedSet.has(s.kelas)) {
        result.add(s.kelas);
      }
    });

    pengaturanKelasList.forEach((p) => {
      if (p.namaKelas && !p.isDeleted) {
        result.add(p.namaKelas);
      }
    });

    return Array.from(result).sort();
  }, [siswaList, pengaturanKelasList]);

  // Compute Data Filtered for Logged In User
  // If User is Guru, restrict view to assignedKelas. If Admin, show ALL data.
  const isGuruRole = currentUser?.role === "guru";
  const userAssignedKelas = currentUser?.assignedKelas || [];

  const assignedKelas = useMemo(() => {
    if (!isGuruRole) return [];
    const set = new Set<string>(userAssignedKelas);
    if (currentUser) {
      pengaturanKelasList.forEach((p) => {
        if (!p.isDeleted && p.namaKelas) {
          const matchWali = (p.waliKelasId && p.waliKelasId === currentUser.id) ||
            (p.waliKelasNama && currentUser.nama && p.waliKelasNama.trim().toLowerCase() === currentUser.nama.trim().toLowerCase());
          const matchPai = (p.guruPaiId && p.guruPaiId === currentUser.id) ||
            (p.guruPaiNama && currentUser.nama && p.guruPaiNama.trim().toLowerCase() === currentUser.nama.trim().toLowerCase());
          const matchPjok = (p.guruPjokId && p.guruPjokId === currentUser.id) ||
            (p.guruPjokNama && currentUser.nama && p.guruPjokNama.trim().toLowerCase() === currentUser.nama.trim().toLowerCase());
          const matchEskul = (p.guruEskulId && p.guruEskulId === currentUser.id) ||
            (p.guruEskulNama && currentUser.nama && p.guruEskulNama.trim().toLowerCase() === currentUser.nama.trim().toLowerCase());
          if (matchWali || matchPai || matchPjok || matchEskul) {
            set.add(p.namaKelas);
          }
        }
      });
    }
    return Array.from(set);
  }, [isGuruRole, userAssignedKelas, currentUser, pengaturanKelasList]);

  const normalizeKelasKey = (k?: string) => (k || "").trim().replace(/\s+/g, " ").toLowerCase();

  const assignedKelasNormalizedSet = useMemo(() => {
    return new Set(assignedKelas.map((k) => normalizeKelasKey(k)).filter(Boolean));
  }, [assignedKelas]);

  const effectiveSiswaList = useMemo(() => {
    let list = siswaList;
    if (isGuruRole && assignedKelasNormalizedSet.size > 0) {
      list = siswaList.filter((s) => assignedKelasNormalizedSet.has(normalizeKelasKey(s.kelas)));
    }
    return [...list].sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  }, [siswaList, isGuruRole, assignedKelasNormalizedSet]);

  const effectiveSiswaIdentifiers = useMemo(() => {
    const idSet = new Set<string>();
    effectiveSiswaList.forEach((s) => {
      if (s.id) idSet.add(s.id);
      if (s.nisn) idSet.add(s.nisn.trim());
    });
    return idSet;
  }, [effectiveSiswaList]);

  const effectiveAbsensiList = useMemo(() => {
    if (isGuruRole && assignedKelasNormalizedSet.size > 0) {
      return absensiList.filter(
        (a) =>
          assignedKelasNormalizedSet.has(normalizeKelasKey(a.kelas)) ||
          (a.idSiswa && effectiveSiswaIdentifiers.has(a.idSiswa.trim()))
      );
    }
    return absensiList;
  }, [absensiList, isGuruRole, assignedKelasNormalizedSet, effectiveSiswaIdentifiers]);

  const effectiveNilaiList = useMemo(() => {
    if (isGuruRole && assignedKelasNormalizedSet.size > 0) {
      return nilaiList.filter(
        (n) =>
          assignedKelasNormalizedSet.has(normalizeKelasKey(n.kelas)) ||
          (n.idSiswa && effectiveSiswaIdentifiers.has(n.idSiswa.trim()))
      );
    }
    return nilaiList;
  }, [nilaiList, isGuruRole, assignedKelasNormalizedSet, effectiveSiswaIdentifiers]);

  const effectiveTabunganList = useMemo(() => {
    if (isGuruRole && assignedKelas.length > 0) {
      return tabunganList.filter((t) => assignedKelas.includes(t.kelas));
    }
    if (isGuruRole) {
      const guruClasses = new Set(effectiveSiswaList.map((s) => s.kelas));
      return tabunganList.filter((t) => guruClasses.has(t.kelas));
    }
    return tabunganList;
  }, [tabunganList, isGuruRole, assignedKelas, effectiveSiswaList]);

  const effectiveInfaqList = useMemo(() => {
    if (isGuruRole && assignedKelas.length > 0) {
      return infaqList.filter((i) => assignedKelas.includes(i.kelas) || i.kelas === "Semua Kelas");
    }
    if (isGuruRole) {
      const guruClasses = new Set(effectiveSiswaList.map((s) => s.kelas));
      return infaqList.filter((i) => guruClasses.has(i.kelas) || i.kelas === "Semua Kelas");
    }
    return infaqList;
  }, [infaqList, isGuruRole, assignedKelas, effectiveSiswaList]);

  const effectiveKritikSaranList = useMemo(() => {
    if (isGuruRole && assignedKelas.length > 0) {
      return kritikSaranList.filter((k) => assignedKelas.includes(k.kelas));
    }
    if (isGuruRole) {
      const guruClasses = new Set(effectiveSiswaList.map((s) => s.kelas));
      return kritikSaranList.filter((k) => guruClasses.has(k.kelas));
    }
    return kritikSaranList;
  }, [kritikSaranList, isGuruRole, assignedKelas, effectiveSiswaList]);

  const effectiveAgendaList = useMemo(() => {
    if (isGuruRole && assignedKelas.length > 0) {
      return agendaList.filter((a) => assignedKelas.includes(a.kelas));
    }
    return agendaList;
  }, [agendaList, isGuruRole, assignedKelas]);

  const effectiveBimbinganList = useMemo(() => {
    if (isGuruRole && assignedKelas.length > 0) {
      return bimbinganList.filter((b) => assignedKelas.includes(b.kelas));
    }
    return bimbinganList;
  }, [bimbinganList, isGuruRole, assignedKelas]);

  const effectiveJadwalList = useMemo(() => {
    if (isGuruRole && assignedKelas.length > 0) {
      return jadwalList.filter((j) => assignedKelas.includes(j.kelas));
    }
    return jadwalList;
  }, [jadwalList, isGuruRole, assignedKelas]);

  // Seed sample initial data if database is empty on first boot
  useEffect(() => {
    const seedInitialData = async () => {
      // Do not re-seed sample data if database was explicitly cleared/wiped by user
      if (
        localStorage.getItem("edadmin_database_cleared") === "true" ||
        config?.isDatabaseCleared === true
      ) {
        return;
      }

      // Seed Siswa if empty
      if (siswaList.length === 0 && isConnected) {
        const sampleSiswa: Siswa[] = [
          { id: "1001", nisn: "0012345678", nama: "Ahmad Fulan", kelas: "VII A" },
          { id: "1002", nisn: "0012345679", nama: "Siti Aminah", kelas: "VII A" },
          { id: "1003", nisn: "0012345680", nama: "Budi Pratama", kelas: "VII B" },
          { id: "1004", nisn: "0012345681", nama: "Rizky Febrian", kelas: "VII B" }
        ];
        await batchSaveDocuments(COLLECTIONS.SISWA, sampleSiswa);
      }

      // Seed Mapel if empty
      if (mapelList.length === 0 && isConnected) {
        const sampleMapel: Mapel[] = [
          { id: "m1", namaMapel: "Informatika", semester: "Ganjil", tahunAjaran: "2026/2027" },
          { id: "m2", namaMapel: "Matematika", semester: "Ganjil", tahunAjaran: "2026/2027" },
          { id: "m3", namaMapel: "Bahasa Indonesia", semester: "Ganjil", tahunAjaran: "2026/2027" },
          { id: "m4", namaMapel: "IPA Terpadu", semester: "Ganjil", tahunAjaran: "2026/2027" }
        ];
        await batchSaveDocuments(COLLECTIONS.MAPEL, sampleMapel);
      }

      // Seed Jadwal if empty
      if (jadwalList.length === 0 && isConnected) {
        const sampleJadwal: Jadwal[] = [
          { id: "j1", hari: "Senin", jam: "07:30 - 09:00", kelas: "VII A", mapel: "Informatika" },
          { id: "j2", hari: "Selasa", jam: "09:15 - 10:45", kelas: "VII B", mapel: "Informatika" }
        ];
        await batchSaveDocuments(COLLECTIONS.JADWAL, sampleJadwal);
      }

      // Save initial config if empty
      if (!config.Nama_Guru && isConnected) {
        await savePengaturan(DEFAULT_CONFIG);
      }
    };

    seedInitialData();
  }, [isConnected, siswaList.length, mapelList.length, jadwalList.length, config.Nama_Guru, config.isDatabaseCleared]);

  const handleSuccessReset = () => {
    setSiswaList([]);
    setMapelList([]);
    setJadwalList([]);
    setAbsensiList([]);
    setNilaiList([]);
    setAgendaList([]);
    setSiswaBimbinganList([]);
    setBimbinganList([]);
    setTabunganList([]);
    setTabunganGuruList([]);
    setKasSekolahList([]);
    setGuruList([]);
    setAbsensiGuruList([]);
    setDenahList([]);
  };

  const handleLogout = () => {
    localStorage.removeItem("edadmin_auth_token");
    localStorage.removeItem("edadmin_user");
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  if (!isAuthenticated) {
    return (
      <LoginView
        onLoginSuccess={(usr) => {
          setIsAuthenticated(true);
          if (usr) {
            setCurrentUser(usr);
            if (usr.role === "wali_murid") {
              setActiveTab("wali_portal");
            } else {
              setActiveTab("dashboard");
            }
          }
        }}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        usersList={usersList}
        siswaList={siswaList}
        config={config}
      />
    );
  }

  return (
    <div 
      className={`min-h-screen flex text-slate-800 dark:text-slate-100 font-sans transition-colors relative ${isDarkMode ? "dark" : ""}`}
      style={{
        background: isDarkMode ? currentTheme.bgGradientDark : currentTheme.bgGradientLight,
        transition: "background 0.5s ease"
      }}
    >
      {/* Dynamic Ambient Background Decorative Glow */}
      <div 
        className="fixed top-0 right-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-20 -z-0"
        style={{ background: currentTheme.primaryColor }}
      />
      <div 
        className="fixed bottom-1/4 left-1/3 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-15 -z-0"
        style={{ background: currentTheme.secondaryColor }}
      />

      {/* Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        currentUser={currentUser}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        <Header
          activeTab={activeTab}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          isDarkMode={isDarkMode}
          onSetDarkMode={(isDark) => setIsDarkMode(isDark)}
          onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          isConnected={isConnected}
          config={config}
          currentUser={currentUser}
          onLogout={handleLogout}
          onOpenThemeSettings={() => setActiveTab("tema")}
        />

        {/* Sub-Header Pill Navigation Bar for Complete Mobile Module Navigation */}
        {AKADEMIK_ITEMS.some(item => item.id === activeTab) && (
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center space-x-2 overflow-x-auto custom-scrollbar shrink-0 select-none">
            <button 
              onClick={() => setActiveCategorySheet("akademik")}
              className="flex items-center space-x-1 pr-2 border-r border-slate-200 dark:border-slate-800 shrink-0 text-blue-600 dark:text-blue-400 font-extrabold text-xs active:scale-95 transition-transform cursor-pointer"
              title="Buka Laci Menu Akademik"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Akademik:</span>
              <SlidersHorizontal className="w-3 h-3 text-slate-400 ml-0.5" />
            </button>
            {AKADEMIK_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    isActive
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {AI_TOOLS_ITEMS.some(item => item.id === activeTab) && (
          <div className="bg-amber-50/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-amber-200/50 dark:border-slate-800 px-3 py-2 flex items-center space-x-2 overflow-x-auto custom-scrollbar shrink-0 select-none">
            <button 
              onClick={() => setActiveCategorySheet("ai")}
              className="flex items-center space-x-1 pr-2 border-r border-amber-200 dark:border-slate-800 shrink-0 text-amber-600 dark:text-amber-400 font-extrabold text-xs active:scale-95 transition-transform cursor-pointer"
              title="Buka Laci Menu AI Tools"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Tools:</span>
              <SlidersHorizontal className="w-3 h-3 text-amber-400 ml-0.5" />
            </button>
            {AI_TOOLS_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    isActive
                      ? "bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-xs"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-amber-100/50 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {LAPORAN_ITEMS.some(item => item.id === activeTab) && (
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center space-x-2 overflow-x-auto custom-scrollbar shrink-0 select-none">
            <button 
              onClick={() => setActiveCategorySheet("laporan")}
              className="flex items-center space-x-1 pr-2 border-r border-slate-200 dark:border-slate-800 shrink-0 text-slate-700 dark:text-slate-300 font-extrabold text-xs active:scale-95 transition-transform cursor-pointer"
              title="Buka Laci Menu Laporan"
            >
              <Printer className="w-4 h-4" />
              <span>Laporan:</span>
              <SlidersHorizontal className="w-3 h-3 text-slate-400 ml-0.5" />
            </button>
            {LAPORAN_ITEMS.filter((i) => !isGuruRole || (i.id !== "daftar1" && i.id !== "ttd_cap_kepsek")).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    isActive
                      ? "bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <main className={`flex-1 overflow-y-auto ${activeTab === "tabungan" || activeTab === "infaq" ? "p-2 sm:p-3 md:p-4 w-full" : "p-3 sm:p-4 lg:p-8"} custom-scrollbar pb-24 lg:pb-8`}>
          {currentUser?.role === "wali_murid" ? (
            activeTab === "tempat_duduk" ? (
              <TempatDudukSiswaView
                siswaList={siswaList}
                availableKelasList={availableKelasList}
                assignedKelas={currentUser?.studentKelas ? [currentUser.studentKelas] : currentUser?.assignedKelas || []}
                pengaturanKelasList={pengaturanKelasList}
                denahList={denahList}
                currentUser={currentUser}
                config={config}
                onBackToPortal={() => setActiveTab("wali_portal")}
              />
            ) : (
              <WaliMuridView
                currentUser={currentUser}
                siswaList={siswaList}
                logAbsensiList={absensiList}
                dataNilaiList={nilaiList}
                tabunganList={tabunganList}
                bimbinganWaliList={bimbinganList}
                kritikSaranList={kritikSaranList}
                pengaturanKelasList={pengaturanKelasList}
                denahList={denahList}
                config={config}
                initialTab={activeTab === "kritiksaran_wali" ? "kritik" : undefined}
                onLogout={handleLogout}
              />
            )
          ) : (
            <>
              {activeTab === "dashboard" && (
                <DashboardView
                  siswaList={effectiveSiswaList}
                  mapelList={mapelList}
                  absensiList={effectiveAbsensiList}
                  nilaiList={effectiveNilaiList}
                  jadwalList={effectiveJadwalList}
                  currentUser={currentUser}
                  assignedKelas={assignedKelas}
                  onNavigate={(tab) => setActiveTab(tab)}
                  config={config}
                />
              )}

              {activeTab === "pengaturankelas" && (
                <PengaturanKelasView
                  siswaList={siswaList}
                  usersList={usersList}
                  pengaturanKelasList={pengaturanKelasList}
                  availableKelasList={availableKelasList}
                />
              )}

              {activeTab === "siswa" && (
                isGuruRole ? (
                  <BiodataSiswaView 
                    siswaList={siswaList} 
                    availableKelasList={availableKelasList} 
                    currentUser={currentUser} 
                  />
                ) : (
                  <KelolaSiswaView 
                    siswaList={effectiveSiswaList} 
                    currentUser={currentUser} 
                  />
                )
              )}

              {activeTab === "biodata" && (
                <BiodataSiswaView 
                  siswaList={siswaList} 
                  availableKelasList={availableKelasList} 
                  currentUser={currentUser} 
                />
              )}

              {activeTab === "kartu" && (
                <CetakKartuQRView
                  siswaList={effectiveSiswaList}
                  config={config}
                  onNavigateToUploadTtd={() => setActiveTab("ttd_cap_kepsek")}
                />
              )}

              {activeTab === "tempat_duduk" && (
                <TempatDudukSiswaView
                  siswaList={siswaList}
                  availableKelasList={availableKelasList}
                  assignedKelas={assignedKelas}
                  pengaturanKelasList={pengaturanKelasList}
                  denahList={denahList}
                  currentUser={currentUser}
                  config={config}
                />
              )}

              {activeTab === "mapel" && <KelolaMapelView mapelList={mapelList} />}

              {activeTab === "jadwal" && (
                <JadwalMengajarView
                  jadwalList={effectiveJadwalList}
                  mapelList={mapelList}
                  siswaList={effectiveSiswaList}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "absensi" && (
                <InputAbsensiView
                  siswaList={effectiveSiswaList}
                  mapelList={mapelList}
                  absensiList={effectiveAbsensiList}
                  config={config}
                  currentUser={currentUser}
                  assignedKelas={assignedKelas}
                />
              )}

              {activeTab === "absensi_guru" && (
                <InputAbsensiGuruView
                  guruList={guruList}
                  absensiGuruList={absensiGuruList}
                  usersList={usersList}
                  config={config}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "penilaian" && (
                <InputPenilaianView
                  siswaList={effectiveSiswaList}
                  mapelList={mapelList}
                  nilaiList={effectiveNilaiList}
                  config={config}
                  currentUser={currentUser}
                  usersList={usersList}
                  assignedKelas={assignedKelas}
                />
              )}

              {activeTab === "tabungan" && (
                <TabunganSiswaView
                  siswaList={effectiveSiswaList}
                  tabunganList={effectiveTabunganList}
                  config={config}
                  currentUser={currentUser}
                  availableKelasList={availableKelasList}
                />
              )}

              {activeTab === "tabungan_guru" && (
                <TabunganGuruView
                  tabunganGuruList={tabunganGuruList}
                  usersList={usersList}
                  config={config}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "kas_sekolah" && (
                <KasSekolahView
                  kasSekolahList={kasSekolahList}
                  config={config}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "infaq" && (
                <InfaqView
                  siswaList={effectiveSiswaList}
                  infaqList={effectiveInfaqList}
                  currentUser={currentUser}
                  config={config}
                  availableKelasList={availableKelasList}
                />
              )}

              {activeTab === "agenda" && (
                <AgendaMengajarView
                  agendaList={effectiveAgendaList}
                  mapelList={mapelList}
                  siswaList={effectiveSiswaList}
                  config={config}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "bimbingan" && (
                <BimbinganWaliView
                  bimbinganList={effectiveBimbinganList}
                  siswaBimbinganList={siswaBimbinganList}
                  siswaList={effectiveSiswaList}
                  config={config}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "downloadperangkat" && <DownloadPerangkatAjarView />}

              {activeTab === "ppt_ai" && (
                <PptPresentasiAIView
                  config={config}
                  initialDeckId={activePptDeckId}
                />
              )}

              {activeTab === "bukupelajaranai" && (
                <BukuPelajaranAIView
                  config={config}
                  onOpenPpt={(book) => {
                    if (book) {
                      setActivePptDeckId(`deck-${book.id}`);
                    }
                    setActiveTab("ppt_ai");
                  }}
                />
              )}

              {activeTab === "administrasi_guru" && <AdministrasiGuruHubView config={config} initialSubTab="perangkat_ai" />}

              {activeTab === "perangkat_ai" && <AdministrasiGuruHubView config={config} initialSubTab="perangkat_ai" />}

              {activeTab === "modulai" && <AdministrasiGuruHubView config={config} initialSubTab="modulai" />}

              {activeTab === "asesmen_sumatif" && <AdministrasiGuruHubView config={config} initialSubTab="asesmen_sumatif" />}

              {activeTab === "perangkat_kbc" && <AdministrasiGuruHubView config={config} initialSubTab="perangkat_kbc" />}

              {activeTab === "asistenai" && <AsistenGuruAIView config={config} />}

              {activeTab === "lkpdai" && <GeneratorLkpdAIView config={config} />}

              {activeTab === "ailainnya" && <GeneratorAILainnyaView />}

              {activeTab === "daftar1" && (
                <Daftar1View
                  daftar1List={daftar1List}
                  siswaList={siswaList}
                  absensiList={absensiList}
                  guruList={guruList}
                  absensiGuruList={absensiGuruList}
                  config={config}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "laporan" && (
                <PusatLaporanView
                  siswaList={effectiveSiswaList}
                  mapelList={mapelList}
                  absensiList={effectiveAbsensiList}
                  nilaiList={effectiveNilaiList}
                  agendaList={effectiveAgendaList}
                  bimbinganList={effectiveBimbinganList}
                  tabunganList={effectiveTabunganList}
                  infaqList={effectiveInfaqList}
                  guruList={guruList}
                  absensiGuruList={absensiGuruList}
                  currentUser={currentUser}
                  config={config}
                />
              )}

              {activeTab === "kritiksaran" && (
                <KritikSaranAdminView
                  kritikSaranList={effectiveKritikSaranList}
                  currentUser={currentUser}
                />
              )}

              {activeTab === "pengaturan" && (
                <PengaturanView
                  config={config}
                  onNavigateToReset={() => setActiveTab("resetdb")}
                  currentUser={currentUser}
                  onUpdateCurrentUser={(updated) => {
                    setCurrentUser(updated);
                    localStorage.setItem("edadmin_user", JSON.stringify(updated));
                  }}
                  usersList={usersList}
                  availableKelasList={availableKelasList}
                  initialSubTab="profil"
                  onNavigateToCetakKartu={() => setActiveTab("kartu")}
                  currentTheme={currentTheme}
                  onUpdateTheme={handleUpdateTheme}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
                />
              )}

              {activeTab === "ttd_cap_kepsek" && (
                <PengaturanView
                  config={config}
                  onNavigateToReset={() => setActiveTab("resetdb")}
                  currentUser={currentUser}
                  onUpdateCurrentUser={(updated) => {
                    setCurrentUser(updated);
                    localStorage.setItem("edadmin_user", JSON.stringify(updated));
                  }}
                  usersList={usersList}
                  availableKelasList={availableKelasList}
                  initialSubTab="ttd_cap"
                  onNavigateToCetakKartu={() => setActiveTab("kartu")}
                  currentTheme={currentTheme}
                  onUpdateTheme={handleUpdateTheme}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
                />
              )}

              {activeTab === "tema" && (
                <PengaturanView
                  config={config}
                  onNavigateToReset={() => setActiveTab("resetdb")}
                  currentUser={currentUser}
                  onUpdateCurrentUser={(updated) => {
                    setCurrentUser(updated);
                    localStorage.setItem("edadmin_user", JSON.stringify(updated));
                  }}
                  usersList={usersList}
                  availableKelasList={availableKelasList}
                  initialSubTab="tema"
                  onNavigateToCetakKartu={() => setActiveTab("kartu")}
                  currentTheme={currentTheme}
                  onUpdateTheme={handleUpdateTheme}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
                />
              )}

              {activeTab === "resetdb" && (
                <ResetDatabaseView onSuccessReset={handleSuccessReset} />
              )}
            </>
          )}
        </main>

        {/* Mobile/Tablet Category Bottom Sheet Drawer */}
        {activeCategorySheet && (
          <div className="fixed inset-0 z-40 flex flex-col justify-end lg:hidden">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
              onClick={() => setActiveCategorySheet(null)}
            />

            {/* Bottom Sheet Modal */}
            <div className="relative bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 p-4 pb-20 max-h-[80vh] overflow-y-auto shadow-2xl z-50 animate-in slide-in-from-bottom duration-200 space-y-3">
              <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-2 opacity-80" />
              
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center space-x-2">
                  {activeCategorySheet === "akademik" && (
                    <>
                      <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Modul Akademik</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Pilih menuadministrasi pembelajaran</p>
                      </div>
                    </>
                  )}
                  {activeCategorySheet === "ai" && (
                    <>
                      <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Kecerdasan Buatan (AI Tools)</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Generator RPP, Modul &amp; Asisten AI</p>
                      </div>
                    </>
                  )}
                  {activeCategorySheet === "laporan" && (
                    <>
                      <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        <Printer className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Pusat Laporan &amp; Sistem</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Rekap PDF &amp; Pengaturan Profil</p>
                      </div>
                    </>
                  )}
                </div>

                <button
                  onClick={() => setActiveCategorySheet(null)}
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {(activeCategorySheet === "akademik" 
                  ? AKADEMIK_ITEMS 
                  : activeCategorySheet === "ai" 
                  ? AI_TOOLS_ITEMS 
                  : LAPORAN_ITEMS.filter((i) => !isGuruRole || (i.id !== "daftar1" && i.id !== "ttd_cap_kepsek"))
                ).map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setActiveCategorySheet(null);
                      }}
                      className={`flex items-start space-x-3 p-3 rounded-2xl text-left transition-all active:scale-98 border cursor-pointer ${
                        isActive
                          ? "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100 shadow-xs"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      <div className={`p-2.5 rounded-xl shrink-0 ${
                        isActive
                          ? "bg-blue-600 text-white"
                          : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 shadow-xs"
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs truncate block">{item.label}</span>
                          {(item as any).badge && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 font-extrabold border border-amber-400/30 shrink-0 ml-1">
                              {(item as any).badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Native Android / Mobile Bottom Navigation Bar */}
        {currentUser?.role === "wali_murid" ? (
          <nav
            className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 z-30 px-2 py-1.5 pb-safe shadow-lg flex items-center justify-around transition-colors select-none lg:hidden"
            aria-label="Navigasi Bawah Portal Siswa"
          >
            <button
              onClick={() => setActiveTab("wali_portal")}
              className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 ${
                activeTab !== "tempat_duduk" && activeTab !== "kritiksaran_wali"
                  ? "text-blue-600 dark:text-blue-400 font-bold"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <GraduationCap className="w-5 h-5" />
              <span className="text-[11px] mt-0.5 tracking-tight truncate">Portal Siswa</span>
            </button>

            <button
              onClick={() => setActiveTab("tempat_duduk")}
              className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 ${
                activeTab === "tempat_duduk"
                  ? "text-blue-600 dark:text-blue-400 font-bold"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Armchair className="w-5 h-5" />
              <span className="text-[11px] mt-0.5 tracking-tight truncate">Tempat Duduk</span>
            </button>

            <button
              onClick={() => setActiveTab("kritiksaran_wali")}
              className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 ${
                activeTab === "kritiksaran_wali"
                  ? "text-blue-600 dark:text-blue-400 font-bold"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <HeartHandshake className="w-5 h-5" />
              <span className="text-[11px] mt-0.5 tracking-tight truncate">Kritik &amp; Saran</span>
            </button>
          </nav>
        ) : (
        <nav 
          className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 z-30 px-2 py-1.5 pb-safe shadow-lg flex items-center justify-around transition-colors select-none lg:hidden"
          aria-label="Navigasi Bawah Seluler &amp; Tablet"
        >
          <button
            onClick={() => {
              setActiveCategorySheet(null);
              setActiveTab("dashboard");
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 ${
              activeTab === "dashboard"
                ? "text-blue-600 dark:text-blue-400 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <PieChart className={`w-5 h-5 ${activeTab === "dashboard" ? "scale-110" : ""}`} />
            <span className="text-[11px] mt-0.5 tracking-tight truncate">Dashboard</span>
          </button>

          <button
            onClick={() => {
              setActiveCategorySheet(activeCategorySheet === "akademik" ? null : "akademik");
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 ${
              AKADEMIK_ITEMS.some(item => item.id === activeTab) || activeCategorySheet === "akademik"
                ? "text-blue-600 dark:text-blue-400 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <GraduationCap className={`w-5 h-5 ${AKADEMIK_ITEMS.some(item => item.id === activeTab) ? "scale-110" : ""}`} />
            <span className="text-[11px] mt-0.5 tracking-tight truncate">Akademik</span>
          </button>

          <button
            onClick={() => {
              setActiveCategorySheet(activeCategorySheet === "ai" ? null : "ai");
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 ${
              AI_TOOLS_ITEMS.some(item => item.id === activeTab) || activeCategorySheet === "ai"
                ? "text-amber-500 dark:text-amber-400 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Sparkles className={`w-5 h-5 ${AI_TOOLS_ITEMS.some(item => item.id === activeTab) ? "scale-110" : ""}`} />
            <span className="text-[11px] mt-0.5 tracking-tight truncate">AI Tools</span>
          </button>

          <button
            onClick={() => {
              setActiveCategorySheet(activeCategorySheet === "laporan" ? null : "laporan");
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 ${
              LAPORAN_ITEMS.some(item => item.id === activeTab) || activeCategorySheet === "laporan"
                ? "text-blue-600 dark:text-blue-400 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Printer className={`w-5 h-5 ${LAPORAN_ITEMS.some(item => item.id === activeTab) ? "scale-110" : ""}`} />
            <span className="text-[11px] mt-0.5 tracking-tight truncate">Laporan</span>
          </button>
        </nav>
        )}
      </div>
    </div>
  );
}
