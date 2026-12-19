import React, { useState, useMemo } from "react";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Search,
  Calendar,
  Pencil,
  Trash2,
  FileSpreadsheet,
  Printer,
  X,
  Save,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Building,
  Tag,
  Receipt,
  FileText,
  DollarSign,
  Utensils,
  Download,
  Apple,
  ChefHat,
  Lock,
  ShieldAlert,
  ShieldCheck
} from "lucide-react";
import {
  createExcelWorkbook,
  saveExcelJSWorkbook,
  addStyledTableSheet
} from "../lib/excelHelper";
import { KasSekolah, Pengaturan, UserAccount } from "../types";
import { saveDocument, deleteDocument, COLLECTIONS } from "../lib/firebase";

interface KasSekolahViewProps {
  kasSekolahList: KasSekolah[];
  config: Pengaturan;
  currentUser?: UserAccount | null;
}

const DEFAULT_KATEGORI_MASUK = [
  "Penerimaan Dana MBG Pusat / BGN",
  "Penyaluran Anggaran MBG Tahap I",
  "Penyaluran Anggaran MBG Tahap II",
  "Dana Subsidi / Bantuan MBG Daerah",
  "Dana Swakelola Dapur MBG",
  "Infaq & Donasi Pangan Sehat Siswa",
  "Lain-Lain Pemasukan MBG"
];

const DEFAULT_KATEGORI_KELUAR = [
  "Bahan Pokok (Beras, Telur, Daging, Ikan)",
  "Sayuran Segar & Bumbu Dapur",
  "Buah-buahan Segar",
  "Pengadaan Susu & Minuman Bergizi",
  "Peralatan Masak & Wadah Makanan (Ompreng)",
  "Gas LPG & Minyak Goreng",
  "Honor Jasa Masak & Petugas Dapur MBG",
  "Kebersihan Dapur, Sabun & Sanitasi",
  "Distribusi & Konsumsi Siswa",
  "Pemeriksaan Kualitas Makanan (Food Safety)",
  "Lain-Lain Pengeluaran MBG"
];

