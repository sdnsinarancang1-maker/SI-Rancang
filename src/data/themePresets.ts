import { UserThemeConfig } from "../types";

export interface PhotoWallpaperPreset {
  id: string;
  title: string;
  category: "sekolah" | "alam" | "modern" | "abstrak";
  description: string;
  imageUrl: string;
  previewThumbnail: string;
  recommendedPrimary: string;
  recommendedSecondary: string;
  recommendedThemeName: string;
  defaultOverlayOpacity: number;
}

export const PHOTO_WALLPAPER_PRESETS: PhotoWallpaperPreset[] = [
  {
    id: "wall-school-campus",
    title: "Gedung Sekolah Modern & Lapangan Hijau",
    category: "sekolah",
    description: "Arsitektur sekolah bersih dan asri dengan pepohonan hijau segar serta cahaya pagi ramah edukasi.",
    imageUrl: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=1920&q=80",
    previewThumbnail: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=480&q=70",
    recommendedPrimary: "#2563eb", // blue-600
    recommendedSecondary: "#10b981", // emerald-500
    recommendedThemeName: "Gedung Sekolah & Kampus Hijau",
    defaultOverlayOpacity: 0.85
  },
  {
    id: "wall-library-warm",
    title: "Perpustakaan Akademik & Buku Estetik",
    category: "sekolah",
    description: "Ruang baca perpustakaan hangat dan elegan dengan rak buku tersusun rapi penuh inspirasi belajar.",
    imageUrl: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1920&q=80",
    previewThumbnail: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=480&q=70",
    recommendedPrimary: "#d97706", // amber-600
    recommendedSecondary: "#b45309", // amber-700
    recommendedThemeName: "Perpustakaan Akademik & Buku Estetik",
    defaultOverlayOpacity: 0.86
  },
  {
    id: "wall-sunrise-horizon",
    title: "Langit Fajar & Mentari Harapan Pagi",
    category: "alam",
    description: "Gradasi fajar keemasan yang menumbuhkan semangat baru mengawali aktivitas belajar mengajar.",
    imageUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80",
    previewThumbnail: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=480&q=70",
    recommendedPrimary: "#ea580c", // orange-600
    recommendedSecondary: "#f59e0b", // amber-500
    recommendedThemeName: "Langit Fajar & Mentari Pagi",
    defaultOverlayOpacity: 0.86
  },
  {
    id: "wall-tropical-garden",
    title: "Taman Tropis Edukasi Segar & Rindang",
    category: "alam",
    description: "Daun tropis hijau menenangkan dengan tetesan embun yang menyejukkan mata dan meningkatkan fokus.",
    imageUrl: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=1920&q=80",
    previewThumbnail: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=480&q=70",
    recommendedPrimary: "#059669", // emerald-600
    recommendedSecondary: "#34d399", // emerald-400
    recommendedThemeName: "Taman Tropis Edukasi Rindang",
    defaultOverlayOpacity: 0.85
  },
  {
    id: "wall-modern-architecture",
    title: "Arsitektur Digital & Geometris Biru",
    category: "modern",
    description: "Gedung modern futuristik dengan panel kaca transparan dan bayangan biru minimalis profesional.",
    imageUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=80",
    previewThumbnail: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=480&q=70",
    recommendedPrimary: "#0284c7", // sky-600
    recommendedSecondary: "#06b6d4", // cyan-500
    recommendedThemeName: "Arsitektur Digital Modern",
    defaultOverlayOpacity: 0.86
  },
  {
    id: "wall-aurora-night",
    title: "Galaksi Kosmik & Aurora Bintang Malam",
    category: "abstrak",
    description: "Pemandangan magis nebula kosmik berbintang biru keunguan dengan pancaran cahaya aurora menawan.",
    imageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1920&q=80",
    previewThumbnail: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=480&q=70",
    recommendedPrimary: "#7c3aed", // violet-600
    recommendedSecondary: "#ec4899", // pink-500
    recommendedThemeName: "Galaksi Kosmik & Aurora Bintang",
    defaultOverlayOpacity: 0.88
  }
];

