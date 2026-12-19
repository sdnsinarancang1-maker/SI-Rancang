import React, { useState } from "react";
import { Users, Upload, Download, Plus, Search, Trash2, Pencil, X, Save, FileSpreadsheet, CheckCircle2, ShieldAlert } from "lucide-react";
import * as XLSX from "xlsx";
import {
  createExcelWorkbook,
  saveExcelJSWorkbook,
  addStyledTableSheet
} from "../lib/excelHelper";
import { Siswa, UserAccount } from "../types";
import { saveDocument, deleteDocument, batchSaveDocuments, COLLECTIONS } from "../lib/firebase";
import { 
  notifySimpanSuccess, 
  notifySimpanError, 
  notifyEditSuccess, 
  notifyEditError, 
  notifyHapusSuccess, 
  notifyHapusError, 
  notifyUnduhSuccess, 
  notifyUnduhError, 
  confirmDeleteAlert 
} from "../lib/swal";

interface KelolaSiswaViewProps {
  siswaList: Siswa[];
  currentUser?: UserAccount | null;
}

export const KelolaSiswaView: React.FC<KelolaSiswaViewProps> = ({ siswaList, currentUser }) => {
  const isAdmin = currentUser?.role === "admin" || !currentUser?.role;
  const isGuru = currentUser?.role === "guru";

  const [nisn, setNisn] = useState("");
  const [nama, setNama] = useState("");
  const [kelas, setKelas] = useState("");
  const [jenisKelamin, setJenisKelamin] = useState("Laki-laki");
  const [search, setSearch] = useState("");
  const [selectedKelasFilter, setSelectedKelasFilter] = useState("");
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Edit Siswa State
  const [editingSiswa, setEditingSiswa] = useState<Siswa | null>(null);
  const [editNisn, setEditNisn] = useState("");
  const [editNama, setEditNama] = useState("");
  const [editKelas, setEditKelas] = useState("");
  const [editJenisKelamin, setEditJenisKelamin] = useState("Laki-laki");

  const kelasOptions = Array.from(new Set(siswaList.map((s) => s.kelas).filter(Boolean))).sort();

  // Start Editing Siswa
  const handleStartEdit = (siswa: Siswa) => {
    setEditingSiswa(siswa);
    setEditNisn(siswa.nisn);
    setEditNama(siswa.nama);
    setEditKelas(siswa.kelas);
    setEditJenisKelamin(siswa.jenisKelamin || "Laki-laki");
  };

  // Save Edit Siswa
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSiswa) return;

    if (!editNisn.trim() || !editNama.trim() || !editKelas.trim()) {
      notifyEditError("Mohon lengkapi NISN, Nama Lengkap, dan Kelas.");
      return;
    }

    // Check duplicate NISN (if changed to an existing NISN of another student)
    const duplicate = siswaList.find((s) => s.id !== editingSiswa.id && s.nisn === editNisn.trim());
    if (duplicate) {
      notifyEditError(`NISN ${editNisn} sudah digunakan oleh siswa ${duplicate.nama}.`);
      return;
    }

    const updatedSiswa: Siswa = {
      ...editingSiswa,
      nisn: editNisn.trim(),
      nama: editNama.trim(),
      kelas: editKelas.trim(),
      jenisKelamin: editJenisKelamin.trim() || "Laki-laki"
    };

    try {
      await saveDocument(COLLECTIONS.SISWA, editingSiswa.id, updatedSiswa);
      setEditingSiswa(null);
      notifyEditSuccess(`Data siswa ${updatedSiswa.nama} berhasil diperbarui!`);
    } catch (err: any) {
      notifyEditError(err.message || "Gagal memperbarui data siswa.");
    }
  };

  // Handle manual submit
  const handleAddSiswa = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAdmin) {
      notifySimpanError("Hanya akun Administrator yang berhak menambahkan siswa baru. Akun Guru hanya dapat mengedit biodata siswa.");
      return;
    }

    if (!nisn.trim() || !nama.trim() || !kelas.trim()) {
      notifySimpanError("Mohon isi NISN, Nama Lengkap, dan Kelas.");
      return;
    }

    const exists = siswaList.find((s) => s.nisn === nisn.trim());
    if (exists) {
      notifySimpanError(`Siswa dengan NISN ${nisn} sudah ada dalam database!`);
      return;
    }

    const id = Date.now().toString();
    const newSiswa: Siswa = {
      id,
      nisn: nisn.trim(),
      nama: nama.trim(),
      kelas: kelas.trim(),
      jenisKelamin: jenisKelamin.trim() || "Laki-laki"
    };

    try {
      await saveDocument(COLLECTIONS.SISWA, id, newSiswa);
      setNisn("");
      setNama("");
      setKelas("");
      setJenisKelamin("Laki-laki");
      notifySimpanSuccess(`Siswa ${newSiswa.nama} berhasil ditambahkan!`);
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyimpan data siswa.");
    }
  };

  // Delete student
  const handleDelete = async (id: string, namaSiswa: string) => {
    if (!isAdmin) {
      notifyHapusError("Hanya akun Administrator yang berhak menghapus data siswa.");
      return;
    }

    const isConfirmed = await confirmDeleteAlert("Hapus Data Siswa?", `Apakah Anda yakin ingin menghapus data siswa ${namaSiswa}?`);
    if (isConfirmed) {
      try {
        await deleteDocument(COLLECTIONS.SISWA, id);
        notifyHapusSuccess(`Data ${namaSiswa} telah dihapus.`);
      } catch (err: any) {
        notifyHapusError(err.message || "Gagal menghapus data.");
      }
    }
  };

  // Download XLSX template (Row 1 = exact import headers)
  const downloadTemplate = async () => {
    try {
      const wb = createExcelWorkbook();
      addStyledTableSheet(wb, {
        name: "Data_Siswa",
        orientation: "portrait",
        headerBgArgb: "FF1E3A8A",
        headers: ["NISN", "Nama Siswa", "Kelas", "Jenis Kelamin"],
        colWidths: [18, 30, 12, 16],
        colAlignments: ["center", "left", "center", "center"],
        rows: [
          ["0012345678", "Ahmad Fulan", "VII A", "Laki-laki"],
          ["0012345679", "Siti Aminah", "VII A", "Perempuan"]
        ]
      });
      await saveExcelJSWorkbook(wb, "Template_Import_Siswa.xlsx");
      notifyUnduhSuccess("Template_Import_Siswa.xlsx berhasil diunduh!");
    } catch (err: any) {
      notifyUnduhError("Gagal mengunduh template Excel.");
    }
  };

  // Upload XLSX import
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) {
      notifySimpanError("Hanya akun Administrator yang berhak mengimpor data siswa baru.");
      if (e.target) e.target.value = "";
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result;
        const wb = XLSX.read(buffer, { type: "binary" });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rows: any[] = XLSX.utils.sheet_to_json(ws);

        const existingNisns = new Set(siswaList.map((s) => s.nisn));
        const newItems: Siswa[] = [];

        rows.forEach((row, idx) => {
          const nisnVal = String(row["NISN"] || row["nisn"] || "").trim();
          const namaVal = String(row["Nama Siswa"] || row["Nama"] || row["nama"] || "").trim();
          const kelasVal = String(row["Kelas"] || row["kelas"] || "").trim();
          const jkRaw = String(row["Jenis Kelamin"] || row["jenisKelamin"] || row["JK"] || row["jk"] || row["Gender"] || "").toLowerCase().trim();
          const jkVal = (jkRaw === "perempuan" || jkRaw === "p" || jkRaw === "wanita") ? "Perempuan" : "Laki-laki";

          if (nisnVal && namaVal && kelasVal && !existingNisns.has(nisnVal)) {
            newItems.push({
              id: `${Date.now()}_${idx}`,
              nisn: nisnVal,
              nama: namaVal,
              kelas: kelasVal,
              jenisKelamin: jkVal
            });
            existingNisns.add(nisnVal);
          }
        });

        if (newItems.length > 0) {
          await batchSaveDocuments(COLLECTIONS.SISWA, newItems);
          notifySimpanSuccess(`Berhasil mengimpor ${newItems.length} siswa baru!`);
        } else {
          notifySimpanError("Tidak ada siswa baru yang dapat diimpor (mungkin duplikat atau kolom tidak sesuai).");
        }
      } catch (err: any) {
        notifySimpanError("Format file Excel tidak valid. Gunakan template yang disediakan.");
      }
      e.target.value = "";
    };
    reader.readAsBinaryString(file);
  };

  // Filtered list - filter by search and selected class (or all classes if empty), automatically sorted alphabetically
  const filteredList = siswaList
    .filter((s) => {
      const matchesSearch =
        s.nama.toLowerCase().includes(search.toLowerCase()) ||
        s.nisn.toLowerCase().includes(search.toLowerCase());
      const matchesKelas = !selectedKelasFilter || s.kelas === selectedKelasFilter;
      return matchesSearch && matchesKelas;
    })
    .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));

  return (
    <div className="space-y-6">
      {/* Header and Excel controls */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              Kelola Master Data Siswa
            </h2>
            <p className="text-xs text-slate-500">Kelola daftar seluruh siswa, NISN, dan kelas untuk administrasi guru.</p>
          </div>

          <div className="flex items-center space-x-2">
            {isAdmin ? (
              <>
                <button
                  onClick={downloadTemplate}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Template</span>
                </button>

                <label className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 cursor-pointer transition-colors shadow-xs">
                  <Upload className="w-4 h-4" />
                  <span>Import Excel</span>
                  <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleFileUpload} />
                </label>
              </>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-extrabold flex items-center space-x-1.5 border border-amber-200 dark:border-amber-800">
                <ShieldAlert className="w-4 h-4" />
                <span>Akun Guru (Akses Lihat &amp; Edit)</span>
              </span>
            )}
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
              statusMsg.type === "success"
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200"
                : "bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Form Tambah Manual - Khusus Admin */}
        {isAdmin ? (
          <form onSubmit={handleAddSiswa} className="bg-slate-50 dark:bg-slate-950/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">NISN *</label>
              <input
                type="text"
                placeholder="Contoh: 0012345678"
                value={nisn}
                onChange={(e) => setNisn(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Lengkap *</label>
              <input
                type="text"
                placeholder="Nama lengkap siswa"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Kelas *</label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  placeholder="Contoh: VII A"
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold shrink-0 flex items-center space-x-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Simpan</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center space-x-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <p className="font-bold">Mode Akun Guru: Akses Tambah Siswa Dibatasi</p>
                <p className="text-[11px] text-amber-800/90 dark:text-amber-300/80 mt-0.5">
                  Akun Guru tidak dapat menambahkan siswa baru lagi. Penambahan atau impor siswa hanya dapat dilakukan oleh akun <strong>Administrator</strong>. Anda dapat melihat dan mengedit data siswa yang telah terdaftar.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-amber-200/80 dark:bg-amber-900 text-amber-950 dark:text-amber-100 font-extrabold text-[10px] shrink-0">
              Khusus Admin
            </span>
          </div>
        )}
      </div>

      {/* Student List Table & Search Filter */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari NISN atau Nama..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <select
            value={selectedKelasFilter}
            onChange={(e) => setSelectedKelasFilter(e.target.value)}
            className="w-full sm:w-64 px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 dark:text-blue-400 outline-none cursor-pointer"
          >
            <option value="">Semua Kelas / Kategori</option>
            {kelasOptions.map((k) => (
              <option key={k} value={k}>
                Kelas {k}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-200">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="p-3 text-center w-12">No</th>
                <th className="p-3">NISN</th>
                <th className="p-3">Nama Lengkap</th>
                <th className="p-3 text-center">Kelas</th>
                <th className="p-3 text-center w-20">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {!selectedKelasFilter ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-500 font-bold bg-slate-50/50 dark:bg-slate-900/30">
                    <Users className="w-8 h-8 text-blue-500 mx-auto mb-2 opacity-60" />
                    <p className="text-xs">Silakan pilih kelas pada dropdown filter di atas untuk menampilkan daftar siswa.</p>
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    Tidak ada data siswa ditemukan untuk Kelas {selectedKelasFilter}.
                  </td>
                </tr>
              ) : (
                filteredList.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="p-3 text-center font-semibold text-slate-500">{idx + 1}</td>
                    <td className="p-3 font-mono font-bold text-blue-600 dark:text-blue-400">{s.nisn}</td>
                    <td className="p-3 font-semibold text-slate-800 dark:text-slate-100">{s.nama}</td>
                    <td className="p-3 text-center">
                      <span className="bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-md text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                        {s.kelas}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => handleStartEdit(s)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                          title="Edit Biodata Siswa"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDelete(s.id, s.nama)}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Siswa (Hanya Admin)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit Siswa */}
      {editingSiswa && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                <Pencil className="w-4 h-4 text-blue-600" />
                <span>Edit Data Siswa</span>
              </h3>
              <button
                onClick={() => setEditingSiswa(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">NISN *</label>
                <input
                  type="text"
                  value={editNisn}
                  onChange={(e) => setEditNisn(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 font-mono font-bold outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 font-semibold outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Kelas *</label>
                <input
                  type="text"
                  value={editKelas}
                  onChange={(e) => setEditKelas(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingSiswa(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