export const KasSekolahView: React.FC<KasSekolahViewProps> = ({
  kasSekolahList = [],
  config,
  currentUser
}) => {
  // Navigation
  const [activeSubTab, setActiveSubTab] = useState<'bku' | 'kategori' | 'laporan'>('bku');

  // Filters
  const [search, setSearch] = useState("");
  const [filterJenis, setFilterJenis] = useState<'semua' | 'masuk' | 'keluar'>('semua');
  const [filterKategori, setFilterKategori] = useState("");
  const [selectedTanggalFilter, setSelectedTanggalFilter] = useState("");
  const [selectedBulan, setSelectedBulan] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Form State for Add Transaction
  const [formTanggal, setFormTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [formNoBukti, setFormNoBukti] = useState("");
  const [formJenis, setFormJenis] = useState<'masuk' | 'keluar'>('masuk');
  const [formKategori, setFormKategori] = useState(DEFAULT_KATEGORI_MASUK[0]);
  const [formNominal, setFormNominal] = useState<number | ''>('');
  const [formKeterangan, setFormKeterangan] = useState("");
  const [formPenanggungJawab, setFormPenanggungJawab] = useState(currentUser?.nama || config.Nama_Guru || "Pengelola / Koordinator MBG");

  // Edit State
  const [editingItem, setEditingItem] = useState<KasSekolah | null>(null);
  const [editTanggal, setEditTanggal] = useState("");
  const [editNoBukti, setEditNoBukti] = useState("");
  const [editJenis, setEditJenis] = useState<'masuk' | 'keluar'>('masuk');
  const [editKategori, setEditKategori] = useState("");
  const [editNominal, setEditNominal] = useState<number | ''>('');
  const [editKeterangan, setEditKeterangan] = useState("");
  const [editPenanggungJawab, setEditPenanggungJawab] = useState("");

  // Multi-select / Bulk Delete State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // In-app Delete Confirmation Dialog State
  const [deletingItem, setDeletingItem] = useState<KasSekolah | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  // Single Receipt Print State & Print Scope
  const [printingReceiptItem, setPrintingReceiptItem] = useState<KasSekolah | null>(null);
  const [printScope, setPrintScope] = useState<'bulan' | 'semua' | 'terfilter'>('bulan');

  // Alert State
  const [alertInfo, setAlertInfo] = useState<{ type: 'success' | 'error' | 'warning'; message: string } | null>(null);

  const showAlert = (type: 'success' | 'error' | 'warning', message: string) => {
    setAlertInfo({ type, message });
    setTimeout(() => {
      setAlertInfo(null);
    }, 4500);
  };

  // User Identification & Role Detection
  const isAdmin = currentUser?.role === "admin";

  const currentAccountIds = useMemo(() => {
    const ids = new Set<string>();
    if (currentUser?.id) ids.add(currentUser.id);
    if (currentUser?.username) ids.add(currentUser.username);
    return ids;
  }, [currentUser]);

  const currentAccountNames = useMemo(() => {
    const names = new Set<string>();
    if (currentUser?.nama) names.add(currentUser.nama.toLowerCase().trim());
    if (currentUser?.username) names.add(currentUser.username.toLowerCase().trim());
    return names;
  }, [currentUser]);

  // Check if a transaction was recorded by the currently logged-in account
  const isInputtedThroughThisAccount = React.useCallback((t: KasSekolah) => {
    if (t.createdById && currentAccountIds.has(t.createdById)) return true;
    if (t.createdByUsername && currentAccountIds.has(t.createdByUsername)) return true;
    if (t.createdByName) {
      const c = t.createdByName.toLowerCase().trim();
      if (currentAccountNames.has(c)) return true;
      for (const name of currentAccountNames) {
        if (c.includes(name)) return true;
      }
    }
    if (t.petugasPencatat) {
      const p = t.petugasPencatat.toLowerCase().trim();
      if (currentAccountNames.has(p)) return true;
      for (const name of currentAccountNames) {
        if (p.includes(name)) return true;
      }
    }
    return false;
  }, [currentAccountIds, currentAccountNames]);

  // Permission guard for editing and deleting MBG transactions:
  // "hanya pemasukan MBG dan Pengeluaran hanya bisa diedit oleh akun yang menginput dan admin saja"
  const canModifyTransaction = React.useCallback((t: KasSekolah) => {
    if (isAdmin) return true;
    return isInputtedThroughThisAccount(t);
  }, [isAdmin, isInputtedThroughThisAccount]);

  // Chronologically sorted records for Running Balance calculation
  const sortedAllRecords = useMemo(() => {
    return [...kasSekolahList].sort((a, b) => {
      const dateDiff = new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime();
      if (dateDiff !== 0) return dateDiff;
      return (a.updatedAt || 0) - (b.updatedAt || 0);
    });
  }, [kasSekolahList]);

  // Overall Financial Metrics
  const metrics = useMemo(() => {
    let totalPemasukan = 0;
    let totalPengeluaran = 0;

    kasSekolahList.forEach(k => {
      if (k.jenis === 'masuk') totalPemasukan += Number(k.nominal || 0);
      else totalPengeluaran += Number(k.nominal || 0);
    });

    const saldoKasSaatIni = totalPemasukan - totalPengeluaran;

    // Monthly stats
    const [y, m] = selectedBulan.split('-');
    const currentMonthPrefix = `${y}-${m}`;
    let masukBulanIni = 0;
    let keluarBulanIni = 0;

    kasSekolahList.forEach(k => {
      if (k.tanggal.startsWith(currentMonthPrefix)) {
        if (k.jenis === 'masuk') masukBulanIni += Number(k.nominal || 0);
        else keluarBulanIni += Number(k.nominal || 0);
      }
    });

    return {
      totalPemasukan,
      totalPengeluaran,
      saldoKasSaatIni,
      masukBulanIni,
      keluarBulanIni,
      surplusBulanIni: masukBulanIni - keluarBulanIni
    };
  }, [kasSekolahList, selectedBulan]);

  // Running balance map by record id
  const runningBalanceMap = useMemo(() => {
    const map: Record<string, number> = {};
    let running = 0;
    sortedAllRecords.forEach(rec => {
      if (rec.jenis === 'masuk') {
        running += Number(rec.nominal || 0);
      } else {
        running -= Number(rec.nominal || 0);
      }
      map[rec.id] = running;
    });
    return map;
  }, [sortedAllRecords]);

  // Filtered transactions for display
  const filteredRecords = useMemo(() => {
    return kasSekolahList
      .filter(rec => {
        const matchSearch = search.trim() === "" ||
          rec.keterangan.toLowerCase().includes(search.toLowerCase()) ||
          (rec.noBukti && rec.noBukti.toLowerCase().includes(search.toLowerCase())) ||
          rec.kategori.toLowerCase().includes(search.toLowerCase());

        const matchJenis = filterJenis === 'semua' || rec.jenis === filterJenis;
        const matchKategori = filterKategori === "" || rec.kategori === filterKategori;
        const matchTanggal = selectedTanggalFilter === "" || rec.tanggal === selectedTanggalFilter;

        return matchSearch && matchJenis && matchKategori && matchTanggal;
      })
      .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime() || (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [kasSekolahList, search, filterJenis, filterKategori, selectedTanggalFilter]);

  // Category breakdown stats
  const categoryStats = useMemo(() => {
    const map: Record<string, { jenis: 'masuk' | 'keluar'; total: number; count: number }> = {};

    kasSekolahList.forEach(rec => {
      const kat = rec.kategori || "Lainnya";
      if (!map[kat]) {
        map[kat] = { jenis: rec.jenis, total: 0, count: 0 };
      }
      map[kat].total += Number(rec.nominal || 0);
      map[kat].count += 1;
    });

    return Object.entries(map).map(([kategori, data]) => ({
      kategori,
      ...data
    })).sort((a, b) => b.total - a.total);
  }, [kasSekolahList]);

  // Monthly Report Dataset for BKU Print
  const monthlyReportBKU = useMemo(() => {
    const startDate = `${selectedBulan}-01`;
    const [yearStr, monthStr] = selectedBulan.split('-');
    const lastDay = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10), 0).getDate();
    const endDate = `${selectedBulan}-${String(lastDay).padStart(2, '0')}`;

    let saldoAwalBulan = 0;
    const recordsInMonth: KasSekolah[] = [];

    sortedAllRecords.forEach(rec => {
      if (rec.tanggal < startDate) {
        if (rec.jenis === 'masuk') saldoAwalBulan += Number(rec.nominal || 0);
        else saldoAwalBulan -= Number(rec.nominal || 0);
      } else if (rec.tanggal >= startDate && rec.tanggal <= endDate) {
        recordsInMonth.push(rec);
      }
    });

    let running = saldoAwalBulan;
    const enrichedRecords = recordsInMonth.map(rec => {
      if (rec.jenis === 'masuk') running += Number(rec.nominal || 0);
      else running -= Number(rec.nominal || 0);
      return {
        ...rec,
        saldoBerjalan: running
      };
    });

    let totalMasuk = 0;
    let totalKeluar = 0;
    recordsInMonth.forEach(r => {
      if (r.jenis === 'masuk') totalMasuk += Number(r.nominal || 0);
      else totalKeluar += Number(r.nominal || 0);
    });

    const saldoAkhirBulan = saldoAwalBulan + totalMasuk - totalKeluar;

    return {
      saldoAwalBulan,
      records: enrichedRecords,
      totalMasuk,
      totalKeluar,
      saldoAkhirBulan
    };
  }, [sortedAllRecords, selectedBulan]);

  // Helpers
  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  const formatMonthName = (yearMonth: string) => {
    if (!yearMonth) return "";
    const [y, m] = yearMonth.split('-');
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    return `${months[parseInt(m, 10) - 1] || m} ${y}`;
  };

  // Terbilang Rupiah Helper
  const angkaKeTerbilang = (nilai: number): string => {
    const bilangan = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
    const n = Math.floor(Math.abs(nilai));
    if (n < 12) return bilangan[n];
    if (n < 20) return angkaKeTerbilang(n - 10) + " Belas";
    if (n < 100) return angkaKeTerbilang(Math.floor(n / 10)) + " Puluh " + bilangan[n % 10];
    if (n < 200) return "Seratus " + angkaKeTerbilang(n - 100);
    if (n < 1000) return angkaKeTerbilang(Math.floor(n / 100)) + " Ratus " + angkaKeTerbilang(n % 100);
    if (n < 2000) return "Seribu " + angkaKeTerbilang(n - 1000);
    if (n < 1000000) return angkaKeTerbilang(Math.floor(n / 1000)) + " Ribu " + angkaKeTerbilang(n % 1000);
    if (n < 1000000000) return angkaKeTerbilang(Math.floor(n / 1000000)) + " Juta " + angkaKeTerbilang(n % 1000000);
    if (n < 1000000000000) return angkaKeTerbilang(Math.floor(n / 1000000000)) + " Miliar " + angkaKeTerbilang(n % 1000000000);
    return angkaKeTerbilang(Math.floor(n / 1000000000000)) + " Triliun " + angkaKeTerbilang(n % 1000000000000);
  };

  const terbilangRp = (num: number): string => {
    if (!num || num === 0) return "Nol Rupiah";
    const str = angkaKeTerbilang(num).trim().replace(/\s+/g, " ");
    return `${str} Rupiah`;
  };

  // Filtered dataset metrics for summary row
  const filteredMetrics = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    filteredRecords.forEach(r => {
      if (r.jenis === 'masuk') masuk += Number(r.nominal || 0);
      else keluar += Number(r.nominal || 0);
    });
    return {
      masuk,
      keluar,
      selisih: masuk - keluar
    };
  }, [filteredRecords]);

  // Report Dataset for Print depending on printScope
  const reportDataForPrint = useMemo(() => {
    if (printScope === 'semua') {
      let running = 0;
      let totalMasuk = 0;
      let totalKeluar = 0;
      const records = sortedAllRecords.map(rec => {
        if (rec.jenis === 'masuk') {
          running += Number(rec.nominal || 0);
          totalMasuk += Number(rec.nominal || 0);
        } else {
          running -= Number(rec.nominal || 0);
          totalKeluar += Number(rec.nominal || 0);
        }
        return {
          ...rec,
          saldoBerjalan: running
        };
      });
      return {
        periodeLabel: "Keseluruhan Transaksi MBG",
        saldoAwal: 0,
        records,
        totalMasuk,
        totalKeluar,
        saldoAkhir: totalMasuk - totalKeluar
      };
    } else if (printScope === 'terfilter') {
      const sortedFiltered = [...filteredRecords].sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());
      let running = 0;
      let totalMasuk = 0;
      let totalKeluar = 0;
      const records = sortedFiltered.map(rec => {
        if (rec.jenis === 'masuk') {
          running += Number(rec.nominal || 0);
          totalMasuk += Number(rec.nominal || 0);
        } else {
          running -= Number(rec.nominal || 0);
          totalKeluar += Number(rec.nominal || 0);
        }
        return {
          ...rec,
          saldoBerjalan: running
        };
      });
      return {
        periodeLabel: `Data Terfilter (${filteredRecords.length} Catatan)`,
        saldoAwal: 0,
        records,
        totalMasuk,
        totalKeluar,
        saldoAkhir: totalMasuk - totalKeluar
      };
    } else {
      // Default: Bulan yang dipilih
      return {
        periodeLabel: `Bulan ${formatMonthName(selectedBulan)}`,
        saldoAwal: monthlyReportBKU.saldoAwalBulan,
        records: monthlyReportBKU.records,
        totalMasuk: monthlyReportBKU.totalMasuk,
        totalKeluar: monthlyReportBKU.totalKeluar,
        saldoAkhir: monthlyReportBKU.saldoAkhirBulan
      };
    }
  }, [printScope, sortedAllRecords, filteredRecords, monthlyReportBKU, selectedBulan]);

  // Handlers
  const handleSaveAdd = async () => {
    if (!formTanggal) {
      showAlert('error', "Silakan pilih tanggal transaksi.");
      return;
    }
    if (!formKategori) {
      showAlert('error', "Silakan pilih kategori transaksi.");
      return;
    }
    if (formNominal === '' || Number(formNominal) <= 0) {
      showAlert('error', "Silakan isi nominal uang yang valid (lebih besar dari 0).");
      return;
    }
    if (!formKeterangan.trim()) {
      showAlert('error', "Silakan isi uraian / keterangan transaksi.");
      return;
    }

    const nominalNum = Number(formNominal);

    try {
      const newRec: KasSekolah = {
        id: `kas_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        tanggal: formTanggal,
        noBukti: formNoBukti.trim() || undefined,
        jenis: formJenis,
        kategori: formKategori,
        nominal: nominalNum,
        keterangan: formKeterangan.trim(),
        penanggungJawab: formPenanggungJawab.trim() || undefined,
        createdById: currentUser?.id || currentUser?.username || undefined,
        createdByName: currentUser?.nama || undefined,
        createdByUsername: currentUser?.username || undefined,
        petugasPencatat: currentUser?.nama || currentUser?.username || "Admin",
        updatedAt: Date.now()
      };

      await saveDocument(COLLECTIONS.KAS_SEKOLAH, newRec.id, newRec);
      showAlert('success', `Berhasil mencatat ${formJenis === 'masuk' ? 'pemasukan' : 'pengeluaran'} MBG sebesar ${formatRp(nominalNum)}!`);

      // Reset form
      setFormNominal('');
      setFormKeterangan('');
      setFormNoBukti('');
      setShowAddModal(false);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal menyimpan transaksi MBG.");
    }
  };

  const handleStartEdit = (item: KasSekolah) => {
    if (!canModifyTransaction(item)) {
      showAlert('error', "Hak akses dibatasi: Transaksi MBG ini hanya dapat diedit oleh akun yang menginput atau Admin.");
      return;
    }
    setEditingItem(item);
    setEditTanggal(item.tanggal);
    setEditNoBukti(item.noBukti || "");
    setEditJenis(item.jenis);
    setEditKategori(item.kategori);
    setEditNominal(item.nominal);
    setEditKeterangan(item.keterangan);
    setEditPenanggungJawab(item.penanggungJawab || "");
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (!canModifyTransaction(editingItem)) {
      showAlert('error', "Hak akses dibatasi: Anda tidak memiliki izin untuk mengedit transaksi MBG ini.");
      return;
    }
    if (!editTanggal || editNominal === '' || Number(editNominal) <= 0 || !editKeterangan.trim()) {
      showAlert('error', "Silakan lengkapi tanggal, nominal, dan keterangan.");
      return;
    }

    try {
      const updated: KasSekolah = {
        ...editingItem,
        tanggal: editTanggal,
        noBukti: editNoBukti.trim() || undefined,
        jenis: editJenis,
        kategori: editKategori,
        nominal: Number(editNominal),
        keterangan: editKeterangan.trim(),
        penanggungJawab: editPenanggungJawab.trim() || undefined,
        updatedAt: Date.now()
      };

      await saveDocument(COLLECTIONS.KAS_SEKOLAH, editingItem.id, updated);
      showAlert('success', "Transaksi MBG berhasil diperbarui.");
      setEditingItem(null);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal memperbarui transaksi MBG.");
    }
  };

  // Delete Handlers using In-app Modal (no window.confirm)
  const handleDelete = (item: KasSekolah) => {
    if (!canModifyTransaction(item)) {
      showAlert('error', "Hak akses dibatasi: Transaksi MBG ini hanya dapat dihapus oleh akun yang menginput atau Admin.");
      return;
    }
    setDeletingItem(item);
  };

  const confirmDeleteSingle = async () => {
    if (!deletingItem) return;
    if (!canModifyTransaction(deletingItem)) {
      showAlert('error', "Hak akses dibatasi: Anda tidak memiliki izin untuk menghapus transaksi MBG ini.");
      setDeletingItem(null);
      return;
    }
    try {
      await deleteDocument(COLLECTIONS.KAS_SEKOLAH, deletingItem.id);
      showAlert('success', "Transaksi kas MBG berhasil dihapus.");
      setSelectedIds(prev => prev.filter(id => id !== deletingItem.id));
      setDeletingItem(null);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal menghapus transaksi.");
    }
  };

  // Bulk Delete
  const handleToggleSelectAll = (checked: boolean) => {
    if (checked) {
      const allowed = filteredRecords.filter(r => canModifyTransaction(r)).map(r => r.id);
      setSelectedIds(allowed);
      if (allowed.length < filteredRecords.length && !isAdmin) {
        showAlert('warning', `Hanya ${allowed.length} transaksi yang Anda input yang dapat dipilih.`);
      }
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelectOne = (id: string) => {
    const item = kasSekolahList.find(r => r.id === id);
    if (item && !canModifyTransaction(item)) {
      showAlert('error', "Hak akses dibatasi: Anda hanya dapat memilih transaksi yang diinput oleh akun Anda.");
      return;
    }
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setShowBulkDeleteConfirm(true);
  };

  const confirmDeleteBulk = async () => {
    if (selectedIds.length === 0) return;
    const allowedIds = selectedIds.filter(id => {
      const item = kasSekolahList.find(r => r.id === id);
      return item ? canModifyTransaction(item) : false;
    });

    if (allowedIds.length === 0) {
      showAlert('error', "Hak akses dibatasi: Tidak ada transaksi terpilih yang dapat Anda hapus.");
      setShowBulkDeleteConfirm(false);
      return;
    }

    const count = allowedIds.length;
    setIsBulkDeleting(true);
    try {
      for (const id of allowedIds) {
        await deleteDocument(COLLECTIONS.KAS_SEKOLAH, id);
      }
      showAlert('success', `Berhasil menghapus ${count} transaksi kas MBG.`);
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
    } catch (err: any) {
      showAlert('error', err.message || "Gagal menghapus transaksi.");
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Export Excel (.xlsx) berbingkai & format mata uang rapi
  const handleExportExcel = async () => {
    try {
      const wb = createExcelWorkbook();
      let running = 0;
      const exportRecords = [...filteredRecords].sort(
        (a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime()
      );

      let totalMasuk = 0;
      let totalKeluar = 0;

      const dataRows = exportRecords.map((r, idx) => {
        const masuk = r.jenis === "masuk" ? Number(r.nominal || 0) : 0;
        const keluar = r.jenis === "keluar" ? Number(r.nominal || 0) : 0;
        running += masuk - keluar;
        totalMasuk += masuk;
        totalKeluar += keluar;

        return [
          idx + 1,
          r.tanggal,
          r.noBukti || "-",
          r.keterangan,
          r.kategori || "-",
          masuk,
          keluar,
          running,
          r.penanggungJawab || "-"
        ];
      });

      addStyledTableSheet(wb, {
        name: "Kas MBG",
        orientation: "landscape",
        headerBgArgb: "FF1E3A8A",
        titleRows: [
          { text: "PEMBUKUAN KAS OPERASIONAL MAKAN BERGIZI GRATIS (MBG)", size: 12, bold: true },
          { text: (config.Nama_Sekolah || "SEKOLAH DASAR NEGERI").toUpperCase(), size: 11, bold: true }
        ],
        metaInfo: `Periode Bulan: ${formatMonthName(selectedBulan)}  |  Tanggal Unduh: ${new Date().toLocaleDateString("id-ID")}`,
        headers: [
          "No",
          "Tanggal",
          "No. Bukti",
          "Uraian / Keterangan",
          "Kategori MBG",
          "Pemasukan (Debit)",
          "Pengeluaran (Kredit)",
          "Saldo Kas MBG",
          "Penanggung Jawab"
        ],
        colWidths: [5, 13, 15, 36, 26, 18, 18, 18, 20],
        colAlignments: ["center", "center", "center", "left", "left", "right", "right", "right", "left"],
        colNumFmts: [
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          '"Rp "#,##0',
          '"Rp "#,##0',
          '"Rp "#,##0',
          undefined
        ],
        rows: dataRows,
        totalRow: [
          "",
          "",
          "",
          "TOTAL PEMASUKAN & PENGELUARAN",
          "",
          totalMasuk,
          totalKeluar,
          totalMasuk - totalKeluar,
          ""
        ]
      });

      const filename = `Kas_MBG_${config.Nama_Sekolah ? config.Nama_Sekolah.replace(/[^a-zA-Z0-9]/g, "_") : "Sekolah"}_${selectedBulan}.xlsx`;
      await saveExcelJSWorkbook(wb, filename);
      showAlert("success", "File Excel Kas MBG berhasil diunduh.");
    } catch (err: any) {
      showAlert("error", err.message || "Gagal mengunduh file Excel.");
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ["No", "Tanggal", "No Bukti", "Jenis", "Uraian / Keterangan", "Kategori MBG", "Pemasukan (Debit)", "Pengeluaran (Kredit)", "Penanggung Jawab"];
    const rows = filteredRecords.map((r, idx) => [
      idx + 1,
      r.tanggal,
      `"${r.noBukti || ''}"`,
      r.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran',
      `"${r.keterangan}"`,
      `"${r.kategori || ''}"`,
      r.jenis === 'masuk' ? r.nominal : 0,
      r.jenis === 'keluar' ? r.nominal : 0,
      `"${r.penanggungJawab || ''}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Buku_Kas_MBG_${selectedBulan}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showAlert('success', "File CSV Kas MBG berhasil diunduh.");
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
          <div className="w-11 h-11 bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center shrink-0">
            <Utensils className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              MBG (Makan Bergizi Gratis)
              <span className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 font-extrabold px-2 py-0.5 rounded-full border border-amber-300/50">
                Kas &amp; Operasional MBG
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pencatatan kas masuk (dana bantuan MBG), kas keluar (belanja bahan makanan &amp; operasional dapur), serta laporan pertanggungjawaban
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setFormJenis('masuk');
              setFormKategori(DEFAULT_KATEGORI_MASUK[0]);
              setShowAddModal(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Pemasukan MBG (+)</span>
          </button>

          <button
            onClick={() => {
              setFormJenis('keluar');
              setFormKategori(DEFAULT_KATEGORI_KELUAR[0]);
              setShowAddModal(true);
            }}
            className="bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Pengeluaran MBG (-)</span>
          </button>

          <button
            onClick={() => setShowPrintModal(true)}
            className="bg-slate-800 dark:bg-slate-100 hover:bg-slate-900 dark:hover:bg-white text-white dark:text-slate-900 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan MBG</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
            title="Download Data Kas MBG dalam Format Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Download Excel</span>
          </button>
        </div>
      </div>

      {/* Summary Financial Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Pemasukan MBG</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 mt-2">
            {formatRp(metrics.totalPemasukan)}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Akumulasi penerimaan dana MBG</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Pengeluaran MBG</span>
            <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400 mt-2">
            {formatRp(metrics.totalPengeluaran)}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Belanja bahan &amp; operasional dapur</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-amber-300 dark:border-amber-800 shadow-xs bg-gradient-to-br from-amber-50/50 to-transparent dark:from-amber-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">Saldo Kas MBG Saat Ini</span>
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className={`text-base sm:text-xl font-black mt-2 ${metrics.saldoKasSaatIni >= 0 ? 'text-slate-900 dark:text-white' : 'text-red-600 dark:text-red-400'}`}>
            {formatRp(metrics.saldoKasSaatIni)}
          </p>
          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-0.5 block">Sisa saldo kas MBG tersedia</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Bulan Ini ({formatMonthName(selectedBulan).split(' ')[0]})</span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <p className="text-sm font-black text-slate-800 dark:text-white mt-2">
            +{formatRp(metrics.masukBulanIni)}
          </p>
          <span className="text-[10px] text-rose-500 font-bold block">-{formatRp(metrics.keluarBulanIni)}</span>
        </div>
      </div>

      {/* Main Table & Filter Container */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700/60 pb-3">
          {/* Sub-tabs */}
          <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl w-fit">
            <button
              onClick={() => setActiveSubTab('bku')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeSubTab === 'bku'
                  ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Buku Kas MBG ({filteredRecords.length})
            </button>
            <button
              onClick={() => setActiveSubTab('kategori')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeSubTab === 'kategori'
                  ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Rekap Belanja MBG ({categoryStats.length})
            </button>
            <button
              onClick={() => setActiveSubTab('laporan')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                activeSubTab === 'laporan'
                  ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Laporan Bulanan MBG
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari uraian / bukti..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={filterJenis}
              onChange={(e) => setFilterJenis(e.target.value as 'semua' | 'masuk' | 'keluar')}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="semua">Semua Jenis</option>
              <option value="masuk">Pemasukan (+)</option>
              <option value="keluar">Pengeluaran (-)</option>
            </select>

            <select
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 outline-none max-w-[150px] truncate"
            >
              <option value="">Semua Kategori</option>
              {Array.from(new Set(kasSekolahList.map(r => r.kategori).filter(Boolean))).map(k => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>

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
                  title="Reset Tanggal"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* SUBTAB 1: BUKU KAS MBG */}
        {activeSubTab === 'bku' && (
          <div className="space-y-3">
            {/* Hak Akses MBG Info Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-2xl text-xs">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shrink-0 shadow-xs">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold text-blue-950 dark:text-blue-200 block text-xs">
                    Hak Akses Edit &amp; Hapus Kas MBG
                  </span>
                  <span className="text-[11px] text-blue-800 dark:text-blue-300">
                    {isAdmin
                      ? "Akun Admin memiliki akses penuh mengelola, mengedit, dan menghapus seluruh transaksi pemasukan & pengeluaran MBG."
                      : `Transaksi pemasukan & pengeluaran MBG hanya dapat diedit atau dihapus oleh akun yang menginput data (${currentUser?.nama || "Akun Anda"}) dan Admin.`}
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-1.5 shrink-0 text-[11px] font-bold text-blue-900 dark:text-blue-200 bg-white dark:bg-blue-900/60 px-2.5 py-1 rounded-xl border border-blue-200 dark:border-blue-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                <span>Akun: {currentUser?.nama || currentUser?.username} ({isAdmin ? "Admin" : "Guru / Pengelola"})</span>
              </div>
            </div>

            {/* Bulk Action Bar */}
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-red-50 dark:bg-red-950/50 border-2 border-red-300 dark:border-red-800 rounded-2xl animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    {selectedIds.length}
                  </div>
                  <div>
                    <span className="text-xs font-black text-red-900 dark:text-red-200 block">
                      {selectedIds.length} Transaksi Kas Dipilih
                    </span>
                    <span className="text-[11px] text-red-700 dark:text-red-400">
                      Hapus data pembukuan yang salah input secara bersamaan
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setSelectedIds([])}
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
                    <span>{isBulkDeleting ? "Menghapus..." : `Hapus (${selectedIds.length}) Transaksi`}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs text-slate-500 font-medium">
                Menampilkan {filteredRecords.length} catatan buku kas MBG
              </span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowPrintModal(true)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                  title="Cetak Laporan / BKU MBG Lengkap"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-300" />
                  <span>Cetak MBG</span>
                </button>
                <button
                  onClick={handleExportExcel}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                  title="Download File Excel (.xlsx)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Download Excel</span>
                </button>
                <button
                  onClick={handleExportCSV}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center space-x-1 transition-colors cursor-pointer"
                  title="Download File CSV"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    <th className="p-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.length > 0 && selectedIds.length === filteredRecords.filter(r => canModifyTransaction(r)).length}
                        onChange={(e) => handleToggleSelectAll(e.target.checked)}
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                        title="Pilih Semua Transaksi yang Dapat Dikelola"
                      />
                    </th>
                    <th className="p-3 w-10 text-center">No</th>
                    <th className="p-3 whitespace-nowrap">Tanggal</th>
                    <th className="p-3 text-right whitespace-nowrap min-w-[130px]">Pemasukan (Rp)</th>
                    <th className="p-3 text-right whitespace-nowrap min-w-[130px]">Pengeluaran (Rp)</th>
                    <th className="p-3 min-w-[220px]">Keterangan</th>
                    <th className="p-3 text-right whitespace-nowrap min-w-[130px]">Saldo Kas (Rp)</th>
                    <th className="p-3 w-28 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        Belum ada transaksi kas MBG yang tercatat.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((item, idx) => {
                      const running = runningBalanceMap[item.id] ?? 0;
                      const isSelected = selectedIds.includes(item.id);
                      const canModify = canModifyTransaction(item);
                      const isSelfRecord = isInputtedThroughThisAccount(item);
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
                              className={`w-4 h-4 rounded text-blue-600 focus:ring-blue-500 ${
                                canModify ? "cursor-pointer" : "opacity-30 cursor-not-allowed"
                              }`}
                              title={canModify ? "Pilih untuk hapus" : "Terkunci: Hanya akun penginput dan Admin yang dapat menghapus"}
                            />
                          </td>
                          <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                          <td className="p-3 whitespace-nowrap font-bold text-slate-700 dark:text-slate-300">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold">
                              {item.tanggal}
                            </span>
                          </td>
                          <td className="p-3 text-right font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {item.jenis === 'masuk' ? `+${formatRp(item.nominal)}` : '-'}
                          </td>
                          <td className="p-3 text-right font-black text-rose-600 dark:text-rose-400 whitespace-nowrap">
                            {item.jenis === 'keluar' ? `-${formatRp(item.nominal)}` : '-'}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900 dark:text-white leading-snug">
                              {item.keterangan}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {/* Pencatat / Creator Tag */}
                              <span className={`inline-flex items-center space-x-1 text-[10px] px-1.5 py-0.5 rounded-md border font-semibold ${
                                isSelfRecord
                                  ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
                                  : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                              }`}>
                                <span className="text-slate-400">Diinput:</span>
                                <span className="font-bold">{item.petugasPencatat || item.createdByName || "Admin"}</span>
                                {isSelfRecord && (
                                  <span className="bg-blue-600 text-white text-[9px] px-1 py-0.2 rounded-xs ml-0.5">
                                    Akun Anda
                                  </span>
                                )}
                              </span>

                              {item.kategori && (
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/50 text-[10px] font-semibold">
                                  {item.kategori}
                                </span>
                              )}
                              {item.noBukti && (
                                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[10px]">
                                  Bukti: {item.noBukti}
                                </span>
                              )}
                              {item.penanggungJawab && (
                                <span className="text-[10px] text-slate-400 font-normal">
                                  PJ: {item.penanggungJawab}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-right font-black text-slate-900 dark:text-white whitespace-nowrap bg-blue-50/20 dark:bg-blue-950/10">
                            {formatRp(running)}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center justify-center space-x-1">
                              <button
                                onClick={() => setPrintingReceiptItem(item)}
                                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                                title="Cetak Kuitansi / Bukti Transaksi MBG"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              {canModify ? (
                                <>
                                  <button
                                    onClick={() => handleStartEdit(item)}
                                    className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                                    title="Edit Transaksi MBG"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDelete(item)}
                                    className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                                    title="Hapus Transaksi MBG"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <span
                                  className="inline-flex items-center space-x-1 px-1.5 py-1 bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-slate-700/60"
                                  title="Terkunci: Transaksi ini hanya dapat diedit atau dihapus oleh akun yang menginput atau Admin"
                                >
                                  <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>Terkunci</span>
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {filteredRecords.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900/90 font-black text-xs">
                      <td colSpan={3} className="p-3 text-right uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Total ({filteredRecords.length} Catatan):
                      </td>
                      <td className="p-3 text-right text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        +{formatRp(filteredMetrics.masuk)}
                      </td>
                      <td className="p-3 text-right text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        -{formatRp(filteredMetrics.keluar)}
                      </td>
                      <td className="p-3 text-slate-600 dark:text-slate-300 text-[11px] font-semibold">
                        Sisa Selisih Mutasi: <span className={filteredMetrics.selisih >= 0 ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>{formatRp(filteredMetrics.selisih)}</span>
                      </td>
                      <td className="p-3 text-right font-black text-blue-700 dark:text-blue-300 whitespace-nowrap bg-blue-100/40 dark:bg-blue-950/30">
                        {formatRp(metrics.saldoKasSaatIni)}
                      </td>
                      <td className="p-3"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* SUBTAB 2: REKAP KATEGORI */}
        {activeSubTab === 'kategori' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pemasukan by Kategori */}
            <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center font-bold">
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Rekap Sumber Pemasukan</h3>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {categoryStats.filter(c => c.jenis === 'masuk').map((cat, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">{cat.kategori}</span>
                      <span className="text-[10px] text-slate-400">{cat.count} Transaksi</span>
                    </div>
                    <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                      {formatRp(cat.total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pengeluaran by Kategori */}
            <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center font-bold">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Rekap Pos Pengeluaran</h3>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {categoryStats.filter(c => c.jenis === 'keluar').map((cat, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">{cat.kategori}</span>
                      <span className="text-[10px] text-slate-400">{cat.count} Transaksi</span>
                    </div>
                    <span className="font-black text-rose-600 dark:text-rose-400 text-sm">
                      {formatRp(cat.total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 3: LAPORAN KAS BULANAN */}
        {activeSubTab === 'laporan' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800/60">
              <div>
                <h3 className="text-sm font-black text-blue-950 dark:text-blue-200">
                  Laporan Buku Kas Umum (BKU) — {formatMonthName(selectedBulan)}
                </h3>
                <p className="text-xs text-blue-800 dark:text-blue-300">
                  Saldo Awal: {formatRp(monthlyReportBKU.saldoAwalBulan)} | Pemasukan: +{formatRp(monthlyReportBKU.totalMasuk)} | Pengeluaran: -{formatRp(monthlyReportBKU.totalKeluar)} | Saldo Akhir: {formatRp(monthlyReportBKU.saldoAkhirBulan)}
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="month"
                  value={selectedBulan}
                  onChange={(e) => setSelectedBulan(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                />
                <button
                  onClick={() => setShowPrintModal(true)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-md cursor-pointer transition-all active:scale-95"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Lembar BKU</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    <th className="p-3 w-10 text-center">No</th>
                    <th className="p-3 whitespace-nowrap">Tanggal</th>
                    <th className="p-3 whitespace-nowrap">No Bukti</th>
                    <th className="p-3 min-w-[200px]">Uraian Transaksi</th>
                    <th className="p-3 text-right">Debit (Pemasukan)</th>
                    <th className="p-3 text-right">Kredit (Pengeluaran)</th>
                    <th className="p-3 text-right font-black">Saldo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {/* Saldo Awal Row */}
                  <tr className="bg-slate-100/70 dark:bg-slate-800/60 font-bold italic">
                    <td className="p-3 text-center">-</td>
                    <td className="p-3">{selectedBulan}-01</td>
                    <td className="p-3">-</td>
                    <td className="p-3">Saldo Kas Awal Bulan ({formatMonthName(selectedBulan)})</td>
                    <td className="p-3 text-right text-slate-500">-</td>
                    <td className="p-3 text-right text-slate-500">-</td>
                    <td className="p-3 text-right font-black text-slate-900 dark:text-white">
                      {formatRp(monthlyReportBKU.saldoAwalBulan)}
                    </td>
                  </tr>

                  {monthlyReportBKU.records.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                      <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                      <td className="p-3 font-bold">{r.tanggal}</td>
                      <td className="p-3 font-mono text-[11px] text-slate-500">{r.noBukti || "-"}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{r.keterangan}</td>
                      <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {r.jenis === 'masuk' ? formatRp(r.nominal) : '-'}
                      </td>
                      <td className="p-3 text-right font-bold text-rose-600 dark:text-rose-400">
                        {r.jenis === 'keluar' ? formatRp(r.nominal) : '-'}
                      </td>
                      <td className="p-3 text-right font-black text-slate-900 dark:text-white bg-blue-50/20 dark:bg-blue-950/10">
                        {formatRp(r.saldoBerjalan)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 font-black text-xs">
                    <td colSpan={4} className="p-3 text-right uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Total Mutasi Bulan Ini:
                    </td>
                    <td className="p-3 text-right text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {formatRp(monthlyReportBKU.totalMasuk)}
                    </td>
                    <td className="p-3 text-right text-rose-600 dark:text-rose-400 whitespace-nowrap">
                      {formatRp(monthlyReportBKU.totalKeluar)}
                    </td>
                    <td className="p-3 text-right text-blue-700 dark:text-blue-300 text-sm whitespace-nowrap bg-blue-100/50 dark:bg-blue-950/40">
                      {formatRp(monthlyReportBKU.saldoAkhirBulan)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: INPUT TRANSAKSI KAS */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-md w-full overflow-hidden">
            <div className={`flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 ${
              formJenis === 'masuk' ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'bg-rose-50 dark:bg-rose-950/40'
            }`}>
              <div className="flex items-center space-x-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                  formJenis === 'masuk' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                }`}>
                  {formJenis === 'masuk' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {formJenis === 'masuk' ? 'Input Pemasukan Dana MBG' : 'Input Pengeluaran / Belanja MBG'}
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jenis Transaksi <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formJenis}
                    onChange={(e) => {
                      const newJenis = e.target.value as 'masuk' | 'keluar';
                      setFormJenis(newJenis);
                      setFormKategori(newJenis === 'masuk' ? DEFAULT_KATEGORI_MASUK[0] : DEFAULT_KATEGORI_KELUAR[0]);
                    }}
                    className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                  >
                    <option value="masuk">Pemasukan MBG (+)</option>
                    <option value="keluar">Pengeluaran MBG (-)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tanggal <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formTanggal}
                    onChange={(e) => setFormTanggal(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Kategori <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formKategori}
                    onChange={(e) => setFormKategori(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                  >
                    {(formJenis === 'masuk' ? DEFAULT_KATEGORI_MASUK : DEFAULT_KATEGORI_KELUAR).map(k => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    No. Bukti / Kwitansi
                  </label>
                  <input
                    type="text"
                    placeholder="MBG/01/2026"
                    value={formNoBukti}
                    onChange={(e) => setFormNoBukti(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nominal Uang (Rp) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    placeholder="0"
                    value={formNominal}
                    onChange={(e) => setFormNominal(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full pl-10 pr-3.5 py-2 text-sm font-black rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Uraian / Keterangan Transaksi <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Misal: Pembelian beras 50kg, telur, sayuran segar, susu MBG, gas elpiji..."
                  value={formKeterangan}
                  onChange={(e) => setFormKeterangan(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Penanggung Jawab / Penerima
                </label>
                <input
                  type="text"
                  placeholder="Nama Pengelola / Petugas Dapur MBG"
                  value={formPenanggungJawab}
                  onChange={(e) => setFormPenanggungJawab(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveAdd}
                  className={`px-5 py-2 text-xs font-bold text-white rounded-xl shadow-md flex items-center space-x-1.5 cursor-pointer ${
                    formJenis === 'masuk' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Catatan MBG</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT TRANSAKSI KAS */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center space-x-2.5">
                <Pencil className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Transaksi Kas MBG</h3>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Info Penginput Transaksi */}
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-blue-500 block">Akun Penginput:</span>
                  <span className="font-extrabold text-blue-950 dark:text-blue-200">
                    {editingItem.petugasPencatat || editingItem.createdByName || "Admin"}
                  </span>
                </div>
                {isAdmin ? (
                  <span className="text-[10px] font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 px-2 py-0.5 rounded-md border border-amber-300/50">
                    Akses Admin
                  </span>
                ) : (
                  <span className="text-[10px] font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-900 dark:text-blue-200 px-2 py-0.5 rounded-md border border-blue-300/50">
                    Akun Anda
                  </span>
                )}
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
                    <option value="masuk">Pemasukan (+)</option>
                    <option value="keluar">Pengeluaran (-)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  value={editKategori}
                  onChange={(e) => setEditKategori(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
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
                  Uraian / Keterangan
                </label>
                <input
                  type="text"
                  value={editKeterangan}
                  onChange={(e) => setEditKeterangan(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Penanggung Jawab
                </label>
                <input
                  type="text"
                  value={editPenanggungJawab}
                  onChange={(e) => setEditPenanggungJawab(e.target.value)}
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

      {/* MODAL: CETAK BUKU KAS MBG (PRINT PREVIEW) */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center space-x-2">
                <Printer className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-bold">Cetak Pembukuan Kas MBG</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-xs flex items-center space-x-1 cursor-pointer transition-all active:scale-95"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Sekarang (Print / PDF)</span>
                </button>
                <button
                  onClick={handleExportExcel}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1 cursor-pointer transition-all active:scale-95"
                  title="Download File Excel (.xlsx)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Download Excel</span>
                </button>
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scope Filter Bar (Screen only) */}
            <div className="px-6 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div className="flex items-center space-x-2 text-xs">
                <span className="font-bold text-slate-600">Pilih Data yang Dicetak:</span>
                <button
                  onClick={() => setPrintScope('bulan')}
                  className={`px-3 py-1 rounded-lg font-bold text-xs cursor-pointer transition-all ${
                    printScope === 'bulan'
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white text-slate-700 hover:bg-slate-200 border border-slate-300"
                  }`}
                >
                  Bulan {formatMonthName(selectedBulan)}
                </button>
                <button
                  onClick={() => setPrintScope('semua')}
                  className={`px-3 py-1 rounded-lg font-bold text-xs cursor-pointer transition-all ${
                    printScope === 'semua'
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white text-slate-700 hover:bg-slate-200 border border-slate-300"
                  }`}
                >
                  Semua Riwayat ({kasSekolahList.length})
                </button>
                <button
                  onClick={() => setPrintScope('terfilter')}
                  className={`px-3 py-1 rounded-lg font-bold text-xs cursor-pointer transition-all ${
                    printScope === 'terfilter'
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white text-slate-700 hover:bg-slate-200 border border-slate-300"
                  }`}
                >
                  Data Terfilter ({filteredRecords.length})
                </button>
              </div>
              <span className="text-[11px] text-slate-500 font-medium">
                Total {reportDataForPrint.records.length} baris transaksi siap dicetak
              </span>
            </div>

            {/* Printable Content */}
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

              <div className="text-center space-y-1">
                <h3 className="text-sm font-black uppercase tracking-wide text-slate-950 underline decoration-2">
                  LAPORAN PEMBUKUAN KAS MAKAN BERGIZI GRATIS (MBG)
                </h3>
                <p className="text-xs font-bold text-slate-700">
                  Periode: {reportDataForPrint.periodeLabel}
                </p>
              </div>

              {/* Table Data */}
              <table className="w-full text-xs border-collapse border border-slate-900">
                <thead>
                  <tr className="bg-slate-100 text-slate-950 font-black border-b border-slate-900 text-center">
                    <th className="border border-slate-900 p-2 w-10">NO</th>
                    <th className="border border-slate-900 p-2 w-24">TANGGAL</th>
                    <th className="border border-slate-900 p-2 text-right">PEMASUKAN (DEBIT)</th>
                    <th className="border border-slate-900 p-2 text-right">PENGELUARAN (KREDIT)</th>
                    <th className="border border-slate-900 p-2 text-left">URAIAN / KETERANGAN</th>
                    <th className="border border-slate-900 p-2 text-right">SALDO KAS</th>
                  </tr>
                </thead>
                <tbody>
                  {printScope === 'bulan' && reportDataForPrint.saldoAwal > 0 && (
                    <tr className="border-b border-slate-400 text-slate-900 italic font-semibold bg-slate-50">
                      <td className="border border-slate-900 p-2 text-center">-</td>
                      <td className="border border-slate-900 p-2 text-center">{selectedBulan}-01</td>
                      <td className="border border-slate-900 p-2 text-right">-</td>
                      <td className="border border-slate-900 p-2 text-right">-</td>
                      <td className="border border-slate-900 p-2">Saldo Kas Awal Bulan ({formatMonthName(selectedBulan)})</td>
                      <td className="border border-slate-900 p-2 text-right font-black">{formatRp(reportDataForPrint.saldoAwal)}</td>
                    </tr>
                  )}

                  {reportDataForPrint.records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="border border-slate-900 p-6 text-center text-slate-500 italic">
                        Tidak ada transaksi kas MBG pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    reportDataForPrint.records.map((r, idx) => (
                      <tr key={r.id} className="border-b border-slate-400 text-slate-900">
                        <td className="border border-slate-900 p-2 text-center font-bold">{idx + 1}</td>
                        <td className="border border-slate-900 p-2 text-center whitespace-nowrap">{r.tanggal}</td>
                        <td className="border border-slate-900 p-2 text-right font-semibold text-emerald-800 whitespace-nowrap">
                          {r.jenis === 'masuk' ? formatRp(r.nominal) : '-'}
                        </td>
                        <td className="border border-slate-900 p-2 text-right font-semibold text-rose-800 whitespace-nowrap">
                          {r.jenis === 'keluar' ? formatRp(r.nominal) : '-'}
                        </td>
                        <td className="border border-slate-900 p-2 font-medium">
                          {r.keterangan}
                          {r.kategori && <span className="text-[10px] text-slate-600 block">[{r.kategori}]</span>}
                        </td>
                        <td className="border border-slate-900 p-2 text-right font-black whitespace-nowrap">{formatRp(r.saldoBerjalan || 0)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-200 font-black border-t-2 border-slate-900 text-slate-950">
                    <td colSpan={2} className="border border-slate-900 p-2 text-right uppercase">
                      TOTAL:
                    </td>
                    <td className="border border-slate-900 p-2 text-right text-emerald-900">{formatRp(reportDataForPrint.totalMasuk)}</td>
                    <td className="border border-slate-900 p-2 text-right text-rose-900">{formatRp(reportDataForPrint.totalKeluar)}</td>
                    <td className="border border-slate-900 p-2 text-left uppercase text-[11px]">
                      SISA SALDO KAS MBG:
                    </td>
                    <td className="border border-slate-900 p-2 text-right text-sm">{formatRp(reportDataForPrint.saldoAkhir)}</td>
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
                  <p className="font-bold text-slate-950 uppercase">Koordinator / Pengelola MBG</p>
                  <div className="h-20" />
                  <p className="font-black text-slate-950 underline">{currentUser?.nama || config.Nama_Guru || "Pengelola MBG"}</p>
                  <p className="text-[11px] font-mono text-slate-600">NIP. {currentUser?.nip || config.NIP_Guru || "-"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CETAK BUKTI / KUITANSI TRANSAKSI MBG */}
      {printingReceiptItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center space-x-2">
                <Printer className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-bold">Bukti / Kuitansi Transaksi Kas MBG</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1 cursor-pointer transition-all active:scale-95"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak (Print)</span>
                </button>
                <button
                  onClick={() => setPrintingReceiptItem(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar bg-white text-slate-900 space-y-4 print:p-0">
              {/* Kop Surat Kuitansi */}
              <div className="border-b-2 border-slate-900 pb-3 text-center flex items-center justify-between gap-3">
                {(config.Logo_Kiri || config.Logo_Sekolah) ? (
                  <img src={config.Logo_Kiri || config.Logo_Sekolah} alt="Logo" className="w-12 h-12 object-contain shrink-0" />
                ) : <div className="w-12 h-12 shrink-0 hidden sm:block" />}
                <div className="flex-1 text-center">
                  <h4 className="text-[11px] font-bold uppercase text-slate-700">{config.Pemerintah || "PEMERINTAH DAERAH"}</h4>
                  <h3 className="text-sm font-black uppercase text-slate-950">{config.Nama_Sekolah || "SEKOLAH DASAR NEGERI"}</h3>
                  <p className="text-[10px] text-slate-600">{config.Alamat_Sekolah || "Alamat Sekolah"}</p>
                </div>
                {(config.Logo_Kanan || config.Logo_Sekolah) ? (
                  <img src={config.Logo_Kanan || config.Logo_Sekolah} alt="Logo" className="w-12 h-12 object-contain shrink-0" />
                ) : <div className="w-12 h-12 shrink-0 hidden sm:block" />}
              </div>

              <div className="text-center">
                <h3 className="text-sm font-black uppercase tracking-wide underline decoration-2">
                  BUKTI TRANSAKSI KAS MAKAN BERGIZI GRATIS (MBG)
                </h3>
                <p className="text-[11px] font-mono text-slate-600">
                  No. Bukti: {printingReceiptItem.noBukti || `MBG-${printingReceiptItem.id.slice(-6).toUpperCase()}`}
                </p>
              </div>

              <div className="space-y-2.5 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-500">Tanggal:</span>
                  <span className="col-span-2 font-bold text-slate-900">{printingReceiptItem.tanggal}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-500">Jenis Transaksi:</span>
                  <span className="col-span-2 font-black">
                    {printingReceiptItem.jenis === 'masuk' ? (
                      <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">Pemasukan Kas MBG (Penerimaan Dana)</span>
                    ) : (
                      <span className="text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">Pengeluaran Kas MBG (Belanja / Operasional)</span>
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-500">Kategori MBG:</span>
                  <span className="col-span-2 font-semibold text-slate-800">{printingReceiptItem.kategori}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-500">Uraian / Keterangan:</span>
                  <span className="col-span-2 font-bold text-slate-900">{printingReceiptItem.keterangan}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-500">Jumlah Uang:</span>
                  <span className="col-span-2 font-black text-base text-slate-950">
                    {formatRp(printingReceiptItem.nominal)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-2">
                  <span className="font-bold text-slate-500">Terbilang:</span>
                  <span className="col-span-2 italic font-semibold text-slate-800">
                    "{terbilangRp(printingReceiptItem.nominal)}"
                  </span>
                </div>
                {printingReceiptItem.penanggungJawab && (
                  <div className="grid grid-cols-3 gap-2">
                    <span className="font-bold text-slate-500">Penanggung Jawab:</span>
                    <span className="col-span-2 font-semibold text-slate-800">{printingReceiptItem.penanggungJawab}</span>
                  </div>
                )}
              </div>

              {/* Tanda Tangan */}
              <div className="grid grid-cols-2 gap-4 pt-4 text-xs text-center">
                <div>
                  <p className="font-medium text-slate-600">Penerima / Penyetor,</p>
                  <div className="h-16" />
                  <p className="font-black text-slate-950 underline">{printingReceiptItem.penanggungJawab || "......................................."}</p>
                </div>
                <div>
                  <p className="font-medium text-slate-600">Pengelola / Bendahara MBG,</p>
                  <div className="h-16" />
                  <p className="font-black text-slate-950 underline">{currentUser?.nama || config.Nama_Guru || "Pengelola MBG"}</p>
                  <p className="text-[10px] text-slate-500">NIP. {currentUser?.nip || config.NIP_Guru || "-"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: KONFIRMASI HAPUS TRANSAKSI TUNGGAL */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center space-y-4">
              <div className="w-14 h-14 bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                <Trash2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Hapus Transaksi Kas MBG?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Transaksi kas berikut akan dihapus secara permanen dari sistem pembukuan MBG.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 text-left space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">Tanggal:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{deletingItem.tanggal}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">Jenis:</span>
                  <span className={`font-black ${deletingItem.jenis === 'masuk' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {deletingItem.jenis === 'masuk' ? 'Pemasukan MBG (+)' : 'Pengeluaran MBG (-)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">Nominal:</span>
                  <span className="font-black text-slate-900 dark:text-white">{formatRp(deletingItem.nominal)}</span>
                </div>
                <div className="border-t border-slate-200 dark:border-slate-700 pt-1 mt-1">
                  <span className="text-slate-400 block text-[10px]">Keterangan:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">{deletingItem.keterangan}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingItem(null)}
                  className="w-full py-2.5 px-4 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteSingle}
                  className="w-full py-2.5 px-4 text-xs font-bold text-white bg-red-600 hover:bg-red-700 active:scale-95 rounded-xl cursor-pointer shadow-md transition-all flex items-center justify-center space-x-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Ya, Hapus</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: KONFIRMASI HAPUS MASAL */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center space-y-4">
              <div className="w-14 h-14 bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                <Trash2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Hapus ({selectedIds.length}) Transaksi Kas MBG Sekaligus?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Sebanyak <strong>{selectedIds.length} data pembukuan MBG</strong> yang Anda centang akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={isBulkDeleting}
                  onClick={() => setShowBulkDeleteConfirm(false)}
                  className="w-full py-2.5 px-4 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isBulkDeleting}
                  onClick={confirmDeleteBulk}
                  className="w-full py-2.5 px-4 text-xs font-bold text-white bg-red-600 hover:bg-red-700 active:scale-95 disabled:opacity-50 rounded-xl cursor-pointer shadow-md transition-all flex items-center justify-center space-x-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isBulkDeleting ? "Menghapus..." : `Ya, Hapus (${selectedIds.length})`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
