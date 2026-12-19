import React from "react";
import { 
  PieChart, 
  Users, 
  Contact,
  IdCard, 
  BookOpen, 
  Clock, 
  ClipboardCheck, 
  Star, 
  Calendar, 
  HeartHandshake, 
  PiggyBank,
  Coins,
  Building,
  Utensils,
  Wand2, 
  Bot, 
  Sparkles,
  Printer, 
  Settings, 
  GraduationCap,
  Trash2,
  X,
  FileCheck,
  Download,
  Globe,
  SlidersHorizontal,
  ShieldCheck,
  MessageSquare,
  Presentation,
  PenTool,
  Palette,
  UserCheck,
  FolderKanban,
  ClipboardList,
  Heart,
  FileSpreadsheet,
  Armchair
} from "lucide-react";
import { UserAccount } from "../types";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  currentUser?: UserAccount | null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen,
  currentUser
}) => {
  const isGuru = currentUser?.role === "guru";
  const isWali = currentUser?.role === "wali_murid";

  const navItems = isWali
    ? [
        {
          group: "MENU UTAMA",
          items: [
            { id: "wali_portal", label: "Laporan & Rekap Siswa", icon: GraduationCap },
            { id: "tempat_duduk", label: "Tempat Duduk Siswa", icon: Armchair },
            { id: "kritiksaran_wali", label: "Kritik & Saran Sekolah", icon: MessageSquare },
          ]
        }
      ]
    : [
        {
          group: "MENU UTAMA",
          items: isGuru
            ? [
                { id: "dashboard", label: "Dashboard", icon: PieChart },
                { id: "biodata", label: "Biodata Siswa", icon: Contact },
                { id: "kartu", label: "Cetak Kartu Peserta", icon: IdCard },
                { id: "tempat_duduk", label: "Tempat Duduk Siswa", icon: Armchair },
              ]
            : [
                { id: "dashboard", label: "Dashboard", icon: PieChart },
                { id: "pengaturankelas", label: "Pengaturan Kelas", icon: SlidersHorizontal },
                { id: "siswa", label: "Kelola Siswa", icon: Users },
                { id: "biodata", label: "Biodata Siswa", icon: Contact },
                { id: "kartu", label: "Cetak Kartu QR", icon: IdCard },
                { id: "tempat_duduk", label: "Tempat Duduk Siswa", icon: Armchair },
                { id: "mapel", label: "Kelola Mapel", icon: BookOpen },
              ]
        },
        {
          group: "AKADEMIK",
          items: [
            { id: "jadwal", label: "Jadwal Mengajar", icon: Clock },
            { id: "absensi", label: "Input Absensi", icon: ClipboardCheck },
            { id: "absensi_guru", label: isGuru ? "Lihat Absensi Guru" : "Absensi Guru", icon: UserCheck },
            { id: "penilaian", label: "Input Penilaian", icon: Star },
            { id: "tabungan", label: "Tabungan Siswa", icon: PiggyBank },
            { id: "tabungan_guru", label: "Tabungan Guru", icon: PiggyBank },
            { id: "kas_sekolah", label: "MBG", icon: Utensils },
            { id: "infaq", label: "Infaq Sekolah", icon: Coins },
            { id: "agenda", label: "Agenda Mengajar", icon: Calendar },
            { id: "bimbingan", label: "Bimbingan Guru Wali", icon: HeartHandshake },
            { id: "downloadperangkat", label: "Download Perangkat Ajar", icon: Download },
          ]
        },
        {
          group: "ADMINISTRASI GURU",
          items: [
            { id: "administrasi_guru", label: "Pusat Administrasi Guru", icon: FolderKanban, highlight: true },
            { id: "perangkat_ai", label: "Perangkat Ajar AI (6 Dok)", icon: FileCheck, highlight: true },
            { id: "modulai", label: "Modul Ajar Deep Learning", icon: Wand2, highlight: true },
            { id: "asesmen_sumatif", label: "Asesmen Sumatif AI", icon: ClipboardList, highlight: true },
            { id: "perangkat_kbc", label: "Perangkat Ajar KBC (10 Dok)", icon: Heart, highlight: true },
          ]
        },
        {
          group: "KECERDASAN BUATAN (AI)",
          items: [
            { id: "ppt_ai", label: "Slide Presentasi (PPT) AI", icon: Presentation, highlight: true },
            { id: "bukupelajaranai", label: "Buku Pelajaran & Game AI", icon: BookOpen, highlight: true },
            { id: "asistenai", label: "Asisten Guru AI", icon: Bot, highlight: true },
            { id: "lkpdai", label: "Generator LKPD AI", icon: Sparkles, highlight: true },
            { id: "ailainnya", label: "Generator AI Lainnya", icon: Globe, highlight: true },
          ]
        },
        {
          group: "SISTEM & OUTPUT",
          items: isGuru
            ? [
                { id: "laporan", label: "Pusat Laporan", icon: Printer },
                { id: "kritiksaran", label: "Kritik & Saran Ortusa", icon: MessageSquare },
                { id: "pengaturan", label: "Profil Guru", icon: Settings },
                { id: "tema", label: "Warna Tema & Background AI", icon: Palette, highlight: true },
              ]
            : [
                { id: "daftar1", label: "DAFTAR 1 (Laporan Bulan)", icon: FileSpreadsheet },
                { id: "laporan", label: "Pusat Laporan", icon: Printer },
                { id: "kritiksaran", label: "Kritik & Saran Ortusa", icon: MessageSquare },
                { id: "pengaturan", label: "Pengaturan & User", icon: Settings },
                { id: "tema", label: "Warna Tema & Background AI", icon: Palette, highlight: true },
                { id: "ttd_cap_kepsek", label: "Upload TTD & Cap Sekolah", icon: PenTool },
                { id: "resetdb", label: "Hapus Isi Database", icon: Trash2, dangerous: true },
              ]
        }
      ];

  return (
    <>
      {/* Drawer backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 z-40 backdrop-blur-xs transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar drawer navigation (Laci Samping) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-slate-900 text-slate-100 flex flex-col shadow-2xl transition-transform duration-300 rounded-r-2xl ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 p-1 flex items-center justify-center border border-white/15 shadow-md">
              <img
                src="/logo-sdn1sinarancang.svg"
                alt="Logo SDN 1 Sinarancang"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="font-extrabold text-sm tracking-tight text-white block leading-none">
                SDN 1 Sinarancang
              </span>
              <span className="text-[10px] text-blue-400 font-semibold block mt-1">Aplikasi Administrasi Kelas</span>
            </div>
          </div>

          <button 
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-all"
            onClick={() => setIsOpen(false)}
            aria-label="Tutup Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6 custom-scrollbar pb-safe">
          {navItems.map((group, idx) => (
            <div key={idx} className="space-y-1">
              <p className="px-3 text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-2">
                {group.group}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-xl text-xs font-semibold transition-all duration-150 active:scale-[0.98] min-h-[44px] ${
                      isActive
                        ? (item as any).dangerous
                          ? "bg-red-600 text-white shadow-md font-bold"
                          : item.highlight
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md font-bold"
                          : "bg-blue-600 text-white shadow-md font-bold"
                        : (item as any).dangerous
                        ? "text-red-400 hover:bg-red-950/50 hover:text-red-300"
                        : item.highlight
                        ? "text-amber-300 hover:bg-slate-800 hover:text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : (item as any).dangerous ? "text-red-400" : item.highlight ? "text-amber-400" : "text-slate-400"}`} />
                    <span className="truncate">{item.label}</span>
                    {item.highlight && (
                      <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30 shrink-0">
                        AI
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-800 text-center text-[11px] text-slate-400 bg-slate-950/50">
          <p className="font-semibold text-slate-300">Aplikasi Administrasi Kelas &copy; 2026</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Sistem Administrasi Guru Terpadu</p>
        </div>
      </aside>
    </>
  );
};
