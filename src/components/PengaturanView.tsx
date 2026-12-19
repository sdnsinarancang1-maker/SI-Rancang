import React, { useState, useEffect, useRef } from "react";
import { 
  Settings, 
  Save, 
  ShieldCheck, 
  School, 
  UserCheck, 
  Trash2, 
  ShieldAlert, 
  KeyRound, 
  Eye, 
  EyeOff, 
  Users, 
  Upload, 
  Image as ImageIcon, 
  CheckCircle2, 
  RefreshCw,
  User,
  GraduationCap,
  PenTool,
  FileCheck,
  Printer,
  ExternalLink,
  QrCode,
  Sparkles,
  Palette,
  ArrowLeftRight,
  Calendar
} from "lucide-react";
import { Pengaturan, UserAccount, UserThemeConfig } from "../types";
import { savePengaturan, saveDocument, COLLECTIONS } from "../lib/firebase";
import { notifySimpanSuccess, notifySimpanError } from "../lib/swal";
import { KelolaUserView } from "./KelolaUserView";
import { ThemeSettingsView } from "./ThemeSettingsView";
import { DEFAULT_THEME } from "../data/themePresets";
import { getResolvedTitimangsa } from "../lib/titimangsaHelper";

interface PengaturanViewProps {
  config: Pengaturan;
  onNavigateToReset?: () => void;
  currentUser?: UserAccount | null;
  onUpdateCurrentUser?: (user: UserAccount) => void;
  usersList?: UserAccount[];
  availableKelasList?: string[];
  initialSubTab?: "profil" | "ttd_cap" | "users" | "tema";
  onNavigateToCetakKartu?: () => void;
  currentTheme?: UserThemeConfig;
  onUpdateTheme?: (theme: UserThemeConfig) => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  config,
  onNavigateToReset,
  currentUser,
  onUpdateCurrentUser,
  usersList = [],
  availableKelasList = [],
  initialSubTab,
  onNavigateToCetakKartu,
  currentTheme,
  onUpdateTheme,
  isDarkMode = false,
  onToggleDarkMode
}) => {
  const [activeSubTab, setActiveSubTab] = useState<"profil" | "ttd_cap" | "users" | "tema">(initialSubTab || "profil");
  const [showPassword, setShowPassword] = useState(false);
  const [isProcessingLogo, setIsProcessingLogo] = useState(false);
  const [isProcessingLogoKiri, setIsProcessingLogoKiri] = useState(false);
  const [isProcessingLogoKanan, setIsProcessingLogoKanan] = useState(false);
  const [isProcessingTtd, setIsProcessingTtd] = useState(false);
  const [isProcessingCap, setIsProcessingCap] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoKiriInputRef = useRef<HTMLInputElement>(null);
  const logoKananInputRef = useRef<HTMLInputElement>(null);
  const ttdInputRef = useRef<HTMLInputElement>(null);
  const capInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = !currentUser || currentUser.role === "admin";
  const isGuru = currentUser?.role === "guru";

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // State for Admin Global Settings
  const [form, setForm] = useState<Pengaturan>({
    Nama_Guru: "",
    NIP_Guru: "",
    Pemerintah: "PEMERINTAH PROVINSI",
    Nama_Sekolah: "",
    Alamat_Sekolah: "",
    Nama_Kepsek: "",
    NIP_Kepsek: "",
    Tempat_Tanda_Tangan: "",
    Logo_Kiri: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
    Logo_Kanan: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
    Logo_Sekolah: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
    Ttd_Kepsek: "",
    Cap_Sekolah: "",
    Kota: "",
    NPSN: "",
    username: "www.yefriharyanto.id",
    password: "123456",
    Titimangsa_Tempat: config?.Titimangsa_Tempat || config?.Tempat_Tanda_Tangan || "Cirebon",
    Titimangsa_Opsi: config?.Titimangsa_Opsi || "otomatis",
    Titimangsa_Tanggal_Manual: config?.Titimangsa_Tanggal_Manual || ""
  });

  // State for Teacher Personal Profile
  const [teacherForm, setTeacherForm] = useState({
    nama: currentUser?.nama || "",
    nip: currentUser?.nip || "",
    newPassword: "",
    username: currentUser?.username || ""
  });

  useEffect(() => {
    if (config) {
      setForm((prev) => ({
        Nama_Guru: config.Nama_Guru ?? prev.Nama_Guru,
        NIP_Guru: config.NIP_Guru ?? prev.NIP_Guru,
        Pemerintah: config.Pemerintah ?? prev.Pemerintah,
        Nama_Sekolah: config.Nama_Sekolah ?? prev.Nama_Sekolah,
        Alamat_Sekolah: config.Alamat_Sekolah ?? prev.Alamat_Sekolah,
        Nama_Kepsek: config.Nama_Kepsek ?? prev.Nama_Kepsek,
        NIP_Kepsek: config.NIP_Kepsek ?? prev.NIP_Kepsek,
        Tempat_Tanda_Tangan: config.Tempat_Tanda_Tangan ?? prev.Tempat_Tanda_Tangan,
        Logo_Kiri: config.Logo_Kiri !== undefined ? config.Logo_Kiri : prev.Logo_Kiri,
        Logo_Kanan: config.Logo_Kanan !== undefined ? config.Logo_Kanan : prev.Logo_Kanan,
        Logo_Sekolah: config.Logo_Sekolah !== undefined ? config.Logo_Sekolah : (config.Logo_Kanan || config.Logo_Kiri || prev.Logo_Sekolah),
        Ttd_Kepsek: config.Ttd_Kepsek !== undefined ? config.Ttd_Kepsek : prev.Ttd_Kepsek,
        Cap_Sekolah: config.Cap_Sekolah !== undefined ? config.Cap_Sekolah : prev.Cap_Sekolah,
        Kota: config.Kota ?? prev.Kota,
        NPSN: config.NPSN ?? prev.NPSN,
        username: config.username ?? prev.username,
        password: config.password ?? prev.password,
        Titimangsa_Tempat: config.Titimangsa_Tempat ?? config.Tempat_Tanda_Tangan ?? prev.Titimangsa_Tempat,
        Titimangsa_Opsi: config.Titimangsa_Opsi ?? prev.Titimangsa_Opsi,
        Titimangsa_Tanggal_Manual: config.Titimangsa_Tanggal_Manual ?? prev.Titimangsa_Tanggal_Manual
      }));
    }
  }, [config]);

  useEffect(() => {
    if (currentUser) {
      setTeacherForm((prev) => ({
        ...prev,
        nama: currentUser.nama || "",
        nip: currentUser.nip || "",
        username: currentUser.username || ""
      }));
    }
  }, [currentUser]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const handleTeacherChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setTeacherForm((prev) => ({ ...prev, [id]: value }));
  };

  // Universal image processor helper (compresses to maxDim 320px)
  const compressImageToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) {
        reject(new Error("File bukan format gambar yang didukung."));
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        reject(new Error("Ukuran file gambar maksimal 8MB."));
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (!dataUrl) {
          reject(new Error("Gagal membaca file gambar."));
          return;
        }
        if (file.type === "image/svg+xml") {
          resolve(dataUrl);
          return;
        }
        const img = new window.Image();
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            const maxDim = 320;
            let width = img.width;
            let height = img.height;
            if (width > height) {
              if (width > maxDim) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              }
            } else {
              if (height > maxDim) {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, width, height);
              ctx.drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL("image/png", 0.9));
            } else {
              resolve(dataUrl);
            }
          } catch {
            resolve(dataUrl);
          }
        };
        img.onerror = () => reject(new Error("Gagal mengurai gambar bitmap."));
        img.src = dataUrl;
      };
      reader.onerror = () => reject(new Error("Gagal membaca file."));
      reader.readAsDataURL(file);
    });
  };

  // 1. Process Logo Kiri (Pemda / Dinas / Tut Wuri Handayani)
  const processLogoKiriFile = async (file: File) => {
    setIsProcessingLogoKiri(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({
        ...prev,
        Logo_Kiri: dataUrl
      }));
      notifySimpanSuccess("Logo Sebelah Kiri berhasil dipilih! Klik 'Simpan Pengaturan' untuk menerapkan permanen.");
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal mengunggah logo kiri.");
    } finally {
      setIsProcessingLogoKiri(false);
      if (logoKiriInputRef.current) {
        logoKiriInputRef.current.value = "";
      }
    }
  };

  // 2. Process Logo Kanan (Sekolah / Madrasah / Yayasan / Tut Wuri)
  const processLogoKananFile = async (file: File) => {
    setIsProcessingLogoKanan(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({
        ...prev,
        Logo_Kanan: dataUrl
      }));
      notifySimpanSuccess("Logo Sebelah Kanan berhasil dipilih! Klik 'Simpan Pengaturan' untuk menerapkan permanen.");
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal mengunggah logo kanan.");
    } finally {
      setIsProcessingLogoKanan(false);
      if (logoKananInputRef.current) {
        logoKananInputRef.current.value = "";
      }
    }
  };

  const handleDropLogoKiri = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processLogoKiriFile(file);
    }
  };

  const handleDropLogoKanan = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processLogoKananFile(file);
    }
  };

  const [isSavingLogoOnly, setIsSavingLogoOnly] = useState(false);

  const handleSwapLogos = () => {
    setForm((prev) => ({
      ...prev,
      Logo_Kiri: prev.Logo_Kanan,
      Logo_Kanan: prev.Logo_Kiri
    }));
    notifySimpanSuccess("Posisi Logo Kiri dan Logo Kanan berhasil ditukar! Klik 'Simpan Logo' untuk menerapkan.");
  };

  // Preset Logos Collection for quick 1-click selection
  const LOGO_PRESETS = [
    {
      name: "Tut Wuri Handayani (Kemendikbud)",
      short: "Tut Wuri",
      url: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU"
    },
    {
      name: "Kementerian Agama (Kemenag RI)",
      short: "Kemenag",
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Logo_Kementerian_Agama.png/480px-Logo_Kementerian_Agama.png"
    },
    {
      name: "Logo Sekolah Dasar (SD)",
      short: "Logo SD",
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Logo_Sekolah_Dasar.png/480px-Logo_Sekolah_Dasar.png"
    },
    {
      name: "Garuda Pancasila RI",
      short: "Garuda",
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/National_emblem_of_Indonesia_Garuda_Pancasila.svg/440px-National_emblem_of_Indonesia_Garuda_Pancasila.svg.png"
    }
  ];

  const handleSelectPresetLogo = (target: "kiri" | "kanan", url: string, name: string) => {
    if (target === "kiri") {
      setForm((prev) => ({ ...prev, Logo_Kiri: url }));
      notifySimpanSuccess(`Logo Kiri diubah ke ${name}. Klik 'Simpan Logo' untuk menerapkan.`);
    } else {
      setForm((prev) => ({ ...prev, Logo_Kanan: url }));
      notifySimpanSuccess(`Logo Kanan diubah ke ${name}. Klik 'Simpan Logo' untuk menerapkan.`);
    }
  };

  // Quick save for logos only without submitting entire form
  const handleSaveLogoOnly = async () => {
    setIsSavingLogoOnly(true);
    try {
      const payload: Partial<Pengaturan> = {
        Logo_Kiri: form.Logo_Kiri !== undefined ? form.Logo_Kiri : "",
        Logo_Kanan: form.Logo_Kanan !== undefined ? form.Logo_Kanan : "",
        Logo_Sekolah: form.Logo_Kanan || form.Logo_Kiri || form.Logo_Sekolah || ""
      };
      await savePengaturan(payload);
      notifySimpanSuccess("Logo Sebelah Kiri dan Kanan berhasil disimpan dan langsung diperbarui di kop surat!");
    } catch (err: any) {
      let message = err?.message || "Gagal menyimpan logo.";
      notifySimpanError(message);
    } finally {
      setIsSavingLogoOnly(false);
    }
  };

  // Process legacy single logo file
  const processImageFile = async (file: File) => {
    setIsProcessingLogo(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({
        ...prev,
        Logo_Sekolah: dataUrl,
        Logo_Kiri: dataUrl,
        Logo_Kanan: dataUrl
      }));
      notifySimpanSuccess("Logo sekolah berhasil diunggah! Klik 'Simpan Pengaturan' untuk menerapkan.");
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal mengunggah logo.");
    } finally {
      setIsProcessingLogo(false);
    }
  };

  const handleLogoUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleDropLogo = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleRemoveLogo = () => {
    const defaultLogo = "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU";
    setForm((prev) => ({
      ...prev,
      Logo_Sekolah: defaultLogo,
      Logo_Kiri: defaultLogo,
      Logo_Kanan: defaultLogo
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemoveLogoKiri = () => {
    setForm((prev) => ({
      ...prev,
      Logo_Kiri: ""
    }));
    if (logoKiriInputRef.current) {
      logoKiriInputRef.current.value = "";
    }
    notifySimpanSuccess("Logo sebelah kiri dikosongkan.");
  };

  const handleRemoveLogoKanan = () => {
    setForm((prev) => ({
      ...prev,
      Logo_Kanan: ""
    }));
    if (logoKananInputRef.current) {
      logoKananInputRef.current.value = "";
    }
    notifySimpanSuccess("Logo sebelah kanan dikosongkan.");
  };

  const processTtdFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      notifySimpanError("Harap pilih file gambar tanda tangan (PNG transparan disarankan, JPG, WebP, SVG).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      notifySimpanError("Ukuran file tanda tangan maksimal 8MB.");
      return;
    }
    setIsProcessingTtd(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) {
        setIsProcessingTtd(false);
        return;
      }
      if (file.type === "image/svg+xml") {
        setForm((prev) => ({ ...prev, Ttd_Kepsek: dataUrl }));
        setIsProcessingTtd(false);
        notifySimpanSuccess("Tanda tangan Kepala Sekolah berhasil dimuat! Klik 'Simpan Pengaturan' untuk menerapkan.");
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const maxDim = 320;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL("image/png", 0.9);
            setForm((prev) => ({ ...prev, Ttd_Kepsek: compressed }));
            notifySimpanSuccess("Tanda tangan Kepala Sekolah berhasil diunggah! Klik 'Simpan Pengaturan' untuk menerapkan.");
          }
        } catch (err) {
          setForm((prev) => ({ ...prev, Ttd_Kepsek: dataUrl }));
        } finally {
          setIsProcessingTtd(false);
        }
      };
      img.onerror = () => {
        setIsProcessingTtd(false);
        notifySimpanError("Gagal membaca file tanda tangan.");
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      setIsProcessingTtd(false);
      notifySimpanError("Gagal membaca file tanda tangan.");
    };
    reader.readAsDataURL(file);
  };

  const handleTtdUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processTtdFile(file);
    }
  };

  const handleDropTtd = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processTtdFile(file);
    }
  };

  const handleRemoveTtd = () => {
    setForm((prev) => ({ ...prev, Ttd_Kepsek: "" }));
    if (ttdInputRef.current) {
      ttdInputRef.current.value = "";
    }
  };

  const processCapFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      notifySimpanError("Harap pilih file gambar cap stempel (PNG transparan disarankan, JPG, WebP, SVG).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      notifySimpanError("Ukuran file cap stempel maksimal 8MB.");
      return;
    }
    setIsProcessingCap(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) {
        setIsProcessingCap(false);
        return;
      }
      if (file.type === "image/svg+xml") {
        setForm((prev) => ({ ...prev, Cap_Sekolah: dataUrl }));
        setIsProcessingCap(false);
        notifySimpanSuccess("Cap stempel sekolah berhasil dimuat! Klik 'Simpan Pengaturan' untuk menerapkan.");
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const maxDim = 320;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL("image/png", 0.9);
            setForm((prev) => ({ ...prev, Cap_Sekolah: compressed }));
            notifySimpanSuccess("Cap stempel sekolah berhasil diunggah! Klik 'Simpan Pengaturan' untuk menerapkan.");
          }
        } catch (err) {
          setForm((prev) => ({ ...prev, Cap_Sekolah: dataUrl }));
        } finally {
          setIsProcessingCap(false);
        }
      };
      img.onerror = () => {
        setIsProcessingCap(false);
        notifySimpanError("Gagal membaca file cap stempel.");
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      setIsProcessingCap(false);
      notifySimpanError("Gagal membaca file cap stempel.");
    };
    reader.readAsDataURL(file);
  };

  const handleCapUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processCapFile(file);
    }
  };

  const handleDropCap = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processCapFile(file);
    }
  };

  const handleRemoveCap = () => {
    setForm((prev) => ({ ...prev, Cap_Sekolah: "" }));
    if (capInputRef.current) {
      capInputRef.current.value = "";
    }
  };

  // Admin: Submit Global Settings
  const handleSubmitAdmin = async (e?: React.FormEvent) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    try {
      const payload: Pengaturan = {
        ...form,
        Logo_Kiri: form.Logo_Kiri || "",
        Logo_Kanan: form.Logo_Kanan || "",
        Logo_Sekolah: form.Logo_Kanan || form.Logo_Kiri || form.Logo_Sekolah || "",
        Ttd_Kepsek: form.Ttd_Kepsek || "",
        Cap_Sekolah: form.Cap_Sekolah || ""
      };
      await savePengaturan(payload);
      notifySimpanSuccess("Pengaturan profil sekolah, logo kiri & kanan, tanda tangan & cap berhasil disimpan ke Firebase!");
    } catch (err: any) {
      let message = err?.message || "Gagal menyimpan pengaturan.";
      try {
        const parsed = JSON.parse(message);
        if (parsed && parsed.error) message = parsed.error;
      } catch {}

      if (typeof window !== "undefined" && localStorage.getItem("edadmin_pengaturan_isolated")) {
        notifySimpanSuccess("Pengaturan tersimpan ke penyimpanan lokal (Mode Offline/Cadangan)!");
      } else {
        notifySimpanError(message);
      }
    }
  };

  // Guru: Submit Personal Teacher Profile
  const handleSubmitGuru = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!teacherForm.nama.trim()) {
      notifySimpanError("Nama Guru Lengkap tidak boleh kosong!");
      return;
    }

    try {
      const updatedUser: UserAccount = {
        ...currentUser,
        nama: teacherForm.nama.trim(),
        nip: teacherForm.nip.trim() || "-",
        ...(teacherForm.newPassword.trim() ? { password: teacherForm.newPassword.trim() } : {}),
        updatedAt: Date.now()
      };

      // 1. Save to Firebase USERS collection
      await saveDocument(COLLECTIONS.USERS, currentUser.id, updatedUser);

      // 2. Update local storage session
      localStorage.setItem("edadmin_user", JSON.stringify(updatedUser));

      // 3. Notify parent app to update state
      if (onUpdateCurrentUser) {
        onUpdateCurrentUser(updatedUser);
      }

      setTeacherForm((prev) => ({ ...prev, newPassword: "" }));
      notifySimpanSuccess("Profil guru berhasil diperbarui! Nama Anda otomatis tersinkronkan ke seluruh laporan cetak dan administrasi kelas.");
    } catch (err: any) {
      let message = err?.message || "Gagal memperbarui profil guru.";
      try {
        const parsed = JSON.parse(message);
        if (parsed && parsed.error) message = parsed.error;
      } catch {}
      notifySimpanError(message);
    }
  };

  // Active School Logo Display
  const currentLogo = form.Logo_Sekolah || form.Logo_Kiri || form.Logo_Kanan;

  return (
    <div className="space-y-6">
      {/* Admin / Teacher Sub-Tabs Toggle */}
      {isAdmin ? (
        <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto custom-scrollbar">
          <button
            type="button"
            onClick={() => setActiveSubTab("profil")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === "profil"
                ? "bg-blue-600 text-white shadow-md"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Profil Sekolah & Logo Kop</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("ttd_cap")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === "ttd_cap"
                ? "bg-indigo-600 text-white shadow-md"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <PenTool className="w-4 h-4" />
            <span>Upload TTD & Cap Sekolah</span>
            {(form.Ttd_Kepsek || form.Cap_Sekolah) ? (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black">
                Aktif
              </span>
            ) : (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                Baru
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("users")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === "users"
                ? "bg-blue-600 text-white shadow-md"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Kelola User Pengguna (Guru)</span>
            {usersList.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                {usersList.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("tema")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === "tema"
                ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black shadow-md shadow-amber-500/20"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Warna Tema & Background AI</span>
            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black animate-pulse">
              AI
            </span>
          </button>
        </div>
      ) : (
        <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto custom-scrollbar">
          <button
            type="button"
            onClick={() => setActiveSubTab("profil")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === "profil"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profil Guru & Akun</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("tema")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === "tema"
                ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black shadow-md shadow-amber-500/20"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Warna Tema & Background AI</span>
            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black animate-pulse">
              AI
            </span>
          </button>
        </div>
      )}

      {/* Sub-Tab: Theme Settings View (for both Admin and Teacher) */}
      {activeSubTab === "tema" ? (
        <ThemeSettingsView
          currentUser={currentUser}
          currentTheme={currentTheme || DEFAULT_THEME}
          onUpdateTheme={onUpdateTheme || (() => {})}
          isDarkMode={Boolean(isDarkMode)}
          onToggleDarkMode={onToggleDarkMode || (() => {})}
          isAdmin={isAdmin}
        />
      ) : isAdmin && activeSubTab === "users" ? (
        <KelolaUserView usersList={usersList} availableKelasList={availableKelasList} />
      ) : isAdmin && activeSubTab === "ttd_cap" ? (
        /* DEDICATED TTD & CAP SEKOLAH VIEW */
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-5">
            <div className="space-y-1">
              <div className="inline-flex items-center space-x-2 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-extrabold px-3 py-1 rounded-full text-[11px] uppercase tracking-wider">
                <PenTool className="w-3.5 h-3.5" />
                <span>Menu Legalitas & Pengesahan Sekolah</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                Upload Tanda Tangan Kepala Sekolah & Cap / Stempel Sekolah
              </h2>
              <p className="text-xs text-slate-500 max-w-3xl">
                Tanda tangan kepala sekolah dan cap stempel resmi ini <strong>otomatis langsung tercetak</strong> pada bagian belakang Kartu Pelajar QR Code, lembar cetak Rekap Nilai, Cetak Leger Semua Mapel, dan Pusat Laporan PDF tanpa perlu dibubuhkan manual.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSubmitAdmin}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center space-x-2 shadow-md cursor-pointer transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Simpan TTD & Cap</span>
              </button>

              {onNavigateToCetakKartu && (
                <button
                  type="button"
                  onClick={onNavigateToCetakKartu}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center space-x-2 transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Uji di Cetak Kartu QR</span>
                </button>
              )}
            </div>
          </div>

          {/* Status Tracker */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 flex items-center space-x-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${form.Ttd_Kepsek ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500"}`}>
                <PenTool className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-500 block uppercase">Tanda Tangan Kepsek</span>
                <span className={`text-xs font-black truncate block ${form.Ttd_Kepsek ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600"}`}>
                  {form.Ttd_Kepsek ? "✓ Terpasang & Siap Cetak" : "⚠ Belum Diunggah"}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 flex items-center space-x-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${form.Cap_Sekolah ? "bg-blue-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500"}`}>
                <FileCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-500 block uppercase">Cap / Stempel Resmi</span>
                <span className={`text-xs font-black truncate block ${form.Cap_Sekolah ? "text-blue-600 dark:text-blue-400" : "text-amber-600"}`}>
                  {form.Cap_Sekolah ? "✓ Terpasang & Siap Cetak" : "⚠ Belum Diunggah"}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-500 block uppercase">Output Otomatis</span>
                <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 truncate block">
                  Kartu Pelajar, Leger & Laporan
                </span>
              </div>
            </div>
          </div>

          {/* Dual Upload Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* CARD 1: TTD KEPALA SEKOLAH */}
            <div className="p-5 bg-gradient-to-br from-indigo-50/40 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 rounded-2xl border-2 border-indigo-200 dark:border-indigo-800/80 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-indigo-100 dark:border-indigo-900/50 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold">
                    1
                  </div>
                  <div>
                    <h3 className="font-extrabold text-xs uppercase text-indigo-950 dark:text-indigo-300">
                      Tanda Tangan Kepala Sekolah
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      File gambar tanda tangan asli Kepala Sekolah
                    </p>
                  </div>
                </div>
                {form.Ttd_Kepsek && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold">
                    Aktif
                  </span>
                )}
              </div>

              {/* Upload Zone & Preview */}
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  {/* Checkerboard Pattern for transparent PNG */}
                  <div 
                    className="w-36 h-24 rounded-xl border border-slate-300 dark:border-slate-700 flex items-center justify-center p-2 shadow-inner shrink-0 relative overflow-hidden"
                    style={{
                      backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
                      backgroundColor: "#f8fafc",
                      backgroundSize: "8px 8px"
                    }}
                  >
                    {form.Ttd_Kepsek ? (
                      <img
                        src={form.Ttd_Kepsek}
                        alt="Tanda Tangan Kepala Sekolah"
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <div className="text-center text-slate-400 text-[10px]">
                        <PenTool className="w-6 h-6 mx-auto mb-1 opacity-40 text-indigo-500" />
                        <span>Belum ada TTD</span>
                      </div>
                    )}
                  </div>

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDropTtd}
                    className="flex-1 space-y-2"
                  >
                    <input
                      type="file"
                      ref={ttdInputRef}
                      onChange={handleTtdUploadChange}
                      accept="image/png, image/jpeg, image/webp, image/svg+xml"
                      className="hidden"
                      id="upload-ttd-input-dedicated"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isProcessingTtd}
                        onClick={() => ttdInputRef.current?.click()}
                        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
                      >
                        {isProcessingTtd ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{form.Ttd_Kepsek ? "Ganti File TTD" : "Pilih File Tanda Tangan"}</span>
                      </button>

                      {form.Ttd_Kepsek && (
                        <button
                          type="button"
                          onClick={handleRemoveTtd}
                          className="px-3 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold rounded-xl text-xs flex items-center space-x-1 transition-colors cursor-pointer border border-red-200 dark:border-red-900/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-500 leading-tight">
                      Disarankan file <strong>PNG dengan latar transparan</strong> agar tanda tangan menyatu rapi tanpa kotak putih saat dicetak.
                    </p>
                  </div>
                </div>

                {/* Direct text inputs for Kepsek & NIP */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                      Nama Kepala Sekolah & Gelar *
                    </label>
                    <input
                      type="text"
                      id="Nama_Kepsek"
                      value={form.Nama_Kepsek || ""}
                      onChange={handleChange}
                      placeholder="Drs. H. Ahmad Sudrajat, M.Pd."
                      className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                      NIP Kepala Sekolah *
                    </label>
                    <input
                      type="text"
                      id="NIP_Kepsek"
                      value={form.NIP_Kepsek || ""}
                      onChange={handleChange}
                      placeholder="19750101 200003 1 002"
                      className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* CARD 2: CAP / STEMPEL RESMI SEKOLAH */}
            <div className="p-5 bg-gradient-to-br from-blue-50/40 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 rounded-2xl border-2 border-blue-200 dark:border-blue-800/80 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-blue-100 dark:border-blue-900/50 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                    2
                  </div>
                  <div>
                    <h3 className="font-extrabold text-xs uppercase text-blue-950 dark:text-blue-300">
                      Cap / Stempel Resmi Sekolah
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Cap basah / stempel resmi sekolah (tinta biru / ungu)
                    </p>
                  </div>
                </div>
                {form.Cap_Sekolah && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 text-[10px] font-bold">
                    Aktif
                  </span>
                )}
              </div>

              {/* Upload Zone & Preview */}
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  {/* Checkerboard Pattern for transparent PNG */}
                  <div 
                    className="w-36 h-24 rounded-xl border border-slate-300 dark:border-slate-700 flex items-center justify-center p-2 shadow-inner shrink-0 relative overflow-hidden"
                    style={{
                      backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
                      backgroundColor: "#f8fafc",
                      backgroundSize: "8px 8px"
                    }}
                  >
                    {form.Cap_Sekolah ? (
                      <img
                        src={form.Cap_Sekolah}
                        alt="Cap Resmi Sekolah"
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <div className="text-center text-slate-400 text-[10px]">
                        <FileCheck className="w-6 h-6 mx-auto mb-1 opacity-40 text-blue-500" />
                        <span>Belum ada Cap</span>
                      </div>
                    )}
                  </div>

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDropCap}
                    className="flex-1 space-y-2"
                  >
                    <input
                      type="file"
                      ref={capInputRef}
                      onChange={handleCapUploadChange}
                      accept="image/png, image/jpeg, image/webp, image/svg+xml"
                      className="hidden"
                      id="upload-cap-input-dedicated"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isProcessingCap}
                        onClick={() => capInputRef.current?.click()}
                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
                      >
                        {isProcessingCap ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{form.Cap_Sekolah ? "Ganti File Cap" : "Pilih File Cap / Stempel"}</span>
                      </button>

                      {form.Cap_Sekolah && (
                        <button
                          type="button"
                          onClick={handleRemoveCap}
                          className="px-3 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold rounded-xl text-xs flex items-center space-x-1 transition-colors cursor-pointer border border-red-200 dark:border-red-900/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-500 leading-tight">
                      Gunakan file <strong>PNG transparan</strong> agar cap stempel otomatis bertumpuk realistis di sebelah tanda tangan.
                    </p>
                  </div>
                </div>

                {/* Direct text inputs for Kota & Nama Sekolah */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                      Tempat / Kota Penandatanganan *
                    </label>
                    <input
                      type="text"
                      id="Tempat_Tanda_Tangan"
                      value={form.Tempat_Tanda_Tangan || ""}
                      onChange={handleChange}
                      placeholder="Jakarta / Bandung / Padang"
                      className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                      Nama Resmi Sekolah *
                    </label>
                    <input
                      type="text"
                      id="Nama_Sekolah"
                      value={form.Nama_Sekolah || ""}
                      onChange={handleChange}
                      placeholder="SMA NEGERI 1 KOTA"
                      className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Setting Titimangsa Laporan Cetak */}
                <div className="mt-4 p-4 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <div>
                      <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200">
                        Pengaturan Titimangsa Setiap Dokumen & Laporan Cetak
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Atur tempat dan tanggal penandatanganan pada seluruh dokumen PDF & laporan yang dicetak atau diunduh.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                        Tempat Titimangsa *
                      </label>
                      <input
                        type="text"
                        value={form.Titimangsa_Tempat || form.Tempat_Tanda_Tangan || ""}
                        onChange={(e) => setForm((prev) => ({ 
                          ...prev, 
                          Titimangsa_Tempat: e.target.value,
                          Tempat_Tanda_Tangan: e.target.value 
                        }))}
                        placeholder="Contoh: Sinarancang / Cirebon"
                        className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                        Opsi Tanggal Titimangsa
                      </label>
                      <select
                        value={form.Titimangsa_Opsi || "otomatis"}
                        onChange={(e) => setForm((prev) => ({ 
                          ...prev, 
                          Titimangsa_Opsi: e.target.value as any 
                        }))}
                        className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none cursor-pointer"
                      >
                        <option value="otomatis">Otomatis (Tanggal Hari Ini / Saat Cetak)</option>
                        <option value="akhir_bulan">Otomatis Akhir Bulan Periode Laporan</option>
                        <option value="manual">Manual (Kustom Tanggal Rapor/Laporan)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                        Tanggal Manual (Jika Dipilih)
                      </label>
                      <input
                        type="date"
                        value={form.Titimangsa_Tanggal_Manual || ""}
                        onChange={(e) => setForm((prev) => ({ 
                          ...prev, 
                          Titimangsa_Tanggal_Manual: e.target.value 
                        }))}
                        disabled={form.Titimangsa_Opsi !== "manual"}
                        className={`w-full px-3 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none ${
                          form.Titimangsa_Opsi !== "manual" ? "opacity-50 cursor-not-allowed" : ""
                        }`}
                      />
                    </div>
                  </div>

                  {/* Live Titimangsa Preview Pill */}
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-blue-200 dark:border-blue-800/60 text-xs flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                      Pratinjau Hasil Titimangsa Dokumen:
                    </span>
                    <span className="font-extrabold text-blue-700 dark:text-blue-300">
                      {getResolvedTitimangsa(form).fullTitimangsa}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Real-time Live Interactive Simulation of Back of Card & Report */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Pratinjau Hasil Cetak Otomatis (Kartu Pelajar & Laporan Resmi)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Berikut tampilan presisi tanda tangan kepsek dan cap sekolah saat dicetak di kartu dan laporan.
                </p>
              </div>

              {onNavigateToCetakKartu && (
                <button
                  type="button"
                  onClick={onNavigateToCetakKartu}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Buka Menu Cetak Kartu QR</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-100 dark:bg-slate-900/70 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
              {/* Simulation 1: Back of QR Student Card */}
              <div className="flex flex-col items-center">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  1. Bagian Belakang Kartu Pelajar QR Code
                </span>
                
                <div className="w-[216px] h-[342px] bg-white text-slate-900 relative rounded-lg overflow-hidden shadow-2xl border border-slate-300 shrink-0">
                  <div className="h-[26px] bg-blue-900 text-white flex items-center justify-center">
                    <p className="text-[9px] font-bold uppercase tracking-wider">KETENTUAN & AKSES PORTAL</p>
                  </div>

                  <div className="px-3 pt-2 text-[7.5px] space-y-0.5 font-medium text-slate-800 leading-tight">
                    <p>1. Kartu resmi diterbitkan oleh pihak sekolah.</p>
                    <p>2. Wajib dibawa saat belajar, absensi & administrasi.</p>
                    <p>3. Berlaku selama siswa aktif terdaftar di sekolah.</p>
                    <p>4. Bila hilang/rusak, segera lapor ke Tata Usaha.</p>
                  </div>

                  {/* Link Utama Portal Login */}
                  <div className="mx-2.5 my-1.5 p-1.5 bg-blue-50 rounded-lg border border-blue-200 flex items-center justify-between gap-1.5 shadow-xs">
                    <div className="flex-1 min-w-0">
                      <span className="text-[7px] font-bold text-blue-900 uppercase block">
                        LINK UTAMA HALAMAN LOGIN:
                      </span>
                      <p className="text-[6.5px] font-mono text-slate-700 truncate mt-0.5">
                        {typeof window !== "undefined" ? window.location.origin : "https://edadmin.sch.id"}
                      </p>
                      <p className="text-[6px] text-slate-500">Scan QR untuk login portal</p>
                    </div>
                    <div className="w-8 h-8 p-0.5 bg-white rounded border border-blue-200 shrink-0 flex items-center justify-center">
                      <QrCode className="w-full h-full text-blue-900" />
                    </div>
                  </div>

                  {/* Pengesahan Kepala Sekolah with Stamp & Signature */}
                  <div className="px-3 text-[7.5px] text-right relative">
                    <p className="text-slate-600">{form.Tempat_Tanda_Tangan || "Kota"}, Tanggal</p>
                    <p className="font-semibold text-slate-900">Kepala Sekolah,</p>

                    <div className="h-9 relative flex items-center justify-end my-0.5">
                      {form.Cap_Sekolah && (
                        <img
                          src={form.Cap_Sekolah}
                          alt="Cap Sekolah"
                          className="absolute right-12 -top-1 w-11 h-11 object-contain opacity-90 pointer-events-none mix-blend-multiply"
                        />
                      )}
                      {form.Ttd_Kepsek ? (
                        <img
                          src={form.Ttd_Kepsek}
                          alt="TTD Kepsek"
                          className="h-9 max-w-[90px] object-contain relative z-10"
                        />
                      ) : (
                        <div className="h-6 w-16 border border-dashed border-amber-300 rounded flex items-center justify-center text-[7px] text-amber-600">
                          (TTD Belum Ada)
                        </div>
                      )}
                    </div>

                    <p className="font-bold border-b border-black pb-0.5 inline-block text-[8px]">
                      {form.Nama_Kepsek || "Nama Kepala Sekolah"}
                    </p>
                    <p className="text-[7px] text-slate-600 mt-0.5">NIP. {form.NIP_Kepsek || "-"}</p>
                  </div>

                  <div className="absolute bottom-5 inset-x-0 flex justify-center">
                    <div className="h-6 w-32 bg-slate-100 border border-slate-300 rounded flex items-center justify-center text-[8px] font-mono text-slate-600">
                      |||||||||||||||||||||||
                    </div>
                  </div>

                  <div className="absolute bottom-0 inset-x-0 h-4 bg-blue-900 flex items-center justify-center">
                    <span className="text-[7.5px] font-bold text-white tracking-widest">IDENTITAS DIGITAL SISWA</span>
                  </div>
                </div>
              </div>

              {/* Simulation 2: Formal Report Seal Block */}
              <div className="flex flex-col items-center">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  2. Lembar Pengesahan Laporan PDF / Rekap Nilai
                </span>

                <div className="w-full max-w-sm bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-300 dark:border-slate-700 shadow-md space-y-3">
                  <div className="border-b border-slate-200 dark:border-slate-700 pb-2 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">LEMBAR PENGESAHAN LAPORAN</span>
                  </div>

                  <div className="text-right space-y-1 text-xs">
                    <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                      {form.Tempat_Tanda_Tangan || "Kota"}, {new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}
                    </p>
                    <p className="font-bold text-slate-800 dark:text-white text-xs">
                      Mengetahui, Kepala {form.Nama_Sekolah || "Sekolah"}
                    </p>

                    <div className="h-20 relative flex items-center justify-end my-1">
                      {form.Cap_Sekolah && (
                        <img
                          src={form.Cap_Sekolah}
                          alt="Cap Sekolah"
                          className="absolute right-16 -top-1 w-16 h-16 object-contain opacity-85 pointer-events-none mix-blend-multiply"
                        />
                      )}
                      {form.Ttd_Kepsek ? (
                        <img
                          src={form.Ttd_Kepsek}
                          alt="TTD Kepsek"
                          className="h-16 max-w-[130px] object-contain relative z-10"
                        />
                      ) : (
                        <div className="h-12 w-28 border border-dashed border-amber-300 rounded flex items-center justify-center text-[10px] text-amber-600">
                          (TTD Belum Ada)
                        </div>
                      )}
                    </div>

                    <p className="font-black text-slate-900 dark:text-white underline text-xs">
                      {form.Nama_Kepsek || "Nama Kepala Sekolah, M.Pd."}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      NIP. {form.NIP_Kepsek || "19800101 200501 1 001"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center space-x-2 text-xs text-slate-500">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Semua perubahan langsung tersimpan ke database & disinkronkan ke kartu.</span>
            </div>

            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleSubmitAdmin}
                className="flex-1 sm:flex-none px-6 py-3 bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-700 hover:to-blue-800 text-white font-black rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg shadow-indigo-500/20 cursor-pointer transition-all active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Tanda Tangan & Cap Sekolah</span>
              </button>
            </div>
          </div>
        </div>
      ) : isGuru ? (
        /* TEACHER PROFILE VIEW (Akun Guru) */
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Pengaturan Profil Guru Pengampu
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Sesuaikan nama lengkap, gelar, dan NIP Anda. Data ini secara otomatis tersinkron ke seluruh laporan cetak PDF, rekap nilai, leger, absensi, dan dokumen administrasi kelas.
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-bold shrink-0 self-start sm:self-auto">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Akun Guru Aktif</span>
            </div>
          </div>

          {/* Teacher Account Info Badge */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs">
            <div>
              <span className="text-slate-500 font-medium block text-[11px]">Username Login:</span>
              <strong className="text-slate-900 dark:text-white font-mono">{currentUser?.username || "-"}</strong>
            </div>
            <div className="border-l border-slate-200 dark:border-slate-700 pl-4">
              <span className="text-slate-500 font-medium block text-[11px]">Peran Pengguna:</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">Guru Mata Pelajaran / Wali Kelas</span>
            </div>
            <div className="border-l border-slate-200 dark:border-slate-700 pl-4">
              <span className="text-slate-500 font-medium block text-[11px]">Kelas Terampu / Binaan:</span>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {currentUser?.assignedKelas && currentUser.assignedKelas.length > 0 ? (
                  currentUser.assignedKelas.map((k) => (
                    <span key={k} className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                      Kelas {k}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-400 italic">Semua Kelas / Belum diatur spesifik</span>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmitGuru} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Box 1: Identitas Pribadi Guru */}
              <div className="p-5 bg-blue-50/40 dark:bg-blue-950/20 rounded-2xl border border-blue-200 dark:border-blue-900/50 space-y-4">
                <h3 className="font-bold text-xs uppercase tracking-wider text-blue-700 dark:text-blue-400 flex items-center gap-2 border-b border-blue-200 dark:border-blue-900 pb-2">
                  <ShieldCheck className="w-4 h-4" />
                  Identitas Guru untuk Tanda Tangan Laporan
                </h3>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Nama Guru Lengkap & Gelar *
                  </label>
                  <input
                    type="text"
                    id="nama"
                    value={teacherForm.nama}
                    onChange={handleTeacherChange}
                    required
                    placeholder="Contoh: Budi Santoso, S.Pd., M.Pd."
                    className="w-full px-3 py-2.5 text-xs font-semibold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Nama ini akan otomatis tercantum pada setiap lembar laporan nilai, absensi, rapor, dan leger.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Nomor Induk Pegawai (NIP / NUPTK)
                  </label>
                  <input
                    type="text"
                    id="nip"
                    value={teacherForm.nip}
                    onChange={handleTeacherChange}
                    placeholder="Contoh: 19900101 201501 1 002 atau -"
                    className="w-full px-3 py-2.5 text-xs border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Diisi nomor NIP resmi, atau tanda strip (-) bila belum memiliki NIP.
                  </p>
                </div>
              </div>

              {/* Box 2: Ganti Password Akun Guru */}
              <div className="p-5 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                  <KeyRound className="w-4 h-4 text-amber-500" />
                  Keamanan Akun Guru
                </h3>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Kata Sandi Baru (Opsional)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      id="newPassword"
                      value={teacherForm.newPassword}
                      onChange={handleTeacherChange}
                      placeholder="Kosongkan jika tidak ingin mengubah password"
                      className="w-full pl-3 pr-10 py-2.5 text-xs border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Gunakan minimal 6 karakter agar akun Anda tetap aman.
                  </p>
                </div>

                <div className="pt-2">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Instansi Sekolah Terhubung
                  </label>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                    <p className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                      <School className="w-3.5 h-3.5 text-blue-600" />
                      {config.Nama_Sekolah || "Nama Sekolah Belum Diatur"}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Kepala Sekolah: {config.Nama_Kepsek || "-"} (NIP: {config.NIP_Kepsek || "-"})
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs flex items-center space-x-2 shadow-md cursor-pointer transition-all active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Profil Guru (Sinkronkan ke Laporan)</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* ADMIN VIEW (Akun Pengelola / Admin) */
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-600" />
              Pengaturan Profil Guru, Logo & Kop Sekolah
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Data ini digunakan secara otomatis pada Kop Surat Laporan PDF, Cetak Leger Semua Mapel, Rekap Nilai, Kartu Pelajar, dan Nama Penandatangan.
            </p>
          </div>

          <form onSubmit={handleSubmitAdmin} className="space-y-6">
            {/* Box 1: Unggah Logo Kop Surat Resmi (Sebelah Kiri & Kanan) */}
            <div className="p-5 bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-slate-50 dark:from-slate-900 dark:via-slate-900/80 dark:to-slate-950 rounded-2xl border-2 border-dashed border-blue-300 dark:border-blue-800/80 space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-blue-200 dark:border-blue-900/60 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-xs uppercase tracking-wider text-blue-900 dark:text-blue-300">
                      Unggah Logo Kop Surat Resmi (Sebelah Kiri &amp; Kanan)
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Ganti atau sesuaikan Logo Kiri (Pemda / Dinas Pendidikan) dan Logo Kanan (Sekolah / Madrasah / Gugus). Berlaku otomatis pada seluruh cetakan PDF, Leger, dan Rekap Nilai.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Swap button */}
                  <button
                    type="button"
                    onClick={handleSwapLogos}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer border border-slate-300 dark:border-slate-700 shadow-xs"
                    title="Tukar posisi Logo Kiri ke Kanan dan sebaliknya"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Tukar Posisi (Kiri ⇄ Kanan)</span>
                  </button>

                  {/* Quick Save Logo Button */}
                  <button
                    type="button"
                    onClick={handleSaveLogoOnly}
                    disabled={isSavingLogoOnly}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSavingLogoOnly ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{isSavingLogoOnly ? "Menyimpan Logo..." : "Simpan Perubahan Logo"}</span>
                  </button>
                </div>
              </div>

              {/* Highlight Notice: Logo Otomatis Digunakan Sebagai Background Login */}
              <div className="p-3.5 bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-teal-500/10 dark:from-blue-950/40 dark:via-indigo-950/40 dark:to-teal-950/40 border border-blue-200 dark:border-blue-800/80 rounded-xl flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Sparkles className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <span className="font-extrabold text-xs text-slate-900 dark:text-white block">
                      Logo Sekolah Otomatis Aktif Sebagai Background Halaman Login
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-400">
                      Logo sekolah yang Anda unggah di sini langsung diterapkan sebagai background watermark resmi serta emblem identitas utama pada tampilan login sistem.
                    </span>
                  </div>
                </div>

                {currentLogo && (
                  <div className="flex items-center space-x-2 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    <img src={currentLogo} alt="Pratinjau Logo" className="w-6 h-6 object-contain" />
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      ✓ Aktif di Background Login
                    </span>
                  </div>
                )}
              </div>

              {/* Dual Logo Uploaders: Left & Right */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* UPLOADER 1: LOGO SEBELAH KIRI */}
                <div 
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  onDrop={handleDropLogoKiri}
                  className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 shadow-xs hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                    <span className="text-xs font-bold uppercase text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center justify-center">L</span>
                      Logo Sebelah Kiri (Pemda / Dinas)
                    </span>
                    {form.Logo_Kiri ? (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                        ✓ Terpasang
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md">
                        Kosong
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Clickable Image Box with Drag & Drop */}
                    <div 
                      onClick={() => logoKiriInputRef.current?.click()}
                      className="w-24 h-24 rounded-xl bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-blue-500 dark:hover:border-blue-400 shrink-0 shadow-inner cursor-pointer transition-all group relative overflow-hidden"
                      title="Klik untuk memilih file logo kiri baru dari komputer/HP"
                    >
                      {form.Logo_Kiri ? (
                        <>
                          <img
                            src={form.Logo_Kiri}
                            alt="Logo Kiri"
                            className="max-w-full max-h-full object-contain group-hover:opacity-75 transition-opacity"
                          />
                          <div className="absolute inset-0 bg-blue-600/70 text-white text-[9px] font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center text-center p-1 transition-opacity">
                            Klik / Seret Ganti
                          </div>
                        </>
                      ) : (
                        <div className="text-center text-slate-400 text-[10px]">
                          <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-50 text-blue-500 group-hover:scale-110 transition-transform" />
                          <span className="font-bold block">Pilih Logo</span>
                          <span className="text-[8px] text-slate-400">Klik / Seret</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 space-y-2">
                      <input
                        type="file"
                        ref={logoKiriInputRef}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) processLogoKiriFile(file);
                        }}
                        accept="image/png, image/jpeg, image/webp, image/svg+xml"
                        className="hidden"
                        id="upload-logo-kiri-input"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isProcessingLogoKiri}
                          onClick={() => logoKiriInputRef.current?.click()}
                          className="px-3 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
                        >
                          {isProcessingLogoKiri ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{form.Logo_Kiri ? "Ganti File Logo Kiri" : "Upload File Logo Kiri"}</span>
                        </button>

                        {form.Logo_Kiri && (
                          <button
                            type="button"
                            onClick={handleRemoveLogoKiri}
                            className="px-2.5 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold rounded-lg text-xs flex items-center space-x-1 transition-colors cursor-pointer border border-red-200 dark:border-red-900/40"
                            title="Hapus logo kiri (tanpa logo)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Kosongkan</span>
                          </button>
                        )}
                      </div>

                      <p className="text-[10px] text-slate-500 leading-tight">
                        Format disarankan <strong>PNG Transparan</strong>, JPG, WebP, atau SVG.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Atau Tempelkan Link URL Logo Kiri:
                    </label>
                    <input
                      type="text"
                      value={form.Logo_Kiri || ""}
                      onChange={(e) => setForm((prev) => ({ ...prev, Logo_Kiri: e.target.value }))}
                      placeholder="https://.../logo-pemda.png"
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Quick Preset Selector for Logo Kiri */}
                  <div className="pt-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Pilihan Logo Instansi Cepat (1-Klik):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {LOGO_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleSelectPresetLogo("kiri", preset.url, preset.short)}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-900 dark:hover:bg-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          {preset.short}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* UPLOADER 2: LOGO SEBELAH KANAN */}
                <div 
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  onDrop={handleDropLogoKanan}
                  className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 shadow-xs hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                    <span className="text-xs font-bold uppercase text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">R</span>
                      Logo Sebelah Kanan (Sekolah / Gugus)
                    </span>
                    {form.Logo_Kanan ? (
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-800">
                        ✓ Terpasang
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md">
                        Kosong
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Clickable Image Box with Drag & Drop */}
                    <div 
                      onClick={() => logoKananInputRef.current?.click()}
                      className="w-24 h-24 rounded-xl bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-indigo-500 dark:hover:border-indigo-400 shrink-0 shadow-inner cursor-pointer transition-all group relative overflow-hidden"
                      title="Klik untuk memilih file logo kanan baru dari komputer/HP"
                    >
                      {form.Logo_Kanan ? (
                        <>
                          <img
                            src={form.Logo_Kanan}
                            alt="Logo Kanan"
                            className="max-w-full max-h-full object-contain group-hover:opacity-75 transition-opacity"
                          />
                          <div className="absolute inset-0 bg-indigo-600/70 text-white text-[9px] font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center text-center p-1 transition-opacity">
                            Klik / Seret Ganti
                          </div>
                        </>
                      ) : (
                        <div className="text-center text-slate-400 text-[10px]">
                          <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-50 text-indigo-500 group-hover:scale-110 transition-transform" />
                          <span className="font-bold block">Pilih Logo</span>
                          <span className="text-[8px] text-slate-400">Klik / Seret</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 space-y-2">
                      <input
                        type="file"
                        ref={logoKananInputRef}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) processLogoKananFile(file);
                        }}
                        accept="image/png, image/jpeg, image/webp, image/svg+xml"
                        className="hidden"
                        id="upload-logo-kanan-input"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isProcessingLogoKanan}
                          onClick={() => logoKananInputRef.current?.click()}
                          className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
                        >
                          {isProcessingLogoKanan ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{form.Logo_Kanan ? "Ganti File Logo Kanan" : "Upload File Logo Kanan"}</span>
                        </button>

                        {form.Logo_Kanan && (
                          <button
                            type="button"
                            onClick={handleRemoveLogoKanan}
                            className="px-2.5 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold rounded-lg text-xs flex items-center space-x-1 transition-colors cursor-pointer border border-red-200 dark:border-red-900/40"
                            title="Hapus logo kanan (tanpa logo)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Kosongkan</span>
                          </button>
                        )}
                      </div>

                      <p className="text-[10px] text-slate-500 leading-tight">
                        Format disarankan <strong>PNG Transparan</strong>, JPG, WebP, atau SVG.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Atau Tempelkan Link URL Logo Kanan:
                    </label>
                    <input
                      type="text"
                      value={form.Logo_Kanan || ""}
                      onChange={(e) => setForm((prev) => ({ ...prev, Logo_Kanan: e.target.value }))}
                      placeholder="https://.../logo-sekolah.png"
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Quick Preset Selector for Logo Kanan */}
                  <div className="pt-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Pilihan Logo Instansi Cepat (1-Klik):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {LOGO_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleSelectPresetLogo("kanan", preset.url, preset.short)}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-900 dark:hover:bg-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          {preset.short}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* LIVE PREVIEW OF KOP SURAT WITH DUAL LOGOS */}
              <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                    Pratinjau Kop Surat Resmi Hasil Cetak & Laporan PDF:
                  </span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                    ✓ Otomatis simetris kiri-tengah-kanan
                  </span>
                </div>

                <div className="p-4 bg-white text-slate-900 rounded-lg border border-slate-200 shadow-inner">
                  <div className="flex items-center justify-between gap-3 text-center">
                    {/* Left Logo in Preview */}
                    <div className="w-14 h-14 shrink-0 flex items-center justify-center">
                      {form.Logo_Kiri ? (
                        <img
                          src={form.Logo_Kiri}
                          alt="Logo Kiri Kop"
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded border border-dashed border-slate-300 flex items-center justify-center text-[9px] text-slate-400">
                          Logo Kiri
                        </div>
                      )}
                    </div>

                    {/* School Text Header in Preview */}
                    <div className="flex-1 space-y-0.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                        {form.Pemerintah || "PEMERINTAH KABUPATEN / KOTA"}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                        DINAS PENDIDIKAN DAN KEBUDAYAAN
                      </p>
                      <h4 className="text-xs sm:text-sm font-black uppercase text-slate-950">
                        {form.Nama_Sekolah || "SD NEGERI SINARANCANG"}
                      </h4>
                      <p className="text-[9px] text-slate-600">
                        {form.Alamat_Sekolah || "Jalan Pendidikan No. 1"} {form.NPSN ? `| NPSN: ${form.NPSN}` : ""}
                      </p>
                    </div>

                    {/* Right Logo in Preview */}
                    <div className="w-14 h-14 shrink-0 flex items-center justify-center">
                      {form.Logo_Kanan ? (
                        <img
                          src={form.Logo_Kanan}
                          alt="Logo Kanan Kop"
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded border border-dashed border-slate-300 flex items-center justify-center text-[9px] text-slate-400">
                          Logo Kanan
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dual Dividing Line */}
                  <div className="border-b-2 border-slate-950 mt-2.5 pt-0.5 border-t border-slate-950" />
                </div>
              </div>
            </div>

            {/* Box 1.5: Unggah Tanda Tangan Kepsek & Cap Sekolah */}
            <div className="p-5 bg-gradient-to-br from-indigo-50/60 via-purple-50/40 to-slate-50 dark:from-slate-900 dark:via-purple-950/20 dark:to-slate-950 rounded-2xl border-2 border-dashed border-indigo-200 dark:border-indigo-800/80 space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-indigo-200 dark:border-indigo-900/60 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <PenTool className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-xs uppercase tracking-wider text-indigo-950 dark:text-indigo-300">
                      Unggah Tanda Tangan Kepala Sekolah & Cap / Stempel Sekolah
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Tanda tangan dan cap resmi ini otomatis tercetak pada bagian belakang Kartu Pelajar QR Code, PDF Pusat Laporan, dan Lembar Nilai.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {form.Ttd_Kepsek && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      TTD Siap Cetak
                    </span>
                  )}
                  {form.Cap_Sekolah && (
                    <span className="px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Cap Siap Cetak
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Uploader A: TTD Kepsek */}
                <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <PenTool className="w-3.5 h-3.5 text-indigo-600" />
                      Tanda Tangan Kepala Sekolah
                    </span>
                    {form.Ttd_Kepsek ? (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Terpasang</span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Belum diunggah</span>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-28 h-20 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-2 shadow-inner shrink-0 relative">
                      {form.Ttd_Kepsek ? (
                        <img
                          src={form.Ttd_Kepsek}
                          alt="Tanda Tangan Kepala Sekolah"
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <div className="text-center text-slate-400 text-[10px]">
                          <PenTool className="w-6 h-6 mx-auto mb-1 opacity-40" />
                          <span>TTD Kosong</span>
                        </div>
                      )}
                    </div>

                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDropTtd}
                      className="flex-1 space-y-2"
                    >
                      <input
                        type="file"
                        ref={ttdInputRef}
                        onChange={handleTtdUploadChange}
                        accept="image/png, image/jpeg, image/webp, image/svg+xml"
                        className="hidden"
                        id="upload-ttd-input"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isProcessingTtd}
                          onClick={() => ttdInputRef.current?.click()}
                          className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
                        >
                          {isProcessingTtd ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{form.Ttd_Kepsek ? "Ganti TTD" : "Pilih File TTD"}</span>
                        </button>

                        {form.Ttd_Kepsek && (
                          <button
                            type="button"
                            onClick={handleRemoveTtd}
                            className="px-2.5 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold rounded-lg text-xs flex items-center space-x-1 transition-colors cursor-pointer border border-red-200 dark:border-red-900/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>

                      <p className="text-[10px] text-slate-500">
                        Disarankan format <strong>PNG Transparan</strong> agar menyatu rapi di atas dokumen.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Atau Masukkan URL File Gambar TTD (Opsional):
                    </label>
                    <input
                      type="text"
                      id="Ttd_Kepsek"
                      value={form.Ttd_Kepsek || ""}
                      onChange={handleChange}
                      placeholder="https://.../tanda-tangan-kepsek.png"
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Uploader B: Cap Stempel Sekolah */}
                <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <FileCheck className="w-3.5 h-3.5 text-blue-600" />
                      Cap / Stempel Resmi Sekolah
                    </span>
                    {form.Cap_Sekolah ? (
                      <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold">Terpasang</span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Belum diunggah</span>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-28 h-20 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-2 shadow-inner shrink-0 relative">
                      {form.Cap_Sekolah ? (
                        <img
                          src={form.Cap_Sekolah}
                          alt="Cap Sekolah"
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <div className="text-center text-slate-400 text-[10px]">
                          <FileCheck className="w-6 h-6 mx-auto mb-1 opacity-40" />
                          <span>Cap Kosong</span>
                        </div>
                      )}
                    </div>

                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDropCap}
                      className="flex-1 space-y-2"
                    >
                      <input
                        type="file"
                        ref={capInputRef}
                        onChange={handleCapUploadChange}
                        accept="image/png, image/jpeg, image/webp, image/svg+xml"
                        className="hidden"
                        id="upload-cap-input"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isProcessingCap}
                          onClick={() => capInputRef.current?.click()}
                          className="px-3 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
                        >
                          {isProcessingCap ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{form.Cap_Sekolah ? "Ganti Cap" : "Pilih File Cap"}</span>
                        </button>

                        {form.Cap_Sekolah && (
                          <button
                            type="button"
                            onClick={handleRemoveCap}
                            className="px-2.5 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold rounded-lg text-xs flex items-center space-x-1 transition-colors cursor-pointer border border-red-200 dark:border-red-900/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>

                      <p className="text-[10px] text-slate-500">
                        Disarankan format <strong>PNG Transparan (Cap Biru/Ungu)</strong> untuk hasil cetak asli.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Atau Masukkan URL File Gambar Cap (Opsional):
                    </label>
                    <input
                      type="text"
                      id="Cap_Sekolah"
                      value={form.Cap_Sekolah || ""}
                      onChange={handleChange}
                      placeholder="https://.../cap-stempel-sekolah.png"
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Pratinjau Pengesahan Resmi (TTD & Cap Terpadu) */}
              <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Pratinjau Hasil Cetak Pengesahan Kepala Sekolah:
                </p>
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 max-w-sm ml-auto text-center relative">
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {form.Tempat_Tanda_Tangan || "Kota"}, {new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}
                  </p>
                  <p className="text-xs font-bold text-slate-800 dark:text-white mb-1">
                    Kepala Sekolah
                  </p>

                  <div className="h-16 relative flex items-center justify-center my-1">
                    {form.Cap_Sekolah && (
                      <img
                        src={form.Cap_Sekolah}
                        alt="Cap Stempel"
                        className="absolute left-6 top-0 w-16 h-16 object-contain opacity-80 pointer-events-none mix-blend-multiply dark:mix-blend-normal"
                      />
                    )}
                    {form.Ttd_Kepsek ? (
                      <img
                        src={form.Ttd_Kepsek}
                        alt="TTD Kepsek"
                        className="h-14 max-w-[140px] object-contain relative z-10"
                      />
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">
                        (Tanda Tangan Belum Diunggah)
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-bold text-slate-900 dark:text-white underline">
                    {form.Nama_Kepsek || "Nama Kepala Sekolah, M.Pd."}
                  </p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400">
                    NIP. {form.NIP_Kepsek || "19800101 200501 1 001"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Box 2: Identitas Guru Default (Fallback) */}
              <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-2 border-b pb-2">
                  <ShieldCheck className="w-4 h-4" />
                  Identitas Guru Default (Fallback)
                </h3>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Guru Lengkap & Gelar</label>
                  <input
                    type="text"
                    id="Nama_Guru"
                    value={form.Nama_Guru}
                    onChange={handleChange}
                    placeholder="Contoh: Budi Santoso, S.Pd., M.Pd."
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    *Catatan: Guru yang login dengan akun masing-masing akan menggunakan nama akunnya sendiri secara otomatis.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">NIP Guru Default</label>
                  <input
                    type="text"
                    id="NIP_Guru"
                    value={form.NIP_Guru}
                    onChange={handleChange}
                    placeholder="19900101 201501 1 002"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>
              </div>

              {/* Box 3: Identitas Kepsek */}
              <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-2 border-b pb-2">
                  <UserCheck className="w-4 h-4" />
                  Identitas Kepala Sekolah
                </h3>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Kepala Sekolah</label>
                  <input
                    type="text"
                    id="Nama_Kepsek"
                    value={form.Nama_Kepsek}
                    onChange={handleChange}
                    placeholder="Nama & Gelar Kepala Sekolah"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">NIP Kepala Sekolah</label>
                  <input
                    type="text"
                    id="NIP_Kepsek"
                    value={form.NIP_Kepsek}
                    onChange={handleChange}
                    placeholder="NIP Kepala Sekolah"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Box 4: Identitas Sekolah & Kop Surat */}
            <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-2 border-b pb-2">
                <School className="w-4 h-4" />
                Identitas Sekolah & Kop Surat Laporan
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pemerintah Prov / Kab / Kota</label>
                  <input
                    type="text"
                    id="Pemerintah"
                    value={form.Pemerintah}
                    onChange={handleChange}
                    placeholder="PEMERINTAH PROVINSI / KABUPATEN"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Resmi Sekolah</label>
                  <input
                    type="text"
                    id="Nama_Sekolah"
                    value={form.Nama_Sekolah}
                    onChange={handleChange}
                    placeholder="SD NEGERI 1 SINARANCANG"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Alamat Lengkap & Telepon Sekolah</label>
                  <input
                    type="text"
                    id="Alamat_Sekolah"
                    value={form.Alamat_Sekolah}
                    onChange={handleChange}
                    placeholder="Jalan Pendidikan No. 1, Telp: 021-xxxxxx"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Kota / Tempat Titimangsa Laporan</label>
                  <input
                    type="text"
                    id="Tempat_Tanda_Tangan"
                    value={form.Titimangsa_Tempat || form.Tempat_Tanda_Tangan || ""}
                    onChange={(e) => setForm((prev) => ({ 
                      ...prev, 
                      Tempat_Tanda_Tangan: e.target.value,
                      Titimangsa_Tempat: e.target.value 
                    }))}
                    placeholder="Contoh: Sinarancang / Cirebon"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Opsi Tanggal Titimangsa Cetak</label>
                  <select
                    value={form.Titimangsa_Opsi || "otomatis"}
                    onChange={(e) => setForm((prev) => ({ ...prev, Titimangsa_Opsi: e.target.value as any }))}
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none cursor-pointer"
                  >
                    <option value="otomatis">Otomatis (Hari Ini / Saat Cetak)</option>
                    <option value="akhir_bulan">Otomatis Akhir Bulan Periode Laporan</option>
                    <option value="manual">Manual (Kustom Tanggal)</option>
                  </select>
                </div>

                {form.Titimangsa_Opsi === "manual" && (
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pilih Tanggal Manual Titimangsa</label>
                    <input
                      type="date"
                      value={form.Titimangsa_Tanggal_Manual || ""}
                      onChange={(e) => setForm((prev) => ({ ...prev, Titimangsa_Tanggal_Manual: e.target.value }))}
                      className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Box 5: Admin Security Settings */}
            <div className="p-5 bg-blue-50/60 dark:bg-blue-950/30 rounded-2xl border border-blue-200 dark:border-blue-800/60 space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-blue-700 dark:text-blue-300 flex items-center gap-2 border-b border-blue-200 dark:border-blue-800 pb-2">
                <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Kredensial Akun Pengelola Utama (Admin)
              </h3>

              <p className="text-xs text-slate-600 dark:text-slate-300">
                Perbarui username dan kata sandi akses pengelola utama Anda.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Username Login Admin</label>
                  <input
                    type="text"
                    id="username"
                    value={form.username || ""}
                    onChange={handleChange}
                    placeholder="www.yefriharyanto.id"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Password Baru Admin</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      value={form.password || ""}
                      onChange={handleChange}
                      placeholder="123456"
                      className="w-full pl-3 pr-10 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs flex items-center space-x-2 shadow-md cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Pengaturan ke Firebase</span>
              </button>
            </div>
          </form>

          {/* Danger Zone: Reset Database (Admin Only) */}
          {onNavigateToReset && (
            <div className="pt-6 border-t border-red-200 dark:border-red-900/50 space-y-3">
              <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-950/40 rounded-2xl border border-red-200 dark:border-red-900/40">
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-red-900 dark:text-red-200 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                    ZONA BAHAYA: Hapus / Kosongkan Semua Isi Database
                  </h4>
                  <p className="text-[11px] text-red-700 dark:text-red-300 font-medium">
                    Hapus secara permanen seluruh siswa, absensi, nilai, agenda, bimbingan, dan data sekolah untuk digunakan dari nol.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onNavigateToReset}
                  className="bg-red-600 hover:bg-red-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 shadow-md shrink-0 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Buka Menu Hapus Database</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
