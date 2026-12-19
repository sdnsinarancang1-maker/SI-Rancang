import React, { useState, useMemo, useEffect } from "react";
import { 
  PiggyBank, 
  Plus, 
  Search, 
  Trash2, 
  Pencil, 
  X, 
  Save, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Wallet, 
  Filter,
  Calendar,
  Users,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  AlertTriangle,
  Layers,
  CopyPlus,
  RefreshCw,
  SkipForward,
  HelpCircle,
  Check,
  Printer,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  UserCheck,
  Eye,
  CalendarDays,
  CalendarRange
} from "lucide-react";
import { Siswa, Tabungan, Pengaturan, UserAccount } from "../types";
import { saveDocument, deleteDocument, COLLECTIONS } from "../lib/firebase";
import { 
  notifySimpanSuccess, 
  notifySimpanError, 
  notifyEditSuccess, 
  notifyEditError, 
  notifyHapusSuccess, 
  notifyHapusError, 
  confirmDeleteAlert 
} from "../lib/swal";
import { CetakRekapHarianTabunganModal } from "./CetakRekapHarianTabunganModal";

interface TabunganSiswaViewProps {
  siswaList: Siswa[];
  tabunganList: Tabungan[];
  config?: Pengaturan;
  currentUser?: UserAccount | null;
  availableKelasList?: string[];
}

interface BatchInputItem {
  masuk: number | '';
  keluar: number | '';
}

export type DuplicateAction = 'new' | 'accumulate' | 'overwrite' | 'skip';

export interface DuplicateResolutionItem {
  id: string;
  record: {
    siswa: Siswa;
    jenis: 'masuk' | 'keluar';
    nominal: number;
    keterangan: string;
  };
  existingTransaction: Tabungan;
  action: DuplicateAction;
}

