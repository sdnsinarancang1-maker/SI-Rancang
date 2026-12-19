import React, { useState, useMemo } from "react";
import { 
  Users, 
  Search, 
  Plus, 
  Pencil, 
  Trash2, 
  Eye, 
  Download, 
  Upload, 
  FileSpreadsheet, 
  Printer, 
  X, 
  Save, 
  UserCheck, 
  Contact, 
  MapPin, 
  User, 
  Mail, 
  Ruler, 
  Scale, 
  Briefcase, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  Filter,
  Check,
  ShieldAlert,
  Calendar,
  Cake,
  Sparkles,
  RefreshCw,
  Info,
  Database
} from "lucide-react";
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
import { extractTTLFromText, formatPlaceName } from "../lib/ttlParser";

// Calculate student age relative to today's date
export function calculateAge(birthDateStr?: string): {
  years: number;
  months: number;
  days: number;
  formatted: string;
  short: string;
} | null {
  if (!birthDateStr) return null;
  const birth = new Date(birthDateStr);
  if (isNaN(birth.getTime())) return null;

  const today = new Date();
  if (birth > today) {
    return {
      years: 0,
      months: 0,
      days: 0,
      formatted: "Tanggal lahir melebihi hari ini",
      short: "Belum lahir"
    };
  }

  let years = today.getFullYear() - birth.getFullYear();
  let months = today.getMonth() - birth.getMonth();
  let days = today.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  let formatted = "";
  if (years > 0 && months > 0) {
    formatted = `${years} Tahun ${months} Bulan`;
  } else if (years > 0) {
    formatted = `${years} Tahun`;
  } else if (months > 0) {
    formatted = `${months} Bulan ${days} Hari`;
  } else {
    formatted = `${days} Hari`;
  }

  const short = `${years} Thn ${months} Bln`;

  return { years, months, days, formatted, short };
}

// Format Indonesian Date (e.g. 2014-05-12 -> 12 Mei 2014)
export function formatIndonesianDate(dateStr?: string): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

interface BiodataSiswaViewProps {
  siswaList: Siswa[];
  availableKelasList: string[];
  currentUser?: UserAccount | null;
}

