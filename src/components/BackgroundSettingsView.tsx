import React, { useState, useRef } from "react";
import { 
  Image as ImageIcon, 
  Upload, 
  Check, 
  Save, 
  RotateCcw, 
  Sparkles, 
  LogIn, 
  Layout, 
  CheckCircle2, 
  Eye, 
  RefreshCw 
} from "lucide-react";
import { Pengaturan } from "../types";
import { 
  BACKGROUND_PRESETS, 
  DEFAULT_LOGIN_BACKGROUND, 
  DEFAULT_APP_BACKGROUND,
  BackgroundPreset 
} from "../data/backgroundPresets";
import { savePengaturan } from "../lib/firebase";
import { notifySimpanSuccess, notifySimpanError } from "../lib/swal";

interface BackgroundSettingsViewProps {
  config: Pengaturan;
  isAdmin?: boolean;
}

export const BackgroundSettingsView: React.FC<BackgroundSettingsViewProps> = ({
  config,
  isAdmin = true
}) => {
  const resolveBg = (bgUrl?: string | null, fallback: string = DEFAULT_LOGIN_BACKGROUND) => {
    if (!bgUrl) return fallback;
    if (bgUrl.includes("sinarancang_school_bg_1791856310720")) {
      return DEFAULT_LOGIN_BACKGROUND;
    }
    return bgUrl;
  };

  const [bgLogin, setBgLogin] = useState<string>(
    resolveBg(config.Background_Login, DEFAULT_LOGIN_BACKGROUND)
  );
  const [bgApp, setBgApp] = useState<string>(
    resolveBg(config.Background_App, DEFAULT_APP_BACKGROUND)
  );

  const [isSaving, setIsSaving] = useState(false);
  const [previewTab, setPreviewTab] = useState<"login" | "app">("login");

  const loginFileInputRef = useRef<HTMLInputElement>(null);
  const appFileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectLoginPreset = (url: string) => {
    setBgLogin(url);
  };

  const handleSelectAppPreset = (url: string) => {
    setBgApp(url);
  };

  const handleUploadFile = (
    e: React.ChangeEvent<HTMLInputElement>, 
    target: "login" | "app"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      notifySimpanError("Harap pilih file gambar (JPG, PNG, atau WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      notifySimpanError("Ukuran file gambar maksimal 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        if (target === "login") {
          setBgLogin(base64);
          notifySimpanSuccess("Gambar background login berhasil dimuat! Klik 'Simpan Pengaturan Background' untuk menerapkan permanen.");
        } else {
          setBgApp(base64);
          notifySimpanSuccess("Gambar background aplikasi berhasil dimuat! Klik 'Simpan Pengaturan Background' untuk menerapkan permanen.");
        }
      }
    };
    reader.onerror = () => {
      notifySimpanError("Gagal membaca file gambar.");
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBackgrounds = async () => {
    setIsSaving(true);
    try {
      localStorage.setItem("edadmin_custom_login_bg", bgLogin);
      localStorage.setItem("edadmin_custom_app_bg", bgApp);

      const updatedPayload: Pengaturan = {
        ...config,
        Background_Login: bgLogin,
        Background_App: bgApp
      };

      await savePengaturan(updatedPayload);
      notifySimpanSuccess("Latar belakang (background) Login dan Aplikasi berhasil disimpan ke server!");
    } catch (err: any) {
      console.error("Gagal menyimpan background:", err);
      notifySimpanError(err?.message || "Gagal menyimpan latar belakang ke server.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetToDefault = () => {
    setBgLogin(DEFAULT_LOGIN_BACKGROUND);
    setBgApp(DEFAULT_APP_BACKGROUND);
    localStorage.removeItem("edadmin_custom_login_bg");
    localStorage.removeItem("edadmin_custom_app_bg");
    notifySimpanSuccess("Pengaturan background dikembalikan ke preset animasi sekolah SDN 1 Sinarancang.");
  };

  return (
    <div className="space-y-6 select-none">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-2 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-extrabold px-3 py-1 rounded-full text-[11px] uppercase tracking-wider">
            <ImageIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Kustomisasi Gambar Latar Belakang</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            Kelola Background Tampilan Login &amp; Ruang Kerja
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
            Atur gambar latar belakang menu tampilan login dan ruang kerja aplikasi sesuai keinginan. Anda dapat memilih preset ilustrasi animasi sekolah atau mengunggah foto asli sekolah sendiri.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetToDefault}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-slate-500" />
            <span>Reset Asli</span>
          </button>

          <button
            type="button"
            onClick={handleSaveBackgrounds}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 text-white font-extrabold text-xs flex items-center space-x-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Simpan Pengaturan Background</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Grid: 1. Background Login & 2. Background Aplikasi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Panel 1: Background Halaman Login */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <LogIn className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  1. Background Menu Tampilan Login
                </h3>
                <p className="text-[11px] text-slate-500">
                  Latar belakang penuh saat pengguna belum masuk / berada di halaman login
                </p>
              </div>
            </div>
          </div>

          {/* Live Preview Card */}
          <div className="relative rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 h-44 shadow-inner group">
            <img 
              src={bgLogin} 
              alt="Preview Background Login" 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex flex-col items-center justify-center text-center p-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-slate-950/70 px-2.5 py-1 rounded-full mb-1">
                Pratinjau Halaman Login
              </span>
              <p className="text-white text-xs font-bold drop-shadow-md">
                Tampilan Otentikasi Masuk Siswa &amp; Guru
              </p>
            </div>
          </div>

          {/* Presets List */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Pilih dari Koleksi Animasi Sekolah:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BACKGROUND_PRESETS.map((p) => {
                const isSelected = bgLogin === p.url;
                return (
                  <button
                    key={`login_${p.id}`}
                    type="button"
                    onClick={() => handleSelectLoginPreset(p.url)}
                    className={`relative rounded-xl overflow-hidden border-2 text-left transition-all p-1.5 cursor-pointer ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20"
                        : "border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-slate-50 dark:bg-slate-850"
                    }`}
                  >
                    <div className="h-16 w-full rounded-lg overflow-hidden relative mb-1.5 bg-slate-200 dark:bg-slate-700">
                      <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
                      {isSelected && (
                        <div className="absolute top-1 right-1 bg-emerald-600 text-white p-0.5 rounded-full shadow-xs">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                      {p.category === "sekolah_asli" && (
                        <span className="absolute bottom-1 left-1 bg-emerald-800 text-white text-[8px] font-black px-1.5 py-0.5 rounded">
                          Sesuai Foto Asli
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                      {p.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upload Custom File */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <input
              ref={loginFileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadFile(e, "login")}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => loginFileInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4 text-blue-500" />
              <span>Unggah Gambar / Foto Sekolah Sendiri (Maks 5MB)</span>
            </button>
          </div>
        </div>

        {/* Panel 2: Background Ruang Kerja Aplikasi (Setelah Login) */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Layout className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  2. Background Ruang Kerja (Setelah Login)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Latar belakang lembut di balik dashboard, menu administrasi &amp; rapor guru
                </p>
              </div>
            </div>
          </div>

          {/* Live Preview Card */}
          <div className="relative rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 h-44 shadow-inner group">
            <img 
              src={bgApp} 
              alt="Preview Background Aplikasi" 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px] flex flex-col items-center justify-center text-center p-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-purple-300 bg-slate-950/70 px-2.5 py-1 rounded-full mb-1">
                Pratinjau Ruang Kerja
              </span>
              <p className="text-white text-xs font-bold drop-shadow-md">
                Tampilan Layar Dashboard &amp; Modul Guru
              </p>
            </div>
          </div>

          {/* Presets List */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Pilih dari Koleksi Animasi Sekolah:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BACKGROUND_PRESETS.map((p) => {
                const isSelected = bgApp === p.url;
                return (
                  <button
                    key={`app_${p.id}`}
                    type="button"
                    onClick={() => handleSelectAppPreset(p.url)}
                    className={`relative rounded-xl overflow-hidden border-2 text-left transition-all p-1.5 cursor-pointer ${
                      isSelected
                        ? "border-purple-500 bg-purple-50/50 dark:bg-purple-950/40 ring-2 ring-purple-500/20"
                        : "border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-slate-50 dark:bg-slate-850"
                    }`}
                  >
                    <div className="h-16 w-full rounded-lg overflow-hidden relative mb-1.5 bg-slate-200 dark:bg-slate-700">
                      <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
                      {isSelected && (
                        <div className="absolute top-1 right-1 bg-purple-600 text-white p-0.5 rounded-full shadow-xs">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                      {p.category === "sekolah_asli" && (
                        <span className="absolute bottom-1 left-1 bg-emerald-800 text-white text-[8px] font-black px-1.5 py-0.5 rounded">
                          Sesuai Foto Asli
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                      {p.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upload Custom File */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <input
              ref={appFileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadFile(e, "app")}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => appFileInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4 text-purple-500" />
              <span>Unggah Gambar / Foto Sekolah Sendiri (Maks 5MB)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
