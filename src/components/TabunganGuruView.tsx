import React, { useState, useMemo } from "react";
import { 
  PiggyBank, 
  Plus, 
  Search, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Wallet, 
  Users, 
  Pencil, 
  Trash2, 
  Calendar, 
  FileSpreadsheet, 
  Printer, 
  X, 
  Save, 
  CheckCircle2, 
  AlertCircle,
  AlertTriangle,
  FileText,
  UserCheck,
  Building2,
  DollarSign,
  ArrowRight,
  Lock,
  ShieldAlert
} from "lucide-react";
import { TabunganGuru, UserAccount, Pengaturan } from "../types";
import { saveDocument, deleteDocument, batchSaveDocuments, COLLECTIONS } from "../lib/firebase";

interface TabunganGuruViewProps {
  tabunganGuruList: TabunganGuru[];
  usersList: UserAccount[];
  config: Pengaturan;
  currentUser?: UserAccount | null;
}

interface BatchTeacherInput {
  masuk: number | '';
  keluar: number | '';
  keterangan: string;
}

export const TabunganGuruView: React.FC<TabunganGuruViewProps> = ({
  tabunganGuruList = [],
  usersList = [],
  config,
  currentUser
}) => {
  // Navigation & Sub-tabs
  const [activeSubTab, setActiveSubTab] = useState<'rekap_guru' | 'transaksi' | 'laporan_bulanan'>('rekap_guru');
  
  // Filters
  const [search, setSearch] = useState("");
  const [selectedGuruFilter, setSelectedGuruFilter] = useState("");
  const [selectedTanggalFilter, setSelectedTanggalFilter] = useState("");
  const [selectedBulan, setSelectedBulan] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Modal States
  const [showAddBatchModal, setShowAddBatchModal] = useState(false);
  const [showSingleAddModal, setShowSingleAddModal] = useState(false);
  const [showPrintMonthlyModal, setShowPrintMonthlyModal] = useState(false);
  const [selectedGuruBuku, setSelectedGuruBuku] = useState<UserAccount | null>(null);

  // Form State for Batch Teacher Input
  const [batchTanggal, setBatchTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [batchInputs, setBatchInputs] = useState<Record<string, BatchTeacherInput>>({});

  // Form State for Single Teacher Input
  const [singleGuruId, setSingleGuruId] = useState("");
  const [singleTanggal, setSingleTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [singleJenis, setSingleJenis] = useState<'masuk' | 'keluar'>('masuk');
  const [singleNominal, setSingleNominal] = useState<number | ''>('');
  const [singleKeterangan, setSingleKeterangan] = useState("");

  // Edit State
  const [editingItem, setEditingItem] = useState<TabunganGuru | null>(null);
  const [editTanggal, setEditTanggal] = useState("");
  const [editJenis, setEditJenis] = useState<'masuk' | 'keluar'>('masuk');
  const [editNominal, setEditNominal] = useState<number | ''>('');
  const [editKeterangan, setEditKeterangan] = useState("");

  // Multi-select / Bulk Delete State
  const [selectedTransactionIds, setSelectedTransactionIds] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // In-app Delete Confirmation Dialog State
  const [deletingTransaction, setDeletingTransaction] = useState<TabunganGuru | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  // Alert State
  const [alertInfo, setAlertInfo] = useState<{ type: 'success' | 'error' | 'warning'; message: string } | null>(null);

  const showAlert = (type: 'success' | 'error' | 'warning', message: string) => {
    setAlertInfo({ type, message });
    setTimeout(() => {
      setAlertInfo(null);
    }, 4500);
  };

  // Determine admin access (Admin role vs Teacher role)
  const isAdmin = currentUser ? currentUser.role === 'admin' : true;

  // Resolve current teacher's account object
  const currentTeacherObj = useMemo(() => {
    if (!currentUser) return null;
    const found = usersList.find(
      u => u.id === currentUser.id || 
           u.username === currentUser.username || 
           (u.nama && currentUser.nama && u.nama.toLowerCase().trim() === currentUser.nama.toLowerCase().trim())
    );
    if (found) return found;
    return {
      id: currentUser.id || `guru_${currentUser.username || 'user'}`,
      username: currentUser.username || "guru",
      nama: currentUser.nama || config.Nama_Guru || "Guru",
      role: (currentUser.role || 'guru') as "admin" | "guru",
      nip: currentUser.nip || config.NIP_Guru || "-"
    };
  }, [currentUser, usersList, config]);

  // Compile list of teachers:
  // Now includes ALL teachers and administrators so ANY account (Guru or Admin) can select ANY teacher!
  const teacherList = useMemo(() => {
    const list: UserAccount[] = usersList.filter(u => u.role === 'guru' || u.role === 'admin');

    // Ensure current teacher is included if not in usersList
    if (currentTeacherObj && !list.some(u => u.id === currentTeacherObj.id || (u.nama && currentTeacherObj.nama && u.nama.toLowerCase().trim() === currentTeacherObj.nama.toLowerCase().trim()))) {
      list.push(currentTeacherObj);
    }

    // Also include any teacher that has existing transaction records
    tabunganGuruList.forEach(t => {
      if (t.idGuru && !list.some(u => u.id === t.idGuru || (u.nama && t.namaGuru && u.nama.toLowerCase().trim() === t.namaGuru.toLowerCase().trim()))) {
        list.push({
          id: t.idGuru,
          username: t.namaGuru.toLowerCase().replace(/[^a-z0-9]/g, ''),
          nama: t.namaGuru,
          role: "guru",
          nip: t.nipGuru || "-"
        });
      }
    });

    if (list.length === 0) {
      // Fallback sample teacher list if no users defined yet
      return [
        { id: "g1", username: "guru1", nama: config.Nama_Guru || "Budi Santoso, S.Pd", role: "guru" as const, nip: config.NIP_Guru || "198503152010011002" },
        { id: "g2", username: "guru2", nama: "Siti Rahmawati, M.Pd", role: "guru" as const, nip: "198807202014022003" },
        { id: "g3", username: "guru3", nama: "Ahmad Dahlan, S.Si", role: "guru" as const, nip: "199012052019031008" },
        { id: "g4", username: "guru4", nama: "Dewi Lestari, S.Pd", role: "guru" as const, nip: "199205142020122005" },
        { id: "g5", username: "admin", nama: config.Nama_Kepsek || "Drs. H. Mulyadi, M.M", role: "admin" as const, nip: config.NIP_Kepsek || "197201011997031001" }
      ];
    }
    return [...list].sort((a, b) => (a.nama || "").localeCompare(b.nama || "", "id"));
  }, [usersList, currentTeacherObj, tabunganGuruList, config]);

  // Identity sets for current user account
  const currentAccountIds = useMemo(() => {
    const ids = new Set<string>();
    if (currentUser?.id) ids.add(currentUser.id);
    if (currentUser?.username) ids.add(currentUser.username);
    if (currentTeacherObj?.id) ids.add(currentTeacherObj.id);
    if (currentTeacherObj?.username) ids.add(currentTeacherObj.username);
    return ids;
  }, [currentUser, currentTeacherObj]);

  const currentAccountNames = useMemo(() => {
    const names = new Set<string>();
    if (currentUser?.nama) names.add(currentUser.nama.toLowerCase().trim());
    if (currentTeacherObj?.nama) names.add(currentTeacherObj.nama.toLowerCase().trim());
    if (config?.Nama_Guru) names.add(config.Nama_Guru.toLowerCase().trim());
    return names;
  }, [currentUser, currentTeacherObj, config]);

  // Check if a transaction belongs to the logged-in teacher themself
  const isSelfTransaction = React.useCallback((t: TabunganGuru) => {
    if (t.idGuru && currentAccountIds.has(t.idGuru)) return true;
    if (t.namaGuru && currentAccountNames.has(t.namaGuru.toLowerCase().trim())) return true;
    if (currentTeacherObj?.nip && t.nipGuru && currentTeacherObj.nip.trim() !== "-" && currentTeacherObj.nip.trim() === t.nipGuru.trim()) return true;
    return false;
  }, [currentAccountIds, currentAccountNames, currentTeacherObj]);

  // Check if a transaction was inputted through this logged-in account
  const isInputtedThroughThisAccount = React.useCallback((t: TabunganGuru) => {
    if (t.createdById && currentAccountIds.has(t.createdById)) return true;
    if (t.petugasPencatat) {
      const p = t.petugasPencatat.toLowerCase().trim();
      if (currentAccountNames.has(p)) return true;
      for (const name of currentAccountNames) {
        if (p.includes(name)) return true;
      }
    }
    return false;
  }, [currentAccountIds, currentAccountNames]);

  // Visibility guard for transactions:
  // Admin sees all. Non-admin teachers only see their own account records + records input through their account.
  const isTransactionVisible = React.useCallback((t: TabunganGuru) => {
    if (isAdmin) return true;
    return isSelfTransaction(t) || isInputtedThroughThisAccount(t);
  }, [isAdmin, isSelfTransaction, isInputtedThroughThisAccount]);

  // Permission guard for editing and deleting transactions:
  // "untuk edit/hapus hanya di lakukan pada akun yang menginput dan admin saja"
  // Admin can edit/delete all transactions.
  // Regular teacher accounts can ONLY edit/delete transactions that were inputted through their account!
  const canModifyTransaction = React.useCallback((t: TabunganGuru) => {
    if (isAdmin) return true;
    return isInputtedThroughThisAccount(t);
  }, [isAdmin, isInputtedThroughThisAccount]);

  // Real-time synchronized tabungan list visible to the current account
  const effectiveTabunganList = useMemo(() => {
    if (isAdmin) return tabunganGuruList;
    return tabunganGuruList.filter(t => isTransactionVisible(t));
  }, [isAdmin, tabunganGuruList, isTransactionVisible]);

  // Teachers visible to current account in Rekap & Laporan:
  // Admin sees all teachers.
  // Guru ONLY sees their own account + teachers whose transactions were input through this account.
  const visibleTeacherList = useMemo(() => {
    if (isAdmin) return teacherList;

    const managedTeacherIds = new Set<string>();
    const managedTeacherNames = new Set<string>();

    tabunganGuruList.forEach(t => {
      if (isInputtedThroughThisAccount(t)) {
        if (t.idGuru) managedTeacherIds.add(t.idGuru);
        if (t.namaGuru) managedTeacherNames.add(t.namaGuru.toLowerCase().trim());
      }
    });

    return teacherList.filter(g => {
      // 1. Current teacher themself
      const isSelf = 
        currentAccountIds.has(g.id) ||
        (g.nama && currentAccountNames.has(g.nama.toLowerCase().trim())) ||
        (currentTeacherObj && (g.id === currentTeacherObj.id || (g.nama && currentTeacherObj.nama && g.nama.toLowerCase().trim() === currentTeacherObj.nama.toLowerCase().trim())));
      if (isSelf) return true;

      // 2. Teachers whose transactions were inputted through this account
      if (managedTeacherIds.has(g.id)) return true;
      if (g.nama && managedTeacherNames.has(g.nama.toLowerCase().trim())) return true;

      return false;
    });
  }, [isAdmin, teacherList, tabunganGuruList, isInputtedThroughThisAccount, currentAccountIds, currentAccountNames, currentTeacherObj]);

  // Auto set initial singleGuruId when available
  React.useEffect(() => {
    if (!singleGuruId && currentTeacherObj) {
      setSingleGuruId(currentTeacherObj.id);
    }
  }, [currentTeacherObj, singleGuruId]);

  // Balance calculation map per teacher (calculated from complete tabungan database for accuracy)
  const teacherBalanceMap = useMemo(() => {
    const map: Record<string, { masuk: number; keluar: number; saldo: number }> = {};
    teacherList.forEach(g => {
      map[g.id] = { masuk: 0, keluar: 0, saldo: 0 };
    });

    tabunganGuruList.forEach(t => {
      if (!map[t.idGuru]) {
        map[t.idGuru] = { masuk: 0, keluar: 0, saldo: 0 };
      }
      if (t.jenis === 'masuk') {
        map[t.idGuru].masuk += Number(t.nominal || 0);
        map[t.idGuru].saldo += Number(t.nominal || 0);
      } else {
        map[t.idGuru].keluar += Number(t.nominal || 0);
        map[t.idGuru].saldo -= Number(t.nominal || 0);
      }
    });

    return map;
  }, [teacherList, tabunganGuruList]);

  // Overall metrics for current view
  const metrics = useMemo(() => {
    let totalMasuk = 0;
    let totalKeluar = 0;
    effectiveTabunganList.forEach(t => {
      if (t.jenis === 'masuk') totalMasuk += Number(t.nominal || 0);
      else totalKeluar += Number(t.nominal || 0);
    });
    const totalSaldo = totalMasuk - totalKeluar;
    const teachersWithBalance = visibleTeacherList.filter(g => {
      const b = teacherBalanceMap[g.id];
      return b && (b.masuk > 0 || b.keluar > 0 || b.saldo > 0);
    }).length;

    return {
      totalMasuk,
      totalKeluar,
      totalSaldo,
      totalGuruAktif: teachersWithBalance
    };
  }, [effectiveTabunganList, visibleTeacherList, teacherBalanceMap]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return effectiveTabunganList
      .filter(t => {
        const matchSearch = search.trim() === "" || 
          t.namaGuru.toLowerCase().includes(search.toLowerCase()) || 
          (t.keterangan && t.keterangan.toLowerCase().includes(search.toLowerCase()));
        
        const matchGuru = selectedGuruFilter === "" || t.idGuru === selectedGuruFilter;
        const matchTanggal = selectedTanggalFilter === "" || t.tanggal === selectedTanggalFilter;

        return matchSearch && matchGuru && matchTanggal;
      })
      .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime() || (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [effectiveTabunganList, search, selectedGuruFilter, selectedTanggalFilter]);

  // Filtered teacher summaries for Rekap Saldo (only includes visible teachers: self + input via this account)
  const teacherSummaries = useMemo(() => {
    return visibleTeacherList
      .filter(g => {
        const matchSearch = search.trim() === "" || 
          g.nama.toLowerCase().includes(search.toLowerCase()) || 
          (g.nip && g.nip.includes(search));
        const matchGuru = selectedGuruFilter === "" || g.id === selectedGuruFilter;
        return matchSearch && matchGuru;
      })
      .map(g => {
        const b = teacherBalanceMap[g.id] || { masuk: 0, keluar: 0, saldo: 0 };
        const isSelf = currentAccountIds.has(g.id) || (g.nama && currentAccountNames.has(g.nama.toLowerCase().trim()));
        return {
          ...g,
          isSelf,
          totalMasuk: b.masuk,
          totalKeluar: b.keluar,
          totalSaldo: b.saldo
        };
      });
  }, [visibleTeacherList, teacherBalanceMap, search, selectedGuruFilter, currentAccountIds, currentAccountNames]);

  // Monthly summary calculations (Saldo Awal, Masuk Bulan Ini, Keluar Bulan Ini, Saldo Akhir)
  const monthlyReportData = useMemo(() => {
    const [yearStr, monthStr] = selectedBulan.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);

    const startDateOfMonth = `${selectedBulan}-01`;
    // End date of month
    const lastDay = new Date(year, month, 0).getDate();
    const endDateOfMonth = `${selectedBulan}-${String(lastDay).padStart(2, '0')}`;

    return visibleTeacherList.map((g, idx) => {
      let saldoAwal = 0;
      let masukBulanIni = 0;
      let keluarBulanIni = 0;

      effectiveTabunganList.forEach(t => {
        if (t.idGuru === g.id || t.namaGuru.toLowerCase().trim() === g.nama.toLowerCase().trim()) {
          if (t.tanggal < startDateOfMonth) {
            if (t.jenis === 'masuk') saldoAwal += Number(t.nominal || 0);
            else saldoAwal -= Number(t.nominal || 0);
          } else if (t.tanggal >= startDateOfMonth && t.tanggal <= endDateOfMonth) {
            if (t.jenis === 'masuk') masukBulanIni += Number(t.nominal || 0);
            else keluarBulanIni += Number(t.nominal || 0);
          }
        }
      });

      const saldoAkhir = saldoAwal + masukBulanIni - keluarBulanIni;

      return {
        no: idx + 1,
        idGuru: g.id,
        namaGuru: g.nama,
        nip: g.nip || "-",
        saldoAwal,
        masukBulanIni,
        keluarBulanIni,
        saldoAkhir
      };
    });
  }, [visibleTeacherList, effectiveTabunganList, selectedBulan]);

  const monthlyTotals = useMemo(() => {
    let totalSaldoAwal = 0;
    let totalMasuk = 0;
    let totalKeluar = 0;
    let totalSaldoAkhir = 0;

    monthlyReportData.forEach(item => {
      totalSaldoAwal += item.saldoAwal;
      totalMasuk += item.masukBulanIni;
      totalKeluar += item.keluarBulanIni;
      totalSaldoAkhir += item.saldoAkhir;
    });

    return { totalSaldoAwal, totalMasuk, totalKeluar, totalSaldoAkhir };
  }, [monthlyReportData]);

  // Format IDR Currency
  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  // Month Name helper (e.g. "September 2026")
  const formatMonthName = (yearMonth: string) => {
    if (!yearMonth) return "";
    const [y, m] = yearMonth.split('-');
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    return `${months[parseInt(m, 10) - 1] || m} ${y}`;
  };

  // Save Single Teacher Transaction
  const handleSaveSingle = async () => {
    if (!singleGuruId) {
      showAlert('error', "Silakan pilih guru terlebih dahulu.");
      return;
    }
    if (!singleTanggal) {
      showAlert('error', "Silakan pilih tanggal transaksi.");
      return;
    }
    if (singleNominal === '' || Number(singleNominal) <= 0) {
      showAlert('error', "Silakan isi nominal transaksi yang valid (lebih besar dari 0).");
      return;
    }

    const teacher = teacherList.find(g => g.id === singleGuruId);
    if (!teacher) {
      showAlert('error', "Data guru tidak ditemukan.");
      return;
    }

    const nominalNum = Number(singleNominal);
    const currentSaldo = teacherBalanceMap[singleGuruId]?.saldo || 0;

    if (singleJenis === 'keluar' && nominalNum > currentSaldo) {
      showAlert('error', `Penarikan gagal! Saldo ${teacher.nama} saat ini hanya ${formatRp(currentSaldo)}.`);
      return;
    }

    try {
      const recorderName = currentUser?.nama || currentTeacherObj?.nama || (currentUser?.role === 'admin' ? "Admin" : "Guru");
      const newRecord: TabunganGuru = {
        id: `tg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        tanggal: singleTanggal,
        idGuru: teacher.id,
        namaGuru: teacher.nama,
        nipGuru: teacher.nip || "",
        jenis: singleJenis,
        nominal: nominalNum,
        keterangan: singleKeterangan.trim(),
        petugasPencatat: recorderName,
        createdById: currentUser?.id || currentTeacherObj?.id || "guru",
        updatedAt: Date.now()
      };

      await saveDocument(COLLECTIONS.TABUNGAN_GURU, newRecord.id, newRecord);
      showAlert('success', `Berhasil mencatat ${singleJenis === 'masuk' ? 'setoran' : 'penarikan'} untuk ${teacher.nama}! Data tersinkron ke akun Admin dan semua guru.`);
      
      // Reset form
      setSingleNominal('');
      setSingleKeterangan('');
      setShowSingleAddModal(false);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal menyimpan transaksi tabungan guru.");
    }
  };

  // Save Batch Teacher Transactions
  const handleSaveBatch = async () => {
    if (!batchTanggal) {
      showAlert('error', "Silakan tentukan tanggal transaksi.");
      return;
    }

    const recordsToSave: TabunganGuru[] = [];
    let validationError = "";
    const recorderName = currentUser?.nama || currentTeacherObj?.nama || (currentUser?.role === 'admin' ? "Admin" : "Guru");

    teacherList.forEach(g => {
      const input = batchInputs[g.id];
      if (!input) return;

      const masuk = typeof input.masuk === 'number' ? input.masuk : 0;
      const keluar = typeof input.keluar === 'number' ? input.keluar : 0;
      const currentSaldo = teacherBalanceMap[g.id]?.saldo || 0;

      if (keluar > 0 && keluar > currentSaldo) {
        validationError = `Penarikan untuk ${g.nama} (${formatRp(keluar)}) melebihi saldo saat ini (${formatRp(currentSaldo)}).`;
        return;
      }

      if (masuk > 0) {
        recordsToSave.push({
          id: `tg_${Date.now()}_m_${g.id}_${Math.random().toString(36).substring(2, 6)}`,
          tanggal: batchTanggal,
          idGuru: g.id,
          namaGuru: g.nama,
          nipGuru: g.nip || "",
          jenis: 'masuk',
          nominal: masuk,
          keterangan: input.keterangan ? input.keterangan.trim() : "Setoran Tabungan Guru",
          petugasPencatat: recorderName,
          createdById: currentUser?.id || currentTeacherObj?.id || "guru",
          updatedAt: Date.now()
        });
      }

      if (keluar > 0) {
        recordsToSave.push({
          id: `tg_${Date.now()}_k_${g.id}_${Math.random().toString(36).substring(2, 6)}`,
          tanggal: batchTanggal,
          idGuru: g.id,
          namaGuru: g.nama,
          nipGuru: g.nip || "",
          jenis: 'keluar',
          nominal: keluar,
          keterangan: input.keterangan ? input.keterangan.trim() : "Penarikan Tabungan Guru",
          petugasPencatat: recorderName,
          createdById: currentUser?.id || currentTeacherObj?.id || "guru",
          updatedAt: Date.now()
        });
      }
    });

    if (validationError) {
      showAlert('error', validationError);
      return;
    }

    if (recordsToSave.length === 0) {
      showAlert('warning', "Belum ada nominal setor atau tarik yang diisi untuk guru manapun.");
      return;
    }

    try {
      await batchSaveDocuments(COLLECTIONS.TABUNGAN_GURU, recordsToSave);
      showAlert('success', `Berhasil menyimpan ${recordsToSave.length} transaksi tabungan guru! Data tersinkron ke akun Admin dan semua guru.`);
      setBatchInputs({});
      setShowAddBatchModal(false);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal menyimpan transaksi masal.");
    }
  };

  // Edit Single Transaction
  const handleStartEdit = (item: TabunganGuru) => {
    if (!canModifyTransaction(item)) {
      showAlert('error', "Hak akses dibatasi: Transaksi ini hanya dapat diedit oleh akun yang menginput atau Admin.");
      return;
    }
    setEditingItem(item);
    setEditTanggal(item.tanggal);
    setEditJenis(item.jenis);
    setEditNominal(item.nominal);
    setEditKeterangan(item.keterangan || "");
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;

    if (!canModifyTransaction(editingItem)) {
      showAlert('error', "Hak akses ditolak: Transaksi ini hanya dapat diedit oleh akun yang menginput atau Admin.");
      setEditingItem(null);
      return;
    }

    if (!editTanggal || editNominal === '' || Number(editNominal) <= 0) {
      showAlert('error', "Silakan lengkapi tanggal dan nominal transaksi.");
      return;
    }

    try {
      const updated: TabunganGuru = {
        ...editingItem,
        tanggal: editTanggal,
        jenis: editJenis,
        nominal: Number(editNominal),
        keterangan: editKeterangan.trim(),
        updatedAt: Date.now()
      };

      await saveDocument(COLLECTIONS.TABUNGAN_GURU, editingItem.id, updated);
      showAlert('success', "Transaksi tabungan guru berhasil diperbarui.");
      setEditingItem(null);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal memperbarui transaksi.");
    }
  };

  // Delete Single Transaction - Open Confirmation Modal
  const handleDeleteTransaction = (item: TabunganGuru) => {
    if (!canModifyTransaction(item)) {
      showAlert('error', "Hak akses dibatasi: Transaksi ini hanya dapat dihapus oleh akun yang menginput atau Admin.");
      return;
    }
    setDeletingTransaction(item);
  };

  const confirmDeleteSingle = async () => {
    if (!deletingTransaction) return;

    if (!canModifyTransaction(deletingTransaction)) {
      showAlert('error', "Hak akses ditolak: Transaksi ini hanya dapat dihapus oleh akun yang menginput atau Admin.");
      setDeletingTransaction(null);
      return;
    }

    try {
      await deleteDocument(COLLECTIONS.TABUNGAN_GURU, deletingTransaction.id);
      showAlert('success', `Berhasil menghapus riwayat transaksi ${deletingTransaction.namaGuru} (${formatRp(deletingTransaction.nominal)}).`);
      setSelectedTransactionIds(prev => prev.filter(id => id !== deletingTransaction.id));
      setDeletingTransaction(null);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal menghapus transaksi.");
    }
  };

  // Bulk Delete Transactions - Only allowed for transactions the current user can modify
  const handleToggleSelectAll = (checked: boolean) => {
    if (checked) {
      const allowedIds = filteredTransactions
        .filter(t => canModifyTransaction(t))
        .map(t => t.id);
      setSelectedTransactionIds(allowedIds);
      if (allowedIds.length < filteredTransactions.length) {
        showAlert('warning', `Memilih ${allowedIds.length} transaksi yang Anda input. Transaksi dari akun lain tidak dapat dipilih.`);
      }
    } else {
      setSelectedTransactionIds([]);
    }
  };

  const handleToggleSelectOne = (id: string) => {
    const item = filteredTransactions.find(t => t.id === id);
    if (item && !canModifyTransaction(item)) {
      showAlert('warning', "Transaksi ini diinput oleh akun lain, sehingga tidak dapat dipilih untuk dihapus.");
      return;
    }
    setSelectedTransactionIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = () => {
    if (selectedTransactionIds.length === 0) return;
    setShowBulkDeleteConfirm(true);
  };

  const confirmDeleteBulk = async () => {
    if (selectedTransactionIds.length === 0) return;
    const allowedIds = selectedTransactionIds.filter(id => {
      const item = tabunganGuruList.find(t => t.id === id);
      return item ? canModifyTransaction(item) : false;
    });

    if (allowedIds.length === 0) {
      showAlert('error', "Tidak ada transaksi terpilih yang memiliki izin untuk dihapus oleh akun Anda.");
      setShowBulkDeleteConfirm(false);
      return;
    }

    const count = allowedIds.length;
    setIsBulkDeleting(true);
    try {
      for (const id of allowedIds) {
        await deleteDocument(COLLECTIONS.TABUNGAN_GURU, id);
      }
      showAlert('success', `Berhasil menghapus ${count} transaksi tabungan guru.`);
      setSelectedTransactionIds([]);
      setShowBulkDeleteConfirm(false);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal menghapus transaksi terpilih.");
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ["No", "Tanggal", "Nama Guru", "NIP", "Jenis", "Nominal", "Keterangan", "Diinput Oleh"];
    const rows = filteredTransactions.map((t, idx) => [
      idx + 1,
      t.tanggal,
      `"${t.namaGuru}"`,
      `"${t.nipGuru || ''}"`,
      t.jenis === 'masuk' ? 'Setor' : 'Tarik',
      t.nominal,
      `"${t.keterangan || ''}"`,
      `"${t.petugasPencatat || (t.createdById ? `Akun: ${t.createdById}` : 'Admin / Bendahara')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Tabungan_Guru_${selectedBulan}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full space-y-6">
      {/* Alert Banner */}
      {alertInfo && (
        <div className={`p-4 rounded-2xl flex items-center justify-between shadow-lg border animate-in fade-in slide-in-from-top-2 ${
          alertInfo.type === 'success' 
            ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200' 
            : alertInfo.type === 'warning'
              ? 'bg-amber-50 dark:bg-amber-950/80 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : 'bg-red-50 dark:bg-red-950/80 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
        }`}>
          <div className="flex items-center space-x-3">
            {alertInfo.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : alertInfo.type === 'warning' ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
            )}
            <span className="text-xs sm:text-sm font-bold">{alertInfo.message}</span>
          </div>
          <button 
            onClick={() => setAlertInfo(null)}
            className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded-lg text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 rounded-xl flex items-center justify-center shrink-0">
            <PiggyBank className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              Tabungan Guru
              <span className="text-[10px] bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300 font-extrabold px-2 py-0.5 rounded-full border border-teal-300/50">
                {isAdmin ? "Pengelola Pendidik & Staff (Admin)" : "Akun Guru & Transaksi Terinput"}
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAdmin 
                ? "Pencatatan simpanan, penarikan, rekap saldo seluruh guru/staff, serta cetak laporan bulanan resmi."
                : `Menampilkan rincian tabungan akun Anda (${currentTeacherObj?.nama || 'Guru'}) dan guru yang transaksinya diinput melalui akun ini. Tersinkron ke akun Admin.`
              }
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowSingleAddModal(true)}
            className="bg-teal-600 hover:bg-teal-700 active:scale-95 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Input Transaksi</span>
          </button>

          <button
            onClick={() => setShowAddBatchModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Input Masal Guru</span>
          </button>

          <button
            onClick={() => setShowPrintMonthlyModal(true)}
            className="bg-slate-800 dark:bg-slate-100 hover:bg-slate-900 dark:hover:bg-white text-white dark:text-slate-900 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan Bulanan</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {isAdmin ? "Total Setor (Masuk)" : "Total Setoran Akun Ini"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-lg font-black text-teal-600 dark:text-teal-400 mt-2">
            {formatRp(metrics.totalMasuk)}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            {isAdmin ? "Akumulasi uang masuk guru" : "Total setoran yang tampil"}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {isAdmin ? "Total Tarik (Keluar)" : "Total Penarikan Akun Ini"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-lg font-black text-red-600 dark:text-red-400 mt-2">
            {formatRp(metrics.totalKeluar)}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            {isAdmin ? "Akumulasi penarikan guru" : "Total penarikan yang tampil"}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-teal-300 dark:border-teal-800 shadow-xs bg-gradient-to-br from-teal-50/50 to-transparent dark:from-teal-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider">
              {isAdmin ? "Total Saldo Tabungan Guru" : "Saldo Bersih Akun Terkait"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-xl font-black text-slate-900 dark:text-white mt-2">
            {formatRp(metrics.totalSaldo)}
          </p>
          <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold mt-0.5 block">
            {isAdmin ? "Saldo bersih seluruh guru" : "Saldo tabungan akun terpilih"}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {isAdmin ? "Guru Aktif Menabung" : "Guru Terkait Akun Ini"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-sm sm:text-base font-black text-slate-800 dark:text-white mt-2 truncate">
            {isAdmin 
              ? `${metrics.totalGuruAktif} / ${teacherList.length} Guru` 
              : `${visibleTeacherList.length} Guru`
            }
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block truncate">
            {isAdmin 
              ? "Jumlah guru terdaftar" 
              : (visibleTeacherList.length <= 1 ? "Hanya akun Anda" : `Akun Anda + ${visibleTeacherList.length - 1} guru terinput`)
            }
          </span>
        </div>
      </div>

      {/* Tabs & Search Filter Navigation */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700/60 pb-3">
          {/* Sub-tabs */}
          <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl w-fit">
            <button
              onClick={() => setActiveSubTab('rekap_guru')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeSubTab === 'rekap_guru'
                  ? "bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Rekap Saldo Guru ({teacherSummaries.length})
            </button>
            <button
              onClick={() => setActiveSubTab('transaksi')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeSubTab === 'transaksi'
                  ? "bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs border border-teal-200 dark:border-teal-800"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Pencil className="w-3 h-3 text-blue-500 shrink-0" />
              <span>Riwayat Transaksi (Edit &amp; Hapus)</span>
              <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.2 rounded-full font-mono font-bold">
                {filteredTransactions.length}
              </span>
            </button>
            <button
              onClick={() => setActiveSubTab('laporan_bulanan')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeSubTab === 'laporan_bulanan'
                  ? "bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Laporan Bulanan
            </button>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari guru / ket..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:border-teal-500"
              />
            </div>

            <select
              value={selectedGuruFilter}
              onChange={(e) => setSelectedGuruFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
            >
              <option value="">{isAdmin ? `Semua Guru (${teacherList.length})` : `Semua Guru Terkait (${visibleTeacherList.length})`}</option>
              {visibleTeacherList.map((g) => {
                const isSelf = currentAccountIds.has(g.id) || (g.nama && currentAccountNames.has(g.nama.toLowerCase().trim()));
                return (
                  <option key={g.id} value={g.id}>
                    {g.nama} {isSelf ? '(Akun Anda)' : '(Diinput Akun Ini)'}
                  </option>
                );
              })}
            </select>

            {currentTeacherObj && selectedGuruFilter !== currentTeacherObj.id && (
              <button
                onClick={() => setSelectedGuruFilter(currentTeacherObj.id)}
                className="px-2.5 py-1.5 text-[11px] font-bold rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 hover:bg-teal-100 transition-colors cursor-pointer"
                title="Filter khusus data tabungan akun Anda"
              >
                Akun Saya
              </button>
            )}

            {currentTeacherObj && selectedGuruFilter === currentTeacherObj.id && (
              <button
                onClick={() => setSelectedGuruFilter("")}
                className="px-2.5 py-1.5 text-[11px] font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition-colors cursor-pointer"
                title="Tampilkan seluruh data guru terkait"
              >
                Tampilkan Semua
              </button>
            )}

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

            {activeSubTab === 'laporan_bulanan' && (
              <div className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Bulan:</span>
                <input
                  type="month"
                  value={selectedBulan}
                  onChange={(e) => setSelectedBulan(e.target.value)}
                  className="text-xs font-bold bg-transparent text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
                />
              </div>
            )}
          </div>
        </div>

        {/* SUBTAB 1: REKAP SALDO PER GURU */}
        {activeSubTab === 'rekap_guru' && (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-3 w-12 text-center">No</th>
                  <th className="p-3 min-w-[180px]">Nama Guru / Staff</th>
                  <th className="p-3 whitespace-nowrap">NIP</th>
                  <th className="p-3 w-28 text-center">Role / Jabatan</th>
                  <th className="p-3 text-right">Total Setor (Masuk)</th>
                  <th className="p-3 text-right">Total Tarik (Keluar)</th>
                  <th className="p-3 text-right font-black">Total Saldo Akhir</th>
                  <th className="p-3 min-w-[170px] text-center">Aksi / Kelola Riwayat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {teacherSummaries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">
                      Tidak ada data guru yang cocok.
                    </td>
                  </tr>
                ) : (
                  teacherSummaries.map((g, idx) => (
                    <tr key={g.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        <div className="flex items-center space-x-1.5 flex-wrap gap-1">
                          <span>{g.nama}</span>
                          {!isAdmin && (
                            g.isSelf ? (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300">
                                Akun Anda
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300">
                                Diinput Akun Ini
                              </span>
                            )
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                        {g.nip || "-"}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                          g.role === 'admin' 
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' 
                            : 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                        }`}>
                          {g.role === 'admin' ? 'Admin / Kepsek' : 'Guru Pendidik'}
                        </span>
                      </td>
                      <td className="p-3 text-right font-bold text-teal-600 dark:text-teal-400 whitespace-nowrap">
                        {formatRp(g.totalMasuk)}
                      </td>
                      <td className="p-3 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap">
                        {formatRp(g.totalKeluar)}
                      </td>
                      <td className="p-3 text-right font-black text-slate-900 dark:text-white text-sm whitespace-nowrap bg-teal-50/30 dark:bg-teal-950/20">
                        {formatRp(g.totalSaldo)}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center space-x-1.5 flex-wrap gap-1">
                          <button
                            onClick={() => setSelectedGuruBuku(g)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition-colors cursor-pointer"
                            title="Buka Rincian / Buku Tabungan Guru"
                          >
                            <FileText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                            <span>Rincian</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedGuruFilter(g.id);
                              setActiveSubTab('transaksi');
                            }}
                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-lg text-[11px] font-bold flex items-center space-x-1 border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer"
                            title="Kelola, Edit & Hapus Riwayat Transaksi Guru Ini"
                          >
                            <Pencil className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            <span>Kelola / Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* SUBTAB 2: RIWAYAT TRANSAKSI TABUNGAN GURU */}
        {activeSubTab === 'transaksi' && (
          <div className="space-y-3">
            {/* Guide & Info Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800/60 text-xs">
              <div className="flex items-start sm:items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-blue-950 dark:text-blue-200">
                    Menu Riwayat Transaksi (Edit &amp; Hapus Tabungan)
                  </h4>
                  <p className="text-blue-800 dark:text-blue-300 text-[11px]">
                    Sesuai hak akses, fitur <strong>Edit</strong> dan <strong>Hapus</strong> transaksi hanya dapat dilakukan oleh <strong>akun yang menginput transaksi tersebut</strong> atau <strong>Admin</strong>. Transaksi yang dicatat oleh akun lain bersifat terkunci (hanya baca).
                  </p>
                </div>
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
                      {selectedTransactionIds.length} Transaksi Guru Dipilih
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
                    onClick={handleBulkDelete}
                    disabled={isBulkDeleting}
                    className="px-4 py-1.5 text-xs font-black text-white bg-red-600 hover:bg-red-700 active:scale-95 disabled:opacity-50 rounded-xl shadow-md flex items-center space-x-1.5 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{isBulkDeleting ? "Menghapus..." : `Hapus (${selectedTransactionIds.length}) Transaksi`}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between px-1">
              <span className="text-xs text-slate-500 font-medium">
                Menampilkan {filteredTransactions.length} riwayat transaksi
              </span>
              <button
                onClick={handleExportCSV}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center space-x-1 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    <th className="p-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedTransactionIds.length === filteredTransactions.length && filteredTransactions.length > 0}
                        onChange={(e) => handleToggleSelectAll(e.target.checked)}
                        className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                        title="Pilih Semua Transaksi"
                      />
                    </th>
                    <th className="p-3 w-10 text-center">No</th>
                    <th className="p-3 whitespace-nowrap">Tanggal</th>
                    <th className="p-3 min-w-[160px]">Nama Guru</th>
                    <th className="p-3 text-right">Masuk (Setor)</th>
                    <th className="p-3 text-right">Keluar (Tarik)</th>
                    <th className="p-3 text-right">Saldo Saat Ini</th>
                    <th className="p-3 min-w-[140px]">Keterangan</th>
                    <th className="p-3 min-w-[150px]">Diinput Oleh (Petugas)</th>
                    <th className="p-3 min-w-[150px] text-center">Aksi (Edit / Hapus)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400">
                        Belum ada riwayat transaksi tabungan guru.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((item, idx) => {
                      const teacherSaldo = teacherBalanceMap[item.idGuru]?.saldo || 0;
                      const isSelected = selectedTransactionIds.includes(item.id);
                      const canModify = canModifyTransaction(item);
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
                              disabled={!canModify}
                              onChange={() => handleToggleSelectOne(item.id)}
                              className={`w-4 h-4 rounded text-teal-600 focus:ring-teal-500 ${canModify ? 'cursor-pointer' : 'opacity-25 cursor-not-allowed'}`}
                              title={canModify ? "Pilih untuk dihapus" : "Hanya dapat dipilih oleh akun yang menginput atau Admin"}
                            />
                          </td>
                          <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                          <td className="p-3 whitespace-nowrap font-bold text-slate-700 dark:text-slate-300">
                            {item.tanggal}
                          </td>
                          <td className="p-3 font-bold text-slate-900 dark:text-white">
                            <div>
                              <span>{item.namaGuru}</span>
                              {!isAdmin && (
                                isSelfTransaction(item) ? (
                                  <span className="text-[9px] font-bold text-teal-600 dark:text-teal-400 block">
                                    Tabungan Pribadi Anda
                                  </span>
                                ) : (
                                  <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 block">
                                    Diinput Akun Ini {item.petugasPencatat ? `(${item.petugasPencatat})` : ''}
                                  </span>
                                )
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-right font-bold text-teal-600 dark:text-teal-400 whitespace-nowrap">
                            {item.jenis === 'masuk' ? formatRp(item.nominal) : '-'}
                          </td>
                          <td className="p-3 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap">
                            {item.jenis === 'keluar' ? formatRp(item.nominal) : '-'}
                          </td>
                          <td className="p-3 text-right font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                            {formatRp(teacherSaldo)}
                          </td>
                          <td className="p-3 text-slate-500 dark:text-slate-400 max-w-[180px] truncate">
                            {item.keterangan || "-"}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <div className="flex items-center space-x-1.5">
                              <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                                <UserCheck className="w-3.5 h-3.5" />
                              </div>
                              <div>
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                                  {item.petugasPencatat || (item.createdById ? `Akun: ${item.createdById}` : "Admin / Bendahara")}
                                </span>
                                {isInputtedThroughThisAccount(item) ? (
                                  <span className="text-[9px] font-extrabold text-teal-600 dark:text-teal-400 block">
                                    Akun Anda Saat Ini
                                  </span>
                                ) : (
                                  <span className="text-[9px] text-slate-400 block">
                                    Petugas Pencatat
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            {canModify ? (
                              <div className="flex items-center justify-center space-x-1.5">
                                <button
                                  onClick={() => handleStartEdit(item)}
                                  className="px-2.5 py-1 text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
                                  title="Edit Tanggal, Nominal, atau Keterangan Transaksi Ini"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  onClick={() => handleDeleteTransaction(item)}
                                  className="px-2.5 py-1 text-xs font-bold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/70 hover:bg-red-100 dark:hover:bg-red-900 border border-red-200 dark:border-red-800 rounded-lg flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
                                  title="Hapus Riwayat Transaksi Ini"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center">
                                <span 
                                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                                  title={`Transaksi ini diinput oleh ${item.petugasPencatat || 'Admin'}. Hanya akun penginput atau Admin yang dapat mengubah/menghapus.`}
                                >
                                  <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>Terkunci</span>
                                </span>
                              </div>
                            )}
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

        {/* SUBTAB 3: LAPORAN BULANAN RESMI */}
        {activeSubTab === 'laporan_bulanan' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-teal-50 dark:bg-teal-950/40 rounded-2xl border border-teal-200 dark:border-teal-800/60">
              <div>
                <h3 className="text-sm font-black text-teal-950 dark:text-teal-200">
                  Laporan Rekapitulasi Tabungan Guru — {formatMonthName(selectedBulan)}
                </h3>
                <p className="text-xs text-teal-800 dark:text-teal-300">
                  Ringkasan saldo awal, mutasi setoran &amp; penarikan, serta saldo akhir seluruh guru dalam 1 bulan
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowPrintMonthlyModal(true)}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-md cursor-pointer transition-all active:scale-95"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Lembar Laporan</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    <th className="p-3 w-12 text-center">No</th>
                    <th className="p-3 min-w-[180px]">Nama Guru / Pendidik</th>
                    <th className="p-3 whitespace-nowrap">NIP</th>
                    <th className="p-3 text-right">Saldo Awal Bulan</th>
                    <th className="p-3 text-right">Setor Bulan Ini</th>
                    <th className="p-3 text-right">Tarik Bulan Ini</th>
                    <th className="p-3 text-right font-black">Saldo Akhir Bulan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {monthlyReportData.map((row) => (
                    <tr key={row.idGuru} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="p-3 text-center text-slate-400 font-bold">{row.no}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{row.namaGuru}</td>
                      <td className="p-3 font-mono text-[11px] text-slate-500">{row.nip}</td>
                      <td className="p-3 text-right font-semibold text-slate-700 dark:text-slate-300">
                        {formatRp(row.saldoAwal)}
                      </td>
                      <td className="p-3 text-right font-bold text-teal-600 dark:text-teal-400">
                        {row.masukBulanIni > 0 ? formatRp(row.masukBulanIni) : '-'}
                      </td>
                      <td className="p-3 text-right font-bold text-red-600 dark:text-red-400">
                        {row.keluarBulanIni > 0 ? formatRp(row.keluarBulanIni) : '-'}
                      </td>
                      <td className="p-3 text-right font-black text-slate-900 dark:text-white bg-teal-50/30 dark:bg-teal-950/20">
                        {formatRp(row.saldoAkhir)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 font-black text-xs">
                    <td colSpan={3} className="p-3 text-right uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Total Keseluruhan:
                    </td>
                    <td className="p-3 text-right text-slate-900 dark:text-white whitespace-nowrap">
                      {formatRp(monthlyTotals.totalSaldoAwal)}
                    </td>
                    <td className="p-3 text-right text-teal-600 dark:text-teal-400 whitespace-nowrap">
                      {formatRp(monthlyTotals.totalMasuk)}
                    </td>
                    <td className="p-3 text-right text-red-600 dark:text-red-400 whitespace-nowrap">
                      {formatRp(monthlyTotals.totalKeluar)}
                    </td>
                    <td className="p-3 text-right text-teal-700 dark:text-teal-300 text-sm whitespace-nowrap bg-teal-100/50 dark:bg-teal-950/40">
                      {formatRp(monthlyTotals.totalSaldoAkhir)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: INPUT TRANSAKSI SATUAN */}
      {showSingleAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-600 flex items-center justify-center font-bold">
                  <PiggyBank className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Input Tabungan Guru</h3>
              </div>
              <button
                onClick={() => setShowSingleAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Pilih Nama Guru / Staff <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] font-semibold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-full border border-teal-200 dark:border-teal-800">
                    Tersinkron ke Admin & Semua Akun
                  </span>
                </div>
                <select
                  value={singleGuruId}
                  onChange={(e) => setSingleGuruId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all cursor-pointer"
                >
                  <option value="">-- Pilih Nama Guru ({teacherList.length} Guru Tersedia) --</option>
                  {teacherList.map((g) => {
                    const isSelf = currentTeacherObj?.id === g.id;
                    const saldo = teacherBalanceMap[g.id]?.saldo || 0;
                    return (
                      <option key={g.id} value={g.id}>
                        {g.nama} {isSelf ? '★ (Akun Anda)' : ''} {g.nip ? `(NIP: ${g.nip})` : ''} — Saldo: {formatRp(saldo)}
                      </option>
                    );
                  })}
                </select>

                {/* Selected teacher preview card */}
                {singleGuruId && (
                  <div className="mt-2.5 p-3 bg-teal-50/80 dark:bg-teal-950/50 rounded-xl border border-teal-200 dark:border-teal-800 flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className="text-xs font-black text-slate-900 dark:text-white">
                          {teacherList.find(g => g.id === singleGuruId)?.nama}
                        </span>
                        {currentTeacherObj?.id === singleGuruId && (
                          <span className="text-[9px] font-extrabold text-teal-700 dark:text-teal-300 bg-teal-100 dark:bg-teal-900/60 px-1.5 py-0.5 rounded">
                            Akun Anda
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono block">
                        NIP: {teacherList.find(g => g.id === singleGuruId)?.nip || "-"}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Saldo Saat Ini</span>
                      <span className="text-xs font-black text-teal-600 dark:text-teal-400">
                        {formatRp(teacherBalanceMap[singleGuruId]?.saldo || 0)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tanggal <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={singleTanggal}
                    onChange={(e) => setSingleTanggal(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jenis Transaksi <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={singleJenis}
                    onChange={(e) => setSingleJenis(e.target.value as 'masuk' | 'keluar')}
                    className="w-full px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none focus:border-teal-500"
                  >
                    <option value="masuk">Setoran (Masuk)</option>
                    <option value="keluar">Penarikan (Keluar)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nominal Transaksi (Rp) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    placeholder="0"
                    value={singleNominal}
                    onChange={(e) => setSingleNominal(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full pl-10 pr-3.5 py-2 text-sm font-black rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Misal: Simpanan rutin bulan ini"
                  value={singleKeterangan}
                  onChange={(e) => setSingleKeterangan(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none focus:border-teal-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowSingleAddModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveSingle}
                  className="px-5 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-700 active:scale-95 text-white rounded-xl shadow-md flex items-center space-x-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Transaksi</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: INPUT MASAL SELURUH GURU */}
      {showAddBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center font-bold">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Input Masal Tabungan Guru</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Isi nominal setoran / penarikan untuk banyak guru sekaligus dalam 1 tanggal
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddBatchModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto custom-scrollbar space-y-4">
              <div className="flex items-center space-x-3 bg-slate-50 dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tanggal Transaksi Bersama:
                </label>
                <input
                  type="date"
                  value={batchTanggal}
                  onChange={(e) => setBatchTanggal(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-500 uppercase">
                      <th className="p-3 w-10 text-center">No</th>
                      <th className="p-3 min-w-[160px]">Nama Guru</th>
                      <th className="p-3 text-right">Saldo Saat Ini</th>
                      <th className="p-3 min-w-[130px]">Setor (Masuk Rp)</th>
                      <th className="p-3 min-w-[130px]">Tarik (Keluar Rp)</th>
                      <th className="p-3 min-w-[160px]">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {teacherList.map((g, idx) => {
                      const input = batchInputs[g.id] || { masuk: '', keluar: '', keterangan: '' };
                      const saldo = teacherBalanceMap[g.id]?.saldo || 0;
                      return (
                        <tr key={g.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                          <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                          <td className="p-3">
                            <span className="font-bold text-slate-900 dark:text-white block">{g.nama}</span>
                            <span className="text-[10px] text-slate-400 font-mono">NIP: {g.nip || "-"}</span>
                          </td>
                          <td className="p-3 text-right font-extrabold text-slate-700 dark:text-slate-300">
                            {formatRp(saldo)}
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              placeholder="0"
                              value={input.masuk}
                              onChange={(e) => {
                                const val = e.target.value === '' ? '' : Number(e.target.value);
                                setBatchInputs(prev => ({
                                  ...prev,
                                  [g.id]: { ...prev[g.id], masuk: val, keluar: prev[g.id]?.keluar || '', keterangan: prev[g.id]?.keterangan || '' }
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 focus:outline-none focus:border-emerald-500"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              placeholder="0"
                              value={input.keluar}
                              onChange={(e) => {
                                const val = e.target.value === '' ? '' : Number(e.target.value);
                                setBatchInputs(prev => ({
                                  ...prev,
                                  [g.id]: { ...prev[g.id], masuk: prev[g.id]?.masuk || '', keluar: val, keterangan: prev[g.id]?.keterangan || '' }
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50/40 dark:bg-red-950/30 text-red-800 dark:text-red-300 focus:outline-none focus:border-red-500"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              placeholder="Keterangan..."
                              value={input.keterangan}
                              onChange={(e) => {
                                setBatchInputs(prev => ({
                                  ...prev,
                                  [g.id]: { ...prev[g.id], masuk: prev[g.id]?.masuk || '', keluar: prev[g.id]?.keluar || '', keterangan: e.target.value }
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-teal-500"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
              <button
                type="button"
                onClick={() => setBatchInputs({})}
                className="px-3.5 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-xl cursor-pointer"
              >
                Kosongkan Input
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddBatchModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveBatch}
                  className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl shadow-md flex items-center space-x-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Seluruh Transaksi</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT SINGLE TRANSACTION */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center space-x-2.5">
                <Pencil className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Transaksi Guru</h3>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Guru Pemilik Tabungan</span>
                  <span className="text-sm font-black text-slate-900 dark:text-white">{editingItem.namaGuru}</span>
                  {editingItem.nipGuru && (
                    <span className="text-[10px] font-mono text-slate-500 block">NIP: {editingItem.nipGuru}</span>
                  )}
                </div>
                <div className="sm:text-right bg-white dark:bg-slate-800 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Diinput Oleh (Petugas)</span>
                  <span className="text-xs font-bold text-teal-600 dark:text-teal-400 flex items-center sm:justify-end space-x-1">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{editingItem.petugasPencatat || (editingItem.createdById ? `Akun: ${editingItem.createdById}` : "Admin / Bendahara")}</span>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={editTanggal}
                    onChange={(e) => setEditTanggal(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jenis
                  </label>
                  <select
                    value={editJenis}
                    onChange={(e) => setEditJenis(e.target.value as 'masuk' | 'keluar')}
                    className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  >
                    <option value="masuk">Setoran (Masuk)</option>
                    <option value="keluar">Penarikan (Keluar)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  value={editNominal}
                  onChange={(e) => setEditNominal(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-black rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={editKeterangan}
                  onChange={(e) => setEditKeterangan(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md"
                >
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CETAK LAPORAN BULANAN (PRINT PREVIEW) */}
      {showPrintMonthlyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center space-x-2">
                <Printer className="w-4 h-4 text-teal-400" />
                <span className="text-sm font-bold">Cetak Laporan Bulanan Tabungan Guru</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 bg-teal-500 hover:bg-teal-600 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Sekarang (Print)</span>
                </button>
                <button
                  onClick={() => setShowPrintMonthlyModal(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Area */}
            <div className="p-8 overflow-y-auto custom-scrollbar bg-white text-slate-900 space-y-6 print:p-0">
              {/* Kop Surat Sekolah dengan Logo Kiri & Logo Kanan */}
              <div className="border-b-4 border-double border-slate-900 pb-4 text-center relative flex items-center justify-between gap-3">
                {(config.Logo_Kiri || config.Logo_Sekolah) ? (
                  <img src={config.Logo_Kiri || config.Logo_Sekolah} alt="Logo Kiri" className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0" />
                ) : (
                  <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 hidden sm:block" />
                )}
                
                <div className="flex-1 px-2 text-center">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {config.Pemerintah || "PEMERINTAH KABUPATEN / PROVINSI"}
                  </h3>
                  <h2 className="text-base sm:text-lg font-black uppercase text-slate-950">
                    {config.Nama_Sekolah || "SEKOLAH DASAR NEGERI"}
                  </h2>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {config.Alamat_Sekolah || "Jalan Pendidikan No. 1, Indonesia"}
                  </p>
                </div>

                {(config.Logo_Kanan || config.Logo_Sekolah) ? (
                  <img src={config.Logo_Kanan || config.Logo_Sekolah} alt="Logo Kanan" className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0" />
                ) : (
                  <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 hidden sm:block" />
                )}
              </div>

              {/* Title of Document */}
              <div className="text-center space-y-1">
                <h3 className="text-sm font-black uppercase tracking-wide text-slate-950 underline decoration-2">
                  {isAdmin ? "LAPORAN REKAPITULASI TABUNGAN GURU & KARYAWAN" : "BUKU & LAPORAN MUTASI TABUNGAN PRIBADI GURU"}
                </h3>
                <p className="text-xs font-bold text-slate-700">
                  Periode Bulan: {formatMonthName(selectedBulan)}
                </p>
                {!isAdmin && currentTeacherObj && (
                  <p className="text-xs font-medium text-slate-600">
                    Nama Guru: <span className="font-bold text-slate-900">{currentTeacherObj.nama}</span> &nbsp;|&nbsp; NIP: <span className="font-mono">{currentTeacherObj.nip || '-'}</span>
                  </p>
                )}
              </div>

              {/* Table Data */}
              <table className="w-full text-xs border-collapse border border-slate-900">
                <thead>
                  <tr className="bg-slate-100 text-slate-950 font-black border-b border-slate-900 text-center">
                    <th className="border border-slate-900 p-2 w-10">NO</th>
                    <th className="border border-slate-900 p-2 text-left">NAMA GURU / STAFF</th>
                    <th className="border border-slate-900 p-2 text-center w-28">NIP</th>
                    <th className="border border-slate-900 p-2 text-right">SALDO AWAL</th>
                    <th className="border border-slate-900 p-2 text-right">SETORAN (MASUK)</th>
                    <th className="border border-slate-900 p-2 text-right">PENARIKAN (KELUAR)</th>
                    <th className="border border-slate-900 p-2 text-right">SALDO AKHIR</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyReportData.map((row) => (
                    <tr key={row.idGuru} className="border-b border-slate-400 text-slate-900">
                      <td className="border border-slate-900 p-2 text-center font-bold">{row.no}</td>
                      <td className="border border-slate-900 p-2 font-bold">{row.namaGuru}</td>
                      <td className="border border-slate-900 p-2 text-center font-mono text-[10px]">{row.nip}</td>
                      <td className="border border-slate-900 p-2 text-right">{formatRp(row.saldoAwal)}</td>
                      <td className="border border-slate-900 p-2 text-right text-teal-800 font-semibold">{row.masukBulanIni > 0 ? formatRp(row.masukBulanIni) : '-'}</td>
                      <td className="border border-slate-900 p-2 text-right text-red-800 font-semibold">{row.keluarBulanIni > 0 ? formatRp(row.keluarBulanIni) : '-'}</td>
                      <td className="border border-slate-900 p-2 text-right font-black bg-slate-50">{formatRp(row.saldoAkhir)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-200 font-black border-t-2 border-slate-900 text-slate-950">
                    <td colSpan={3} className="border border-slate-900 p-2 text-right uppercase">
                      {isAdmin ? "JUMLAH TOTAL:" : "TOTAL SALDO:"}
                    </td>
                    <td className="border border-slate-900 p-2 text-right">{formatRp(monthlyTotals.totalSaldoAwal)}</td>
                    <td className="border border-slate-900 p-2 text-right">{formatRp(monthlyTotals.totalMasuk)}</td>
                    <td className="border border-slate-900 p-2 text-right">{formatRp(monthlyTotals.totalKeluar)}</td>
                    <td className="border border-slate-900 p-2 text-right text-sm">{formatRp(monthlyTotals.totalSaldoAkhir)}</td>
                  </tr>
                </tfoot>
              </table>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-8 text-xs text-center break-inside-avoid">
                <div>
                  <p className="font-medium text-slate-700">Mengetahui,</p>
                  <p className="font-bold text-slate-950 uppercase">Kepala Sekolah</p>
                  <div className="h-20" />
                  <p className="font-black text-slate-950 underline">{config.Nama_Kepsek || "Nama Kepala Sekolah"}</p>
                  <p className="text-[11px] font-mono text-slate-600">NIP. {config.NIP_Kepsek || "-"}</p>
                </div>

                <div>
                  <p className="font-medium text-slate-700">
                    {config.Tempat_Tanda_Tangan || "Tempat"}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                  <p className="font-bold text-slate-950 uppercase">
                    {isAdmin ? "Pengelola Tabungan Guru" : "Guru Pemilik Tabungan"}
                  </p>
                  <div className="h-20" />
                  <p className="font-black text-slate-950 underline">
                    {isAdmin 
                      ? (currentUser?.nama || config.Nama_Guru || "Bendahara Tabungan") 
                      : (currentTeacherObj?.nama || "Guru")
                    }
                  </p>
                  <p className="text-[11px] font-mono text-slate-600">
                    NIP. {isAdmin 
                      ? (currentUser?.nip || config.NIP_Guru || "-") 
                      : (currentTeacherObj?.nip || "-")
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: BUKU TABUNGAN GURU INDIVIDUAL */}
      {selectedGuruBuku && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-teal-400" />
                <span className="text-sm font-bold">Buku Mutasi Tabungan: {selectedGuruBuku.nama}</span>
              </div>
              <button
                onClick={() => setSelectedGuruBuku(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar space-y-4 text-xs">
              <div className="p-4 bg-teal-50 rounded-2xl border border-teal-200 flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-teal-700">Nama Guru / Tenaga Pendidik</span>
                  <h3 className="text-sm font-black text-slate-900">{selectedGuruBuku.nama}</h3>
                  <span className="text-[11px] text-slate-600 font-mono">NIP: {selectedGuruBuku.nip || "-"}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-teal-700">Saldo Akhir</span>
                  <p className="text-base font-black text-teal-800">
                    {formatRp(teacherBalanceMap[selectedGuruBuku.id]?.saldo || 0)}
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 font-bold border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="p-2.5 w-10 text-center">No</th>
                      <th className="p-2.5 whitespace-nowrap">Tanggal</th>
                      <th className="p-2.5 text-right">Setor (Rp)</th>
                      <th className="p-2.5 text-right">Tarik (Rp)</th>
                      <th className="p-2.5">Keterangan</th>
                      <th className="p-2.5 whitespace-nowrap min-w-[130px]">Diinput Oleh</th>
                      <th className="p-2.5 text-center min-w-[120px]">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {effectiveTabunganList
                      .filter(t => t.idGuru === selectedGuruBuku.id || (t.namaGuru && t.namaGuru.toLowerCase().trim() === selectedGuruBuku.nama.toLowerCase().trim()))
                      .sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime())
                      .map((t, idx) => (
                        <tr key={t.id} className="hover:bg-slate-50">
                          <td className="p-2.5 text-center text-slate-400 font-bold">{idx + 1}</td>
                          <td className="p-2.5 font-bold whitespace-nowrap">{t.tanggal}</td>
                          <td className="p-2.5 text-right font-bold text-teal-600 whitespace-nowrap">
                            {t.jenis === 'masuk' ? formatRp(t.nominal) : '-'}
                          </td>
                          <td className="p-2.5 text-right font-bold text-red-600 whitespace-nowrap">
                            {t.jenis === 'keluar' ? formatRp(t.nominal) : '-'}
                          </td>
                          <td className="p-2.5 text-slate-600">{t.keterangan || "-"}</td>
                          <td className="p-2.5 whitespace-nowrap">
                            <div className="flex items-center space-x-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                              <div>
                                <span className="font-bold text-slate-800 text-[11px] block">
                                  {t.petugasPencatat || (t.createdById ? `Akun: ${t.createdById}` : "Admin / Bendahara")}
                                </span>
                                {isInputtedThroughThisAccount(t) && (
                                  <span className="text-[9px] font-extrabold text-teal-600 block">
                                    Akun Anda Saat Ini
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-2 text-center">
                            {canModifyTransaction(t) ? (
                              <div className="flex items-center justify-center space-x-1.5">
                                <button
                                  onClick={() => {
                                    setSelectedGuruBuku(null);
                                    handleStartEdit(t);
                                  }}
                                  className="px-2 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 rounded-md flex items-center space-x-1 border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer"
                                  title="Edit Transaksi Ini"
                                >
                                  <Pencil className="w-3 h-3 text-blue-600" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  onClick={() => handleDeleteTransaction(t)}
                                  className="px-2 py-1 text-[11px] font-bold text-red-700 bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-300 rounded-md flex items-center space-x-1 border border-red-200 dark:border-red-800 transition-colors cursor-pointer"
                                  title="Hapus Transaksi Ini"
                                >
                                  <Trash2 className="w-3 h-3 text-red-600" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center">
                                <span 
                                  className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-400 border border-slate-200"
                                  title={`Diinput oleh ${t.petugasPencatat || 'Admin'}. Hanya akun penginput atau Admin yang dapat mengubah/menghapus.`}
                                >
                                  <Lock className="w-3 h-3 text-slate-400" />
                                  <span>Terkunci</span>
                                </span>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-500 font-medium">
                  Gunakan tombol <strong>Edit</strong> atau <strong>Hapus</strong> di atas untuk mengelola transaksi guru ini secara langsung.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGuruFilter(selectedGuruBuku.id);
                    setSelectedGuruBuku(null);
                    setActiveSubTab('transaksi');
                  }}
                  className="px-3.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer w-fit"
                >
                  <span>Buka di Menu Riwayat Lengkap</span>
                  <ArrowRight className="w-3.5 h-3.5 text-teal-600" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* MODAL 6: KONFIRMASI HAPUS TRANSAKSI TUNGGAL */}
      {deletingTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-md w-full overflow-hidden p-6 space-y-4">
            <div className="flex items-center space-x-3 text-red-600">
              <div className="w-10 h-10 rounded-2xl bg-red-100 dark:bg-red-950/60 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Hapus Riwayat Transaksi?
                </h3>
                <p className="text-xs text-slate-500">
                  Data transaksi tabungan yang dihapus tidak dapat dipulihkan.
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/70 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Nama Guru:</span>
                <span className="font-bold text-slate-900 dark:text-white">{deletingTransaction.namaGuru}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Tanggal Transaksi:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{deletingTransaction.tanggal}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Jenis Transaksi:</span>
                <span className={`font-black ${deletingTransaction.jenis === 'masuk' ? 'text-teal-600 dark:text-teal-400' : 'text-red-600 dark:text-red-400'}`}>
                  {deletingTransaction.jenis === 'masuk' ? 'Setoran (Masuk)' : 'Penarikan (Keluar)'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Nominal:</span>
                <span className="font-black text-slate-900 dark:text-white text-sm">{formatRp(deletingTransaction.nominal)}</span>
              </div>
              {deletingTransaction.keterangan && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Keterangan:</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[200px]">{deletingTransaction.keterangan}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-medium">Diinput Oleh:</span>
                <span className="font-bold text-teal-700 dark:text-teal-300">
                  {deletingTransaction.petugasPencatat || (deletingTransaction.createdById ? `Akun: ${deletingTransaction.createdById}` : "Admin / Bendahara")}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTransaction(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteSingle}
                className="px-4 py-2 text-xs font-black text-white bg-red-600 hover:bg-red-700 active:scale-95 rounded-xl shadow-md flex items-center space-x-1.5 transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Ya, Hapus Transaksi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: KONFIRMASI HAPUS MASAL (BULK DELETE) */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-md w-full overflow-hidden p-6 space-y-4">
            <div className="flex items-center space-x-3 text-red-600">
              <div className="w-10 h-10 rounded-2xl bg-red-100 dark:bg-red-950/60 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Hapus {selectedTransactionIds.length} Transaksi Terpilih?
                </h3>
                <p className="text-xs text-slate-500">
                  Seluruh transaksi yang dicentang akan dihapus permanen dari sistem.
                </p>
              </div>
            </div>

            <div className="p-4 bg-red-50 dark:bg-red-950/30 rounded-2xl border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-300">
              Apakah Anda yakin ingin menghapus {selectedTransactionIds.length} transaksi tabungan guru ini sekaligus? Saldo masing-masing guru terkait akan dikalkulasi ulang secara otomatis.
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteConfirm(false)}
                disabled={isBulkDeleting}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteBulk}
                disabled={isBulkDeleting}
                className="px-5 py-2 text-xs font-black text-white bg-red-600 hover:bg-red-700 active:scale-95 disabled:opacity-50 rounded-xl shadow-md flex items-center space-x-1.5 transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isBulkDeleting ? "Menghapus..." : `Ya, Hapus (${selectedTransactionIds.length}) Transaksi`}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
