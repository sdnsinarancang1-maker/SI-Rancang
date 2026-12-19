import React, { useState, useMemo } from "react";
import { 
  MessageSquare, 
  Building2, 
  User, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  Send, 
  Filter, 
  Search, 
  GraduationCap, 
  Sparkles,
  Trash2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Check,
  X
} from "lucide-react";
import { KritikSaran, UserAccount } from "../types";
import { saveDocument, deleteDocument, COLLECTIONS } from "../lib/firebase";
import { notifySimpanSuccess, notifyHapusSuccess, confirmDeleteAlert, notifySimpanError } from "../lib/swal";

interface KritikSaranAdminViewProps {
  kritikSaranList: KritikSaran[];
  currentUser: UserAccount;
}

export const KritikSaranAdminView: React.FC<KritikSaranAdminViewProps> = ({
  kritikSaranList,
  currentUser
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'siswa_guru' | 'sekolah' | 'sistem_pembelajaran'>('all');
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'menunggu' | 'disetujui' | 'ditolak'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  const isGuru = currentUser?.role === 'guru';
  const assignedKelas = currentUser?.assignedKelas || [];

  const scopedKritikSaranList = useMemo(() => {
    if (isGuru && assignedKelas.length > 0) {
      return kritikSaranList.filter((k) => assignedKelas.includes(k.kelas));
    }
    return kritikSaranList;
  }, [kritikSaranList, isGuru, assignedKelas]);

  // Filtered List
  const filteredList = scopedKritikSaranList.filter((item) => {
    const itemApproval = item.statusPersetujuan || 'menunggu';
    const matchApproval = approvalFilter === 'all' || itemApproval === approvalFilter;
    const matchCategory = selectedCategory === 'all' || item.kategori === selectedCategory;
    const matchSearch = 
      item.studentNama.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.pengirimNama.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.pesan.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.kelas.toLowerCase().includes(searchTerm.toLowerCase());
    return matchApproval && matchCategory && matchSearch;
  }).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  // Count stats
  const totalMenunggu = scopedKritikSaranList.filter((k) => (!k.statusPersetujuan || k.statusPersetujuan === 'menunggu')).length;
  const totalDisetujui = scopedKritikSaranList.filter((k) => k.statusPersetujuan === 'disetujui').length;
  const totalDitolak = scopedKritikSaranList.filter((k) => k.statusPersetujuan === 'ditolak').length;
  const totalDitanggapi = scopedKritikSaranList.filter((k) => k.balasan).length;

  // Handle Approve
  const handleApprove = async (id: string) => {
    const itemToUpdate = kritikSaranList.find((k) => k.id === id);
    if (!itemToUpdate) return;

    const now = new Date();
    const formattedTanggal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const updatedItem: KritikSaran = {
      ...itemToUpdate,
      statusPersetujuan: 'disetujui',
      persetujuanOleh: currentUser.nama || "Admin",
      persetujuanTanggal: formattedTanggal,
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.KRITIK_SARAN, id, updatedItem);
      notifySimpanSuccess(`Kritik & saran dari ${itemToUpdate.pengirimNama} berhasil disetujui!`);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menyetujui kritik & saran.");
    }
  };

  // Handle Reject
  const handleReject = async (id: string) => {
    const itemToUpdate = kritikSaranList.find((k) => k.id === id);
    if (!itemToUpdate) return;

    const now = new Date();
    const formattedTanggal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const updatedItem: KritikSaran = {
      ...itemToUpdate,
      statusPersetujuan: 'ditolak',
      persetujuanCatatan: rejectNote.trim() || undefined,
      persetujuanOleh: currentUser.nama || "Admin",
      persetujuanTanggal: formattedTanggal,
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.KRITIK_SARAN, id, updatedItem);
      notifySimpanSuccess(`Kritik & saran dari ${itemToUpdate.pengirimNama} telah ditolak.`);
      setRejectingId(null);
      setRejectNote('');
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menolak kritik & saran.");
    }
  };

  // Handle Save Reply
  const handleSendReply = async (id: string) => {
    if (!replyText.trim()) {
      notifySimpanError("Tanggapan/balasan tidak boleh kosong.");
      return;
    }

    const itemToUpdate = kritikSaranList.find((k) => k.id === id);
    if (!itemToUpdate) return;

    const now = new Date();
    const formattedTanggal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const updatedItem: KritikSaran = {
      ...itemToUpdate,
      balasan: replyText.trim(),
      balasanTanggal: formattedTanggal,
      balasanOleh: currentUser.nama || "Pihak Sekolah",
      status: 'ditindaklanjuti',
      statusPersetujuan: itemToUpdate.statusPersetujuan === 'ditolak' ? 'ditolak' : 'disetujui',
      persetujuanOleh: itemToUpdate.persetujuanOleh || (currentUser.nama || "Admin"),
      persetujuanTanggal: itemToUpdate.persetujuanTanggal || formattedTanggal,
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.KRITIK_SARAN, id, updatedItem);
      notifySimpanSuccess("Tanggapan berhasil dikirimkan ke Orang Tua Siswa!");
      setActiveReplyId(null);
      setReplyText('');
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menyimpan tanggapan.");
    }
  };

  // Handle Delete Feedback
  const handleDeleteFeedback = async (id: string, sender: string) => {
    const isConfirmed = await confirmDeleteAlert(
      "Hapus Masukan ini?",
      `Penghapusan masukan dari ${sender} bersifat permanen.`
    );

    if (!isConfirmed) return;

    try {
      await deleteDocument(COLLECTIONS.KRITIK_SARAN, id);
      notifyHapusSuccess("Kritik & saran berhasil dihapus!");
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menghapus data.");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Kritik &amp; Saran Orang Tua Siswa</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Sistem verifikasi, persetujuan admin/pengelola, dan tanggapan resmi sekolah untuk masukan orang tua.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold shrink-0">
          <div className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 rounded-xl flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Perlu Persetujuan: <strong>{totalMenunggu}</strong></span>
          </div>
          <div className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 rounded-xl flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Disetujui: <strong>{totalDisetujui}</strong></span>
          </div>
          <div className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 rounded-xl flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Ditolak: <strong>{totalDitolak}</strong></span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        {/* Row 1: Approval Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">Persetujuan:</span>
          <button
            onClick={() => setApprovalFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              approvalFilter === 'all'
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
            }`}
          >
            Semua Status ({kritikSaranList.length})
          </button>
          <button
            onClick={() => setApprovalFilter('menunggu')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              approvalFilter === 'menunggu'
                ? "bg-amber-600 text-white shadow-xs"
                : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Perlu Persetujuan ({totalMenunggu})</span>
          </button>
          <button
            onClick={() => setApprovalFilter('disetujui')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              approvalFilter === 'disetujui'
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Disetujui ({totalDisetujui})</span>
          </button>
          <button
            onClick={() => setApprovalFilter('ditolak')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              approvalFilter === 'ditolak'
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100"
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Ditolak ({totalDitolak})</span>
          </button>
        </div>

        {/* Row 2: Category Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">Kategori:</span>
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? "bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              Semua Kategori
            </button>

            <button
              onClick={() => setSelectedCategory('siswa_guru')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                selectedCategory === 'siswa_guru'
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Siswa &amp; Guru</span>
            </button>

            <button
              onClick={() => setSelectedCategory('sekolah')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                selectedCategory === 'sekolah'
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Sekolah</span>
            </button>

            <button
              onClick={() => setSelectedCategory('sistem_pembelajaran')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                selectedCategory === 'sistem_pembelajaran'
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Sistem Pembelajaran</span>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari siswa/orang tua/pesan..."
              className="w-full pl-9 pr-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>
        </div>
      </div>

      {/* Main Feedback List */}
      <div className="space-y-4">
        {filteredList.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
            Belum ada kritik &amp; saran yang sesuai dengan kriteria filter.
          </div>
        ) : (
          filteredList.map((item) => {
            const isApproved = item.statusPersetujuan === 'disetujui';
            const isRejected = item.statusPersetujuan === 'ditolak';
            const isPending = !item.statusPersetujuan || item.statusPersetujuan === 'menunggu';

            return (
              <div key={item.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="px-2.5 py-1 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 rounded-lg text-[10px] font-bold uppercase">
                      {item.kategori === 'siswa_guru' ? 'Siswa & Guru' : item.kategori === 'sekolah' ? 'Fasilitas Sekolah' : 'Sistem Pembelajaran'}
                    </span>

                    {/* Approval Badge */}
                    {isPending && (
                      <span className="px-2.5 py-1 bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800 rounded-lg text-[10px] font-extrabold flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                        <span>Menunggu Persetujuan Admin</span>
                      </span>
                    )}

                    {isApproved && (
                      <span className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-lg text-[10px] font-extrabold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>Disetujui Admin</span>
                      </span>
                    )}

                    {isRejected && (
                      <span className="px-2.5 py-1 bg-rose-100 dark:bg-rose-950/80 text-rose-900 dark:text-rose-300 border border-rose-300 dark:border-rose-800 rounded-lg text-[10px] font-extrabold flex items-center gap-1">
                        <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                        <span>Ditolak Admin</span>
                      </span>
                    )}

                    <span className="text-xs font-bold text-slate-900 dark:text-white ml-1">
                      {item.pengirimNama}
                    </span>
                    <span className="text-xs text-slate-400">
                      (Siswa: <strong>{item.studentNama}</strong> - Kelas {item.kelas})
                    </span>
                  </div>

                  <div className="flex items-center space-x-3 text-xs text-slate-400 font-medium">
                    <span>{item.tanggal}</span>
                    <button
                      onClick={() => handleDeleteFeedback(item.id, item.pengirimNama)}
                      className="text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                      title="Hapus Pesan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Message Content */}
                <p className="text-xs text-slate-800 dark:text-slate-200 font-medium leading-relaxed bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-200/60 dark:border-slate-800">
                  "{item.pesan}"
                </p>

                {/* Admin Approval Control Panel */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <span>Status Persetujuan Pengelola:</span>
                      </span>

                      {isPending && (
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                          Perlu Tindakan (Belum Disetujui)
                        </span>
                      )}
                      {isApproved && (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          Disetujui oleh {item.persetujuanOleh || "Admin"} ({item.persetujuanTanggal || item.tanggal})
                        </span>
                      )}
                      {isRejected && (
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                          Ditolak oleh {item.persetujuanOleh || "Admin"}
                        </span>
                      )}
                    </div>

                    {/* Action Buttons for Approval */}
                    <div className="flex items-center space-x-2">
                      {isPending && (
                        <>
                          <button
                            onClick={() => handleApprove(item.id)}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs cursor-pointer transition-all active:scale-95"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Setujui Masukan</span>
                          </button>
                          <button
                            onClick={() => {
                              setRejectingId(item.id);
                              setRejectNote('');
                            }}
                            className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer transition-all active:scale-95"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </button>
                        </>
                      )}

                      {isRejected && (
                        <button
                          onClick={() => handleApprove(item.id)}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-xs font-bold flex items-center space-x-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Setujui Ulang</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Reject Note Form */}
                  {rejectingId === item.id && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800/60 space-y-2 mt-2">
                      <p className="text-xs font-bold text-rose-800 dark:text-rose-300">
                        Alasan Penolakan (Opsional / akan ditampilkan ke Orang Tua):
                      </p>
                      <input
                        type="text"
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        placeholder="Contoh: Mengandung kata yang tidak relevan dengan sekolah..."
                        className="w-full p-2.5 text-xs bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 rounded-lg outline-none text-slate-900 dark:text-white"
                      />
                      <div className="flex items-center space-x-2 justify-end">
                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setRejectNote('');
                          }}
                          className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          onClick={() => handleReject(item.id)}
                          className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Konfirmasi Tolak
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Rejection Note display if rejected */}
                  {isRejected && item.persetujuanCatatan && (
                    <p className="text-[11px] text-rose-700 dark:text-rose-300 italic pt-1">
                      Catatan Penolakan: "{item.persetujuanCatatan}"
                    </p>
                  )}
                </div>

                {/* Existing Reply if any */}
                {item.balasan ? (
                  <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold text-[11px]">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Tanggapan Sekolah ({item.balasanOleh || "Admin"})</span>
                      </span>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-normal">{item.balasanTanggal}</span>
                    </div>
                    <p className="text-emerald-900 dark:text-emerald-200 font-medium">{item.balasan}</p>
                  </div>
                ) : (
                  <div className="pt-1">
                    {activeReplyId === item.id ? (
                      <div className="space-y-2 bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                        <textarea
                          rows={3}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Tuliskan jawaban atau tanggapan resmi dari sekolah..."
                          className="w-full p-3 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-900 dark:text-white"
                        />
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleSendReply(item.id)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Kirim Tanggapan &amp; Setujui</span>
                          </button>
                          <button
                            onClick={() => {
                              setActiveReplyId(null);
                              setReplyText('');
                            }}
                            className="px-3 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setActiveReplyId(item.id);
                          setReplyText('');
                        }}
                        className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold border border-indigo-200 dark:border-indigo-800/60 flex items-center space-x-1.5 cursor-pointer transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Berikan Tanggapan</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
