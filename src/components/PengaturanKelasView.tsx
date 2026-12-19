import React, { useState, useEffect } from "react";
import { SlidersHorizontal, Users, UserCheck, Plus, CheckCircle2, Edit3, Trash2, ArrowRightLeft, ShieldCheck, GraduationCap, BookOpen, Activity, Trophy, Award, Sparkles } from "lucide-react";
import { Siswa, UserAccount, PengaturanKelas } from "../types";
import { saveDocument, deleteDocument, batchSaveDocuments, COLLECTIONS } from "../lib/firebase";
import { notifySimpanSuccess, notifyHapusSuccess, confirmDeleteAlert, notifySimpanError } from "../lib/swal";

interface PengaturanKelasViewProps {
  siswaList: Siswa[];
  usersList: UserAccount[];
  pengaturanKelasList: PengaturanKelas[];
  availableKelasList: string[];
}

export const PengaturanKelasView: React.FC<PengaturanKelasViewProps> = ({
  siswaList,
  usersList,
  pengaturanKelasList,
  availableKelasList
}) => {
  const [selectedKelas, setSelectedKelas] = useState<string>(availableKelasList[0] || "Kelas 1");
  const [isAddKelasModal, setIsAddKelasModal] = useState(false);
  const [newKelasName, setNewKelasName] = useState("");
  const [selectedSiswaIds, setSelectedSiswaIds] = useState<string[]>([]);
  const [targetKelasBatch, setTargetKelasBatch] = useState<string>("");

  // Get current class config
  const currentKelasConfig = pengaturanKelasList.find((p) => p.namaKelas === selectedKelas) || {
    id: `kelas_${selectedKelas.replace(/\s+/g, '_').toLowerCase()}`,
    namaKelas: selectedKelas,
    waliKelasId: "",
    waliKelasNama: "",
    guruPaiId: "",
    guruPaiNama: "",
    guruPjokId: "",
    guruPjokNama: "",
    guruEskulId: "",
    guruEskulNama: "",
    namaEskul: ""
  };

  const [localNamaEskul, setLocalNamaEskul] = useState<string>("");

  useEffect(() => {
    setLocalNamaEskul(currentKelasConfig.namaEskul || "");
  }, [selectedKelas, currentKelasConfig.namaEskul]);

  // Find assigned teachers objects
  const currentWaliKelas = usersList.find((u) => u.id === currentKelasConfig.waliKelasId);
  const currentGuruPai = usersList.find((u) => u.id === currentKelasConfig.guruPaiId);
  const currentGuruPjok = usersList.find((u) => u.id === currentKelasConfig.guruPjokId);
  const currentGuruEskul = usersList.find((u) => u.id === currentKelasConfig.guruEskulId);

  // Students in selected class
  const siswaInSelectedKelas = siswaList.filter((s) => s.kelas === selectedKelas);

  // Students in other classes
  const siswaInOtherKelas = siswaList.filter((s) => s.kelas !== selectedKelas);

  // Handle saving Teacher role assignment (Wali Kelas, PAI, PJOK, Eskul)
  const handleSaveTeacherRole = async (
    roleKey: 'waliKelas' | 'guruPai' | 'guruPjok' | 'guruEskul',
    teacherId: string
  ) => {
    const selectedGuru = usersList.find((u) => u.id === teacherId);
    const configId = currentKelasConfig.id || `kelas_${selectedKelas.replace(/\s+/g, '_').toLowerCase()}`;

    const updatedConfig: PengaturanKelas = {
      ...currentKelasConfig,
      id: configId,
      namaKelas: selectedKelas,
      updatedAt: Date.now()
    };

    let roleLabel = "";
    if (roleKey === 'waliKelas') {
      updatedConfig.waliKelasId = teacherId;
      updatedConfig.waliKelasNama = selectedGuru ? selectedGuru.nama : "";
      roleLabel = "Wali Kelas";
    } else if (roleKey === 'guruPai') {
      updatedConfig.guruPaiId = teacherId;
      updatedConfig.guruPaiNama = selectedGuru ? selectedGuru.nama : "";
      roleLabel = "Guru Mapel PAI";
    } else if (roleKey === 'guruPjok') {
      updatedConfig.guruPjokId = teacherId;
      updatedConfig.guruPjokNama = selectedGuru ? selectedGuru.nama : "";
      roleLabel = "Guru Mapel PJOK";
    } else if (roleKey === 'guruEskul') {
      updatedConfig.guruEskulId = teacherId;
      updatedConfig.guruEskulNama = selectedGuru ? selectedGuru.nama : "";
      updatedConfig.namaEskul = localNamaEskul.trim();
      roleLabel = "Pembina Ekstrakulikuler";
    }

    try {
      await saveDocument(COLLECTIONS.PENGATURAN_KELAS, configId, updatedConfig);

      // If a guru was selected, also add this class to the guru's assignedKelas array
      if (selectedGuru) {
        const existingAssigned = selectedGuru.assignedKelas || [];
        if (!existingAssigned.includes(selectedKelas)) {
          const updatedGuru: UserAccount = {
            ...selectedGuru,
            assignedKelas: [...existingAssigned, selectedKelas],
            updatedAt: Date.now()
          };
          await saveDocument(COLLECTIONS.USERS, selectedGuru.id, updatedGuru);
        }
      }

      notifySimpanSuccess(`${roleLabel} untuk ${selectedKelas} berhasil diperbarui!`);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal memperbarui Penugasan Guru.");
    }
  };

  // Save Ekstrakulikuler name
  const handleSaveNamaEskul = async (e: React.FormEvent) => {
    e.preventDefault();
    const configId = currentKelasConfig.id || `kelas_${selectedKelas.replace(/\s+/g, '_').toLowerCase()}`;
    const updatedConfig: PengaturanKelas = {
      ...currentKelasConfig,
      id: configId,
      namaKelas: selectedKelas,
      namaEskul: localNamaEskul.trim(),
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.PENGATURAN_KELAS, configId, updatedConfig);
      notifySimpanSuccess(`Nama Ekstrakulikuler untuk ${selectedKelas} berhasil disimpan!`);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menyimpan nama Ekstrakulikuler.");
    }
  };

  // Handle adding new class
  const handleCreateNewKelas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKelasName.trim()) return;

    const formattedName = newKelasName.trim();
    const configId = `kelas_${formattedName.replace(/\s+/g, '_').toLowerCase()}`;

    const newConfig: PengaturanKelas = {
      id: configId,
      namaKelas: formattedName,
      waliKelasId: "",
      waliKelasNama: "",
      isDeleted: false,
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.PENGATURAN_KELAS, configId, newConfig);
      notifySimpanSuccess(`Kelas ${formattedName} berhasil ditambahkan!`);
      setSelectedKelas(formattedName);
      setNewKelasName("");
      setIsAddKelasModal(false);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal membuat kelas baru.");
    }
  };

  // Handle deleting active class
  const handleDeleteKelas = async () => {
    if (!selectedKelas) return;

    const countStudents = siswaInSelectedKelas.length;
    let message = `Apakah Anda yakin ingin menghapus Kelas ${selectedKelas}?`;
    if (countStudents > 0) {
      message += `\n\nPerhatian: Saat ini terdapat ${countStudents} siswa di Kelas ${selectedKelas}. Data siswa tidak akan terhapus, tetapi Anda disarankan memindahkan siswa ke kelas lain terlebih dahulu.`;
    }

    const isConfirmed = await confirmDeleteAlert(
      `Hapus Kelas ${selectedKelas}?`,
      message
    );

    if (!isConfirmed) return;

    const configId = currentKelasConfig.id || `kelas_${selectedKelas.replace(/\s+/g, '_').toLowerCase()}`;

    try {
      await saveDocument(COLLECTIONS.PENGATURAN_KELAS, configId, {
        ...currentKelasConfig,
        id: configId,
        namaKelas: selectedKelas,
        isDeleted: true,
        updatedAt: Date.now()
      });

      notifyHapusSuccess(`Kelas ${selectedKelas} berhasil dihapus!`);

      const remaining = availableKelasList.filter((k) => k !== selectedKelas);
      if (remaining.length > 0) {
        setSelectedKelas(remaining[0]);
      } else {
        setSelectedKelas("");
      }
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menghapus kelas.");
    }
  };

  // Move individual student to another class
  const handleMoveStudent = async (siswaId: string, newKelas: string) => {
    const student = siswaList.find((s) => s.id === siswaId);
    if (!student) return;

    try {
      await saveDocument(COLLECTIONS.SISWA, siswaId, {
        ...student,
        kelas: newKelas,
        updatedAt: Date.now()
      });
      notifySimpanSuccess(`Siswa ${student.nama} dipindahkan ke Kelas ${newKelas}`);
    } catch (err: any) {
      notifySimpanError("Gagal memindahkan siswa.");
    }
  };

  // Toggle selection for batch move
  const handleToggleSiswaSelection = (id: string) => {
    if (selectedSiswaIds.includes(id)) {
      setSelectedSiswaIds(selectedSiswaIds.filter((item) => item !== id));
    } else {
      setSelectedSiswaIds([...selectedSiswaIds, id]);
    }
  };

  // Batch move selected students
  const handleBatchMoveStudents = async () => {
    if (selectedSiswaIds.length === 0 || !targetKelasBatch) {
      notifySimpanError("Pilih minimal 1 siswa dan pilih kelas tujuan.");
      return;
    }

    const itemsToUpdate = selectedSiswaIds.map((id) => {
      const student = siswaList.find((s) => s.id === id);
      return {
        ...student,
        id,
        kelas: targetKelasBatch,
        updatedAt: Date.now()
      };
    });

    try {
      await batchSaveDocuments(COLLECTIONS.SISWA, itemsToUpdate as any);
      notifySimpanSuccess(`${selectedSiswaIds.length} Siswa berhasil dipindahkan ke Kelas ${targetKelasBatch}!`);
      setSelectedSiswaIds([]);
      setTargetKelasBatch("");
    } catch (err: any) {
      notifySimpanError("Gagal memindahkan kelompok siswa.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Pengaturan Kelas & Penugasan Wali Kelas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Atur daftar siswa dan tentukan Wali Kelas (Guru Pengampu) untuk setiap kelas. Data ini akan menentukan hak akses tampilan akun pengguna (guru).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsAddKelasModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center space-x-2 shadow-md cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kelas Baru</span>
            </button>

            {selectedKelas && (
              <button
                type="button"
                onClick={handleDeleteKelas}
                className="bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center space-x-1.5 border border-red-200 dark:border-red-800/60 shadow-xs cursor-pointer transition-colors"
                title={`Hapus Kelas ${selectedKelas}`}
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus Kelas ({selectedKelas})</span>
              </button>
            )}
          </div>
        </div>

        {/* Class Selection Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
          {availableKelasList.map((k) => {
            const isSelected = selectedKelas === k;
            const count = siswaList.filter((s) => s.kelas === k).length;
            const config = pengaturanKelasList.find((p) => p.namaKelas === k);

            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedKelas(k)}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md scale-105"
                    : "bg-slate-100 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Kelas {k}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  isSelected ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                }`}>
                  {count} Siswa
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Wali Kelas & Student Assignment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Box: Guru Roles Assignment Cards */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <UserCheck className="w-4 h-4" />
            Penugasan Guru Pengampu ({selectedKelas})
          </h3>

          {/* 1. Wali Kelas */}
          <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <UserCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>1. Wali Kelas (Guru Kelas)</span>
            </div>
            <div>
              <select
                value={currentKelasConfig.waliKelasId || ""}
                onChange={(e) => handleSaveTeacherRole('waliKelas', e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Pilih Wali Kelas --</option>
                {usersList.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.nama} ({user.role === "admin" ? "Pengelola" : "Guru"})
                  </option>
                ))}
              </select>
            </div>

            {currentWaliKelas ? (
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl space-y-0.5">
                <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                  <span>{currentWaliKelas.nama}</span>
                </div>
                <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  Username: <code className="font-mono">{currentWaliKelas.username}</code>
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 italic">
                Belum ada Wali Kelas ditugaskan.
              </p>
            )}
          </div>

          {/* 2. Guru Mapel PAI */}
          <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>2. Guru Mapel PAI (Agama Islam)</span>
            </div>
            <div>
              <select
                value={currentKelasConfig.guruPaiId || ""}
                onChange={(e) => handleSaveTeacherRole('guruPai', e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- Pilih Guru Mapel PAI --</option>
                {usersList.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.nama} ({user.role === "admin" ? "Pengelola" : "Guru"})
                  </option>
                ))}
              </select>
            </div>

            {currentGuruPai ? (
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl space-y-0.5">
                <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                  <span>{currentGuruPai.nama}</span>
                </div>
                <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  Username: <code className="font-mono">{currentGuruPai.username}</code>
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                Belum ada Guru PAI ditugaskan.
              </p>
            )}
          </div>

          {/* 3. Guru Mapel PJOK */}
          <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Activity className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
              <span>3. Guru Mapel PJOK (Penjaskes)</span>
            </div>
            <div>
              <select
                value={currentKelasConfig.guruPjokId || ""}
                onChange={(e) => handleSaveTeacherRole('guruPjok', e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">-- Pilih Guru Mapel PJOK --</option>
                {usersList.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.nama} ({user.role === "admin" ? "Pengelola" : "Guru"})
                  </option>
                ))}
              </select>
            </div>

            {currentGuruPjok ? (
              <div className="p-2.5 bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60 rounded-xl space-y-0.5">
                <div className="flex items-center space-x-2 text-orange-800 dark:text-orange-300 font-bold text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-orange-600" />
                  <span>{currentGuruPjok.nama}</span>
                </div>
                <p className="text-[10px] text-orange-700 dark:text-orange-400">
                  Username: <code className="font-mono">{currentGuruPjok.username}</code>
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                Belum ada Guru PJOK ditugaskan.
              </p>
            )}
          </div>

          {/* 4. Ekstrakulikuler & Pembina */}
          <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Trophy className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>4. Ekstrakulikuler & Pembina</span>
            </div>

            {/* Nama Ekstrakulikuler Input */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Nama Kegiatan Ekstrakulikuler:
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={localNamaEskul}
                  onChange={(e) => setLocalNamaEskul(e.target.value)}
                  placeholder="Misal: Pramuka, Futsal, Tari, Drumband"
                  className="flex-1 px-3 py-1.5 text-xs border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-medium outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  type="button"
                  onClick={handleSaveNamaEskul}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors"
                >
                  Simpan
                </button>
              </div>
            </div>

            {/* Pembina Ekstrakulikuler Select */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Pilih Pembina / Guru Ekstrakulikuler:
              </label>
              <select
                value={currentKelasConfig.guruEskulId || ""}
                onChange={(e) => handleSaveTeacherRole('guruEskul', e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">-- Pilih Pembina Ekstrakulikuler --</option>
                {usersList.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.nama} ({user.role === "admin" ? "Pengelola" : "Guru"})
                  </option>
                ))}
              </select>
            </div>

            {currentGuruEskul ? (
              <div className="p-2.5 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 rounded-xl space-y-0.5">
                <div className="flex items-center space-x-2 text-purple-800 dark:text-purple-300 font-bold text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-purple-600" />
                  <span>{currentGuruEskul.nama}</span>
                </div>
                {currentKelasConfig.namaEskul && (
                  <p className="text-[10px] font-bold text-purple-700 dark:text-purple-300">
                    Eskul: {currentKelasConfig.namaEskul}
                  </p>
                )}
                <p className="text-[10px] text-purple-700 dark:text-purple-400">
                  Username: <code className="font-mono">{currentGuruEskul.username}</code>
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                Belum ada Pembina Ekstrakulikuler ditugaskan.
              </p>
            )}
          </div>

          {/* Quick Stats */}
          <div className="p-4 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900/40 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Total Siswa Terdaftar:</span>
              <span className="font-black text-blue-700 dark:text-blue-300 text-sm">{siswaInSelectedKelas.length} Siswa</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Total Seluruh Siswa Sekolah:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{siswaList.length} Siswa</span>
            </div>
          </div>
        </div>

        {/* Right Box: Students List for selected class */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Daftar Siswa Kelas {selectedKelas} ({siswaInSelectedKelas.length} Siswa)
            </h3>

            {/* Batch Move Tool */}
            {selectedSiswaIds.length > 0 && (
              <div className="flex items-center space-x-2 bg-amber-50 dark:bg-amber-950/50 p-1.5 px-3 rounded-xl border border-amber-200 dark:border-amber-800 text-xs">
                <span className="font-bold text-amber-800 dark:text-amber-300 text-[11px]">
                  {selectedSiswaIds.length} Siswa Dipilih:
                </span>
                <select
                  value={targetKelasBatch}
                  onChange={(e) => setTargetKelasBatch(e.target.value)}
                  className="px-2 py-1 text-xs border rounded-lg bg-white dark:bg-slate-800 font-bold outline-none"
                >
                  <option value="">-- Pindah Ke --</option>
                  {availableKelasList.filter((k) => k !== selectedKelas).map((k) => (
                    <option key={k} value={k}>Kelas {k}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleBatchMoveStudents}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer"
                >
                  Proses Pindah
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto max-h-[450px] overflow-y-auto custom-scrollbar border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider sticky top-0 z-10">
                <tr>
                  <th className="p-3 w-8 text-center">
                    <input
                      type="checkbox"
                      checked={selectedSiswaIds.length > 0 && selectedSiswaIds.length === siswaInSelectedKelas.length}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedSiswaIds(siswaInSelectedKelas.map((s) => s.id));
                        } else {
                          setSelectedSiswaIds([]);
                        }
                      }}
                      className="rounded"
                    />
                  </th>
                  <th className="p-3">NISN</th>
                  <th className="p-3">Nama Siswa</th>
                  <th className="p-3 text-center">Pindah Ke Kelas Lain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                {siswaInSelectedKelas.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-500">
                      Belum ada siswa di Kelas {selectedKelas}. Pilih atau pindahkan siswa dari kelas lain di bawah.
                    </td>
                  </tr>
                ) : (
                  siswaInSelectedKelas.map((siswa) => (
                    <tr key={siswa.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={selectedSiswaIds.includes(siswa.id)}
                          onChange={() => handleToggleSiswaSelection(siswa.id)}
                          className="rounded"
                        />
                      </td>
                      <td className="p-3 font-mono text-slate-500">{siswa.nisn || "-"}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{siswa.nama}</td>
                      <td className="p-3 text-center">
                        <select
                          value=""
                          onChange={(e) => {
                            if (e.target.value) {
                              handleMoveStudent(siswa.id, e.target.value);
                            }
                          }}
                          className="px-2 py-1 text-[11px] border rounded-lg bg-slate-50 dark:bg-slate-800 font-medium text-slate-700 dark:text-slate-300 outline-none"
                        >
                          <option value="">Pindahkan Siswa...</option>
                          {availableKelasList.filter((k) => k !== selectedKelas).map((k) => (
                            <option key={k} value={k}>Pindah ke Kelas {k}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Add New Class */}
      {isAddKelasModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Tambah Kelas Baru
              </h3>
              <button
                type="button"
                onClick={() => setIsAddKelasModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateNewKelas} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Nama Kelas Baru <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newKelasName}
                  onChange={(e) => setNewKelasName(e.target.value)}
                  placeholder="Contoh: VII A, VIII B, IX C..."
                  className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddKelasModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md cursor-pointer transition-colors"
                >
                  Simpan Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