export const DEFAULT_THEME: UserThemeConfig = {
  id: "theme-photo-school-campus",
  name: "Gedung Sekolah & Kampus Hijau (Foto)",
  description: "Latar belakang foto gedung sekolah modern & pepohonan hijau asri dengan proteksi kontras agar seluruh tulisan tetap sangat jernih dan nyaman dibaca.",
  primaryColor: "#2563eb", // blue-600
  secondaryColor: "#10b981", // emerald-500
  accentGlow: "rgba(37, 99, 235, 0.28)",
  bgType: "photo",
  bgImageUrl: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=1920&q=80",
  bgOverlayOpacity: 0.85,
  bgBlur: 2,
  bgGradientLight: "linear-gradient(135deg, rgba(248, 250, 252, 0.88) 0%, rgba(239, 246, 255, 0.88) 50%, rgba(241, 245, 249, 0.92) 100%)",
  bgGradientDark: "linear-gradient(135deg, rgba(15, 23, 42, 0.90) 0%, rgba(11, 19, 43, 0.92) 50%, rgba(2, 6, 23, 0.95) 100%)",
  cardStyle: "glass",
  ambientGlowColor: "rgba(37, 99, 235, 0.15)",
  sidebarTone: "glass"
};

export const PRESET_THEMES: UserThemeConfig[] = [
  DEFAULT_THEME,
  {
    id: "theme-photo-library",
    name: "Perpustakaan Akademik & Buku (Foto)",
    description: "Nuansa ruang baca hangat bertabur buku dan ornamen kayu mahoni dengan aksen keemasan ramah mata.",
    primaryColor: "#d97706",
    secondaryColor: "#b45309",
    accentGlow: "rgba(217, 119, 6, 0.3)",
    bgType: "photo",
    bgImageUrl: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1920&q=80",
    bgOverlayOpacity: 0.86,
    bgBlur: 2,
    bgGradientLight: "linear-gradient(135deg, rgba(255, 251, 235, 0.88) 0%, rgba(254, 243, 199, 0.88) 50%, rgba(255, 247, 237, 0.92) 100%)",
    bgGradientDark: "radial-gradient(ellipse at top, rgba(69, 26, 3, 0.92) 0%, rgba(41, 21, 0, 0.92) 50%, rgba(10, 6, 0, 0.96) 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(217, 119, 6, 0.18)",
    sidebarTone: "glass"
  },
  {
    id: "theme-photo-sunrise",
    name: "Langit Fajar & Mentari Pagi (Foto)",
    description: "Cahaya mentari fajar keemasan membangkitkan inspirasi baru dalam mendidik putra-putri bangsa.",
    primaryColor: "#ea580c",
    secondaryColor: "#f59e0b",
    accentGlow: "rgba(234, 88, 12, 0.3)",
    bgType: "photo",
    bgImageUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80",
    bgOverlayOpacity: 0.86,
    bgBlur: 2,
    bgGradientLight: "linear-gradient(135deg, rgba(255, 247, 237, 0.88) 0%, rgba(254, 243, 199, 0.88) 50%, rgba(255, 228, 230, 0.92) 100%)",
    bgGradientDark: "radial-gradient(circle at top right, rgba(124, 45, 18, 0.92) 0%, rgba(69, 26, 3, 0.92) 50%, rgba(12, 10, 9, 0.96) 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(234, 88, 12, 0.2)",
    sidebarTone: "glass"
  },
  {
    id: "theme-photo-garden",
    name: "Taman Tropis Rindang & Asri (Foto)",
    description: "Kesegaran dedaunan tropis hijau dan embun pagi yang menyejukkan pandangan sepanjang hari.",
    primaryColor: "#059669",
    secondaryColor: "#34d399",
    accentGlow: "rgba(5, 150, 105, 0.3)",
    bgType: "photo",
    bgImageUrl: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=1920&q=80",
    bgOverlayOpacity: 0.85,
    bgBlur: 2,
    bgGradientLight: "linear-gradient(135deg, rgba(236, 253, 245, 0.88) 0%, rgba(230, 255, 250, 0.88) 50%, rgba(240, 253, 244, 0.92) 100%)",
    bgGradientDark: "radial-gradient(ellipse at top left, rgba(6, 78, 59, 0.92) 0%, rgba(2, 44, 34, 0.92) 50%, rgba(5, 12, 10, 0.96) 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(5, 150, 105, 0.18)",
    sidebarTone: "glass"
  },
  {
    id: "theme-photo-modern-arch",
    name: "Arsitektur Digital & Geometris (Foto)",
    description: "Struktur modern berkarakter biru safir dan cyan dengan garis simetris elegan nan profesional.",
    primaryColor: "#0284c7",
    secondaryColor: "#06b6d4",
    accentGlow: "rgba(2, 132, 199, 0.3)",
    bgType: "photo",
    bgImageUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=80",
    bgOverlayOpacity: 0.86,
    bgBlur: 2,
    bgGradientLight: "linear-gradient(135deg, rgba(224, 242, 254, 0.88) 0%, rgba(236, 254, 255, 0.88) 50%, rgba(240, 253, 250, 0.92) 100%)",
    bgGradientDark: "radial-gradient(ellipse at center, rgba(12, 74, 110, 0.92) 0%, rgba(7, 89, 133, 0.92) 50%, rgba(2, 6, 23, 0.96) 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(2, 132, 199, 0.2)",
    sidebarTone: "glass"
  },
  {
    id: "theme-photo-cosmos",
    name: "Galaksi Kosmik & Aurora (Foto)",
    description: "Keajaiban antariksa nebula kosmik dan kilauan bintang malam penuh daya tarik imajinatif.",
    primaryColor: "#7c3aed",
    secondaryColor: "#ec4899",
    accentGlow: "rgba(124, 58, 237, 0.3)",
    bgType: "photo",
    bgImageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1920&q=80",
    bgOverlayOpacity: 0.88,
    bgBlur: 2,
    bgGradientLight: "linear-gradient(135deg, rgba(250, 245, 255, 0.88) 0%, rgba(243, 232, 255, 0.88) 50%, rgba(252, 231, 243, 0.92) 100%)",
    bgGradientDark: "radial-gradient(ellipse at top, rgba(59, 7, 100, 0.92) 0%, rgba(30, 27, 75, 0.92) 50%, rgba(3, 7, 18, 0.96) 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(124, 58, 237, 0.22)",
    sidebarTone: "glass"
  },
  {
    id: "theme-default-blue",
    name: "EduAdmin Klasik (Gradasi Minimalis)",
    description: "Tampilan biru profesional resmi standar pendidikan nasional.",
    primaryColor: "#2563eb", // blue-600
    secondaryColor: "#38bdf8", // sky-400
    accentGlow: "rgba(37, 99, 235, 0.25)",
    bgType: "minimal",
    bgGradientLight: "linear-gradient(135deg, #f8fafc 0%, #eff6ff 50%, #f1f5f9 100%)",
    bgGradientDark: "linear-gradient(135deg, #0f172a 0%, #0b132b 50%, #020617 100%)",
    cardStyle: "solid",
    ambientGlowColor: "rgba(37, 99, 235, 0.12)",
    sidebarTone: "dark"
  },
  {
    id: "theme-emerald-oasis",
    name: "Emerald Oasis (Hutan Tropis)",
    description: "Nuansa hijau zamrud & toska segar, menyejukkan mata dan meningkatkan fokus belajar.",
    primaryColor: "#059669", // emerald-600
    secondaryColor: "#10b981", // emerald-500
    accentGlow: "rgba(5, 150, 105, 0.35)",
    bgType: "aurora",
    bgGradientLight: "linear-gradient(135deg, #ecfdf5 0%, #e6fffa 35%, #f0fdf4 70%, #fefce8 100%)",
    bgGradientDark: "radial-gradient(ellipse at top left, #064e3b 0%, #022c22 40%, #091e17 75%, #050c0a 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(16, 185, 129, 0.2)",
    sidebarTone: "glass"
  },
  {
    id: "theme-cosmic-aurora",
    name: "Cosmic Aurora (Galaksi Indigo)",
    description: "Gradasi ungu nebula & violet elektrik magis, penuh imajinasi dan inspirasi kreatif.",
    primaryColor: "#7c3aed", // violet-600
    secondaryColor: "#ec4899", // pink-500
    accentGlow: "rgba(124, 58, 237, 0.35)",
    bgType: "aurora",
    bgGradientLight: "linear-gradient(135deg, #faf5ff 0%, #f3e8ff 35%, #fce7f3 70%, #eff6ff 100%)",
    bgGradientDark: "radial-gradient(ellipse at top, #3b0764 0%, #1e1b4b 45%, #0f0a28 75%, #030712 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(168, 85, 247, 0.25)",
    sidebarTone: "glass"
  },
  {
    id: "theme-sunset-sunkissed",
    name: "Sunset Senja (Oranye & Emas)",
    description: "Gradasi hangat mentari terbenam dan emas ceria nusantara yang bersemangat.",
    primaryColor: "#ea580c", // orange-600
    secondaryColor: "#f59e0b", // amber-500
    accentGlow: "rgba(234, 88, 12, 0.35)",
    bgType: "gradient",
    bgGradientLight: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 35%, #fef3c7 70%, #ffe4e6 100%)",
    bgGradientDark: "radial-gradient(circle at top right, #7c2d12 0%, #451a03 40%, #1c0f08 75%, #0c0a09 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(249, 115, 22, 0.22)",
    sidebarTone: "glass"
  },
  {
    id: "theme-oceanic-sapphire",
    name: "Oceanic Sapphire (Biru Karibia)",
    description: "Kedalaman samudra tropis dengan cyan cerah dan safir jernih berenergi positif.",
    primaryColor: "#0284c7", // sky-600
    secondaryColor: "#06b6d4", // cyan-500
    accentGlow: "rgba(2, 132, 199, 0.35)",
    bgType: "mesh",
    bgGradientLight: "linear-gradient(135deg, #e0f2fe 0%, #e0f7fa 40%, #ecfeff 70%, #f0fdfa 100%)",
    bgGradientDark: "radial-gradient(ellipse at center, #0c4a6e 0%, #075985 30%, #082f49 60%, #020617 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(6, 182, 212, 0.22)",
    sidebarTone: "glass"
  },
  {
    id: "theme-sakura-blossom",
    name: "Sakura Blossom (Merah Muda Pastel)",
    description: "Pesona kelopak sakura lembut dengan sentuhan lilac elegan yang menenangkan.",
    primaryColor: "#db2777", // pink-600
    secondaryColor: "#c084fc", // purple-400
    accentGlow: "rgba(219, 39, 119, 0.35)",
    bgType: "gradient",
    bgGradientLight: "linear-gradient(135deg, #fdf2f8 0%, #fce7f3 40%, #fae8ff 75%, #fff1f2 100%)",
    bgGradientDark: "radial-gradient(ellipse at top left, #500724 0%, #3b0764 40%, #1a0826 70%, #09090b 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(244, 114, 182, 0.2)",
    sidebarTone: "glass"
  },
  {
    id: "theme-cyber-neon",
    name: "Cyber Neon Glow (Lime & Ultra Violet)",
    description: "Perpaduan kontras tinggi hijau lime neon dan ungu techno yang berani & dinamis.",
    primaryColor: "#65a30d", // lime-600
    secondaryColor: "#a855f7", // purple-500
    accentGlow: "rgba(101, 163, 13, 0.4)",
    bgType: "cyber",
    bgGradientLight: "linear-gradient(135deg, #f7fee7 0%, #ecfccb 35%, #faf5ff 70%, #f0fdf4 100%)",
    bgGradientDark: "radial-gradient(circle at top, #14532d 0%, #1e1b4b 40%, #120924 70%, #000000 100%)",
    cardStyle: "neo",
    ambientGlowColor: "rgba(132, 204, 22, 0.25)",
    sidebarTone: "dark"
  },
  {
    id: "theme-royal-amber",
    name: "Royal Golden Amber (Emas Kemewahan)",
    description: "Kemewahan emas murni dan tembaga hangat berwibawa khas aristokrat akademik.",
    primaryColor: "#d97706", // amber-600
    secondaryColor: "#b45309", // amber-700
    accentGlow: "rgba(217, 119, 6, 0.35)",
    bgType: "gradient",
    bgGradientLight: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 40%, #ffedd5 75%, #fff7ed 100%)",
    bgGradientDark: "radial-gradient(ellipse at top, #451a03 0%, #291500 45%, #180d02 75%, #0a0600 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(245, 158, 11, 0.22)",
    sidebarTone: "glass"
  },
  {
    id: "theme-warm-mocha",
    name: "Mocha Velvet (Kopi & Karamel Hangat)",
    description: "Kombinasi nyaman kopi espresso, karamel creamy, dan kayu hangat yang bersahaja.",
    primaryColor: "#854d0e", // yellow-800 / brown
    secondaryColor: "#d97706", // amber-600
    accentGlow: "rgba(133, 77, 14, 0.35)",
    bgType: "gradient",
    bgGradientLight: "linear-gradient(135deg, #fefae0 0%, #faedcd 45%, #f5ebe0 75%, #edede9 100%)",
    bgGradientDark: "radial-gradient(ellipse at top, #38220f 0%, #261609 45%, #160c04 75%, #080504 100%)",
    cardStyle: "glass",
    ambientGlowColor: "rgba(217, 119, 6, 0.18)",
    sidebarTone: "dark"
  }
];

