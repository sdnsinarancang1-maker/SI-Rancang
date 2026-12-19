import React, { useState, useMemo, useRef } from "react";
import { 
  Printer, 
  FileText, 
  Download, 
  FileSpreadsheet, 
  Calendar, 
  Coins,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  X,
  Sparkles,
  BarChart3,
  Users
} from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  createExcelWorkbook,
  saveExcelJSWorkbook,
  addStyledTableSheet,
  makeThinBorder,
  setupSheetPrint
} from "../lib/excelHelper";
import { Siswa, Mapel, LogAbsensi, DataNilai, JurnalAgenda, BimbinganWali, Tabungan, InfaqRecord, UserAccount, Pengaturan, Guru, LogAbsensiGuru } from "../types";
import { notifyCetakSuccess, notifyCetakError } from "../lib/swal";
import { getResolvedTitimangsa } from "../lib/titimangsaHelper";

interface PusatLaporanViewProps {
  siswaList: Siswa[];
  mapelList: Mapel[];
  absensiList: LogAbsensi[];
  nilaiList: DataNilai[];
  agendaList: JurnalAgenda[];
  bimbinganList: BimbinganWali[];
  tabunganList?: Tabungan[];
  infaqList?: InfaqRecord[];
  guruList?: Guru[];
  absensiGuruList?: LogAbsensiGuru[];
  currentUser?: UserAccount | null;
  config: Pengaturan;
}