export const TabunganSiswaView: React.FC<TabunganSiswaViewProps> = ({
  siswaList,
  tabunganList = [],
  config,
  currentUser,
  availableKelasList = []
}) => {
  // Form State
  const [showAddModal, setShowAddModal] = useState(false);
  const [tanggal, setTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [selectedKelasForm, setSelectedKelasForm] = useState<string>("");
  
  // State for batch student input: idSiswa -> { masuk, keluar, keterangan }
  const [batchInputs, setBatchInputs] = useState<Record<string, BatchInputItem>>({});

  // Filter State
  const [search, setSearch] = useState("");
  const [selectedKelasFilter, setSelectedKelasFilter] = useState("");
  const [selectedTanggalFilter, setSelectedTanggalFilter] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<'rekap_siswa' | 'transaksi'>('rekap_siswa');

  // Sub-view inside 'transaksi': 'bulanan' (Rekap Per Bulan) | 'bulanan_siswa' (Rekap Per Siswa Per Bulan) | 'harian' (Rekap Per Hari) | 'detail' (Rincian Siswa)
  const [transaksiViewMode, setTransaksiViewMode] = useState<'bulanan' | 'bulanan_siswa' | 'harian' | 'detail'>('bulanan');
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [expandedStudentMonths, setExpandedStudentMonths] = useState<Record<string, boolean>>({});
  const [selectedTahunFilter, setSelectedTahunFilter] = useState("");
  const [studentMonthlySearch, setStudentMonthlySearch] = useState("");
  const [studentMonthlyBulanFilter, setStudentMonthlyBulanFilter] = useState("");
  const [studentMonthlySiswaFilter, setStudentMonthlySiswaFilter] = useState("");
  const [showPrintDailyModal, setShowPrintDailyModal] = useState(false);

  // Modal Siswa Menabung State
  const [showSiswaMenabungModal, setShowSiswaMenabungModal] = useState(false);
  const [modalSaverSearch, setModalSaverSearch] = useState("");
  const [modalSaverKelasFilter, setModalSaverKelasFilter] = useState("");

  // Modal Duplicate Resolution State
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicateResolutions, setDuplicateResolutions] = useState<DuplicateResolutionItem[]>([]);
  const [pendingNonDuplicates, setPendingNonDuplicates] = useState<Array<{
    siswa: Siswa;
    jenis: 'masuk' | 'keluar';
    nominal: number;
    keterangan: string;
  }>>([]);
  const [isProcessingDuplicates, setIsProcessingDuplicates] = useState(false);

  // Multi-Select / Bulk Delete State for Transactions History
  const [selectedTransactionIds, setSelectedTransactionIds] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // Edit State
  const [editingItem, setEditingItem] = useState<Tabungan | null>(null);
  const [editTanggal, setEditTanggal] = useState("");
  const [editJenis, setEditJenis] = useState<'masuk' | 'keluar'>('masuk');
  const [editNominal, setEditNominal] = useState<number | ''>('');
  const [editKeterangan, setEditKeterangan] = useState("");

  // Determine user account role (Admin: overall school vs Guru: assigned class)
  const isAdmin = currentUser ? currentUser.role === 'admin' : true;

  // Resolve assigned classes for teachers
  const teacherAssignedKelas = useMemo(() => {
    if (isAdmin) return [];
    if (currentUser?.assignedKelas && currentUser.assignedKelas.length > 0) {
      return currentUser.assignedKelas;
    }
    return Array.from(new Set(siswaList.map((s) => s.kelas).filter(Boolean))).sort();
  }, [isAdmin, currentUser, siswaList]);

  // Indonesian Date Formatter Helper
  const formatDateIndo = (dateStr: string) => {
    try {
      if (!dateStr || dateStr === "Tanpa Tanggal") return dateStr;
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const date = new Date(year, month, day);
        return new Intl.DateTimeFormat('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }).format(date);
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const isDateToday = (dateStr: string) => {
    const today = new Date().toISOString().slice(0, 10);
    return dateStr === today;
  };

  const getMonthKey = (dateStr: string) => {
    if (!dateStr || dateStr === "Tanpa Tanggal") return "Tanpa Tanggal";
    if (dateStr.length >= 7 && dateStr.includes("-")) {
      const parts = dateStr.split("-");
      if (parts.length >= 2) {
        return `${parts[0]}-${parts[1].padStart(2, "0")}`;
      }
    }
    return "Lainnya";
  };

  const formatMonthIndo = (monthKey: string) => {
    try {
      if (!monthKey || monthKey === "Tanpa Tanggal" || monthKey === "Lainnya") return monthKey;
      const parts = monthKey.split("-");
      if (parts.length >= 2) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        if (!isNaN(year) && !isNaN(month)) {
          const date = new Date(year, month, 1);
          return new Intl.DateTimeFormat('id-ID', {
            month: 'long',
            year: 'numeric'
          }).format(date);
        }
      }
      return monthKey;
    } catch {
      return monthKey;
    }
  };

  const isMonthCurrent = (monthKey: string) => {
    const today = new Date();
    const current = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    return monthKey === current;
  };

  const toggleDayExpand = (tgl: string) => {
    setExpandedDays(prev => ({
      ...prev,
      [tgl]: !prev[tgl]
    }));
  };

  const toggleMonthExpand = (mKey: string) => {
    setExpandedMonths(prev => ({
      ...prev,
      [mKey]: !prev[mKey]
    }));
  };

  const kelasOptions = useMemo(() => {
    if (isAdmin) {
      const set = new Set<string>();
      if (availableKelasList) availableKelasList.forEach((k) => set.add(k));
      siswaList.forEach((s) => { if (s.kelas) set.add(s.kelas); });
      tabunganList.forEach((t) => { if (t.kelas) set.add(t.kelas); });
      return Array.from(set).sort();
    }
    return Array.from(new Set(siswaList.map((s) => s.kelas).filter(Boolean))).sort();
  }, [isAdmin, availableKelasList, siswaList, tabunganList]);

  // Default to first class when options load or modal opens
  useEffect(() => {
    if (!selectedKelasForm && kelasOptions.length > 0) {
      setSelectedKelasForm(kelasOptions[0]);
    }
  }, [kelasOptions, selectedKelasForm]);

  // Students available for batch form based on selected class
  const studentsInSelectedClass = useMemo(() => {
    if (!selectedKelasForm) return [];
    return siswaList
      .filter((s) => s.kelas === selectedKelasForm)
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [siswaList, selectedKelasForm]);

  // Calculate student current balances map: idSiswa -> balance
  const studentBalanceMap = useMemo(() => {
    const map: Record<string, { masuk: number; keluar: number; saldo: number }> = {};
    
    tabunganList.forEach((t) => {
      if (!map[t.idSiswa]) {
        map[t.idSiswa] = { masuk: 0, keluar: 0, saldo: 0 };
      }
      const val = Number(t.nominal) || 0;
      if (t.jenis === 'masuk') {
        map[t.idSiswa].masuk += val;
        map[t.idSiswa].saldo += val;
      } else if (t.jenis === 'keluar') {
        map[t.idSiswa].keluar += val;
        map[t.idSiswa].saldo -= val;
      }
    });

    return map;
  }, [tabunganList]);

  // Global Metrics (Scoped to allowed siswaList & selected class filter)
  const metrics = useMemo(() => {
    let totalMasuk = 0;
    let totalKeluar = 0;
    const activeStudentIds = new Set<string>();

    const allowedStudentIds = new Set(siswaList.map((s) => s.id));
    const allowedKelasSet = new Set(siswaList.map((s) => s.kelas).filter(Boolean));

    tabunganList.forEach((t) => {
      // Filter by selected class filter if active
      if (selectedKelasFilter && t.kelas !== selectedKelasFilter) return;

      // Filter by teacher's allowed students/classes
      const isAllowed = allowedStudentIds.has(t.idSiswa) || allowedKelasSet.has(t.kelas);
      if (!isAllowed) return;

      const val = Number(t.nominal) || 0;
      activeStudentIds.add(t.idSiswa);
      if (t.jenis === 'masuk') totalMasuk += val;
      if (t.jenis === 'keluar') totalKeluar += val;
    });

    return {
      totalMasuk,
      totalKeluar,
      totalSaldo: totalMasuk - totalKeluar,
      totalSiswaMenabung: activeStudentIds.size
    };
  }, [tabunganList, siswaList, selectedKelasFilter]);

  // Sorted & Filtered Transactions List (Daily Date Filter)
  const filteredTransactions = useMemo(() => {
    const allowedStudentIds = new Set(siswaList.map((s) => s.id));
    const allowedKelasSet = new Set(siswaList.map((s) => s.kelas).filter(Boolean));

    return tabunganList
      .filter((t) => {
        if (selectedKelasFilter && t.kelas !== selectedKelasFilter) return false;
        if (selectedTanggalFilter && t.tanggal !== selectedTanggalFilter) return false;
        if (!isAdmin) {
          const isAllowed = allowedStudentIds.has(t.idSiswa) || allowedKelasSet.has(t.kelas);
          if (!isAllowed) return false;
        }
        if (search) {
          const q = search.toLowerCase();
          const matchNama = t.namaSiswa.toLowerCase().includes(q);
          const matchKet = (t.keterangan || "").toLowerCase().includes(q);
          const matchKelas = t.kelas.toLowerCase().includes(q);
          if (!matchNama && !matchKet && !matchKelas) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
  }, [tabunganList, selectedKelasFilter, selectedTanggalFilter, search, isAdmin, siswaList]);

  // Group transactions by date for "Jumlah Setor dan Tarik Per Hari"
  const dailySummaries = useMemo(() => {
    const map = new Map<string, {
      totalMasuk: number;
      totalKeluar: number;
      transactions: Tabungan[];
      siswaIds: Set<string>;
      kelasSet: Set<string>;
    }>();

    const allowedStudentIds = new Set(siswaList.map((s) => s.id));
    const allowedKelasSet = new Set(siswaList.map((s) => s.kelas).filter(Boolean));

    tabunganList.forEach((t) => {
      // Respect class filter
      if (selectedKelasFilter && t.kelas !== selectedKelasFilter) return;
      // Respect date filter if chosen in filter bar
      if (selectedTanggalFilter && t.tanggal !== selectedTanggalFilter) return;

      // Scoped strictly to teacher's account if not admin
      if (!isAdmin) {
        const isAllowed = allowedStudentIds.has(t.idSiswa) || allowedKelasSet.has(t.kelas);
        if (!isAllowed) return;
      }

      // Search filter
      if (search) {
        const q = search.toLowerCase();
        const matchNama = t.namaSiswa.toLowerCase().includes(q);
        const matchKet = (t.keterangan || "").toLowerCase().includes(q);
        const matchKelas = t.kelas.toLowerCase().includes(q);
        if (!matchNama && !matchKet && !matchKelas) return;
      }

      const tgl = t.tanggal || "Tanpa Tanggal";
      if (!map.has(tgl)) {
        map.set(tgl, {
          totalMasuk: 0,
          totalKeluar: 0,
          transactions: [],
          siswaIds: new Set<string>(),
          kelasSet: new Set<string>()
        });
      }
      const entry = map.get(tgl)!;
      const val = Number(t.nominal) || 0;
      if (t.jenis === 'masuk') {
        entry.totalMasuk += val;
      } else if (t.jenis === 'keluar') {
        entry.totalKeluar += val;
      }
      entry.transactions.push(t);
      entry.siswaIds.add(t.idSiswa);
      if (t.kelas) entry.kelasSet.add(t.kelas);
    });

    const list: Array<{
      tanggal: string;
      totalMasuk: number;
      totalKeluar: number;
      netto: number;
      totalTransaksi: number;
      totalSiswa: number;
      kelasList: string[];
      transactions: Tabungan[];
    }> = [];

    map.forEach((val, tgl) => {
      list.push({
        tanggal: tgl,
        totalMasuk: val.totalMasuk,
        totalKeluar: val.totalKeluar,
        netto: val.totalMasuk - val.totalKeluar,
        totalTransaksi: val.transactions.length,
        totalSiswa: val.siswaIds.size,
        kelasList: Array.from(val.kelasSet).sort(),
        transactions: val.transactions.sort((a, b) => a.namaSiswa.localeCompare(b.namaSiswa))
      });
    });

    return list.sort((a, b) => {
      const timeA = new Date(a.tanggal).getTime();
      const timeB = new Date(b.tanggal).getTime();
      if (isNaN(timeA) || isNaN(timeB)) return b.tanggal.localeCompare(a.tanggal);
      return timeB - timeA;
    });
  }, [tabunganList, selectedKelasFilter, selectedTanggalFilter, search, isAdmin, siswaList]);

  // Overall totals across the displayed daily summaries
  const dailyPeriodTotals = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    let totalTx = 0;
    const uniqueSiswa = new Set<string>();
    dailySummaries.forEach((d) => {
      masuk += d.totalMasuk;
      keluar += d.totalKeluar;
      totalTx += d.totalTransaksi;
      d.transactions.forEach((t) => uniqueSiswa.add(t.idSiswa));
    });
    return {
      totalMasuk: masuk,
      totalKeluar: keluar,
      totalNetto: masuk - keluar,
      totalTransaksi: totalTx,
      totalSiswa: uniqueSiswa.size,
      totalHari: dailySummaries.length
    };
  }, [dailySummaries]);

  // Available years from tabunganList
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    tabunganList.forEach((t) => {
      if (t.tanggal && t.tanggal.includes("-")) {
        const y = t.tanggal.split("-")[0];
        if (y && !isNaN(Number(y)) && y.length === 4) years.add(y);
      }
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [tabunganList]);

  // Group transactions by month for "Jumlah Setor dan Tarik Per Bulan"
  const monthlySummaries = useMemo(() => {
    const map = new Map<string, {
      bulanKey: string;
      totalMasuk: number;
      totalKeluar: number;
      transactions: Tabungan[];
      siswaIds: Set<string>;
      kelasSet: Set<string>;
      daysSet: Set<string>;
      dailyMap: Map<string, {
        tanggal: string;
        totalMasuk: number;
        totalKeluar: number;
        transactions: Tabungan[];
        siswaIds: Set<string>;
        kelasSet: Set<string>;
      }>;
    }>();

    const allowedStudentIds = new Set(siswaList.map((s) => s.id));
    const allowedKelasSet = new Set(siswaList.map((s) => s.kelas).filter(Boolean));

    tabunganList.forEach((t) => {
      // Respect class filter
      if (selectedKelasFilter && t.kelas !== selectedKelasFilter) return;

      // Scoped strictly to teacher's account if not admin
      if (!isAdmin) {
        const isAllowed = allowedStudentIds.has(t.idSiswa) || allowedKelasSet.has(t.kelas);
        if (!isAllowed) return;
      }

      const tgl = t.tanggal || "Tanpa Tanggal";
      const mKey = getMonthKey(tgl);

      // Filter by selected year if active
      if (selectedTahunFilter && !mKey.startsWith(selectedTahunFilter)) return;

      // Search filter
      if (search) {
        const q = search.toLowerCase();
        const matchNama = t.namaSiswa.toLowerCase().includes(q);
        const matchKet = (t.keterangan || "").toLowerCase().includes(q);
        const matchKelas = t.kelas.toLowerCase().includes(q);
        if (!matchNama && !matchKet && !matchKelas) return;
      }

      if (!map.has(mKey)) {
        map.set(mKey, {
          bulanKey: mKey,
          totalMasuk: 0,
          totalKeluar: 0,
          transactions: [],
          siswaIds: new Set<string>(),
          kelasSet: new Set<string>(),
          daysSet: new Set<string>(),
          dailyMap: new Map(),
        });
      }

      const entry = map.get(mKey)!;
      const val = Number(t.nominal) || 0;
      if (t.jenis === 'masuk') {
        entry.totalMasuk += val;
      } else if (t.jenis === 'keluar') {
        entry.totalKeluar += val;
      }
      entry.transactions.push(t);
      entry.siswaIds.add(t.idSiswa);
      if (t.kelas) entry.kelasSet.add(t.kelas);
      if (tgl !== "Tanpa Tanggal") entry.daysSet.add(tgl);

      // Populate day breakdown within month
      if (!entry.dailyMap.has(tgl)) {
        entry.dailyMap.set(tgl, {
          tanggal: tgl,
          totalMasuk: 0,
          totalKeluar: 0,
          transactions: [],
          siswaIds: new Set<string>(),
          kelasSet: new Set<string>()
        });
      }
      const dEntry = entry.dailyMap.get(tgl)!;
      if (t.jenis === 'masuk') dEntry.totalMasuk += val;
      else if (t.jenis === 'keluar') dEntry.totalKeluar += val;
      dEntry.transactions.push(t);
      dEntry.siswaIds.add(t.idSiswa);
      if (t.kelas) dEntry.kelasSet.add(t.kelas);
    });

    const list: Array<{
      bulanKey: string;
      namaBulan: string;
      tahun: string;
      bulan: string;
      totalMasuk: number;
      totalKeluar: number;
      netto: number;
      totalTransaksi: number;
      totalSiswa: number;
      totalHariAktif: number;
      kelasList: string[];
      transactions: Tabungan[];
      dailyBreakdown: Array<{
        tanggal: string;
        totalMasuk: number;
        totalKeluar: number;
        netto: number;
        totalTransaksi: number;
        totalSiswa: number;
        kelasList: string[];
        transactions: Tabungan[];
      }>;
    }> = [];

    map.forEach((val, mKey) => {
      const dailyBreakdown = Array.from(val.dailyMap.values()).map(d => ({
        tanggal: d.tanggal,
        totalMasuk: d.totalMasuk,
        totalKeluar: d.totalKeluar,
        netto: d.totalMasuk - d.totalKeluar,
        totalTransaksi: d.transactions.length,
        totalSiswa: d.siswaIds.size,
        kelasList: Array.from(d.kelasSet).sort(),
        transactions: d.transactions.sort((a, b) => a.namaSiswa.localeCompare(b.namaSiswa))
      })).sort((a, b) => b.tanggal.localeCompare(a.tanggal));

      list.push({
        bulanKey: mKey,
        namaBulan: formatMonthIndo(mKey),
        tahun: mKey.split("-")[0] || "",
        bulan: mKey.split("-")[1] || "",
        totalMasuk: val.totalMasuk,
        totalKeluar: val.totalKeluar,
        netto: val.totalMasuk - val.totalKeluar,
        totalTransaksi: val.transactions.length,
        totalSiswa: val.siswaIds.size,
        totalHariAktif: val.daysSet.size,
        kelasList: Array.from(val.kelasSet).sort(),
        transactions: val.transactions.sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()),
        dailyBreakdown
      });
    });

    return list.sort((a, b) => b.bulanKey.localeCompare(a.bulanKey));
  }, [tabunganList, selectedKelasFilter, selectedTahunFilter, search, isAdmin, siswaList]);

  // Overall totals across the displayed monthly summaries
  const monthlyPeriodTotals = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    let totalTx = 0;
    const uniqueSiswa = new Set<string>();
    let totalHari = 0;

    monthlySummaries.forEach((m) => {
      masuk += m.totalMasuk;
      keluar += m.totalKeluar;
      totalTx += m.totalTransaksi;
      totalHari += m.totalHariAktif;
      m.transactions.forEach((t) => uniqueSiswa.add(t.idSiswa));
    });

    return {
      totalBulan: monthlySummaries.length,
      totalMasuk: masuk,
      totalKeluar: keluar,
      totalNetto: masuk - keluar,
      totalTransaksi: totalTx,
      totalSiswa: uniqueSiswa.size,
      totalHari
    };
  }, [monthlySummaries]);

  // Student-level Monthly Summary (Rekap Jumlah Setor dan Tarik Per Bulan untuk Per Siswa)
  const studentMonthlySummaries = useMemo(() => {
    const map = new Map<string, {
      id: string;
      idSiswa: string;
      namaSiswa: string;
      nisn: string;
      kelas: string;
      bulanKey: string;
      namaBulan: string;
      tahun: string;
      totalMasuk: number;
      totalKeluar: number;
      netto: number;
      totalTransaksi: number;
      transactions: Tabungan[];
    }>();

    const allowedStudentIds = new Set(siswaList.map((s) => s.id));
    const allowedKelasSet = new Set(siswaList.map((s) => s.kelas).filter(Boolean));
    const studentInfoMap = new Map<string, Siswa>(siswaList.map((s) => [s.id, s]));

    tabunganList.forEach((t) => {
      // Respect class filter
      if (selectedKelasFilter && t.kelas !== selectedKelasFilter) return;

      // Scoped strictly to teacher's account if not admin
      if (!isAdmin) {
        const isAllowed = allowedStudentIds.has(t.idSiswa) || allowedKelasSet.has(t.kelas);
        if (!isAllowed) return;
      }

      const tgl = t.tanggal || "Tanpa Tanggal";
      const mKey = getMonthKey(tgl);

      // Filter by selected year if active
      if (selectedTahunFilter && !mKey.startsWith(selectedTahunFilter)) return;

      // Filter by studentMonthlyBulanFilter if active
      if (studentMonthlyBulanFilter && mKey !== studentMonthlyBulanFilter) return;

      // Filter by specific student dropdown if active
      if (studentMonthlySiswaFilter && t.idSiswa !== studentMonthlySiswaFilter) return;

      // Global search & student monthly search
      const activeSearch = (studentMonthlySearch || search).trim().toLowerCase();
      if (activeSearch) {
        const sInfo = studentInfoMap.get(t.idSiswa);
        const matchNama = (t.namaSiswa || "").toLowerCase().includes(activeSearch);
        const matchNisn = (sInfo?.nisn || "").toLowerCase().includes(activeSearch);
        const matchKelas = (t.kelas || "").toLowerCase().includes(activeSearch);
        const matchKet = (t.keterangan || "").toLowerCase().includes(activeSearch);
        const monthLabel = formatMonthIndo(mKey).toLowerCase();
        const matchBulan = monthLabel.includes(activeSearch);
        if (!matchNama && !matchNisn && !matchKelas && !matchKet && !matchBulan) return;
      }

      const sInfo = studentInfoMap.get(t.idSiswa);
      const studentName = t.namaSiswa || sInfo?.nama || "Siswa";
      const studentKelas = t.kelas || sInfo?.kelas || "-";
      const studentNisn = sInfo?.nisn || "-";

      const key = `${t.idSiswa}_${mKey}`;
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          idSiswa: t.idSiswa,
          namaSiswa: studentName,
          nisn: studentNisn,
          kelas: studentKelas,
          bulanKey: mKey,
          namaBulan: formatMonthIndo(mKey),
          tahun: mKey.split("-")[0] || "",
          totalMasuk: 0,
          totalKeluar: 0,
          netto: 0,
          totalTransaksi: 0,
          transactions: [],
        });
      }

      const item = map.get(key)!;
      const val = Number(t.nominal) || 0;
      if (t.jenis === 'masuk') {
        item.totalMasuk += val;
      } else if (t.jenis === 'keluar') {
        item.totalKeluar += val;
      }
      item.totalTransaksi++;
      item.transactions.push(t);
    });

    const result = Array.from(map.values()).map((item) => ({
      ...item,
      netto: item.totalMasuk - item.totalKeluar,
      transactions: [...item.transactions].sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    }));

    // Sort by bulanKey desc, then student name asc
    return result.sort((a, b) => {
      const cmpMonth = b.bulanKey.localeCompare(a.bulanKey);
      if (cmpMonth !== 0) return cmpMonth;
      const cmpKelas = a.kelas.localeCompare(b.kelas, undefined, { numeric: true });
      if (cmpKelas !== 0) return cmpKelas;
      return a.namaSiswa.localeCompare(b.namaSiswa, "id", { sensitivity: "base" });
    });
  }, [
    tabunganList,
    siswaList,
    isAdmin,
    selectedKelasFilter,
    selectedTahunFilter,
    studentMonthlyBulanFilter,
    studentMonthlySiswaFilter,
    studentMonthlySearch,
    search,
  ]);

  // Totals for student-level monthly summary
  const studentMonthlyPeriodTotals = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    let totalTx = 0;
    const uniqueStudents = new Set<string>();
    const uniqueMonths = new Set<string>();

    studentMonthlySummaries.forEach((sm) => {
      masuk += sm.totalMasuk;
      keluar += sm.totalKeluar;
      totalTx += sm.totalTransaksi;
      uniqueStudents.add(sm.idSiswa);
      uniqueMonths.add(sm.bulanKey);
    });

    return {
      totalMasuk: masuk,
      totalKeluar: keluar,
      totalNetto: masuk - keluar,
      totalTransaksi: totalTx,
      totalSiswa: uniqueStudents.size,
      totalBulan: uniqueMonths.size,
      totalRows: studentMonthlySummaries.length,
    };
  }, [studentMonthlySummaries]);

  // Available unique months list for student-level monthly filter dropdown
  const availableStudentMonthlyMonths = useMemo(() => {
    const set = new Set<string>();
    tabunganList.forEach((t) => {
      if (t.tanggal) {
        const k = getMonthKey(t.tanggal);
        if (k && k !== "Tanpa Tanggal") set.add(k);
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [tabunganList]);

  // Toggle student monthly row expansion for viewing detailed individual transactions
  const toggleStudentMonthExpand = (key: string) => {
    setExpandedStudentMonths((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // List of active savers for "Siswa Menabung" Modal
  const activeSaversList = useMemo(() => {
    return siswaList
      .map((s) => {
        const bal = studentBalanceMap[s.id] || { masuk: 0, keluar: 0, saldo: 0 };
        const txCount = tabunganList.filter((t) => t.idSiswa === s.id).length;
        return {
          ...s,
          totalMasuk: bal.masuk,
          totalKeluar: bal.keluar,
          totalSaldo: bal.saldo,
          txCount
        };
      })
      .filter((s) => {
        // Must have recorded transactions or active balance
        if (s.txCount === 0 && s.totalSaldo === 0 && s.totalMasuk === 0) return false;
        if (modalSaverKelasFilter && s.kelas !== modalSaverKelasFilter) return false;
        if (modalSaverSearch) {
          const q = modalSaverSearch.toLowerCase();
          const matchNama = s.nama.toLowerCase().includes(q);
          const matchNisn = (s.nisn || "").toLowerCase().includes(q);
          if (!matchNama && !matchNisn) return false;
        }
        return true;
      })
      .sort((a, b) => b.totalSaldo - a.totalSaldo || a.nama.localeCompare(b.nama));
  }, [siswaList, studentBalanceMap, tabunganList, modalSaverKelasFilter, modalSaverSearch]);

  // Student Summaries for Rekap Per Siswa tab
  const studentSummaries = useMemo(() => {
    const list = siswaList.map((s) => {
      const bal = studentBalanceMap[s.id] || { masuk: 0, keluar: 0, saldo: 0 };
      return {
        ...s,
        totalMasuk: bal.masuk,
        totalKeluar: bal.keluar,
        totalSaldo: bal.saldo
      };
    });

    return list
      .filter((s) => {
        if (selectedKelasFilter && s.kelas !== selectedKelasFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          const matchNama = s.nama.toLowerCase().includes(q);
          const matchNisn = (s.nisn || "").toLowerCase().includes(q);
          if (!matchNama && !matchNisn) return false;
        }
        return true;
      })
      .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  }, [siswaList, studentBalanceMap, selectedKelasFilter, search]);

  // Handle batch input change for a student
  const handleInputChange = (siswaId: string, field: 'masuk' | 'keluar', value: any) => {
    setBatchInputs((prev) => ({
      ...prev,
      [siswaId]: {
        masuk: prev[siswaId]?.masuk ?? '',
        keluar: prev[siswaId]?.keluar ?? '',
        [field]: value
      }
    }));
  };

  // Helper to apply quick nominal to all students in selected class
  const handleApplyQuickNominalToAll = (field: 'masuk' | 'keluar', amount: number) => {
    setBatchInputs((prev) => {
      const updated = { ...prev };
      studentsInSelectedClass.forEach((s) => {
        updated[s.id] = {
          masuk: field === 'masuk' ? amount : (prev[s.id]?.masuk ?? ''),
          keluar: field === 'keluar' ? amount : (prev[s.id]?.keluar ?? '')
        };
      });
      return updated;
    });
  };

  // Reset batch inputs
  const handleResetBatchInputs = () => {
    setBatchInputs({});
  };

  // Calculate Batch Totals for Summary in Modal
  const batchSummary = useMemo(() => {
    let sumMasuk = 0;
    let sumKeluar = 0;
    let countActive = 0;

    Object.values(batchInputs).forEach((item: BatchInputItem) => {
      const m = Number(item.masuk) || 0;
      const k = Number(item.keluar) || 0;
      if (m > 0 || k > 0) {
        countActive++;
        sumMasuk += m;
        sumKeluar += k;
      }
    });

    return { sumMasuk, sumKeluar, countActive };
  }, [batchInputs]);

  // Helper to find exact duplicate transaction on the same date, student, nominal, and type
  const findMatchingExistingTransaction = (
    siswaId: string,
    siswaNama: string,
    tgl: string,
    jenis: 'masuk' | 'keluar',
    nominal: number
  ): Tabungan | undefined => {
    const normNama = (siswaNama || "").toLowerCase().trim();
    return tabunganList.find((t) => {
      if (t.tanggal !== tgl) return false;
      if (t.jenis !== jenis) return false;
      if (Number(t.nominal) !== Number(nominal)) return false;
      
      const matchId = t.idSiswa === siswaId;
      const matchNama = (t.namaSiswa || "").toLowerCase().trim() === normNama;
      return matchId || matchNama;
    });
  };

  // Helper to apply action to all duplicate items at once
  const handleSetAllDuplicateActions = (action: DuplicateAction) => {
    setDuplicateResolutions((prev) =>
      prev.map((item) => ({
        ...item,
        action
      }))
    );
  };

  // Helper to update individual duplicate action
  const handleSetDuplicateAction = (id: string, action: DuplicateAction) => {
    setDuplicateResolutions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, action } : item))
    );
  };

  // Execute the actual save for both non-duplicate items and duplicate items according to their resolution actions
  const executeSaveTransactions = async (
    nonDuplicates: Array<{
      siswa: Siswa;
      jenis: 'masuk' | 'keluar';
      nominal: number;
      keterangan: string;
    }>,
    resolutions: DuplicateResolutionItem[]
  ) => {
    setIsProcessingDuplicates(true);
    try {
      const timestamp = Date.now();
      let createdCount = 0;
      let accumulatedCount = 0;
      let overwrittenCount = 0;
      let skippedCount = 0;

      // 1. Process non-duplicates (always created as new documents)
      for (let i = 0; i < nonDuplicates.length; i++) {
        const item = nonDuplicates[i];
        const docId = `tab_${timestamp}_${i}_${item.siswa.id}`;
        const newDoc: Tabungan = {
          id: docId,
          tanggal,
          idSiswa: item.siswa.id,
          namaSiswa: item.siswa.nama,
          kelas: item.siswa.kelas,
          jenis: item.jenis,
          nominal: item.nominal,
          keterangan: item.keterangan,
          updatedAt: timestamp + i
        };
        await saveDocument(COLLECTIONS.TABUNGAN, docId, newDoc);
        createdCount++;
      }

      // 2. Process duplicates based on selected resolution action
      for (let j = 0; j < resolutions.length; j++) {
        const item = resolutions[j];
        const { action, record, existingTransaction } = item;

        if (action === 'new') {
          const docId = `tab_${timestamp}_dup_${j}_${record.siswa.id}`;
          const newDoc: Tabungan = {
            id: docId,
            tanggal,
            idSiswa: record.siswa.id,
            namaSiswa: record.siswa.nama,
            kelas: record.siswa.kelas,
            jenis: record.jenis,
            nominal: record.nominal,
            keterangan: record.keterangan ? `${record.keterangan} (Transaksi Tambahan)` : `Transaksi Tambahan`,
            updatedAt: timestamp + 500 + j
          };
          await saveDocument(COLLECTIONS.TABUNGAN, docId, newDoc);
          createdCount++;
        } else if (action === 'accumulate') {
          const newTotalNominal = Number(existingTransaction.nominal) + record.nominal;
          const currentKet = existingTransaction.keterangan || "";
          const noteAccum = `(+Rp ${record.nominal.toLocaleString('id-ID')} Diakumulasi)`;
          const updatedDoc: Tabungan = {
            ...existingTransaction,
            nominal: newTotalNominal,
            keterangan: currentKet ? `${currentKet} ${noteAccum}` : `Diakumulasikan ke Rp ${newTotalNominal.toLocaleString('id-ID')}`,
            updatedAt: timestamp + 500 + j
          };
          await saveDocument(COLLECTIONS.TABUNGAN, existingTransaction.id, updatedDoc);
          accumulatedCount++;
        } else if (action === 'overwrite') {
          const updatedDoc: Tabungan = {
            ...existingTransaction,
            nominal: record.nominal,
            keterangan: record.keterangan || existingTransaction.keterangan || `Ditransaksikan ulang`,
            updatedAt: timestamp + 500 + j
          };
          await saveDocument(COLLECTIONS.TABUNGAN, existingTransaction.id, updatedDoc);
          overwrittenCount++;
        } else if (action === 'skip') {
          skippedCount++;
        }
      }

      // Build informative message
      const details: string[] = [];
      if (createdCount > 0) details.push(`${createdCount} disimpan baru`);
      if (accumulatedCount > 0) details.push(`${accumulatedCount} diakumulasikan`);
      if (overwrittenCount > 0) details.push(`${overwrittenCount} ditimpa`);
      if (skippedCount > 0) details.push(`${skippedCount} dilewati`);

      const summaryText = details.length > 0 ? ` (${details.join(', ')})` : '';

      notifySimpanSuccess(`Berhasil memproses transaksi tabungan Kelas ${selectedKelasForm}!${summaryText}`);

      // Reset form & modals
      setBatchInputs({});
      setShowDuplicateModal(false);
      setDuplicateResolutions([]);
      setPendingNonDuplicates([]);
      setShowAddModal(false);
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyimpan transaksi tabungan.");
    } finally {
      setIsProcessingDuplicates(false);
    }
  };

  // Handle Batch Save Transactions for Class
  const handleSaveBatchTransactions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tanggal) {
      notifySimpanError("Silakan pilih tanggal transaksi.");
      return;
    }

    if (!selectedKelasForm) {
      notifySimpanError("Silakan pilih kelas terlebih dahulu.");
      return;
    }

    // Collect all valid transactions from batch inputs
    const recordsToSave: Array<{
      siswa: Siswa;
      jenis: 'masuk' | 'keluar';
      nominal: number;
      keterangan: string;
    }> = [];

    let overdraftError: string | null = null;

    studentsInSelectedClass.forEach((s) => {
      const input = batchInputs[s.id];
      if (!input) return;

      const valMasuk = Number(input.masuk) || 0;
      const valKeluar = Number(input.keluar) || 0;
      const currentSaldo = studentBalanceMap[s.id]?.saldo || 0;

      // Check overdraft for withdrawal
      if (valKeluar > 0 && valKeluar > currentSaldo) {
        overdraftError = `Saldo tabungan ${s.nama} tidak mencukupi. Penarikan: Rp ${valKeluar.toLocaleString('id-ID')}, Saldo saat ini: Rp ${currentSaldo.toLocaleString('id-ID')}.`;
      }

      if (valMasuk > 0) {
        recordsToSave.push({
          siswa: s,
          jenis: 'masuk',
          nominal: valMasuk,
          keterangan: `Setor Tabungan Kelas ${s.kelas}`
        });
      }

      if (valKeluar > 0) {
        recordsToSave.push({
          siswa: s,
          jenis: 'keluar',
          nominal: valKeluar,
          keterangan: `Tarik Tabungan Kelas ${s.kelas}`
        });
      }
    });

    if (overdraftError) {
      notifySimpanError(overdraftError);
      return;
    }

    if (recordsToSave.length === 0) {
      notifySimpanError("Belum ada nominal setor (masuk) atau tarik (keluar) yang diisi untuk siswa.");
      return;
    }

    // Check for duplicate transactions with exact same Date, Student Name, and Nominal
    const nonDuplicates: Array<{
      siswa: Siswa;
      jenis: 'masuk' | 'keluar';
      nominal: number;
      keterangan: string;
    }> = [];
    const duplicates: DuplicateResolutionItem[] = [];

    recordsToSave.forEach((item, idx) => {
      const existing = findMatchingExistingTransaction(
        item.siswa.id,
        item.siswa.nama,
        tanggal,
        item.jenis,
        item.nominal
      );

      if (existing) {
        duplicates.push({
          id: `dup_${item.siswa.id}_${item.jenis}_${idx}`,
          record: item,
          existingTransaction: existing,
          action: 'accumulate' // sensible smart default, user can toggle to 'new', 'overwrite', or 'skip'
        });
      } else {
        nonDuplicates.push(item);
      }
    });

    // If duplicate detected, open options modal
    if (duplicates.length > 0) {
      setPendingNonDuplicates(nonDuplicates);
      setDuplicateResolutions(duplicates);
      setShowDuplicateModal(true);
      return;
    }

    // Otherwise, direct execute save
    await executeSaveTransactions(recordsToSave, []);
  };

  // Start Edit Single Transaction
  const handleStartEdit = (item: Tabungan) => {
    setEditingItem(item);
    setEditTanggal(item.tanggal);
    setEditJenis(item.jenis);
    setEditNominal(item.nominal);
    setEditKeterangan(item.keterangan || "");
  };

  // Save Edit Single Transaction
  const handleSaveEdit = async () => {
    if (!editingItem || !editTanggal || editNominal === '' || Number(editNominal) <= 0) {
      notifyEditError("Silakan lengkapi tanggal dan nominal transaksi.");
      return;
    }

    try {
      const updatedItem: Tabungan = {
        ...editingItem,
        tanggal: editTanggal,
        jenis: editJenis,
        nominal: Number(editNominal),
        keterangan: editKeterangan.trim(),
        updatedAt: Date.now()
      };

      await saveDocument(COLLECTIONS.TABUNGAN, editingItem.id, updatedItem);
      notifyEditSuccess("Transaksi tabungan berhasil diperbarui!");
      setEditingItem(null);
    } catch (err: any) {
      notifyEditError(err.message || "Gagal memperbarui transaksi.");
    }
  };

  // Delete Transaction
  const handleDeleteTransaction = async (item: Tabungan) => {
    const confirmed = await confirmDeleteAlert(
      "Hapus Transaksi Tabungan?",
      `Hapus transaksi ${item.namaSiswa} sebesar Rp ${item.nominal.toLocaleString('id-ID')}?`
    );
    if (confirmed) {
      try {
        await deleteDocument(COLLECTIONS.TABUNGAN, item.id);
        notifyHapusSuccess("Transaksi tabungan berhasil dihapus.");
        setSelectedTransactionIds(prev => prev.filter(id => id !== item.id));
      } catch (err: any) {
        notifyHapusError(err.message || "Gagal menghapus transaksi.");
      }
    }
  };

  // Multi-select / Bulk Delete Handlers
  const handleToggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedTransactionIds(filteredTransactions.map(t => t.id));
    } else {
      setSelectedTransactionIds([]);
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedTransactionIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteTransactions = async () => {
    if (selectedTransactionIds.length === 0) return;

    const count = selectedTransactionIds.length;
    const confirmed = await confirmDeleteAlert(
      `Hapus ${count} Transaksi Terpilih?`,
      `Apakah Anda yakin ingin menghapus ${count} data riwayat transaksi tabungan sekaligus? Fitur ini memudahkan menghapus penginputan ganda/double.`
    );

    if (confirmed) {
      setIsBulkDeleting(true);
      try {
        for (const id of selectedTransactionIds) {
          await deleteDocument(COLLECTIONS.TABUNGAN, id);
        }
        notifyHapusSuccess(`Berhasil menghapus ${count} transaksi tabungan.`);
        setSelectedTransactionIds([]);
      } catch (err: any) {
        notifyHapusError(err.message || "Gagal menghapus transaksi terpilih.");
      } finally {
        setIsBulkDeleting(false);
      }
    }
  };

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <div className="w-full space-y-6">
      {/* View Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
            <PiggyBank className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              Tabungan Siswa
              <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 font-extrabold px-2 py-0.5 rounded-full border border-emerald-300/50">
                Akademik
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pencatatan transaksi setor & tarik tabungan harian seluruh siswa per kelas beserta rekap saldo real-time
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            if (!selectedKelasForm && kelasOptions.length > 0) {
              setSelectedKelasForm(kelasOptions[0]);
            }
            setShowAddModal(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Input Tabungan Per Kelas</span>
        </button>
      </div>

      {/* Account Mode & Scope Indicator Banner */}
      <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
        isAdmin
          ? "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 text-amber-950 dark:text-amber-200"
          : "bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/60 text-blue-950 dark:text-blue-200"
      }`}>
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isAdmin
              ? "bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300"
              : "bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300"
          }`}>
            {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black">
                {isAdmin ? "👑 Akun Administrator (Akses Keseluruhan)" : `👤 Akun Guru: ${currentUser?.nama || config?.Nama_Guru || "Guru Pengampu"}`}
              </span>
              <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                isAdmin
                  ? "bg-amber-200/80 text-amber-900 dark:bg-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700"
                  : "bg-blue-200/80 text-blue-900 dark:bg-blue-900 dark:text-blue-200 border border-blue-300 dark:border-blue-700"
              }`}>
                {isAdmin ? "Rekap Seluruh Kelas Sekolah" : `Binaan: ${teacherAssignedKelas.join(", ") || "Kelas Binaan"}`}
              </span>
            </div>
            <p className="text-[11px] opacity-80 mt-0.5">
              {isAdmin
                ? "Menampilkan rekapitulasi data setor, tarik, dan riwayat transaksi secara menyeluruh untuk seluruh kelas di sekolah."
                : `Menampilkan rekapitulasi data setor, tarik, dan riwayat transaksi tersinkron khusus kelas binaan akun Anda (${teacherAssignedKelas.join(", ") || "Kelas Anda"}).`}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setShowPrintDailyModal(true)}
            className="px-3 py-1.5 text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl shadow-2xs flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-600" />
            <span>Cetak Rekap Harian</span>
          </button>
        </div>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Setor (Masuk)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 mt-2">
            {formatRp(metrics.totalMasuk)}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Akumulasi uang masuk</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Tarik (Keluar)</span>
            <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-lg font-black text-red-600 dark:text-red-400 mt-2">
            {formatRp(metrics.totalKeluar)}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Akumulasi penarikan</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-emerald-300 dark:border-emerald-800 shadow-xs bg-gradient-to-br from-emerald-50/50 to-transparent dark:from-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">Total Saldo Seluruh Siswa</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-xl font-black text-slate-900 dark:text-white mt-2">
            {formatRp(metrics.totalSaldo)}
          </p>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5 block">Saldo bersih tersimpan</span>
        </div>

        <div 
          onClick={() => setShowSiswaMenabungModal(true)}
          className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs hover:border-emerald-500 dark:hover:border-emerald-500 cursor-pointer transition-all group"
          title="Klik untuk melihat daftar lengkap siswa yang menabung"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Siswa Menabung</span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-xl font-black text-slate-800 dark:text-white mt-2">
            {metrics.totalSiswaMenabung} <span className="text-xs font-normal text-slate-500">Siswa</span>
          </p>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold mt-0.5 flex items-center gap-1">
            <span>Klik lihat rincian</span>
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </span>
        </div>
      </div>

      {/* Main View Mode Selector Tabs & Search Filter Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700/60 pb-3">
          {/* Sub-tabs: Swapped order (Rekap Saldo Per Siswa on LEFT, Riwayat Transaksi on RIGHT) */}
          <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl w-fit">
            <button
              onClick={() => setActiveSubTab('rekap_siswa')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeSubTab === 'rekap_siswa'
                  ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Rekap Saldo Per Siswa ({studentSummaries.length})
            </button>
            <button
              onClick={() => setActiveSubTab('transaksi')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeSubTab === 'transaksi'
                  ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Riwayat Transaksi ({filteredTransactions.length})
            </button>
          </div>

          {/* Search & Select Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari siswa / ket..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <select
              value={selectedKelasFilter}
              onChange={(e) => setSelectedKelasFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="">Semua Kelas</option>
              {kelasOptions.map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>

            {activeSubTab === 'transaksi' && (
              <div className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Tgl:</span>
                <input
                  type="date"
                  value={selectedTanggalFilter}
                  onChange={(e) => setSelectedTanggalFilter(e.target.value)}
                  className="text-xs font-bold bg-transparent text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
                />
                {selectedTanggalFilter && (
                  <button
                    onClick={() => setSelectedTanggalFilter("")}
                    className="text-slate-400 hover:text-red-500 p-0.5 rounded-md cursor-pointer"
                    title="Reset Filter Tanggal"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Tab 1 (Left): Student Balance Summaries */}
        {activeSubTab === 'rekap_siswa' && (
          <div>
            {/* Mobile Cards (Visible on HP screens) */}
            <div className="block sm:hidden space-y-3">
              {studentSummaries.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs">
                  Tidak ada data siswa ditemukan.
                </div>
              ) : (
                studentSummaries.map((s) => (
                  <div key={s.id} className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">{s.nama}</h4>
                        <div className="text-[10px] text-slate-400 font-mono">NISN: {s.nisn || "-"}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-extrabold text-[10px] shrink-0">
                        Kelas {s.kelas}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs">
                      <div>
                        <span className="text-[9px] text-slate-400 font-semibold block uppercase">Setor</span>
                        <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-[11px]">{formatRp(s.totalMasuk)}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-semibold block uppercase">Tarik</span>
                        <span className="font-extrabold text-red-600 dark:text-red-400 text-[11px]">{formatRp(s.totalKeluar)}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-semibold block uppercase">Saldo Akhir</span>
                        <span className="font-black text-slate-900 dark:text-white text-[11px]">{formatRp(s.totalSaldo)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table (Visible on Tablets & Laptops) */}
            <div className="hidden sm:block overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    <th className="p-3 w-12 text-center">No</th>
                    <th className="p-3 whitespace-nowrap">NISN</th>
                    <th className="p-3 min-w-[180px]">Nama Siswa</th>
                    <th className="p-3 w-24 text-center">Kelas</th>
                    <th className="p-3 text-right">Total Setor (Masuk)</th>
                    <th className="p-3 text-right">Total Tarik (Keluar)</th>
                    <th className="p-3 text-right font-black">Total Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {studentSummaries.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        Tidak ada data siswa ditemukan.
                      </td>
                    </tr>
                  ) : (
                    studentSummaries.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                        <td className="p-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]">{s.nisn || "-"}</td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white">{s.nama}</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                            {s.kelas}
                          </span>
                        </td>
                        <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatRp(s.totalMasuk)}
                        </td>
                        <td className="p-3 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap">
                          {formatRp(s.totalKeluar)}
                        </td>
                        <td className="p-3 text-right font-black text-slate-900 dark:text-white text-sm whitespace-nowrap bg-emerald-50/30 dark:bg-emerald-950/20">
                          {formatRp(s.totalSaldo)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2 (Right): Transaction List */}
        {activeSubTab === 'transaksi' && (
          <div className="space-y-4">
            {/* Header Riwayat: Mode Selector (Rekap Setor & Tarik Per Bulan vs Per Hari vs Rincian Transaksi) & Cetak */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CalendarRange className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    Riwayat Transaksi Tabungan Siswa
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      {isAdmin ? "Semua Kelas Sekolah" : `Akun Guru (${teacherAssignedKelas.join(", ") || "Binaan"})`}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pilih tampilan rekap per bulan, rekap per hari (setor vs tarik), atau rincian per siswa
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-slate-100 dark:bg-slate-700/70 p-1 rounded-xl text-xs font-bold border border-slate-200/80 dark:border-slate-600">
                  <button
                    type="button"
                    onClick={() => setTransaksiViewMode('bulanan')}
                    className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all cursor-pointer ${
                      transaksiViewMode === 'bulanan'
                        ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs font-black"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <CalendarRange className="w-3.5 h-3.5" />
                    <span>Per Bulan ({monthlySummaries.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransaksiViewMode('bulanan_siswa')}
                    className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all cursor-pointer ${
                      transaksiViewMode === 'bulanan_siswa'
                        ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs font-black"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Bulanan Per Siswa ({studentMonthlySummaries.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransaksiViewMode('harian')}
                    className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all cursor-pointer ${
                      transaksiViewMode === 'harian'
                        ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs font-black"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <CalendarDays className="w-3.5 h-3.5" />
                    <span>Per Hari ({dailySummaries.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransaksiViewMode('detail')}
                    className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all cursor-pointer ${
                      transaksiViewMode === 'detail'
                        ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs font-black"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Rincian Siswa ({filteredTransactions.length})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPrintDailyModal(true)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Cetak / Unduh Rekap</span>
                </button>
              </div>
            </div>

            {/* Mode 0: TAMPILAN REKAP JUMLAH SETOR DAN TARIK PER BULAN */}
            {transaksiViewMode === 'bulanan' && (
              <div className="space-y-4">
                {/* 4 Mini Cards Summary Rekap Bulanan */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Bulan Bertransaksi</span>
                      <CalendarRange className="w-4 h-4 text-slate-500" />
                    </div>
                    <div className="text-lg font-black text-slate-900 dark:text-white">
                      {monthlyPeriodTotals.totalBulan} Bulan
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {monthlyPeriodTotals.totalTransaksi} Transaksi ({monthlyPeriodTotals.totalSiswa} Siswa)
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-emerald-600 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Setor (Masuk)</span>
                      <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      + {formatRp(monthlyPeriodTotals.totalMasuk)}
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                      Akumulasi setor tabungan bulanan
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-red-600 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Tarik (Keluar)</span>
                      <ArrowUpRight className="w-4 h-4 text-red-500" />
                    </div>
                    <div className="text-lg font-black text-red-600 dark:text-red-400">
                      - {formatRp(monthlyPeriodTotals.totalKeluar)}
                    </div>
                    <div className="text-[11px] text-red-700 dark:text-red-400 mt-0.5">
                      Akumulasi penarikan bulanan
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Netto Bulanan (Saldo)</span>
                      <Wallet className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className={`text-lg font-black ${
                      monthlyPeriodTotals.totalNetto >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}>
                      {monthlyPeriodTotals.totalNetto >= 0 ? "+" : "-"} {formatRp(Math.abs(monthlyPeriodTotals.totalNetto))}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {monthlyPeriodTotals.totalNetto >= 0 ? "Surplus tabungan akumulatif" : "Defisit penarikan akumulatif"}
                    </div>
                  </div>
                </div>

                {/* Sub-toolbar filter tahun & keterangan scope */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Filter Tahun:</span>
                    <select
                      value={selectedTahunFilter}
                      onChange={(e) => setSelectedTahunFilter(e.target.value)}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="">Semua Tahun ({availableYears.join(", ") || "Semua"})</option>
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>Tahun {yr}</option>
                      ))}
                    </select>
                    {selectedTahunFilter && (
                      <button
                        type="button"
                        onClick={() => setSelectedTahunFilter("")}
                        className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-bold cursor-pointer"
                      >
                        Reset Tahun
                      </button>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {isAdmin ? (
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Akses Admin: Rekapitulasi bulanan seluruh kelas sekolah
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                        Akses Guru: Rekapitulasi bulanan kelas binaan ({teacherAssignedKelas.join(", ") || "Kelas Binaan"})
                      </span>
                    )}
                  </div>
                </div>

                {/* Mobile Cards (Visible on Small Screens) */}
                <div className="block sm:hidden space-y-3">
                  {monthlySummaries.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                      Tidak ada transaksi bulanan yang sesuai filter.
                    </div>
                  ) : (
                    monthlySummaries.map((m) => (
                      <div
                        key={m.bulanKey}
                        className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-xs space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-black text-slate-900 dark:text-white capitalize">
                                {m.namaBulan}
                              </span>
                              {isMonthCurrent(m.bulanKey) && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                                  Bulan Ini
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {m.totalHariAktif} Hari Aktif • {m.totalTransaksi} Transaksi ({m.totalSiswa} Siswa)
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleMonthExpand(m.bulanKey)}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                          >
                            {expandedMonths[m.bulanKey] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>

                        {/* Kelas Tags */}
                        {m.kelasList.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {m.kelasList.map((k) => (
                              <span key={k} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                                Kelas {k}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* 3 Metric Grid */}
                        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-center">
                          <div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase">Setor</div>
                            <div className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                              +{formatRp(m.totalMasuk)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase">Tarik</div>
                            <div className="text-xs font-black text-red-600 dark:text-red-400 mt-0.5">
                              -{formatRp(m.totalKeluar)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase">Netto</div>
                            <div className={`text-xs font-black mt-0.5 ${
                              m.netto >= 0 ? "text-slate-900 dark:text-white" : "text-red-600 dark:text-red-400"
                            }`}>
                              {m.netto >= 0 ? "+" : "-"}{formatRp(Math.abs(m.netto))}
                            </div>
                          </div>
                        </div>

                        {/* Expanded Daily Breakdown for this month on mobile */}
                        {expandedMonths[m.bulanKey] && (
                          <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                              Rincian Transaksi Harian ({m.dailyBreakdown.length} Hari):
                            </div>
                            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                              {m.dailyBreakdown.map((d) => (
                                <div key={d.tanggal} className="p-2 rounded-xl bg-white dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 text-xs flex items-center justify-between">
                                  <div>
                                    <div className="font-bold text-slate-900 dark:text-white">
                                      {formatDateIndo(d.tanggal)}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {d.totalTransaksi} Tx • Kelas: {d.kelasList.join(", ") || "-"}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-emerald-600 font-bold text-[11px]">+{formatRp(d.totalMasuk)}</div>
                                    <div className="text-red-600 font-bold text-[11px]">-{formatRp(d.totalKeluar)}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setTransaksiViewMode('harian')}
                                className="w-full py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-xl text-center cursor-pointer"
                              >
                                Buka di Rekap Harian
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Table: Rekap Setor & Tarik Per Bulan */}
                <div className="hidden sm:block overflow-x-auto custom-scrollbar bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                        <th className="p-3 w-12 text-center">No</th>
                        <th className="p-3 min-w-[170px]">Bulan & Tahun</th>
                        <th className="p-3 w-28 text-center">Hari Aktif</th>
                        <th className="p-3 min-w-[160px]">Kelas Bertransaksi</th>
                        <th className="p-3 w-36 text-center">Jml Transaksi</th>
                        <th className="p-3 text-right min-w-[140px]">Total Setor (Masuk)</th>
                        <th className="p-3 text-right min-w-[140px]">Total Tarik (Keluar)</th>
                        <th className="p-3 text-right min-w-[140px]">Netto Bulanan</th>
                        <th className="p-3 w-36 text-center">Rincian Hari</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                      {monthlySummaries.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-8 text-center text-slate-400">
                            Tidak ada data transaksi bulanan yang sesuai dengan filter saat ini.
                          </td>
                        </tr>
                      ) : (
                        monthlySummaries.map((m, idx) => (
                          <React.Fragment key={m.bulanKey}>
                            <tr className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
                              expandedMonths[m.bulanKey] ? "bg-slate-50/90 dark:bg-slate-800/80" : ""
                            }`}>
                              <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                              <td className="p-3 font-bold text-slate-900 dark:text-white">
                                <div className="flex items-center space-x-2">
                                  <span className="capitalize">{m.namaBulan}</span>
                                  {isMonthCurrent(m.bulanKey) && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                                      Bulan Ini
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[11px]">
                                  {m.totalHariAktif} Hari
                                </span>
                              </td>
                              <td className="p-3">
                                <div className="flex flex-wrap gap-1">
                                  {m.kelasList.length === 0 ? (
                                    <span className="text-slate-400 italic text-[11px]">-</span>
                                  ) : (
                                    m.kelasList.map((k) => (
                                      <span
                                        key={k}
                                        className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold"
                                      >
                                        Kelas {k}
                                      </span>
                                    ))
                                  )}
                                </div>
                              </td>
                              <td className="p-3 text-center font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                <div>{m.totalTransaksi} Transaksi</div>
                                <div className="text-[10px] text-slate-400 font-normal">({m.totalSiswa} Siswa)</div>
                              </td>
                              <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                + {formatRp(m.totalMasuk)}
                              </td>
                              <td className="p-3 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap">
                                - {formatRp(m.totalKeluar)}
                              </td>
                              <td className="p-3 text-right whitespace-nowrap">
                                <span className={`font-black text-xs px-2 py-1 rounded-lg ${
                                  m.netto >= 0
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                }`}>
                                  {m.netto >= 0 ? "+" : "-"} {formatRp(Math.abs(m.netto))}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => toggleMonthExpand(m.bulanKey)}
                                  className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center space-x-1 mx-auto transition-all cursor-pointer"
                                >
                                  <span>{m.dailyBreakdown.length} Hari</span>
                                  {expandedMonths[m.bulanKey] ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                                  )}
                                </button>
                              </td>
                            </tr>

                            {/* Sub-row: Accordion Daily Breakdown for this month */}
                            {expandedMonths[m.bulanKey] && (
                              <tr className="bg-slate-50/50 dark:bg-slate-900/40">
                                <td colSpan={9} className="p-4 pl-12">
                                  <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                        <CalendarDays className="w-4 h-4 text-emerald-600" />
                                        <span>Rincian Transaksi Harian pada Bulan {m.namaBulan}</span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setTransaksiViewMode('harian')}
                                        className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                                      >
                                        Lihat di Rekap Harian Lengkap &rarr;
                                      </button>
                                    </div>

                                    <table className="w-full text-left text-xs border-collapse">
                                      <thead>
                                        <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-700 text-[11px] font-bold">
                                          <th className="py-1.5 px-2">Tanggal</th>
                                          <th className="py-1.5 px-2">Kelas</th>
                                          <th className="py-1.5 px-2 text-center">Jml Transaksi</th>
                                          <th className="py-1.5 px-2 text-right">Setor (Masuk)</th>
                                          <th className="py-1.5 px-2 text-right">Tarik (Keluar)</th>
                                          <th className="py-1.5 px-2 text-right">Netto Harian</th>
                                          <th className="py-1.5 px-2 text-center">Aksi</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                        {m.dailyBreakdown.map((d) => (
                                          <tr key={d.tanggal} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                            <td className="py-2 px-2 font-bold text-slate-800 dark:text-slate-200">
                                              {formatDateIndo(d.tanggal)}
                                            </td>
                                            <td className="py-2 px-2 text-slate-600 dark:text-slate-400">
                                              {d.kelasList.join(", ") || "-"}
                                            </td>
                                            <td className="py-2 px-2 text-center font-bold text-slate-700 dark:text-slate-300">
                                              {d.totalTransaksi} Tx ({d.totalSiswa} Siswa)
                                            </td>
                                            <td className="py-2 px-2 text-right font-bold text-emerald-600">
                                              +{formatRp(d.totalMasuk)}
                                            </td>
                                            <td className="py-2 px-2 text-right font-bold text-red-600">
                                              -{formatRp(d.totalKeluar)}
                                            </td>
                                            <td className="py-2 px-2 text-right font-bold text-slate-900 dark:text-white">
                                              {d.netto >= 0 ? `+ ${formatRp(d.netto)}` : `- ${formatRp(Math.abs(d.netto))}`}
                                            </td>
                                            <td className="py-2 px-2 text-center">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setSelectedTanggalFilter(d.tanggal);
                                                  setTransaksiViewMode('detail');
                                                }}
                                                className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 transition-colors cursor-pointer"
                                              >
                                                Rincian Siswa
                                              </button>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))
                      )}
                    </tbody>
                    {monthlySummaries.length > 0 && (
                      <tfoot>
                        <tr className="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-black text-slate-900 dark:text-white text-xs">
                          <td colSpan={4} className="p-3 text-center uppercase tracking-wider">
                            Total Akumulasi ({monthlyPeriodTotals.totalBulan} Bulan Aktif)
                          </td>
                          <td className="p-3 text-center">
                            {monthlyPeriodTotals.totalTransaksi} Transaksi ({monthlyPeriodTotals.totalSiswa} Siswa)
                          </td>
                          <td className="p-3 text-right text-emerald-600 dark:text-emerald-400">
                            + {formatRp(monthlyPeriodTotals.totalMasuk)}
                          </td>
                          <td className="p-3 text-right text-red-600 dark:text-red-400">
                            - {formatRp(monthlyPeriodTotals.totalKeluar)}
                          </td>
                          <td className="p-3 text-right">
                            <span className={`px-2 py-1 rounded-lg ${
                              monthlyPeriodTotals.totalNetto >= 0
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                            }`}>
                              {monthlyPeriodTotals.totalNetto >= 0 ? "+" : "-"} {formatRp(Math.abs(monthlyPeriodTotals.totalNetto))}
                            </span>
                          </td>
                          <td className="p-3 text-center text-slate-400 text-[11px]">
                            {monthlyPeriodTotals.totalHari} Hari Aktif
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            )}

            {/* Mode 1: TAMPILAN REKAP JUMLAH SETOR DAN TARIK PER BULAN UNTUK PER SISWA (DILENGKAPI PENCARIAN & AKSES AKUN) */}
            {transaksiViewMode === 'bulanan_siswa' && (
              <div className="space-y-4">
                {/* 4 Mini Cards Summary Rekap Bulanan Per Siswa */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Siswa Terdaftar</span>
                      <Users className="w-4 h-4 text-slate-500" />
                    </div>
                    <div className="text-lg font-black text-slate-900 dark:text-white">
                      {studentMonthlyPeriodTotals.totalSiswa} Siswa
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {studentMonthlyPeriodTotals.totalRows} Rekap Data Bulanan ({studentMonthlyPeriodTotals.totalBulan} Bulan Aktif)
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-emerald-600 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Setor (Masuk)</span>
                      <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      +{formatRp(studentMonthlyPeriodTotals.totalMasuk)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Total penerimaan tabungan siswa
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-red-600 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Tarik (Keluar)</span>
                      <ArrowUpRight className="w-4 h-4 text-red-500" />
                    </div>
                    <div className="text-lg font-black text-red-600 dark:text-red-400">
                      -{formatRp(studentMonthlyPeriodTotals.totalKeluar)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Total penarikan tabungan siswa
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Netto Akumulatif</span>
                      <Wallet className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className={`text-lg font-black ${
                      studentMonthlyPeriodTotals.totalNetto >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}>
                      {studentMonthlyPeriodTotals.totalNetto >= 0 ? "+" : "-"} {formatRp(Math.abs(studentMonthlyPeriodTotals.totalNetto))}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {studentMonthlyPeriodTotals.totalTransaksi} Transaksi Keseluruhan
                    </div>
                  </div>
                </div>

                {/* Toolbar Pencarian & Filter Khusus Rekap Bulanan Siswa */}
                <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Role Indicator */}
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-bold">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                          Akses Admin: Rekap Bulanan Seluruh Siswa Sekolah
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-900 dark:bg-blue-950/60 dark:text-blue-200 border border-blue-200 dark:border-blue-800 font-bold">
                          <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                          Akses Guru: Rekap Bulanan Khusus Siswa Binaan ({teacherAssignedKelas.join(", ") || "Kelas Binaan"})
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-400">
                      Menampilkan <strong className="text-slate-800 dark:text-slate-100">{studentMonthlySummaries.length}</strong> baris rekap bulanan siswa
                    </div>
                  </div>

                  {/* Filter Row: Input Pencarian, Filter Bulan, Filter Siswa, Filter Tahun */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                    {/* Search Input */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={studentMonthlySearch}
                        onChange={(e) => setStudentMonthlySearch(e.target.value)}
                        placeholder="Cari nama, NISN, kelas..."
                        className="w-full text-xs pl-8.5 pr-7 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                      {studentMonthlySearch && (
                        <button
                          type="button"
                          onClick={() => setStudentMonthlySearch("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Filter Bulan */}
                    <div>
                      <select
                        value={studentMonthlyBulanFilter}
                        onChange={(e) => setStudentMonthlyBulanFilter(e.target.value)}
                        className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-semibold"
                      >
                        <option value="">Semua Bulan ({availableStudentMonthlyMonths.length} Bulan)</option>
                        {availableStudentMonthlyMonths.map((m) => (
                          <option key={m} value={m}>
                            {formatMonthIndo(m)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Filter Siswa Spesifik */}
                    <div>
                      <select
                        value={studentMonthlySiswaFilter}
                        onChange={(e) => setStudentMonthlySiswaFilter(e.target.value)}
                        className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-semibold"
                      >
                        <option value="">Semua Siswa</option>
                        {siswaList
                          .filter((s) => !selectedKelasFilter || s.kelas === selectedKelasFilter)
                          .sort((a, b) => a.nama.localeCompare(b.nama))
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.nama} ({s.kelas ? `Kls ${s.kelas}` : "-"})
                            </option>
                          ))}
                      </select>
                    </div>

                    {/* Filter Tahun & Reset */}
                    <div className="flex items-center space-x-2">
                      <select
                        value={selectedTahunFilter}
                        onChange={(e) => setSelectedTahunFilter(e.target.value)}
                        className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-semibold"
                      >
                        <option value="">Semua Tahun</option>
                        {availableYears.map((yr) => (
                          <option key={yr} value={yr}>Tahun {yr}</option>
                        ))}
                      </select>

                      {(studentMonthlySearch || studentMonthlyBulanFilter || studentMonthlySiswaFilter || selectedTahunFilter) && (
                        <button
                          type="button"
                          onClick={() => {
                            setStudentMonthlySearch("");
                            setStudentMonthlyBulanFilter("");
                            setStudentMonthlySiswaFilter("");
                            setSelectedTahunFilter("");
                          }}
                          className="px-2.5 py-2 text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors shrink-0 cursor-pointer"
                          title="Reset semua filter pencarian bulanan siswa"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mobile Cards: Rekap Bulanan Siswa */}
                <div className="block sm:hidden space-y-3">
                  {studentMonthlySummaries.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                      Tidak ada data rekap setor & tarik bulanan siswa yang sesuai dengan pencarian atau filter.
                    </div>
                  ) : (
                    studentMonthlySummaries.map((sm) => {
                      const isExpanded = expandedStudentMonths[sm.id];
                      return (
                        <div
                          key={sm.id}
                          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-xs space-y-3"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                                {sm.namaSiswa}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                                <span>NISN: {sm.nisn || "-"}</span>
                                <span>•</span>
                                <span className="font-bold text-slate-700 dark:text-slate-300">Kelas {sm.kelas}</span>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold border border-emerald-200/60 dark:border-emerald-800">
                              {sm.namaBulan}
                            </span>
                          </div>

                          {/* 3 Metric Grid */}
                          <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-center">
                            <div>
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Setor (Masuk)</div>
                              <div className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                                +{formatRp(sm.totalMasuk)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Tarik (Keluar)</div>
                              <div className="text-xs font-black text-red-600 dark:text-red-400 mt-0.5">
                                -{formatRp(sm.totalKeluar)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Netto Bulanan</div>
                              <div className={`text-xs font-black mt-0.5 ${
                                sm.netto >= 0 ? "text-slate-900 dark:text-white" : "text-red-600 dark:text-red-400"
                              }`}>
                                {sm.netto >= 0 ? "+" : "-"}{formatRp(Math.abs(sm.netto))}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1 text-xs">
                            <span className="text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                              {sm.totalTransaksi} Transaksi tercatat
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleStudentMonthExpand(sm.id)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <span>{isExpanded ? "Tutup Rincian" : "Lihat Rincian"}</span>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>

                          {/* Expanded Transaction List */}
                          {isExpanded && (
                            <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                              <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                Riwayat Transaksi {sm.namaBulan}:
                              </div>
                              <div className="space-y-1.5 max-h-52 overflow-y-auto custom-scrollbar">
                                {sm.transactions.map((tx) => (
                                  <div
                                    key={tx.id}
                                    className="p-2 rounded-xl bg-white dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 text-xs flex items-center justify-between"
                                  >
                                    <div>
                                      <div className="font-bold text-slate-800 dark:text-slate-200">
                                        {formatDateIndo(tx.tanggal)}
                                      </div>
                                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                        {tx.keterangan || (tx.jenis === "masuk" ? "Setoran tabungan" : "Penarikan tabungan")}
                                      </div>
                                    </div>
                                    <div className="text-right font-black">
                                      {tx.jenis === "masuk" ? (
                                        <span className="text-emerald-600 dark:text-emerald-400">+{formatRp(tx.nominal)}</span>
                                      ) : (
                                        <span className="text-red-600 dark:text-red-400">-{formatRp(tx.nominal)}</span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop Table: Rekap Setor & Tarik Bulanan Per Siswa */}
                <div className="hidden sm:block overflow-x-auto bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                        <th className="p-3 font-bold text-center w-12">No</th>
                        <th className="p-3 font-bold whitespace-nowrap">NISN</th>
                        <th className="p-3 font-bold min-w-[170px]">Nama Siswa</th>
                        <th className="p-3 font-bold text-center w-20">Kelas</th>
                        <th className="p-3 font-bold min-w-[140px]">Bulan & Tahun</th>
                        <th className="p-3 font-bold text-center w-24">Jml Tx</th>
                        <th className="p-3 font-bold text-right min-w-[130px]">Total Setor (Masuk)</th>
                        <th className="p-3 font-bold text-right min-w-[130px]">Total Tarik (Keluar)</th>
                        <th className="p-3 font-bold text-right min-w-[130px]">Netto Bulanan</th>
                        <th className="p-3 font-bold text-center w-28">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {studentMonthlySummaries.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="p-8 text-center text-slate-400">
                            <div className="flex flex-col items-center justify-center space-y-2">
                              <Users className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                              <p className="font-semibold text-sm">Tidak ada data rekap bulanan siswa yang cocok.</p>
                              <p className="text-xs text-slate-500">Silakan sesuaikan kata kunci pencarian atau filter bulan/kelas Anda.</p>
                              {(studentMonthlySearch || studentMonthlyBulanFilter || studentMonthlySiswaFilter || selectedTahunFilter) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStudentMonthlySearch("");
                                    setStudentMonthlyBulanFilter("");
                                    setStudentMonthlySiswaFilter("");
                                    setSelectedTahunFilter("");
                                  }}
                                  className="mt-2 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs hover:bg-emerald-100 cursor-pointer transition-colors"
                                >
                                  Reset Filter Pencarian
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        studentMonthlySummaries.map((sm, index) => {
                          const isExpanded = expandedStudentMonths[sm.id];
                          return (
                            <React.Fragment key={sm.id}>
                              <tr 
                                onClick={() => toggleStudentMonthExpand(sm.id)}
                                className={`hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer ${
                                  isExpanded ? "bg-slate-50/80 dark:bg-slate-700/40" : ""
                                }`}
                              >
                                <td className="p-3 text-center">
                                  <div className="flex items-center justify-center space-x-1">
                                    <span className="text-slate-400 font-medium text-[11px]">{index + 1}</span>
                                    <button 
                                      type="button" 
                                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                      aria-label={isExpanded ? "Tutup detail" : "Buka detail"}
                                    >
                                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-emerald-600" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                    </button>
                                  </div>
                                </td>
                                <td className="p-3 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                                  {sm.nisn || "-"}
                                </td>
                                <td className="p-3 font-bold text-slate-900 dark:text-white">
                                  {sm.namaSiswa}
                                </td>
                                <td className="p-3 text-center">
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[11px]">
                                    Kelas {sm.kelas}
                                  </span>
                                </td>
                                <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                                  <div className="flex items-center space-x-1.5">
                                    <CalendarRange className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>{sm.namaBulan}</span>
                                  </div>
                                </td>
                                <td className="p-3 text-center font-bold text-slate-700 dark:text-slate-300">
                                  {sm.totalTransaksi} Tx
                                </td>
                                <td className="p-3 text-right font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                  + {formatRp(sm.totalMasuk)}
                                </td>
                                <td className="p-3 text-right font-black text-red-600 dark:text-red-400 whitespace-nowrap">
                                  - {formatRp(sm.totalKeluar)}
                                </td>
                                <td className="p-3 text-right font-black whitespace-nowrap">
                                  <span className={`px-2 py-1 rounded-lg text-xs ${
                                    sm.netto >= 0
                                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                      : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                  }`}>
                                    {sm.netto >= 0 ? "+" : "-"} {formatRp(Math.abs(sm.netto))}
                                  </span>
                                </td>
                                <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center justify-center space-x-1.5">
                                    <button
                                      type="button"
                                      onClick={() => toggleStudentMonthExpand(sm.id)}
                                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950 dark:hover:text-emerald-300 text-[11px] font-bold transition-colors cursor-pointer"
                                      title="Lihat rincian transaksi siswa pada bulan ini"
                                    >
                                      {isExpanded ? "Tutup" : "Rincian"}
                                    </button>
                                  </div>
                                </td>
                              </tr>

                              {/* Accordion Row: Breakdown Transaksi Individual Siswa pada Bulan Terkait */}
                              {isExpanded && (
                                <tr className="bg-slate-50/90 dark:bg-slate-900/60">
                                  <td colSpan={10} className="p-3 sm:px-6">
                                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
                                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                                          <span>Rincian Riwayat Transaksi {sm.namaSiswa} ({sm.namaBulan})</span>
                                        </div>
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                          Total: {sm.transactions.length} Transaksi • Setor: <strong className="text-emerald-600">+{formatRp(sm.totalMasuk)}</strong> • Tarik: <strong className="text-red-600">-{formatRp(sm.totalKeluar)}</strong>
                                        </div>
                                      </div>

                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left text-xs border-collapse">
                                          <thead>
                                            <tr className="border-b border-slate-100 dark:border-slate-700 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                              <th className="py-1.5 px-2">Tanggal</th>
                                              <th className="py-1.5 px-2">Jenis Transaksi</th>
                                              <th className="py-1.5 px-2 text-right">Nominal</th>
                                              <th className="py-1.5 px-2">Keterangan</th>
                                              <th className="py-1.5 px-2 text-center w-20">Aksi</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                                            {sm.transactions.map((tx) => (
                                              <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                                                <td className="py-1.5 px-2 font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                                  {formatDateIndo(tx.tanggal)}
                                                </td>
                                                <td className="py-1.5 px-2">
                                                  {tx.jenis === "masuk" ? (
                                                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                                                      <ArrowDownLeft className="w-3 h-3" /> Setor
                                                    </span>
                                                  ) : (
                                                    <span className="inline-flex items-center gap-1 font-bold text-red-600 dark:text-red-400">
                                                      <ArrowUpRight className="w-3 h-3" /> Tarik
                                                    </span>
                                                  )}
                                                </td>
                                                <td className="py-1.5 px-2 text-right font-black whitespace-nowrap">
                                                  {tx.jenis === "masuk" ? (
                                                    <span className="text-emerald-600 dark:text-emerald-400">+{formatRp(tx.nominal)}</span>
                                                  ) : (
                                                    <span className="text-red-600 dark:text-red-400">-{formatRp(tx.nominal)}</span>
                                                  )}
                                                </td>
                                                <td className="py-1.5 px-2 text-slate-500 dark:text-slate-400 italic">
                                                  {tx.keterangan || "-"}
                                                </td>
                                                <td className="py-1.5 px-2 text-center whitespace-nowrap">
                                                  <div className="flex items-center justify-center space-x-2">
                                                    <button
                                                      type="button"
                                                      onClick={() => handleStartEdit(tx)}
                                                      className="text-blue-600 hover:text-blue-800 p-0.5 cursor-pointer"
                                                      title="Edit transaksi"
                                                    >
                                                      <Pencil className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => handleDeleteTransaction(tx)}
                                                      className="text-red-600 hover:text-red-800 p-0.5 cursor-pointer"
                                                      title="Hapus transaksi"
                                                    >
                                                      <Trash2 className="w-3 h-3" />
                                                    </button>
                                                  </div>
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                    {studentMonthlySummaries.length > 0 && (
                      <tfoot>
                        <tr className="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-black text-slate-900 dark:text-white text-xs">
                          <td colSpan={5} className="p-3 text-center uppercase tracking-wider">
                            Total Akumulasi ({studentMonthlyPeriodTotals.totalRows} Rekap Bulanan Siswa)
                          </td>
                          <td className="p-3 text-center">
                            {studentMonthlyPeriodTotals.totalTransaksi} Tx
                          </td>
                          <td className="p-3 text-right text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            + {formatRp(studentMonthlyPeriodTotals.totalMasuk)}
                          </td>
                          <td className="p-3 text-right text-red-600 dark:text-red-400 whitespace-nowrap">
                            - {formatRp(studentMonthlyPeriodTotals.totalKeluar)}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <span className={`px-2 py-1 rounded-lg ${
                              studentMonthlyPeriodTotals.totalNetto >= 0
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                            }`}>
                              {studentMonthlyPeriodTotals.totalNetto >= 0 ? "+" : "-"} {formatRp(Math.abs(studentMonthlyPeriodTotals.totalNetto))}
                            </span>
                          </td>
                          <td className="p-3 text-center text-slate-400 text-[11px]">
                            {studentMonthlyPeriodTotals.totalSiswa} Siswa
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            )}

            {/* Mode 2: TAMPILAN REKAP JUMLAH SETOR DAN TARIK PER HARI */}
            {transaksiViewMode === 'harian' && (
              <div className="space-y-4">
                {/* 4 Mini Cards Summary Rekap Harian */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Hari Bertransaksi</span>
                      <Calendar className="w-4 h-4 text-slate-500" />
                    </div>
                    <div className="text-lg font-black text-slate-900 dark:text-white">
                      {dailyPeriodTotals.totalHari} Hari
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {dailyPeriodTotals.totalTransaksi} Transaksi ({dailyPeriodTotals.totalSiswa} Siswa)
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-emerald-600 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Setor (Masuk)</span>
                      <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      + {formatRp(dailyPeriodTotals.totalMasuk)}
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                      Dana masuk tabungan periode ini
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-red-600 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Tarik (Keluar)</span>
                      <ArrowUpRight className="w-4 h-4 text-red-500" />
                    </div>
                    <div className="text-lg font-black text-red-600 dark:text-red-400">
                      - {formatRp(dailyPeriodTotals.totalKeluar)}
                    </div>
                    <div className="text-[11px] text-red-700 dark:text-red-400 mt-0.5">
                      Dana penarikan tabungan periode ini
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center justify-between text-blue-600 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Netto Harian (Saldo)</span>
                      <Wallet className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className={`text-lg font-black ${dailyPeriodTotals.totalNetto >= 0 ? "text-blue-600 dark:text-blue-400" : "text-amber-600 dark:text-amber-400"}`}>
                      {dailyPeriodTotals.totalNetto >= 0 ? `+ ${formatRp(dailyPeriodTotals.totalNetto)}` : `- ${formatRp(Math.abs(dailyPeriodTotals.totalNetto))}`}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {dailyPeriodTotals.totalNetto >= 0 ? "Surplus tabungan" : "Defisit penarikan"}
                    </div>
                  </div>
                </div>

                {/* Filter Tanggal Info Banner (If active) */}
                {selectedTanggalFilter && (
                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl text-xs text-blue-900 dark:text-blue-200">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      <span>
                        Menampilkan rekapitulasi transaksi pada tanggal: <strong className="font-black">{formatDateIndo(selectedTanggalFilter)}</strong>
                      </span>
                    </div>
                    <button
                      onClick={() => setSelectedTanggalFilter("")}
                      className="px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors cursor-pointer"
                    >
                      Hapus Filter (Tampilkan Semua Hari)
                    </button>
                  </div>
                )}

                {/* Mobile Cards for Daily Totals (Visible on HP screens) */}
                <div className="block lg:hidden space-y-3">
                  {dailySummaries.length === 0 ? (
                    <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-400">
                      <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="font-bold text-sm">Belum ada transaksi pada tanggal ini</p>
                      <p className="text-xs mt-1">Coba sesuaikan filter kelas atau tanggal di atas</p>
                    </div>
                  ) : (
                    dailySummaries.map((day) => (
                      <div
                        key={day.tanggal}
                        className={`bg-white dark:bg-slate-800 rounded-2xl border shadow-xs overflow-hidden transition-all ${
                          isDateToday(day.tanggal)
                            ? "border-emerald-400 dark:border-emerald-600"
                            : "border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-slate-900 dark:text-white">
                                  {formatDateIndo(day.tanggal)}
                                </span>
                                {isDateToday(day.tanggal) && (
                                  <span className="text-[10px] font-black px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 rounded-full">
                                    Hari Ini
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {day.kelasList.map((k) => (
                                  <span
                                    key={k}
                                    className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-md"
                                  >
                                    Kelas {k}
                                  </span>
                                ))}
                                <span className="text-[10px] text-slate-400 self-center">
                                  • {day.totalTransaksi} Transaksi ({day.totalSiswa} Siswa)
                                </span>
                              </div>
                            </div>

                            <button
                              onClick={() => toggleDayExpand(day.tanggal)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-700 rounded-xl transition-all cursor-pointer"
                              title="Lihat Rincian Siswa"
                            >
                              {expandedDays[day.tanggal] ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>

                          {/* 3-Column Daily Metrics */}
                          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 text-center">
                            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl">
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block">
                                Setor (Masuk)
                              </span>
                              <span className="text-xs font-black text-emerald-800 dark:text-emerald-300">
                                + {formatRp(day.totalMasuk)}
                              </span>
                            </div>
                            <div className="p-2 bg-red-50 dark:bg-red-950/30 rounded-xl">
                              <span className="text-[10px] font-bold text-red-700 dark:text-red-400 block">
                                Tarik (Keluar)
                              </span>
                              <span className="text-xs font-black text-red-800 dark:text-red-300">
                                - {formatRp(day.totalKeluar)}
                              </span>
                            </div>
                            <div className="p-2 bg-slate-100 dark:bg-slate-700/60 rounded-xl">
                              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block">
                                Netto Hari
                              </span>
                              <span
                                className={`text-xs font-black ${
                                  day.netto >= 0
                                    ? "text-slate-900 dark:text-white"
                                    : "text-red-600 dark:text-red-400"
                                }`}
                              >
                                {day.netto >= 0 ? `+ ${formatRp(day.netto)}` : `- ${formatRp(Math.abs(day.netto))}`}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Accordion Rincian Siswa Mobile */}
                        {expandedDays[day.tanggal] && (
                          <div className="bg-slate-50 dark:bg-slate-900/80 p-3.5 border-t border-slate-200 dark:border-slate-700 space-y-2 animate-in fade-in">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300 pb-1">
                              <span>Rincian Siswa ({day.transactions.length})</span>
                              <button
                                onClick={() => {
                                  setSelectedTanggalFilter(day.tanggal);
                                  setTransaksiViewMode('detail');
                                }}
                                className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                Buka di Tabel Rinci →
                              </button>
                            </div>
                            <div className="space-y-1.5">
                              {day.transactions.map((tx) => (
                                <div
                                  key={tx.id}
                                  className="flex items-center justify-between p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
                                >
                                  <div>
                                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                      <span>{tx.namaSiswa}</span>
                                      <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 dark:bg-slate-700 rounded text-slate-600 dark:text-slate-300">
                                        Kelas {tx.kelas}
                                      </span>
                                    </div>
                                    <span className="text-[11px] text-slate-400 block mt-0.5">
                                      {tx.keterangan || "Tidak ada keterangan"}
                                    </span>
                                  </div>
                                  <div className="text-right">
                                    <span
                                      className={`font-black block text-xs ${
                                        tx.jenis === 'masuk'
                                          ? "text-emerald-600 dark:text-emerald-400"
                                          : "text-red-600 dark:text-red-400"
                                      }`}
                                    >
                                      {tx.jenis === 'masuk' ? `+ ${formatRp(tx.nominal)}` : `- ${formatRp(tx.nominal)}`}
                                    </span>
                                    <span className="text-[10px] text-slate-400 uppercase font-bold">
                                      {tx.jenis === 'masuk' ? "Setor" : "Tarik"}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Table for Daily Totals */}
                <div className="hidden lg:block bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                          <th className="p-3.5 text-center w-12">No</th>
                          <th className="p-3.5 min-w-[170px]">Hari & Tanggal</th>
                          <th className="p-3.5 min-w-[130px]">Kelas Bertransaksi</th>
                          <th className="p-3.5 text-center min-w-[140px]">Jml Transaksi</th>
                          <th className="p-3.5 text-right min-w-[140px] text-emerald-600 dark:text-emerald-400">
                            Total Setor (Masuk)
                          </th>
                          <th className="p-3.5 text-right min-w-[140px] text-red-600 dark:text-red-400">
                            Total Tarik (Keluar)
                          </th>
                          <th className="p-3.5 text-right min-w-[140px] text-slate-900 dark:text-white">
                            Netto Harian
                          </th>
                          <th className="p-3.5 text-center w-36">Rincian Siswa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                        {dailySummaries.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="p-8 text-center text-slate-400">
                              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                              <p className="font-bold">Belum ada transaksi tabungan yang tercatat</p>
                              <p className="text-[11px] mt-0.5">Silakan lakukan input tabungan per kelas terlebih dahulu</p>
                            </td>
                          </tr>
                        ) : (
                          dailySummaries.map((day, idx) => (
                            <React.Fragment key={day.tanggal}>
                              <tr
                                className={`transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-700/40 ${
                                  isDateToday(day.tanggal)
                                    ? "bg-emerald-50/30 dark:bg-emerald-950/20 font-semibold"
                                    : ""
                                }`}
                              >
                                <td className="p-3.5 text-center font-bold text-slate-400">
                                  {idx + 1}
                                </td>
                                <td className="p-3.5">
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-slate-900 dark:text-white">
                                      {formatDateIndo(day.tanggal)}
                                    </span>
                                    {isDateToday(day.tanggal) && (
                                      <span className="text-[10px] font-black px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 rounded-full border border-emerald-300/60">
                                        Hari Ini
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="p-3.5">
                                  <div className="flex flex-wrap gap-1">
                                    {day.kelasList.map((k) => (
                                      <span
                                        key={k}
                                        className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md"
                                      >
                                        Kelas {k}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="p-3.5 text-center font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                  {day.totalTransaksi} Tx ({day.totalSiswa} Siswa)
                                </td>
                                <td className="p-3.5 text-right font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                  + {formatRp(day.totalMasuk)}
                                </td>
                                <td className="p-3.5 text-right font-black text-red-600 dark:text-red-400 whitespace-nowrap">
                                  - {formatRp(day.totalKeluar)}
                                </td>
                                <td className="p-3.5 text-right font-black text-slate-900 dark:text-white whitespace-nowrap">
                                  <span
                                    className={`px-2 py-1 rounded-lg ${
                                      day.netto >= 0
                                        ? "bg-slate-100 dark:bg-slate-700/80 text-slate-900 dark:text-white"
                                        : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                                    }`}
                                  >
                                    {day.netto >= 0 ? `+ ${formatRp(day.netto)}` : `- ${formatRp(Math.abs(day.netto))}`}
                                  </span>
                                </td>
                                <td className="p-3.5 text-center whitespace-nowrap">
                                  <div className="flex items-center justify-center space-x-1.5">
                                    <button
                                      type="button"
                                      onClick={() => toggleDayExpand(day.tanggal)}
                                      className="px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg flex items-center space-x-1 transition-all cursor-pointer"
                                      title="Buka / Tutup Rincian Siswa"
                                    >
                                      {expandedDays[day.tanggal] ? (
                                        <>
                                          <ChevronUp className="w-3.5 h-3.5" />
                                          <span>Tutup</span>
                                        </>
                                      ) : (
                                        <>
                                          <ChevronDown className="w-3.5 h-3.5" />
                                          <span>Rincian ({day.totalTransaksi})</span>
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedTanggalFilter(day.tanggal);
                                        setTransaksiViewMode('detail');
                                      }}
                                      className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                                      title="Saring tanggal ini di tabel detail"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>

                              {/* Nested Sub-table Accordion: Student Details for this Day */}
                              {expandedDays[day.tanggal] && (
                                <tr className="bg-slate-50/90 dark:bg-slate-900/80 border-y border-slate-200 dark:border-slate-700 animate-in fade-in">
                                  <td colSpan={8} className="p-4 pl-12">
                                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xs">
                                      <div className="px-4 py-2.5 bg-slate-100/70 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                        <div className="flex items-center space-x-2">
                                          <Users className="w-4 h-4 text-emerald-600" />
                                          <span className="text-xs font-black text-slate-900 dark:text-white">
                                            Daftar Siswa Bertransaksi pada {formatDateIndo(day.tanggal)} ({day.totalTransaksi} Transaksi)
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedTanggalFilter(day.tanggal);
                                            setTransaksiViewMode('detail');
                                          }}
                                          className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center space-x-1 cursor-pointer"
                                        >
                                          <span>Buka di Menu Tabel Lengkap</span>
                                          <ArrowUpRight className="w-3.5 h-3.5" />
                                        </button>
                                      </div>

                                      <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                          <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold">
                                            <th className="p-2.5 text-center w-10">No</th>
                                            <th className="p-2.5">Nama Siswa</th>
                                            <th className="p-2.5 text-center w-20">Kelas</th>
                                            <th className="p-2.5 text-center w-24">Jenis</th>
                                            <th className="p-2.5 text-right">Nominal</th>
                                            <th className="p-2.5 text-right">Saldo Saat Ini</th>
                                            <th className="p-2.5">Keterangan</th>
                                            <th className="p-2.5 text-center w-20">Aksi</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                          {day.transactions.map((tx, txIdx) => {
                                            const studentBalance = studentBalanceMap[tx.idSiswa]?.saldo || 0;
                                            return (
                                              <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                                                <td className="p-2.5 text-center text-slate-400 font-semibold">{txIdx + 1}</td>
                                                <td className="p-2.5 font-bold text-slate-900 dark:text-white">{tx.namaSiswa}</td>
                                                <td className="p-2.5 text-center font-bold text-slate-600 dark:text-slate-300">{tx.kelas}</td>
                                                <td className="p-2.5 text-center">
                                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                                    tx.jenis === 'masuk'
                                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                      : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                                  }`}>
                                                    {tx.jenis === 'masuk' ? 'Setor' : 'Tarik'}
                                                  </span>
                                                </td>
                                                <td className={`p-2.5 text-right font-black ${
                                                  tx.jenis === 'masuk' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                                                }`}>
                                                  {tx.jenis === 'masuk' ? `+ ${formatRp(tx.nominal)}` : `- ${formatRp(tx.nominal)}`}
                                                </td>
                                                <td className="p-2.5 text-right font-semibold text-slate-700 dark:text-slate-300">
                                                  {formatRp(studentBalance)}
                                                </td>
                                                <td className="p-2.5 text-slate-500 italic">
                                                  {tx.keterangan || "-"}
                                                </td>
                                                <td className="p-2.5 text-center">
                                                  <div className="flex items-center justify-center space-x-1">
                                                    <button
                                                      onClick={() => handleStartEdit(tx)}
                                                      className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                                                      title="Edit Transaksi"
                                                    >
                                                      <Pencil className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                      onClick={() => handleDeleteTransaction(tx)}
                                                      className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                                                      title="Hapus Transaksi"
                                                    >
                                                      <Trash2 className="w-3 h-3" />
                                                    </button>
                                                  </div>
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          ))
                        )}
                      </tbody>

                      {/* Grand Total Footer */}
                      {dailySummaries.length > 0 && (
                        <tfoot>
                          <tr className="bg-slate-100/90 dark:bg-slate-900/90 border-t-2 border-slate-300 dark:border-slate-600 font-black text-xs text-slate-900 dark:text-white">
                            <td colSpan={3} className="p-3.5 text-center uppercase tracking-wider">
                              Total Akumulasi Periode ({dailySummaries.length} Hari)
                            </td>
                            <td className="p-3.5 text-center font-bold">
                              {dailyPeriodTotals.totalTransaksi} Transaksi
                            </td>
                            <td className="p-3.5 text-right text-emerald-600 dark:text-emerald-400">
                              + {formatRp(dailyPeriodTotals.totalMasuk)}
                            </td>
                            <td className="p-3.5 text-right text-red-600 dark:text-red-400">
                              - {formatRp(dailyPeriodTotals.totalKeluar)}
                            </td>
                            <td className="p-3.5 text-right text-slate-900 dark:text-white">
                              {formatRp(dailyPeriodTotals.totalNetto)}
                            </td>
                            <td className="p-3.5 text-center text-[10px] text-slate-500 font-bold">
                              {dailyPeriodTotals.totalSiswa} Siswa Aktif
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Mode 2: TAMPILAN RINCIAN TRANSAKSI PER SISWA */}
            {transaksiViewMode === 'detail' && (
              <div className="space-y-3">
                {/* Info Bar Filter & Total Setor-Tarik Saat Ini */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Menampilkan <strong className="text-slate-900 dark:text-white">{filteredTransactions.length}</strong> transaksi siswa
                    </span>
                    {selectedTanggalFilter && (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300 rounded-md font-bold">
                        📅 {formatDateIndo(selectedTanggalFilter)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-3 font-bold">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      Setor: +{formatRp(metrics.totalMasuk)}
                    </span>
                    <span className="text-red-600 dark:text-red-400">
                      Tarik: -{formatRp(metrics.totalKeluar)}
                    </span>
                    <span className="text-slate-900 dark:text-white">
                      Saldo: {formatRp(metrics.totalSaldo)}
                    </span>
                  </div>
                </div>

                {/* Bulk Actions Floating Bar */}
                {selectedTransactionIds.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-red-50 dark:bg-red-950/50 border-2 border-red-300 dark:border-red-800 rounded-2xl animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                        {selectedTransactionIds.length}
                      </div>
                      <div>
                        <span className="text-xs font-black text-red-900 dark:text-red-200 block">
                          {selectedTransactionIds.length} Transaksi Siswa Dipilih
                        </span>
                        <span className="text-[11px] text-red-700 dark:text-red-400">
                          Gunakan untuk menghapus transaksi ganda / salah input sekaligus
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setSelectedTransactionIds([])}
                        className="px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                      >
                        Batal Pilih
                      </button>
                      <button
                        onClick={handleBulkDeleteTransactions}
                        disabled={isBulkDeleting}
                        className="px-4 py-1.5 text-xs font-black text-white bg-red-600 hover:bg-red-700 active:scale-95 disabled:opacity-50 rounded-xl shadow-md flex items-center space-x-1.5 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{isBulkDeleting ? "Menghapus..." : `Hapus (${selectedTransactionIds.length}) Transaksi`}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Mobile Cards (Visible on HP screens) */}
                <div className="block sm:hidden space-y-3">
                  {filteredTransactions.length > 0 && (
                    <div className="flex items-center justify-between px-1 py-1 text-xs">
                      <label className="flex items-center space-x-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={selectedTransactionIds.length === filteredTransactions.length && filteredTransactions.length > 0}
                          onChange={(e) => handleToggleSelectAll(e.target.checked)}
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <span>Pilih Semua ({filteredTransactions.length})</span>
                      </label>
                      {selectedTransactionIds.length > 0 && (
                        <span className="text-[11px] font-extrabold text-red-600 dark:text-red-400">
                          {selectedTransactionIds.length} terpilih
                        </span>
                      )}
                    </div>
                  )}

                  {filteredTransactions.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs">
                      Belum ada data transaksi tabungan yang tercatat.
                    </div>
                  ) : (
                    filteredTransactions.map((item) => {
                      const studentSaldo = studentBalanceMap[item.idSiswa]?.saldo || 0;
                      const isSelected = selectedTransactionIds.includes(item.id);
                      return (
                        <div 
                          key={item.id} 
                          className={`p-3.5 rounded-2xl border transition-all space-y-2 ${
                            isSelected 
                              ? "bg-red-50/70 dark:bg-red-950/40 border-red-300 dark:border-red-800"
                              : "bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700/80"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelectOne(item.id)}
                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-emerald-600" />
                                {item.tanggal}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                                Kelas {item.kelas}
                              </span>
                              <button onClick={() => handleStartEdit(item)} className="p-1 text-blue-600 cursor-pointer" title="Edit">
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => handleDeleteTransaction(item)} className="p-1 text-red-600 cursor-pointer" title="Hapus">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="font-extrabold text-xs text-slate-900 dark:text-white pl-6">{item.namaSiswa}</div>
                          <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs">
                            <div>
                              <span className="text-[9px] text-slate-400 block font-semibold uppercase">Nominal ({item.jenis})</span>
                              <span className={`font-black text-xs ${item.jenis === 'masuk' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                                {item.jenis === 'masuk' ? `+ ${formatRp(item.nominal)}` : `- ${formatRp(item.nominal)}`}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[9px] text-slate-400 block font-semibold uppercase">Saldo Siswa</span>
                              <span className="font-black text-slate-900 dark:text-white text-xs">{formatRp(studentSaldo)}</span>
                            </div>
                          </div>
                          {item.keterangan && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 italic bg-white dark:bg-slate-800 p-1.5 rounded-lg border border-slate-200/60 dark:border-slate-700/50">
                              {item.keterangan}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop Table (Visible on Tablets & Laptops) */}
                <div className="hidden sm:block overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                        <th className="p-3 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={selectedTransactionIds.length === filteredTransactions.length && filteredTransactions.length > 0}
                            onChange={(e) => handleToggleSelectAll(e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            title="Pilih Semua Transaksi"
                          />
                        </th>
                        <th className="p-3 w-10 text-center">No</th>
                        <th className="p-3 whitespace-nowrap">Tanggal</th>
                        <th className="p-3 min-w-[160px]">Nama Siswa</th>
                        <th className="p-3 w-20 text-center">Kelas</th>
                        <th className="p-3 text-right">Masuk (Setor)</th>
                        <th className="p-3 text-right">Keluar (Tarik)</th>
                        <th className="p-3 text-right">Total Saldo Siswa</th>
                        <th className="p-3 min-w-[140px]">Keterangan</th>
                        <th className="p-3 w-20 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                      {filteredTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="p-8 text-center text-slate-400">
                            Belum ada data transaksi tabungan yang tercatat.
                          </td>
                        </tr>
                      ) : (
                        filteredTransactions.map((item, idx) => {
                          const studentSaldo = studentBalanceMap[item.idSiswa]?.saldo || 0;
                          const isSelected = selectedTransactionIds.includes(item.id);
                          return (
                            <tr 
                              key={item.id} 
                              className={`transition-colors ${
                                isSelected 
                                  ? "bg-red-50/60 dark:bg-red-950/30" 
                                  : "hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                              }`}
                            >
                              <td className="p-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleSelectOne(item.id)}
                                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                />
                              </td>
                              <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                              <td className="p-3 whitespace-nowrap font-bold text-slate-700 dark:text-slate-300">
                                {item.tanggal}
                              </td>
                              <td className="p-3 font-bold text-slate-900 dark:text-white">
                                {item.namaSiswa}
                              </td>
                              <td className="p-3 text-center">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                                  {item.kelas}
                                </span>
                              </td>
                              <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                {item.jenis === 'masuk' ? formatRp(item.nominal) : '-'}
                              </td>
                              <td className="p-3 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap">
                                {item.jenis === 'keluar' ? formatRp(item.nominal) : '-'}
                              </td>
                              <td className="p-3 text-right font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                                {formatRp(studentSaldo)}
                              </td>
                              <td className="p-3 text-slate-500 dark:text-slate-400 max-w-[180px] truncate">
                                {item.keterangan || "-"}
                              </td>
                              <td className="p-3">
                                <div className="flex items-center justify-center space-x-1.5">
                                  <button
                                    onClick={() => handleStartEdit(item)}
                                    className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                                    title="Edit Transaksi"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTransaction(item)}
                                    className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                                    title="Hapus Transaksi"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Add Batch Class Transaction */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center shrink-0">
                  <PiggyBank className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Input Tabungan Siswa Per Kelas</h3>
                  <p className="text-xs text-slate-500">Tampilkan semua siswa dalam kelas untuk pengisian cepat nominal masuk & keluar harian</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBatchTransactions} className="flex flex-col flex-1 overflow-hidden">
              {/* Top Controls: Date and Class Selection */}
              <div className="p-5 bg-emerald-50/40 dark:bg-emerald-950/20 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4 shrink-0">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Tanggal Transaksi *
                    </label>
                    <input
                      type="date"
                      value={tanggal}
                      onChange={(e) => setTanggal(e.target.value)}
                      className="px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Pilih Kelas *
                    </label>
                    <select
                      value={selectedKelasForm}
                      onChange={(e) => setSelectedKelasForm(e.target.value)}
                      className="px-4 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500 min-w-[150px]"
                      required
                    >
                      {kelasOptions.map((k) => (
                        <option key={k} value={k}>
                          Kelas {k}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleResetBatchInputs}
                    className="px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center space-x-1.5 transition-colors"
                    title="Kosongkan Semua Input"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Form</span>
                  </button>
                </div>
              </div>

              {/* Quick Nominal Presets Bar */}
              <div className="px-5 py-2.5 bg-slate-100/60 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-600 dark:text-slate-300 flex items-center gap-1 text-[11px]">
                    <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                    Pilihan Nominal Masuk (Set semua):
                  </span>
                  {[2000, 5000, 10000, 20000, 50000, 100000].map((amt) => (
                    <button
                      key={`masuk-${amt}`}
                      type="button"
                      onClick={() => handleApplyQuickNominalToAll('masuk', amt)}
                      className="px-2 py-0.5 text-[11px] font-bold bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 rounded-lg border border-emerald-300 dark:border-emerald-700 transition-colors cursor-pointer"
                    >
                      +Rp {amt.toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-600 dark:text-slate-300 flex items-center gap-1 text-[11px]">
                    <Wallet className="w-3.5 h-3.5 text-red-600" />
                    Nominal Keluar (Set semua):
                  </span>
                  {[2000, 5000, 10000, 20000, 50000, 100000].map((amt) => (
                    <button
                      key={`keluar-${amt}`}
                      type="button"
                      onClick={() => handleApplyQuickNominalToAll('keluar', amt)}
                      className="px-2 py-0.5 text-[11px] font-bold bg-red-100 hover:bg-red-200 dark:bg-red-950 dark:hover:bg-red-900 text-red-800 dark:text-red-300 rounded-lg border border-red-300 dark:border-red-700 transition-colors cursor-pointer"
                    >
                      -Rp {amt.toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Table of Students in the Selected Class */}
              <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
                {studentsInSelectedClass.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 space-y-2">
                    <Users className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
                    <p className="font-bold">Tidak ada siswa terdaftar di Kelas {selectedKelasForm || '-'}.</p>
                    <p className="text-xs">Silakan pilih kelas lain atau tambahkan siswa di menu Kelola Data Siswa.</p>
                  </div>
                ) : (
                  <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-xs">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-extrabold uppercase tracking-wider">
                          <th className="p-3 w-10 text-center">No</th>
                          <th className="p-3 min-w-[180px]">Nama Siswa</th>
                          <th className="p-3 w-28 text-right">Saldo Saat Ini</th>
                          <th className="p-3 min-w-[220px] text-emerald-700 dark:text-emerald-400">Nominal Masuk (Setor)</th>
                          <th className="p-3 min-w-[220px] text-red-700 dark:text-red-400">Nominal Keluar (Tarik)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                        {studentsInSelectedClass.map((s, idx) => {
                          const currentSaldo = studentBalanceMap[s.id]?.saldo || 0;
                          const input = batchInputs[s.id] || { masuk: '', keluar: '' };

                          const isMasukDuplicate = Boolean(
                            input.masuk &&
                            Number(input.masuk) > 0 &&
                            findMatchingExistingTransaction(s.id, s.nama, tanggal, 'masuk', Number(input.masuk))
                          );

                          const isKeluarDuplicate = Boolean(
                            input.keluar &&
                            Number(input.keluar) > 0 &&
                            findMatchingExistingTransaction(s.id, s.nama, tanggal, 'keluar', Number(input.keluar))
                          );

                          return (
                            <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                              <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                              <td className="p-3">
                                <div className="font-bold text-slate-900 dark:text-white text-xs">{s.nama}</div>
                                <div className="text-[10px] text-slate-400 font-mono">NISN: {s.nisn || '-'}</div>
                              </td>
                              <td className="p-3 text-right font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {formatRp(currentSaldo)}
                              </td>
                              <td className="p-3">
                                <div className="space-y-1.5">
                                  <div className="relative">
                                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">Rp</span>
                                    <input
                                      type="number"
                                      placeholder="0"
                                      value={input.masuk}
                                      onChange={(e) => handleInputChange(s.id, 'masuk', e.target.value ? Number(e.target.value) : '')}
                                      className={`w-full pl-8 pr-2.5 py-1.5 text-xs font-bold border rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                                        isMasukDuplicate ? 'border-amber-400 dark:border-amber-600 ring-1 ring-amber-400/40' : 'border-emerald-300 dark:border-emerald-800'
                                      }`}
                                      min={0}
                                    />
                                  </div>
                                  {isMasukDuplicate && (
                                    <div className="flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
                                      <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                                      <span>Sudah ada transaksi Rp {Number(input.masuk).toLocaleString('id-ID')} di tgl ini</span>
                                    </div>
                                  )}
                                  <div className="flex flex-wrap gap-1">
                                    {[2000, 5000, 10000, 20000, 50000, 100000].map((amt) => (
                                      <button
                                        key={`chip-m-${amt}`}
                                        type="button"
                                        onClick={() => handleInputChange(s.id, 'masuk', amt)}
                                        className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 dark:text-emerald-300 rounded-md border border-emerald-200 dark:border-emerald-800 transition-colors"
                                      >
                                        +{amt >= 1000 ? `${amt / 1000}rb` : amt}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </td>
                              <td className="p-3">
                                <div className="space-y-1.5">
                                  <div className="relative">
                                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-red-600 dark:text-red-400">Rp</span>
                                    <input
                                      type="number"
                                      placeholder="0"
                                      value={input.keluar}
                                      onChange={(e) => handleInputChange(s.id, 'keluar', e.target.value ? Number(e.target.value) : '')}
                                      className={`w-full pl-8 pr-2.5 py-1.5 text-xs font-bold border rounded-xl bg-red-50/40 dark:bg-red-950/20 text-red-800 dark:text-red-200 focus:outline-none focus:ring-2 focus:ring-red-500 ${
                                        isKeluarDuplicate ? 'border-amber-400 dark:border-amber-600 ring-1 ring-amber-400/40' : 'border-red-300 dark:border-red-800'
                                      }`}
                                      min={0}
                                    />
                                  </div>
                                  {isKeluarDuplicate && (
                                    <div className="flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
                                      <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                                      <span>Sudah ada transaksi Rp {Number(input.keluar).toLocaleString('id-ID')} di tgl ini</span>
                                    </div>
                                  )}
                                  <div className="flex flex-wrap gap-1">
                                    {[2000, 5000, 10000, 20000, 50000, 100000].map((amt) => (
                                      <button
                                        key={`chip-k-${amt}`}
                                        type="button"
                                        onClick={() => handleInputChange(s.id, 'keluar', amt)}
                                        className="px-1.5 py-0.5 text-[10px] font-bold bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/60 dark:hover:bg-red-900 dark:text-red-300 rounded-md border border-red-200 dark:border-red-800 transition-colors"
                                      >
                                        -{amt >= 1000 ? `${amt / 1000}rb` : amt}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Modal Footer: Live Batch Metrics & Save Button */}
              <div className="p-5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
                <div className="flex items-center space-x-4 text-xs">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-slate-400 font-medium">Siswa Ter-input:</span>
                    <span className="font-extrabold text-slate-800 dark:text-white bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded-md">
                      {batchSummary.countActive} Siswa
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-slate-400 font-medium">Total Masuk:</span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                      {formatRp(batchSummary.sumMasuk)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-slate-400 font-medium">Total Keluar:</span>
                    <span className="font-extrabold text-red-600 dark:text-red-400">
                      {formatRp(batchSummary.sumKeluar)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-xl cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl shadow-md cursor-pointer flex items-center space-x-2 transition-all"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Semua Transaksi Kelas {selectedKelasForm}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Single Transaction */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Edit Transaksi - {editingItem.namaSiswa}</h3>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={editTanggal}
                  onChange={(e) => setEditTanggal(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Jenis Transaksi</label>
                <select
                  value={editJenis}
                  onChange={(e) => setEditJenis(e.target.value as 'masuk' | 'keluar')}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="masuk">Masuk (Setoran)</option>
                  <option value="keluar">Keluar (Penarikan)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Nominal (Rp)</label>
                <input
                  type="number"
                  value={editNominal}
                  onChange={(e) => setEditNominal(e.target.value ? Number(e.target.value) : '')}
                  className="w-full px-3 py-2 text-sm font-extrabold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Keterangan</label>
                <input
                  type="text"
                  value={editKeterangan}
                  onChange={(e) => setEditKeterangan(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 text-xs font-bold text-slate-500 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Daftar Siswa Yang Menabung */}
      {showSiswaMenabungModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    Daftar Siswa Yang Menabung
                    <span className="text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-extrabold px-2 py-0.5 rounded-full">
                      {activeSaversList.length} Siswa
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Rincian saldo, total setoran, penarikan, serta kelas siswa yang memiliki aktivitas tabungan
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSiswaMenabungModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Controls: Search & Class Filter */}
            <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[200px] flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama atau NISN..."
                  value={modalSaverSearch}
                  onChange={(e) => setModalSaverSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-blue-500"
                />
              </div>

              <select
                value={modalSaverKelasFilter}
                onChange={(e) => setModalSaverKelasFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 outline-none"
              >
                <option value="">Semua Kelas</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            </div>

            {/* Modal Body: Student Savers List */}
            <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-3">
              {activeSaversList.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                  Tidak ada data siswa menabung yang cocok dengan kriteria pencarian.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase text-[10px] tracking-wider">
                        <th className="p-3 w-10 text-center">No</th>
                        <th className="p-3">Nama Siswa</th>
                        <th className="p-3 w-20 text-center">Kelas</th>
                        <th className="p-3 text-right">Total Setor</th>
                        <th className="p-3 text-right">Total Tarik</th>
                        <th className="p-3 text-right font-black">Saldo Akhir</th>
                        <th className="p-3 text-center">Transaksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                      {activeSaversList.map((s, idx) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                          <td className="p-3">
                            <div className="font-extrabold text-slate-900 dark:text-white">{s.nama}</div>
                            <div className="text-[10px] text-slate-400 font-mono">NISN: {s.nisn || "-"}</div>
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-extrabold text-[10px]">
                              Kelas {s.kelas}
                            </span>
                          </td>
                          <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                            {formatRp(s.totalMasuk)}
                          </td>
                          <td className="p-3 text-right font-bold text-red-600 dark:text-red-400 font-mono">
                            {formatRp(s.totalKeluar)}
                          </td>
                          <td className="p-3 text-right font-black text-slate-900 dark:text-white font-mono bg-emerald-50/30 dark:bg-emerald-950/20 text-sm">
                            {formatRp(s.totalSaldo)}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[10px]">
                              {s.txCount} kali
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between">
              <div className="text-xs text-slate-500 font-medium">
                Menampilkan <strong>{activeSaversList.length}</strong> siswa dengan catatan tabungan.
              </div>
              <button
                onClick={() => setShowSiswaMenabungModal(false)}
                className="px-5 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-700 dark:hover:bg-slate-600 rounded-xl transition-all cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pilihan Transaksi Duplikat (Nominal, Tanggal & Nama Sama) */}
      {showDuplicateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-amber-300 dark:border-amber-700/60 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-amber-100 dark:border-amber-950/50 bg-amber-50/80 dark:bg-amber-950/30">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    Konfirmasi Transaksi Duplikat / Sama
                    <span className="text-[10px] bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200 font-extrabold px-2 py-0.5 rounded-full">
                      {duplicateResolutions.length} Terdeteksi
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ditemukan transaksi dengan Tanggal ({tanggal}), Nama Siswa, dan Nominal yang sama persis dengan yang sudah tersimpan.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDuplicateModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-amber-100/50 dark:hover:bg-amber-900/30 transition-colors"
                title="Batal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Bulk Action Selector Bar */}
            <div className="p-3.5 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-1.5 font-bold text-slate-600 dark:text-slate-300 text-[11px]">
                <Layers className="w-3.5 h-3.5 text-amber-600" />
                <span>Pilih Cepat untuk Semua Transaksi Duplikat:</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSetAllDuplicateActions('accumulate')}
                  className="px-2.5 py-1 text-[11px] font-bold bg-blue-100 hover:bg-blue-200 text-blue-800 dark:bg-blue-950 dark:hover:bg-blue-900 dark:text-blue-300 rounded-lg border border-blue-300 dark:border-blue-700 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Semua: Akumulasikan (+)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllDuplicateActions('new')}
                  className="px-2.5 py-1 text-[11px] font-bold bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:hover:bg-emerald-900 dark:text-emerald-300 rounded-lg border border-emerald-300 dark:border-emerald-700 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <CopyPlus className="w-3 h-3" />
                  <span>Semua: Tambah Baru</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllDuplicateActions('overwrite')}
                  className="px-2.5 py-1 text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950 dark:hover:bg-amber-900 dark:text-amber-300 rounded-lg border border-amber-300 dark:border-amber-700 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Semua: Timpa</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllDuplicateActions('skip')}
                  className="px-2.5 py-1 text-[11px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 rounded-lg border border-slate-300 dark:border-slate-600 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <SkipForward className="w-3 h-3" />
                  <span>Semua: Lewati</span>
                </button>
              </div>
            </div>

            {/* List of Duplicate Items */}
            <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-3.5">
              {duplicateResolutions.map((item, idx) => {
                const existingNom = Number(item.existingTransaction.nominal) || 0;
                const newNom = item.record.nominal;
                const accumulatedTotal = existingNom + newNom;

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-700/80 pb-2.5">
                      <div className="flex items-center space-x-2.5">
                        <span className="w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="font-extrabold text-xs text-slate-900 dark:text-white">
                            {item.record.siswa.nama}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Kelas {item.record.siswa.kelas} &bull; NISN: {item.record.siswa.nisn || '-'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold text-[10px] uppercase ${
                            item.record.jenis === 'masuk'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                          }`}
                        >
                          {item.record.jenis === 'masuk' ? 'Setoran' : 'Penarikan'}: {formatRp(newNom)}
                        </span>
                      </div>
                    </div>

                    {/* Comparison details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block uppercase">Data Sudah Tersimpan:</span>
                        <div className="font-extrabold text-slate-700 dark:text-slate-300 mt-0.5">
                          Tgl {item.existingTransaction.tanggal} &bull; {item.existingTransaction.jenis === 'masuk' ? 'Masuk' : 'Keluar'} {formatRp(existingNom)}
                        </div>
                        <div className="text-[10px] text-slate-400 italic">
                          Ket: {item.existingTransaction.keterangan || '-'}
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block uppercase">Input Baru Saat Ini:</span>
                        <div className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                          Tgl {tanggal} &bull; {item.record.jenis === 'masuk' ? 'Masuk' : 'Keluar'} {formatRp(newNom)}
                        </div>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                          Nominal, tanggal & nama sama
                        </div>
                      </div>
                    </div>

                    {/* Action Choices for this student */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
                        Pilih Tindakan:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        {/* Option 1: Akumulasikan */}
                        <button
                          type="button"
                          onClick={() => handleSetDuplicateAction(item.id, 'accumulate')}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            item.action === 'accumulate'
                              ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 dark:border-blue-400 ring-2 ring-blue-500/20'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-xs text-blue-700 dark:text-blue-300 flex items-center gap-1">
                              <RefreshCw className="w-3 h-3 shrink-0" />
                              Akumulasikan
                            </span>
                            {item.action === 'accumulate' && (
                              <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                            Gabungkan nominal menjadi <strong>{formatRp(accumulatedTotal)}</strong>
                          </p>
                        </button>

                        {/* Option 2: Tambah Baru */}
                        <button
                          type="button"
                          onClick={() => handleSetDuplicateAction(item.id, 'new')}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            item.action === 'new'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/20'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                              <CopyPlus className="w-3 h-3 shrink-0" />
                              Tambah Baru
                            </span>
                            {item.action === 'new' && (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                            Simpan sebagai transaksi kedua yang terpisah
                          </p>
                        </button>

                        {/* Option 3: Timpa */}
                        <button
                          type="button"
                          onClick={() => handleSetDuplicateAction(item.id, 'overwrite')}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            item.action === 'overwrite'
                              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 dark:border-amber-400 ring-2 ring-amber-500/20'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1">
                              <Pencil className="w-3 h-3 shrink-0" />
                              Timpa / Ganti
                            </span>
                            {item.action === 'overwrite' && (
                              <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                            Ganti data transaksi lama dengan input baru
                          </p>
                        </button>

                        {/* Option 4: Lewati */}
                        <button
                          type="button"
                          onClick={() => handleSetDuplicateAction(item.id, 'skip')}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            item.action === 'skip'
                              ? 'bg-slate-100 dark:bg-slate-800 border-slate-500 dark:border-slate-400 ring-2 ring-slate-500/20'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1">
                              <SkipForward className="w-3 h-3 shrink-0" />
                              Lewati
                            </span>
                            {item.action === 'skip' && (
                              <Check className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                            Abaikan & jangan simpan transaksi ini
                          </p>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {pendingNonDuplicates.length > 0 && (
                  <span>
                    + <strong>{pendingNonDuplicates.length} transaksi unik lainnya</strong> akan otomatis disimpan.
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setShowDuplicateModal(false)}
                  disabled={isProcessingDuplicates}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-xl cursor-pointer"
                >
                  Kembali ke Form
                </button>
                <button
                  type="button"
                  onClick={() => executeSaveTransactions(pendingNonDuplicates, duplicateResolutions)}
                  disabled={isProcessingDuplicates}
                  className="px-6 py-2.5 text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl shadow-md cursor-pointer flex items-center space-x-2 transition-all disabled:opacity-50"
                >
                  {isProcessingDuplicates ? (
                    <>
                      <RotateCcw className="w-4 h-4 animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Lanjutkan & Simpan Transaksi</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Modal Cetak & Download Rekap Tabungan (Bulanan, Harian, Rincian) */}
      <CetakRekapHarianTabunganModal
        isOpen={showPrintDailyModal}
        onClose={() => setShowPrintDailyModal(false)}
        config={config || ({} as Pengaturan)}
        currentUser={currentUser}
        isAdmin={isAdmin}
        teacherAssignedKelas={teacherAssignedKelas}
        selectedKelasFilter={selectedKelasFilter}
        selectedTanggalFilter={selectedTanggalFilter}
        dailySummaries={dailySummaries}
        dailyPeriodTotals={dailyPeriodTotals}
        monthlySummaries={monthlySummaries}
        monthlyPeriodTotals={monthlyPeriodTotals}
        studentMonthlySummaries={studentMonthlySummaries}
        initialMode={transaksiViewMode === 'bulanan' ? 'bulanan' : transaksiViewMode === 'bulanan_siswa' ? 'bulanan_siswa' : transaksiViewMode === 'harian' ? 'ringkas' : 'rinci'}
      />
    </div>
  );
};