export const AI_THEME_PROMPT_PRESETS = [
  {
    title: "Galaksi Nebula Ungu Bintang",
    prompt: "Buatkan tema antariksa galaksi nebula ungu tua dengan kilauan bintang dan aksen cyan neon ceria yang magis dan memukau.",
    icon: "🌌"
  },
  {
    title: "Taman Tropis Segar Ceria",
    prompt: "Buatkan tema taman tropis ceria dengan paduan gradasi hijau mint segar, kuning lemon cerah, dan aksen biru laut ramah anak.",
    icon: "🌿"
  },
  {
    title: "Senja Aurora Pelangi",
    prompt: "Buatkan tema senja magis perpaduan magenta fuchsia, jingga oranye hangat, dan ungu lavender yang sangat hidup dan bersemangat.",
    icon: "🌅"
  },
  {
    title: "Permen Pelangi Pastel SD",
    prompt: "Buatkan tema permen pelangi pastel ceria untuk sekolah dasar dengan warna cotton candy pink, baby blue, dan vanila cerah ramah anak.",
    icon: "🍭"
  },
  {
    title: "Cyberpunk Techno Glow",
    prompt: "Buatkan tema teknologi masa depan cyberpunk dengan aksen neon lime elektrik, cyan bercahaya, dan latar belakang gelap berenergi tinggi.",
    icon: "⚡"
  },
  {
    title: "Matahari Terbit Emas Nusantara",
    prompt: "Buatkan tema keemasan fajar pagi nusantara dengan gradasi kuning emas cerah, peach lembut, dan aksen tembaga hangat berwibawa.",
    icon: "☀️"
  }
];

