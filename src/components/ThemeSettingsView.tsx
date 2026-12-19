import React, { useState, useRef } from "react";
import { 
  Palette, 
  Sparkles, 
  Check, 
  Wand2, 
  Save, 
  RotateCcw, 
  Sun, 
  Moon, 
  Eye, 
  UserCheck, 
  Flame, 
  Layers, 
  Info,
  CheckCircle2,
  RefreshCw,
  Sliders,
  Maximize2,
  Image as ImageIcon,
  Upload,
  Camera,
  ShieldCheck,
  ZoomIn,
  X,
  FileCheck,
  CheckCheck
} from "lucide-react";
import { UserAccount, UserThemeConfig } from "../types";
import { 
  PRESET_THEMES, 
  AI_THEME_PROMPT_PRESETS, 
  DEFAULT_THEME, 
  PHOTO_WALLPAPER_PRESETS, 
  PhotoWallpaperPreset,
  applyThemeToDOM 
} from "../data/themePresets";
import { saveDocument, savePengaturan, COLLECTIONS } from "../lib/firebase";
import { notifySimpanSuccess, notifySimpanError } from "../lib/swal";

interface ThemeSettingsViewProps {
  currentUser?: UserAccount | null;
  currentTheme: UserThemeConfig;
  onUpdateTheme: (theme: UserThemeConfig) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isAdmin?: boolean;
}