export const BiodataSiswaView: React.FC<BiodataSiswaViewProps> = ({
  siswaList,
  availableKelasList,
  currentUser
}) => {
  const isAdmin = currentUser?.role === "admin" || !currentUser?.role;
  const isGuru = currentUser?.role === "guru";
  const assignedKelas = currentUser?.assignedKelas || [];

  // Filter States
  const [search, setSearch] = useState("");
  const [selectedKelas, setSelectedKelas] = useState<string>(() => {
    if (isGuru && assignedKelas.length > 0) {
      return assignedKelas[0];
    }
    return "";
  });

  // Modal States
  const [detailSiswa, setDetailSiswa] = useState<Siswa | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSiswa, setEditingSiswa] = useState<Siswa | null>(null);
  const [activeFormTab, setActiveFormTab] = useState<"sekolah" | "pribadi" | "ortu">("sekolah");
  const [isMigrating, setIsMigrating] = useState(false);
  const [quickPasteTTL, setQuickPasteTTL] = useState("");

  // Form Fields State
  const [formData, setFormData] = useState<Partial<Siswa>>({
    nama: "",
    nisn: "",
    nis: "",
    jenisKelamin: "Laki-laki",
    nik: "",
    akteLahir: "",
    alamat: "",
    tinggiBadan: "",
    beratBadan: "",
    tempatLahir: "",
    tanggalLahir: "",
    emailSiswa: "",
    namaAyah: "",
    nikAyah: "",
    pekerjaanAyah: "",
    namaIbu: "",
    nikIbu: "",
    pekerjaanIbu: "",
    kelas: ""
  });

  // Calculate current age automatically in real-time based on tanggalLahir and today's date
  const currentAgeInfo = useMemo(() => {
    return calculateAge(formData.tanggalLahir);
  }, [formData.tanggalLahir]);

  // Calculate detail student's age automatically in real-time
  const detailAge = useMemo(() => {
    if (!detailSiswa) return null;
    const parsed = extractTTLFromText(detailSiswa.emailSiswa || detailSiswa.ttl);
    const resolvedDate = detailSiswa.tanggalLahir || parsed.tanggalLahir;
    return calculateAge(resolvedDate);
  }, [detailSiswa]);

  // Identify students eligible for migration (have emailSiswa data that can be parsed as TTL, but missing tempatLahir or tanggalLahir)
  const eligibleSiswaForMigration = useMemo(() => {
    return siswaList.filter((s) => {
      if (!s.emailSiswa || !s.emailSiswa.trim()) return false;
      const parsed = extractTTLFromText(s.emailSiswa);
      return parsed.isExtracted && (!s.tempatLahir || !s.tanggalLahir);
    });
  }, [siswaList]);

  // All students having email data that can be parsed
  const allParsedEmailCount = useMemo(() => {
    return siswaList.filter((s) => {
      if (!s.emailSiswa || !s.emailSiswa.trim()) return false;
      const parsed = extractTTLFromText(s.emailSiswa);
      return parsed.isExtracted;
    }).length;
  }, [siswaList]);

  // Batch migrate TTL from legacy email data for all students in database
  const handleMigrateEmailToTTL = async () => {
    if (!isAdmin) {
      notifySimpanError("Hanya akun Administrator yang berhak menyinkronkan data siswa.");
      return;
    }

    const targets = siswaList.filter((s) => {
      if (!s.emailSiswa || !s.emailSiswa.trim()) return false;
      const parsed = extractTTLFromText(s.emailSiswa);
      return parsed.isExtracted;
    });

    if (targets.length === 0) {
      notifySimpanError("Tidak ditemukan data siswa dengan kolom email yang dapat dikonversi menjadi Tempat & Tanggal Lahir.");
      return;
    }

    const unmigratedCount = targets.filter((s) => !s.tempatLahir || !s.tanggalLahir).length;
    const confirmMessage = unmigratedCount > 0
      ? `Ditemukan ${targets.length} siswa dengan data di kolom email (${unmigratedCount} siswa belum memiliki Tempat / Tanggal Lahir terpisah). Apakah Anda ingin mengambil dan menyinkronkan data tersebut menjadi Tempat Lahir, Tanggal Lahir, dan Usia Otomatis sekarang?`
      : `Ditemukan ${targets.length} siswa dengan data email. Apakah Anda ingin menyelaraskan ulang Tempat Lahir, Tanggal Lahir, dan Usia Otomatis untuk seluruh siswa ini?`;

    const isConfirmed = await confirmDeleteAlert(
      "Ambil Data TTL dari Email?",
      confirmMessage
    );

    if (!isConfirmed) return;

    setIsMigrating(true);
    try {
      const updatedStudents: Siswa[] = targets.map((s) => {
        const parsed = extractTTLFromText(s.emailSiswa);
        const resolvedTempat = s.tempatLahir?.trim() || parsed.tempatLahir;
        const resolvedTanggal = s.tanggalLahir?.trim() || parsed.tanggalLahir;
        const age = calculateAge(resolvedTanggal);
        const formattedTtl = resolvedTempat && resolvedTanggal
          ? `${resolvedTempat}, ${formatIndonesianDate(resolvedTanggal)}`
          : (resolvedTempat || (resolvedTanggal ? formatIndonesianDate(resolvedTanggal) : (s.ttl || parsed.ttlDisplay)));

        return {
          ...s,
          tempatLahir: resolvedTempat,
          tanggalLahir: resolvedTanggal,
          ttl: formattedTtl,
          usia: age ? age.formatted : (s.usia || ""),
          updatedAt: Date.now()
        };
      });

      await batchSaveDocuments(COLLECTIONS.SISWA, updatedStudents);
      notifySimpanSuccess(`Berhasil mengambil & menyinkronkan Tempat & Tanggal Lahir untuk ${updatedStudents.length} siswa dari data email sebelumnya!`);
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyinkronkan data.");
    } finally {
      setIsMigrating(false);
    }
  };

  // List of classes for filter options
  const filterKelasOptions = useMemo(() => {
    if (isGuru && assignedKelas.length > 0) {
      return assignedKelas;
    }
    return availableKelasList.length > 0 ? availableKelasList : Array.from(new Set(siswaList.map(s => s.kelas).filter(Boolean))).sort();
  }, [isGuru, assignedKelas, availableKelasList, siswaList]);

  // Filter students according to role & user filter selection
  const filteredSiswaList = useMemo(() => {
    let list = siswaList;

    // Filter by role if Guru
    if (isGuru && assignedKelas.length > 0) {
      list = list.filter(s => assignedKelas.includes(s.kelas));
    }

    // Filter by selected class dropdown
    if (selectedKelas) {
      list = list.filter(s => s.kelas === selectedKelas);
    }

    // Filter by search keyword
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(s => {
        const parsed = extractTTLFromText(s.emailSiswa || s.ttl);
        return (
          (s.nama && s.nama.toLowerCase().includes(q)) ||
          (s.nisn && s.nisn.toLowerCase().includes(q)) ||
          (s.nis && s.nis.toLowerCase().includes(q)) ||
          (s.jenisKelamin && s.jenisKelamin.toLowerCase().includes(q)) ||
          (s.nik && s.nik.toLowerCase().includes(q)) ||
          (s.tempatLahir && s.tempatLahir.toLowerCase().includes(q)) ||
          (s.tanggalLahir && s.tanggalLahir.toLowerCase().includes(q)) ||
          (s.ttl && s.ttl.toLowerCase().includes(q)) ||
          (s.emailSiswa && s.emailSiswa.toLowerCase().includes(q)) ||
          (parsed.tempatLahir && parsed.tempatLahir.toLowerCase().includes(q)) ||
          (parsed.tanggalLahir && parsed.tanggalLahir.toLowerCase().includes(q)) ||
          (parsed.ttlDisplay && parsed.ttlDisplay.toLowerCase().includes(q)) ||
          (s.namaAyah && s.namaAyah.toLowerCase().includes(q)) ||
          (s.namaIbu && s.namaIbu.toLowerCase().includes(q))
        );
      });
    }

    return [...list].sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  }, [siswaList, isGuru, assignedKelas, selectedKelas, search]);

  // Handle open add modal
  const handleOpenAddModal = () => {
    if (!isAdmin) {
      notifySimpanError("Hanya akun Administrator yang berhak menambahkan siswa baru. Akun Guru hanya dapat mengedit dan melihat data siswa.");
      return;
    }
    setEditingSiswa(null);
    setQuickPasteTTL("");
    setFormData({
      nama: "",
      nisn: "",
      nis: "",
      jenisKelamin: "Laki-laki",
      nik: "",
      akteLahir: "",
      alamat: "",
      tinggiBadan: "",
      beratBadan: "",
      tempatLahir: "",
      tanggalLahir: "",
      emailSiswa: "",
      namaAyah: "",
      nikAyah: "",
      pekerjaanAyah: "",
      namaIbu: "",
      nikIbu: "",
      pekerjaanIbu: "",
      kelas: selectedKelas || (filterKelasOptions[0] || "VII A")
    });
    setActiveFormTab("sekolah");
    setIsFormOpen(true);
  };

  // Handle open edit modal
  const handleOpenEditModal = (siswa: Siswa) => {
    setEditingSiswa(siswa);
    setQuickPasteTTL("");

    // Auto-extract Tempat & Tanggal Lahir from emailSiswa if not already filled!
    const parsed = extractTTLFromText(siswa.emailSiswa || siswa.ttl);
    const initialTempat = siswa.tempatLahir 
      || (siswa.ttl && siswa.ttl.includes(",") ? siswa.ttl.split(",")[0].trim() : "") 
      || parsed.tempatLahir;
    const initialTanggal = siswa.tanggalLahir || parsed.tanggalLahir;

    setFormData({
      nama: siswa.nama || "",
      nisn: siswa.nisn || "",
      nis: siswa.nis || "",
      jenisKelamin: siswa.jenisKelamin || "Laki-laki",
      nik: siswa.nik || "",
      akteLahir: siswa.akteLahir || "",
      alamat: siswa.alamat || "",
      tinggiBadan: siswa.tinggiBadan || "",
      beratBadan: siswa.beratBadan || "",
      tempatLahir: initialTempat,
      tanggalLahir: initialTanggal,
      emailSiswa: siswa.emailSiswa || "",
      namaAyah: siswa.namaAyah || "",
      nikAyah: siswa.nikAyah || "",
      pekerjaanAyah: siswa.pekerjaanAyah || "",
      namaIbu: siswa.namaIbu || "",
      nikIbu: siswa.nikIbu || "",
      pekerjaanIbu: siswa.pekerjaanIbu || "",
      kelas: siswa.kelas || (filterKelasOptions[0] || "VII A")
    });
    setActiveFormTab("sekolah");
    setIsFormOpen(true);
  };

  // Handle form field change
  const handleChange = (field: keyof Siswa, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Submit form (Save / Update)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingSiswa && !isAdmin) {
      notifySimpanError("Hanya akun Administrator yang berhak menambahkan siswa baru. Akun Guru hanya dapat mengedit dan melihat data siswa.");
      return;
    }

    if (!formData.nama?.trim() || !formData.nisn?.trim() || !formData.kelas?.trim()) {
      notifySimpanError("Mohon isi minimal Nama Siswa, NISN, dan Kelas.");
      return;
    }

    // Check duplicate NISN
    const dup = siswaList.find(s => s.nisn === formData.nisn?.trim() && s.id !== editingSiswa?.id);
    if (dup) {
      notifySimpanError(`NISN ${formData.nisn} sudah terdaftar atas nama ${dup.nama}.`);
      return;
    }

    let finalTempat = formData.tempatLahir?.trim() || "";
    let finalTanggal = formData.tanggalLahir?.trim() || "";
    if ((!finalTempat || !finalTanggal) && formData.emailSiswa) {
      const parsed = extractTTLFromText(formData.emailSiswa);
      if (!finalTempat && parsed.tempatLahir) finalTempat = parsed.tempatLahir;
      if (!finalTanggal && parsed.tanggalLahir) finalTanggal = parsed.tanggalLahir;
    }

    const ageInfo = calculateAge(finalTanggal);
    const formattedTtl = finalTempat && finalTanggal
      ? `${finalTempat}, ${formatIndonesianDate(finalTanggal)}`
      : (finalTempat || (finalTanggal ? formatIndonesianDate(finalTanggal) : ""));

    const payload: Siswa = {
      id: editingSiswa ? editingSiswa.id : Date.now().toString(),
      nama: formData.nama.trim(),
      nisn: formData.nisn.trim(),
      kelas: formData.kelas.trim(),
      jenisKelamin: formData.jenisKelamin?.trim() || "Laki-laki",
      nis: formData.nis?.trim() || "",
      nik: formData.nik?.trim() || "",
      akteLahir: formData.akteLahir?.trim() || "",
      alamat: formData.alamat?.trim() || "",
      tinggiBadan: formData.tinggiBadan?.trim() || "",
      beratBadan: formData.beratBadan?.trim() || "",
      tempatLahir: finalTempat,
      tanggalLahir: finalTanggal,
      ttl: formattedTtl,
      usia: ageInfo?.formatted || "",
      emailSiswa: formData.emailSiswa?.trim() || "",
      namaAyah: formData.namaAyah?.trim() || "",
      nikAyah: formData.nikAyah?.trim() || "",
      pekerjaanAyah: formData.pekerjaanAyah?.trim() || "",
      namaIbu: formData.namaIbu?.trim() || "",
      nikIbu: formData.nikIbu?.trim() || "",
      pekerjaanIbu: formData.pekerjaanIbu?.trim() || "",
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.SISWA, payload.id, payload);
      setIsFormOpen(false);
      if (editingSiswa) {
        notifyEditSuccess(`Biodata ${payload.nama} berhasil diperbarui!`);
      } else {
        notifySimpanSuccess(`Biodata ${payload.nama} berhasil ditambahkan!`);
      }
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyimpan biodata siswa.");
    }
  };

  // Delete student
  const handleDeleteSiswa = async (siswa: Siswa) => {
    if (!isAdmin) {
      notifyHapusError("Hanya akun Administrator yang berhak menghapus data siswa.");
      return;
    }

    const isConfirmed = await confirmDeleteAlert(
      "Hapus Biodata Siswa?", 
      `Apakah Anda yakin ingin menghapus seluruh biodata siswa ${siswa.nama}?`
    );

    if (isConfirmed) {
      try {
        await deleteDocument(COLLECTIONS.SISWA, siswa.id);
        notifyHapusSuccess(`Biodata ${siswa.nama} berhasil dihapus.`);
      } catch (err: any) {
        notifyHapusError(err.message || "Gagal menghapus data.");
      }
    }
  };

  // Download Excel template for full Biodata (Row 1 = exact import headers)
  const handleDownloadTemplate = async () => {
    try {
      const wb = createExcelWorkbook();
      addStyledTableSheet(wb, {
        name: "Template_Biodata",
        orientation: "landscape",
        headerBgArgb: "FF1E3A8A",
        headers: [
          "Nama Siswa",
          "Jenis Kelamin",
          "NISN",
          "NIS",
          "NIK",
          "Akte Lahir",
          "Kelas",
          "Tempat Lahir",
          "Tanggal Lahir",
          "Alamat Siswa",
          "Tinggi Badan (cm)",
          "Berat Badan (kg)",
          "Nama Ayah",
          "NIK Ayah",
          "Pekerjaan Ayah",
          "Nama Ibu",
          "NIK Ibu",
          "Pekerjaan Ibu"
        ],
        colWidths: [26, 14, 15, 11, 19, 18, 10, 15, 14, 30, 16, 15, 22, 19, 18, 22, 19, 20],
        colAlignments: [
          "left", "center", "center", "center", "center", "center", "center", "left", "center",
          "left", "center", "center", "left", "center", "left", "left", "center", "left"
        ],
        rows: [
          [
            "Ahmad Fulan",
            "Laki-laki",
            "0012345678",
            "12345",
            "1501010101010001",
            "1234/5678/2012",
            selectedKelas || "VII A",
            "Cirebon",
            "2014-05-12",
            "Jl. Merdeka No. 12, Desa Sinar",
            "150",
            "42",
            "Budi Santoso",
            "1501010101010002",
            "PNS / Guru",
            "Siti Rahma",
            "1501010101010003",
            "Ibu Rumah Tangga"
          ]
        ]
      });
      await saveExcelJSWorkbook(wb, "Template_Biodata_Siswa_Lengkap.xlsx");
      notifyUnduhSuccess("Template_Biodata_Siswa_Lengkap.xlsx berhasil diunduh!");
    } catch (err: any) {
      notifyUnduhError("Gagal mengunduh template Excel.");
    }
  };

  // Export filtered students to Excel dengan bingkai & lebar kolom rapi
  const handleExportExcel = async () => {
    try {
      if (filteredSiswaList.length === 0) {
        notifyUnduhError("Tidak ada data siswa yang disaring untuk diunduh.");
        return;
      }

      const wb = createExcelWorkbook();
      const rows = filteredSiswaList.map((s, idx) => {
        const parsed = extractTTLFromText(s.emailSiswa || s.ttl);
        const resolvedTempat = s.tempatLahir || parsed.tempatLahir;
        const resolvedTanggal = s.tanggalLahir || parsed.tanggalLahir;
        const age = calculateAge(resolvedTanggal) || calculateAge(s.tanggalLahir);
        const ttlDisplay =
          s.ttl ||
          (resolvedTempat && resolvedTanggal
            ? `${resolvedTempat}, ${formatIndonesianDate(resolvedTanggal)}`
            : resolvedTempat ||
              (resolvedTanggal ? formatIndonesianDate(resolvedTanggal) : parsed.ttlDisplay || "-"));
        return [
          idx + 1,
          s.nama,
          s.jenisKelamin || "Laki-laki",
          s.nisn || "-",
          s.nis || "-",
          s.nik || "-",
          s.akteLahir || "-",
          s.kelas,
          resolvedTempat || "-",
          resolvedTanggal || "-",
          ttlDisplay,
          age ? age.formatted : s.usia || "-",
          s.alamat || "-",
          s.tinggiBadan || "-",
          s.beratBadan || "-",
          s.namaAyah || "-",
          s.nikAyah || "-",
          s.pekerjaanAyah || "-",
          s.namaIbu || "-",
          s.nikIbu || "-",
          s.pekerjaanIbu || "-"
        ];
      });

      addStyledTableSheet(wb, {
        name: "Biodata_Siswa",
        orientation: "landscape",
        headerBgArgb: "FF1E3A8A",
        titleRows: [
          { text: "BUKU INDUK & BIODATA LENGKAP PESERTA DIDIK", size: 12, bold: true }
        ],
        metaInfo: `Kelas: ${selectedKelas || "Seluruh Kelas"}  |  Total Siswa: ${filteredSiswaList.length}  |  Tanggal Unduh: ${new Date().toLocaleDateString("id-ID")}`,
        headers: [
          "No",
          "Nama Siswa",
          "L/P",
          "NISN",
          "NIS",
          "NIK",
          "Akte Lahir",
          "Kelas",
          "Tempat Lahir",
          "Tgl Lahir",
          "Tempat Tanggal Lahir",
          "Usia (Hari Ini)",
          "Alamat Siswa",
          "TB (cm)",
          "BB (kg)",
          "Nama Ayah",
          "NIK Ayah",
          "Pekerjaan Ayah",
          "Nama Ibu",
          "NIK Ibu",
          "Pekerjaan Ibu"
        ],
        colWidths: [5, 26, 13, 14, 10, 19, 18, 10, 15, 13, 25, 18, 30, 9, 9, 22, 19, 18, 22, 19, 18],
        colAlignments: [
          "center", "left", "center", "center", "center", "center", "center", "center",
          "left", "center", "left", "center", "left", "center", "center",
          "left", "center", "left", "left", "center", "left"
        ],
        rows
      });

      const filename = `Biodata_Siswa_${selectedKelas ? selectedKelas.replace(/\s+/g, "_") : "Seluruh"}.xlsx`;
      await saveExcelJSWorkbook(wb, filename);
      notifyUnduhSuccess(`File ${filename} berhasil diunduh!`);
    } catch (err: any) {
      notifyUnduhError("Gagal mengekspor data ke Excel.");
    }
  };

  // Import Excel with full Biodata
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

        const existingNisns = new Set(siswaList.map(s => s.nisn));
        const newItems: Siswa[] = [];

        rows.forEach((row, idx) => {
          const nisnVal = String(row["NISN"] || row["nisn"] || "").trim();
          const namaVal = String(row["Nama Siswa"] || row["Nama"] || row["nama"] || "").trim();
          const kelasVal = String(row["Kelas"] || row["kelas"] || selectedKelas || "VII A").trim();
          const jkRaw = String(row["Jenis Kelamin"] || row["jenisKelamin"] || row["JK"] || row["Jk"] || "").trim();
          let jkVal = "Laki-laki";
          if (jkRaw.toLowerCase() === "p" || jkRaw.toLowerCase() === "perempuan" || jkRaw.toLowerCase() === "wanita") {
            jkVal = "Perempuan";
          }

          if (nisnVal && namaVal && kelasVal) {
            if (!existingNisns.has(nisnVal)) {
              const tempatLahirVal = String(row["Tempat Lahir"] || row["tempatLahir"] || row["TempatLahir"] || "").trim();
              const tanggalLahirVal = String(row["Tanggal Lahir"] || row["tanggalLahir"] || row["TanggalLahir"] || "").trim();
              const emailVal = String(row["Email Siswa"] || row["Email"] || row["emailSiswa"] || "").trim();
              const ttlVal = String(row["Tempat Tanggal Lahir"] || row["TTL"] || row["ttl"] || "").trim();

              // Auto-extract TTL from email if tempat or tanggal lahir is missing in Excel
              const parsedFromEmail = extractTTLFromText(emailVal || ttlVal);
              const finalTempat = tempatLahirVal || parsedFromEmail.tempatLahir;
              const finalTanggal = tanggalLahirVal || parsedFromEmail.tanggalLahir;
              const ageCalc = calculateAge(finalTanggal);

              newItems.push({
                id: `${Date.now()}_${idx}`,
                nama: namaVal,
                jenisKelamin: jkVal,
                nisn: nisnVal,
                kelas: kelasVal,
                nis: String(row["NIS"] || row["nis"] || "").trim(),
                nik: String(row["NIK"] || row["nik"] || "").trim(),
                akteLahir: String(row["Akte Lahir"] || row["Akte"] || row["akteLahir"] || "").trim(),
                alamat: String(row["Alamat Siswa"] || row["Alamat"] || row["alamat"] || "").trim(),
                tinggiBadan: String(row["Tinggi Badan (cm)"] || row["Tinggi Badan"] || row["tinggiBadan"] || "").trim(),
                beratBadan: String(row["Berat Badan (kg)"] || row["Berat Badan"] || row["beratBadan"] || "").trim(),
                tempatLahir: finalTempat,
                tanggalLahir: finalTanggal,
                ttl: ttlVal || (finalTempat && finalTanggal ? `${finalTempat}, ${formatIndonesianDate(finalTanggal)}` : finalTempat || (finalTanggal ? formatIndonesianDate(finalTanggal) : parsedFromEmail.ttlDisplay)),
                usia: ageCalc?.formatted || "",
                emailSiswa: emailVal,
                namaAyah: String(row["Nama Ayah"] || row["Ayah"] || row["namaAyah"] || "").trim(),
                nikAyah: String(row["NIK Ayah"] || row["nikAyah"] || "").trim(),
                pekerjaanAyah: String(row["Pekerjaan Ayah"] || row["PekerjaanAyah"] || "").trim(),
                namaIbu: String(row["Nama Ibu"] || row["Ibu"] || row["namaIbu"] || "").trim(),
                nikIbu: String(row["NIK Ibu"] || row["nikIbu"] || "").trim(),
                pekerjaanIbu: String(row["Pekerjaan Ibu"] || row["PekerjaanIbu"] || "").trim(),
                updatedAt: Date.now()
              });
              existingNisns.add(nisnVal);
            }
          }
        });

        if (newItems.length > 0) {
          await batchSaveDocuments(COLLECTIONS.SISWA, newItems);
          notifySimpanSuccess(`Berhasil mengimpor ${newItems.length} biodata siswa baru!`);
        } else {
          notifySimpanError("Tidak ada biodata siswa baru yang dapat diimpor (sudah terdaftar atau format tidak sesuai).");
        }
      } catch (err: any) {
        notifySimpanError("Format file Excel tidak valid. Gunakan template yang disediakan.");
      }
      e.target.value = "";
    };
    reader.readAsBinaryString(file);
  };

  // Print individual biodata card
  const handlePrintBiodata = (siswa: Siswa) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const parsedPrint = extractTTLFromText(siswa.emailSiswa || siswa.ttl);
    const resolvedTempat = siswa.tempatLahir || parsedPrint.tempatLahir;
    const resolvedTanggal = siswa.tanggalLahir || parsedPrint.tanggalLahir;
    const studentAge = calculateAge(resolvedTanggal) || calculateAge(siswa.tanggalLahir);
    const ttlPrint = siswa.ttl || (resolvedTempat && resolvedTanggal ? `${resolvedTempat}, ${formatIndonesianDate(resolvedTanggal)}` : (resolvedTempat || (resolvedTanggal ? formatIndonesianDate(resolvedTanggal) : (parsedPrint.ttlDisplay || "-"))));

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Biodata Siswa - ${siswa.nama}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; color: #1e293b; line-height: 1.5; }
            .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
            .header h2 { margin: 0; font-size: 20px; text-transform: uppercase; }
            .header p { margin: 4px 0 0; font-size: 12px; color: #64748b; }
            .title { text-align: center; font-size: 16px; font-weight: bold; text-transform: uppercase; margin-bottom: 20px; text-decoration: underline; }
            .section-title { background: #f1f5f9; padding: 6px 12px; font-weight: bold; font-size: 13px; text-transform: uppercase; margin-top: 18px; margin-bottom: 10px; border-left: 4px solid #2563eb; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 13px; }
            td { padding: 6px 8px; vertical-align: top; }
            td.label { width: 35%; font-weight: bold; color: #334155; }
            td.colon { width: 3%; text-align: center; }
            .footer { margin-top: 40px; text-align: right; font-size: 12px; }
            .sig-space { height: 60px; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>KARTU BIODATA SISWA LENGKAP</h2>
            <p>Sistem Administrasi Kelas & Management Peserta Didik</p>
          </div>

          <div class="title">BIODATA PESERTA DIDIK</div>

          <div class="section-title">A. IDENTITAS DIRI & SEKOLAH</div>
          <table>
            <tr><td class="label">Nama Lengkap Siswa</td><td class="colon">:</td><td><strong>${siswa.nama}</strong></td></tr>
            <tr><td class="label">Jenis Kelamin</td><td class="colon">:</td><td>${siswa.jenisKelamin || "Laki-laki"}</td></tr>
            <tr><td class="label">NISN</td><td class="colon">:</td><td>${siswa.nisn || "-"}</td></tr>
            <tr><td class="label">NIS Local</td><td class="colon">:</td><td>${siswa.nis || "-"}</td></tr>
            <tr><td class="label">Rombel / Kelas</td><td class="colon">:</td><td>${siswa.kelas || "-"}</td></tr>
            <tr><td class="label">Tempat, Tanggal Lahir</td><td class="colon">:</td><td>${ttlPrint}</td></tr>
            <tr><td class="label">Usia Siswa (Hari Ini)</td><td class="colon">:</td><td><strong>${studentAge?.formatted || siswa.usia || "-"}</strong></td></tr>
          </table>

          <div class="section-title">B. IDENTITAS KEPENDUDUKAN & FISIK</div>
          <table>
            <tr><td class="label">NIK (Nomor Induk Kependudukan)</td><td class="colon">:</td><td>${siswa.nik || "-"}</td></tr>
            <tr><td class="label">No. Akte Kelahiran</td><td class="colon">:</td><td>${siswa.akteLahir || "-"}</td></tr>
            <tr><td class="label">Alamat Lengkap Siswa</td><td class="colon">:</td><td>${siswa.alamat || "-"}</td></tr>
            <tr><td class="label">Tinggi Badan</td><td class="colon">:</td><td>${siswa.tinggiBadan ? `${siswa.tinggiBadan} cm` : "-"}</td></tr>
            <tr><td class="label">Berat Badan</td><td class="colon">:</td><td>${siswa.beratBadan ? `${siswa.beratBadan} kg` : "-"}</td></tr>
          </table>

          <div class="section-title">C. DATA ORANG TUA / WALI</div>
          <table>
            <tr><td class="label">Nama Ayah Kandung</td><td class="colon">:</td><td>${siswa.namaAyah || "-"}</td></tr>
            <tr><td class="label">NIK Ayah</td><td class="colon">:</td><td>${siswa.nikAyah || "-"}</td></tr>
            <tr><td class="label">Pekerjaan Ayah</td><td class="colon">:</td><td>${siswa.pekerjaanAyah || "-"}</td></tr>
            <tr><td class="label">Nama Ibu Kandung</td><td class="colon">:</td><td>${siswa.namaIbu || "-"}</td></tr>
            <tr><td class="label">NIK Ibu</td><td class="colon">:</td><td>${siswa.nikIbu || "-"}</td></tr>
            <tr><td class="label">Pekerjaan Ibu</td><td class="colon">:</td><td>${siswa.pekerjaanIbu || "-"}</td></tr>
          </table>

          <div class="footer">
            <p>Dicetak pada: ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
            <div class="sig-space"></div>
            <p><strong>( _______________________ )</strong><br/>Wali Kelas / Petugas Administrasi</p>
          </div>

          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 dark:from-slate-800 dark:to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 skew-x-12 pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center space-x-2 text-amber-300 mb-1">
              <Contact className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-wider">MODUL DATA BIODATA SISWA</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Biodata Lengkap Siswa
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 dark:text-slate-300 mt-1 max-w-2xl">
              {isAdmin 
                ? "Portal Administrasi Master Biodata untuk Seluruh Peserta Didik Sekolah (Akun Admin)." 
                : `Portal Biodata Siswa Kelas Terampu (${assignedKelas.join(", ") || "Guru Kelas"}).`}
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start md:self-auto">
            <span className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center space-x-1.5 shadow-sm border ${
              isAdmin 
                ? "bg-amber-400 text-slate-950 border-amber-300" 
                : "bg-emerald-500 text-white border-emerald-400"
            }`}>
              <ShieldCheck className="w-4 h-4" />
              <span>{isAdmin ? "AKUN ADMIN (SEMUA KELAS)" : "AKUN GURU (KELAS TERAMPU)"}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Info notice for Teacher account */}
      {!isAdmin && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 shadow-xs">
          <div className="flex items-center space-x-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <p className="font-bold">Mode Akun Guru: Akses Edit Biodata</p>
              <p className="text-amber-800/90 dark:text-amber-300/80 text-[11px] mt-0.5">
                Akun Guru hanya dapat melihat dan memperbarui biodata siswa. Penambahan dan penghapusan siswa baru dikelola penuh oleh akun <strong>Administrator</strong>.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-amber-200/80 dark:bg-amber-900 text-amber-950 dark:text-amber-100 font-extrabold text-[10px] shrink-0">
            Khusus Admin
          </span>
        </div>
      )}

      {/* Control Toolbar & Action Buttons */}
      <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Filters & Search */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
            {/* Class Selector Dropdown */}
            <div className="relative shrink-0 w-full sm:w-auto">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                FILTRASI KELAS
              </label>
              <div className="relative">
                <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  value={selectedKelas}
                  onChange={(e) => setSelectedKelas(e.target.value)}
                  className="w-full sm:w-48 pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {isAdmin && <option value="">Semua Kelas (Seluruh Sekolah)</option>}
                  {!isAdmin && !selectedKelas && <option value="">Pilih Kelas Terampu</option>}
                  {filterKelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px] w-full sm:w-auto">
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                PENCARIAN SISWA
              </label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari Nama, NISN, NIS, NIK, atau Email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
                />
                {search && (
                  <button 
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-700">
            {isAdmin && (
              <button
                onClick={handleOpenAddModal}
                className="flex items-center space-x-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Biodata</span>
              </button>
            )}

            {/* Ambil TTL dari Email Lama Button (Admin Only) */}
            {isAdmin && allParsedEmailCount > 0 && (
              <button
                onClick={handleMigrateEmailToTTL}
                disabled={isMigrating}
                title="Ambil dan sinkronkan Tempat & Tanggal Lahir serta hitung usia otomatis dari data email yang sudah diinput sebelumnya"
                className="flex items-center space-x-1.5 px-3 py-2 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700 text-white rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {isMigrating ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-300" />
                )}
                <span>Ambil TTL dari Email</span>
                {eligibleSiswaForMigration.length > 0 && (
                  <span className="px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded-full text-[10px] font-black">
                    {eligibleSiswaForMigration.length}
                  </span>
                )}
              </button>
            )}

            {/* Template & Import / Export */}
            {isAdmin && (
              <button
                onClick={handleDownloadTemplate}
                title="Unduh Format Excel Biodata Lengkap"
                className="flex items-center space-x-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span className="hidden sm:inline">Template</span>
              </button>
            )}

            {isAdmin && (
              <label className="flex items-center space-x-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer">
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">Import Excel</span>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            )}

            <button
              onClick={handleExportExcel}
              className="flex items-center space-x-1.5 px-3 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export Excel</span>
            </button>
          </div>

        </div>

        {/* Counter Summary Bar */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-700/60">
          <div>
            Menampilkan <strong className="text-slate-800 dark:text-white font-bold">{filteredSiswaList.length}</strong> siswa
            {selectedKelas && <span> di Kelas <strong className="text-blue-600 dark:text-blue-400 font-bold">{selectedKelas}</strong></span>}
          </div>
          <div className="text-[11px] font-medium text-slate-400 hidden sm:block">
            * Biodata mencakup 15 kolom data pribadi, sekolah, fisik, dan orang tua.
          </div>
        </div>
      </div>

      {/* Banner Notifikasi: Ekstraksi TTL dari Data Email Sebelumnya */}
      {isAdmin && eligibleSiswaForMigration.length > 0 && (
        <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-blue-500/10 dark:from-indigo-950/40 dark:via-purple-950/40 dark:to-blue-950/40 border border-indigo-200 dark:border-indigo-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start space-x-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <p className="font-extrabold text-xs text-indigo-950 dark:text-indigo-200">
                Terdeteksi {eligibleSiswaForMigration.length} Siswa dengan Tempat & Tanggal Lahir di Kolom Email Sebelumnya
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Sistem dapat secara otomatis mengekstrak Tempat Lahir, Tanggal Lahir, dan menghitung Usia Siswa per hari ini untuk seluruh data sebelumnya dengan sekali klik.
              </p>
            </div>
          </div>
          <button
            onClick={handleMigrateEmailToTTL}
            disabled={isMigrating}
            className="self-start sm:self-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs active:scale-95 transition-all shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isMigrating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4 text-amber-300" />
            )}
            <span>Sinkronkan {eligibleSiswaForMigration.length} Siswa Sekarang</span>
          </button>
        </div>
      )}

      {/* Main Student Data Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        {filteredSiswaList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Tidak Ada Data Siswa Ditemukan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {isAdmin 
                ? "Belum ada biodata siswa untuk filter kelas atau kata kunci pencarian ini. Tambahkan biodata baru atau impor file Excel."
                : "Belum ada biodata siswa untuk filter kelas atau kata kunci pencarian ini. Penambahan siswa baru dikelola oleh akun Administrator."}
            </p>
            {isAdmin && (
              <button
                onClick={handleOpenAddModal}
                className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Siswa Baru</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4 w-12 text-center">No</th>
                  <th className="py-3.5 px-4 min-w-[210px]">Nama Siswa & Tempat Tanggal Lahir (Usia)</th>
                  <th className="py-3.5 px-4 text-center min-w-[110px]">Jenis Kelamin</th>
                  <th className="py-3.5 px-4 min-w-[130px]">NISN / NIS</th>
                  <th className="py-3.5 px-4 min-w-[130px]">NIK & Akte Lahir</th>
                  <th className="py-3.5 px-4 text-center">Kelas</th>
                  <th className="py-3.5 px-4 min-w-[160px]">Data Orang Tua</th>
                  <th className="py-3.5 px-4 min-w-[160px]">Alamat & Fisik</th>
                  <th className="py-3.5 px-4 text-center w-28">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700/60">
                {filteredSiswaList.map((siswa, index) => {
                  const isComplete = Boolean(siswa.nik && siswa.namaAyah && siswa.namaIbu && siswa.alamat);
                  const isPerempuan = (siswa.jenisKelamin || "").toLowerCase() === "perempuan" || (siswa.jenisKelamin || "").toLowerCase() === "p";
                  // Extract TTL from emailSiswa if tempatLahir or tanggalLahir is missing!
                  const parsedEmail = extractTTLFromText(siswa.emailSiswa || siswa.ttl);
                  const effectiveTempat = siswa.tempatLahir || parsedEmail.tempatLahir;
                  const effectiveTanggal = siswa.tanggalLahir || parsedEmail.tanggalLahir;
                  const studentTtl = siswa.ttl || (effectiveTempat && effectiveTanggal 
                    ? `${effectiveTempat}, ${formatIndonesianDate(effectiveTanggal)}` 
                    : (effectiveTempat || (effectiveTanggal ? formatIndonesianDate(effectiveTanggal) : parsedEmail.ttlDisplay)));
                  const studentAge = calculateAge(effectiveTanggal) || calculateAge(siswa.tanggalLahir);
                  const isFromEmail = !siswa.tempatLahir && !siswa.tanggalLahir && parsedEmail.isExtracted;

                  return (
                    <tr 
                      key={siswa.id} 
                      className="hover:bg-blue-50/50 dark:hover:bg-slate-700/40 transition-colors"
                    >
                      <td className="py-3 px-4 text-center font-bold text-slate-500 dark:text-slate-400">
                        {index + 1}
                      </td>

                      {/* Nama Siswa & Tempat Tanggal Lahir (Usia Otomatis) */}
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                          {siswa.nama}
                        </div>
                        {studentTtl ? (
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center space-x-1.5 mt-0.5 font-medium flex-wrap">
                            <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            <span className="truncate max-w-[210px]">{studentTtl}</span>
                            {isFromEmail && (
                              <span 
                                title={`Diekstrak otomatis dari kolom email: ${siswa.emailSiswa}`}
                                className="px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-[9px] font-bold border border-indigo-200 dark:border-indigo-800"
                              >
                                dari email
                              </span>
                            )}
                          </div>
                        ) : null}
                        {studentAge ? (
                          <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/60 dark:to-orange-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 rounded-md text-[10px] font-black shadow-2xs">
                            <Cake className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                            <span>{studentAge.short} (per hari ini)</span>
                          </div>
                        ) : siswa.usia ? (
                          <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 rounded-md text-[10px] font-bold">
                            <span>{siswa.usia}</span>
                          </div>
                        ) : null}
                        {!studentTtl && !studentAge && (
                          <span className="text-[10px] text-slate-400 italic block mt-0.5">TTL belum diisi</span>
                        )}
                      </td>

                      {/* Jenis Kelamin */}
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[11px] inline-block ${
                          isPerempuan 
                            ? "bg-pink-100 text-pink-700 dark:bg-pink-950/80 dark:text-pink-300 border border-pink-200 dark:border-pink-800" 
                            : "bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                        }`}>
                          {isPerempuan ? "Perempuan" : "Laki-laki"}
                        </span>
                      </td>

                      {/* NISN & NIS */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          NISN: {siswa.nisn || "-"}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          NIS: {siswa.nis || "-"}
                        </div>
                      </td>

                      {/* NIK & Akte Lahir */}
                      <td className="py-3 px-4">
                        <div className="text-slate-800 dark:text-slate-200 font-mono text-[11px]">
                          NIK: {siswa.nik || "-"}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Akte: {siswa.akteLahir || "-"}
                        </div>
                      </td>

                      {/* Kelas */}
                      <td className="py-3 px-4 text-center">
                        <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg font-black text-xs inline-block">
                          {siswa.kelas}
                        </span>
                      </td>

                      {/* Data Orang Tua */}
                      <td className="py-3 px-4">
                        <div className="text-[11px] text-slate-800 dark:text-slate-200">
                          <span className="font-semibold text-slate-500 dark:text-slate-400">Ayah:</span> {siswa.namaAyah || "-"}
                        </div>
                        <div className="text-[11px] text-slate-800 dark:text-slate-200">
                          <span className="font-semibold text-slate-500 dark:text-slate-400">Ibu:</span> {siswa.namaIbu || "-"}
                        </div>
                      </td>

                      {/* Alamat & Fisik */}
                      <td className="py-3 px-4">
                        <div className="text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[160px]" title={siswa.alamat}>
                          {siswa.alamat || "-"}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center space-x-2">
                          <span>TB: {siswa.tinggiBadan ? `${siswa.tinggiBadan} cm` : "-"}</span>
                          <span>•</span>
                          <span>BB: {siswa.beratBadan ? `${siswa.beratBadan} kg` : "-"}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          {/* View Detail */}
                          <button
                            onClick={() => setDetailSiswa(siswa)}
                            className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
                            title="Lihat Profile Biodata Lengkap"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => handleOpenEditModal(siswa)}
                            className="p-1.5 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-950/60 rounded-lg transition-colors cursor-pointer"
                            title="Edit Biodata Siswa"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {/* Delete (Admin Only) */}
                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteSiswa(siswa)}
                              className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60 rounded-lg transition-colors cursor-pointer"
                              title="Hapus Biodata Siswa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DETAIL PROFILE MODAL */}
      {detailSiswa && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-5 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-xl font-black">
                  {detailSiswa.nama.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-black">{detailSiswa.nama}</h3>
                  <p className="text-xs text-blue-100">
                    Kelas {detailSiswa.kelas} • NISN: {detailSiswa.nisn || "-"}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setDetailSiswa(null)}
                className="p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Content */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
              
              {/* Section 1: Identitas Sekolah & Kontak */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>1. Identitas Akademik & Sekolah</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-900/70 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 text-xs">
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">Nama Lengkap Siswa</span>
                    <strong className="text-slate-800 dark:text-slate-200 font-bold text-sm">{detailSiswa.nama}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">Rombel / Kelas</span>
                    <strong className="text-blue-600 dark:text-blue-400 font-extrabold">{detailSiswa.kelas}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">Jenis Kelamin</span>
                    <span className={`px-2 py-0.5 rounded-md font-bold text-[11px] inline-block ${
                      (detailSiswa.jenisKelamin || "").toLowerCase() === "perempuan" || (detailSiswa.jenisKelamin || "").toLowerCase() === "p"
                        ? "bg-pink-100 text-pink-700 dark:bg-pink-950/80 dark:text-pink-300" 
                        : "bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300"
                    }`}>
                      {detailSiswa.jenisKelamin || "Laki-laki"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">NISN (Nasional)</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">{detailSiswa.nisn || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">NIS (Sekolah)</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">{detailSiswa.nis || "-"}</span>
                  </div>
                  {(() => {
                    const parsed = extractTTLFromText(detailSiswa.emailSiswa || detailSiswa.ttl);
                    const detailTempat = detailSiswa.tempatLahir || parsed.tempatLahir;
                    const detailTanggal = detailSiswa.tanggalLahir || parsed.tanggalLahir;
                    const detailTtlDisplay = detailSiswa.ttl || (detailTempat && detailTanggal
                      ? `${detailTempat}, ${formatIndonesianDate(detailTanggal)}`
                      : (detailTempat || (detailTanggal ? formatIndonesianDate(detailTanggal) : (parsed.ttlDisplay || "-"))));
                    const currentCalcAge = calculateAge(detailTanggal) || calculateAge(detailSiswa.tanggalLahir);
                    const isFromEmail = !detailSiswa.tempatLahir && !detailSiswa.tanggalLahir && parsed.isExtracted;

                    return (
                      <div className="sm:col-span-2 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-amber-50/50 dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900 p-3.5 rounded-2xl border border-blue-200/80 dark:border-indigo-900/60 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-blue-900 dark:text-blue-300 font-extrabold text-[11px] uppercase flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span>Tempat, Tanggal Lahir &amp; Usia Siswa</span>
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                            Otomatis Dihitung per Hari Ini
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Tempat, Tanggal Lahir</span>
                            <div className="flex items-center gap-2">
                              <strong className="text-slate-800 dark:text-slate-200 text-sm font-extrabold">
                                {detailTtlDisplay}
                              </strong>
                              {isFromEmail && (
                                <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 rounded-md border border-indigo-200 dark:border-indigo-800">
                                  Diekstrak dari Email
                                </span>
                              )}
                            </div>
                          </div>
                          {(currentCalcAge || detailSiswa.usia) && (
                            <div className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                              <Cake className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                              <div>
                                <span className="text-[9px] font-bold block uppercase text-amber-700 dark:text-amber-400">Usia Siswa</span>
                                <span className="text-xs font-black">{currentCalcAge?.formatted || detailSiswa.usia}</span>
                              </div>
                            </div>
                          )}
                        </div>
                        {detailSiswa.emailSiswa && (
                          <div className="pt-1.5 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 border-t border-slate-200/60 dark:border-slate-800/60">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>Data sebelumnya di kolom email: <strong className="text-slate-700 dark:text-slate-300">{detailSiswa.emailSiswa}</strong></span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Section 2: Identitas Pribadi & Fisik */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Contact className="w-4 h-4" />
                  <span>2. Identitas Kependudukan & Fisik</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-900/70 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 text-xs">
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">NIK Siswa</span>
                    <span className="text-slate-800 dark:text-slate-200 font-mono font-bold">{detailSiswa.nik || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">Nomor Akte Lahir</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">{detailSiswa.akteLahir || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">Tinggi Badan</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">{detailSiswa.tinggiBadan ? `${detailSiswa.tinggiBadan} cm` : "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">Berat Badan</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">{detailSiswa.beratBadan ? `${detailSiswa.beratBadan} kg` : "-"}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">Alamat Lengkap Siswa</span>
                    <span className="text-slate-800 dark:text-slate-200 font-medium">{detailSiswa.alamat || "-"}</span>
                  </div>
                </div>
              </div>

              {/* Section 3: Data Orang Tua */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <User className="w-4 h-4" />
                  <span>3. Data Orang Tua / Wali</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Data Ayah */}
                  <div className="bg-slate-50 dark:bg-slate-900/70 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 text-xs space-y-2">
                    <div className="font-extrabold text-blue-600 dark:text-blue-400 border-b border-slate-200 dark:border-slate-700 pb-1">
                      AYAH KANDUNG
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Nama Ayah:</span>
                      <strong className="text-slate-800 dark:text-slate-200">{detailSiswa.namaAyah || "-"}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">NIK Ayah:</span>
                      <span className="text-slate-800 dark:text-slate-200 font-mono">{detailSiswa.nikAyah || "-"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Pekerjaan Ayah:</span>
                      <span className="text-slate-800 dark:text-slate-200">{detailSiswa.pekerjaanAyah || "-"}</span>
                    </div>
                  </div>

                  {/* Data Ibu */}
                  <div className="bg-slate-50 dark:bg-slate-900/70 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 text-xs space-y-2">
                    <div className="font-extrabold text-indigo-600 dark:text-indigo-400 border-b border-slate-200 dark:border-slate-700 pb-1">
                      IBU KANDUNG
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Nama Ibu:</span>
                      <strong className="text-slate-800 dark:text-slate-200">{detailSiswa.namaIbu || "-"}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">NIK Ibu:</span>
                      <span className="text-slate-800 dark:text-slate-200 font-mono">{detailSiswa.nikIbu || "-"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Pekerjaan Ibu:</span>
                      <span className="text-slate-800 dark:text-slate-200">{detailSiswa.pekerjaanIbu || "-"}</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Footer Modal Actions */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <button
                onClick={() => handlePrintBiodata(detailSiswa)}
                className="flex items-center space-x-1.5 px-4 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Biodata PDF</span>
              </button>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    const s = detailSiswa;
                    setDetailSiswa(null);
                    handleOpenEditModal(s);
                  }}
                  className="flex items-center space-x-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit Data</span>
                </button>
                <button
                  onClick={() => setDetailSiswa(null)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-300 transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT FORM MODAL */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-3xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Form Header */}
            <div className="p-5 bg-gradient-to-r from-blue-700 to-indigo-700 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black">
                  {editingSiswa ? `Edit Biodata: ${editingSiswa.nama}` : "Tambah Biodata Siswa Baru"}
                </h3>
                <p className="text-xs text-blue-100">
                  Lengkapi 15 kolom biodata peserta didik sesuai dokumen resmi.
                </p>
              </div>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tab Navigation for Form */}
            <div className="flex border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-1.5 gap-1">
              <button
                type="button"
                onClick={() => setActiveFormTab("sekolah")}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                  activeFormTab === "sekolah"
                    ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                1. Data Sekolah & Utama
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("pribadi")}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                  activeFormTab === "pribadi"
                    ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                2. Data Pribadi & Fisik
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("ortu")}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                  activeFormTab === "ortu"
                    ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                3. Data Orang Tua
              </button>
            </div>

            {/* Form Fields */}
            <form onSubmit={handleSubmitForm}>
              <div className="p-6 max-h-[65vh] overflow-y-auto custom-scrollbar space-y-4">

                {/* TAB 1: DATA SEKOLAH & UTAMA */}
                {activeFormTab === "sekolah" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Nama Lengkap Siswa <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Ahmad Fulan Pratama"
                        value={formData.nama || ""}
                        onChange={(e) => handleChange("nama", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Jenis Kelamin <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.jenisKelamin || "Laki-laki"}
                        onChange={(e) => handleChange("jenisKelamin", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer font-bold"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Rombel / Kelas <span className="text-red-500">*</span>
                      </label>
                      <select
                        required
                        value={formData.kelas || ""}
                        onChange={(e) => handleChange("kelas", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">-- Pilih Kelas --</option>
                        {filterKelasOptions.map((k) => (
                          <option key={k} value={k}>
                            Kelas {k}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        NISN (Nomor Induk Siswa Nasional) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="10 digit NISN (e.g. 0012345678)"
                        value={formData.nisn || ""}
                        onChange={(e) => handleChange("nisn", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        NIS (Nomor Induk Sekolah)
                      </label>
                      <input
                        type="text"
                        placeholder="NIS Lokal Sekolah"
                        value={formData.nis || ""}
                        onChange={(e) => handleChange("nis", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {/* Pengganti Email Siswa: Tempat, Tanggal Lahir & Tampilan Usia Otomatis */}
                    <div className="sm:col-span-2 p-4 bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-purple-50/70 dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900 rounded-2xl border-2 border-blue-200/80 dark:border-indigo-900/60 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <label className="text-xs font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5 uppercase tracking-wider">
                          <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          <span>Tempat, Tanggal Lahir</span>
                        </label>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span>Perhitungan Usia Otomatis per Hari Ini</span>
                        </span>
                      </div>

                      {/* Helper: Ambil Data dari Kolom Email Sebelumnya */}
                      {(formData.emailSiswa || editingSiswa?.emailSiswa) && (
                        <div className="p-3 bg-white/95 dark:bg-slate-800/95 rounded-xl border border-indigo-200 dark:border-indigo-800 shadow-2xs flex items-center justify-between gap-3 flex-wrap">
                          <div className="flex items-center space-x-2.5">
                            <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                              <Mail className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                                Data dari Kolom Email Sebelumnya
                              </span>
                              <span className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                                {formData.emailSiswa || editingSiswa?.emailSiswa}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const raw = formData.emailSiswa || editingSiswa?.emailSiswa;
                              const parsed = extractTTLFromText(raw);
                              if (parsed.tempatLahir) handleChange("tempatLahir", parsed.tempatLahir);
                              if (parsed.tanggalLahir) handleChange("tanggalLahir", parsed.tanggalLahir);
                            }}
                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                            <span>Ambil dari Email Sebelumnya</span>
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Tempat Lahir */}
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Tempat Lahir
                          </label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                              <MapPin className="w-3.5 h-3.5" />
                            </div>
                            <input
                              type="text"
                              placeholder="Kota / Kab. Lahir (contoh: Cirebon)"
                              value={formData.tempatLahir || ""}
                              onChange={(e) => handleChange("tempatLahir", e.target.value)}
                              className="w-full pl-9 pr-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                            />
                          </div>
                        </div>

                        {/* Tanggal Lahir */}
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Tanggal Lahir
                          </label>
                          <div className="relative">
                            <input
                              type="date"
                              max={new Date().toISOString().split("T")[0]}
                              value={formData.tanggalLahir || ""}
                              onChange={(e) => handleChange("tanggalLahir", e.target.value)}
                              className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500 font-medium cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Tool Tempel / Ekstrak Bebas */}
                      <div className="p-2.5 bg-white/70 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700/80 flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Punya format gabungan? Tempel misal: 'Cirebon, 12 Mei 2014' atau '12-05-2014'..."
                          value={quickPasteTTL}
                          onChange={(e) => setQuickPasteTTL(e.target.value)}
                          className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!quickPasteTTL.trim()) return;
                            const parsed = extractTTLFromText(quickPasteTTL);
                            if (parsed.tempatLahir) handleChange("tempatLahir", parsed.tempatLahir);
                            if (parsed.tanggalLahir) handleChange("tanggalLahir", parsed.tanggalLahir);
                            setQuickPasteTTL("");
                          }}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold shrink-0 cursor-pointer transition-colors"
                        >
                          Ekstrak
                        </button>
                      </div>

                      {/* TAMPILAN USIA OTOMATIS SESUAI HARI INI */}
                      <div className="pt-1">
                        {currentAgeInfo ? (
                          <div className="p-3 bg-white/95 dark:bg-slate-800/95 rounded-xl border border-indigo-200 dark:border-indigo-800/80 shadow-xs flex items-center justify-between gap-3 flex-wrap animate-in fade-in zoom-in-95 duration-150">
                            <div className="flex items-center space-x-2.5">
                              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                                <Cake className="w-4 h-4 text-white" />
                              </div>
                              <div>
                                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block uppercase tracking-wider">
                                  Usia Siswa Saat Ini (Per {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })})
                                </span>
                                <span className="text-sm font-black text-indigo-700 dark:text-indigo-300">
                                  {currentAgeInfo.formatted}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2">
                              {formData.tempatLahir && (
                                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/80 px-2.5 py-1 rounded-lg">
                                  {formData.tempatLahir}, {formatIndonesianDate(formData.tanggalLahir)}
                                </span>
                              )}
                              <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 flex items-center gap-1 border border-emerald-200 dark:border-emerald-800">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                <span>Otomatis Terkalkulasi</span>
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3 bg-white/60 dark:bg-slate-800/60 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-xs flex items-center space-x-2.5">
                            <Cake className="w-4 h-4 text-amber-500 shrink-0" />
                            <span className="text-[11px] leading-relaxed">
                              Pilih <strong>Tanggal Lahir</strong> di atas untuk menampilkan perhitungan usia siswa secara otomatis yang disesuaikan dengan hari ini ({new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}).
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: DATA PRIBADI & FISIK */}
                {activeFormTab === "pribadi" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        NIK Siswa (16 Digit)
                      </label>
                      <input
                        type="text"
                        placeholder="Nomor Induk Kependudukan Siswa"
                        value={formData.nik || ""}
                        onChange={(e) => handleChange("nik", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Nomor Akte Kelahiran
                      </label>
                      <input
                        type="text"
                        placeholder="No. Registrasi Akte Lahir"
                        value={formData.akteLahir || ""}
                        onChange={(e) => handleChange("akteLahir", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Tinggi Badan (cm)
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: 152"
                        value={formData.tinggiBadan || ""}
                        onChange={(e) => handleChange("tinggiBadan", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Berat Badan (kg)
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: 43"
                        value={formData.beratBadan || ""}
                        onChange={(e) => handleChange("beratBadan", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Alamat Lengkap Siswa
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Jalan, RT/RW, Dusun, Desa/Kelurahan, Kecamatan"
                        value={formData.alamat || ""}
                        onChange={(e) => handleChange("alamat", e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* TAB 3: DATA ORANG TUA */}
                {activeFormTab === "ortu" && (
                  <div className="space-y-5">
                    {/* Data Ayah */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                      <h4 className="text-xs font-extrabold text-blue-600 dark:text-blue-400 uppercase">
                        A. Data Ayah Kandung
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Nama Ayah
                          </label>
                          <input
                            type="text"
                            placeholder="Nama Lengkap Ayah"
                            value={formData.namaAyah || ""}
                            onChange={(e) => handleChange("namaAyah", e.target.value)}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            NIK Ayah
                          </label>
                          <input
                            type="text"
                            placeholder="NIK Ayah (16 digit)"
                            value={formData.nikAyah || ""}
                            onChange={(e) => handleChange("nikAyah", e.target.value)}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Pekerjaan Ayah
                          </label>
                          <input
                            type="text"
                            placeholder="Pekerjaan Ayah"
                            value={formData.pekerjaanAyah || ""}
                            onChange={(e) => handleChange("pekerjaanAyah", e.target.value)}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Data Ibu */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                      <h4 className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 uppercase">
                        B. Data Ibu Kandung
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Nama Ibu
                          </label>
                          <input
                            type="text"
                            placeholder="Nama Lengkap Ibu"
                            value={formData.namaIbu || ""}
                            onChange={(e) => handleChange("namaIbu", e.target.value)}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            NIK Ibu
                          </label>
                          <input
                            type="text"
                            placeholder="NIK Ibu (16 digit)"
                            value={formData.nikIbu || ""}
                            onChange={(e) => handleChange("nikIbu", e.target.value)}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Pekerjaan Ibu
                          </label>
                          <input
                            type="text"
                            placeholder="Pekerjaan Ibu"
                            value={formData.pekerjaanIbu || ""}
                            onChange={(e) => handleChange("pekerjaanIbu", e.target.value)}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              </div>

              {/* Form Footer */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center space-x-2 text-xs text-slate-500">
                  {activeFormTab !== "sekolah" && (
                    <button
                      type="button"
                      onClick={() => setActiveFormTab(activeFormTab === "ortu" ? "pribadi" : "sekolah")}
                      className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      &laquo; Kembali
                    </button>
                  )}
                  {activeFormTab !== "ortu" && (
                    <button
                      type="button"
                      onClick={() => setActiveFormTab(activeFormTab === "sekolah" ? "pribadi" : "ortu")}
                      className="px-3 py-1.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-xl text-xs font-bold hover:bg-blue-200 transition-colors"
                    >
                      Lanjut &raquo;
                    </button>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-300 transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex items-center space-x-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Biodata</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
