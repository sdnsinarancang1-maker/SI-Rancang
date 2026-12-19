import React, { useState } from "react";
import { 
  User, 
  GraduationCap, 
  ClipboardCheck, 
  Star, 
  PiggyBank, 
  HeartHandshake, 
  MessageSquare, 
  Send, 
  CheckCircle2, 
  Clock, 
  Building2, 
  BookOpen, 
  Sparkles, 
  Calendar, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  ShieldCheck,
  LogOut,
  AlertCircle,
  XCircle,
  ShieldAlert,
  Armchair
} from "lucide-react";
import { 
  UserAccount, 
  Siswa, 
  LogAbsensi, 
  DataNilai, 
  Tabungan, 
  BimbinganWali, 
  KritikSaran, 
  PengaturanKelas,
  DenahTempatDuduk,
  Pengaturan
} from "../types";
import { saveDocument, COLLECTIONS } from "../lib/firebase";
import { notifySimpanSuccess, notifySimpanError } from "../lib/swal";
import { TempatDudukSiswaView } from "./TempatDudukSiswaView";

interface WaliMuridViewProps {
  currentUser: UserAccount;
  siswaList: Siswa[];
  logAbsensiList: LogAbsensi[];
  dataNilaiList: DataNilai[];
  tabunganList: Tabungan[];
  bimbinganWaliList: BimbinganWali[];
  kritikSaranList: KritikSaran[];
  pengaturanKelasList: PengaturanKelas[];
  denahList?: DenahTempatDuduk[];
  config?: Pengaturan;
  initialTab?: 'absen' | 'nilai' | 'tabungan' | 'catatan' | 'tempat_duduk' | 'kritik';
  onLogout: () => void;
}