export const PusatLaporanView: React.FC<PusatLaporanViewProps> = ({
  siswaList,
  mapelList,
  absensiList,
  nilaiList,
  agendaList,
  bimbinganList,
  tabunganList = [],
  infaqList = [],
  guruList = [],
  absensiGuruList = [],
  currentUser,
  config
}) => {
  // Global Semester Filter State
  const [selectedSemester, setSelectedSemester] = useState<"semua" | "ganjil" | "genap">("ganjil");

  const [selectedAbsensiKelas, setSelectedAbsensiKelas] = useState("");
  const [selectedAbsensiBulan, setSelectedAbsensiBulan] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [showAbsensiPreview, setShowAbsensiPreview] = useState<boolean>(false);

  // Laporan Total Kehadiran Tiap Bulan Per Kelas
  const [rekapKelasMode, setRekapKelasMode] = useState<"bulanan" | "tahunan">("bulanan");
  const [selectedRekapKelasBulan, setSelectedRekapKelasBulan] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [selectedRekapKelasTahun, setSelectedRekapKelasTahun] = useState<string>(() => String(new Date().getFullYear()));
  const [selectedRekapKelasPeriode, setSelectedRekapKelasPeriode] = useState<"all" | "ganjil" | "genap">("all");
  const [showRekapKelasPreview, setShowRekapKelasPreview] = useState<boolean>(false);

  const [selectedAbsensiGuruBulan, setSelectedAbsensiGuruBulan] = useState<string>(() => new Date().toISOString().slice(0, 7));

  type ExtraPreviewType =
    | "absensi_guru"
    | "tabungan"
    | "infaq"
    | "leger_nilai"
    | "agenda"
    | "bimbingan"
    | "riwayat_absensi"
    | "riwayat_nilai";

  const [activeExtraPreview, setActiveExtraPreview] = useState<ExtraPreviewType | null>(null);
  const previewSectionRef = useRef<HTMLDivElement | null>(null);

  const scrollToPreview = () => {
    setTimeout(() => {
      previewSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const handleToggleAbsensiPreview = () => {
    const next = !showAbsensiPreview;
    setShowAbsensiPreview(next);
    if (next) {
      setShowRekapKelasPreview(false);
      setActiveExtraPreview(null);
      scrollToPreview();
    }
  };

  const handleToggleRekapKelasPreview = () => {
    const next = !showRekapKelasPreview;
    setShowRekapKelasPreview(next);
    if (next) {
      setShowAbsensiPreview(false);
      setActiveExtraPreview(null);
      scrollToPreview();
    }
  };

  const handleToggleExtraPreview = (type: ExtraPreviewType) => {
    const next = activeExtraPreview === type ? null : type;
    setActiveExtraPreview(next);
    if (next) {
      setShowAbsensiPreview(false);
      setShowRekapKelasPreview(false);
      scrollToPreview();
    }
  };

  const [selectedTabunganKelas, setSelectedTabunganKelas] = useState("");
  const [selectedTabunganBulan, setSelectedTabunganBulan] = useState<string>(() => new Date().toISOString().slice(0, 7));

  const [selectedInfaqKelas, setSelectedInfaqKelas] = useState("");
  const [selectedInfaqBulan, setSelectedInfaqBulan] = useState<string>(() => new Date().toISOString().slice(0, 7));

  const [selectedNilaiKelas, setSelectedNilaiKelas] = useState("");
  const [selectedNilaiMapel, setSelectedNilaiMapel] = useState("");

  // Riwayat Harian Absensi Filters
  const [riwayatAbsensiTanggal, setRiwayatAbsensiTanggal] = useState<string>("");
  const [riwayatAbsensiKelas, setRiwayatAbsensiKelas] = useState("");

  // Riwayat Input Nilai Filters
  const [riwayatNilaiKelas, setRiwayatNilaiKelas] = useState("");
  const [riwayatNilaiMapel, setRiwayatNilaiMapel] = useState("");

  // Titimangsa Cetak Laporan (Bisa Di-setting Bebas & Dinamis)
  const [titimangsaTempat, setTitimangsaTempat] = useState<string>(() => 
    config.Titimangsa_Tempat || config.Tempat_Tanda_Tangan || config.Kota || "Cirebon"
  );
  const [titimangsaOpsi, setTitimangsaOpsi] = useState<"otomatis" | "manual" | "akhir_bulan">(() => 
    config.Titimangsa_Opsi || "otomatis"
  );
  const [titimangsaTanggalManual, setTitimangsaTanggalManual] = useState<string>(() => 
    config.Titimangsa_Tanggal_Manual || ""
  );

  const normalizeKey = (val?: string) => (val || "").trim().replace(/\s+/g, " ").toLowerCase();

  const kelasOptions = useMemo(() => {
    const map = new Map<string, string>();
    const addKelas = (k?: string) => {
      if (!k) return;
      const trimmed = k.trim();
      if (!trimmed) return;
      const key = normalizeKey(trimmed);
      if (!map.has(key)) map.set(key, trimmed);
    };
    siswaList.forEach((s) => addKelas(s.kelas));
    absensiList.forEach((a) => addKelas(a.kelas));
    nilaiList.forEach((n) => addKelas(n.kelas));
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, "id", { numeric: true, sensitivity: "base" }));
  }, [siswaList, absensiList, nilaiList]);

  const tahunOptions = useMemo(() => {
    const set = new Set<string>([String(new Date().getFullYear()), "2026", "2027"]);
    absensiList.forEach((a) => {
      const d = a.waktu || a.tanggal;
      if (d && /^\d{4}/.test(d)) set.add(d.slice(0, 4));
      if (a.tahun) set.add(String(a.tahun));
    });
    return Array.from(set).sort();
  }, [absensiList]);

  // Helper function to filter records by semester
  const filterBySemester = <T extends { tanggal?: string; waktu?: string; created?: string; semester?: string }>(
    item: T,
    sem: "semua" | "ganjil" | "genap"
  ): boolean => {
    if (sem === "semua") return true;

    // Check direct semester string if populated
    if (item.semester) {
      if (sem === "ganjil" && item.semester.toLowerCase().includes("ganjil")) return true;
      if (sem === "genap" && item.semester.toLowerCase().includes("genap")) return true;
    }

    // Check date range
    const dateStr = item.waktu || item.tanggal || item.created;
    if (!dateStr) return true;

    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return true;

    const year = d.getFullYear();
    const month = d.getMonth() + 1; // 1-12

    if (sem === "ganjil") {
      // Juli - Desember 2026
      return year === 2026 && month >= 7 && month <= 12;
    } else if (sem === "genap") {
      // Januari - Juni 2027
      return year === 2027 && month >= 1 && month <= 6;
    }

    return true;
  };

  const getSemesterLabel = (sem: "semua" | "ganjil" | "genap") => {
    if (sem === "ganjil") return "SEMESTER GANJIL TA 2026/2027 (JULI - DESEMBER 2026)";
    if (sem === "genap") return "SEMESTER GENAP TA 2026/2027 (JANUARI - JUNI 2027)";
    return "SEMUA PERIODE";
  };

  // Helper to generate official PDF Header & Footer
  const applyOfficialKop = (doc: jsPDF, title: string, isLandscape = false) => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const centerX = pageWidth / 2;

    const pemerintah = (config.Pemerintah || "PEMERINTAH KABUPATEN / KOTA").toUpperCase();
    const sekolah = (config.Nama_Sekolah || "SD NEGERI SINARANCANG").toUpperCase();
    const alamat = config.Alamat_Sekolah || "Jalan Pendidikan No. 1";
    const logoKiri = config.Logo_Kiri || config.Logo_Sekolah || "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU";
    const logoKanan = config.Logo_Kanan || config.Logo_Sekolah || "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU";

    const logoSize = 20;

    // 1. Top-Left Logo Image (Pemda / Dinas)
    if (logoKiri) {
      const logoX = 14;
      try {
        doc.addImage(logoKiri, "PNG", logoX, 10, logoSize, logoSize);
      } catch {
        try {
          doc.addImage(logoKiri, "JPEG", logoX, 10, logoSize, logoSize);
        } catch (e) {
          console.warn("Notice: PDF logo kiri addImage handled gracefully", e);
        }
      }
    }

    // 2. Top-Right Logo Image (Sekolah / Gugus)
    if (logoKanan) {
      const logoRightX = pageWidth - 14 - logoSize;
      try {
        doc.addImage(logoKanan, "PNG", logoRightX, 10, logoSize, logoSize);
      } catch {
        try {
          doc.addImage(logoKanan, "JPEG", logoRightX, 10, logoSize, logoSize);
        } catch (e) {
          console.warn("Notice: PDF logo kanan addImage handled gracefully", e);
        }
      }
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(pemerintah, centerX, 15, { align: "center" });
    doc.text("DINAS PENDIDIKAN DAN KEBUDAYAAN", centerX, 21, { align: "center" });

    doc.setFontSize(13.5);
    doc.text(sekolah, centerX, 28, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(alamat, centerX, 34, { align: "center" });

    // Double dividing line
    doc.setLineWidth(1);
    doc.line(10, 38, pageWidth - 10, 38);
    doc.setLineWidth(0.3);
    doc.line(10, 39.5, pageWidth - 10, 39.5);

    // Document Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(title.toUpperCase(), centerX, 48, { align: "center" });
  };

  const applySignatures = (doc: jsPDF, lastY: number, reportMonthYear?: string) => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    let y = lastY + 20;
    if (y > pageHeight - 50) {
      doc.addPage();
      y = 20;
    }

    const kepsek = config.Nama_Kepsek || "Nama Kepala Sekolah, M.Pd.";
    const nipKepsek = config.NIP_Kepsek || "";
    const namaGuru = currentUser?.nama || config.Nama_Guru || "Nama Guru Pengampu";
    const nipGuru = currentUser?.nip || config.NIP_Guru || "";

    // Resolve titimangsa dynamically based on user config and on-the-fly settings!
    const effectiveTitimangsaConfig: Pengaturan = {
      ...config,
      Titimangsa_Tempat: titimangsaTempat,
      Titimangsa_Opsi: titimangsaOpsi,
      Titimangsa_Tanggal_Manual: titimangsaTanggalManual
    };
    const resolvedTitimangsa = getResolvedTitimangsa(effectiveTitimangsaConfig, reportMonthYear);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    // Left Signature (Kepala Sekolah)
    doc.text("Mengetahui,", 20, y);
    doc.text("Kepala Sekolah,", 20, y + 5);

    // Cap Stempel Sekolah jika ada
    if (config.Cap_Sekolah) {
      try {
        doc.addImage(config.Cap_Sekolah, "PNG", 14, y + 7, 24, 24);
      } catch (e) {
        console.warn("Notice: PDF cap addImage handled gracefully", e);
      }
    }

    // Tanda Tangan Kepala Sekolah jika ada
    if (config.Ttd_Kepsek) {
      try {
        doc.addImage(config.Ttd_Kepsek, "PNG", 24, y + 8, 32, 18);
      } catch (e) {
        console.warn("Notice: PDF ttd addImage handled gracefully", e);
      }
    }

    doc.setFont("helvetica", "bold");
    doc.text(kepsek, 20, y + 30);
    doc.setFont("helvetica", "normal");
    if (nipKepsek) doc.text("NIP. " + nipKepsek, 20, y + 36);

    // Right Signature (Guru) with custom dynamic titimangsa
    const rightX = pageWidth - 60;
    doc.text(resolvedTitimangsa.fullTitimangsa, rightX, y, { align: "center" });
    doc.text("Guru Mata Pelajaran / Wali", rightX, y + 5, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.text(namaGuru, rightX, y + 30, { align: "center" });
    doc.setFont("helvetica", "normal");
    if (nipGuru) doc.text("NIP. " + nipGuru, rightX, y + 36, { align: "center" });
  };

  // Helper to get Sundays (Hari Minggu) in a given month (1-12)
  const getSundaysInMonth = (year: number, month: number): Set<number> => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const sundays = new Set<number>();
    for (let d = 1; d <= daysInMonth; d++) {
      const dObj = new Date(year, month - 1, d, 12, 0, 0);
      if (dObj.getDay() === 0) {
        sundays.add(d);
      }
    }
    return sundays;
  };

  // 1. Export Absensi Rekap PDF (Perbulan Pertanggal) dengan Blok Warna Merah pada Hari Minggu
  const handleExportAbsensiPDF = () => {
    if (!selectedAbsensiKelas) {
      notifyCetakError("Pilih kelas terlebih dahulu!");
      return;
    }

    try {
      const selectedBulanVal = selectedAbsensiBulan || new Date().toISOString().slice(0, 7);
      const [yearStr, monthStr] = selectedBulanVal.split("-");
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10); // 1 - 12
      const daysInMonth = new Date(year, month, 0).getDate();

      const monthNamesIndo = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      const namaBulanIndo = monthNamesIndo[month - 1] || "";

      // Deteksi hari Minggu dalam bulan yang dipilih
      const sundayDays = getSundaysInMonth(year, month);

      // Filter absensi for selected class and month (YYYY-MM), normalized & newest first
      const targetKelasKey = normalizeKey(selectedAbsensiKelas);
      const filteredAbsensi = absensiList
        .filter((a) => {
          if (normalizeKey(a.kelas) !== targetKelasKey) return false;
          const recordDate = a.waktu || a.tanggal;
          return recordDate && recordDate.startsWith(selectedBulanVal);
        })
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      const doc = new jsPDF("l", "mm", "a4");
      const semTitle = selectedSemester === "ganjil" ? " (SEMESTER GANJIL TA 2026/2027)" : selectedSemester === "genap" ? " (SEMESTER GENAP TA 2026/2027)" : "";
      applyOfficialKop(doc, `REKAPITULASI ABSENSI BULANAN SISWA${semTitle}`, true);

      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text(`Kelas: ${selectedAbsensiKelas} | Bulan: ${namaBulanIndo.toUpperCase()} ${year} | Hari Minggu: Diblok Warna Merah`, 15, 54);

      const students = siswaList
        .filter((s) => normalizeKey(s.kelas) === targetKelasKey)
        .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));

      // Header row: No, NISN, Nama, 1..daysInMonth, H, S, I, A, %
      const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      const headRow = ["No", "NISN", "Nama Siswa", ...dayHeaders, "H", "S", "I", "A", "%"];

      const tableBody = students.map((s, idx) => {
        const sNameKey = normalizeKey(s.nama);
        const studentRecords = filteredAbsensi.filter(
          (a) =>
            a.idSiswa === s.id ||
            (s.nisn && a.idSiswa === s.nisn) ||
            (sNameKey && normalizeKey(a.namaSiswa) === sNameKey)
        );

        const dayStatusMap: Record<number, string> = {};
        let H = 0, S = 0, I = 0, A = 0;

        studentRecords.forEach((r) => {
          const rDate = r.waktu || r.tanggal;
          if (rDate && rDate.startsWith(selectedBulanVal)) {
            const dayNum = parseInt(rDate.split("-")[2], 10);
            if (!isNaN(dayNum) && dayNum >= 1 && dayNum <= daysInMonth && !dayStatusMap[dayNum]) {
              if (r.status === "Hadir") {
                dayStatusMap[dayNum] = ".";
                H++;
              } else if (r.status === "Sakit") {
                dayStatusMap[dayNum] = "S";
                S++;
              } else if (r.status === "Izin") {
                dayStatusMap[dayNum] = "I";
                I++;
              } else if (r.status === "Alpa") {
                dayStatusMap[dayNum] = "A";
                A++;
              }
            }
          }
        });

        const dayCells = Array.from({ length: daysInMonth }, (_, i) => {
          const dayNum = i + 1;
          const status = dayStatusMap[dayNum];
          if (status) return status;
          if (sundayDays.has(dayNum)) return ""; // Hari Minggu diblok warna merah
          return "";
        });
        const totalRecorded = H + S + I + A;
        const pct = totalRecorded > 0 ? `${Math.round((H / totalRecorded) * 100)}%` : "0%";

        return [idx + 1, s.nisn || "-", s.nama, ...dayCells, H, S, I, A, pct];
      });

      // Build column width styles - ensure every date column (1..daysInMonth) is fully visible
      const dayWidth = daysInMonth > 30 ? 5.5 : 6;
      const dayColStyles: Record<number, any> = {};
      for (let i = 0; i < daysInMonth; i++) {
        const dayNum = i + 1;
        const isSun = sundayDays.has(dayNum);
        dayColStyles[3 + i] = { 
          halign: "center", 
          cellWidth: dayWidth,
          ...(isSun ? { fillColor: [254, 202, 202], textColor: [153, 27, 27], fontStyle: "bold" } : {})
        };
      }
      const hIdx = 3 + daysInMonth;
      dayColStyles[hIdx] = { halign: "center", fontStyle: "bold", fillColor: [220, 252, 231], cellWidth: 7 }; // H
      dayColStyles[hIdx + 1] = { halign: "center", fontStyle: "bold", fillColor: [254, 240, 138], cellWidth: 7 }; // S
      dayColStyles[hIdx + 2] = { halign: "center", fontStyle: "bold", fillColor: [224, 242, 254], cellWidth: 7 }; // I
      dayColStyles[hIdx + 3] = { halign: "center", fontStyle: "bold", fillColor: [254, 226, 226], cellWidth: 7 }; // A
      dayColStyles[hIdx + 4] = { halign: "center", fontStyle: "bold", cellWidth: 10 }; // %

      autoTable(doc, {
        startY: 58,
        margin: { left: 8, right: 8 },
        head: [headRow],
        body: tableBody,
        theme: "grid",
        headStyles: { 
          fillColor: [30, 58, 138], 
          textColor: 255, 
          fontStyle: "bold", 
          fontSize: 6, 
          halign: "center", 
          valign: "middle", 
          cellPadding: 0.8 
        },
        styles: { fontSize: 6, cellPadding: 0.8, overflow: "visible", valign: "middle" },
        columnStyles: {
          0: { cellWidth: 7, halign: "center" }, // No
          1: { cellWidth: 18, halign: "center" }, // NISN
          2: { cellWidth: 32 }, // Nama
          ...dayColStyles
        },
        didParseCell: (data) => {
          // Blok warna merah pada hari Minggu
          const colIdx = data.column.index;
          if (colIdx >= 3 && colIdx < 3 + daysInMonth) {
            const dayNum = colIdx - 3 + 1;
            if (sundayDays.has(dayNum)) {
              if (data.section === "head") {
                // Header tanggal hari Minggu diblok merah pekat
                data.cell.styles.fillColor = [220, 38, 38]; // Red 600
                data.cell.styles.textColor = [255, 255, 255];
                data.cell.styles.fontStyle = "bold";
              } else if (data.section === "body") {
                // Kolom sel hari Minggu diblok warna merah
                data.cell.styles.fillColor = [254, 202, 202]; // Red 200
                data.cell.styles.textColor = [153, 27, 27]; // Red 900
                data.cell.styles.fontStyle = "bold";
              }
            } else if (data.section === "body" && data.cell.raw === ".") {
              data.cell.styles.fontStyle = "bold";
              data.cell.styles.fontSize = 8;
            }
          }
        }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(30, 41, 59);
      doc.text("Keterangan: ( . ) = Hadir  |  S = Sakit  |  I = Izin  |  A = Alpa", 10, finalY + 4);
      doc.setFont("helvetica", "bolditalic");
      doc.setTextColor(220, 38, 38);
      doc.text("* Catatan Khusus: Kolom bertanda / diblok warna merah adalah Hari Minggu (Libur Mingguan Sekolah).", 10, finalY + 8);
      doc.setTextColor(0, 0, 0);

      applySignatures(doc, finalY + 10, selectedBulanVal);

      doc.save(`Laporan_Absensi_Bulanan_${selectedAbsensiKelas}_${selectedBulanVal}.pdf`);
      notifyCetakSuccess(`Laporan Absensi Bulanan Kelas ${selectedAbsensiKelas} (${namaBulanIndo} ${year}) berhasil diunduh! Kolom hari Minggu diblok warna merah.`);
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Laporan Absensi.");
    }
  };

  // Export Absensi Rekap Bulanan ke Excel (.xlsx) dengan border, lebar kolom, dan blok merah Hari Minggu
  const handleExportAbsensiExcel = async () => {
    if (!selectedAbsensiKelas) {
      notifyCetakError("Pilih kelas terlebih dahulu!");
      return;
    }
    try {
      const selectedBulanVal = selectedAbsensiBulan || new Date().toISOString().slice(0, 7);
      const [yearStr, monthStr] = selectedBulanVal.split("-");
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);
      const daysInMonth = new Date(year, month, 0).getDate();

      const bulanNames = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      const namaBulanIndo = bulanNames[month - 1] || monthStr;
      const sundayDays = getSundaysInMonth(year, month);

      const targetKelasKey = normalizeKey(selectedAbsensiKelas);
      const filteredAbsensi = absensiList
        .filter((a) => {
          if (normalizeKey(a.kelas) !== targetKelasKey) return false;
          const recordDate = a.waktu || a.tanggal;
          return recordDate && recordDate.startsWith(selectedBulanVal);
        })
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      const students = siswaList
        .filter((s) => normalizeKey(s.kelas) === targetKelasKey)
        .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));

      const wb = createExcelWorkbook();
      const ws = wb.addWorksheet("Rekap_Absensi");
      const totalCols = 3 + daysInMonth + 5; // No, NISN, Nama, days..., H, S, I, A, %

      // Kop Sekolah & Judul
      const semTitle =
        selectedSemester === "ganjil"
          ? " (SEMESTER GANJIL TA 2026/2027)"
          : selectedSemester === "genap"
          ? " (SEMESTER GENAP TA 2026/2027)"
          : "";
      const kopLines: Array<{ text: string; size: number; bold: boolean; color: string }> = [
        { text: (config.Pemerintah || "PEMERINTAH KABUPATEN / KOTA").toUpperCase(), size: 10.5, bold: true, color: "FF0F172A" },
        { text: "DINAS PENDIDIKAN DAN KEBUDAYAAN", size: 10.5, bold: true, color: "FF0F172A" },
        { text: (config.Nama_Sekolah || "SD NEGERI SINARANCANG").toUpperCase(), size: 13, bold: true, color: "FF1E3A8A" },
        { text: config.Alamat_Sekolah || "Jalan Pendidikan No. 1", size: 8.5, bold: false, color: "FF475569" },
        { text: `REKAPITULASI ABSENSI BULANAN SISWA${semTitle}`, size: 11, bold: true, color: "FF0F172A" },
        { text: `Kelas: ${selectedAbsensiKelas}  |  Bulan: ${namaBulanIndo.toUpperCase()} ${year}  |  Hari Minggu: Diblok Warna Merah`, size: 9, bold: true, color: "FF334155" }
      ];

      let currRow = 1;
      kopLines.forEach((line, idx) => {
        ws.mergeCells(currRow, 1, currRow, totalCols);
        const c = ws.getCell(currRow, 1);
        c.value = line.text;
        c.font = { name: "Arial", size: line.size, bold: line.bold, color: { argb: line.color } };
        c.alignment = { horizontal: "center", vertical: "middle" };
        if (idx === 3) {
          for (let col = 1; col <= totalCols; col++) {
            ws.getCell(currRow, col).border = { bottom: { style: "double", color: { argb: "FF0F172A" } } };
          }
        }
        ws.getRow(currRow).height = idx === 2 ? 21 : idx === 4 ? 20 : 16;
        currRow++;
      });

      ws.getRow(currRow).height = 6;
      currRow++;

      // Header Table
      const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      const headRow = ["No", "NISN", "Nama Siswa", ...dayHeaders, "H", "S", "I", "A", "%"];
      const hdrExcelRow = ws.getRow(currRow);
      hdrExcelRow.height = 24;
      const thinBorder = makeThinBorder("FF1E293B");

      headRow.forEach((h, i) => {
        const cell = hdrExcelRow.getCell(i + 1);
        cell.value = h;
        const isDayCol = i >= 3 && i < 3 + daysInMonth;
        const dayNum = i - 3 + 1;
        const isSun = isDayCol && sundayDays.has(dayNum);

        cell.font = { name: "Arial", size: 8.5, bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: isSun ? "FFDC2626" : "FF1E3A8A" }
        };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = thinBorder;
      });
      currRow++;

      // Student Data Rows
      students.forEach((s, idx) => {
        const studentRecords = filteredAbsensi.filter(
          (a) => a.idSiswa === s.id || a.idSiswa === s.nisn
        );

        const dayStatusMap: Record<number, string> = {};
        let H = 0, S = 0, I = 0, A = 0;

        studentRecords.forEach((r) => {
          const rDate = r.waktu || r.tanggal;
          if (rDate && rDate.startsWith(selectedBulanVal)) {
            const dayNum = parseInt(rDate.split("-")[2], 10);
            if (!isNaN(dayNum) && dayNum >= 1 && dayNum <= daysInMonth) {
              if (r.status === "Hadir") { dayStatusMap[dayNum] = "."; H++; }
              else if (r.status === "Sakit") { dayStatusMap[dayNum] = "S"; S++; }
              else if (r.status === "Izin") { dayStatusMap[dayNum] = "I"; I++; }
              else if (r.status === "Alpa") { dayStatusMap[dayNum] = "A"; A++; }
            }
          }
        });

        const dayCells = Array.from({ length: daysInMonth }, (_, i) => {
          const dayNum = i + 1;
          return dayStatusMap[dayNum] || "";
        });

        const total = H + S + I + A;
        const pct = total > 0 ? `${Math.round((H / total) * 100)}%` : "0%";
        const rowVals: Array<string | number> = [
          idx + 1,
          s.nisn || "-",
          s.nama,
          ...dayCells,
          H,
          S,
          I,
          A,
          pct
        ];

        const excelRow = ws.getRow(currRow);
        excelRow.height = 19;
        const isAlt = idx % 2 === 1;
        const hColIdx = 3 + daysInMonth;

        rowVals.forEach((val, cIdx) => {
          const cell = excelRow.getCell(cIdx + 1);
          cell.value = val;
          const isDayCol = cIdx >= 3 && cIdx < 3 + daysInMonth;
          const dayNum = cIdx - 3 + 1;
          const isSun = isDayCol && sundayDays.has(dayNum);

          let bgArgb: string | undefined = isAlt ? "FFF8FAFC" : undefined;
          let fontColor = "FF0F172A";
          let isBold = false;
          let fontSize = 8.5;

          if (isSun) {
            bgArgb = "FFFECACA";
            fontColor = "FF991B1B";
            isBold = true;
          } else if (isDayCol && val === ".") {
            isBold = true;
            fontSize = 11;
          } else if (cIdx === hColIdx) {
            bgArgb = "FFDCFCE7";
            isBold = true;
          } else if (cIdx === hColIdx + 1) {
            bgArgb = "FFFEF08A";
            isBold = true;
          } else if (cIdx === hColIdx + 2) {
            bgArgb = "FFE0F2FE";
            isBold = true;
          } else if (cIdx === hColIdx + 3) {
            bgArgb = "FFFEE2E2";
            isBold = true;
          } else if (cIdx === hColIdx + 4) {
            isBold = true;
          }

          cell.font = { name: "Arial", size: fontSize, bold: isBold, color: { argb: fontColor } };
          if (bgArgb) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgArgb } };
          }
          cell.alignment = {
            horizontal: cIdx === 2 ? "left" : "center",
            vertical: "middle",
            wrapText: cIdx === 2
          };
          cell.border = thinBorder;
        });
        currRow++;
      });

      // Legend & Notes
      currRow++;
      ws.mergeCells(currRow, 1, currRow, totalCols);
      ws.getCell(currRow, 1).value = "Keterangan: ( . ) = Hadir  |  S = Sakit  |  I = Izin  |  A = Alpa";
      ws.getCell(currRow, 1).font = { name: "Arial", size: 8.5, bold: true, color: { argb: "FF1E293B" } };
      currRow++;

      ws.mergeCells(currRow, 1, currRow, totalCols);
      ws.getCell(currRow, 1).value = "* Catatan Khusus: Kolom diblok warna merah adalah Hari Minggu (Libur Mingguan Sekolah).";
      ws.getCell(currRow, 1).font = { name: "Arial", size: 8.5, bold: true, italic: true, color: { argb: "FFDC2626" } };
      currRow += 2;

      // Signatures matching PDF
      const effectiveTitimangsaConfig: Pengaturan = {
        ...config,
        Titimangsa_Tempat: titimangsaTempat,
        Titimangsa_Opsi: titimangsaOpsi,
        Titimangsa_Tanggal_Manual: titimangsaTanggalManual
      };
      const resolvedTitimangsa = getResolvedTitimangsa(effectiveTitimangsaConfig, selectedBulanVal);
      const kepsek = config.Nama_Kepsek || "Nama Kepala Sekolah, M.Pd.";
      const nipKepsek = config.NIP_Kepsek || "-";
      const namaGuru = currentUser?.nama || config.Nama_Guru || "Nama Guru Pengampu";
      const nipGuru = currentUser?.nip || config.NIP_Guru || "-";

      ws.mergeCells(currRow, 2, currRow, 6);
      ws.getCell(currRow, 2).value = "Mengetahui,";
      ws.getCell(currRow, 2).font = { name: "Arial", size: 9 };
      ws.mergeCells(currRow + 1, 2, currRow + 1, 6);
      ws.getCell(currRow + 1, 2).value = "Kepala Sekolah,";
      ws.getCell(currRow + 1, 2).font = { name: "Arial", size: 9 };
      ws.mergeCells(currRow + 5, 2, currRow + 5, 6);
      ws.getCell(currRow + 5, 2).value = kepsek;
      ws.getCell(currRow + 5, 2).font = { name: "Arial", size: 9, bold: true, underline: true };
      ws.mergeCells(currRow + 6, 2, currRow + 6, 6);
      ws.getCell(currRow + 6, 2).value = `NIP. ${nipKepsek}`;
      ws.getCell(currRow + 6, 2).font = { name: "Arial", size: 9 };

      const rightStartCol = Math.max(8, totalCols - 10);
      ws.mergeCells(currRow, rightStartCol, currRow, totalCols);
      ws.getCell(currRow, rightStartCol).value = resolvedTitimangsa.fullTitimangsa;
      ws.getCell(currRow, rightStartCol).font = { name: "Arial", size: 9 };
      ws.getCell(currRow, rightStartCol).alignment = { horizontal: "center" };

      ws.mergeCells(currRow + 1, rightStartCol, currRow + 1, totalCols);
      ws.getCell(currRow + 1, rightStartCol).value = "Guru Mata Pelajaran / Wali,";
      ws.getCell(currRow + 1, rightStartCol).font = { name: "Arial", size: 9 };
      ws.getCell(currRow + 1, rightStartCol).alignment = { horizontal: "center" };

      ws.mergeCells(currRow + 5, rightStartCol, currRow + 5, totalCols);
      ws.getCell(currRow + 5, rightStartCol).value = namaGuru;
      ws.getCell(currRow + 5, rightStartCol).font = { name: "Arial", size: 9, bold: true, underline: true };
      ws.getCell(currRow + 5, rightStartCol).alignment = { horizontal: "center" };

      ws.mergeCells(currRow + 6, rightStartCol, currRow + 6, totalCols);
      ws.getCell(currRow + 6, rightStartCol).value = `NIP. ${nipGuru}`;
      ws.getCell(currRow + 6, rightStartCol).font = { name: "Arial", size: 9 };
      ws.getCell(currRow + 6, rightStartCol).alignment = { horizontal: "center" };

      // Column widths matching PDF proportions
      ws.getColumn(1).width = 4.5;
      ws.getColumn(2).width = 14;
      ws.getColumn(3).width = 28;
      for (let d = 1; d <= daysInMonth; d++) {
        ws.getColumn(3 + d).width = 3.6;
      }
      ws.getColumn(3 + daysInMonth + 1).width = 5;
      ws.getColumn(3 + daysInMonth + 2).width = 5;
      ws.getColumn(3 + daysInMonth + 3).width = 5;
      ws.getColumn(3 + daysInMonth + 4).width = 5;
      ws.getColumn(3 + daysInMonth + 5).width = 7.5;

      setupSheetPrint(ws, "landscape", 0);
      await saveExcelJSWorkbook(wb, `Rekap_Absensi_${selectedAbsensiKelas}_${selectedBulanVal}.xlsx`);
      notifyCetakSuccess(`Rekap Absensi Excel Kelas ${selectedAbsensiKelas} berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError("Gagal mengekspor data absensi ke Excel.");
    }
  };

  // 2. Export Leger Nilai PDF
  const handleExportLegerPDF = () => {
    if (!selectedNilaiKelas || !selectedNilaiMapel) {
      notifyCetakError("Pilih kelas dan mata pelajaran terlebih dahulu!");
      return;
    }

    try {
      const doc = new jsPDF("l", "mm", "a4");
      const semTitle = selectedSemester === "ganjil" ? " (SEMESTER GANJIL TA 2026/2027)" : selectedSemester === "genap" ? " (SEMESTER GENAP TA 2026/2027)" : "";
      applyOfficialKop(doc, `LEGER NILAI AKADEMIK - KELAS ${selectedNilaiKelas}${semTitle}`, true);

      doc.setFontSize(9);
      doc.text(`Mata Pelajaran: ${selectedNilaiMapel}`, 15, 55);

      const targetKelasKey = normalizeKey(selectedNilaiKelas);
      const targetMapelKey = normalizeKey(selectedNilaiMapel);
      const students = siswaList
        .filter((s) => normalizeKey(s.kelas) === targetKelasKey)
        .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
      const rawGrades = nilaiList
        .filter(
          (n) =>
            normalizeKey(n.kelas) === targetKelasKey &&
            normalizeKey(n.mapel) === targetMapelKey &&
            filterBySemester(n, selectedSemester)
        )
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      const testTypes = Array.from(
        new Set<string>(rawGrades.map((g) => String(g.jenis || "")).filter(Boolean))
      ).sort();

      const headCols = ["No", "NISN", "Nama Siswa", ...testTypes, "Total", "Rata-rata"];

      const tableBody = students.map((s, idx) => {
        const sNameKey = normalizeKey(s.nama);
        const studentGrades = rawGrades.filter(
          (g) =>
            g.idSiswa === s.id ||
            (s.nisn && g.idSiswa === s.nisn) ||
            (sNameKey && normalizeKey(g.namaSiswa) === sNameKey)
        );
        let sum = 0;
        let count = 0;

        const gradeVals = testTypes.map((t) => {
          const found = studentGrades.find((g) => normalizeKey(g.jenis) === normalizeKey(t));
          if (found && found.nilai !== "" && found.nilai !== undefined && !isNaN(Number(found.nilai))) {
            const num = Number(found.nilai);
            sum += num;
            count++;
            return num;
          }
          return "-";
        });

        const avg = count > 0 ? Math.round(sum / count) : 0;

        return [idx + 1, s.nisn, s.nama, ...gradeVals, sum, avg];
      });

      autoTable(doc, {
        startY: 60,
        head: [headCols],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold" },
        styles: { fontSize: 8, cellPadding: 2.5 }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      applySignatures(doc, finalY);

      doc.save(`Leger_Nilai_${selectedNilaiKelas}_${selectedNilaiMapel}_${selectedSemester}.pdf`);
      notifyCetakSuccess(`Leger Nilai Kelas ${selectedNilaiKelas} berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Leger Nilai.");
    }
  };

  // 3. Export Agenda Mengajar PDF
  const handleExportAgendaPDF = () => {
    try {
      const doc = new jsPDF("l", "mm", "a4");
      const semTitle = selectedSemester === "ganjil" ? " (SEMESTER GANJIL TA 2026/2027)" : selectedSemester === "genap" ? " (SEMESTER GENAP TA 2026/2027)" : "";
      applyOfficialKop(doc, `JURNAL AGENDA MENGAJAR HARIAN GURU${semTitle}`, true);

      const filteredAgenda = agendaList.filter((a) => filterBySemester(a, selectedSemester));

      const tableBody = filteredAgenda.map((a, idx) => [
        idx + 1,
        a.tanggal,
        a.jam,
        `${a.kelas} - ${a.mapel}`,
        a.materi,
        a.status,
        a.absenSiswa || "-",
        a.ket || "-"
      ]);

      autoTable(doc, {
        startY: 55,
        head: [["No", "Tanggal", "Jam", "Kelas & Mapel", "Materi Pembelajaran", "Status", "Absen Siswa", "Keterangan"]],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold" },
        styles: { fontSize: 8, cellPadding: 2.5 }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      applySignatures(doc, finalY);

      doc.save(`Jurnal_Agenda_Mengajar_${selectedSemester}.pdf`);
      notifyCetakSuccess("Jurnal Agenda Mengajar berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Jurnal Agenda.");
    }
  };

  // 4. Export Bimbingan Wali PDF
  const handleExportBimbinganPDF = () => {
    try {
      const doc = new jsPDF("l", "mm", "a4");
      const semTitle = selectedSemester === "ganjil" ? " (SEMESTER GANJIL TA 2026/2027)" : selectedSemester === "genap" ? " (SEMESTER GENAP TA 2026/2027)" : "";
      applyOfficialKop(doc, `LAPORAN CATATAN BIMBINGAN GURU WALI${semTitle}`, true);

      const filteredBimbingan = bimbinganList.filter((b) => filterBySemester(b, selectedSemester));

      const tableBody = filteredBimbingan.map((b, idx) => [
        idx + 1,
        b.tanggal,
        b.namaSiswa,
        b.kelas,
        b.jenis,
        b.kasus,
        b.tindakLanjut
      ]);

      autoTable(doc, {
        startY: 55,
        head: [["No", "Tanggal", "Nama Siswa", "Kelas", "Jenis Masalah", "Deskripsi Kasus", "Solusi & Tindak Lanjut"]],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold" },
        styles: { fontSize: 8, cellPadding: 2.5 }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      applySignatures(doc, finalY);

      doc.save(`Laporan_Bimbingan_Guru_Wali_${selectedSemester}.pdf`);
      notifyCetakSuccess("Laporan Bimbingan Guru Wali berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Laporan Bimbingan.");
    }
  };

  // 5. Export Riwayat Harian Absensi PDF
  const handleExportRiwayatAbsensiPDF = () => {
    let filtered = absensiList.filter((a) => filterBySemester(a, selectedSemester));
    if (riwayatAbsensiTanggal) {
      filtered = filtered.filter(
        (a) => a.waktu === riwayatAbsensiTanggal || a.tanggal === riwayatAbsensiTanggal
      );
    }
    if (riwayatAbsensiKelas) {
      const kKey = normalizeKey(riwayatAbsensiKelas);
      filtered = filtered.filter((a) => normalizeKey(a.kelas) === kKey);
    }
    filtered = [...filtered].sort((a, b) => {
      const dA = a.tanggal || a.waktu || "";
      const dB = b.tanggal || b.waktu || "";
      if (dB !== dA) return dB.localeCompare(dA);
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    if (filtered.length === 0) {
      notifyCetakError("Tidak ada data riwayat absensi untuk kriteria dan semester yang dipilih.");
      return;
    }

    try {
      const doc = new jsPDF("p", "mm", "a4");
      const semTitle = selectedSemester === "ganjil" ? " (SEMESTER GANJIL TA 2026/2027)" : selectedSemester === "genap" ? " (SEMESTER GENAP TA 2026/2027)" : "";
      const subTitle = `RIWAYAT HARIAN ABSENSI SISWA - ${
        riwayatAbsensiTanggal ? `TANGGAL ${riwayatAbsensiTanggal}` : "SEMUA TANGGAL"
      }${riwayatAbsensiKelas ? ` (KELAS ${riwayatAbsensiKelas})` : ""}${semTitle}`;
      applyOfficialKop(doc, subTitle);

      const tableBody = filtered.map((a, idx) => {
        const dStr = a.waktu || a.tanggal || "-";
        let isSunday = false;
        let dayName = "-";
        if (dStr && dStr !== "-") {
          const dObj = new Date(dStr + "T12:00:00");
          if (!isNaN(dObj.getTime())) {
            const daysIndo = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
            dayName = daysIndo[dObj.getDay()];
            isSunday = dObj.getDay() === 0;
          }
        }
        return [
          idx + 1,
          dStr,
          isSunday ? `${dayName} (Libur)` : dayName,
          a.kelas || "-",
          a.mapel || "-",
          a.idSiswa || "-",
          a.namaSiswa || "-",
          a.status || "Hadir"
        ];
      });

      autoTable(doc, {
        startY: 55,
        head: [["No", "Tanggal", "Hari", "Kelas", "Mata Pelajaran", "ID/NISN", "Nama Siswa", "Status"]],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold" },
        styles: { fontSize: 8, cellPadding: 2.5 },
        didParseCell: (data) => {
          if (data.section === "body") {
            const item = filtered[data.row.index];
            if (item) {
              const dStr = item.waktu || item.tanggal;
              if (dStr) {
                const dObj = new Date(dStr + "T12:00:00");
                if (dObj.getDay() === 0) {
                  // Tanggal & Hari Minggu diblok warna merah
                  if (data.column.index === 1 || data.column.index === 2) {
                    data.cell.styles.fillColor = [254, 226, 226];
                    data.cell.styles.textColor = [185, 28, 28];
                    data.cell.styles.fontStyle = "bold";
                  }
                }
              }
            }
          }
        }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      applySignatures(doc, finalY);

      doc.save(`Riwayat_Absensi_${riwayatAbsensiTanggal || "All"}_${selectedSemester}.pdf`);
      notifyCetakSuccess("Laporan Riwayat Absensi berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Riwayat Absensi.");
    }
  };

  // 6. Export Riwayat Input Nilai Akademik PDF
  const handleExportRiwayatNilaiPDF = () => {
    let filtered = nilaiList.filter((n) => filterBySemester(n, selectedSemester));
    if (riwayatNilaiKelas) {
      const kKey = normalizeKey(riwayatNilaiKelas);
      filtered = filtered.filter((n) => normalizeKey(n.kelas) === kKey);
    }
    if (riwayatNilaiMapel) {
      const mKey = normalizeKey(riwayatNilaiMapel);
      filtered = filtered.filter((n) => normalizeKey(n.mapel) === mKey);
    }
    filtered = [...filtered].sort((a, b) => {
      const updDiff = (b.updatedAt || 0) - (a.updatedAt || 0);
      if (updDiff !== 0) return updDiff;
      return (b.waktu || "").localeCompare(a.waktu || "");
    });

    if (filtered.length === 0) {
      notifyCetakError("Tidak ada data riwayat input nilai untuk kriteria dan semester yang dipilih.");
      return;
    }

    try {
      const doc = new jsPDF("p", "mm", "a4");
      const semTitle = selectedSemester === "ganjil" ? " (SEMESTER GANJIL TA 2026/2027)" : selectedSemester === "genap" ? " (SEMESTER GENAP TA 2026/2027)" : "";
      const subTitle = `RIWAYAT INPUT NILAI AKADEMIK ${
        riwayatNilaiKelas ? `- KELAS ${riwayatNilaiKelas}` : ""
      }${riwayatNilaiMapel ? ` (${riwayatNilaiMapel})` : ""}${semTitle}`;
      applyOfficialKop(doc, subTitle);

      const tableBody = filtered.map((n, idx) => {
        const student = siswaList.find((s) => s.id === n.idSiswa || s.nisn === n.idSiswa);
        return [
          idx + 1,
          n.idSiswa || "-",
          student ? student.nama : n.namaSiswa || "-",
          n.kelas || "-",
          n.mapel || "-",
          n.jenis || "-",
          n.nilai !== undefined ? n.nilai : "-"
        ];
      });

      autoTable(doc, {
        startY: 55,
        head: [["No", "NISN/ID", "Nama Siswa", "Kelas", "Mata Pelajaran", "Jenis Evaluasi", "Nilai"]],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold" },
        styles: { fontSize: 8, cellPadding: 2.5 }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      applySignatures(doc, finalY);

      doc.save(`Riwayat_Nilai_${riwayatNilaiKelas || "All"}_${riwayatNilaiMapel || "All"}.pdf`);
      notifyCetakSuccess("Laporan Riwayat Nilai berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Riwayat Nilai.");
    }
  };

  // Export Tabungan Bulanan PDF
  const handleExportTabunganPDF = () => {
    if (!selectedTabunganKelas) {
      notifyCetakError("Pilih kelas terlebih dahulu!");
      return;
    }

    try {
      const selectedBulanVal = selectedTabunganBulan || new Date().toISOString().slice(0, 7);
      const [yearStr, monthStr] = selectedBulanVal.split("-");
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);

      const monthNamesIndo = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      const namaBulanIndo = monthNamesIndo[month - 1] || "";

      const doc = new jsPDF("p", "mm", "a4");
      applyOfficialKop(doc, `REKAPITULASI TABUNGAN SISWA BULAN ${namaBulanIndo.toUpperCase()} ${year}`);

      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text(`Kelas: ${selectedTabunganKelas} | Periode Bulan: ${namaBulanIndo} ${year}`, 15, 54);

      const students = siswaList.filter((s) => s.kelas === selectedTabunganKelas);

      let grandMasuk = 0;
      let grandKeluar = 0;

      const formatCurrency = (num: number) => {
        return "Rp " + num.toLocaleString("id-ID");
      };

      const tableBody = students.map((s, idx) => {
        const studentRecords = (tabunganList || []).filter((t) => {
          return (t.idSiswa === s.id || t.namaSiswa === s.nama) && t.tanggal && t.tanggal.startsWith(selectedBulanVal);
        });

        let masuk = 0;
        let keluar = 0;

        studentRecords.forEach((r) => {
          const val = Number(r.nominal) || 0;
          if (r.jenis === "masuk") masuk += val;
          if (r.jenis === "keluar") keluar += val;
        });

        // Cumulative overall balance for this student
        const allStudentRecords = (tabunganList || []).filter((t) => t.idSiswa === s.id || t.namaSiswa === s.nama);
        let cumulativeMasuk = 0;
        let cumulativeKeluar = 0;
        allStudentRecords.forEach((r) => {
          const val = Number(r.nominal) || 0;
          if (r.jenis === "masuk") cumulativeMasuk += val;
          if (r.jenis === "keluar") cumulativeKeluar += val;
        });
        const totalSaldo = cumulativeMasuk - cumulativeKeluar;

        grandMasuk += masuk;
        grandKeluar += keluar;

        return [
          idx + 1,
          s.nisn || "-",
          s.nama,
          s.kelas,
          formatCurrency(masuk),
          formatCurrency(keluar),
          formatCurrency(totalSaldo)
        ];
      });

      // Cumulative grand saldo
      let grandSaldo = 0;
      students.forEach((s) => {
        const allR = (tabunganList || []).filter((t) => t.idSiswa === s.id || t.namaSiswa === s.nama);
        let m = 0, k = 0;
        allR.forEach((r) => {
          const v = Number(r.nominal) || 0;
          if (r.jenis === "masuk") m += v;
          if (r.jenis === "keluar") k += v;
        });
        grandSaldo += (m - k);
      });

      const totalRow = [
        "",
        "",
        "TOTAL REKAPITULASI KELAS",
        "",
        formatCurrency(grandMasuk),
        formatCurrency(grandKeluar),
        formatCurrency(grandSaldo)
      ];

      autoTable(doc, {
        startY: 58,
        head: [["No", "NISN", "Nama Siswa", "Kelas", "Masuk (Setor)", "Keluar (Tarik)", "Total Saldo"]],
        body: [...tableBody, totalRow],
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold", halign: "center" },
        styles: { fontSize: 8, cellPadding: 2.5 },
        columnStyles: {
          0: { cellWidth: 10, halign: "center" },
          1: { cellWidth: 25, halign: "center" },
          2: { cellWidth: 55 },
          3: { cellWidth: 18, halign: "center" },
          4: { cellWidth: 26, halign: "right" },
          5: { cellWidth: 26, halign: "right" },
          6: { cellWidth: 28, halign: "right", fontStyle: "bold" }
        },
        didParseCell: function(data) {
          if (data.row.index === tableBody.length) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [240, 253, 244];
          }
        }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      applySignatures(doc, finalY);

      doc.save(`Laporan_Rekap_Tabungan_${selectedTabunganKelas}_${selectedBulanVal}.pdf`);
      notifyCetakSuccess(`Laporan Rekap Tabungan Kelas ${selectedTabunganKelas} (${namaBulanIndo} ${year}) berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Laporan Tabungan.");
    }
  };

  // 8. Export Rekap Infaq Bulanan PDF
  const handleExportInfaqPDF = () => {
    try {
      const selectedBulanVal = selectedInfaqBulan || new Date().toISOString().slice(0, 7);
      const [yearStr, monthStr] = selectedBulanVal.split("-");
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);

      const monthNamesIndo = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      const namaBulanIndo = monthNamesIndo[month - 1] || "";

      // Filter infaq records for month and class
      const filteredInfaq = (infaqList || []).filter((item) => {
        const matchesMonth = item.tanggal && item.tanggal.startsWith(selectedBulanVal);
        if (!matchesMonth) return false;
        if (selectedInfaqKelas) {
          return item.kelas === selectedInfaqKelas || item.kelas === "Semua Kelas";
        }
        return true;
      }).sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());

      if (filteredInfaq.length === 0) {
        notifyCetakError(`Tidak ada data transaksi infaq untuk bulan ${namaBulanIndo} ${year}${selectedInfaqKelas ? ` di Kelas ${selectedInfaqKelas}` : ''}.`);
        return;
      }

      const doc = new jsPDF("p", "mm", "a4");
      applyOfficialKop(doc, `REKAPITULASI LAPORAN INFAQ BULANAN SEKOLAH`);

      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      const kelasText = selectedInfaqKelas ? `Kelas: ${selectedInfaqKelas}` : "Kelas: Semua Kelas (Singkron Seluruh Sekolah)";
      doc.text(`${kelasText} | Periode Bulan: ${namaBulanIndo.toUpperCase()} ${year}`, 15, 54);

      let totalMasuk = 0;
      let totalKeluar = 0;

      const formatCurrency = (num: number) => {
        return "Rp " + num.toLocaleString("id-ID");
      };

      const tableBody = filteredInfaq.map((item, idx) => {
        const val = Number(item.nominal) || 0;
        const isMasuk = item.jenis === "masuk";
        if (isMasuk) totalMasuk += val;
        else totalKeluar += val;

        return [
          idx + 1,
          item.tanggal,
          item.kelas || "Semua Kelas",
          isMasuk ? "Setor / Pemasukan" : "Tarik / Pengeluaran",
          isMasuk ? formatCurrency(val) : "-",
          !isMasuk ? formatCurrency(val) : "-",
          item.keterangan || "-",
          item.namaPetugas || "-"
        ];
      });

      const totalRow = [
        "",
        "",
        "TOTAL PERIODE",
        "",
        formatCurrency(totalMasuk),
        formatCurrency(totalKeluar),
        `SALDO: ${formatCurrency(totalMasuk - totalKeluar)}`,
        ""
      ];

      autoTable(doc, {
        startY: 58,
        head: [["No", "Tanggal", "Kelas", "Jenis Transaksi", "Pemasukan (Rp)", "Pengeluaran (Rp)", "Keterangan", "Petugas/Guru"]],
        body: [...tableBody, totalRow],
        theme: "grid",
        headStyles: { fillColor: [217, 119, 6], textColor: 255, fontStyle: "bold" },
        styles: { fontSize: 8, cellPadding: 2.5 },
        didParseCell: (data) => {
          if (data.row.index === tableBody.length) {
            data.cell.styles.fontStyle = "bold";
            data.cell.styles.fillColor = [254, 243, 199];
          }
        }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      applySignatures(doc, finalY);

      doc.save(`Laporan_Rekap_Infaq_${selectedInfaqKelas || 'Semua'}_${selectedBulanVal}.pdf`);
      notifyCetakSuccess(`Laporan Rekap Infaq Bulan ${namaBulanIndo} ${year} berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Laporan Rekap Infaq.");
    }
  };

  // Cetak Rekapitulasi Absensi Bulanan Guru & Pegawai
  const handleExportAbsensiGuruPDF = () => {
    try {
      const selectedBulanVal = selectedAbsensiGuruBulan || new Date().toISOString().slice(0, 7);
      const [yearStr, monthStr] = selectedBulanVal.split("-");
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);
      const daysInMonth = new Date(year, month, 0).getDate();

      const monthNamesIndo = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      const namaBulanIndo = monthNamesIndo[month - 1] || "";
      const sundayDays = getSundaysInMonth(year, month);

      const effectiveGurus = (guruList && guruList.length > 0) ? guruList : [
        { id: "g1", nama: config.Nama_Guru || "Guru SDN 1 Sinarancang", nip: config.NIP_Guru || "-", jabatan: "Guru Pengampu" }
      ];

      const doc = new jsPDF("l", "mm", "a4");
      applyOfficialKop(doc, "REKAPITULASI LAPORAN ABSENSI GURU & PEGAWAI BULANAN");

      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.text(`Periode Bulan: ${namaBulanIndo.toUpperCase()} ${year} | Hari Minggu Otomatis Libur`, 15, 54);

      const headers = [
        "No", "Nama Guru & Pegawai", "NIP", "Jabatan",
        ...Array.from({ length: daysInMonth }, (_, i) => {
          const d = i + 1;
          return sundayDays.has(d) ? `${d}\n(Min)` : `${d}`;
        }),
        "H", "I", "S", "A", "DL", "%"
      ];

      const body = effectiveGurus.map((g, idx) => {
        const dayMap: Record<number, string> = {};
        let H = 0, I = 0, S = 0, A = 0, DL = 0;

        (absensiGuruList || []).forEach((l) => {
          if ((l.idGuru === g.id || (l.namaGuru && l.namaGuru.toLowerCase() === g.nama.toLowerCase())) && (l.tanggal || "").startsWith(selectedBulanVal)) {
            const dayNum = parseInt(l.tanggal.split("-")[2], 10);
            if (dayNum >= 1 && dayNum <= daysInMonth) {
              dayMap[dayNum] = l.status;
              if (l.status === "Hadir") H++;
              else if (l.status === "Izin") I++;
              else if (l.status === "Sakit") S++;
              else if (l.status === "Alpa") A++;
              else if (l.status === "Dinas Luar") DL++;
            }
          }
        });

        const dayCols = Array.from({ length: daysInMonth }, (_, i) => {
          const d = i + 1;
          if (sundayDays.has(d)) return "L";
          const st = dayMap[d];
          if (st === "Hadir") return ".";
          if (st === "Izin") return "I";
          if (st === "Sakit") return "S";
          if (st === "Alpa") return "A";
          if (st === "Dinas Luar") return "DL";
          return "-";
        });

        const total = H + I + S + A + DL;
        const pct = total > 0 ? `${Math.round(((H + DL) / total) * 100)}%` : "0%";

        return [
          idx + 1,
          g.nama,
          g.nip || "-",
          g.jabatan || "Guru",
          ...dayCols,
          H, I, S, A, DL, pct
        ];
      });

      const dayStartIndex = 4;
      const columnStyles: Record<number, any> = {
        0: { cellWidth: 8, halign: "center" },
        1: { cellWidth: 40 },
        2: { cellWidth: 26 },
        3: { cellWidth: 24 }
      };

      for (let i = 0; i < daysInMonth; i++) {
        const colIdx = dayStartIndex + i;
        const d = i + 1;
        if (sundayDays.has(d)) {
          columnStyles[colIdx] = {
            cellWidth: 5.5,
            halign: "center",
            fillColor: [254, 202, 202],
            textColor: [185, 28, 28],
            fontStyle: "bold"
          };
        } else {
          columnStyles[colIdx] = { cellWidth: 5.5, halign: "center" };
        }
      }

      autoTable(doc, {
        startY: 58,
        head: [headers],
        body,
        theme: "grid",
        styles: { fontSize: 6.5, cellPadding: 1.2 },
        headStyles: { fillColor: [30, 58, 138], textColor: 255, halign: "center", fontStyle: "bold" },
        columnStyles,
        didParseCell: (data) => {
          if (data.section === "head") {
            const colIdx = data.column.index;
            if (colIdx >= dayStartIndex && colIdx < dayStartIndex + daysInMonth) {
              const dayNum = colIdx - dayStartIndex + 1;
              if (sundayDays.has(dayNum)) {
                data.cell.styles.fillColor = [220, 38, 38];
                data.cell.styles.textColor = 255;
                data.cell.styles.fontStyle = "bold";
              }
            }
          } else if (data.section === "body") {
            const colIdx = data.column.index;
            if (colIdx >= dayStartIndex && colIdx < dayStartIndex + daysInMonth && data.cell.raw === ".") {
              data.cell.styles.fontStyle = "bold";
              data.cell.styles.fontSize = 8;
            }
          }
        }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(30, 41, 59);
      doc.text("Keterangan: ( . ) = Hadir  |  I = Izin  |  S = Sakit  |  A = Alpa  |  DL = Dinas Luar  |  L = Libur", 10, finalY + 4);
      doc.setFont("helvetica", "bolditalic");
      doc.setTextColor(220, 38, 38);
      doc.text("* Catatan Khusus: Kolom bertanda / diblok warna merah adalah Hari Minggu (Libur Mingguan Sekolah).", 10, finalY + 8);
      doc.setTextColor(0, 0, 0);

      applySignatures(doc, finalY + 10, selectedBulanVal);

      doc.save(`Laporan_Absensi_Guru_${selectedBulanVal}.pdf`);
      notifyCetakSuccess(`Laporan Rekap Absensi Guru Bulan ${namaBulanIndo} ${year} berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError(err?.message || "Gagal mencetak Laporan Absensi Guru.");
    }
  };

  // Perhitungan Data Pratinjau Matriks Absensi Bulanan dengan Blok Hari Minggu
  const absensiPreviewData = useMemo(() => {
    if (!selectedAbsensiKelas) return null;

    const selectedBulanVal = selectedAbsensiBulan || new Date().toISOString().slice(0, 7);
    const [yearStr, monthStr] = selectedBulanVal.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const daysInMonth = new Date(year, month, 0).getDate();

    const monthNamesIndo = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const namaBulanIndo = monthNamesIndo[month - 1] || "";
    const dayNamesShort = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

    const sundayDays = getSundaysInMonth(year, month);

    const targetKelasKey = normalizeKey(selectedAbsensiKelas);
    const filtered = absensiList
      .filter((a) => {
        if (normalizeKey(a.kelas) !== targetKelasKey) return false;
        const rDate = a.waktu || a.tanggal;
        return rDate && rDate.startsWith(selectedBulanVal);
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    const students = siswaList
      .filter((s) => normalizeKey(s.kelas) === targetKelasKey)
      .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));

    const studentRows = students.map((s, idx) => {
      const sNameKey = normalizeKey(s.nama);
      const studentRecords = filtered.filter(
        (a) =>
          a.idSiswa === s.id ||
          (s.nisn && a.idSiswa === s.nisn) ||
          (sNameKey && normalizeKey(a.namaSiswa) === sNameKey)
      );

      const dayStatusMap: Record<number, string> = {};
      let H = 0, S = 0, I = 0, A = 0;

      studentRecords.forEach((r) => {
        const rDate = r.waktu || r.tanggal;
        if (rDate && rDate.startsWith(selectedBulanVal)) {
          const dayNum = parseInt(rDate.split("-")[2], 10);
          if (!isNaN(dayNum) && dayNum >= 1 && dayNum <= daysInMonth && !dayStatusMap[dayNum]) {
            if (r.status === "Hadir") { dayStatusMap[dayNum] = "H"; H++; }
            else if (r.status === "Sakit") { dayStatusMap[dayNum] = "S"; S++; }
            else if (r.status === "Izin") { dayStatusMap[dayNum] = "I"; I++; }
            else if (r.status === "Alpa") { dayStatusMap[dayNum] = "A"; A++; }
          }
        }
      });

      const totalRecorded = H + S + I + A;
      const pct = totalRecorded > 0 ? Math.round((H / totalRecorded) * 100) : 0;

      return {
        no: idx + 1,
        id: s.id,
        nisn: s.nisn || "-",
        nama: s.nama,
        dayStatusMap,
        H,
        S,
        I,
        A,
        totalRecorded,
        pct
      };
    });

    const daySummary = Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const dObj = new Date(year, month - 1, dayNum, 12, 0, 0);
      const isSun = dObj.getDay() === 0;
      let hadirCount = 0;
      studentRows.forEach((r) => {
        if (r.dayStatusMap[dayNum] === "H") hadirCount++;
      });
      return {
        dayNum,
        dayName: dayNamesShort[dObj.getDay()],
        isSun,
        hadirCount
      };
    });

    return {
      year,
      month,
      namaBulanIndo,
      daysInMonth,
      sundayDays: Array.from(sundayDays),
      daySummary,
      studentRows,
      totalStudents: students.length
    };
  }, [selectedAbsensiKelas, selectedAbsensiBulan, absensiList, siswaList]);

  // Perhitungan Laporan Total Kehadiran Per Bulan (Semua Kelas)
  const rekapKehadiranPerKelasBulan = useMemo(() => {
    const selectedBulanVal = selectedRekapKelasBulan || new Date().toISOString().slice(0, 7);
    const [yearStr, monthStr] = selectedBulanVal.split("-");
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = parseInt(monthStr, 10) || (new Date().getMonth() + 1);
    const monthNamesIndo = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const namaBulanIndo = monthNamesIndo[month - 1] || "";

    let totalSiswaAll = 0;
    let totalH = 0;
    let totalS = 0;
    let totalI = 0;
    let totalA = 0;
    let totalAll = 0;
    const allDatesSet = new Set<string>();

    const rows = kelasOptions.map((kelas, idx) => {
      const kelasKey = normalizeKey(kelas);
      const jumlahSiswa = siswaList.filter((s) => normalizeKey(s.kelas) === kelasKey).length;
      const records = absensiList.filter((a) => {
        if (normalizeKey(a.kelas) !== kelasKey) return false;
        const rDate = a.waktu || a.tanggal;
        return rDate && rDate.startsWith(selectedBulanVal);
      });

      const uniqueDates = new Set<string>();
      let H = 0, S = 0, I = 0, A = 0;

      records.forEach((r) => {
        const rDate = r.waktu || r.tanggal;
        if (rDate) {
          uniqueDates.add(rDate);
          allDatesSet.add(rDate);
        }
        if (r.status === "Hadir") H++;
        else if (r.status === "Sakit") S++;
        else if (r.status === "Izin") I++;
        else if (r.status === "Alpa") A++;
      });

      const totalTercatat = H + S + I + A;
      const pct = totalTercatat > 0 ? Math.round((H / totalTercatat) * 100) : 0;

      totalSiswaAll += jumlahSiswa;
      totalH += H;
      totalS += S;
      totalI += I;
      totalA += A;
      totalAll += totalTercatat;

      return {
        no: idx + 1,
        kelas,
        jumlahSiswa,
        hariAktif: uniqueDates.size,
        H,
        S,
        I,
        A,
        totalTercatat,
        pct
      };
    });

    const grandPct = totalAll > 0 ? Math.round((totalH / totalAll) * 100) : 0;

    return {
      selectedBulanVal,
      year,
      month,
      namaBulanIndo,
      rows,
      grandTotal: {
        jumlahSiswa: totalSiswaAll,
        hariAktif: allDatesSet.size,
        H: totalH,
        S: totalS,
        I: totalI,
        A: totalA,
        totalTercatat: totalAll,
        pct: grandPct
      }
    };
  }, [selectedRekapKelasBulan, kelasOptions, siswaList, absensiList]);

  // Perhitungan Matriks Total Kehadiran Tiap Bulan Untuk Tiap Kelas (Multi-Bulan / Tahunan)
  const rekapKehadiranPerKelasTahunan = useMemo(() => {
    const year = selectedRekapKelasTahun || String(new Date().getFullYear());
    const monthNamesShort = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const monthNamesFull = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];

    const monthIndices =
      selectedRekapKelasPeriode === "ganjil"
        ? [7, 8, 9, 10, 11, 12]
        : selectedRekapKelasPeriode === "genap"
        ? [1, 2, 3, 4, 5, 6]
        : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

    const monthsMeta = monthIndices.map((m) => ({
      monthNum: m,
      shortName: monthNamesShort[m - 1],
      fullName: monthNamesFull[m - 1],
      prefix: `${year}-${String(m).padStart(2, "0")}`
    }));

    const monthGrandTotals: Record<number, { H: number; S: number; I: number; A: number; total: number; pct: number }> = {};
    monthIndices.forEach((m) => {
      monthGrandTotals[m] = { H: 0, S: 0, I: 0, A: 0, total: 0, pct: 0 };
    });

    let grandSiswa = 0;
    let grandH = 0;
    let grandS = 0;
    let grandI = 0;
    let grandA = 0;
    let grandAll = 0;

    const rows = kelasOptions.map((kelas, idx) => {
      const kelasKey = normalizeKey(kelas);
      const jumlahSiswa = siswaList.filter((s) => normalizeKey(s.kelas) === kelasKey).length;
      const byMonth: Record<number, { H: number; S: number; I: number; A: number; total: number; pct: number }> = {};

      let classH = 0, classS = 0, classI = 0, classA = 0, classTotal = 0;

      monthsMeta.forEach((mm) => {
        const recs = absensiList.filter((a) => {
          if (normalizeKey(a.kelas) !== kelasKey) return false;
          const rDate = a.waktu || a.tanggal;
          return rDate && rDate.startsWith(mm.prefix);
        });

        let H = 0, S = 0, I = 0, A = 0;
        recs.forEach((r) => {
          if (r.status === "Hadir") H++;
          else if (r.status === "Sakit") S++;
          else if (r.status === "Izin") I++;
          else if (r.status === "Alpa") A++;
        });
        const total = H + S + I + A;
        const pct = total > 0 ? Math.round((H / total) * 100) : 0;

        byMonth[mm.monthNum] = { H, S, I, A, total, pct };

        classH += H;
        classS += S;
        classI += I;
        classA += A;
        classTotal += total;

        monthGrandTotals[mm.monthNum].H += H;
        monthGrandTotals[mm.monthNum].S += S;
        monthGrandTotals[mm.monthNum].I += I;
        monthGrandTotals[mm.monthNum].A += A;
        monthGrandTotals[mm.monthNum].total += total;
      });

      const classPct = classTotal > 0 ? Math.round((classH / classTotal) * 100) : 0;
      grandSiswa += jumlahSiswa;
      grandH += classH;
      grandS += classS;
      grandI += classI;
      grandA += classA;
      grandAll += classTotal;

      return {
        no: idx + 1,
        kelas,
        jumlahSiswa,
        byMonth,
        totalH: classH,
        totalS: classS,
        totalI: classI,
        totalA: classA,
        totalAll: classTotal,
        pct: classPct
      };
    });

    monthIndices.forEach((m) => {
      const mt = monthGrandTotals[m];
      mt.pct = mt.total > 0 ? Math.round((mt.H / mt.total) * 100) : 0;
    });

    const grandPct = grandAll > 0 ? Math.round((grandH / grandAll) * 100) : 0;

    return {
      year,
      monthsMeta,
      rows,
      monthGrandTotals,
      grandTotal: {
        jumlahSiswa: grandSiswa,
        H: grandH,
        S: grandS,
        I: grandI,
        A: grandA,
        totalAll: grandAll,
        pct: grandPct
      }
    };
  }, [selectedRekapKelasTahun, selectedRekapKelasPeriode, kelasOptions, siswaList, absensiList]);

  // Pratinjau 3: Absensi Guru & Pegawai Bulanan
  const absensiGuruPreviewData = useMemo(() => {
    const selectedBulanVal = selectedAbsensiGuruBulan || new Date().toISOString().slice(0, 7);
    const [yearStr, monthStr] = selectedBulanVal.split("-");
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = parseInt(monthStr, 10) || new Date().getMonth() + 1;
    const daysInMonth = new Date(year, month, 0).getDate();

    const monthNamesIndo = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const namaBulanIndo = monthNamesIndo[month - 1] || "";
    const dayNamesShort = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const sundayDays = getSundaysInMonth(year, month);

    const effectiveGurus =
      guruList && guruList.length > 0
        ? guruList
        : [
            {
              id: "g1",
              nama: config.Nama_Guru || "Guru SDN 1 Sinarancang",
              nip: config.NIP_Guru || "-",
              jabatan: "Guru Pengampu"
            }
          ];

    const guruRows = effectiveGurus.map((g, idx) => {
      const dayMap: Record<number, string> = {};
      let H = 0, I = 0, S = 0, A = 0, DL = 0;

      (absensiGuruList || []).forEach((l) => {
        if (
          (l.idGuru === g.id ||
            (l.namaGuru && l.namaGuru.toLowerCase() === g.nama.toLowerCase())) &&
          (l.tanggal || "").startsWith(selectedBulanVal)
        ) {
          const dayNum = parseInt(l.tanggal.split("-")[2], 10);
          if (dayNum >= 1 && dayNum <= daysInMonth) {
            dayMap[dayNum] = l.status;
            if (l.status === "Hadir") H++;
            else if (l.status === "Izin") I++;
            else if (l.status === "Sakit") S++;
            else if (l.status === "Alpa") A++;
            else if (l.status === "Dinas Luar") DL++;
          }
        }
      });

      const total = H + I + S + A + DL;
      const pct = total > 0 ? Math.round(((H + DL) / total) * 100) : 0;

      return {
        no: idx + 1,
        id: g.id,
        nama: g.nama,
        nip: g.nip || "-",
        jabatan: g.jabatan || "Guru",
        dayMap,
        H,
        I,
        S,
        A,
        DL,
        pct
      };
    });

    const daySummary = Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const dObj = new Date(year, month - 1, dayNum, 12, 0, 0);
      const isSun = dObj.getDay() === 0;
      let hadirCount = 0;
      guruRows.forEach((r) => {
        if (r.dayMap[dayNum] === "Hadir") hadirCount++;
      });
      return {
        dayNum,
        dayName: dayNamesShort[dObj.getDay()],
        isSun,
        hadirCount
      };
    });

    return {
      year,
      month,
      namaBulanIndo,
      daysInMonth,
      sundayDays: Array.from(sundayDays),
      daySummary,
      guruRows,
      totalGurus: guruRows.length
    };
  }, [selectedAbsensiGuruBulan, guruList, absensiGuruList, config]);

  // Pratinjau 4: Tabungan Siswa Bulanan
  const tabunganPreviewData = useMemo(() => {
    if (!selectedTabunganKelas) return null;
    const selectedBulanVal = selectedTabunganBulan || new Date().toISOString().slice(0, 7);
    const [yearStr, monthStr] = selectedBulanVal.split("-");
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = parseInt(monthStr, 10) || new Date().getMonth() + 1;
    const monthNamesIndo = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const namaBulanIndo = monthNamesIndo[month - 1] || "";

    const students = siswaList.filter((s) => s.kelas === selectedTabunganKelas);
    let grandMasuk = 0;
    let grandKeluar = 0;
    let grandSaldo = 0;

    const rows = students.map((s, idx) => {
      const monthRecords = (tabunganList || []).filter(
        (t) =>
          (t.idSiswa === s.id || t.namaSiswa === s.nama) &&
          t.tanggal &&
          t.tanggal.startsWith(selectedBulanVal)
      );
      let masuk = 0;
      let keluar = 0;
      monthRecords.forEach((r) => {
        const val = Number(r.nominal) || 0;
        if (r.jenis === "masuk") masuk += val;
        if (r.jenis === "keluar") keluar += val;
      });

      const allRecords = (tabunganList || []).filter(
        (t) => t.idSiswa === s.id || t.namaSiswa === s.nama
      );
      let cumMasuk = 0;
      let cumKeluar = 0;
      allRecords.forEach((r) => {
        const val = Number(r.nominal) || 0;
        if (r.jenis === "masuk") cumMasuk += val;
        if (r.jenis === "keluar") cumKeluar += val;
      });
      const totalSaldo = cumMasuk - cumKeluar;

      grandMasuk += masuk;
      grandKeluar += keluar;
      grandSaldo += totalSaldo;

      return {
        no: idx + 1,
        id: s.id,
        nisn: s.nisn || "-",
        nama: s.nama,
        kelas: s.kelas,
        masuk,
        keluar,
        totalSaldo
      };
    });

    return {
      namaBulanIndo,
      year,
      rows,
      grandMasuk,
      grandKeluar,
      grandSaldo
    };
  }, [selectedTabunganKelas, selectedTabunganBulan, siswaList, tabunganList]);

  // Pratinjau 5: Infaq Bulanan
  const infaqPreviewData = useMemo(() => {
    const selectedBulanVal = selectedInfaqBulan || new Date().toISOString().slice(0, 7);
    const [yearStr, monthStr] = selectedBulanVal.split("-");
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = parseInt(monthStr, 10) || new Date().getMonth() + 1;
    const monthNamesIndo = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const namaBulanIndo = monthNamesIndo[month - 1] || "";

    const filteredInfaq = (infaqList || [])
      .filter((item) => {
        const matchesMonth = item.tanggal && item.tanggal.startsWith(selectedBulanVal);
        if (!matchesMonth) return false;
        if (selectedInfaqKelas) {
          return item.kelas === selectedInfaqKelas || item.kelas === "Semua Kelas";
        }
        return true;
      })
      .sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());

    let totalMasuk = 0;
    let totalKeluar = 0;

    const rows = filteredInfaq.map((item, idx) => {
      const val = Number(item.nominal) || 0;
      const isMasuk = item.jenis === "masuk";
      if (isMasuk) totalMasuk += val;
      else totalKeluar += val;

      return {
        no: idx + 1,
        id: item.id,
        tanggal: item.tanggal,
        kelas: item.kelas || "Semua Kelas",
        isMasuk,
        nominal: val,
        keterangan: item.keterangan || "-",
        petugas: item.namaPetugas || "-"
      };
    });

    return {
      namaBulanIndo,
      year,
      kelasLabel: selectedInfaqKelas ? `Kelas ${selectedInfaqKelas}` : "Semua Kelas",
      rows,
      totalMasuk,
      totalKeluar,
      saldo: totalMasuk - totalKeluar
    };
  }, [selectedInfaqBulan, selectedInfaqKelas, infaqList]);

  // Pratinjau 6: Leger Nilai Akademik
  const legerNilaiPreviewData = useMemo(() => {
    if (!selectedNilaiKelas || !selectedNilaiMapel) return null;

    const targetKelasKey = normalizeKey(selectedNilaiKelas);
    const targetMapelKey = normalizeKey(selectedNilaiMapel);
    const students = siswaList
      .filter((s) => normalizeKey(s.kelas) === targetKelasKey)
      .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
    const rawGrades = nilaiList
      .filter(
        (n) =>
          normalizeKey(n.kelas) === targetKelasKey &&
          normalizeKey(n.mapel) === targetMapelKey &&
          filterBySemester(n, selectedSemester)
      )
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const testTypes: string[] = Array.from(
      new Set<string>(rawGrades.map((g) => String(g.jenis || "")).filter(Boolean))
    ).sort();

    const rows = students.map((s, idx) => {
      const sNameKey = normalizeKey(s.nama);
      const studentGrades = rawGrades.filter(
        (g) =>
          g.idSiswa === s.id ||
          (s.nisn && g.idSiswa === s.nisn) ||
          (sNameKey && normalizeKey(g.namaSiswa) === sNameKey)
      );
      let sum = 0;
      let count = 0;
      const scoresByType: Record<string, number | "-"> = {};

      testTypes.forEach((t) => {
        const found = studentGrades.find((g) => normalizeKey(g.jenis) === normalizeKey(t));
        if (found && found.nilai !== "" && found.nilai !== undefined && !isNaN(Number(found.nilai))) {
          const num = Number(found.nilai);
          sum += num;
          count++;
          scoresByType[t] = num;
        } else {
          scoresByType[t] = "-";
        }
      });

      const avg = count > 0 ? Math.round(sum / count) : 0;

      return {
        no: idx + 1,
        id: s.id,
        nisn: s.nisn || "-",
        nama: s.nama,
        scoresByType,
        sum,
        avg
      };
    });

    return {
      testTypes,
      rows
    };
  }, [selectedNilaiKelas, selectedNilaiMapel, selectedSemester, siswaList, nilaiList]);

  // Pratinjau 7: Jurnal Agenda Mengajar
  const agendaPreviewData = useMemo(() => {
    return agendaList.filter((a) => filterBySemester(a, selectedSemester));
  }, [agendaList, selectedSemester]);

  // Pratinjau 8: Catatan Bimbingan Guru Wali
  const bimbinganPreviewData = useMemo(() => {
    return bimbinganList.filter((b) => filterBySemester(b, selectedSemester));
  }, [bimbinganList, selectedSemester]);

  // Pratinjau 9: Riwayat Harian Absensi (sorted newest first)
  const riwayatAbsensiPreviewData = useMemo(() => {
    let filtered = absensiList.filter((a) => filterBySemester(a, selectedSemester));
    if (riwayatAbsensiTanggal) {
      filtered = filtered.filter(
        (a) => a.waktu === riwayatAbsensiTanggal || a.tanggal === riwayatAbsensiTanggal
      );
    }
    if (riwayatAbsensiKelas) {
      const kKey = normalizeKey(riwayatAbsensiKelas);
      filtered = filtered.filter((a) => normalizeKey(a.kelas) === kKey);
    }
    filtered = [...filtered].sort((a, b) => {
      const dA = a.tanggal || a.waktu || "";
      const dB = b.tanggal || b.waktu || "";
      if (dB !== dA) return dB.localeCompare(dA);
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    const daysIndo = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    return filtered.map((a, idx) => {
      const dStr = a.waktu || a.tanggal || "-";
      let isSunday = false;
      let dayName = "-";
      if (dStr && dStr !== "-") {
        const dObj = new Date(dStr + "T12:00:00");
        if (!isNaN(dObj.getTime())) {
          dayName = daysIndo[dObj.getDay()];
          isSunday = dObj.getDay() === 0;
        }
      }
      return {
        no: idx + 1,
        id: a.id || `abs_${idx}`,
        tanggal: dStr,
        dayLabel: isSunday ? `${dayName} (Libur)` : dayName,
        isSunday,
        kelas: a.kelas || "-",
        mapel: a.mapel || "-",
        idSiswa: a.idSiswa || "-",
        namaSiswa: a.namaSiswa || "-",
        namaGuru: a.namaGuru || "-",
        status: a.status || "Hadir"
      };
    });
  }, [absensiList, selectedSemester, riwayatAbsensiTanggal, riwayatAbsensiKelas]);

  // Pratinjau 10: Riwayat Input Nilai Akademik (sorted newest first)
  const riwayatNilaiPreviewData = useMemo(() => {
    let filtered = nilaiList.filter((n) => filterBySemester(n, selectedSemester));
    if (riwayatNilaiKelas) {
      const kKey = normalizeKey(riwayatNilaiKelas);
      filtered = filtered.filter((n) => normalizeKey(n.kelas) === kKey);
    }
    if (riwayatNilaiMapel) {
      const mKey = normalizeKey(riwayatNilaiMapel);
      filtered = filtered.filter((n) => normalizeKey(n.mapel) === mKey);
    }
    filtered = [...filtered].sort((a, b) => {
      const updDiff = (b.updatedAt || 0) - (a.updatedAt || 0);
      if (updDiff !== 0) return updDiff;
      return (b.waktu || "").localeCompare(a.waktu || "");
    });

    return filtered.map((n, idx) => {
      const student = siswaList.find((s) => s.id === n.idSiswa || s.nisn === n.idSiswa);
      return {
        no: idx + 1,
        id: n.id || `nilai_${idx}`,
        idSiswa: n.idSiswa || "-",
        namaSiswa: student ? student.nama : n.namaSiswa || "-",
        kelas: n.kelas || "-",
        mapel: n.mapel || "-",
        jenis: n.jenis || "-",
        namaGuru: n.namaGuru || "-",
        nilai: n.nilai !== undefined ? n.nilai : "-"
      };
    });
  }, [nilaiList, siswaList, selectedSemester, riwayatNilaiKelas, riwayatNilaiMapel]);

  // Export PDF Total Kehadiran Tiap Bulan Per Kelas
  const handleExportRekapKelasPDF = () => {
    if (kelasOptions.length === 0) {
      notifyCetakError("Belum ada data kelas atau siswa yang terdaftar.");
      return;
    }

    try {
      if (rekapKelasMode === "bulanan") {
        const data = rekapKehadiranPerKelasBulan;
        const doc = new jsPDF("p", "mm", "a4");
        applyOfficialKop(doc, "LAPORAN TOTAL KEHADIRAN SISWA PER KELAS BULANAN");

        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text(`Periode Bulan: ${data.namaBulanIndo.toUpperCase()} ${data.year} | Jumlah Kelas: ${data.rows.length} Kelas`, 14, 55);

        const bodyRows = data.rows.map((r) => [
          r.no,
          `Kelas ${r.kelas}`,
          r.jumlahSiswa,
          r.hariAktif,
          r.H,
          r.S,
          r.I,
          r.A,
          r.totalTercatat,
          `${r.pct}%`
        ]);

        const totalRow = [
          "",
          "TOTAL KESELURUHAN",
          data.grandTotal.jumlahSiswa,
          data.grandTotal.hariAktif,
          data.grandTotal.H,
          data.grandTotal.S,
          data.grandTotal.I,
          data.grandTotal.A,
          data.grandTotal.totalTercatat,
          `${data.grandTotal.pct}%`
        ];

        autoTable(doc, {
          startY: 59,
          margin: { left: 14, right: 14 },
          head: [["No", "Kelas", "Jml Siswa", "Hari Aktif", "Hadir (H)", "Sakit (S)", "Izin (I)", "Alpa (A)", "Total Catatan", "% Hadir"]],
          body: [...bodyRows, totalRow],
          theme: "grid",
          headStyles: { fillColor: [49, 46, 129], textColor: 255, fontStyle: "bold", halign: "center", fontSize: 8 },
          styles: { fontSize: 8, cellPadding: 2.5, valign: "middle" },
          columnStyles: {
            0: { cellWidth: 10, halign: "center" },
            1: { cellWidth: 32, fontStyle: "bold" },
            2: { cellWidth: 18, halign: "center" },
            3: { cellWidth: 18, halign: "center" },
            4: { cellWidth: 18, halign: "center", fillColor: [236, 253, 245], fontStyle: "bold" },
            5: { cellWidth: 16, halign: "center", fillColor: [254, 249, 195] },
            6: { cellWidth: 16, halign: "center", fillColor: [224, 242, 254] },
            7: { cellWidth: 16, halign: "center", fillColor: [254, 226, 226] },
            8: { cellWidth: 20, halign: "center", fontStyle: "bold" },
            9: { cellWidth: 18, halign: "center", fontStyle: "bold" }
          },
          didParseCell: (cellData) => {
            if (cellData.section === "body" && cellData.row.index === bodyRows.length) {
              cellData.cell.styles.fontStyle = "bold";
              cellData.cell.styles.fillColor = [224, 231, 255];
              cellData.cell.styles.textColor = [30, 27, 75];
            }
          }
        });

        const finalY = (doc as any).lastAutoTable.finalY || 100;
        applySignatures(doc, finalY + 4, data.selectedBulanVal);

        doc.save(`Laporan_Total_Kehadiran_Per_Kelas_${data.selectedBulanVal}.pdf`);
        notifyCetakSuccess(`Laporan Total Kehadiran Per Kelas (${data.namaBulanIndo} ${data.year}) berhasil diunduh!`);
      } else {
        const data = rekapKehadiranPerKelasTahunan;
        const doc = new jsPDF("l", "mm", "a4");
        const periodeLabel =
          selectedRekapKelasPeriode === "ganjil"
            ? "SEMESTER GANJIL (JULI - DESEMBER)"
            : selectedRekapKelasPeriode === "genap"
            ? "SEMESTER GENAP (JANUARI - JUNI)"
            : "TAHUN PENUH (JANUARI - DESEMBER)";

        applyOfficialKop(doc, `MATRIKS TOTAL KEHADIRAN TIAP BULAN PER KELAS - TAHUN ${data.year}`, true);

        doc.setFontSize(8.5);
        doc.setFont("helvetica", "bold");
        doc.text(`Periode: ${periodeLabel} ${data.year} | Format Sel: Jumlah Hadir (% Kehadiran)`, 10, 54);

        const headRow = [
          "No",
          "Kelas",
          "Jml\nSiswa",
          ...data.monthsMeta.map((m) => m.shortName),
          "Total\nHadir",
          "Total\nPresensi",
          "%\nHadir"
        ];

        const bodyRows = data.rows.map((r) => [
          r.no,
          `Kelas ${r.kelas}`,
          r.jumlahSiswa,
          ...data.monthsMeta.map((m) => {
            const cell = r.byMonth[m.monthNum];
            return cell && cell.total > 0 ? `${cell.H}\n(${cell.pct}%)` : "-";
          }),
          r.totalH,
          r.totalAll,
          `${r.pct}%`
        ]);

        const totalRow = [
          "",
          "TOTAL SEKOLAH",
          data.grandTotal.jumlahSiswa,
          ...data.monthsMeta.map((m) => {
            const mt = data.monthGrandTotals[m.monthNum];
            return mt && mt.total > 0 ? `${mt.H}\n(${mt.pct}%)` : "-";
          }),
          data.grandTotal.H,
          data.grandTotal.totalAll,
          `${data.grandTotal.pct}%`
        ];

        const monthColWidth = data.monthsMeta.length <= 6 ? 26 : 15;
        const colStyles: Record<number, any> = {
          0: { cellWidth: 8, halign: "center" },
          1: { cellWidth: 26, fontStyle: "bold" },
          2: { cellWidth: 14, halign: "center" }
        };
        data.monthsMeta.forEach((_, i) => {
          colStyles[3 + i] = { cellWidth: monthColWidth, halign: "center" };
        });
        const endBase = 3 + data.monthsMeta.length;
        colStyles[endBase] = { cellWidth: 16, halign: "center", fontStyle: "bold", fillColor: [236, 253, 245] };
        colStyles[endBase + 1] = { cellWidth: 16, halign: "center", fontStyle: "bold" };
        colStyles[endBase + 2] = { cellWidth: 14, halign: "center", fontStyle: "bold", fillColor: [224, 231, 255] };

        autoTable(doc, {
          startY: 58,
          margin: { left: 10, right: 10 },
          head: [headRow],
          body: [...bodyRows, totalRow],
          theme: "grid",
          headStyles: { fillColor: [49, 46, 129], textColor: 255, fontStyle: "bold", halign: "center", valign: "middle", fontSize: 7 },
          styles: { fontSize: 6.8, cellPadding: 1.5, valign: "middle" },
          columnStyles: colStyles,
          didParseCell: (cellData) => {
            if (cellData.section === "body" && cellData.row.index === bodyRows.length) {
              cellData.cell.styles.fontStyle = "bold";
              cellData.cell.styles.fillColor = [224, 231, 255];
              cellData.cell.styles.textColor = [30, 27, 75];
            }
          }
        });

        const finalY = (doc as any).lastAutoTable.finalY || 100;
        const lastPeriodMonth = `${data.year}-${String(data.monthsMeta[data.monthsMeta.length - 1]?.monthNum || 12).padStart(2, "0")}`;
        applySignatures(doc, finalY + 4, lastPeriodMonth);

        doc.save(`Matriks_Kehadiran_Tiap_Bulan_Per_Kelas_${data.year}.pdf`);
        notifyCetakSuccess(`Matriks Total Kehadiran Tiap Bulan Per Kelas (${data.year}) berhasil diunduh!`);
      }
    } catch (err: any) {
      notifyCetakError(err?.message || "Gagal mencetak Laporan Total Kehadiran Per Kelas.");
    }
  };

  // Export Excel Total Kehadiran Tiap Bulan Per Kelas (2 Sheets: Bulan Terpilih + Matriks 12 Bulan) berbingkai rapi
  const handleExportRekapKelasExcel = async () => {
    if (kelasOptions.length === 0) {
      notifyCetakError("Belum ada data kelas atau siswa yang terdaftar.");
      return;
    }

    try {
      const wb = createExcelWorkbook();
      const bData = rekapKehadiranPerKelasBulan;
      const tData = rekapKehadiranPerKelasTahunan;
      const namaSekolah = (config.Nama_Sekolah || "SD NEGERI SINARANCANG").toUpperCase();

      // Sheet 1: Rekap Per Kelas pada Bulan Terpilih
      addStyledTableSheet(wb, {
        name: `Rekap_${bData.selectedBulanVal}`,
        orientation: "portrait",
        headerBgArgb: "FF312E81",
        titleRows: [
          { text: namaSekolah, size: 12, bold: true },
          { text: "LAPORAN TOTAL KEHADIRAN SISWA PER KELAS BULANAN", size: 11, bold: true }
        ],
        metaInfo: `Periode Bulan: ${bData.namaBulanIndo.toUpperCase()} ${bData.year}  |  Jumlah Kelas: ${bData.rows.length} Kelas`,
        headers: [
          "No",
          "Kelas",
          "Jml Siswa",
          "Hari Aktif",
          "Hadir (H)",
          "Sakit (S)",
          "Izin (I)",
          "Alpa (A)",
          "Total Presensi",
          "% Hadir"
        ],
        colWidths: [6, 18, 12, 12, 12, 11, 11, 11, 14, 12],
        colAlignments: ["center", "left", "center", "center", "center", "center", "center", "center", "center", "center"],
        rows: bData.rows.map((r) => [
          r.no,
          `Kelas ${r.kelas}`,
          r.jumlahSiswa,
          r.hariAktif,
          r.H,
          r.S,
          r.I,
          r.A,
          r.totalTercatat,
          `${r.pct}%`
        ]),
        totalRow: [
          "",
          "TOTAL KESELURUHAN",
          bData.grandTotal.jumlahSiswa,
          bData.grandTotal.hariAktif,
          bData.grandTotal.H,
          bData.grandTotal.S,
          bData.grandTotal.I,
          bData.grandTotal.A,
          bData.grandTotal.totalTercatat,
          `${bData.grandTotal.pct}%`
        ]
      });

      // Sheet 2: Matriks Tiap Bulan Per Kelas (Multi-Bulan)
      const s2Headers = [
        "No",
        "Kelas",
        "Jml Siswa",
        ...tData.monthsMeta.flatMap((m) => [`${m.shortName} (H)`, `${m.shortName} (%)`]),
        "Total Hadir",
        "Total Sakit",
        "Total Izin",
        "Total Alpa",
        "Total Catatan",
        "% Hadir"
      ];
      const s2Widths = [
        5,
        15,
        10,
        ...tData.monthsMeta.flatMap(() => [9.5, 8]),
        11,
        10,
        10,
        10,
        12,
        10
      ];
      const s2Aligns: Array<"left" | "center" | "right"> = [
        "center",
        "left",
        "center",
        ...tData.monthsMeta.flatMap(() => ["center" as const, "center" as const]),
        "center",
        "center",
        "center",
        "center",
        "center",
        "center"
      ];

      addStyledTableSheet(wb, {
        name: `Matriks_Bulanan_${tData.year}`,
        orientation: "landscape",
        headerBgArgb: "FF312E81",
        titleRows: [
          { text: namaSekolah, size: 12, bold: true },
          { text: `MATRIKS TOTAL KEHADIRAN TIAP BULAN PER KELAS - TAHUN ${tData.year}`, size: 11, bold: true }
        ],
        metaInfo: `Periode: ${selectedRekapKelasPeriode === "ganjil" ? "Semester Ganjil (Juli - Desember)" : selectedRekapKelasPeriode === "genap" ? "Semester Genap (Januari - Juni)" : "Tahun Penuh (Januari - Desember)"} ${tData.year}`,
        headers: s2Headers,
        colWidths: s2Widths,
        colAlignments: s2Aligns,
        rows: tData.rows.map((r) => [
          r.no,
          `Kelas ${r.kelas}`,
          r.jumlahSiswa,
          ...tData.monthsMeta.flatMap((m) => {
            const c = r.byMonth[m.monthNum];
            return [c ? c.H : 0, c && c.total > 0 ? `${c.pct}%` : "0%"];
          }),
          r.totalH,
          r.totalS,
          r.totalI,
          r.totalA,
          r.totalAll,
          `${r.pct}%`
        ]),
        totalRow: [
          "",
          "TOTAL KESELURUHAN",
          tData.grandTotal.jumlahSiswa,
          ...tData.monthsMeta.flatMap((m) => {
            const mt = tData.monthGrandTotals[m.monthNum];
            return [mt ? mt.H : 0, mt && mt.total > 0 ? `${mt.pct}%` : "0%"];
          }),
          tData.grandTotal.H,
          tData.grandTotal.S,
          tData.grandTotal.I,
          tData.grandTotal.A,
          tData.grandTotal.totalAll,
          `${tData.grandTotal.pct}%`
        ]
      });

      await saveExcelJSWorkbook(wb, `Total_Kehadiran_Tiap_Bulan_Per_Kelas_${tData.year}.xlsx`);
      notifyCetakSuccess("File Excel Rekap Kehadiran Tiap Bulan Per Kelas berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err?.message || "Gagal mengekspor Excel Kehadiran Per Kelas.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Printer className="w-5 h-5 text-blue-600" />
            Pusat Cetak Laporan PDF Resmi
          </h2>
          <p className="text-xs text-slate-500">
            Cetak dokumen administrasi guru berformat resmi lengkap dengan Kop Surat Sekolah, Tabel, dan Tanda Tangan.
          </p>
        </div>

        {/* Filter Opsi Cetak Per Semester */}
        <div className="bg-blue-50 dark:bg-blue-950/40 p-4 rounded-2xl border border-blue-200 dark:border-blue-900/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-blue-900 dark:text-blue-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Opsi Cetak Per Semester (Tahun Ajaran 2026/2027)</span>
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              Filter periode waktu data laporan yang akan dicetak pada seluruh dokumen PDF.
            </p>
          </div>
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value as any)}
            className="w-full md:w-auto px-3.5 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 outline-none shadow-xs cursor-pointer"
          >
            <option value="ganjil">Semester Ganjil 2026/2027 (Juli - Desember 2026)</option>
            <option value="genap">Semester Genap 2026/2027 (Januari - Juni 2027)</option>
            <option value="semua">Semua Semester / Tanpa Filter Periodik</option>
          </select>
        </div>

        {/* Titimangsa Cetak Laporan Controller */}
        <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-white">
                  Pengaturan Titimangsa Setiap Laporan Cetak / Download
                </h3>
                <p className="text-[11px] text-slate-500">
                  Titimangsa (tempat & tanggal) pada tanda tangan dokumen PDF yang dicetak dapat disesuaikan secara dinamis.
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs flex items-center gap-1.5 shrink-0">
              <span className="text-slate-400 text-[10px] uppercase font-bold">Hasil Titimangsa:</span>
              <span className="font-extrabold text-blue-700 dark:text-blue-300">
                {getResolvedTitimangsa({
                  ...config,
                  Titimangsa_Tempat: titimangsaTempat,
                  Titimangsa_Opsi: titimangsaOpsi,
                  Titimangsa_Tanggal_Manual: titimangsaTanggalManual
                }).fullTitimangsa}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Tempat / Kota Titimangsa *
              </label>
              <input
                type="text"
                value={titimangsaTempat}
                onChange={(e) => setTitimangsaTempat(e.target.value)}
                placeholder="Contoh: Sinarancang / Cirebon"
                className="w-full px-3 py-1.5 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Pilihan Tanggal Titimangsa
              </label>
              <select
                value={titimangsaOpsi}
                onChange={(e) => setTitimangsaOpsi(e.target.value as any)}
                className="w-full px-3 py-1.5 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none cursor-pointer"
              >
                <option value="otomatis">Otomatis (Tanggal Hari Ini)</option>
                <option value="akhir_bulan">Otomatis Akhir Bulan Periode</option>
                <option value="manual">Manual (Kustom Tanggal)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Tanggal Manual (Jika Opsi Manual)
              </label>
              <input
                type="date"
                value={titimangsaTanggalManual}
                onChange={(e) => setTitimangsaTanggalManual(e.target.value)}
                disabled={titimangsaOpsi !== "manual"}
                className={`w-full px-3 py-1.5 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none ${
                  titimangsaOpsi !== "manual" ? "opacity-40 cursor-not-allowed" : ""
                }`}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Absensi */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Laporan Rekapitulasi Absensi Bulanan Siswa
            </h3>
            <p className="text-xs text-slate-500">
              Menghasilkan rekapitulasi absensi perbulan dengan rincian tanggal (1-31), total Hadir, Sakit, Izin, Alpa, dan persentase kehadiran.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Filter Bulan & Tahun *</label>
                <input
                  type="month"
                  value={selectedAbsensiBulan}
                  onChange={(e) => setSelectedAbsensiBulan(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Pilih Kelas *</label>
                <select
                  value={selectedAbsensiKelas}
                  onChange={(e) => setSelectedAbsensiKelas(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Pilih Kelas</option>
                  {kelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Notice Blok Hari Minggu */}
            <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-xl p-2.5 text-[11px] text-red-800 dark:text-red-300 flex items-start gap-2">
              <span className="text-base leading-none">🔴</span>
              <div>
                <p className="font-bold">Kolom Hari Minggu Otomatis Diblok Warna Merah</p>
                <p className="text-[10px] text-red-700/80 dark:text-red-400">
                  Seluruh tanggal yang jatuh pada hari Minggu diwarnai blok merah sebagai penanda libur resmi pada dokumen PDF, pratinjau, dan ekspor.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleExportAbsensiPDF}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Absensi Bulanan (Hari Minggu Merah)</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleToggleAbsensiPreview}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                    showAbsensiPreview 
                      ? "bg-red-100 dark:bg-red-950/60 border-red-400 text-red-700 dark:text-red-300"
                      : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                  }`}
                >
                  {showAbsensiPreview ? <EyeOff className="w-3.5 h-3.5 text-red-600" /> : <Eye className="w-3.5 h-3.5 text-blue-600" />}
                  <span>{showAbsensiPreview ? "Tutup Pratinjau" : "Lihat Pratinjau Tabel"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportAbsensiExcel}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Unduh Excel</span>
                </button>
              </div>
            </div>
          </div>

          {/* Card 1B: Laporan Total Kehadiran Tiap Bulan Per Kelas */}
          <div className="p-5 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-2xl border border-indigo-200 dark:border-indigo-800 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Laporan Total Kehadiran Tiap Bulan Per Kelas</span>
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/70 dark:text-indigo-300 shrink-0">
                Semua Kelas
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Rekapitulasi total kehadiran siswa (H, S, I, A, &amp; %) untuk tiap kelas per bulan terpilih maupun matriks perbandingan 12 bulan (Jan–Des).
            </p>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-white dark:bg-slate-900 rounded-xl border border-indigo-200 dark:border-indigo-800/70 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setRekapKelasMode("bulanan")}
                className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                  rekapKelasMode === "bulanan"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-indigo-600"
                }`}
              >
                Per Bulan (H/S/I/A)
              </button>
              <button
                type="button"
                onClick={() => setRekapKelasMode("tahunan")}
                className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                  rekapKelasMode === "tahunan"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-indigo-600"
                }`}
              >
                Matriks Tiap Bulan (12 Bln)
              </button>
            </div>

            {rekapKelasMode === "bulanan" ? (
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">
                  Pilih Bulan &amp; Tahun *
                </label>
                <input
                  type="month"
                  value={selectedRekapKelasBulan}
                  onChange={(e) => setSelectedRekapKelasBulan(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Tahun *</label>
                  <select
                    value={selectedRekapKelasTahun}
                    onChange={(e) => setSelectedRekapKelasTahun(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    {tahunOptions.map((thn) => (
                      <option key={thn} value={thn}>
                        Tahun {thn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Rentang Bulan</label>
                  <select
                    value={selectedRekapKelasPeriode}
                    onChange={(e) => setSelectedRekapKelasPeriode(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="all">12 Bulan (Jan - Des)</option>
                    <option value="ganjil">Ganjil (Jul - Des)</option>
                    <option value="genap">Genap (Jan - Jun)</option>
                  </select>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleExportRekapKelasPDF}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>
                  {rekapKelasMode === "bulanan"
                    ? "Cetak PDF Total Kehadiran Per Kelas"
                    : "Cetak PDF Matriks Kehadiran Tiap Bulan"}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleToggleRekapKelasPreview}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                    showRekapKelasPreview
                      ? "bg-indigo-100 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300"
                      : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                  }`}
                >
                  {showRekapKelasPreview ? <EyeOff className="w-3.5 h-3.5 text-indigo-600" /> : <Eye className="w-3.5 h-3.5 text-indigo-600" />}
                  <span>{showRekapKelasPreview ? "Tutup Pratinjau" : "Lihat Pratinjau"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportRekapKelasExcel}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Unduh Excel</span>
                </button>
              </div>
            </div>
          </div>

          {/* Card Absensi Guru */}
          <div className="p-5 bg-blue-50/50 dark:bg-blue-950/20 rounded-2xl border border-blue-200 dark:border-blue-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              Laporan Rekapitulasi Absensi Guru & Pegawai
            </h3>
            <p className="text-xs text-slate-500">
              Rekapitulasi kehadiran guru per bulan berformat resmi dengan rincian tanggal (1-31), Hari Minggu diblok merah, dan tanda tangan ber-titimangsa.
            </p>

            <div className="pt-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Filter Bulan & Tahun *</label>
              <input
                type="month"
                value={selectedAbsensiGuruBulan}
                onChange={(e) => setSelectedAbsensiGuruBulan(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              />
            </div>

            {/* Notice Blok Hari Minggu */}
            <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-xl p-2.5 text-[11px] text-red-800 dark:text-red-300 flex items-start gap-2">
              <span className="text-base leading-none">🔴</span>
              <div>
                <p className="font-bold">Hari Minggu Otomatis Diblok Warna Merah (Libur)</p>
                <p className="text-[10px] text-red-700/80 dark:text-red-400">
                  Seluruh tanggal hari Minggu otomatis diwarnai merah pada header dan sel rekap absensi guru.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleExportAbsensiGuruPDF}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Rekap Absensi Guru (Hari Minggu Merah)</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleExtraPreview("absensi_guru")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                  activeExtraPreview === "absensi_guru"
                    ? "bg-blue-100 dark:bg-blue-950/60 border-blue-400 text-blue-700 dark:text-blue-300"
                    : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {activeExtraPreview === "absensi_guru" ? <EyeOff className="w-3.5 h-3.5 text-blue-600" /> : <Eye className="w-3.5 h-3.5 text-blue-600" />}
                <span>{activeExtraPreview === "absensi_guru" ? "Tutup Pratinjau Tabel" : "Lihat Pratinjau Tabel"}</span>
              </button>
            </div>
          </div>

          {/* Card Tabungan Bulanan */}
          <div className="p-5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200 dark:border-emerald-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              Laporan Rekapitulasi Tabungan Siswa
            </h3>
            <p className="text-xs text-slate-500">
              Menghasilkan rekapitulasi tabungan perbulan ber-Kop Sekolah resmi dengan rincian nama siswa, kelas, total masuk (setoran), keluar (penarikan), dan total saldo.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Filter Bulan & Tahun *</label>
                <input
                  type="month"
                  value={selectedTabunganBulan}
                  onChange={(e) => setSelectedTabunganBulan(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Pilih Kelas *</label>
                <select
                  value={selectedTabunganKelas}
                  onChange={(e) => setSelectedTabunganKelas(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Pilih Kelas</option>
                  {kelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleExportTabunganPDF}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Rekap Tabungan</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleExtraPreview("tabungan")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                  activeExtraPreview === "tabungan"
                    ? "bg-emerald-100 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300"
                    : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {activeExtraPreview === "tabungan" ? <EyeOff className="w-3.5 h-3.5 text-emerald-600" /> : <Eye className="w-3.5 h-3.5 text-emerald-600" />}
                <span>{activeExtraPreview === "tabungan" ? "Tutup Pratinjau Tabel" : "Lihat Pratinjau Tabel"}</span>
              </button>
            </div>
          </div>

          {/* Card Infaq Bulanan */}
          <div className="p-5 bg-amber-50/50 dark:bg-amber-950/20 rounded-2xl border border-amber-200 dark:border-amber-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              Laporan Rekapitulasi Infaq Bulanan
            </h3>
            <p className="text-xs text-slate-500">
              Rekapitulasi transaksi infaq (pemasukan & pengeluaran) per bulan yang tersinkronisasi dari akun guru & admin per kelas.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Filter Bulan & Tahun *</label>
                <input
                  type="month"
                  value={selectedInfaqBulan}
                  onChange={(e) => setSelectedInfaqBulan(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Pilih Kelas</label>
                <select
                  value={selectedInfaqKelas}
                  onChange={(e) => setSelectedInfaqKelas(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Semua Kelas (Seluruh Sekolah)</option>
                  {kelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleExportInfaqPDF}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Rekap Infaq Bulanan</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleExtraPreview("infaq")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                  activeExtraPreview === "infaq"
                    ? "bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-700 dark:text-amber-300"
                    : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {activeExtraPreview === "infaq" ? <EyeOff className="w-3.5 h-3.5 text-amber-600" /> : <Eye className="w-3.5 h-3.5 text-amber-600" />}
                <span>{activeExtraPreview === "infaq" ? "Tutup Pratinjau Tabel" : "Lihat Pratinjau Tabel"}</span>
              </button>
            </div>
          </div>

          {/* Card 2: Leger Nilai */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Laporan Leger Nilai Akademik
            </h3>
            <p className="text-xs text-slate-500">
              Format matrik lanskap seluruh nilai tugas, UH, UTS, UAS beserta total dan rata-rata.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <select
                value={selectedNilaiKelas}
                onChange={(e) => setSelectedNilaiKelas(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              >
                <option value="">Pilih Kelas</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>

              <select
                value={selectedNilaiMapel}
                onChange={(e) => setSelectedNilaiMapel(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              >
                <option value="">Pilih Mapel</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.namaMapel}>
                    {m.namaMapel}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleExportLegerPDF}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Leger Nilai</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleExtraPreview("leger_nilai")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                  activeExtraPreview === "leger_nilai"
                    ? "bg-red-100 dark:bg-red-950/60 border-red-400 text-red-700 dark:text-red-300"
                    : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {activeExtraPreview === "leger_nilai" ? <EyeOff className="w-3.5 h-3.5 text-red-600" /> : <Eye className="w-3.5 h-3.5 text-blue-600" />}
                <span>{activeExtraPreview === "leger_nilai" ? "Tutup Pratinjau Tabel" : "Lihat Pratinjau Tabel"}</span>
              </button>
            </div>
          </div>

          {/* Card 3: Agenda Mengajar */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Jurnal Agenda Mengajar Harian
            </h3>
            <p className="text-xs text-slate-500">
              Dokumen resmi jurnal mengajar harian guru untuk verifikasi kepala sekolah dan pengawas.
            </p>
            <div className="space-y-2 pt-2">
              <button
                onClick={handleExportAgendaPDF}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Jurnal Agenda</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleExtraPreview("agenda")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                  activeExtraPreview === "agenda"
                    ? "bg-red-100 dark:bg-red-950/60 border-red-400 text-red-700 dark:text-red-300"
                    : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {activeExtraPreview === "agenda" ? <EyeOff className="w-3.5 h-3.5 text-red-600" /> : <Eye className="w-3.5 h-3.5 text-blue-600" />}
                <span>{activeExtraPreview === "agenda" ? "Tutup Pratinjau Tabel" : "Lihat Pratinjau Tabel"}</span>
              </button>
            </div>
          </div>

          {/* Card 4: Bimbingan BK */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Catatan Bimbingan Guru Wali
            </h3>
            <p className="text-xs text-slate-500">
              Laporan penanganan kasus dan konseling siswa perwalian untuk arsip sekolah.
            </p>
            <div className="space-y-2 pt-2">
              <button
                onClick={handleExportBimbinganPDF}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Bimbingan Guru Wali</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleExtraPreview("bimbingan")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                  activeExtraPreview === "bimbingan"
                    ? "bg-red-100 dark:bg-red-950/60 border-red-400 text-red-700 dark:text-red-300"
                    : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {activeExtraPreview === "bimbingan" ? <EyeOff className="w-3.5 h-3.5 text-red-600" /> : <Eye className="w-3.5 h-3.5 text-blue-600" />}
                <span>{activeExtraPreview === "bimbingan" ? "Tutup Pratinjau Tabel" : "Lihat Pratinjau Tabel"}</span>
              </button>
            </div>
          </div>

          {/* Card 5: Riwayat Harian Absensi */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Laporan Riwayat Harian Absensi
            </h3>
            <p className="text-xs text-slate-500">
              Cetak laporan detail riwayat scan dan input absensi harian per tanggal dan kelas.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Tanggal</label>
                <input
                  type="date"
                  value={riwayatAbsensiTanggal}
                  onChange={(e) => setRiwayatAbsensiTanggal(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Kelas</label>
                <select
                  value={riwayatAbsensiKelas}
                  onChange={(e) => setRiwayatAbsensiKelas(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Semua Kelas</option>
                  {kelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleExportRiwayatAbsensiPDF}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Riwayat Absensi</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleExtraPreview("riwayat_absensi")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                  activeExtraPreview === "riwayat_absensi"
                    ? "bg-red-100 dark:bg-red-950/60 border-red-400 text-red-700 dark:text-red-300"
                    : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {activeExtraPreview === "riwayat_absensi" ? <EyeOff className="w-3.5 h-3.5 text-red-600" /> : <Eye className="w-3.5 h-3.5 text-blue-600" />}
                <span>{activeExtraPreview === "riwayat_absensi" ? "Tutup Pratinjau Tabel" : "Lihat Pratinjau Tabel"}</span>
              </button>
            </div>
          </div>

          {/* Card 6: Riwayat Input Nilai Akademik */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Laporan Riwayat Input Nilai Akademik
            </h3>
            <p className="text-xs text-slate-500">
              Daftar riwayat seluruh input nilai tugas, UH, UTS, dan UAS per kelas dan mata pelajaran.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Kelas</label>
                <select
                  value={riwayatNilaiKelas}
                  onChange={(e) => setRiwayatNilaiKelas(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Semua Kelas</option>
                  {kelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Mapel</label>
                <select
                  value={riwayatNilaiMapel}
                  onChange={(e) => setRiwayatNilaiMapel(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Semua Mapel</option>
                  {mapelList.map((m) => (
                    <option key={m.id} value={m.namaMapel}>
                      {m.namaMapel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleExportRiwayatNilaiPDF}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Cetak PDF Riwayat Nilai</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleExtraPreview("riwayat_nilai")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all cursor-pointer ${
                  activeExtraPreview === "riwayat_nilai"
                    ? "bg-red-100 dark:bg-red-950/60 border-red-400 text-red-700 dark:text-red-300"
                    : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {activeExtraPreview === "riwayat_nilai" ? <EyeOff className="w-3.5 h-3.5 text-red-600" /> : <Eye className="w-3.5 h-3.5 text-blue-600" />}
                <span>{activeExtraPreview === "riwayat_nilai" ? "Tutup Pratinjau Tabel" : "Lihat Pratinjau Tabel"}</span>
              </button>
            </div>
          </div>
        </div>

        <div ref={previewSectionRef}>
        {/* PRATINJAU INTERAKTIF MATRIKS ABSENSI BULANAN DENGAN BLOK HARI MINGGU */}
        {showAbsensiPreview && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-red-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            {/* Header Pratinjau */}
            <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-xs">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base">
                      Pratinjau Matriks Absensi Bulanan
                    </h3>
                    <span className="bg-white text-red-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-full shadow-xs">
                      Hari Minggu Diblok Merah
                    </span>
                  </div>
                  <p className="text-xs text-red-100">
                    {selectedAbsensiKelas ? `Kelas ${selectedAbsensiKelas}` : "Semua Kelas"} • Bulan {absensiPreviewData?.namaBulanIndo || selectedAbsensiBulan} {absensiPreviewData?.year || ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportAbsensiPDF}
                  className="px-3 py-1.5 bg-white text-red-700 hover:bg-red-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  onClick={handleExportAbsensiExcel}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  onClick={() => setShowAbsensiPreview(false)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
                  title="Tutup Pratinjau"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {!selectedAbsensiKelas ? (
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl p-4 text-center">
                  <AlertCircle className="w-6 h-6 text-amber-600 mx-auto mb-2" />
                  <p className="text-xs font-bold text-amber-800 dark:text-amber-200">
                    Silakan Pilih Kelas pada form Card Absensi di atas
                  </p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                    Pilih salah satu kelas untuk menampilkan rincian matriks absensi harian siswa beserta kolom Hari Minggu yang diblok merah.
                  </p>
                </div>
              ) : absensiPreviewData && absensiPreviewData.studentRows.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center text-slate-500">
                  <p className="text-xs font-medium">Belum ada siswa terdaftar di Kelas {selectedAbsensiKelas}.</p>
                </div>
              ) : absensiPreviewData ? (
                <>
                  {/* Legend & Info Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-red-500" />
                        Keterangan Warna:
                      </span>
                      <div className="flex items-center gap-1.5 bg-red-100 dark:bg-red-950/80 px-2.5 py-1 rounded-md border border-red-300 dark:border-red-800">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block animate-pulse"></span>
                        <span className="font-bold text-[11px] text-red-800 dark:text-red-200">
                          Hari Minggu (Libur) : Diblok Merah
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="font-black text-emerald-600">H</span> = Hadir
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="font-black text-amber-600">S</span> = Sakit
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="font-black text-blue-600">I</span> = Izin
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="font-black text-red-600">A</span> = Alpa
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Total Siswa: <strong className="text-slate-800 dark:text-white">{absensiPreviewData.studentRows.length}</strong> | 
                      Hari Minggu Bulan Ini: <strong className="text-red-600">Tgl {absensiPreviewData.sundayDays.join(", ")}</strong>
                    </div>
                  </div>

                  {/* Table Matriks Horizontal Scroll */}
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs max-h-[540px]">
                    <table className="w-full text-xs border-collapse">
                      <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 select-none shadow-xs">
                        <tr>
                          <th className="sticky left-0 z-30 bg-slate-100 dark:bg-slate-800 p-2 text-center border-b border-r border-slate-200 dark:border-slate-700 min-w-[36px]">
                            No
                          </th>
                          <th className="sticky left-[36px] z-30 bg-slate-100 dark:bg-slate-800 p-2 text-left border-b border-r border-slate-200 dark:border-slate-700 min-w-[170px]">
                            Nama Siswa
                          </th>

                          {/* Hari 1..daysInMonth dengan blok merah pada hari Minggu */}
                          {absensiPreviewData.daySummary.map((d) => (
                            <th
                              key={d.dayNum}
                              className={`p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 min-w-[32px] transition-colors ${
                                d.isSun
                                  ? "bg-red-600 text-white font-extrabold border-r-red-700 shadow-inner"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                              }`}
                            >
                              <div className="leading-tight">
                                <span className={`text-xs block ${d.isSun ? "text-white font-black" : "font-bold"}`}>
                                  {d.dayNum}
                                </span>
                                <span className={`text-[9px] block uppercase ${d.isSun ? "text-red-100 font-extrabold" : "text-slate-400"}`}>
                                  {d.dayName}
                                </span>
                              </div>
                            </th>
                          ))}

                          <th className="p-2 text-center bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-b border-r border-slate-200 dark:border-slate-700 min-w-[32px]">
                            H
                          </th>
                          <th className="p-2 text-center bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-b border-r border-slate-200 dark:border-slate-700 min-w-[32px]">
                            S
                          </th>
                          <th className="p-2 text-center bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-b border-r border-slate-200 dark:border-slate-700 min-w-[32px]">
                            I
                          </th>
                          <th className="p-2 text-center bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-b border-r border-slate-200 dark:border-slate-700 min-w-[32px]">
                            A
                          </th>
                          <th className="p-2 text-center bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-b border-slate-200 dark:border-slate-700 min-w-[44px]">
                            %
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {absensiPreviewData.studentRows.map((s, idx) => (
                          <tr 
                            key={s.id} 
                            className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                              idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/30 dark:bg-slate-900/50"
                            }`}
                          >
                            <td className="sticky left-0 z-10 bg-inherit p-2 text-center text-slate-500 border-r border-slate-200 dark:border-slate-700 font-medium">
                              {s.no}
                            </td>
                            <td className="sticky left-[36px] z-10 bg-inherit p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[200px]" title={s.nama}>
                              {s.nama}
                              <span className="block text-[10px] text-slate-400 font-normal">NISN: {s.nisn}</span>
                            </td>

                            {/* Render kolom tanggal 1..daysInMonth */}
                            {Array.from({ length: absensiPreviewData.daysInMonth }, (_, i) => {
                              const day = i + 1;
                              const isSun = absensiPreviewData.sundayDays.includes(day);
                              const status = s.dayStatusMap[day];

                              if (isSun) {
                                return (
                                  <td
                                    key={day}
                                    className="p-1 text-center bg-red-100 dark:bg-red-950/70 border-r border-red-200 dark:border-red-900/70"
                                    title={`Tanggal ${day} (${absensiPreviewData.namaBulanIndo}) adalah Hari Minggu - Libur`}
                                  >
                                    <span className="text-[11px] font-black text-red-600 dark:text-red-400">
                                      —
                                    </span>
                                  </td>
                                );
                              }

                              return (
                                <td
                                  key={day}
                                  className="p-1 text-center border-r border-slate-200 dark:border-slate-700/80"
                                >
                                  {status === "H" && (
                                    <span className="inline-block px-1 rounded-sm bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-black text-[10px]">
                                      H
                                    </span>
                                  )}
                                  {status === "S" && (
                                    <span className="inline-block px-1 rounded-sm bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-black text-[10px]">
                                      S
                                    </span>
                                  )}
                                  {status === "I" && (
                                    <span className="inline-block px-1 rounded-sm bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-black text-[10px]">
                                      I
                                    </span>
                                  )}
                                  {status === "A" && (
                                    <span className="inline-block px-1 rounded-sm bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 font-black text-[10px]">
                                      A
                                    </span>
                                  )}
                                  {!status && (
                                    <span className="text-[10px] text-slate-300 dark:text-slate-600">
                                      •
                                    </span>
                                  )}
                                </td>
                              );
                            })}

                            <td className="p-1.5 text-center font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/20 border-r border-slate-200 dark:border-slate-700">
                              {s.H}
                            </td>
                            <td className="p-1.5 text-center font-bold text-amber-700 dark:text-amber-300 bg-amber-50/40 dark:bg-amber-950/20 border-r border-slate-200 dark:border-slate-700">
                              {s.S}
                            </td>
                            <td className="p-1.5 text-center font-bold text-blue-700 dark:text-blue-300 bg-blue-50/40 dark:bg-blue-950/20 border-r border-slate-200 dark:border-slate-700">
                              {s.I}
                            </td>
                            <td className="p-1.5 text-center font-bold text-red-700 dark:text-red-300 bg-red-50/40 dark:bg-red-950/20 border-r border-slate-200 dark:border-slate-700">
                              {s.A}
                            </td>
                            <td className="p-1.5 text-center font-black text-indigo-700 dark:text-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/20">
                              {s.pct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>

                      {/* Baris Ringkasan Hadir / Hari Libur Minggu */}
                      <tfoot className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold border-t-2 border-slate-300 dark:border-slate-600 text-xs">
                        <tr>
                          <td colSpan={2} className="sticky left-0 z-10 bg-slate-100 dark:bg-slate-800 p-2 text-right border-r border-slate-300 dark:border-slate-600 uppercase text-[10px]">
                            Jml Siswa Hadir:
                          </td>
                          {absensiPreviewData.daySummary.map((d) => (
                            <td
                              key={d.dayNum}
                              className={`p-1 text-center border-r border-slate-200 dark:border-slate-700 text-[10px] ${
                                d.isSun 
                                  ? "bg-red-200 dark:bg-red-900/60 text-red-800 dark:text-red-200 font-black border-r-red-400" 
                                  : "text-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {d.isSun ? "LIBUR" : d.hadirCount}
                            </td>
                          ))}
                          <td colSpan={5} className="p-2 text-center text-[10px] text-slate-500">
                            —
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}

        {/* PRATINJAU INTERAKTIF TOTAL KEHADIRAN TIAP BULAN UNTUK TIAP KELAS */}
        {showRekapKelasPreview && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-indigo-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-indigo-600 to-blue-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-xs">
                  <BarChart3 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-base">
                      {rekapKelasMode === "bulanan"
                        ? "Pratinjau Total Kehadiran Siswa Per Kelas (Bulanan)"
                        : "Pratinjau Matriks Kehadiran Tiap Bulan Untuk Tiap Kelas"}
                    </h3>
                    <span className="bg-white text-indigo-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-full shadow-xs">
                      {kelasOptions.length} Kelas
                    </span>
                  </div>
                  <p className="text-xs text-indigo-100">
                    {rekapKelasMode === "bulanan"
                      ? `Periode: ${rekapKehadiranPerKelasBulan.namaBulanIndo} ${rekapKehadiranPerKelasBulan.year}`
                      : `Tahun ${rekapKehadiranPerKelasTahunan.year} • ${
                          selectedRekapKelasPeriode === "ganjil"
                            ? "Semester Ganjil (Jul-Des)"
                            : selectedRekapKelasPeriode === "genap"
                            ? "Semester Genap (Jan-Jun)"
                            : "12 Bulan Penuh (Jan-Des)"
                        }`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-white/15 p-1 rounded-lg text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setRekapKelasMode("bulanan")}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      rekapKelasMode === "bulanan" ? "bg-white text-indigo-700" : "text-white hover:bg-white/10"
                    }`}
                  >
                    Per Bulan
                  </button>
                  <button
                    type="button"
                    onClick={() => setRekapKelasMode("tahunan")}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      rekapKelasMode === "tahunan" ? "bg-white text-indigo-700" : "text-white hover:bg-white/10"
                    }`}
                  >
                    Tiap Bulan (Matriks)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleExportRekapKelasPDF}
                  className="px-3 py-1.5 bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportRekapKelasExcel}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRekapKelasPreview(false)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
                  title="Tutup Pratinjau"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {kelasOptions.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center text-slate-500">
                  <Users className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs font-bold">Belum ada data kelas atau siswa terdaftar.</p>
                </div>
              ) : rekapKelasMode === "bulanan" ? (
                <>
                  {/* Ringkasan Angka Bulan Terpilih */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] font-bold uppercase text-slate-400">Total Siswa</span>
                      <p className="text-lg font-black text-slate-800 dark:text-white">{rekapKehadiranPerKelasBulan.grandTotal.jumlahSiswa}</p>
                    </div>
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                      <span className="text-[10px] font-bold uppercase text-emerald-600">Total Hadir (H)</span>
                      <p className="text-lg font-black text-emerald-700 dark:text-emerald-300">{rekapKehadiranPerKelasBulan.grandTotal.H}</p>
                    </div>
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800">
                      <span className="text-[10px] font-bold uppercase text-amber-600">Total Sakit (S)</span>
                      <p className="text-lg font-black text-amber-700 dark:text-amber-300">{rekapKehadiranPerKelasBulan.grandTotal.S}</p>
                    </div>
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800">
                      <span className="text-[10px] font-bold uppercase text-blue-600">Total Izin (I)</span>
                      <p className="text-lg font-black text-blue-700 dark:text-blue-300">{rekapKehadiranPerKelasBulan.grandTotal.I}</p>
                    </div>
                    <div className="p-3 bg-red-50 dark:bg-red-950/40 rounded-xl border border-red-200 dark:border-red-800">
                      <span className="text-[10px] font-bold uppercase text-red-600">Total Alpa (A)</span>
                      <p className="text-lg font-black text-red-700 dark:text-red-300">{rekapKehadiranPerKelasBulan.grandTotal.A}</p>
                    </div>
                    <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800">
                      <span className="text-[10px] font-bold uppercase text-indigo-600">Persentase Hadir</span>
                      <p className="text-lg font-black text-indigo-700 dark:text-indigo-300">{rekapKehadiranPerKelasBulan.grandTotal.pct}%</p>
                    </div>
                  </div>

                  {/* Tabel Per Bulan Semua Kelas */}
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                    <table className="w-full text-xs border-collapse">
                      <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase text-[11px]">
                        <tr>
                          <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 w-12">No</th>
                          <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Kelas</th>
                          <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Jml Siswa</th>
                          <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Hari Aktif</th>
                          <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">Hadir (H)</th>
                          <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">Sakit (S)</th>
                          <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">Izin (I)</th>
                          <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300">Alpa (A)</th>
                          <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Total Catatan</th>
                          <th className="p-3 text-center border-b border-slate-200 dark:border-slate-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">% Hadir</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {rekapKehadiranPerKelasBulan.rows.map((r) => (
                          <tr key={r.kelas} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{r.no}</td>
                            <td className="p-2.5 font-bold text-slate-800 dark:text-white border-r border-slate-200 dark:border-slate-800">
                              Kelas {r.kelas}
                            </td>
                            <td className="p-2.5 text-center font-semibold text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">
                              {r.jumlahSiswa}
                            </td>
                            <td className="p-2.5 text-center text-slate-600 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800">
                              {r.hariAktif} hari
                            </td>
                            <td className="p-2.5 text-center font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/20 border-r border-slate-200 dark:border-slate-800">
                              {r.H}
                            </td>
                            <td className="p-2.5 text-center font-bold text-amber-700 dark:text-amber-300 bg-amber-50/40 dark:bg-amber-950/20 border-r border-slate-200 dark:border-slate-800">
                              {r.S}
                            </td>
                            <td className="p-2.5 text-center font-bold text-blue-700 dark:text-blue-300 bg-blue-50/40 dark:bg-blue-950/20 border-r border-slate-200 dark:border-slate-800">
                              {r.I}
                            </td>
                            <td className="p-2.5 text-center font-bold text-red-700 dark:text-red-300 bg-red-50/40 dark:bg-red-950/20 border-r border-slate-200 dark:border-slate-800">
                              {r.A}
                            </td>
                            <td className="p-2.5 text-center font-bold text-slate-700 dark:text-slate-200 border-r border-slate-200 dark:border-slate-800">
                              {r.totalTercatat}
                            </td>
                            <td className="p-2.5 text-center font-black text-indigo-700 dark:text-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/20">
                              {r.pct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-100 font-black border-t-2 border-indigo-300 dark:border-indigo-700">
                        <tr>
                          <td colSpan={2} className="p-3 text-right uppercase text-[11px] border-r border-indigo-200 dark:border-indigo-800">
                            Total Keseluruhan Sekolah:
                          </td>
                          <td className="p-3 text-center border-r border-indigo-200 dark:border-indigo-800">{rekapKehadiranPerKelasBulan.grandTotal.jumlahSiswa}</td>
                          <td className="p-3 text-center border-r border-indigo-200 dark:border-indigo-800">{rekapKehadiranPerKelasBulan.grandTotal.hariAktif} hari</td>
                          <td className="p-3 text-center text-emerald-700 dark:text-emerald-300 border-r border-indigo-200 dark:border-indigo-800">{rekapKehadiranPerKelasBulan.grandTotal.H}</td>
                          <td className="p-3 text-center text-amber-700 dark:text-amber-300 border-r border-indigo-200 dark:border-indigo-800">{rekapKehadiranPerKelasBulan.grandTotal.S}</td>
                          <td className="p-3 text-center text-blue-700 dark:text-blue-300 border-r border-indigo-200 dark:border-indigo-800">{rekapKehadiranPerKelasBulan.grandTotal.I}</td>
                          <td className="p-3 text-center text-red-700 dark:text-red-300 border-r border-indigo-200 dark:border-indigo-800">{rekapKehadiranPerKelasBulan.grandTotal.A}</td>
                          <td className="p-3 text-center border-r border-indigo-200 dark:border-indigo-800">{rekapKehadiranPerKelasBulan.grandTotal.totalTercatat}</td>
                          <td className="p-3 text-center text-indigo-700 dark:text-indigo-300">{rekapKehadiranPerKelasBulan.grandTotal.pct}%</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </>
              ) : (
                <>
                  {/* Mode Matriks Tiap Bulan Untuk Tiap Kelas */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
                      Menampilkan <strong>total Hadir</strong> dan <strong>persentase kehadiran (%)</strong> per bulan untuk setiap kelas di tahun <strong>{rekapKehadiranPerKelasTahunan.year}</strong>.
                    </span>
                    <span className="font-bold text-indigo-700 dark:text-indigo-300">
                      Total Kehadiran Sekolah: {rekapKehadiranPerKelasTahunan.grandTotal.H} ({rekapKehadiranPerKelasTahunan.grandTotal.pct}%)
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                    <table className="w-full text-xs border-collapse">
                      <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[11px]">
                        <tr>
                          <th className="sticky left-0 z-20 bg-slate-100 dark:bg-slate-800 p-2.5 text-center border-b border-r border-slate-200 dark:border-slate-700 w-10">No</th>
                          <th className="sticky left-[40px] z-20 bg-slate-100 dark:bg-slate-800 p-2.5 text-left border-b border-r border-slate-200 dark:border-slate-700 min-w-[110px]">Kelas</th>
                          <th className="p-2.5 text-center border-b border-r border-slate-200 dark:border-slate-700 min-w-[60px]">Siswa</th>
                          {rekapKehadiranPerKelasTahunan.monthsMeta.map((m) => (
                            <th key={m.monthNum} className="p-2 text-center border-b border-r border-slate-200 dark:border-slate-700 min-w-[64px]">
                              {m.shortName}
                            </th>
                          ))}
                          <th className="p-2.5 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 min-w-[70px]">Total H</th>
                          <th className="p-2.5 text-center border-b border-slate-200 dark:border-slate-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 min-w-[60px]">%</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {rekapKehadiranPerKelasTahunan.rows.map((r) => (
                          <tr key={r.kelas} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 bg-white dark:bg-slate-900">
                            <td className="sticky left-0 z-10 bg-inherit p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{r.no}</td>
                            <td className="sticky left-[40px] z-10 bg-inherit p-2.5 font-bold text-slate-800 dark:text-white border-r border-slate-200 dark:border-slate-800">
                              Kelas {r.kelas}
                            </td>
                            <td className="p-2.5 text-center font-semibold text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">
                              {r.jumlahSiswa}
                            </td>
                            {rekapKehadiranPerKelasTahunan.monthsMeta.map((m) => {
                              const cell = r.byMonth[m.monthNum];
                              const hasData = cell && cell.total > 0;
                              return (
                                <td key={m.monthNum} className="p-2 text-center border-r border-slate-200 dark:border-slate-800">
                                  {hasData ? (
                                    <div className="leading-tight">
                                      <span className="block font-extrabold text-emerald-700 dark:text-emerald-300">{cell.H}</span>
                                      <span className="block text-[10px] text-slate-400 font-semibold">{cell.pct}%</span>
                                    </div>
                                  ) : (
                                    <span className="text-slate-300 dark:text-slate-600">-</span>
                                  )}
                                </td>
                              );
                            })}
                            <td className="p-2.5 text-center font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/20 border-r border-slate-200 dark:border-slate-800">
                              {r.totalH}
                            </td>
                            <td className="p-2.5 text-center font-black text-indigo-700 dark:text-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/20">
                              {r.pct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-100 font-black border-t-2 border-indigo-300 dark:border-indigo-700">
                        <tr>
                          <td colSpan={2} className="sticky left-0 z-10 bg-indigo-50 dark:bg-indigo-950 p-2.5 text-right uppercase text-[10px] border-r border-indigo-200 dark:border-indigo-800">
                            Total Sekolah:
                          </td>
                          <td className="p-2.5 text-center border-r border-indigo-200 dark:border-indigo-800">
                            {rekapKehadiranPerKelasTahunan.grandTotal.jumlahSiswa}
                          </td>
                          {rekapKehadiranPerKelasTahunan.monthsMeta.map((m) => {
                            const mt = rekapKehadiranPerKelasTahunan.monthGrandTotals[m.monthNum];
                            const hasData = mt && mt.total > 0;
                            return (
                              <td key={m.monthNum} className="p-2 text-center border-r border-indigo-200 dark:border-indigo-800">
                                {hasData ? (
                                  <div className="leading-tight">
                                    <span className="block text-emerald-700 dark:text-emerald-300">{mt.H}</span>
                                    <span className="block text-[10px] text-indigo-600 dark:text-indigo-300">{mt.pct}%</span>
                                  </div>
                                ) : (
                                  <span className="text-slate-400">-</span>
                                )}
                              </td>
                            );
                          })}
                          <td className="p-2.5 text-center text-emerald-700 dark:text-emerald-300 border-r border-indigo-200 dark:border-indigo-800">
                            {rekapKehadiranPerKelasTahunan.grandTotal.H}
                          </td>
                          <td className="p-2.5 text-center text-indigo-700 dark:text-indigo-300">
                            {rekapKehadiranPerKelasTahunan.grandTotal.pct}%
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* PRATINJAU INTERAKTIF 8 LAPORAN LAINNYA */}
        {activeExtraPreview === "absensi_guru" && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-blue-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-blue-600 to-sky-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-xs">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-extrabold text-base">
                      Pratinjau Tabel Absensi Guru &amp; Pegawai
                    </h3>
                    <span className="bg-white text-blue-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-full shadow-xs">
                      Hari Minggu Diblok Merah
                    </span>
                  </div>
                  <p className="text-xs text-blue-100">
                    Bulan {absensiGuruPreviewData.namaBulanIndo} {absensiGuruPreviewData.year} • {absensiGuruPreviewData.totalGurus} Guru &amp; Pegawai
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportAbsensiGuruPDF}
                  className="px-3 py-1.5 bg-white text-blue-700 hover:bg-blue-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExtraPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
                  title="Tutup Pratinjau"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-emerald-100 border border-emerald-400 text-emerald-700 font-black flex items-center justify-center">.</span>
                  Hadir (.)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-amber-100 border border-amber-400 text-amber-700 font-bold flex items-center justify-center">S</span>
                  Sakit
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-blue-100 border border-blue-400 text-blue-700 font-bold flex items-center justify-center">I</span>
                  Izin
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-orange-100 border border-orange-400 text-orange-700 font-bold flex items-center justify-center">A</span>
                  Alpa
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-5 h-4 rounded bg-purple-100 border border-purple-400 text-purple-700 font-bold flex items-center justify-center text-[9px]">DL</span>
                  Dinas Luar
                </span>
                <span className="flex items-center gap-1.5 text-red-700 dark:text-red-400 font-bold">
                  <span className="w-4 h-4 rounded bg-red-600 text-white font-bold flex items-center justify-center">L</span>
                  Hari Minggu (Libur)
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                <table className="w-full text-[11px] border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                    <tr>
                      <th className="sticky left-0 z-20 bg-slate-100 dark:bg-slate-800 p-2 text-center border-b border-r border-slate-200 dark:border-slate-700 w-9">No</th>
                      <th className="sticky left-[36px] z-20 bg-slate-100 dark:bg-slate-800 p-2 text-left border-b border-r border-slate-200 dark:border-slate-700 min-w-[160px]">Nama Guru / Pegawai</th>
                      <th className="p-2 text-left border-b border-r border-slate-200 dark:border-slate-700 min-w-[110px]">NIP</th>
                      <th className="p-2 text-left border-b border-r border-slate-200 dark:border-slate-700 min-w-[90px]">Jabatan</th>
                      {absensiGuruPreviewData.daySummary.map((d) => (
                        <th
                          key={d.dayNum}
                          className={`p-1 text-center border-b border-r min-w-[26px] ${
                            d.isSun
                              ? "bg-red-600 text-white border-red-700"
                              : "border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <div className="leading-tight">
                            <span className="block text-[10px] font-black">{d.dayNum}</span>
                            <span className={`block text-[8px] font-semibold ${d.isSun ? "text-red-100" : "text-slate-400"}`}>
                              {d.dayName}
                            </span>
                          </div>
                        </th>
                      ))}
                      <th className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700">H</th>
                      <th className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-blue-50 dark:bg-blue-950/50 text-blue-700">I</th>
                      <th className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/50 text-amber-700">S</th>
                      <th className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-red-50 dark:bg-red-950/50 text-red-700">A</th>
                      <th className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-purple-50 dark:bg-purple-950/50 text-purple-700">DL</th>
                      <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {absensiGuruPreviewData.guruRows.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 bg-white dark:bg-slate-900">
                        <td className="sticky left-0 z-10 bg-inherit p-2 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{g.no}</td>
                        <td className="sticky left-[36px] z-10 bg-inherit p-2 font-bold text-slate-800 dark:text-white border-r border-slate-200 dark:border-slate-800 truncate max-w-[180px]">{g.nama}</td>
                        <td className="p-2 text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">{g.nip}</td>
                        <td className="p-2 text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">{g.jabatan}</td>
                        {absensiGuruPreviewData.daySummary.map((d) => {
                          const st = g.dayMap[d.dayNum];
                          if (d.isSun) {
                            return (
                              <td
                                key={d.dayNum}
                                className="p-1 text-center font-black bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-r border-red-200 dark:border-red-900 text-[9px]"
                              >
                                L
                              </td>
                            );
                          }
                          const symbol =
                            st === "Hadir" ? "." :
                            st === "Izin" ? "I" :
                            st === "Sakit" ? "S" :
                            st === "Alpa" ? "A" :
                            st === "Dinas Luar" ? "DL" : "-";
                          const cellClass =
                            st === "Hadir" ? "text-emerald-700 font-black text-sm" :
                            st === "Sakit" ? "bg-amber-50 text-amber-700 font-bold" :
                            st === "Izin" ? "bg-blue-50 text-blue-700 font-bold" :
                            st === "Alpa" ? "bg-red-50 text-red-700 font-bold" :
                            st === "Dinas Luar" ? "bg-purple-50 text-purple-700 font-bold text-[9px]" :
                            "text-slate-300";
                          return (
                            <td key={d.dayNum} className={`p-1 text-center border-r border-slate-200 dark:border-slate-800 ${cellClass}`}>
                              {symbol}
                            </td>
                          );
                        })}
                        <td className="p-1.5 text-center font-bold text-emerald-700 bg-emerald-50/40 border-r border-slate-200 dark:border-slate-700">{g.H}</td>
                        <td className="p-1.5 text-center font-bold text-blue-700 bg-blue-50/40 border-r border-slate-200 dark:border-slate-700">{g.I}</td>
                        <td className="p-1.5 text-center font-bold text-amber-700 bg-amber-50/40 border-r border-slate-200 dark:border-slate-700">{g.S}</td>
                        <td className="p-1.5 text-center font-bold text-red-700 bg-red-50/40 border-r border-slate-200 dark:border-slate-700">{g.A}</td>
                        <td className="p-1.5 text-center font-bold text-purple-700 bg-purple-50/40 border-r border-slate-200 dark:border-slate-700">{g.DL}</td>
                        <td className="p-1.5 text-center font-black text-indigo-700 bg-indigo-50/40">{g.pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeExtraPreview === "tabungan" && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-emerald-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base">Pratinjau Tabel Rekapitulasi Tabungan Siswa</h3>
                <p className="text-xs text-emerald-100">
                  {selectedTabunganKelas ? `Kelas ${selectedTabunganKelas} • Bulan ${tabunganPreviewData?.namaBulanIndo || ""} ${tabunganPreviewData?.year || ""}` : "Kelas belum dipilih"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportTabunganPDF}
                  className="px-3 py-1.5 bg-white text-emerald-700 hover:bg-emerald-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExtraPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5">
              {!selectedTabunganKelas || !tabunganPreviewData ? (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 rounded-xl p-6 text-center text-xs font-bold text-amber-800 dark:text-amber-200">
                  Silakan pilih Kelas pada kartu Laporan Rekapitulasi Tabungan Siswa untuk melihat tabel pratinjau.
                </div>
              ) : tabunganPreviewData.rows.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-6 text-center text-xs font-bold text-slate-500">
                  Belum ada data siswa terdaftar di Kelas {selectedTabunganKelas}.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 w-12">No</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">NISN</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Nama Siswa</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Kelas</th>
                        <th className="p-3 text-right border-b border-r border-slate-200 dark:border-slate-700">Masuk (Setor)</th>
                        <th className="p-3 text-right border-b border-r border-slate-200 dark:border-slate-700">Keluar (Tarik)</th>
                        <th className="p-3 text-right border-b border-slate-200 dark:border-slate-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700">Total Saldo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {tabunganPreviewData.rows.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{r.no}</td>
                          <td className="p-2.5 text-center text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">{r.nisn}</td>
                          <td className="p-2.5 font-bold text-slate-800 dark:text-white border-r border-slate-200 dark:border-slate-800">{r.nama}</td>
                          <td className="p-2.5 text-center text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">{r.kelas}</td>
                          <td className="p-2.5 text-right font-semibold text-emerald-700 border-r border-slate-200 dark:border-slate-800">Rp {r.masuk.toLocaleString("id-ID")}</td>
                          <td className="p-2.5 text-right font-semibold text-rose-700 border-r border-slate-200 dark:border-slate-800">Rp {r.keluar.toLocaleString("id-ID")}</td>
                          <td className="p-2.5 text-right font-black text-emerald-800 dark:text-emerald-300 bg-emerald-50/40">Rp {r.totalSaldo.toLocaleString("id-ID")}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-emerald-50 dark:bg-emerald-950/50 font-black border-t-2 border-emerald-300">
                      <tr>
                        <td colSpan={4} className="p-3 text-right uppercase border-r border-emerald-200">Total Rekapitulasi Kelas:</td>
                        <td className="p-3 text-right text-emerald-700 border-r border-emerald-200">Rp {tabunganPreviewData.grandMasuk.toLocaleString("id-ID")}</td>
                        <td className="p-3 text-right text-rose-700 border-r border-emerald-200">Rp {tabunganPreviewData.grandKeluar.toLocaleString("id-ID")}</td>
                        <td className="p-3 text-right text-emerald-800 dark:text-emerald-200">Rp {tabunganPreviewData.grandSaldo.toLocaleString("id-ID")}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeExtraPreview === "infaq" && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-amber-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base">Pratinjau Tabel Rekapitulasi Infaq Bulanan</h3>
                <p className="text-xs text-amber-100">
                  {infaqPreviewData.kelasLabel} • Bulan {infaqPreviewData.namaBulanIndo} {infaqPreviewData.year}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportInfaqPDF}
                  className="px-3 py-1.5 bg-white text-amber-700 hover:bg-amber-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExtraPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5">
              {infaqPreviewData.rows.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-6 text-center text-xs font-bold text-slate-500">
                  Belum ada transaksi infaq untuk bulan {infaqPreviewData.namaBulanIndo} {infaqPreviewData.year} ({infaqPreviewData.kelasLabel}).
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 w-12">No</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Tanggal</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Kelas</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Jenis Transaksi</th>
                        <th className="p-3 text-right border-b border-r border-slate-200 dark:border-slate-700">Pemasukan (Rp)</th>
                        <th className="p-3 text-right border-b border-r border-slate-200 dark:border-slate-700">Pengeluaran (Rp)</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Keterangan</th>
                        <th className="p-3 text-left border-b border-slate-200 dark:border-slate-700">Petugas/Guru</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {infaqPreviewData.rows.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{r.no}</td>
                          <td className="p-2.5 text-center font-semibold border-r border-slate-200 dark:border-slate-800">{r.tanggal}</td>
                          <td className="p-2.5 text-center border-r border-slate-200 dark:border-slate-800">{r.kelas}</td>
                          <td className="p-2.5 font-bold border-r border-slate-200 dark:border-slate-800">
                            <span className={r.isMasuk ? "text-emerald-700" : "text-rose-700"}>
                              {r.isMasuk ? "Setor / Pemasukan" : "Tarik / Pengeluaran"}
                            </span>
                          </td>
                          <td className="p-2.5 text-right font-semibold text-emerald-700 border-r border-slate-200 dark:border-slate-800">
                            {r.isMasuk ? `Rp ${r.nominal.toLocaleString("id-ID")}` : "-"}
                          </td>
                          <td className="p-2.5 text-right font-semibold text-rose-700 border-r border-slate-200 dark:border-slate-800">
                            {!r.isMasuk ? `Rp ${r.nominal.toLocaleString("id-ID")}` : "-"}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 dark:border-slate-800">{r.keterangan}</td>
                          <td className="p-2.5">{r.petugas}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-amber-50 dark:bg-amber-950/50 font-black border-t-2 border-amber-300">
                      <tr>
                        <td colSpan={4} className="p-3 text-right uppercase border-r border-amber-200">Total Periode:</td>
                        <td className="p-3 text-right text-emerald-700 border-r border-amber-200">Rp {infaqPreviewData.totalMasuk.toLocaleString("id-ID")}</td>
                        <td className="p-3 text-right text-rose-700 border-r border-amber-200">Rp {infaqPreviewData.totalKeluar.toLocaleString("id-ID")}</td>
                        <td colSpan={2} className="p-3 text-amber-800 dark:text-amber-200">
                          SALDO: Rp {infaqPreviewData.saldo.toLocaleString("id-ID")}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeExtraPreview === "leger_nilai" && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-red-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base">Pratinjau Tabel Leger Nilai Akademik</h3>
                <p className="text-xs text-red-100">
                  {selectedNilaiKelas && selectedNilaiMapel
                    ? `Kelas ${selectedNilaiKelas} • Mapel: ${selectedNilaiMapel} • ${getSemesterLabel(selectedSemester)}`
                    : "Kelas & Mata Pelajaran belum lengkap"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportLegerPDF}
                  className="px-3 py-1.5 bg-white text-red-700 hover:bg-red-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExtraPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5">
              {!selectedNilaiKelas || !selectedNilaiMapel || !legerNilaiPreviewData ? (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 rounded-xl p-6 text-center text-xs font-bold text-amber-800 dark:text-amber-200">
                  Silakan pilih Kelas dan Mata Pelajaran pada kartu Laporan Leger Nilai Akademik untuk melihat tabel pratinjau.
                </div>
              ) : legerNilaiPreviewData.rows.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-6 text-center text-xs font-bold text-slate-500">
                  Belum ada siswa terdaftar di Kelas {selectedNilaiKelas}.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 w-12">No</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">NISN</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Nama Siswa</th>
                        {legerNilaiPreviewData.testTypes.map((t) => (
                          <th key={t} className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">{t}</th>
                        ))}
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700">Total</th>
                        <th className="p-3 text-center border-b border-slate-200 dark:border-slate-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700">Rata-rata</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {legerNilaiPreviewData.rows.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{r.no}</td>
                          <td className="p-2.5 text-center text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">{r.nisn}</td>
                          <td className="p-2.5 font-bold text-slate-800 dark:text-white border-r border-slate-200 dark:border-slate-800">{r.nama}</td>
                          {legerNilaiPreviewData.testTypes.map((t) => (
                            <td key={t} className="p-2.5 text-center font-semibold border-r border-slate-200 dark:border-slate-800">
                              {r.scoresByType[t]}
                            </td>
                          ))}
                          <td className="p-2.5 text-center font-bold text-blue-700 bg-blue-50/40 border-r border-slate-200 dark:border-slate-800">{r.sum}</td>
                          <td className="p-2.5 text-center font-black text-emerald-700 bg-emerald-50/40">{r.avg}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeExtraPreview === "agenda" && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-red-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base">Pratinjau Tabel Jurnal Agenda Mengajar Harian</h3>
                <p className="text-xs text-red-100">
                  {getSemesterLabel(selectedSemester)} • {agendaPreviewData.length} Catatan Jurnal
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportAgendaPDF}
                  className="px-3 py-1.5 bg-white text-red-700 hover:bg-red-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExtraPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5">
              {agendaPreviewData.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-6 text-center text-xs font-bold text-slate-500">
                  Belum ada catatan jurnal agenda mengajar pada periode semester ini.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 w-12">No</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Tanggal</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Jam</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Kelas &amp; Mapel</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Materi Pembelajaran</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Status</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Absen Siswa</th>
                        <th className="p-3 text-left border-b border-slate-200 dark:border-slate-700">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {agendaPreviewData.map((a, idx) => (
                        <tr key={a.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{idx + 1}</td>
                          <td className="p-2.5 text-center font-semibold border-r border-slate-200 dark:border-slate-800">{a.tanggal}</td>
                          <td className="p-2.5 text-center border-r border-slate-200 dark:border-slate-800">{a.jam}</td>
                          <td className="p-2.5 font-bold border-r border-slate-200 dark:border-slate-800">{a.kelas} - {a.mapel}</td>
                          <td className="p-2.5 border-r border-slate-200 dark:border-slate-800">{a.materi}</td>
                          <td className="p-2.5 text-center font-bold border-r border-slate-200 dark:border-slate-800">{a.status}</td>
                          <td className="p-2.5 border-r border-slate-200 dark:border-slate-800">{a.absenSiswa || "-"}</td>
                          <td className="p-2.5">{a.ket || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeExtraPreview === "bimbingan" && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-red-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base">Pratinjau Tabel Catatan Bimbingan Guru Wali</h3>
                <p className="text-xs text-red-100">
                  {getSemesterLabel(selectedSemester)} • {bimbinganPreviewData.length} Catatan Bimbingan
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportBimbinganPDF}
                  className="px-3 py-1.5 bg-white text-red-700 hover:bg-red-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExtraPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5">
              {bimbinganPreviewData.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-6 text-center text-xs font-bold text-slate-500">
                  Belum ada catatan bimbingan guru wali pada periode semester ini.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 w-12">No</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Tanggal</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Nama Siswa</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Kelas</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Jenis Masalah</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Deskripsi Kasus</th>
                        <th className="p-3 text-left border-b border-slate-200 dark:border-slate-700">Solusi &amp; Tindak Lanjut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {bimbinganPreviewData.map((b, idx) => (
                        <tr key={b.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{idx + 1}</td>
                          <td className="p-2.5 text-center font-semibold border-r border-slate-200 dark:border-slate-800">{b.tanggal}</td>
                          <td className="p-2.5 font-bold text-slate-800 dark:text-white border-r border-slate-200 dark:border-slate-800">{b.namaSiswa}</td>
                          <td className="p-2.5 text-center border-r border-slate-200 dark:border-slate-800">{b.kelas}</td>
                          <td className="p-2.5 border-r border-slate-200 dark:border-slate-800">{b.jenis}</td>
                          <td className="p-2.5 border-r border-slate-200 dark:border-slate-800">{b.kasus}</td>
                          <td className="p-2.5">{b.tindakLanjut}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeExtraPreview === "riwayat_absensi" && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-red-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base">Pratinjau Tabel Riwayat Harian Absensi Siswa</h3>
                <p className="text-xs text-red-100">
                  {riwayatAbsensiTanggal ? `Tanggal ${riwayatAbsensiTanggal}` : "Semua Tanggal"} • {riwayatAbsensiKelas ? `Kelas ${riwayatAbsensiKelas}` : "Semua Kelas"} • {riwayatAbsensiPreviewData.length} Baris
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportRiwayatAbsensiPDF}
                  className="px-3 py-1.5 bg-white text-red-700 hover:bg-red-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExtraPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5">
              {riwayatAbsensiPreviewData.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-6 text-center text-xs font-bold text-slate-500">
                  Tidak ada data riwayat absensi untuk filter yang dipilih.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[500px] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase text-[11px] sticky top-0 z-10">
                      <tr>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 w-12">No</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Tanggal</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Hari</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Kelas</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Mata Pelajaran</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">ID/NISN</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Nama Siswa</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Penginput</th>
                        <th className="p-3 text-center border-b border-slate-200 dark:border-slate-700">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {riwayatAbsensiPreviewData.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{r.no}</td>
                          <td className={`p-2.5 text-center font-semibold border-r border-slate-200 dark:border-slate-800 ${r.isSunday ? "bg-red-100 text-red-800 font-bold" : ""}`}>{r.tanggal}</td>
                          <td className={`p-2.5 text-center border-r border-slate-200 dark:border-slate-800 ${r.isSunday ? "bg-red-100 text-red-800 font-bold" : ""}`}>{r.dayLabel}</td>
                          <td className="p-2.5 text-center border-r border-slate-200 dark:border-slate-800">{r.kelas}</td>
                          <td className="p-2.5 border-r border-slate-200 dark:border-slate-800">{r.mapel}</td>
                          <td className="p-2.5 text-center border-r border-slate-200 dark:border-slate-800">{r.idSiswa}</td>
                          <td className="p-2.5 font-bold text-slate-800 dark:text-white border-r border-slate-200 dark:border-slate-800">{r.namaSiswa}</td>
                          <td className="p-2.5 text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">{r.namaGuru}</td>
                          <td className="p-2.5 text-center font-bold">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] ${
                                r.status === "Hadir"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : r.status === "Sakit"
                                  ? "bg-amber-100 text-amber-700"
                                  : r.status === "Izin"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeExtraPreview === "riwayat_nilai" && (
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-red-500 shadow-xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base">Pratinjau Tabel Riwayat Input Nilai Akademik</h3>
                <p className="text-xs text-red-100">
                  {riwayatNilaiKelas ? `Kelas ${riwayatNilaiKelas}` : "Semua Kelas"} • {riwayatNilaiMapel || "Semua Mapel"} • {riwayatNilaiPreviewData.length} Data Nilai
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportRiwayatNilaiPDF}
                  className="px-3 py-1.5 bg-white text-red-700 hover:bg-red-50 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExtraPreview(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5">
              {riwayatNilaiPreviewData.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-6 text-center text-xs font-bold text-slate-500">
                  Tidak ada data riwayat nilai untuk kriteria dan semester yang dipilih.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[500px] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase text-[11px] sticky top-0 z-10">
                      <tr>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700 w-12">No</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">NISN/ID</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Nama Siswa</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Kelas</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Mata Pelajaran</th>
                        <th className="p-3 text-center border-b border-r border-slate-200 dark:border-slate-700">Jenis Evaluasi</th>
                        <th className="p-3 text-left border-b border-r border-slate-200 dark:border-slate-700">Penginput</th>
                        <th className="p-3 text-center border-b border-slate-200 dark:border-slate-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700">Nilai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {riwayatNilaiPreviewData.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-2.5 text-center text-slate-500 border-r border-slate-200 dark:border-slate-800">{r.no}</td>
                          <td className="p-2.5 text-center border-r border-slate-200 dark:border-slate-800">{r.idSiswa}</td>
                          <td className="p-2.5 font-bold text-slate-800 dark:text-white border-r border-slate-200 dark:border-slate-800">{r.namaSiswa}</td>
                          <td className="p-2.5 text-center border-r border-slate-200 dark:border-slate-800">{r.kelas}</td>
                          <td className="p-2.5 border-r border-slate-200 dark:border-slate-800">{r.mapel}</td>
                          <td className="p-2.5 text-center font-semibold border-r border-slate-200 dark:border-slate-800">{r.jenis}</td>
                          <td className="p-2.5 text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">{r.namaGuru}</td>
                          <td className="p-2.5 text-center font-black text-blue-700 bg-blue-50/40">{r.nilai}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
