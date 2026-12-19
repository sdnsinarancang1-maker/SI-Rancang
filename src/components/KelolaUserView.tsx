import React, { useState } from "react";
import { UserPlus, UserCheck, Shield, Trash2, Edit3, Key, Eye, EyeOff, Search, CheckCircle2, UserX } from "lucide-react";
import { UserAccount } from "../types";
import { saveDocument, deleteDocument, COLLECTIONS } from "../lib/firebase";
import { notifySimpanSuccess, notifyHapusSuccess, confirmDeleteAlert, notifySimpanError } from "../lib/swal";

interface KelolaUserViewProps {
  usersList: UserAccount[];
  availableKelasList: string[];
}

export const KelolaUserView: React.FC<KelolaUserViewProps> = ({ usersList, availableKelasList }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [nama, setNama] = useState("");
  const [nip, setNip] = useState("");
  const [role, setRole] = useState<'admin' | 'guru'>("guru");
  const [assignedKelas, setAssignedKelas] = useState<string[]>([]);

  const handleOpenAddModal = () => {
    setEditingUser(null);
    setUsername("");
    setPassword("");
    setNama("");
    setNip("");
    setRole("guru");
    setAssignedKelas([]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user: UserAccount) => {
    setEditingUser(user);
    setUsername(user.username);
    setPassword(user.password || "");
    setNama(user.nama);
    setNip(user.nip || "");
    setRole(user.role);
    setAssignedKelas(user.assignedKelas || []);
    setIsModalOpen(true);
  };

  const handleToggleKelas = (k: string) => {
    if (assignedKelas.includes(k)) {
      setAssignedKelas(assignedKelas.filter((item) => item !== k));
    } else {
      setAssignedKelas([...assignedKelas, k]);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !nama.trim()) {
      notifySimpanError("Username dan Nama Guru Wajib Diisi.");
      return;
    }

    if (!editingUser && !password.trim()) {
      notifySimpanError("Password Wajib Diisi untuk akun baru.");
      return;
    }

    const userId = editingUser ? editingUser.id : `user_${Date.now()}`;
    const userData: UserAccount = {
      id: userId,
      username: username.trim().toLowerCase(),
      password: password.trim() || editingUser?.password || "123456",
      nama: nama.trim(),
      nip: nip.trim(),
      role: role,
      assignedKelas: role === "guru" ? assignedKelas : availableKelasList,
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.USERS, userId, userData);
      notifySimpanSuccess(editingUser ? "Akun pengguna berhasil diperbarui!" : "Akun pengguna baru berhasil ditambahkan!");
      setIsModalOpen(false);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menyimpan data akun pengguna.");
    }
  };

  const handleDeleteUser = async (user: UserAccount) => {
    const isConfirmed = await confirmDeleteAlert(
      "Hapus Akun Pengguna?",
      `Akun ${user.nama} (${user.username}) akan dihapus secara permanen.`
    );

    if (isConfirmed) {
      try {
        await deleteDocument(COLLECTIONS.USERS, user.id);
        notifyHapusSuccess("Akun pengguna berhasil dihapus.");
      } catch (err: any) {
        notifySimpanError(err?.message || "Gagal menghapus akun pengguna.");
      }
    }
  };

  const filteredUsers = usersList.filter((u) =>
    u.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            Pengaturan Akun Pengguna (Guru & Pengelola)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Tambah, edit, dan atur akun login guru beserta hak akses kelas yang ditugaskan. Akun yang ditambahkan dapat langsung digunakan untuk login.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center space-x-2 shadow-md cursor-pointer transition-colors shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah User Pengguna Baru</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari berdasarkan nama atau username guru..."
          className="w-full pl-10 pr-4 py-2.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Users List Table / Cards */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3.5">Nama Guru / Pengguna</th>
                <th className="p-3.5">Username Login</th>
                <th className="p-3.5">Peran (Role)</th>
                <th className="p-3.5">Kelas Terkait</th>
                <th className="p-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    <UserX className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                    Belum ada data akun pengguna guru. Klik tombol <strong>"Tambah User Pengguna Baru"</strong> di atas.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                    <td className="p-3.5 font-bold">
                      <div className="flex items-center space-x-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                          user.role === 'admin' 
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300' 
                            : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-300'
                        }`}>
                          {user.nama.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{user.nama}</p>
                          {user.nip && <p className="text-[10px] text-slate-500 font-normal">NIP: {user.nip}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-slate-600 dark:text-slate-400">
                      {user.username}
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                        user.role === 'admin'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300/50'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300/50'
                      }`}>
                        <Shield className="w-3 h-3" />
                        {user.role === 'admin' ? 'Pengelola Umum' : 'Pengguna (Guru)'}
                      </span>
                    </td>
                    <td className="p-3.5">
                      {user.role === 'admin' ? (
                        <span className="text-[11px] font-semibold text-slate-500">Semua Kelas (Akses Penuh)</span>
                      ) : user.assignedKelas && user.assignedKelas.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {user.assignedKelas.map((k) => (
                            <span key={k} className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-bold">
                              Kelas {k}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-amber-600 dark:text-amber-400 italic">Belum ditentukan</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center space-x-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(user)}
                        className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-800 transition-all cursor-pointer"
                        title="Edit Data User"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteUser(user)}
                        className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900 border border-red-200 dark:border-red-800 transition-all cursor-pointer"
                        title="Hapus Akun"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit User */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                {editingUser ? "Edit Akun Pengguna" : "Tambah User Pengguna Baru (Guru)"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              {/* Nama Guru */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Nama Lengkap Guru <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Drs. Ahmad Suhendra, M.Pd."
                  className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* NIP */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  NIP Guru (Opsional)
                </label>
                <input
                  type="text"
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="19850312 201001 1 008"
                  className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Username */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Username Login <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="Contoh: guru.ahmad"
                  className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Password Login {editingUser && "(Isi jika ingin mengubah)"} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required={!editingUser}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter..."
                    className="w-full pl-3 pr-10 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Peran Akun (Role)
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'admin' | 'guru')}
                  className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                >
                  <option value="guru">Pengguna (Guru) - Akses Terbatas Sesuai Kelas</option>
                  <option value="admin">Pengelola Umum (Admin) - Akses Penuh Semua Kelas & Fitur</option>
                </select>
              </div>

              {/* Assigned Kelas for Guru */}
              {role === "guru" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1.5">
                    Pilih Kelas Yang Ditugaskan Kepada Guru Ini:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                    {availableKelasList.map((k) => {
                      const isChecked = assignedKelas.includes(k);
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleToggleKelas(k)}
                          className={`p-2 rounded-lg border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                            isChecked
                              ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                              : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <span>Kelas {k}</span>
                          {isChecked && <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Guru hanya dapat melihat dan mengelola data absensi, nilai, tabungan, dan laporan untuk kelas yang dicentang di atas.
                  </p>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md cursor-pointer transition-colors"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