export const WaliMuridView: React.FC<WaliMuridViewProps> = ({
  currentUser,
  siswaList,
  logAbsensiList,
  dataNilaiList,
  tabunganList,
  bimbinganWaliList,
  kritikSaranList,
  pengaturanKelasList,
  denahList = [],
  config,
  initialTab,
  onLogout
}) => {
  const [activeTab, setActiveTab] = useState<'absen' | 'nilai' | 'tabungan' | 'catatan' | 'tempat_duduk' | 'kritik'>(
    initialTab || 'absen'
  );

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Form State for Kritik & Saran
  const [kategoriKritik, setKategoriKritik] = useState<'siswa_guru' | 'sekolah' | 'sistem_pembelajaran'>('siswa_guru');
  const [pesanKritik, setPesanKritik] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Find Student matching currentUser.studentId, studentNisn, studentNis, studentNama, or username
  const currentSiswa = siswaList.find((s) => {
    if (currentUser.studentId && s.id === currentUser.studentId) return true;
    if (currentUser.studentNisn && s.nisn && s.nisn.trim() === currentUser.studentNisn.trim()) return true;
    if (currentUser.studentNis && s.nis && s.nis.trim() === currentUser.studentNis.trim()) return true;
    if (currentUser.studentNama && s.nama && s.nama.toLowerCase().trim() === currentUser.studentNama.toLowerCase().trim()) return true;
    if (currentUser.username && s.nisn && s.nisn.trim() === currentUser.username.trim()) return true;
    if (currentUser.username && s.nama && s.nama.toLowerCase().trim() === currentUser.username.toLowerCase().trim()) return true;
    return false;
  }) || {
    id: currentUser.studentId || "unknown",
    nama: currentUser.studentNama || currentUser.nama || currentUser.username || "Siswa",
    nisn: currentUser.studentNisn || "-",
    nis: currentUser.studentNis || "-",
    kelas: currentUser.studentKelas || "VII",
    jenisKelamin: "Laki-laki"
  };

  // Find homeroom config for this student's class
  const kelasConfig = pengaturanKelasList.find((p) => p.namaKelas === currentSiswa.kelas);

  // 1. Data Absensi for this student (sync with idSiswa, nisn, or namaSiswa)
  const studentAbsensi = logAbsensiList.filter((a) => {
    const matchId = (a.idSiswa && a.idSiswa === currentSiswa.id) || 
                    (a.idSiswa && a.idSiswa === currentSiswa.nisn) || 
                    (a.idSiswa && currentUser.studentId && a.idSiswa === currentUser.studentId) ||
                    (a.idSiswa && currentUser.studentNisn && a.idSiswa === currentUser.studentNisn) ||
                    (a.siswaId && a.siswaId === currentSiswa.id);
    
    const sName = currentSiswa.nama.toLowerCase().trim();
    const uName = (currentUser.studentNama || "").toLowerCase().trim();
    const aName = (a.namaSiswa || "").toLowerCase().trim();

    const matchName = (aName && aName === sName) || (aName && uName && aName === uName);

    return matchId || matchName;
  }).sort((a, b) => {
    const dateA = a.tanggal || a.waktu || "";
    const dateB = b.tanggal || b.waktu || "";
    return dateB.localeCompare(dateA);
  });

  const totalHadir = studentAbsensi.filter((a) => a.status === 'Hadir').length;
  const totalSakit = studentAbsensi.filter((a) => a.status === 'Sakit').length;
  const totalIzin = studentAbsensi.filter((a) => a.status === 'Izin').length;
  const totalAlpa = studentAbsensi.filter((a) => a.status === 'Alpa' || a.status === 'Tanpa Keterangan').length;
  const totalPertemuan = studentAbsensi.length;
  const persentaseHadir = totalPertemuan > 0 ? Math.round((totalHadir / totalPertemuan) * 100) : 100;

  // 2. Data Nilai for this student (sync with idSiswa, nisn, or namaSiswa)
  const studentNilai = dataNilaiList.filter((n) => {
    const matchId = (n.idSiswa && n.idSiswa === currentSiswa.id) || 
                    (n.idSiswa && n.idSiswa === currentSiswa.nisn) || 
                    (n.idSiswa && currentUser.studentId && n.idSiswa === currentUser.studentId) ||
                    (n.idSiswa && currentUser.studentNisn && n.idSiswa === currentUser.studentNisn) ||
                    (n.siswaId && n.siswaId === currentSiswa.id);
    
    const sName = currentSiswa.nama.toLowerCase().trim();
    const uName = (currentUser.studentNama || "").toLowerCase().trim();
    const nName = (n.namaSiswa || "").toLowerCase().trim();

    const matchName = (nName && nName === sName) || (nName && uName && nName === uName);

    return matchId || matchName;
  });

  // Group studentNilai by mapel for clean report card summary
  const groupedNilaiByMapel = React.useMemo(() => {
    const map: Record<string, { mapel: string; entries: DataNilai[]; avg: number; predikat: string }> = {};
    studentNilai.forEach((item) => {
      const mp = item.mapel || "Umum";
      if (!map[mp]) {
        map[mp] = { mapel: mp, entries: [], avg: 0, predikat: "C" };
      }
      map[mp].entries.push(item);
    });

    Object.keys(map).forEach((mp) => {
      const validScores = map[mp].entries
        .map((e) => (e.nilai !== "" && e.nilai !== undefined ? Number(e.nilai) : null))
        .filter((val): val is number => val !== null && !isNaN(val));

      const avg = validScores.length > 0 ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length) : 0;
      let predikat = "C";
      if (avg >= 90) predikat = "A";
      else if (avg >= 80) predikat = "B";
      else if (avg >= 70) predikat = "C";
      else predikat = "D";

      map[mp].avg = avg;
      map[mp].predikat = predikat;
    });

    return Object.values(map);
  }, [studentNilai]);

  // 3. Data Tabungan for this student (sync with idSiswa, nisn, or namaSiswa)
  const studentTabungan = tabunganList.filter((t) => {
    const matchId = (t.idSiswa && t.idSiswa === currentSiswa.id) || 
                    (t.idSiswa && t.idSiswa === currentSiswa.nisn) || 
                    (t.idSiswa && currentUser.studentId && t.idSiswa === currentUser.studentId) ||
                    (t.idSiswa && currentUser.studentNisn && t.idSiswa === currentUser.studentNisn) ||
                    (t.siswaId && t.siswaId === currentSiswa.id);
    
    const sName = currentSiswa.nama.toLowerCase().trim();
    const uName = (currentUser.studentNama || "").toLowerCase().trim();
    const tName = (t.namaSiswa || "").toLowerCase().trim();

    const matchName = (tName && tName === sName) || (tName && uName && tName === uName);

    return matchId || matchName;
  }).sort((a, b) => (b.tanggal || "").localeCompare(a.tanggal || ""));

  const totalSetoran = studentTabungan
    .filter((t) => {
      const j = (t.jenis || "").toLowerCase();
      const val = Number(t.nominal) || Number(t.jumlah) || 0;
      return j === 'masuk' || j === 'setor' || val > 0;
    })
    .reduce((acc, curr) => acc + Math.abs(Number(curr.nominal) || Number(curr.jumlah) || 0), 0);

  const totalPenarikan = studentTabungan
    .filter((t) => {
      const j = (t.jenis || "").toLowerCase();
      const val = Number(t.nominal) || Number(t.jumlah) || 0;
      return j === 'keluar' || j === 'tarik' || val < 0;
    })
    .reduce((acc, curr) => acc + Math.abs(Number(curr.nominal) || Number(curr.jumlah) || 0), 0);

  const saldoTabungan = totalSetoran - totalPenarikan;

  // 4. Catatan Bimbingan Guru Wali for this student
  const studentBimbingan = bimbinganWaliList.filter((b) => {
    const sName = currentSiswa.nama.toLowerCase().trim();
    const uName = (currentUser.studentNama || "").toLowerCase().trim();
    const bName = (b.namaSiswa || "").toLowerCase().trim();

    return (bName && bName === sName) || (bName && uName && bName === uName);
  });

  // 5. Kritik & Saran submitted by this student's parent
  const parentKritikSaran = kritikSaranList.filter((k) => {
    const matchId = k.studentId === currentSiswa.id || (currentUser.studentId && k.studentId === currentUser.studentId);
    const sName = currentSiswa.nama.toLowerCase().trim();
    const kName = (k.studentNama || "").toLowerCase().trim();
    return matchId || (kName && kName === sName);
  }).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  // Submit Kritik & Saran
  const handleSubmitKritik = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pesanKritik.trim()) {
      notifySimpanError("Isi pesan kritik atau saran tidak boleh kosong.");
      return;
    }

    setIsSubmitting(true);

    const now = new Date();
    const formattedTanggal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newKritik: KritikSaran = {
      id: `kritik_${Date.now()}`,
      tanggal: formattedTanggal,
      studentId: currentSiswa.id,
      studentNama: currentSiswa.nama,
      kelas: currentSiswa.kelas,
      pengirimNama: currentUser.nama || `Orang Tua (${currentSiswa.nama})`,
      kategori: kategoriKritik,
      pesan: pesanKritik.trim(),
      status: 'baru',
      statusPersetujuan: 'menunggu',
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.KRITIK_SARAN, newKritik.id, newKritik);
      notifySimpanSuccess("Terima kasih! Kritik dan saran Anda berhasil dikirim dan menunggu persetujuan dari Admin/Pengelola sekolah.");
      setPesanKritik('');
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal mengirimkan kritik dan saran.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Welcome Banner Card */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden border border-blue-800/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Portal Resmi Orang Tua / Wali Siswa</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <span>{currentSiswa.nama}</span>
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 font-medium">
              <span className="flex items-center space-x-1.5">
                <GraduationCap className="w-4 h-4 text-blue-400" />
                <span>Kelas: <strong>{currentSiswa.kelas}</strong></span>
              </span>
              <span>&bull;</span>
              <span>NISN: <strong>{currentSiswa.nisn}</strong></span>
              {kelasConfig?.waliKelasNama && (
                <>
                  <span>&bull;</span>
                  <span>Wali Kelas: <strong>{kelasConfig.waliKelasNama}</strong></span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={onLogout}
              className="px-4 py-2.5 bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold rounded-xl border border-red-500/50 flex items-center space-x-2 transition-all cursor-pointer shadow-md"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar Portal</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Header */}
      <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('absen')}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'absen'
                ? "bg-blue-600 text-white shadow-md"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Rekap Absensi</span>
          </button>

          <button
            onClick={() => setActiveTab('nilai')}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'nilai'
                ? "bg-amber-500 text-white shadow-md"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Star className="w-4 h-4" />
            <span>Rekap Nilai</span>
          </button>

          <button
            onClick={() => setActiveTab('tabungan')}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'tabungan'
                ? "bg-emerald-600 text-white shadow-md"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <PiggyBank className="w-4 h-4" />
            <span>Rekap Tabungan</span>
          </button>

          <button
            onClick={() => setActiveTab('catatan')}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'catatan'
                ? "bg-purple-600 text-white shadow-md"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Catatan Guru Wali</span>
          </button>

          <button
            onClick={() => setActiveTab('tempat_duduk')}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'tempat_duduk'
                ? "bg-sky-600 text-white shadow-md"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Armchair className="w-4 h-4" />
            <span>Tempat Duduk</span>
          </button>

          <button
            onClick={() => setActiveTab('kritik')}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'kritik'
                ? "bg-indigo-600 text-white shadow-md"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Kritik &amp; Saran</span>
          </button>
        </div>
      </div>

      {/* TAB 1: REKAP ABSENSI */}
      {activeTab === 'absen' && (
        <div className="space-y-6">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Hadir</span>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{totalHadir} Hari</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Sakit</span>
              <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{totalSakit} Hari</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Izin</span>
              <p className="text-2xl font-black text-amber-500">{totalIzin} Hari</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Alpa</span>
              <p className="text-2xl font-black text-red-600 dark:text-red-400">{totalAlpa} Hari</p>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-4 rounded-2xl shadow-md space-y-1">
              <span className="text-[11px] font-bold text-blue-200 uppercase">Persentase Kehadiran</span>
              <p className="text-2xl font-black">{persentaseHadir}%</p>
            </div>
          </div>

          {/* Table History */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Riwayat Absensi Kehadiran Siswa</span>
            </h3>

            {studentAbsensi.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-500 text-xs">
                Belum ada catatan log absensi untuk siswa ini.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Tanggal</th>
                      <th className="p-3">Mata Pelajaran / Sesi</th>
                      <th className="p-3">Status Kehadiran</th>
                      <th className="p-3">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                    {studentAbsensi.map((abs) => (
                      <tr key={abs.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="p-3 font-semibold">{abs.tanggal}</td>
                        <td className="p-3">{abs.mapel || "Umum"}</td>
                        <td className="p-3">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            abs.status === 'Hadir'
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : abs.status === 'Sakit'
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                              : abs.status === 'Izin'
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                          }`}>
                            {abs.status}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500">{abs.keterangan || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: REKAP NILAI */}
      {activeTab === 'nilai' && (
        <div className="space-y-6">
          {/* Ringkasan Nilai Per Mata Pelajaran */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />
                <span>Ringkasan Capaian Nilai Per Mata Pelajaran</span>
              </span>
              <span className="text-xs font-normal text-slate-500">
                Total: <strong>{groupedNilaiByMapel.length} Mata Pelajaran</strong>
              </span>
            </h3>

            {groupedNilaiByMapel.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-500 text-xs">
                Belum ada data nilai yang dipublikasikan oleh guru untuk siswa ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groupedNilaiByMapel.map((g) => (
                  <div key={g.mapel} className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                      <div className="flex items-center space-x-2">
                        <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <h4 className="font-bold text-xs text-slate-900 dark:text-white">{g.mapel}</h4>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <span className="text-xs font-black text-blue-600 dark:text-blue-400 font-mono">
                          Rata-rata: {g.avg}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                          g.predikat === 'A'
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : g.predikat === 'B'
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}>
                          Predikat {g.predikat}
                        </span>
                      </div>
                    </div>

                    {/* Individual Assessment Pills for this subject */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Komponen Penilaian:</span>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {g.entries.map((item) => {
                          const val = item.nilai !== "" && item.nilai !== undefined ? item.nilai : "-";
                          return (
                            <div key={item.id} className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] flex items-center space-x-1.5 shadow-2xs">
                              <span className="text-slate-500 font-medium">{item.jenis}:</span>
                              <span className="font-black font-mono text-slate-800 dark:text-slate-200">{val}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Table Log Riwayat Penilaian */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Rincian Log Riwayat Penilaian Siswa</span>
            </h3>

            {studentNilai.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-500 text-xs">
                Belum ada rincian riwayat nilai.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Tanggal / Waktu</th>
                      <th className="p-3">Mata Pelajaran</th>
                      <th className="p-3">Jenis Penilaian</th>
                      <th className="p-3 text-center">Nilai</th>
                      <th className="p-3 text-center">Predikat</th>
                      <th className="p-3">Guru Pengampu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                    {studentNilai.map((n) => {
                      const numVal = Number(n.nilai);
                      const hasVal = n.nilai !== "" && n.nilai !== undefined && !isNaN(numVal);
                      let predikat = "-";
                      if (hasVal) {
                        if (numVal >= 90) predikat = "A";
                        else if (numVal >= 80) predikat = "B";
                        else if (numVal >= 70) predikat = "C";
                        else predikat = "D";
                      }

                      return (
                        <tr key={n.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-3 font-semibold text-slate-500">{n.waktu || "-"}</td>
                          <td className="p-3 font-bold text-slate-900 dark:text-white">{n.mapel}</td>
                          <td className="p-3 font-semibold text-amber-700 dark:text-amber-400">{n.jenis}</td>
                          <td className="p-3 text-center font-bold font-mono text-blue-600 dark:text-blue-400 text-sm">
                            {hasVal ? numVal : "-"}
                          </td>
                          <td className="p-3 text-center">
                            {hasVal ? (
                              <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                                predikat === 'A'
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : predikat === 'B'
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              }`}>
                                {predikat}
                              </span>
                            ) : "-"}
                          </td>
                          <td className="p-3 text-slate-500">{n.namaGuru || "Guru"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: REKAP TABUNGAN */}
      {activeTab === 'tabungan' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5 rounded-2xl shadow-md space-y-1">
              <span className="text-[11px] font-bold text-emerald-100 uppercase">Saldo Tabungan Saat Ini</span>
              <p className="text-2xl font-black">Rp {saldoTabungan.toLocaleString('id-ID')}</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" /> Total Pemasukan / Setor
              </span>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">Rp {totalSetoran.toLocaleString('id-ID')}</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <ArrowDownRight className="w-3.5 h-3.5 text-red-500" /> Total Penarikan
              </span>
              <p className="text-xl font-bold text-red-600 dark:text-red-400">Rp {totalPenarikan.toLocaleString('id-ID')}</p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PiggyBank className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Riwayat Transaksi Tabungan</span>
            </h3>

            {studentTabungan.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-500 text-xs">
                Belum ada transaksi tabungan yang tercatat.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Tanggal</th>
                      <th className="p-3">Jenis Transaksi</th>
                      <th className="p-3 text-right">Jumlah</th>
                      <th className="p-3">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                    {studentTabungan.map((t) => {
                      const j = (t.jenis || "").toLowerCase();
                      const rawAmt = Number(t.nominal) || Number(t.jumlah) || 0;
                      const isDeposit = j === 'setor' || j === 'masuk' || rawAmt > 0;
                      const absAmount = Math.abs(rawAmt);

                      return (
                        <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-3 font-semibold">{t.tanggal}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              isDeposit
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                            }`}>
                              {isDeposit ? "Setor (Pemasukan)" : "Tarik (Penarikan)"}
                            </span>
                          </td>
                          <td className={`p-3 text-right font-bold font-mono ${
                            isDeposit ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                          }`}>
                            {isDeposit ? "+" : "-"} Rp {absAmount.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-slate-500">{t.keterangan || "-"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CATATAN GURU WALI */}
      {activeTab === 'catatan' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>Catatan Bimbingan &amp; Konseling Wali Kelas</span>
          </h3>

          {studentBimbingan.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-500 text-xs">
              Belum ada catatan bimbingan atau perkembangan dari wali kelas.
            </div>
          ) : (
            <div className="space-y-4">
              {studentBimbingan.map((b) => (
                <div key={b.id} className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 text-[10px] font-bold">
                      {b.jenis || "Bimbingan"}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">{b.tanggal}</span>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">Perihal / Kasus:</h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">{b.kasus}</p>
                  </div>

                  {b.tindakLanjut && (
                    <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs space-y-1">
                      <span className="font-bold text-purple-600 dark:text-purple-400 block text-[11px]">Tindak Lanjut &amp; Catatan Guru:</span>
                      <p className="text-slate-600 dark:text-slate-400">{b.tindakLanjut}</p>
                    </div>
                  )}

                  <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                    Guru Wali: <strong className="text-slate-700 dark:text-slate-300">{b.guruWali}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: TEMPAT DUDUK SISWA (READ-ONLY KELAS SISWA) */}
      {activeTab === 'tempat_duduk' && (
        <TempatDudukSiswaView
          siswaList={siswaList}
          availableKelasList={currentSiswa.kelas ? [currentSiswa.kelas] : []}
          assignedKelas={currentSiswa.kelas ? [currentSiswa.kelas] : []}
          pengaturanKelasList={pengaturanKelasList}
          denahList={denahList}
          currentUser={currentUser}
          config={
            config || {
              Nama_Guru: kelasConfig?.waliKelasNama || "Wali Kelas",
              NIP_Guru: "",
              Pemerintah: "",
              Nama_Sekolah: "SDN 1 Sinarancang",
              Alamat_Sekolah: "",
              Nama_Kepsek: "",
              NIP_Kepsek: "",
              Tempat_Tanda_Tangan: "Sinarancang",
              Logo_Kiri: "",
              Logo_Kanan: ""
            }
          }
        />
      )}

      {/* TAB 5: KRITIK & SARAN */}
      {activeTab === 'kritik' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form Send Feedback */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Kirim Kritik &amp; Saran Orang Tua</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Sampaikan masukan, apresiasi, atau saran membangun demi kebaikan siswa dan sekolah.
              </p>
            </div>

            <form onSubmit={handleSubmitKritik} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Pilih Kategori Masukan:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setKategoriKritik('siswa_guru')}
                    className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                      kategoriKritik === 'siswa_guru'
                        ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/30"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <User className="w-4 h-4 mb-1 text-indigo-600 dark:text-indigo-400" />
                    <span>Siswa &amp; Guru</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setKategoriKritik('sekolah')}
                    className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                      kategoriKritik === 'sekolah'
                        ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/30"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <Building2 className="w-4 h-4 mb-1 text-indigo-600 dark:text-indigo-400" />
                    <span>Fasilitas Sekolah</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setKategoriKritik('sistem_pembelajaran')}
                    className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                      kategoriKritik === 'sistem_pembelajaran'
                        ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/30"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <BookOpen className="w-4 h-4 mb-1 text-indigo-600 dark:text-indigo-400" />
                    <span>Sistem Pembelajaran</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Isi Kritik / Saran / Masukan:
                </label>
                <textarea
                  rows={5}
                  value={pesanKritik}
                  onChange={(e) => setPesanKritik(e.target.value)}
                  placeholder="Tuliskan saran atau pesan masukan Anda di sini..."
                  className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>Kirim Masukan Ke Sekolah</span>
              </button>
            </form>
          </div>

          {/* Submission History */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Riwayat Masukan &amp; Tanggapan Sekolah</span>
            </h3>

            {parentKritikSaran.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-500 text-xs">
                Anda belum pernah mengirimkan kritik atau saran.
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {parentKritikSaran.map((item) => (
                  <div key={item.id} className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 text-[10px] font-bold uppercase">
                        {item.kategori === 'siswa_guru' ? 'Siswa & Guru' : item.kategori === 'sekolah' ? 'Sekolah' : 'Sistem Pembelajaran'}
                      </span>
                      <span className="text-[10px] text-slate-400">{item.tanggal}</span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                      "{item.pesan}"
                    </p>

                    {/* Status Persetujuan Admin */}
                    {item.statusPersetujuan === 'ditolak' ? (
                      <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl space-y-1 text-xs">
                        <span className="font-bold text-red-800 dark:text-red-300 flex items-center gap-1 text-[11px]">
                          <XCircle className="w-3.5 h-3.5 text-red-600" />
                          <span>Status: Ditolak oleh Admin / Pengelola Sekolah</span>
                        </span>
                        {item.persetujuanCatatan && (
                          <p className="text-red-900 dark:text-red-200 text-[11px]">Catatan: {item.persetujuanCatatan}</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          {item.statusPersetujuan === 'disetujui' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/60">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Disetujui Admin (Disetujui untuk Diproses)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/60">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>Menunggu Persetujuan Admin / Pengelola</span>
                            </span>
                          )}
                        </div>

                        {item.balasan ? (
                          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl space-y-1 text-xs">
                            <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1 text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Tanggapan Sekolah ({item.balasanOleh || "Pihak Sekolah"}):</span>
                            </span>
                            <p className="text-emerald-900 dark:text-emerald-200">{item.balasan}</p>
                            {item.balasanTanggal && (
                              <span className="text-[9px] text-emerald-700 dark:text-emerald-400 block pt-0.5">{item.balasanTanggal}</span>
                            )}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
