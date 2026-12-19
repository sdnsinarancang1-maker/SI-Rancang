import React from "react";
import { Menu, Moon, Sun, GraduationCap, ShieldCheck, LogOut, SlidersHorizontal, User, Palette } from "lucide-react";
import { Pengaturan, UserAccount } from "../types";

interface HeaderProps {
  activeTab: string;
  onToggleSidebar: () => void;
  isDarkMode: boolean;
  onSetDarkMode: (isDark: boolean) => void;
  onToggleDarkMode?: () => void;
  isConnected: boolean;
  config: Pengaturan;
  currentUser?: UserAccount | null;
  onLogout?: () => void;
  onOpenThemeSettings?: () => void;
}

const TAB_TITLES: Record<string, string> = {
  dashboard: "Dashboard",
  pengaturankelas: "Pengaturan Kelas & Penugasan Wali Kelas",
  siswa: "Kelola Master Data Siswa",
  biodata: "Biodata Complete Siswa",
  kartu: "Cetak Kartu Pelajar QR Code",
  tempat_duduk: "Denah Tempat Duduk Siswa",
  wali_portal: "Portal Siswa & Orang Tua",
  kritiksaran_wali: "Kritik & Saran Sekolah",
  mapel: "Kelola Mata Pelajaran",
  jadwal: "Jadwal Mengajar Guru",
  absensi: "Input Absensi Harian & QR Scanner",
  penilaian: "Input Nilai Akademik Siswa",
  tabungan: "Tabungan Siswa",
  tabungan_guru: "Tabungan Guru & Karyawan",
  kas_sekolah: "Buku Kas & Pembukuan MBG (Makan Bergizi Gratis)",
  infaq: "Infaq & Shodaqoh Sekolah",
  agenda: "Jurnal Agenda Mengajar",
  bimbingan: "Catatan Bimbingan Guru Wali",
  downloadperangkat: "Download Perangkat Ajar (Deep Learning)",
  administrasi_guru: "Menu Administrasi Guru (Kurikulum Merdeka & KBC)",
  perangkat_ai: "Generator Perangkat Ajar AI (6 Dokumen Kurikulum Merdeka)",
  modulai: "Modul Ajar Deep Learning AI (1 TP Spesifik)",
  asesmen_sumatif: "Asesmen Sumatif AI (Bank Soal, Kisi-Kisi & Rubrik)",
  perangkat_kbc: "Generator Perangkat Ajar KBC (10 Dokumen KBC & PPRA)",
  asistenai: "Asisten AI Pendamping Guru",
  lkpdai: "Generator LKPD AI (Lembar Kerja Peserta Didik)",
  ailainnya: "Generator AI Lainnya",
  daftar1: "DAFTAR 1 (Laporan Bulanan Sekolah & Data Guru)",
  laporan: "Pusat Cetak Laporan PDF",
  pengaturan: "Pengaturan & Profil Sekolah",
  tema: "Warna Tema & Background AI",
  resetdb: "Kosongkan & Hapus Seluruh Isi Database"
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onToggleSidebar,
  isDarkMode,
  onSetDarkMode,
  onToggleDarkMode,
  isConnected,
  config,
  currentUser,
  onLogout,
  onOpenThemeSettings
}) => {
  const handleSelectDark = (dark: boolean) => {
    if (onSetDarkMode) {
      onSetDarkMode(dark);
    } else if (onToggleDarkMode) {
      onToggleDarkMode();
    }
  };

  return (
    <header className="sticky top-0 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-3 sm:px-4 lg:px-6 shrink-0 z-30 transition-colors shadow-xs">
      <div className="flex items-center space-x-1.5 sm:space-x-2.5 min-w-0 shrink-0">
        <button
          onClick={onToggleSidebar}
          className="p-1.5 sm:p-2.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Buka Laci Samping"
          title="Buka Laci Samping (Drawer Menu)"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2 sm:space-x-2.5 min-w-0 shrink-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 bg-amber-400 rounded-xl flex items-center justify-center text-slate-950 font-bold shrink-0 shadow-xs">
            <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
          </div>
          <div className="flex flex-col min-w-0 leading-tight justify-center shrink-0">
            <span className="font-black text-slate-900 dark:text-white text-sm sm:text-base lg:text-lg tracking-tight block whitespace-nowrap">
              Aplikasi Administrasi Kelas
            </span>
            {activeTab !== "dashboard" && TAB_TITLES[activeTab] && (
              <span className="text-[10px] sm:text-xs text-blue-600 dark:text-blue-400 font-semibold truncate max-w-[120px] sm:max-w-xs block">
                {TAB_TITLES[activeTab]}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-1 sm:space-x-2 shrink-0 ml-1">

        {/* User profile badge */}
        <div className="hidden min-[380px]:flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-800 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
          <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${
            currentUser?.role === 'admin' ? 'text-amber-500' : 'text-blue-600 dark:text-blue-400'
          }`} />
          <div className="flex flex-col text-left leading-tight">
            <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-200 max-w-[120px] sm:max-w-[150px] truncate">
              {currentUser?.nama || config.Nama_Guru || "Pengguna"}
            </span>
            <span className="text-[9px] font-extrabold uppercase text-slate-500 dark:text-slate-400 truncate">
              {currentUser?.role === 'admin' 
                ? 'Pengelola Umum' 
                : currentUser?.role === 'wali_murid'
                  ? `Siswa Kelas ${currentUser?.studentKelas || currentUser?.assignedKelas?.[0] || ''}`
                  : currentUser?.assignedKelas && currentUser.assignedKelas.length > 0 
                    ? `Guru Kelas ${currentUser.assignedKelas.join(', ')}`
                    : 'Guru Pengguna'}
            </span>
          </div>
        </div>

        {/* Quick Theme Customization Button */}
        {onOpenThemeSettings && (
          <button
            type="button"
            onClick={onOpenThemeSettings}
            className="p-1.5 sm:p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 transition-all min-w-[32px] min-h-[32px] sm:min-w-[38px] sm:min-h-[38px] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 shadow-xs"
            title="Pilihan Warna Tema & Background AI"
            aria-label="Pengaturan Warna Tema"
          >
            <Palette className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </button>
        )}

        {/* Theme Toggle Switch (Sun = Light Mode, Moon = Dark Mode) */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 sm:p-1 rounded-xl border border-slate-200 dark:border-slate-700 space-x-0.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSelectDark(false)}
            className={`p-1.5 sm:p-2 rounded-lg transition-all flex items-center justify-center min-w-[30px] min-h-[30px] sm:min-w-[36px] sm:min-h-[36px] cursor-pointer ${
              !isDarkMode
                ? "bg-amber-400 text-slate-950 shadow-xs font-bold scale-105"
                : "text-slate-400 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 active:scale-95"
            }`}
            title="Sinar Matahari: Aktifkan Tema Terang (Light Mode)"
            aria-label="Tema Terang"
          >
            <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleSelectDark(true)}
            className={`p-1.5 sm:p-2 rounded-lg transition-all flex items-center justify-center min-w-[30px] min-h-[30px] sm:min-w-[36px] sm:min-h-[36px] cursor-pointer ${
              isDarkMode
                ? "bg-indigo-600 text-white shadow-xs font-bold scale-105"
                : "text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 active:scale-95"
            }`}
            title="Bulan Sabit: Aktifkan Tema Gelap (Dark Mode)"
            aria-label="Tema Gelap"
          >
            <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Logout Button */}
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="p-1.5 sm:p-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/60 active:scale-95 transition-all min-w-[32px] min-h-[32px] sm:min-w-[38px] sm:min-h-[38px] flex items-center justify-center shrink-0 text-xs font-semibold cursor-pointer"
            title="Keluar dari Akses System (Logout)"
            aria-label="Logout"
          >
            <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
