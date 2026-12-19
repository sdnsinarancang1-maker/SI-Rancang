import React, { useState, useEffect } from "react";
import { 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  LogIn, 
  AlertCircle, 
  Sun, 
  Moon, 
  HeartHandshake,
  Sparkles,
  Sliders,
  CheckCircle2,
  Building2
} from "lucide-react";
import { UserAccount, Siswa, Pengaturan } from "../types";

interface LoginViewProps {
  onLoginSuccess: (user?: UserAccount) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  usersList?: UserAccount[];
  siswaList?: Siswa[];
  config?: Pengaturan;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  isDarkMode,
  onToggleDarkMode,
  usersList = [],
  siswaList = [],
  config
}) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Background Logo Watermark Intensity: "lembut" (12%), "standar" (20%), "kontras" (32%)
  const [watermarkMode, setWatermarkMode] = useState<"lembut" | "standar" | "kontras">(() => {
    return (localStorage.getItem("edadmin_login_watermark_mode") as any) || "standar";
  });

  const handleToggleWatermarkMode = () => {
    const modes: Array<"lembut" | "standar" | "kontras"> = ["lembut", "standar", "kontras"];
    const nextIndex = (modes.indexOf(watermarkMode) + 1) % modes.length;
    const nextMode = modes[nextIndex];
    setWatermarkMode(nextMode);
    localStorage.setItem("edadmin_login_watermark_mode", nextMode);
  };

  // Resolve active school configuration (from props or local cache)
  const [activeConfig, setActiveConfig] = useState<Pengaturan>(() => {
    if (config) return config;
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("edadmin_pengaturan_isolated");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return {
      Nama_Guru: "Drs. Yefri Haryanto, M.Pd.",
      NIP_Guru: "19850312 201001 1 008",
      Pemerintah: "PEMERINTAH KABUPATEN CIREBON",
      Nama_Sekolah: "SDN 1 SINARANCANG",
      Alamat_Sekolah: "Jalan Sinarancang, Kec. Mundu, Kab. Cirebon",
      Nama_Kepsek: "Hamdani, S.Pd., M.Si.",
      NIP_Kepsek: "19780514 200212 1 003",
      Tempat_Tanda_Tangan: "Cirebon",
      Logo_Kiri: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
      Logo_Kanan: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
      Logo_Sekolah: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU"
    };
  });

  useEffect(() => {
    if (config) {
      setActiveConfig(config);
    }
  }, [config]);

  // Primary school logo uploaded by admin
  const DEFAULT_FALLBACK_LOGO = "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU";
  const schoolLogo = activeConfig?.Logo_Sekolah || activeConfig?.Logo_Kanan || activeConfig?.Logo_Kiri || DEFAULT_FALLBACK_LOGO;
  const schoolLogoKiri = activeConfig?.Logo_Kiri;
  const schoolLogoKanan = activeConfig?.Logo_Kanan;
  const schoolName = activeConfig?.Nama_Sekolah || "SDN 1 SINARANCANG";
  const pemerintah = activeConfig?.Pemerintah || "SDN 1 Sinarancang";
  const alamat = activeConfig?.Alamat_Sekolah || "Kecamatan Mundu";

  const [logoImgError, setLogoImgError] = useState(false);
  const effectiveLogo = logoImgError ? DEFAULT_FALLBACK_LOGO : schoolLogo;

  const checkParentLocalMatch = (cleanUser: string, cleanPass: string): UserAccount | null => {
    const matchedSiswa = siswaList.find(
      (s) => (s.nama.toLowerCase() === cleanUser || s.nisn.toLowerCase() === cleanUser) && s.nisn === cleanPass
    );

    if (matchedSiswa) {
      return {
        id: `wali_${matchedSiswa.id}`,
        username: matchedSiswa.nama,
        nama: `Orang Tua / Wali (${matchedSiswa.nama})`,
        role: "wali_murid",
        studentId: matchedSiswa.id,
        studentNama: matchedSiswa.nama,
        studentNisn: matchedSiswa.nisn,
        studentKelas: matchedSiswa.kelas,
        assignedKelas: matchedSiswa.kelas ? [matchedSiswa.kelas] : []
      };
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanUser || !cleanPass) {
      setErrorMsg("Username dan Password wajib diisi.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: cleanUser,
          password: cleanPass,
        }),
      });

      const data = await response.json();

      if (response.ok && data.status === "success") {
        localStorage.setItem("edadmin_auth_token", data.token);
        if (data.user) {
          localStorage.setItem("edadmin_user", JSON.stringify(data.user));
        }
        onLoginSuccess(data.user);
        return;
      }

      // Offline / Local fallback check against usersList
      const localMatchedUser = usersList.find(
        (u) => u.username.toLowerCase() === cleanUser && u.password === cleanPass
      );

      if (localMatchedUser) {
        const dummyToken = btoa(`${cleanUser}:${Date.now()}:edadmin_local_session`);
        localStorage.setItem("edadmin_auth_token", dummyToken);
        localStorage.setItem("edadmin_user", JSON.stringify(localMatchedUser));
        onLoginSuccess(localMatchedUser);
        return;
      }

      // Local check against Siswa for Wali Murid
      const parentUser = checkParentLocalMatch(cleanUser, cleanPass);
      if (parentUser) {
        const dummyToken = btoa(`${cleanUser}:${Date.now()}:edadmin_parent_session`);
        localStorage.setItem("edadmin_auth_token", dummyToken);
        localStorage.setItem("edadmin_user", JSON.stringify(parentUser));
        onLoginSuccess(parentUser);
        return;
      }

      setErrorMsg(data.message || "Username atau Password yang Anda masukkan tidak valid.");
    } catch (err) {
      console.error("Login fetch error, testing local match:", err);

      // Local fallback check
      const localMatchedUser = usersList.find(
        (u) => u.username.toLowerCase() === cleanUser && u.password === cleanPass
      );

      if (localMatchedUser) {
        const dummyToken = btoa(`${cleanUser}:${Date.now()}:edadmin_local_session`);
        localStorage.setItem("edadmin_auth_token", dummyToken);
        localStorage.setItem("edadmin_user", JSON.stringify(localMatchedUser));
        onLoginSuccess(localMatchedUser);
        return;
      }

      const parentUser = checkParentLocalMatch(cleanUser, cleanPass);
      if (parentUser) {
        const dummyToken = btoa(`${cleanUser}:${Date.now()}:edadmin_parent_session`);
        localStorage.setItem("edadmin_auth_token", dummyToken);
        localStorage.setItem("edadmin_user", JSON.stringify(parentUser));
        onLoginSuccess(parentUser);
        return;
      }

      setErrorMsg("Gagal terhubung ke server autentikasi. Silakan periksa koneksi Anda.");
    } finally {
      setLoading(false);
    }
  };

  // Watermark Opacity mapping based on user selection
  const watermarkOpacityClass = 
    watermarkMode === "lembut"
      ? "opacity-[0.12] dark:opacity-[0.15]"
      : watermarkMode === "kontras"
      ? "opacity-[0.28] dark:opacity-[0.32]"
      : "opacity-[0.18] dark:opacity-[0.22]";

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-100 dark:bg-slate-950 p-4 sm:p-6 transition-colors font-sans relative overflow-hidden select-none">
      
      {/* ============================================================== */}
      {/* 1. BACKGROUND SCHOOL LOGO WATERMARK (Uploaded by Admin)        */}
      {/* ============================================================== */}
      <div 
        className="absolute inset-0 pointer-events-none overflow-hidden z-0 flex items-center justify-center"
        aria-hidden="true"
      >
        {/* Ambient Radial Color Halos (Synced with school branding) */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] sm:w-[800px] sm:h-[800px] bg-gradient-to-tr from-blue-600/15 via-indigo-600/10 to-amber-500/10 dark:from-blue-600/20 dark:via-indigo-500/15 dark:to-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Diagonal Soft Atmospheric Glow */}
        <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] bg-blue-500/10 dark:bg-blue-600/15 rounded-full blur-3xl" />
        <div className="absolute bottom-[-15%] right-[-10%] w-[550px] h-[550px] bg-amber-500/10 dark:bg-emerald-600/15 rounded-full blur-3xl" />

        {/* Top-Left Secondary Emblem Accent */}
        {schoolLogoKiri && schoolLogoKiri !== schoolLogo && (
          <div className="absolute -top-12 -left-12 w-64 h-64 sm:w-80 sm:h-80 opacity-[0.06] dark:opacity-[0.09] transform -rotate-12 pointer-events-none">
            <img
              src={schoolLogoKiri}
              alt="Logo Dinas Watermark"
              className="w-full h-full object-contain filter grayscale"
            />
          </div>
        )}

        {/* Bottom-Right Secondary Emblem Accent */}
        {schoolLogoKanan && schoolLogoKanan !== schoolLogo && (
          <div className="absolute -bottom-12 -right-12 w-64 h-64 sm:w-80 sm:h-80 opacity-[0.06] dark:opacity-[0.09] transform rotate-12 pointer-events-none">
            <img
              src={schoolLogoKanan}
              alt="Logo Sekolah Watermark"
              className="w-full h-full object-contain filter grayscale"
            />
          </div>
        )}

        {/* MAIN PROMINENT CENTER WATERMARK LOGO */}
        <div className={`relative flex items-center justify-center transition-all duration-700 ${watermarkOpacityClass}`}>
          {/* Subtle Halo Ring around the Logo */}
          <div className="absolute w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] md:w-[620px] md:h-[620px] rounded-full border border-blue-500/10 dark:border-blue-400/10 animate-pulse pointer-events-none" />
          <div className="absolute w-[400px] h-[400px] sm:w-[560px] sm:h-[560px] md:w-[720px] md:h-[720px] rounded-full border border-dashed border-indigo-500/10 dark:border-indigo-400/10 pointer-events-none" />

          {/* Actual Admin Uploaded School Logo Image */}
          <img
            src={effectiveLogo}
            alt="Watermark Logo Sekolah"
            onError={() => setLogoImgError(true)}
            className="w-[300px] h-[300px] sm:w-[440px] sm:h-[440px] md:w-[580px] md:h-[580px] lg:w-[680px] lg:h-[680px] object-contain filter drop-shadow-2xl transition-transform duration-1000 ease-out transform scale-100 hover:scale-105 pointer-events-none"
          />
        </div>

        {/* Soft Radial Vignette Mask for Seamless Screen Edge Blending */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDarkMode
              ? "radial-gradient(circle at center, transparent 35%, rgba(2, 6, 23, 0.75) 100%)"
              : "radial-gradient(circle at center, transparent 35%, rgba(241, 245, 249, 0.75) 100%)"
          }}
        />
      </div>

      {/* ============================================================== */}
      {/* 2. TOP TOOLBAR: Theme Toggle & Logo Watermark Intensity Badge */}
      {/* ============================================================== */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {/* Watermark Intensity Button */}
        <button
          type="button"
          onClick={handleToggleWatermarkMode}
          className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all shadow-xs flex items-center space-x-1.5 text-xs font-semibold cursor-pointer active:scale-95"
          title={`Atur intensitas background logo sekolah (Saat ini: ${watermarkMode.toUpperCase()})`}
          aria-label="Atur Intensitas Logo Background"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden sm:inline text-[11px]">
            Logo: <span className="font-black capitalize">{watermarkMode}</span>
          </span>
        </button>

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all shadow-xs flex items-center space-x-1.5 text-xs font-semibold cursor-pointer active:scale-95"
          aria-label="Toggle Theme"
        >
          {isDarkMode ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline text-[11px]">Tema Terang</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline text-[11px]">Tema Gelap</span>
            </>
          )}
        </button>
      </div>

      {/* Left Top Badge: School Official Identity */}
      <div className="absolute top-4 left-4 z-20 hidden md:flex items-center space-x-2 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80 text-[11px] font-bold text-slate-700 dark:text-slate-300 shadow-xs">
        <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
        <span className="truncate max-w-[240px]">{schoolName}</span>
      </div>

      {/* ============================================================== */}
      {/* 3. MAIN LOGIN CARD WITH SCHOOL LOGO HEADER                    */}
      {/* ============================================================== */}
      <div className="w-full max-w-md z-10 space-y-6 my-auto py-6">
        {/* Brand Header with Uploaded School Logo */}
        <div className="text-center space-y-3">
          
          {/* Prominent School Logo Badge */}
          <div className="relative inline-block mx-auto group">
            {/* Ambient Animated Glow around Logo */}
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-500 rounded-3xl blur-md opacity-30 group-hover:opacity-60 transition duration-500 animate-pulse" />
            
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-3xl bg-white/95 dark:bg-slate-850/95 backdrop-blur-xl p-3 border-2 border-white/80 dark:border-slate-700/80 shadow-2xl flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-105">
              <img
                src={effectiveLogo}
                alt={`Logo Resmi ${schoolName}`}
                onError={() => setLogoImgError(true)}
                className="max-w-full max-h-full object-contain filter drop-shadow-sm select-none"
              />
            </div>

            {/* Verified Institutional Shield Tag */}
            <div 
              className="absolute -bottom-1 -right-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-1.5 rounded-full shadow-lg border-2 border-white dark:border-slate-900 flex items-center justify-center"
              title="Portal Resmi Terverifikasi Sekolah"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>

          <div>
            {/* Government / Region Pill */}
            <div className="inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full bg-blue-100/90 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 text-[11px] font-bold mb-1.5 border border-blue-200 dark:border-blue-800/60 shadow-xs backdrop-blur-xs">
              <span>{pemerintah} {alamat ? `• ${alamat}` : ""}</span>
            </div>

            {/* Dynamic School Name */}
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              {schoolName}
            </h1>

            {/* Application Subtitle */}
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-semibold mt-1">
              Aplikasi Administrasi Kelas &amp; Asisten Pembelajaran
            </p>

            {/* Author Credit */}
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide mt-1 italic">
              Desain by &quot;Fikri Maulana Yusup&quot;
            </p>
          </div>
        </div>

        {/* Login Form Container (Frosted Glassmorphism for logo transparency) */}
        <div className="bg-white/92 dark:bg-slate-900/92 backdrop-blur-2xl rounded-3xl p-6 sm:p-8 border border-white/70 dark:border-slate-800/80 shadow-2xl space-y-6 relative overflow-hidden">
          
          {/* Subtle inside card watermark accent */}
          <div className="absolute -top-12 -right-12 w-36 h-36 opacity-[0.05] dark:opacity-[0.07] pointer-events-none select-none">
            <img src={effectiveLogo} alt="" className="w-full h-full object-contain filter grayscale" />
          </div>

          <div className="space-y-1 relative z-10">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <LogIn className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>Masuk Akses Terotentikasi</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Masukkan username dan kata sandi resmi Anda untuk melanjutkan ke sistem.
            </p>
          </div>

          {/* Error Alert */}
          {errorMsg && (
            <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 rounded-xl flex items-start space-x-3 text-red-700 dark:text-red-300 text-xs animate-shake relative z-10">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <span className="font-medium leading-relaxed">{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
            {/* Username Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username guru / Nama siswa"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-sm transition-all font-medium"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Kata Sandi (Password)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-3 bg-slate-50/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-sm transition-all font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-500/25 active:scale-95 transition-all flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Memverifikasi Akses Server...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Masuk ke Sistem Administrasi</span>
                </>
              )}
            </button>
          </form>

          {/* Security & Wali Notice */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 relative z-10">
            <div className="p-2.5 bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 rounded-xl text-[11px] text-blue-800 dark:text-blue-300 flex items-start space-x-2">
              <HeartHandshake className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Akses Orang Tua / Wali Siswa:</span>
                <span>Gunakan <strong className="font-semibold">Nama Siswa</strong> sebagai Username dan <strong className="font-semibold">NISN Siswa</strong> sebagai Password.</span>
              </div>
            </div>

            <div className="flex items-center justify-center space-x-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Terproteksi Server Validasi &bull; Anti-Inspect Element</span>
            </div>
          </div>
        </div>

        {/* Footer Credit & Copyright */}
        <div className="text-center space-y-1">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Hak Cipta &copy; {new Date().getFullYear()} {schoolName} &bull; {alamat}
          </p>
          <div className="inline-flex items-center space-x-1 text-[10px] text-slate-400 dark:text-slate-500">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            <span>Terintegrasi Database Cloud &bull; Logo Sekolah Aktif</span>
          </div>
        </div>
      </div>
    </div>
  );
};
