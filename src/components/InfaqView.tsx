import React, { useState, useMemo, useEffect } from "react";
import { 
  HeartHandshake, 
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
  Printer,
  Coins,
  CheckCircle2,
  Building2,
  FileText
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Siswa, InfaqRecord, Pengaturan, UserAccount } from "../types";
import { saveDocument, deleteDocument, COLLECTIONS } from "../lib/firebase";
import { 
  notifySimpanSuccess, 
  notifySimpanError, 
  notifyHapusSuccess, 
  notifyHapusError, 
  confirmDeleteAlert 
} from "../lib/swal";

interface InfaqViewProps {
  siswaList: Siswa[];
  infaqList: InfaqRecord[];
  currentUser?: UserAccount | null;
  config?: Pengaturan;
  availableKelasList?: string[];
}

export const InfaqView: React.FC<InfaqViewProps> = ({
  siswaList,
  infaqList = [],
  currentUser,
  config,
  availableKelasList = []
}) => {
  const isGuru = currentUser?.role === "guru";
  const assignedKelas = currentUser?.assignedKelas || [];

  // Allowed classes for current user
  const userKelasOptions = useMemo(() => {
    if (isGuru && assignedKelas.length > 0) {
      return [...assignedKelas].sort();
    }
    if (availableKelasList && availableKelasList.length > 0) {
      return [...availableKelasList].sort();
    }
    const set = new Set<string>();
    siswaList.forEach((s) => {
      if (s.kelas) set.add(s.kelas);
    });
    return Array.from(set).sort();
  }, [isGuru, assignedKelas, availableKelasList, siswaList]);

  // Filtered infaq collection for current user
  const scopedInfaqList = useMemo(() => {
    if (isGuru && userKelasOptions.length > 0) {
      const allowedSet = new Set(userKelasOptions);
      return infaqList.filter((item) => allowedSet.has(item.kelas) || item.kelas === "Semua Kelas");
    }
    return infaqList;
  }, [infaqList, isGuru, userKelasOptions]);

  // Form States
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalJenis, setModalJenis] = useState<'masuk' | 'keluar'>('masuk');
  const [tanggal, setTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [selectedKelasForm, setSelectedKelasForm] = useState<string>("");
  const [nominal, setNominal] = useState<number | "">("");
  const [keterangan, setKeterangan] = useState("");

  // Default class selection
  useEffect(() => {
    if (!selectedKelasForm && userKelasOptions.length > 0) {
      setSelectedKelasForm(userKelasOptions[0]);
    }
  }, [userKelasOptions, selectedKelasForm]);

  // Filter States
  const [search, setSearch] = useState("");
  const [selectedKelasFilter, setSelectedKelasFilter] = useState("");
  const [selectedJenisFilter, setSelectedJenisFilter] = useState<'all' | 'masuk' | 'keluar'>('all');
  const [selectedBulanFilter, setSelectedBulanFilter] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<'transaksi' | 'rekap_kelas'>('transaksi');

  // Edit States
  const [editingItem, setEditingItem] = useState<InfaqRecord | null>(null);
  const [editTanggal, setEditTanggal] = useState("");
  const [editKelas, setEditKelas] = useState("");
  const [editJenis, setEditJenis] = useState<'masuk' | 'keluar'>('masuk');
  const [editNominal, setEditNominal] = useState<number | "">("");
  const [editKeterangan, setEditKeterangan] = useState("");

  // Filtered Transactions
  const filteredTransactions = useMemo(() => {
    return scopedInfaqList
      .filter((t) => {
        if (selectedKelasFilter && t.kelas !== selectedKelasFilter) return false;
        if (selectedJenisFilter !== 'all' && t.jenis !== selectedJenisFilter) return false;
        if (selectedBulanFilter && !t.tanggal.startsWith(selectedBulanFilter)) return false;
        if (search) {
          const q = search.toLowerCase();
          const matchKet = (t.keterangan || "").toLowerCase().includes(q);
          const matchKelas = (t.kelas || "").toLowerCase().includes(q);
          const matchPetugas = (t.namaPetugas || "").toLowerCase().includes(q);
          if (!matchKet && !matchKelas && !matchPetugas) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
  }, [scopedInfaqList, selectedKelasFilter, selectedJenisFilter, selectedBulanFilter, search]);

  // Metrics (Filtered by selectedKelasFilter if set, or overall scoped user classes)
  const metrics = useMemo(() => {
    let totalMasuk = 0;
    let totalKeluar = 0;
    let count = 0;

    scopedInfaqList.forEach((t) => {
      if (selectedKelasFilter && t.kelas !== selectedKelasFilter && t.kelas !== "Semua Kelas") return;
      const val = Number(t.nominal) || 0;
      count++;
      if (t.jenis === 'masuk') totalMasuk += val;
      if (t.jenis === 'keluar') totalKeluar += val;
    });

    return {
      totalMasuk,
      totalKeluar,
      totalSaldo: totalMasuk - totalKeluar,
      totalTransaksi: count
    };
  }, [scopedInfaqList, selectedKelasFilter]);

  // Rekap per kelas summary
  const rekapPerKelas = useMemo(() => {
    const map: Record<string, { masuk: number; keluar: number; saldo: number }> = {};
    
    // Initialize user's allowed classes
    userKelasOptions.forEach((k) => {
      map[k] = { masuk: 0, keluar: 0, saldo: 0 };
    });

    scopedInfaqList.forEach((t) => {
      if (!map[t.kelas]) {
        map[t.kelas] = { masuk: 0, keluar: 0, saldo: 0 };
      }
      const val = Number(t.nominal) || 0;
      if (t.jenis === 'masuk') {
        map[t.kelas].masuk += val;
        map[t.kelas].saldo += val;
      } else if (t.jenis === 'keluar') {
        map[t.kelas].keluar += val;
        map[t.kelas].saldo -= val;
      }
    });

    return Object.entries(map)
      .map(([kelas, val]) => ({
        kelas,
        ...val
      }))
      .sort((a, b) => a.kelas.localeCompare(b.kelas, "id", { numeric: true }));
  }, [userKelasOptions, scopedInfaqList]);

  // Format IDR Currency
  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(val || 0);
  };

  // Open modal for Setor or Penarikan
  const handleOpenAddModal = (jenis: 'masuk' | 'keluar') => {
    setModalJenis(jenis);
    setNominal("");
    setKeterangan(jenis === 'masuk' ? "Infaq Harian / Jumat Berkah" : "Penggunaan / Penarikan Dana Infaq");
    setShowAddModal(true);
  };

  // Save new infaq transaction
  const handleSaveInfaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nominal || Number(nominal) <= 0) {
      notifySimpanError("Nominal infaq harus lebih besar dari 0!");
      return;
    }

    const targetKelas = selectedKelasForm || (userKelasOptions.length > 0 ? userKelasOptions[0] : "Semua Kelas");
    const docId = `infaq_${Date.now()}`;
    const newRecord: InfaqRecord = {
      id: docId,
      tanggal,
      kelas: targetKelas,
      jenis: modalJenis,
      nominal: Number(nominal),
      keterangan: keterangan.trim() || (modalJenis === 'masuk' ? "Setor Infaq Kelas" : "Penarikan Dana Infaq"),
      namaPetugas: currentUser?.nama || "Guru/Admin",
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.INFAQ, docId, newRecord);
      notifySimpanSuccess(
        modalJenis === 'masuk'
          ? `Setor Infaq Kelas ${targetKelas} sebesar ${formatRupiah(Number(nominal))} berhasil disimpan!`
          : `Penarikan Infaq sebesar ${formatRupiah(Number(nominal))} berhasil dicatat!`
      );
      setShowAddModal(false);
      setNominal("");
      setKeterangan("");
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menyimpan transaksi infaq.");
    }
  };

  // Handle Edit Start
  const handleStartEdit = (item: InfaqRecord) => {
    setEditingItem(item);
    setEditTanggal(item.tanggal);
    setEditKelas(item.kelas);
    setEditJenis(item.jenis);
    setEditNominal(item.nominal);
    setEditKeterangan(item.keterangan || "");
  };

  // Update Infaq
  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (!editNominal || Number(editNominal) <= 0) {
      notifySimpanError("Nominal infaq tidak boleh kosong / 0!");
      return;
    }

    const updatedRecord: InfaqRecord = {
      ...editingItem,
      tanggal: editTanggal,
      kelas: editKelas,
      jenis: editJenis,
      nominal: Number(editNominal),
      keterangan: editKeterangan.trim(),
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.INFAQ, editingItem.id, updatedRecord);
      notifySimpanSuccess("Data transaksi infaq berhasil diperbarui!");
      setEditingItem(null);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal memperbarui transaksi infaq.");
    }
  };

  // Delete Infaq
  const handleDelete = async (id: string) => {
    const confirmed = await confirmDeleteAlert("Apakah Anda yakin ingin menghapus catatan infaq ini?");
    if (!confirmed) return;

    try {
      await deleteDocument(COLLECTIONS.INFAQ, id);
      notifyHapusSuccess("Catatan infaq berhasil dihapus!");
    } catch (err: any) {
      notifyHapusError("Gagal menghapus catatan infaq.");
    }
  };

  // Export PDF Report
  const handlePrintPDF = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    
    // Header Kop dengan Logo Kiri & Logo Kanan
    const logoKiri = config?.Logo_Kiri || config?.Logo_Sekolah;
    const logoKanan = config?.Logo_Kanan || config?.Logo_Sekolah;
    if (logoKiri) {
      try {
        doc.addImage(logoKiri, "PNG", 15, 10, 18, 18);
      } catch {
        try { doc.addImage(logoKiri, "JPEG", 15, 10, 18, 18); } catch {}
      }
    }
    if (logoKanan && logoKanan !== logoKiri) {
      try {
        doc.addImage(logoKanan, "PNG", 210 - 15 - 18, 10, 18, 18);
      } catch {
        try { doc.addImage(logoKanan, "JPEG", 210 - 15 - 18, 10, 18, 18); } catch {}
      }
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text((config?.Pemerintah || "PEMERINTAH KOTA / KABUPATEN").toUpperCase(), 105, 14, { align: "center" });
    doc.setFontSize(14);
    doc.text((config?.Nama_Sekolah || "SD NEGERI 1 SINARANCANG").toUpperCase(), 105, 20, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(config?.Alamat_Sekolah || "Jalan Raya Sinarancang", 105, 25, { align: "center" });
    doc.setLineWidth(0.8);
    doc.line(15, 28, 195, 28);
    doc.setLineWidth(0.2);
    doc.line(15, 29, 195, 29);

    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("LAPORAN KAS & REKAP INFAQ SEKOLAH", 105, 36, { align: "center" });
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    
    const filterInfo = selectedKelasFilter 
      ? `Kelas: ${selectedKelasFilter}` 
      : (isGuru ? `Kelas Guru: ${userKelasOptions.join(", ")}` : "Semua Kelas");
    doc.text(`Kategori / Filter: ${filterInfo}`, 15, 43);
    doc.text(`Tanggal Cetak: ${new Date().toLocaleDateString("id-ID")}`, 195, 43, { align: "right" });

    // Summary Box
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(`Total Setor Infaq: ${formatRupiah(metrics.totalMasuk)}  |  Total Penarikan: ${formatRupiah(metrics.totalKeluar)}  |  Saldo Keseluruhan: ${formatRupiah(metrics.totalSaldo)}`, 15, 49);

    // Table Data
    const head = [["No", "Tanggal", "Kelas", "Jenis", "Nominal (Rp)", "Keterangan", "Petugas"]];
    const body = filteredTransactions.map((t, idx) => [
      idx + 1,
      t.tanggal,
      t.kelas,
      t.jenis === "masuk" ? "Setor Masuk" : "Penarikan",
      formatRupiah(t.nominal),
      t.keterangan || "-",
      t.namaPetugas || "Guru"
    ]);

    autoTable(doc, {
      startY: 53,
      head: head,
      body: body,
      theme: "grid",
      headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: "bold", fontSize: 8, halign: "center" },
      styles: { fontSize: 8, cellPadding: 2, valign: "middle" },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 25, halign: "center" },
        2: { cellWidth: 22, halign: "center" },
        3: { cellWidth: 25, halign: "center" },
        4: { cellWidth: 32, halign: "right" },
        5: { cellWidth: 42 },
        6: { cellWidth: 24, halign: "center" }
      }
    });

    // Signature
    const finalY = (doc as any).lastAutoTable.finalY + 15;
    if (finalY < 250) {
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(`${config?.Tempat_Tanda_Tangan || "Sinarancang"}, ${new Date().toLocaleDateString("id-ID")}`, 140, finalY);
      doc.text("Guru / Pengelola Infaq,", 140, finalY + 5);
      doc.text(config?.Nama_Guru || currentUser?.nama || "Drs. Yefri Haryanto, M.Pd.", 140, finalY + 22);
      doc.text(`NIP. ${config?.NIP_Guru || "-"}`, 140, finalY + 27);
    }

    doc.save(`Laporan_Infaq_${selectedKelasFilter || "Sekolah"}_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-xs">
            <Coins className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              Kas &amp; Rekap Infaq Sekolah
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                {isGuru ? `Guru (${userKelasOptions.join(", ")})` : "Admin Full Access"}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pencatatan infaq per kelas, total setor, penarikan &amp; rincian saldo keseluruhan
            </p>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleOpenAddModal('masuk')}
            className="flex items-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Setor Infaq Kelas</span>
          </button>

          <button
            onClick={() => handleOpenAddModal('keluar')}
            className="flex items-center space-x-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>Penarikan Dana Infaq</span>
          </button>

          <button
            onClick={handlePrintPDF}
            className="flex items-center space-x-2 px-3.5 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Setor Card */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Setor Infaq</p>
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
            {formatRupiah(metrics.totalMasuk)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {selectedKelasFilter ? `Kelas ${selectedKelasFilter}` : "Seluruh Kelas Terdaftar"}
          </p>
        </div>

        {/* Total Penarikan Card */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Penarikan</p>
            <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-2">
            {formatRupiah(metrics.totalKeluar)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Penggunaan / penyaluran dana</p>
        </div>

        {/* Saldo Keseluruhan Card */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4 rounded-2xl shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-emerald-100">Saldo Keseluruhan Infaq</p>
            <div className="p-2 rounded-xl bg-white/20 text-white backdrop-blur-xs">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-2">
            {formatRupiah(metrics.totalSaldo)}
          </p>
          <p className="text-[11px] text-emerald-100 mt-1">Saldo aktif siap disalurkan</p>
        </div>

        {/* Total Transaksi Card */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Transaksi</p>
            <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-extrabold text-slate-800 dark:text-white mt-2">
            {metrics.totalTransaksi} <span className="text-xs font-normal text-slate-500">Catatan</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Riwayat masuk &amp; keluar</p>
        </div>
      </div>

      {/* Navigation Sub-Tabs & Filters */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
          {/* Sub Tab Switching */}
          <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
            <button
              onClick={() => setActiveSubTab('transaksi')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeSubTab === 'transaksi'
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Riwayat Transaksi
            </button>
            <button
              onClick={() => setActiveSubTab('rekap_kelas')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeSubTab === 'rekap_kelas'
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Rekap Infaq Per-Kelas
            </button>
          </div>

          {/* Quick Info Badge */}
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Menampilkan <span className="font-bold text-slate-800 dark:text-white">{filteredTransactions.length}</span> transaksi infaq
          </div>
        </div>

        {/* Filter Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari keterangan, kelas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs font-medium border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Filter Kelas */}
          <div>
            <select
              value={selectedKelasFilter}
              onChange={(e) => setSelectedKelasFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 outline-none cursor-pointer"
            >
              <option value="">Semua Kelas / Kategori</option>
              {userKelasOptions.map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Jenis */}
          <div>
            <select
              value={selectedJenisFilter}
              onChange={(e) => setSelectedJenisFilter(e.target.value as any)}
              className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none cursor-pointer"
            >
              <option value="all">Semua Jenis (Setor &amp; Tarik)</option>
              <option value="masuk">Setor Infaq (Masuk)</option>
              <option value="keluar">Penarikan (Keluar)</option>
            </select>
          </div>

          {/* Filter Bulan */}
          <div>
            <input
              type="month"
              value={selectedBulanFilter}
              onChange={(e) => setSelectedBulanFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none"
            />
          </div>
        </div>
      </div>

      {/* Main Content View */}
      {activeSubTab === 'transaksi' ? (
        /* Tab 1: Table Transaksi Infaq */
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider">
                  <th className="p-3 text-center w-12">No</th>
                  <th className="p-3">Tanggal</th>
                  <th className="p-3 text-center">Kelas</th>
                  <th className="p-3 text-center">Jenis Transaksi</th>
                  <th className="p-3 text-right">Nominal (Rp)</th>
                  <th className="p-3">Keterangan</th>
                  <th className="p-3 text-center">Petugas / Guru</th>
                  <th className="p-3 text-center w-24">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-200">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400 font-medium">
                      Belum ada data transaksi infaq yang dicatat.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((t, idx) => (
                    <tr key={t.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/40 transition-colors">
                      <td className="p-3 text-center font-bold text-slate-400">{idx + 1}</td>
                      <td className="p-3 font-semibold whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {t.tanggal}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className="px-2.5 py-1 rounded-lg font-extrabold text-[11px] bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                          Kelas {t.kelas}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        {t.jenis === 'masuk' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                            <ArrowUpRight className="w-3.5 h-3.5" /> Setor Masuk
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                            <ArrowDownLeft className="w-3.5 h-3.5" /> Penarikan
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-black text-sm whitespace-nowrap">
                        <span className={t.jenis === 'masuk' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                          {t.jenis === 'masuk' ? '+' : '-'} {formatRupiah(t.nominal)}
                        </span>
                      </td>
                      <td className="p-3 max-w-xs font-medium text-slate-600 dark:text-slate-300">
                        {t.keterangan || "-"}
                      </td>
                      <td className="p-3 text-center text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
                        {t.namaPetugas || "Guru/Admin"}
                      </td>
                      <td className="p-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center space-x-1">
                          <button
                            onClick={() => handleStartEdit(t)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-blue-600 dark:text-blue-400 transition-colors"
                            title="Edit Infaq"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(t.id)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-rose-600 dark:text-rose-400 transition-colors"
                            title="Hapus Infaq"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Tab 2: Rekap Infaq Per-Kelas */
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600" />
              Rincian Total Infaq Per-Kelas
            </h3>
            <p className="text-xs text-slate-500">Saldo = Total Setor - Total Penarikan Per Kelas</p>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider">
                  <th className="p-3 text-center w-12">No</th>
                  <th className="p-3">Nama Kelas</th>
                  <th className="p-3 text-right text-emerald-600">Total Setor Infaq</th>
                  <th className="p-3 text-right text-rose-600">Total Penarikan</th>
                  <th className="p-3 text-right">Saldo Infaq Kelas</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-200">
                {rekapPerKelas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-medium">
                      Belum ada kelas terdaftar.
                    </td>
                  </tr>
                ) : (
                  rekapPerKelas.map((item, idx) => (
                    <tr key={item.kelas} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/40 transition-colors">
                      <td className="p-3 text-center font-bold text-slate-400">{idx + 1}</td>
                      <td className="p-3 font-extrabold text-sm text-slate-900 dark:text-white">
                        Kelas {item.kelas}
                      </td>
                      <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(item.masuk)}
                      </td>
                      <td className="p-3 text-right font-bold text-rose-600 dark:text-rose-400">
                        {formatRupiah(item.keluar)}
                      </td>
                      <td className="p-3 text-right font-black text-sm text-slate-900 dark:text-white">
                        {formatRupiah(item.saldo)}
                      </td>
                      <td className="p-3 text-center">
                        {item.saldo > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" /> Ada Saldo
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500">
                            Rp 0
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 dark:bg-slate-900 font-extrabold text-slate-900 dark:text-white text-xs border-t-2 border-slate-200 dark:border-slate-700">
                  <td colSpan={2} className="p-3 text-right">TOTAL KESELURUHANN:</td>
                  <td className="p-3 text-right text-emerald-600 dark:text-emerald-400">
                    {formatRupiah(rekapPerKelas.reduce((acc, r) => acc + r.masuk, 0))}
                  </td>
                  <td className="p-3 text-right text-rose-600 dark:text-rose-400">
                    {formatRupiah(rekapPerKelas.reduce((acc, r) => acc + r.keluar, 0))}
                  </td>
                  <td className="p-3 text-right text-emerald-600 dark:text-emerald-400 font-black text-sm">
                    {formatRupiah(rekapPerKelas.reduce((acc, r) => acc + r.saldo, 0))}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Tambah Setor / Penarikan Infaq */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center space-x-2">
                <div className={`p-2 rounded-xl ${modalJenis === 'masuk' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                  {modalJenis === 'masuk' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                </div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  {modalJenis === 'masuk' ? "Setor Infaq Per-Kelas" : "Penarikan / Pengeluaran Infaq"}
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveInfaq} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Tanggal Transaksi</label>
                <input
                  type="date"
                  required
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kelas Target / Peruntukan</label>
                <select
                  value={selectedKelasForm}
                  onChange={(e) => setSelectedKelasForm(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                >
                  {userKelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                  {!isGuru && <option value="Semua Kelas">Semua Kelas / Kas Umum</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nominal (Rupiah)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="Contoh: 50000"
                    value={nominal}
                    onChange={(e) => setNominal(e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full pl-9 pr-3 py-2 text-sm font-extrabold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Keterangan / Keperluan</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Infaq Jumat Berkah, Pembelian karpet, bantuan siswa..."
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  className="w-full p-3 text-xs font-medium border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`flex items-center space-x-2 px-5 py-2 text-xs font-bold text-white rounded-xl shadow-md transition-all cursor-pointer ${
                    modalJenis === 'masuk' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Transaksi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Transaksi Infaq */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-blue-600" />
                Edit Transaksi Infaq
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={editTanggal}
                  onChange={(e) => setEditTanggal(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kelas</label>
                <select
                  value={editKelas}
                  onChange={(e) => setEditKelas(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none"
                >
                  {userKelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                  {!isGuru && <option value="Semua Kelas">Semua Kelas / Kas Umum</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Jenis</label>
                <select
                  value={editJenis}
                  onChange={(e) => setEditJenis(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none"
                >
                  <option value="masuk">Setor Infaq (Masuk)</option>
                  <option value="keluar">Penarikan (Keluar)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nominal (Rupiah)</label>
                <input
                  type="number"
                  value={editNominal}
                  onChange={(e) => setEditNominal(e.target.value === "" ? "" : Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-extrabold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Keterangan</label>
                <input
                  type="text"
                  value={editKeterangan}
                  onChange={(e) => setEditKeterangan(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