// Helper to resolve current user's active theme
export function getUserTheme(user?: { id?: string; themeConfig?: UserThemeConfig } | null, globalConfig?: { themeConfig?: UserThemeConfig }): UserThemeConfig {
  const userId = user?.id || "global";
  if (typeof window !== "undefined") {
    try {
      const localCached = localStorage.getItem(`edadmin_theme_${userId}`);
      if (localCached) {
        return JSON.parse(localCached);
      }
    } catch {}
  }

  if (user?.themeConfig && user.themeConfig.primaryColor) {
    return user.themeConfig;
  }

  if (globalConfig?.themeConfig && globalConfig.themeConfig.primaryColor) {
    return globalConfig.themeConfig;
  }

  return DEFAULT_THEME;
}

// Apply CSS variables and background to document
export function applyThemeToDOM(theme: UserThemeConfig, isDark: boolean) {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  root.style.setProperty("--theme-primary", theme.primaryColor);
  root.style.setProperty("--theme-secondary", theme.secondaryColor);
  root.style.setProperty("--theme-glow", theme.accentGlow || "rgba(37, 99, 235, 0.3)");
  root.style.setProperty("--theme-ambient", theme.ambientGlowColor || "rgba(37, 99, 235, 0.15)");

  const bg = isDark ? theme.bgGradientDark : theme.bgGradientLight;
  root.style.setProperty("--theme-bg", bg);
  if (theme.bgImageUrl) {
    root.style.setProperty("--theme-bg-image", `url('${theme.bgImageUrl}')`);
    root.style.setProperty("--theme-bg-overlay-opacity", String(theme.bgOverlayOpacity ?? (isDark ? 0.90 : 0.85)));
    root.style.setProperty("--theme-bg-blur", `${theme.bgBlur ?? 2}px`);
  } else {
    root.style.removeProperty("--theme-bg-image");
    root.style.removeProperty("--theme-bg-overlay-opacity");
    root.style.removeProperty("--theme-bg-blur");
  }
}