export const ThemeSettingsView: React.FC<ThemeSettingsViewProps> = ({
  currentUser,
  currentTheme,
  onUpdateTheme,
  isDarkMode,
  onToggleDarkMode,
  isAdmin = false
}) => {
  const [selectedTheme, setSelectedTheme] = useState<UserThemeConfig>(currentTheme);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiStyle, setAiStyle] = useState("vibrant");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"wallpaper" | "custom-photo" | "preset" | "ai" | "manual">("wallpaper");

  // Photo Wallpaper Filter Category
  const [photoCategoryFilter, setPhotoCategoryFilter] = useState<string>("semua");

  // Custom Photo Wallpaper State
  const [customPhotoUrl, setCustomPhotoUrl] = useState(currentTheme.bgImageUrl || "");
  const [customPhotoName, setCustomPhotoName] = useState("Foto Latar SDN 1 Sinarancang");
  const [customPhotoPrimary, setCustomPhotoPrimary] = useState(currentTheme.primaryColor || "#2563eb");
  const [customPhotoSecondary, setCustomPhotoSecondary] = useState(currentTheme.secondaryColor || "#10b981");
  const [customOverlayOpacity, setCustomOverlayOpacity] = useState(currentTheme.bgOverlayOpacity ?? 0.85);
  const [customBgBlur, setCustomBgBlur] = useState(currentTheme.bgBlur ?? 2);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Manual Color Customization State
  const [customPrimary, setCustomPrimary] = useState(currentTheme.primaryColor || "#2563eb");
  const [customSecondary, setCustomSecondary] = useState(currentTheme.secondaryColor || "#38bdf8");
  const [customName, setCustomName] = useState(currentTheme.name || "Tema Kustom Saya");
  const [customBgType, setCustomBgType] = useState<"aurora" | "gradient" | "mesh" | "cyber">("aurora");

  const accountLabel = currentUser?.nama || (isAdmin ? "Admin Pengelola Sekolah" : "Pengguna Tamu");
  const accountId = currentUser?.id || "global";

  // Apply & Save Theme to Firebase & LocalStorage
  const handleApplyTheme = async (themeToApply: UserThemeConfig) => {
    setIsSaving(true);
    try {
      setSelectedTheme(themeToApply);
      onUpdateTheme(themeToApply);
      applyThemeToDOM(themeToApply, isDarkMode);

      // 1. Save to local storage for immediate device persistence
      localStorage.setItem(`edadmin_theme_${accountId}`, JSON.stringify(themeToApply));

      // 2. Save to Firebase if user is logged in
      if (currentUser?.id) {
        const updatedUser: UserAccount = {
          ...currentUser,
          themeConfig: themeToApply,
          updatedAt: Date.now()
        };
        await saveDocument(COLLECTIONS.USERS, currentUser.id, updatedUser);
      }

      // 3. If Admin, also save to Global Pengaturan as default school theme template
      if (isAdmin) {
        try {
          await savePengaturan({ themeConfig: themeToApply });
        } catch {
          // Non-blocking
        }
      }

      notifySimpanSuccess(`Tema & Background "${themeToApply.name}" berhasil diterapkan khusus untuk akun ${accountLabel}!`);
    } catch (err: any) {
      console.error("Gagal menyimpan tema akun:", err);
      notifySimpanSuccess(`Tema "${themeToApply.name}" aktif pada perangkat ini.`);
    } finally {
      setIsSaving(false);
    }
  };

  // Preset Photo Wallpaper Click Handler
  const handleApplyPresetWallpaper = async (preset: PhotoWallpaperPreset) => {
    const photoTheme: UserThemeConfig = {
      id: `theme-photo-${preset.id}`,
      name: `${preset.recommendedThemeName} (Foto)`,
      description: preset.description,
      primaryColor: preset.recommendedPrimary,
      secondaryColor: preset.recommendedSecondary,
      accentGlow: `${preset.recommendedPrimary}44`,
      bgType: "photo",
      bgImageUrl: preset.imageUrl,
      bgOverlayOpacity: preset.defaultOverlayOpacity,
      bgBlur: 2,
      bgGradientLight: `linear-gradient(135deg, rgba(248, 250, 252, ${preset.defaultOverlayOpacity}) 0%, rgba(241, 245, 249, ${preset.defaultOverlayOpacity}) 50%, rgba(255, 255, 255, 0.92) 100%)`,
      bgGradientDark: `linear-gradient(135deg, rgba(15, 23, 42, 0.90) 0%, rgba(11, 19, 43, 0.92) 50%, rgba(2, 6, 23, 0.95) 100%)`,
      cardStyle: "glass",
      ambientGlowColor: `${preset.recommendedSecondary}25`,
      sidebarTone: "glass",
      updatedAt: Date.now()
    };
    await handleApplyTheme(photoTheme);
  };

  // Upload Photo File Handler (with automatic client-side compression for high performance)
  const handlePhotoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      notifySimpanError("Pilihlah file foto yang valid (JPG, PNG, atau WebP).");
      return;
    }

    setIsProcessingUpload(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const maxW = 1600;
          const maxH = 1000;
          let width = img.width;
          let height = img.height;
          if (width > maxW || height > maxH) {
            if (width / height > maxW / maxH) {
              height = Math.round((height * maxW) / width);
              width = maxW;
            } else {
              width = Math.round((width * maxH) / height);
              height = maxH;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
            setCustomPhotoUrl(compressedDataUrl);
            const cleanFileName = file.name.replace(/\.[^/.]+$/, "");
            setCustomPhotoName(cleanFileName ? `Foto ${cleanFileName}` : "Foto Latar Sekolah");
            notifySimpanSuccess("Foto berhasil dimuat! Anda dapat mengatur aksen warna dan transparansi sebelum menerapkan.");
          }
        } catch (err) {
          console.error("Gagal kompresi foto:", err);
          setCustomPhotoUrl(event.target?.result as string);
        } finally {
          setIsProcessingUpload(false);
        }
      };
      img.onerror = () => {
        setIsProcessingUpload(false);
        notifySimpanError("Gagal membaca file foto.");
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Save & Apply Custom Photo Theme
  const handleApplyCustomPhoto = async () => {
    if (!customPhotoUrl.trim()) {
      notifySimpanError("Silakan upload foto dari perangkat atau masukkan URL gambar foto.");
      return;
    }

    const photoTheme: UserThemeConfig = {
      id: `photo-custom-${Date.now()}`,
      name: customPhotoName.trim() || "Foto Wallpaper Kustom",
      description: "Latar belakang foto pilihan pengguna dengan proteksi keterbacaan teks dan harmoni warna estetis.",
      primaryColor: customPhotoPrimary,
      secondaryColor: customPhotoSecondary,
      accentGlow: `${customPhotoPrimary}44`,
      bgType: "photo",
      bgImageUrl: customPhotoUrl.trim(),
      bgOverlayOpacity: customOverlayOpacity,
      bgBlur: customBgBlur,
      bgGradientLight: `linear-gradient(135deg, rgba(248, 250, 252, ${customOverlayOpacity}) 0%, rgba(241, 245, 249, ${customOverlayOpacity}) 50%, rgba(255, 255, 255, ${Math.min(0.96, customOverlayOpacity + 0.04)}) 100%)`,
      bgGradientDark: `linear-gradient(135deg, rgba(15, 23, 42, ${Math.min(0.96, customOverlayOpacity + 0.04)}) 0%, rgba(11, 19, 43, ${customOverlayOpacity}) 50%, rgba(2, 6, 23, 0.96) 100%)`,
      cardStyle: "glass",
      ambientGlowColor: `${customPhotoSecondary}28`,
      sidebarTone: "glass",
      updatedAt: Date.now()
    };

    await handleApplyTheme(photoTheme);
  };

  // AI Theme Generator Handler
  const handleGenerateAiTheme = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiPrompt.trim()) {
      notifySimpanError("Tuliskan instruksi atau pilih salah satu inspirasi prompt tema AI!");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/theme/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          stylePreference: aiStyle
        })
      });

      const json = await res.json();
      if (!res.ok || json.status !== "success" || !json.data) {
        throw new Error(json.message || "Gagal merancang tema dengan AI.");
      }

      const generatedTheme: UserThemeConfig = json.data;
      await handleApplyTheme(generatedTheme);
      notifySimpanSuccess(`✨ Tema AI "${generatedTheme.name}" berhasil diciptakan dan terpasang di akun Anda!`);
    } catch (err: any) {
      console.error(err);
      notifySimpanError(err?.message || "Gagal membuat tema AI. Coba gunakan deskripsi lain.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Save Manual Custom Theme
  const handleSaveManualTheme = async () => {
    const manualTheme: UserThemeConfig = {
      id: `custom-manual-${Date.now()}`,
      name: customName.trim() || "Warna Kustom Pengguna",
      description: "Tema warna kombinasi mandiri pilihan pengguna.",
      primaryColor: customPrimary,
      secondaryColor: customSecondary,
      accentGlow: `${customPrimary}40`,
      bgType: customBgType,
      bgGradientLight: `linear-gradient(135deg, ${customPrimary}12 0%, #ffffff 40%, ${customSecondary}18 100%)`,
      bgGradientDark: `radial-gradient(ellipse at top, ${customPrimary}44 0%, #0f172a 55%, #020617 100%)`,
      cardStyle: "glass",
      ambientGlowColor: `${customSecondary}25`,
      sidebarTone: "glass",
      updatedAt: Date.now()
    };

    await handleApplyTheme(manualTheme);
  };

  const filteredWallpapers = photoCategoryFilter === "semua"
    ? PHOTO_WALLPAPER_PRESETS
    : PHOTO_WALLPAPER_PRESETS.filter(p => p.category === photoCategoryFilter);

  return (
    <div className="space-y-6">
      {/* Top Hero Banner */}
      <div 
        className="rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-2xl border border-white/20 transition-all duration-500"
        style={{
          background: isDarkMode ? selectedTheme.bgGradientDark : selectedTheme.bgGradientLight,
          color: isDarkMode ? "#f8fafc" : "#0f172a"
        }}
      >
        {/* If theme has background image, show subtle blurred teaser in hero */}
        {selectedTheme.bgImageUrl && (
          <div 
            className="absolute inset-0 bg-cover bg-center pointer-events-none opacity-20 filter blur-xs"
            style={{ backgroundImage: `url('${selectedTheme.bgImageUrl}')` }}
          />
        )}

        <div 
          className="absolute right-0 top-0 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-35"
          style={{ background: selectedTheme.primaryColor }}
        />
        
        <div className="relative z-10 space-y-4 max-w-3xl">
          <div 
            className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-black shadow-sm"
            style={{
              background: selectedTheme.primaryColor,
              color: "#ffffff"
            }}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Kustomisasi Background & Warna Tema Akun</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-snug">
            Background Foto Estetik & <span style={{ color: selectedTheme.primaryColor }}>Harmoni Warna Tema</span>
          </h2>

          <p className="text-xs sm:text-sm leading-relaxed opacity-90">
            Hadirkan nuansa visual yang memukau seperti di foto dengan <strong>latar belakang foto beresolusi tinggi</strong>, aksen warna serasi, dan <strong>lapisan proteksi keterbacaan teks (text readability overlay)</strong> sehingga semua angka, tabel, dan tulisan tetap sangat jernih, tajam, dan mudah dibaca!
          </p>

          {/* Account Indicator & Mode Toggle */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold shadow-xs">
              <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Akun Aktif: <strong>{accountLabel}</strong></span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase font-black">
                {currentUser?.role || (isAdmin ? "Admin" : "Guru")}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold shadow-xs hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              {isDarkMode ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-amber-400" />
                  <span>Mode Gelap (Dark)</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>Mode Terang (Light)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto custom-scrollbar select-none">
        <button
          type="button"
          onClick={() => setActiveTab("wallpaper")}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === "wallpaper"
              ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-[1.02]"
              : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>📸 Foto Wallpaper Edukasi HD ({PHOTO_WALLPAPER_PRESETS.length})</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-white font-black">
            Baru
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("custom-photo")}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === "custom-photo"
              ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20 scale-[1.02]"
              : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          <Upload className="w-4 h-4 text-emerald-400" />
          <span>🖼️ Upload / URL Foto Sendiri</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("preset")}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === "preset"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20 scale-[1.02]"
              : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Koleksi Semua Tema ({PRESET_THEMES.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ai")}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === "ai"
              ? "bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md shadow-amber-500/20 scale-[1.02]"
              : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>✨ Studio Tema AI</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("manual")}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === "manual"
              ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-[1.02]"
              : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Atur Warna Mandiri</span>
        </button>
      </div>

      {/* TAB 1: GALERI FOTO WALLPAPER EDUKASI HD */}
      {activeTab === "wallpaper" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/90 dark:bg-slate-850/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Camera className="w-4 h-4 text-blue-600" />
                Pilihan Foto Wallpaper Edukasi HD
              </h3>
              <p className="text-xs text-slate-500">
                Pilih foto pemandangan sekolah, perpustakaan, alam asri, atau arsitektur modern. Warna aksen dan proteksi teks langsung menyesuaikan otomatis!
              </p>
            </div>

            {/* Filter Category Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "semua", label: "Semua Foto" },
                { id: "sekolah", label: "Sekolah & Perpustakaan" },
                { id: "alam", label: "Alam & Fajar" },
                { id: "modern", label: "Arsitektur Modern" },
                { id: "abstrak", label: "Galaksi Kosmik" }
              ].map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPhotoCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    photoCategoryFilter === cat.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Grid Cards of HD Photo Wallpapers */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredWallpapers.map((preset) => {
              const isActive = currentTheme.bgImageUrl === preset.imageUrl;
              return (
                <div
                  key={preset.id}
                  onClick={() => handleApplyPresetWallpaper(preset)}
                  className={`rounded-3xl border-2 transition-all cursor-pointer flex flex-col justify-between overflow-hidden group relative bg-white dark:bg-slate-900 ${
                    isActive
                      ? "border-blue-600 dark:border-blue-400 shadow-xl ring-4 ring-blue-500/20 scale-[1.01]"
                      : "border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-lg"
                  }`}
                >
                  {/* Image Cover Preview */}
                  <div className="relative h-44 w-full overflow-hidden bg-slate-950">
                    <img 
                      src={preset.previewThumbnail} 
                      alt={preset.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />

                    {/* Gradient Overlay Preview */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

                    {/* Active Badge */}
                    {isActive ? (
                      <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold flex items-center space-x-1 shadow-lg animate-pulse">
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Background Aktif</span>
                      </div>
                    ) : (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/70 backdrop-blur-md text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                        Klik untuk Memasang
                      </div>
                    )}

                    {/* Category Pill */}
                    <div className="absolute bottom-3 left-3 flex items-center space-x-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-900 dark:text-white text-[10px] font-black uppercase tracking-wider">
                        {preset.category}
                      </span>
                    </div>
                  </div>

                  {/* Body Description & Color Swatches */}
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {preset.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {preset.description}
                      </p>
                    </div>

                    {/* Color Palette Harmonization Bar */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                        <span>Warna Aksen Harmonis:</span>
                        <span className="flex items-center space-x-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: preset.recommendedPrimary }} />
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: preset.recommendedSecondary }} />
                        </span>
                      </div>

                      {/* Readability Assurance Pill */}
                      <div className="flex items-center space-x-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800/50">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Proteksi Keterbacaan Teks {Math.round(preset.defaultOverlayOpacity * 100)}%</span>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="pt-1">
                      <button
                        type="button"
                        disabled={isSaving && isActive}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyPresetWallpaper(preset);
                        }}
                        className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 transition shadow-xs cursor-pointer ${
                          isActive
                            ? "bg-emerald-600 text-white"
                            : "bg-blue-600 hover:bg-blue-700 text-white"
                        }`}
                      >
                        {isActive ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Terpasang di Akun Anda</span>
                          </>
                        ) : (
                          <>
                            <Camera className="w-3.5 h-3.5" />
                            <span>Pasang Foto Ini Sebagai Background</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD / URL FOTO SENDIRI */}
      {activeTab === "custom-photo" && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-2 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-extrabold px-3 py-1 rounded-full text-xs uppercase tracking-wider">
              <Upload className="w-3.5 h-3.5" />
              <span>Gunakan Foto Pribadi / Foto Sekolah</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              Pasang Foto Sekolah Sendiri sebagai Latar Belakang Aplikasi
            </h3>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Anda dapat mengunggah foto gedung <strong>SDN 1 Sinarancang</strong>, foto kegiatan belajar, atau foto pemandangan indah dari komputer / HP Anda. Sistem akan menyesuaikan overlay agar semua tulisan tetap mudah dan nyaman dibaca!
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Form Controls (Left Column) */}
            <div className="lg:col-span-7 space-y-5">
              {/* File Upload Button & URL Input */}
              <div className="space-y-3">
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Sumber Foto Latar Belakang:
                </label>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="file"
                    ref={photoInputRef}
                    accept="image/*"
                    onChange={handlePhotoFileUpload}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={isProcessingUpload}
                    className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 shadow-md transition cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isProcessingUpload ? "Memproses Foto..." : "Pilih File Foto dari HP / Komputer"}</span>
                  </button>

                  {customPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setCustomPhotoUrl("")}
                      className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-red-50 hover:text-red-600 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                      title="Hapus foto saat ini"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Or Paste URL */}
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-400 font-bold">Atau masukkan link / URL gambar web:</span>
                  <input
                    type="url"
                    value={customPhotoUrl.startsWith("data:") ? "Foto dari perangkat lokal terunggah" : customPhotoUrl}
                    onChange={(e) => setCustomPhotoUrl(e.target.value)}
                    placeholder="https://contoh-domain.com/foto-sekolah.jpg"
                    disabled={customPhotoUrl.startsWith("data:")}
                    className="w-full px-3.5 py-2 text-xs font-mono border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Name input */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Nama Label Tema Foto:
                </label>
                <input
                  type="text"
                  value={customPhotoName}
                  onChange={(e) => setCustomPhotoName(e.target.value)}
                  placeholder="Misal: Foto Lapangan SDN 1 Sinarancang"
                  className="w-full px-3.5 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Readability Overlay Opacity Slider */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Tingkat Keterbacaan Teks (Proteksi Kontras Overlay):</span>
                  </label>
                  <span className="text-xs font-black text-blue-600 dark:text-blue-400">
                    {Math.round(customOverlayOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.65"
                  max="0.95"
                  step="0.01"
                  value={customOverlayOpacity}
                  onChange={(e) => setCustomOverlayOpacity(parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                  <span>65% (Foto Lebih Terlihat)</span>
                  <span className="text-emerald-600">85% (Rekomendasi Seimbang)</span>
                  <span>95% (Teks Sangat Pekat)</span>
                </div>
              </div>

              {/* Blur Level Slider */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-indigo-600" />
                    <span>Efek Kelembutan Latar (Backdrop Blur):</span>
                  </label>
                  <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                    {customBgBlur} px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="1"
                  value={customBgBlur}
                  onChange={(e) => setCustomBgBlur(parseInt(e.target.value, 10))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                  <span>0 px (Tajam Asli)</span>
                  <span className="text-indigo-600">2 px (Lembut Elegan)</span>
                  <span>10 px (Bokeh Halus)</span>
                </div>
              </div>

              {/* Accent Color Choosers */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Pilihan Warna Aksen Tombol & Sorotan:
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "Biru Edukasi", primary: "#2563eb", secondary: "#10b981" },
                    { label: "Hijau Zamrud", primary: "#059669", secondary: "#34d399" },
                    { label: "Emas Amber", primary: "#d97706", secondary: "#b45309" },
                    { label: "Senja Oranye", primary: "#ea580c", secondary: "#f59e0b" },
                    { label: "Biru Karibia", primary: "#0284c7", secondary: "#06b6d4" },
                    { label: "Ungu Galaksi", primary: "#7c3aed", secondary: "#ec4899" },
                    { label: "Merah Delima", primary: "#e11d48", secondary: "#fb7185" }
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setCustomPhotoPrimary(preset.primary);
                        setCustomPhotoSecondary(preset.secondary);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 border transition cursor-pointer ${
                        customPhotoPrimary === preset.primary
                          ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white shadow-xs"
                          : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ background: preset.primary }} />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleApplyCustomPhoto}
                  disabled={isSaving || !customPhotoUrl}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-sm flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/25 active:scale-98 transition cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>Pasang Foto Ini Sebagai Background Akun Saya</span>
                </button>
              </div>
            </div>

            {/* Live Interactive Readability Simulator Box (Right Column) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-black text-slate-700 dark:text-slate-300">
                <span>Pratinjau Keterbacaan Teks Nyata:</span>
                <span className="text-emerald-600">Dijamin 100% Terbaca Jelas</span>
              </div>

              {/* Simulated Card over the chosen Photo */}
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-700 min-h-[360px] flex flex-col justify-between p-5">
                {/* Photo Underneath */}
                {customPhotoUrl ? (
                  <div 
                    className="absolute inset-0 bg-cover bg-center pointer-events-none"
                    style={{
                      backgroundImage: `url('${customPhotoUrl}')`,
                      filter: customBgBlur ? `blur(${customBgBlur}px)` : undefined,
                      transform: customBgBlur ? "scale(1.05)" : undefined,
                    }}
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-xs text-slate-400">
                    Belum ada foto yang dipilih
                  </div>
                )}

                {/* Readability Overlay on Top of Photo */}
                <div 
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: isDarkMode
                      ? `linear-gradient(135deg, rgba(15, 23, 42, ${customOverlayOpacity}) 0%, rgba(11, 19, 43, ${customOverlayOpacity}) 50%, rgba(2, 6, 23, 0.96) 100%)`
                      : `linear-gradient(135deg, rgba(248, 250, 252, ${customOverlayOpacity}) 0%, rgba(241, 245, 249, ${customOverlayOpacity}) 50%, rgba(255, 255, 255, 0.94) 100%)`
                  }}
                />

                {/* Foreground Card Elements */}
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span 
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-black text-white shadow-xs"
                      style={{ background: customPhotoPrimary }}
                    >
                      SDN 1 Sinarancang
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      Tahun Ajaran 2026/2027
                    </span>
                  </div>

                  <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-md space-y-2">
                    <h5 className="text-sm font-black text-slate-900 dark:text-white">
                      Buku Kas Makan Bergizi Gratis (MBG)
                    </h5>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                      Simulasi tulisan: Seluruh teks pada tabel, form nilai, kuitansi, dan agenda harian tetap terlihat dengan sangat jelas, tajam, dan tidak terganggu gambar.
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-slate-400">Saldo Kas:</span>
                      <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                        +Rp 12.500.000
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 pt-3">
                  <button
                    type="button"
                    className="w-full py-2.5 rounded-xl text-xs font-bold text-white shadow-md flex items-center justify-center space-x-1"
                    style={{ background: customPhotoPrimary }}
                  >
                    <span>Tombol Aksi Terlihat Jelas</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: KOLEKSI SEMUA TEMA (PRESETS) */}
      {activeTab === "preset" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Palette className="w-4 h-4 text-blue-600" />
                Semua Koleksi Tema & Warna
              </h3>
              <p className="text-xs text-slate-500">
                Pilih tema di bawah ini untuk langsung mengubah nuansa warna dan latar belakang akun Anda.
              </p>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              Tema aktif saat ini: <strong className="text-blue-600 dark:text-blue-400">{currentTheme.name}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PRESET_THEMES.map((theme) => {
              const isActive = currentTheme.id === theme.id;
              return (
                <div
                  key={theme.id}
                  onClick={() => handleApplyTheme(theme)}
                  className={`rounded-2xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between space-y-4 relative overflow-hidden group ${
                    isActive
                      ? "border-blue-600 dark:border-blue-400 shadow-lg ring-2 ring-blue-500/20 scale-[1.01]"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md"
                  }`}
                  style={{
                    background: isDarkMode ? theme.bgGradientDark : theme.bgGradientLight
                  }}
                >
                  {/* Photo Preview Teaser if present */}
                  {theme.bgImageUrl && (
                    <div 
                      className="absolute inset-0 bg-cover bg-center pointer-events-none opacity-20 filter blur-xs"
                      style={{ backgroundImage: `url('${theme.bgImageUrl}')` }}
                    />
                  )}

                  {/* Ambient Light Circle */}
                  <div
                    className="absolute -right-10 -bottom-10 w-32 h-32 rounded-full blur-2xl pointer-events-none opacity-40 group-hover:scale-125 transition-transform"
                    style={{ background: theme.primaryColor }}
                  />

                  <div className="relative z-10 space-y-3">
                    {/* Header Card */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-xs font-bold"
                          style={{ background: theme.primaryColor }}
                        >
                          {theme.bgType === "photo" ? <ImageIcon className="w-4 h-4" /> : <Palette className="w-4 h-4" />}
                        </div>
                        <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                          {theme.name}
                        </h4>
                      </div>

                      {isActive ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-600 text-white flex items-center space-x-1 shadow-sm shrink-0">
                          <Check className="w-3 h-3" />
                          <span>Aktif</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 group-hover:text-blue-600 font-bold shrink-0">
                          Pilih
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed font-medium">
                      {theme.description}
                    </p>

                    {/* Color Swatch Preview Bar */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                        Palet Warna & Gradasi:
                      </span>
                      <div className="h-6 rounded-xl overflow-hidden flex border border-slate-200 dark:border-slate-700 shadow-inner">
                        <div className="flex-1" style={{ background: theme.primaryColor }} title="Warna Utama" />
                        <div className="flex-1" style={{ background: theme.secondaryColor }} title="Warna Aksen" />
                        <div 
                          className="flex-[2]" 
                          style={{ background: isDarkMode ? theme.bgGradientDark : theme.bgGradientLight }} 
                          title="Latar Belakang"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card Button */}
                  <div className="relative z-10 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs">
                    <span className="text-[10px] text-slate-500 font-semibold">
                      Tipe: {theme.bgType === "photo" ? "Foto Wallpaper" : "Gradasi Halus"}
                    </span>
                    <button
                      type="button"
                      disabled={isSaving && isActive}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApplyTheme(theme);
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center space-x-1 transition shadow-xs cursor-pointer ${
                        isActive
                          ? "bg-emerald-600 text-white"
                          : "bg-white/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-700"
                      }`}
                    >
                      {isActive ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Terpasang</span>
                        </>
                      ) : (
                        <span>Terapkan</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: STUDIO DESAIN TEMA AI */}
      {activeTab === "ai" && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black px-3 py-1 rounded-full text-xs uppercase tracking-wider shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Studio Tema AI & Smart Color Theorist</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              Rancang Tema & Background Kustom dengan Kecerdasan Buatan (AI)
            </h3>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Ketikkan suasana, warna favorit, konsep estetika, atau nuansa yang Anda inginkan. Model AI akan menganalisis harmoni warna dan menyusun gradasi background spektakuler khusus untuk Anda.
            </p>
          </div>

          <form onSubmit={handleGenerateAiTheme} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Instruksi Tema Anda:
              </label>
              <textarea
                rows={3}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Misal: Buatkan tema pemandangan fajar keemasan nusantara berpadu dengan aksen biru safir resmi yang ceria dan menyejukkan..."
                className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">Gaya:</span>
                <select
                  value={aiStyle}
                  onChange={(e) => setAiStyle(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
                >
                  <option value="vibrant">Sangat Ceria & Hidup (Vibrant)</option>
                  <option value="pastel">Pastel Halus Ramah Anak</option>
                  <option value="minimalist">Minimalis Elegan Modern</option>
                  <option value="techno">Techno Glowing & Futuristik</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isGenerating || !aiPrompt.trim()}
                className="ml-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-md shadow-amber-500/25 active:scale-95 transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>AI Sedang Merancang Tema...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Ciptakan Tema AI Sekarang</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Prompt Presets / Inspiration */}
          <div className="space-y-3 pt-2">
            <span className="text-xs font-black text-slate-500 uppercase tracking-wider block">
              Inspirasi Prompt Cepat:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {AI_THEME_PROMPT_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAiPrompt(preset.prompt)}
                  className="p-3 text-left rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-amber-400 hover:shadow-xs transition text-xs space-y-1 cursor-pointer group"
                >
                  <div className="flex items-center space-x-1.5 font-bold text-slate-900 dark:text-white group-hover:text-amber-600">
                    <span>{preset.icon}</span>
                    <span>{preset.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">
                    {preset.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ATUR WARNA MANDIRI */}
      {activeTab === "manual" && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-blue-600" />
              Atur Warna Utama & Latar Belakang Sendiri
            </h3>
            <p className="text-xs text-slate-500">
              Pilih warna utama, warna sekunder, dan tipe efek gradasi latar belakang sesuai selera personal Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Form Inputs */}
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                  Nama Tema Kustom:
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Misal: Warna Kesukaan Guru Budi"
                  className="w-full px-3.5 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                    Warna Utama (Tombol & Sorotan):
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={customPrimary}
                      onChange={(e) => setCustomPrimary(e.target.value)}
                      className="w-10 h-10 rounded-xl cursor-pointer border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={customPrimary}
                      onChange={(e) => setCustomPrimary(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                    Warna Sekunder (Aksen & Glow):
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={customSecondary}
                      onChange={(e) => setCustomSecondary(e.target.value)}
                      className="w-10 h-10 rounded-xl cursor-pointer border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={customSecondary}
                      onChange={(e) => setCustomSecondary(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 uppercase"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                  Model Efek Gradasi Latar Belakang:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "aurora", label: "Aurora Glowing" },
                    { id: "gradient", label: "Gradasi Halus Linear" },
                    { id: "mesh", label: "Mesh Radiant Tropis" },
                    { id: "cyber", label: "Cyber Neon Glow" }
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCustomBgType(m.id as any)}
                      className={`p-2.5 rounded-xl text-xs font-bold text-left transition cursor-pointer border ${
                        customBgType === m.id
                          ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300"
                          : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSaveManualTheme}
                  disabled={isSaving}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md cursor-pointer transition"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan & Terapkan Warna Ini ke Akun Saya</span>
                </button>
              </div>
            </div>

            {/* Live Interactive Preview Box */}
            <div className="p-6 rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center space-y-4">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Pratinjau Tampilan & Komponen:
              </span>

              <div
                className="w-full rounded-2xl p-5 shadow-lg space-y-3 border transition-all"
                style={{
                  background: isDarkMode
                    ? `radial-gradient(ellipse at top, ${customPrimary}44 0%, #0f172a 55%, #020617 100%)`
                    : `linear-gradient(135deg, ${customPrimary}15 0%, #ffffff 45%, ${customSecondary}20 100%)`,
                  borderColor: customPrimary
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black" style={{ color: customPrimary }}>
                    {customName || "Pratinjau Tema"}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-xs"
                    style={{ background: customPrimary }}
                  >
                    Komponen Aktif
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                  Latar belakang halaman Anda akan menggunakan perpaduan dinamis dari warna yang Anda pilih.
                </p>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-white shadow-xs"
                    style={{ background: customPrimary }}
                  >
                    Tombol Utama
                  </button>
                  <button
                    type="button"
                    className="px-3 py-1.5 rounded-xl text-xs font-bold"
                    style={{
                      background: `${customSecondary}25`,
                      color: customSecondary,
                      border: `1px solid ${customSecondary}50`
                    }}
                  >
                    Tombol Sekunder
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
