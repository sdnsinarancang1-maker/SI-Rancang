import React, { useState, useEffect, useMemo } from "react";
import { 
  UserCheck, 
  Calendar, 
  CheckCircle2, 
  Save, 
  AlertCircle, 
  History, 
  BarChart3, 
  Pencil, 
  Trash2, 
  Search, 
  Filter, 
  X, 
  Plus, 
  Download, 
  FileSpreadsheet, 
  FileText, 
  Sparkles, 
  Users, 
  Clock, 
  Briefcase, 
  ShieldAlert,
  ChevronRight,
  Eye,
  EyeOff,
  Lock
} from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  createExcelWorkbook,
  saveExcelJSWorkbook,
  makeThinBorder,
  setupSheetPrint
} from "../lib/excelHelper";
import { Guru, LogAbsensiGuru, Pengaturan, UserAccount } from "../types";
import { saveDocument, deleteDocument, batchSaveDocuments, COLLECTIONS } from "../lib/firebase";
import { 
  notifySimpanSuccess, 
  notifySimpanError, 
  notifyEditSuccess, 
  notifyEditError, 
  notifyHapusSuccess, 
  notifyHapusError, 
  confirmDeleteAlert 
} from "../lib/swal";
import { getResolvedTitimangsa } from "../lib/titimangsaHelper";

interface InputAbsensiGuruViewProps {
  guruList: Guru[];
  absensiGuruList: LogAbsensiGuru[];
  usersList?: UserAccount[];
  config: Pengaturan;
  currentUser?: UserAccount | null;
}

export const InputAbsensiGuruView: React.FC<InputAbsensiGuruViewProps> = ({
  guruList = [],
  absensiGuruList = [],
  usersList = [],
  config,
  currentUser
}) => {
  // Check if current user is admin. Guru account has read-only access.
  const isAdmin = !currentUser || currentUser.role === "admin";
  const [activeSubTab, setActiveSubTab] = useState<"input" | "rekap" | "kelola_guru">(
    isAdmin ? "input" : "rekap"
  );
  const [tanggal, setTanggal] = useState<string>(() => new Date().toISOString().split("T")[0]);
  
  // Local attendance state for input: guruId -> { status, jamMasuk, keterangan }
  const [attendanceState, setAttendanceState] = useState<Record<string, {
    status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpa' | 'Dinas Luar';
    jamMasuk: string;
    keterangan: string;
  }>>({});

  // Filter states for Rekapitulasi
  const [rekapBulanFilter, setRekapBulanFilter] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [rekapSearchFilter, setRekapSearchFilter] = useState<string>("");
  const [rekapStatusFilter, setRekapStatusFilter] = useState<string>("");
  const [showMatrixPreview, setShowMatrixPreview] = useState<boolean>(true);

  // Edit Log State
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editLogData, setEditLogData] = useState<LogAbsensiGuru | null>(null);

  // Teacher Management State
  const [teacherSearch, setTeacherSearch] = useState<string>("");
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState<boolean>(false);
  const [editingTeacher, setEditingTeacher] = useState<Guru | null>(null);
  const [teacherForm, setTeacherForm] = useState<{
    nama: string;
    nip: string;
    nuptk: string;
    jabatan: string;
    jenisKelamin: 'Laki-laki' | 'Perempuan';
    noHp: string;
    statusKepegawaian: 'PNS' | 'PPPK' | 'Honorer' | 'GTT' | 'Tetap Yayasan';
  }>({
    nama: "",
    nip: "",
    nuptk: "",
    jabatan: "Guru Kelas",
    jenisKelamin: "Laki-laki",
    noHp: "",
    statusKepegawaian: "PNS"
  });

  // Effective unified teacher list: Combine guruList from Firestore,
  // falling back to usersList (role 'guru' or 'admin') if guruList is still empty.
  const effectiveGuruList = useMemo(() => {
    if (guruList.length > 0) {
      return [...guruList].sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
    }
    // Fallback seed from usersList so user doesn't start with zero teachers
    const derived: Guru[] = [];
    usersList.forEach((u) => {
      if (u.role === "guru" || u.role === "admin") {
        derived.push({
          id: u.id,
          nama: u.nama,
          nip: u.nip || "-",
          jabatan: u.role === "admin" ? "Kepala Sekolah / Admin" : "Guru Pengampu",
          jenisKelamin: "Laki-laki",
          statusKepegawaian: "PNS",
          userId: u.id
        });
      }
    });

    if (derived.length === 0 && config.Nama_Guru) {
      derived.push({
        id: "guru_default",
        nama: config.Nama_Guru,
        nip: config.NIP_Guru || "-",
        jabatan: "Guru Kelas",
        statusKepegawaian: "PNS"
      });
    }

    return derived.sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  }, [guruList, usersList, config.Nama_Guru, config.NIP_Guru]);

  // Is selected date Sunday?
  const isSelectedDateSunday = useMemo(() => {
    if (!tanggal) return false;
    const [y, m, d] = tanggal.split("-").map(Number);
    const dayOfWeek = new Date(y, m - 1, d, 12, 0, 0).getDay();
    return dayOfWeek === 0;
  }, [tanggal]);

  // Load existing records for the chosen date into local attendanceState
  useEffect(() => {
    if (tanggal && effectiveGuruList.length > 0) {
      const recordsForDate = absensiGuruList
        .filter((a) => (a.tanggal === tanggal || a.waktu === tanggal))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      const stateMap: Record<string, {
        status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpa' | 'Dinas Luar';
        jamMasuk: string;
        keterangan: string;
      }> = {};

      effectiveGuruList.forEach((g) => {
        const gNameClean = g.nama.trim().toLowerCase();
        const found = recordsForDate.find(
          (r) => r.idGuru === g.id || (r.namaGuru && r.namaGuru.trim().toLowerCase() === gNameClean)
        );
        if (found) {
          stateMap[g.id] = {
            status: found.status,
            jamMasuk: found.jamMasuk || "07:00",
            keterangan: found.keterangan || ""
          };
        } else {
          // Default to Hadir if not Sunday, or Alpa/Libur
          stateMap[g.id] = {
            status: "Hadir",
            jamMasuk: "07:00",
            keterangan: ""
          };
        }
      });

      setAttendanceState(stateMap);
    }
  }, [tanggal, effectiveGuruList, absensiGuruList]);

  // Handle Set All Hadir (Admin Only)
  const handleSetAllHadir = () => {
    if (!isAdmin) {
      notifySimpanError("Mode Lihat Saja: Hanya Admin yang dapat mengubah kehadiran guru.");
      return;
    }
    const updated: Record<string, {
      status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpa' | 'Dinas Luar';
      jamMasuk: string;
      keterangan: string;
    }> = {};

    effectiveGuruList.forEach((g) => {
      updated[g.id] = {
        status: "Hadir",
        jamMasuk: attendanceState[g.id]?.jamMasuk || "07:00",
        keterangan: ""
      };
    });

    setAttendanceState(updated);
  };

  // Change individual teacher status (Admin Only)
  const handleStatusChange = (
    guruId: string, 
    status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpa' | 'Dinas Luar'
  ) => {
    if (!isAdmin) return;
    setAttendanceState((prev) => ({
      ...prev,
      [guruId]: {
        ...(prev[guruId] || { jamMasuk: "07:00", keterangan: "" }),
        status
      }
    }));
  };

  // Change jamMasuk or keterangan (Admin Only)
  const handleDetailChange = (
    guruId: string, 
    field: "jamMasuk" | "keterangan", 
    value: string
  ) => {
    if (!isAdmin) return;
    setAttendanceState((prev) => ({
      ...prev,
      [guruId]: {
        ...(prev[guruId] || { status: "Hadir", jamMasuk: "07:00", keterangan: "" }),
        [field]: value
      }
    }));
  };

  // Save attendance batch to Firestore (Admin Only)
  const handleSaveAttendance = async () => {
    if (!isAdmin) {
      notifySimpanError("Mode Lihat Saja: Akun guru tidak memiliki izin untuk menyimpan atau mengubah presensi.");
      return;
    }

    if (!tanggal) {
      notifySimpanError("Silakan tentukan tanggal presensi terlebih dahulu.");
      return;
    }

    if (effectiveGuruList.length === 0) {
      notifySimpanError("Belum ada data guru terdaftar.");
      return;
    }

    const [year, month] = tanggal.split("-");
    const itemsToSave: LogAbsensiGuru[] = effectiveGuruList.map((g) => {
      const cur = attendanceState[g.id] || { status: "Hadir", jamMasuk: "07:00", keterangan: "" };
      const docId = `abs_guru_${tanggal}_${g.id}`;

      return {
        id: docId,
        tanggal,
        waktu: tanggal,
        idGuru: g.id,
        namaGuru: g.nama,
        nipGuru: g.nip || "-",
        jabatan: g.jabatan || "Guru",
        status: cur.status,
        jamMasuk: cur.jamMasuk || "07:00",
        keterangan: cur.keterangan || "",
        bulan: month || "01",
        tahun: year || "2026",
        petugasPencatat: currentUser?.nama || config.Nama_Guru || "Admin",
        updatedAt: Date.now()
      };
    });

    try {
      await batchSaveDocuments(COLLECTIONS.LOG_ABSENSI_GURU, itemsToSave);
      notifySimpanSuccess(`Presensi ${itemsToSave.length} guru pada tanggal ${tanggal} berhasil disimpan!`);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menyimpan absensi guru.");
    }
  };

  // Teacher CRUD Functions (Admin Only)
  const handleOpenAddTeacher = () => {
    if (!isAdmin) {
      notifySimpanError("Mode Lihat Saja: Pengelolaan data guru hanya dapat dilakukan oleh Admin.");
      return;
    }
    setEditingTeacher(null);
    setTeacherForm({
      nama: "",
      nip: "",
      nuptk: "",
      jabatan: "Guru Kelas",
      jenisKelamin: "Laki-laki",
      noHp: "",
      statusKepegawaian: "PNS"
    });
    setIsTeacherModalOpen(true);
  };

  const handleOpenEditTeacher = (guru: Guru) => {
    if (!isAdmin) {
      notifySimpanError("Mode Lihat Saja: Pengelolaan data guru hanya dapat dilakukan oleh Admin.");
      return;
    }
    setEditingTeacher(guru);
    setTeacherForm({
      nama: guru.nama,
      nip: guru.nip || "",
      nuptk: guru.nuptk || "",
      jabatan: guru.jabatan || "Guru Kelas",
      jenisKelamin: (guru.jenisKelamin === "Perempuan" || guru.jenisKelamin === "P") ? "Perempuan" : "Laki-laki",
      noHp: guru.noHp || "",
      statusKepegawaian: (guru.statusKepegawaian || "PNS") as any
    });
    setIsTeacherModalOpen(true);
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      notifySimpanError("Mode Lihat Saja: Akun guru tidak memiliki izin untuk menyimpan data guru.");
      return;
    }
    if (!teacherForm.nama.trim()) {
      notifySimpanError("Nama Lengkap Guru wajib diisi.");
      return;
    }

    const teacherId = editingTeacher ? editingTeacher.id : `guru_${Date.now()}`;
    const payload: Guru = {
      id: teacherId,
      nama: teacherForm.nama.trim(),
      nip: teacherForm.nip.trim() || "-",
      nuptk: teacherForm.nuptk.trim() || "-",
      jabatan: teacherForm.jabatan.trim() || "Guru Pengampu",
      jenisKelamin: teacherForm.jenisKelamin,
      noHp: teacherForm.noHp.trim(),
      statusKepegawaian: teacherForm.statusKepegawaian,
      updatedAt: Date.now()
    };

    try {
      await saveDocument(COLLECTIONS.DATA_GURU, teacherId, payload);
      notifySimpanSuccess(editingTeacher ? "Data guru berhasil diperbarui!" : "Guru baru berhasil ditambahkan!");
      setIsTeacherModalOpen(false);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menyimpan data guru.");
    }
  };

  const handleDeleteTeacher = async (guru: Guru) => {
    if (!isAdmin) {
      notifyHapusError("Mode Lihat Saja: Akun guru tidak memiliki izin untuk menghapus data guru.");
      return;
    }
    const isConfirmed = await confirmDeleteAlert(
      "Hapus Data Guru?",
      `Data guru ${guru.nama} akan dihapus dari daftar master guru.`
    );

    if (isConfirmed) {
      try {
        await deleteDocument(COLLECTIONS.DATA_GURU, guru.id);
        notifyHapusSuccess("Data guru berhasil dihapus.");
      } catch (err: any) {
        notifyHapusError(err?.message || "Gagal menghapus data guru.");
      }
    }
  };

  // Rekapitulasi Data & Matrix Calculations
  const rekapData = useMemo(() => {
    const [yearStr, monthStr] = rekapBulanFilter.split("-");
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = parseInt(monthStr, 10) || (new Date().getMonth() + 1);
    const daysInMonth = new Date(year, month, 0).getDate();

    const monthNamesIndo = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const namaBulanIndo = monthNamesIndo[month - 1] || "";
    const dayNamesShort = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

    // Identify Sunday dates
    const sundays: number[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dayOfWeek = new Date(year, month - 1, d, 12, 0, 0).getDay();
      if (dayOfWeek === 0) sundays.push(d);
    }

    // Filter logs for selected month (newest updatedAt first for per-day deduplication)
    const filteredLogs = absensiGuruList
      .filter((log) => {
        const logDate = log.tanggal || log.waktu;
        if (!logDate) return false;
        return logDate.startsWith(rekapBulanFilter);
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    // Build teacher rows (one latest status per day)
    const rows = effectiveGuruList.map((g, idx) => {
      const dayMap: Record<number, string> = {};
      const gNameClean = g.nama.trim().toLowerCase();

      filteredLogs.forEach((l) => {
        if (l.idGuru === g.id || (l.namaGuru && l.namaGuru.trim().toLowerCase() === gNameClean)) {
          const logDate = l.tanggal || l.waktu || "";
          const dayNum = parseInt(logDate.split("-")[2], 10);
          if (dayNum >= 1 && dayNum <= daysInMonth && !dayMap[dayNum]) {
            dayMap[dayNum] = l.status;
          }
        }
      });

      let H = 0, I = 0, S = 0, A = 0, DL = 0;
      Object.values(dayMap).forEach((st) => {
        if (st === "Hadir") H++;
        else if (st === "Izin") I++;
        else if (st === "Sakit") S++;
        else if (st === "Alpa") A++;
        else if (st === "Dinas Luar") DL++;
      });

      const totalRecorded = H + I + S + A + DL;
      const pct = totalRecorded > 0 ? Math.round(((H + DL) / totalRecorded) * 100) : 0;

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
        totalRecorded,
        pct
      };
    });

    return {
      year,
      month,
      namaBulanIndo,
      daysInMonth,
      sundays,
      dayNamesShort,
      rows,
      filteredLogs
    };
  }, [rekapBulanFilter, absensiGuruList, effectiveGuruList]);

  // Statistics for Input Tab
  const inputStats = useMemo(() => {
    let hadir = 0, izin = 0, sakit = 0, alpa = 0, dl = 0;
    effectiveGuruList.forEach((g) => {
      const st = attendanceState[g.id]?.status || "Hadir";
      if (st === "Hadir") hadir++;
      else if (st === "Izin") izin++;
      else if (st === "Sakit") sakit++;
      else if (st === "Alpa") alpa++;
      else if (st === "Dinas Luar") dl++;
    });
    return {
      total: effectiveGuruList.length,
      hadir,
      izin,
      sakit,
      alpa,
      dl
    };
  }, [effectiveGuruList, attendanceState]);

  // Handle Export Rekap Absensi Guru PDF
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF("l", "mm", "a4");
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Official Kop
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text((config.Pemerintah || "PEMERINTAH KABUPATEN CIREBON").toUpperCase(), pageWidth / 2, 12, { align: "center" });
      doc.setFontSize(13);
      doc.text((config.Nama_Sekolah || "SDN 1 SINARANCANG").toUpperCase(), pageWidth / 2, 18, { align: "center" });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(config.Alamat_Sekolah || "Jalan Sinarancang, Kec. Mundu, Kab. Cirebon", pageWidth / 2, 23, { align: "center" });
      
      doc.setLineWidth(0.8);
      doc.line(14, 26, pageWidth - 14, 26);
      doc.setLineWidth(0.2);
      doc.line(14, 27, pageWidth - 14, 27);

      // Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("REKAPITULASI DAFTAR HADIR / ABSENSI GURU & PEGAWAI", pageWidth / 2, 33, { align: "center" });
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(`Periode Bulan: ${rekapData.namaBulanIndo.toUpperCase()} ${rekapData.year}`, pageWidth / 2, 38, { align: "center" });

      // Table columns: No, Nama Guru, NIP, Jabatan, [Days 1..daysInMonth], H, I, S, A, DL, %
      const headers = [
        "No", 
        "Nama Guru / Pegawai", 
        "NIP", 
        "Jabatan",
        ...Array.from({ length: rekapData.daysInMonth }, (_, i) => {
          const d = i + 1;
          const isSun = rekapData.sundays.includes(d);
          return isSun ? `${d}\n(Min)` : `${d}`;
        }),
        "H", "I", "S", "A", "DL", "%"
      ];

      const body = rekapData.rows.map((r) => {
        const dayCols = Array.from({ length: rekapData.daysInMonth }, (_, i) => {
          const d = i + 1;
          const isSun = rekapData.sundays.includes(d);
          if (isSun) return "L";
          const st = r.dayMap[d];
          if (st === "Hadir") return ".";
          if (st === "Izin") return "I";
          if (st === "Sakit") return "S";
          if (st === "Alpa") return "A";
          if (st === "Dinas Luar") return "DL";
          return "-";
        });

        return [
          r.no,
          r.nama,
          r.nip,
          r.jabatan,
          ...dayCols,
          r.H,
          r.I,
          r.S,
          r.A,
          r.DL,
          `${r.pct}%`
        ];
      });

      // Prepare columnStyles: Sunday columns blocked in red
      const columnStyles: Record<number, any> = {
        0: { cellWidth: 8, halign: "center" },
        1: { cellWidth: 38 },
        2: { cellWidth: 26 },
        3: { cellWidth: 24 }
      };

      // Day columns start at index 4
      const dayStartIndex = 4;
      for (let i = 0; i < rekapData.daysInMonth; i++) {
        const colIdx = dayStartIndex + i;
        const d = i + 1;
        const isSun = rekapData.sundays.includes(d);
        if (isSun) {
          columnStyles[colIdx] = {
            cellWidth: 5.5,
            halign: "center",
            fillColor: [254, 202, 202],
            textColor: [185, 28, 28],
            fontStyle: "bold"
          };
        } else {
          columnStyles[colIdx] = {
            cellWidth: 5.5,
            halign: "center"
          };
        }
      }

      autoTable(doc, {
        startY: 42,
        head: [headers],
        body,
        theme: "grid",
        styles: { fontSize: 6.5, cellPadding: 1.2 },
        headStyles: { fillColor: [30, 58, 138], textColor: 255, halign: "center", fontStyle: "bold" },
        columnStyles,
        didParseCell: (data) => {
          // If header cell is Sunday
          if (data.section === "head") {
            const colIdx = data.column.index;
            if (colIdx >= dayStartIndex && colIdx < dayStartIndex + rekapData.daysInMonth) {
              const dayNum = colIdx - dayStartIndex + 1;
              if (rekapData.sundays.includes(dayNum)) {
                data.cell.styles.fillColor = [220, 38, 38];
                data.cell.styles.textColor = 255;
                data.cell.styles.fontStyle = "bold";
              }
            }
          } else if (data.section === "body") {
            const colIdx = data.column.index;
            if (colIdx >= dayStartIndex && colIdx < dayStartIndex + rekapData.daysInMonth && data.cell.raw === ".") {
              data.cell.styles.fontStyle = "bold";
              data.cell.styles.fontSize = 8;
            }
          }
        }
      });

      const finalY = (doc as any).lastAutoTable.finalY || 100;
      let signY = finalY + 14;
      if (signY > pageHeight - 45) {
        doc.addPage();
        signY = 25;
      }

      // Footnote on legend & Sunday blocked in red
      doc.setFontSize(7);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text("Keterangan: ( . ) = Hadir  |  I = Izin  |  S = Sakit  |  A = Alpa  |  DL = Dinas Luar  |  L = Libur", 14, signY - 8);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(220, 38, 38);
      doc.text("Catatan: Kolom bertanda merah tebal (L) menandakan Hari Minggu (Libur akhir pekan).", 14, signY - 4);
      doc.setTextColor(0, 0, 0);

      // Resolve Titimangsa using the system titimangsa helper!
      const titimangsa = getResolvedTitimangsa(config, rekapBulanFilter);

      // Signatures
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);

      // Left signature (Kepala Sekolah)
      doc.text("Mengetahui,", 25, signY);
      doc.text("Kepala Sekolah,", 25, signY + 5);

      if (config.Cap_Sekolah) {
        try {
          doc.addImage(config.Cap_Sekolah, "PNG", 20, signY + 6, 22, 22);
        } catch (e) {
          // Ignore
        }
      }

      if (config.Ttd_Kepsek) {
        try {
          doc.addImage(config.Ttd_Kepsek, "PNG", 30, signY + 7, 26, 15);
        } catch (e) {
          // Ignore
        }
      }

      const kepsekNama = config.Nama_Kepsek || "Kepala Sekolah, M.Pd.";
      const kepsekNip = config.NIP_Kepsek || "";
      doc.setFont("helvetica", "bold");
      doc.text(kepsekNama, 25, signY + 28);
      doc.setFont("helvetica", "normal");
      if (kepsekNip) doc.text("NIP. " + kepsekNip, 25, signY + 33);

      // Right signature (Titimangsa + Petugas / Guru Piket)
      const rightX = pageWidth - 65;
      doc.text(titimangsa.fullTitimangsa, rightX, signY, { align: "center" });
      doc.text("Petugas / Guru Piket,", rightX, signY + 5, { align: "center" });
      const pencatatNama = currentUser?.nama || config.Nama_Guru || "Pengelola Presensi";
      const pencatatNip = currentUser?.nip || config.NIP_Guru || "";
      doc.setFont("helvetica", "bold");
      doc.text(pencatatNama, rightX, signY + 28, { align: "center" });
      doc.setFont("helvetica", "normal");
      if (pencatatNip) doc.text("NIP. " + pencatatNip, rightX, signY + 33, { align: "center" });

      doc.save(`Rekap_Absensi_Guru_${rekapBulanFilter}.pdf`);
      notifySimpanSuccess("Laporan Rekapitulasi Absensi Guru (PDF) berhasil diunduh!");
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal mencetak PDF.");
    }
  };

  // Handle Export Excel (.xlsx) berbingkai rapi sesuai format cetak
  const handleExportExcel = async () => {
    try {
      const wb = createExcelWorkbook();
      const ws = wb.addWorksheet("Rekap Absensi Guru");
      const dayHeaders = Array.from({ length: rekapData.daysInMonth }, (_, i) => String(i + 1));
      const headers = [
        "No",
        "Nama Guru",
        "NIP",
        "Jabatan",
        ...dayHeaders,
        "H",
        "I",
        "S",
        "A",
        "DL",
        "%"
      ];
      const totalCols = headers.length;
      const thinBorder = makeThinBorder("FF1E293B");

      // Kop Sekolah & Judul
      const kopLines: Array<{ text: string; size: number; bold: boolean; color: string }> = [
        { text: (config.Pemerintah || "PEMERINTAH KABUPATEN / KOTA").toUpperCase(), size: 10.5, bold: true, color: "FF0F172A" },
        { text: "DINAS PENDIDIKAN DAN KEBUDAYAAN", size: 10.5, bold: true, color: "FF0F172A" },
        { text: (config.Nama_Sekolah || "SDN 1 SINARANCANG").toUpperCase(), size: 13, bold: true, color: "FF1E3A8A" },
        { text: config.Alamat_Sekolah || "Jalan Pendidikan No. 1", size: 8.5, bold: false, color: "FF475569" },
        { text: "REKAPITULASI ABSENSI BULANAN GURU & TENAGA KEPENDIDIKAN", size: 11, bold: true, color: "FF0F172A" },
        { text: `Periode Bulan: ${rekapData.namaBulanIndo.toUpperCase()} ${rekapData.year}  |  Hari Minggu: Diblok Warna Merah`, size: 9, bold: true, color: "FF334155" }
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

      // Header Row
      const hdrRow = ws.getRow(currRow);
      hdrRow.height = 24;
      headers.forEach((h, i) => {
        const cell = hdrRow.getCell(i + 1);
        cell.value = h;
        const isDayCol = i >= 4 && i < 4 + rekapData.daysInMonth;
        const dayNum = i - 4 + 1;
        const isSun = isDayCol && rekapData.sundays.includes(dayNum);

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

      // Data Rows
      rekapData.rows.forEach((r, idx) => {
        const dayCols = Array.from({ length: rekapData.daysInMonth }, (_, i) => {
          const d = i + 1;
          const isSun = rekapData.sundays.includes(d);
          if (isSun) return "L";
          const st = r.dayMap[d];
          if (st === "Hadir") return ".";
          return st || "";
        });

        const rowVals: Array<string | number> = [
          r.no,
          r.nama,
          r.nip || "-",
          r.jabatan || "-",
          ...dayCols,
          r.H,
          r.I,
          r.S,
          r.A,
          r.DL,
          `${r.pct}%`
        ];

        const excelRow = ws.getRow(currRow);
        excelRow.height = 20;
        const isAlt = idx % 2 === 1;
        const hColIdx = 4 + rekapData.daysInMonth;

        rowVals.forEach((val, cIdx) => {
          const cell = excelRow.getCell(cIdx + 1);
          cell.value = val;
          const isDayCol = cIdx >= 4 && cIdx < 4 + rekapData.daysInMonth;
          const dayNum = cIdx - 4 + 1;
          const isSun = isDayCol && rekapData.sundays.includes(dayNum);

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
            bgArgb = "FFE0F2FE";
            isBold = true;
          } else if (cIdx === hColIdx + 2) {
            bgArgb = "FFFEF08A";
            isBold = true;
          } else if (cIdx === hColIdx + 3) {
            bgArgb = "FFFEE2E2";
            isBold = true;
          } else if (cIdx === hColIdx + 4) {
            bgArgb = "FFEDE9FE";
            isBold = true;
          } else if (cIdx === hColIdx + 5) {
            isBold = true;
          }

          cell.font = { name: "Arial", size: fontSize, bold: isBold, color: { argb: fontColor } };
          if (bgArgb) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgArgb } };
          }
          cell.alignment = {
            horizontal: cIdx === 1 || cIdx === 3 ? "left" : "center",
            vertical: "middle",
            wrapText: cIdx === 1 || cIdx === 3
          };
          cell.border = thinBorder;
        });
        currRow++;
      });

      // Footnote & Legend
      currRow++;
      ws.mergeCells(currRow, 1, currRow, totalCols);
      ws.getCell(currRow, 1).value = "Keterangan: ( . ) = Hadir  |  I = Izin  |  S = Sakit  |  A = Alpa  |  DL = Dinas Luar  |  L = Libur";
      ws.getCell(currRow, 1).font = { name: "Arial", size: 8.5, bold: true, color: { argb: "FF1E293B" } };
      currRow++;

      ws.mergeCells(currRow, 1, currRow, totalCols);
      ws.getCell(currRow, 1).value = "Catatan: Kolom bertanda merah tebal (L) menandakan Hari Minggu (Libur akhir pekan).";
      ws.getCell(currRow, 1).font = { name: "Arial", size: 8.5, italic: true, bold: true, color: { argb: "FFDC2626" } };
      currRow += 2;

      // Signatures matching PDF
      const titimangsa = getResolvedTitimangsa(config, rekapBulanFilter);
      const kepsekNama = config.Nama_Kepsek || "Kepala Sekolah, M.Pd.";
      const kepsekNip = config.NIP_Kepsek || "-";
      const pencatatNama = currentUser?.nama || config.Nama_Guru || "Pengelola Presensi";
      const pencatatNip = currentUser?.nip || config.NIP_Guru || "-";

      ws.mergeCells(currRow, 2, currRow, 4);
      ws.getCell(currRow, 2).value = "Mengetahui,";
      ws.getCell(currRow, 2).font = { name: "Arial", size: 9 };
      ws.mergeCells(currRow + 1, 2, currRow + 1, 4);
      ws.getCell(currRow + 1, 2).value = "Kepala Sekolah,";
      ws.getCell(currRow + 1, 2).font = { name: "Arial", size: 9 };
      ws.mergeCells(currRow + 5, 2, currRow + 5, 4);
      ws.getCell(currRow + 5, 2).value = kepsekNama;
      ws.getCell(currRow + 5, 2).font = { name: "Arial", size: 9, bold: true, underline: true };
      ws.mergeCells(currRow + 6, 2, currRow + 6, 4);
      ws.getCell(currRow + 6, 2).value = `NIP. ${kepsekNip}`;
      ws.getCell(currRow + 6, 2).font = { name: "Arial", size: 9 };

      const rightStartCol = Math.max(8, totalCols - 10);
      ws.mergeCells(currRow, rightStartCol, currRow, totalCols);
      ws.getCell(currRow, rightStartCol).value = titimangsa.fullTitimangsa;
      ws.getCell(currRow, rightStartCol).font = { name: "Arial", size: 9 };
      ws.getCell(currRow, rightStartCol).alignment = { horizontal: "center" };

      ws.mergeCells(currRow + 1, rightStartCol, currRow + 1, totalCols);
      ws.getCell(currRow + 1, rightStartCol).value = "Petugas / Guru Piket,";
      ws.getCell(currRow + 1, rightStartCol).font = { name: "Arial", size: 9 };
      ws.getCell(currRow + 1, rightStartCol).alignment = { horizontal: "center" };

      ws.mergeCells(currRow + 5, rightStartCol, currRow + 5, totalCols);
      ws.getCell(currRow + 5, rightStartCol).value = pencatatNama;
      ws.getCell(currRow + 5, rightStartCol).font = { name: "Arial", size: 9, bold: true, underline: true };
      ws.getCell(currRow + 5, rightStartCol).alignment = { horizontal: "center" };

      ws.mergeCells(currRow + 6, rightStartCol, currRow + 6, totalCols);
      ws.getCell(currRow + 6, rightStartCol).value = `NIP. ${pencatatNip}`;
      ws.getCell(currRow + 6, rightStartCol).font = { name: "Arial", size: 9 };
      ws.getCell(currRow + 6, rightStartCol).alignment = { horizontal: "center" };

      // Column widths matching PDF proportions
      ws.getColumn(1).width = 4.5;
      ws.getColumn(2).width = 27;
      ws.getColumn(3).width = 20;
      ws.getColumn(4).width = 18;
      for (let d = 1; d <= rekapData.daysInMonth; d++) {
        ws.getColumn(4 + d).width = 3.6;
      }
      ws.getColumn(4 + rekapData.daysInMonth + 1).width = 4.8;
      ws.getColumn(4 + rekapData.daysInMonth + 2).width = 4.8;
      ws.getColumn(4 + rekapData.daysInMonth + 3).width = 4.8;
      ws.getColumn(4 + rekapData.daysInMonth + 4).width = 4.8;
      ws.getColumn(4 + rekapData.daysInMonth + 5).width = 5.2;
      ws.getColumn(4 + rekapData.daysInMonth + 6).width = 7.5;

      setupSheetPrint(ws, "landscape", 0);
      await saveExcelJSWorkbook(wb, `Rekap_Absensi_Guru_${rekapBulanFilter}.xlsx`);
      notifySimpanSuccess("Data Absensi Guru (.xlsx) berhasil diunduh!");
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal ekspor Excel.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Non-Admin Notice Banner */}
      {!isAdmin && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-2xl p-4 flex items-start gap-3.5 text-amber-900 dark:text-amber-200 shadow-xs">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/60 rounded-xl text-amber-700 dark:text-amber-300 shrink-0 mt-0.5">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <p className="font-bold text-sm text-amber-900 dark:text-amber-100 flex items-center gap-2">
              <span>Mode Lihat Saja (Akun Guru)</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200">
                Read-Only
              </span>
            </p>
            <p className="mt-1 text-amber-800 dark:text-amber-300/90 leading-relaxed">
              Sesuai aturan hak akses sistem, pada akun guru menu ini berfungsi <strong>hanya untuk melihat rekapitulasi kehadiran dan data guru</strong>. Penginputan presensi harian, pengubahan status kehadiran guru, serta penambahan/pengeditan/penghapusan guru hanya dapat dilakukan oleh <strong>Admin</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2.5 bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <span>{isAdmin ? "Presensi & Absensi Guru" : "Rekapitulasi & Presensi Guru"}</span>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    isAdmin 
                      ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                  }`}>
                    {isAdmin ? "Pengelolaan Admin" : "Mode Lihat Saja"}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isAdmin
                    ? "Pencatatan presensi guru harian, rekapitulasi kehadiran bulanan, serta manajemen master daftar nama guru."
                    : "Lihat rekapitulasi presensi bulanan, daftar kehadiran harian, dan informasi dewan guru sekolah."}
                </p>
              </div>
            </div>
          </div>

          {/* Sub-Tab Navigation Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-900/80 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => setActiveSubTab("input")}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSubTab === "input"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>{isAdmin ? "Input Presensi" : "Presensi Harian"}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab("rekap")}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSubTab === "rekap"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Rekap & Laporan</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab("kelola_guru")}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSubTab === "kelola_guru"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>{isAdmin ? "Kelola Daftar Guru" : "Daftar Dewan Guru"}</span>
              <span className="ml-1 px-1.5 py-0.2 bg-white/20 rounded-full text-[10px]">
                {effectiveGuruList.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: INPUT PRESENSI GURU                                            */}
      {/* ========================================================================= */}
      {activeSubTab === "input" && (
        <div className="space-y-6">
          {/* Filter Bar & Quick Actions */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-xs border border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    Tanggal Presensi Guru *
                  </label>
                  <input
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                {isSelectedDateSunday && (
                  <div className="bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 px-3 py-1.5 rounded-xl text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-1.5 self-end">
                    <span className="text-base leading-none">🔴</span>
                    <span>Hari Minggu (Libur Sekolah)</span>
                  </div>
                )}
              </div>

              {isAdmin ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSetAllHadir}
                    className="px-3.5 py-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Set Semua Hadir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab("kelola_guru")}
                    className="px-3.5 py-2 bg-slate-100 dark:bg-slate-700/60 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-blue-600" />
                    <span>Tambah / Edit Nama Guru</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                    <span>Status Presensi: Hanya Lihat</span>
                  </span>
                </div>
              )}
            </div>

            {/* Quick Stat Counter Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/60">
              <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400">Total Guru</span>
                <p className="text-xl font-black text-slate-800 dark:text-white mt-0.5">{inputStats.total}</p>
              </div>
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] uppercase font-bold text-emerald-600">Hadir (H)</span>
                <p className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5">{inputStats.hadir}</p>
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800">
                <span className="text-[10px] uppercase font-bold text-blue-600">Izin (I)</span>
                <p className="text-xl font-black text-blue-700 dark:text-blue-300 mt-0.5">{inputStats.izin}</p>
              </div>
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800">
                <span className="text-[10px] uppercase font-bold text-amber-600">Sakit (S)</span>
                <p className="text-xl font-black text-amber-700 dark:text-amber-300 mt-0.5">{inputStats.sakit}</p>
              </div>
              <div className="p-3 bg-red-50 dark:bg-red-950/40 rounded-xl border border-red-200 dark:border-red-800">
                <span className="text-[10px] uppercase font-bold text-red-600">Alpa (A)</span>
                <p className="text-xl font-black text-red-700 dark:text-red-300 mt-0.5">{inputStats.alpa}</p>
              </div>
              <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-800">
                <span className="text-[10px] uppercase font-bold text-purple-600">Dinas Luar (DL)</span>
                <p className="text-xl font-black text-purple-700 dark:text-purple-300 mt-0.5">{inputStats.dl}</p>
              </div>
            </div>
          </div>

          {/* Teacher Attendance List Table */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Daftar Presensi Guru & Pegawai ({effectiveGuruList.length} Orang)</span>
              </h3>
              <span className="text-xs text-slate-500">
                Tanggal: <strong>{tanggal}</strong>
              </span>
            </div>

            {effectiveGuruList.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Belum ada data guru terdaftar.</p>
                <p className="text-xs text-slate-400 mt-1">Silakan tambahkan data guru terlebih dahulu pada tab "Kelola Daftar Guru".</p>
                <button
                  onClick={() => setActiveSubTab("kelola_guru")}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  Buka Kelola Daftar Guru
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-3 text-center w-12">No</th>
                      <th className="px-4 py-3">Nama Guru & NIP</th>
                      <th className="px-4 py-3">Jabatan / Tugas</th>
                      <th className="px-4 py-3 text-center">Status Kehadiran</th>
                      <th className="px-4 py-3 w-28">Jam Datang</th>
                      <th className="px-4 py-3">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {effectiveGuruList.map((g, idx) => {
                      const state = attendanceState[g.id] || { status: "Hadir", jamMasuk: "07:00", keterangan: "" };

                      return (
                        <tr 
                          key={g.id} 
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors"
                        >
                          <td className="px-4 py-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-black flex items-center justify-center text-xs shrink-0">
                                {g.nama.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="block leading-tight">{g.nama}</span>
                                <span className="block text-[10px] text-slate-400 font-normal">NIP: {g.nip || "-"}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-medium">
                              {g.jabatan || "Guru"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isAdmin ? (
                              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 gap-1 border border-slate-200 dark:border-slate-800">
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(g.id, "Hadir")}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    state.status === "Hadir"
                                      ? "bg-emerald-600 text-white shadow-xs"
                                      : "text-slate-500 hover:text-emerald-600"
                                  }`}
                                >
                                  Hadir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(g.id, "Izin")}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    state.status === "Izin"
                                      ? "bg-blue-600 text-white shadow-xs"
                                      : "text-slate-500 hover:text-blue-600"
                                  }`}
                                >
                                  Izin
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(g.id, "Sakit")}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    state.status === "Sakit"
                                      ? "bg-amber-600 text-white shadow-xs"
                                      : "text-slate-500 hover:text-amber-600"
                                  }`}
                                >
                                  Sakit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(g.id, "Alpa")}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    state.status === "Alpa"
                                      ? "bg-red-600 text-white shadow-xs"
                                      : "text-slate-500 hover:text-red-600"
                                  }`}
                                >
                                  Alpa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(g.id, "Dinas Luar")}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    state.status === "Dinas Luar"
                                      ? "bg-purple-600 text-white shadow-xs"
                                      : "text-slate-500 hover:text-purple-600"
                                  }`}
                                >
                                  Dinas Luar
                                </button>
                              </div>
                            ) : (
                              <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold ${
                                state.status === "Hadir" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800" :
                                state.status === "Izin" ? "bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-300 dark:border-blue-800" :
                                state.status === "Sakit" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800" :
                                state.status === "Alpa" ? "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300 border border-red-300 dark:border-red-800" :
                                "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border border-purple-300 dark:border-purple-800"
                              }`}>
                                {state.status}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {isAdmin ? (
                              <input
                                type="time"
                                value={state.jamMasuk}
                                onChange={(e) => handleDetailChange(g.id, "jamMasuk", e.target.value)}
                                className="w-full px-2 py-1 text-xs font-bold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                              />
                            ) : (
                              <span className="font-mono text-xs text-slate-700 dark:text-slate-300 font-bold px-2 py-1 bg-slate-100 dark:bg-slate-700/60 rounded-md inline-block">
                                {state.jamMasuk || "07:00"}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {isAdmin ? (
                              <input
                                type="text"
                                value={state.keterangan}
                                onChange={(e) => handleDetailChange(g.id, "keterangan", e.target.value)}
                                placeholder="Catatan / keterangan..."
                                className="w-full px-2.5 py-1 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                              />
                            ) : (
                              <span className="text-xs text-slate-600 dark:text-slate-400">
                                {state.keterangan || "-"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Bottom Save Bar */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-slate-400" />
                <span>
                  {isAdmin
                    ? `Pastikan data kehadiran guru untuk tanggal ${tanggal} sudah benar sebelum disimpan.`
                    : `Data kehadiran guru untuk tanggal ${tanggal} (Mode Lihat Saja).`}
                </span>
              </span>
              {isAdmin ? (
                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Presensi Guru ke Database</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-200/60 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Hanya Admin yang dapat menyimpan dan mengubah data kehadiran guru</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: REKAPITULASI & LAPORAN BULANAN (HARI MINGGU DIBLOK MERAH)       */}
      {/* ========================================================================= */}
      {activeSubTab === "rekap" && (
        <div className="space-y-6">
          {/* Filter Bar & Export Actions */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-xs border border-slate-200 dark:border-slate-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    Filter Bulan & Tahun
                  </label>
                  <input
                    type="month"
                    value={rekapBulanFilter}
                    onChange={(e) => setRekapBulanFilter(e.target.value)}
                    className="px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-xl px-3 py-1.5 text-xs text-red-800 dark:text-red-300 flex items-center gap-1.5 self-end">
                  <span className="text-base leading-none">🔴</span>
                  <span>Hari Minggu Diblok Warna Merah (Libur)</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMatrixPreview(!showMatrixPreview)}
                  className="px-3.5 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  {showMatrixPreview ? <EyeOff className="w-4 h-4 text-red-600" /> : <Eye className="w-4 h-4 text-blue-600" />}
                  <span>{showMatrixPreview ? "Sembunyikan Matriks" : "Tampilkan Matriks"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPDF}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Cetak PDF Rekap Guru</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Unduh Excel (.xlsx)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Monthly Grid Matrix (with Sunday blocked in Red) */}
          {showMatrixPreview && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-sm text-slate-800 dark:text-white">
                    Matriks Kehadiran Bulanan Guru — {rekapData.namaBulanIndo} {rekapData.year}
                  </h3>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1 font-bold text-red-700 dark:text-red-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block"></span>
                    Hari Minggu: Diblok Merah
                  </span>
                  <span className="text-slate-400">|</span>
                  <span className="text-emerald-600 font-bold">H: Hadir</span>
                  <span className="text-blue-600 font-bold">I: Izin</span>
                  <span className="text-amber-600 font-bold">S: Sakit</span>
                  <span className="text-red-600 font-bold">A: Alpa</span>
                  <span className="text-purple-600 font-bold">DL: Dinas Luar</span>
                </div>
              </div>

              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-xs border-collapse">
                  <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs">
                    <tr>
                      <th className="sticky left-0 z-30 bg-slate-100 dark:bg-slate-800 p-2 text-center border-b border-r border-slate-200 dark:border-slate-700 min-w-[36px]">
                        No
                      </th>
                      <th className="sticky left-[36px] z-30 bg-slate-100 dark:bg-slate-800 p-2 text-left border-b border-r border-slate-200 dark:border-slate-700 min-w-[180px]">
                        Nama Guru & Jabatan
                      </th>

                      {/* Days 1..daysInMonth */}
                      {Array.from({ length: rekapData.daysInMonth }, (_, i) => {
                        const d = i + 1;
                        const isSun = rekapData.sundays.includes(d);
                        const dayName = rekapData.dayNamesShort[new Date(rekapData.year, rekapData.month - 1, d, 12, 0, 0).getDay()];

                        return (
                          <th
                            key={d}
                            className={`p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 min-w-[32px] ${
                              isSun
                                ? "bg-red-600 text-white font-black border-r-red-700 shadow-inner"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            <span className="block text-xs font-bold leading-tight">{d}</span>
                            <span className={`block text-[9px] uppercase ${isSun ? "text-red-100 font-extrabold" : "text-slate-400"}`}>
                              {dayName}
                            </span>
                          </th>
                        );
                      })}

                      <th className="p-2 text-center bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 border-b border-r border-slate-200 min-w-[32px]">H</th>
                      <th className="p-2 text-center bg-blue-50 dark:bg-blue-950/40 text-blue-700 border-b border-r border-slate-200 min-w-[32px]">I</th>
                      <th className="p-2 text-center bg-amber-50 dark:bg-amber-950/40 text-amber-700 border-b border-r border-slate-200 min-w-[32px]">S</th>
                      <th className="p-2 text-center bg-red-50 dark:bg-red-950/40 text-red-700 border-b border-r border-slate-200 min-w-[32px]">A</th>
                      <th className="p-2 text-center bg-purple-50 dark:bg-purple-950/40 text-purple-700 border-b border-r border-slate-200 min-w-[32px]">DL</th>
                      <th className="p-2 text-center bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 border-b min-w-[42px]">%</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rekapData.rows.map((r, idx) => (
                      <tr 
                        key={r.id}
                        className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                          idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/30 dark:bg-slate-900/50"
                        }`}
                      >
                        <td className="sticky left-0 z-10 bg-inherit p-2 text-center text-slate-500 border-r border-slate-200 dark:border-slate-700 font-medium">
                          {r.no}
                        </td>
                        <td className="sticky left-[36px] z-10 bg-inherit p-2 border-r border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[200px]" title={r.nama}>
                          {r.nama}
                          <span className="block text-[10px] text-slate-400 font-normal">{r.jabatan} • NIP: {r.nip}</span>
                        </td>

                        {/* Columns 1..daysInMonth */}
                        {Array.from({ length: rekapData.daysInMonth }, (_, i) => {
                          const d = i + 1;
                          const isSun = rekapData.sundays.includes(d);
                          const st = r.dayMap[d];

                          if (isSun) {
                            return (
                              <td
                                key={d}
                                className="p-1 text-center bg-red-100 dark:bg-red-950/70 border-r border-red-200 dark:border-red-900/70 font-black text-red-600 text-xs"
                                title={`Tanggal ${d} adalah Hari Minggu (Libur)`}
                              >
                                —
                              </td>
                            );
                          }

                          return (
                            <td key={d} className="p-1 text-center border-r border-slate-200 dark:border-slate-800">
                              {st === "Hadir" && (
                                <span className="px-1 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">H</span>
                              )}
                              {st === "Izin" && (
                                <span className="px-1 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">I</span>
                              )}
                              {st === "Sakit" && (
                                <span className="px-1 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">S</span>
                              )}
                              {st === "Alpa" && (
                                <span className="px-1 rounded bg-red-100 text-red-800 font-bold text-[10px]">A</span>
                              )}
                              {st === "Dinas Luar" && (
                                <span className="px-1 rounded bg-purple-100 text-purple-800 font-bold text-[10px]">DL</span>
                              )}
                              {!st && (
                                <span className="text-[10px] text-slate-300 dark:text-slate-600">•</span>
                              )}
                            </td>
                          );
                        })}

                        <td className="p-1.5 text-center font-bold text-emerald-700 bg-emerald-50/40 border-r border-slate-200">{r.H}</td>
                        <td className="p-1.5 text-center font-bold text-blue-700 bg-blue-50/40 border-r border-slate-200">{r.I}</td>
                        <td className="p-1.5 text-center font-bold text-amber-700 bg-amber-50/40 border-r border-slate-200">{r.S}</td>
                        <td className="p-1.5 text-center font-bold text-red-700 bg-red-50/40 border-r border-slate-200">{r.A}</td>
                        <td className="p-1.5 text-center font-bold text-purple-700 bg-purple-50/40 border-r border-slate-200">{r.DL}</td>
                        <td className="p-1.5 text-center font-black text-indigo-700 bg-indigo-50/40">{r.pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Riwayat Log Scan / Input Detail Table with Edit & Delete */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-blue-600" />
                <span>Riwayat Detail Seluruh Catatan Absensi Guru</span>
              </h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={rekapSearchFilter}
                  onChange={(e) => setRekapSearchFilter(e.target.value)}
                  placeholder="Cari nama guru..."
                  className="px-3 py-1.5 text-xs border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none w-48"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[400px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3 text-center w-12">No</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Nama Guru</th>
                    <th className="px-4 py-3">Jabatan</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Jam Datang</th>
                    <th className="px-4 py-3">Keterangan</th>
                    <th className="px-4 py-3">Pencatat</th>
                    <th className="px-4 py-3 text-center w-20">{isAdmin ? "Aksi" : "Status Catatan"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {rekapData.filteredLogs
                    .filter((item) => {
                      if (rekapSearchFilter && !item.namaGuru.toLowerCase().includes(rekapSearchFilter.toLowerCase())) {
                        return false;
                      }
                      return true;
                    })
                    .sort((a, b) => {
                      const dDiff = (b.tanggal || b.waktu || "").localeCompare(a.tanggal || a.waktu || "");
                      if (dDiff !== 0) return dDiff;
                      return (b.updatedAt || 0) - (a.updatedAt || 0);
                    })
                    .map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">{item.tanggal || item.waktu}</td>
                        <td className="px-4 py-3 font-bold text-slate-800 dark:text-white">{item.namaGuru}</td>
                        <td className="px-4 py-3 text-slate-500">{item.jabatan || "-"}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                            item.status === "Hadir" ? "bg-emerald-100 text-emerald-800" :
                            item.status === "Izin" ? "bg-blue-100 text-blue-800" :
                            item.status === "Sakit" ? "bg-amber-100 text-amber-800" :
                            item.status === "Alpa" ? "bg-red-100 text-red-800" :
                            "bg-purple-100 text-purple-800"
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-slate-600 dark:text-slate-300">
                          {item.jamMasuk || "07:00"}
                        </td>
                        <td className="px-4 py-3 text-slate-500">{item.keterangan || "-"}</td>
                        <td className="px-4 py-3 text-slate-500 text-[11px]">{item.petugasPencatat || "Admin"}</td>
                        <td className="px-4 py-3 text-center">
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={async () => {
                                const isConfirmed = await confirmDeleteAlert(
                                  "Hapus Log Absensi?",
                                  `Catatan presensi ${item.namaGuru} tanggal ${item.tanggal} akan dihapus.`
                                );
                                if (isConfirmed) {
                                  try {
                                    await deleteDocument(COLLECTIONS.LOG_ABSENSI_GURU, item.id);
                                    notifyHapusSuccess("Log absensi berhasil dihapus.");
                                  } catch (err: any) {
                                    notifyHapusError(err?.message || "Gagal menghapus log.");
                                  }
                                }
                              }}
                              className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
                              title="Hapus Catatan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium">Tersimpan</span>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: KELOLA DAFTAR GURU (INPUT, EDIT, HAPUS GURU)                     */}
      {/* ========================================================================= */}
      {activeSubTab === "kelola_guru" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-xs border border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  <span>{isAdmin ? "Kelola Daftar Guru & Tenaga Pendidik" : "Daftar Dewan Guru & Tenaga Pendidik"}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isAdmin
                    ? "Input, edit nama guru, NIP, tugas pengampu, atau hapus data guru dari sistem absensi."
                    : "Daftar seluruh dewan guru dan tenaga kependidikan sekolah (Mode Lihat Saja)."}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={teacherSearch}
                    onChange={(e) => setTeacherSearch(e.target.value)}
                    placeholder="Cari nama guru / NIP..."
                    className="pl-8 pr-3 py-1.5 text-xs border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none w-52"
                  />
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleOpenAddTeacher}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Guru Baru</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Teacher Directory Cards / Table */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3 text-center w-12">No</th>
                    <th className="px-4 py-3">Nama Lengkap Guru</th>
                    <th className="px-4 py-3">NIP / NUPTK</th>
                    <th className="px-4 py-3">Jabatan / Guru Kelas</th>
                    <th className="px-4 py-3">Status Pegawai</th>
                    <th className="px-4 py-3">Jenis Kelamin</th>
                    <th className="px-4 py-3">Kontak / No. HP</th>
                    <th className="px-4 py-3 text-center w-28">{isAdmin ? "Aksi" : "Status"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {effectiveGuruList
                    .filter((g) => {
                      if (!teacherSearch) return true;
                      const q = teacherSearch.toLowerCase();
                      return g.nama.toLowerCase().includes(q) || (g.nip && g.nip.includes(q)) || (g.jabatan && g.jabatan.toLowerCase().includes(q));
                    })
                    .map((guru, idx) => (
                      <tr key={guru.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                        <td className="px-4 py-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center text-xs shrink-0">
                              {guru.nama.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-bold text-slate-800 dark:text-white text-xs">{guru.nama}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                          {guru.nip || guru.nuptk || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium text-[11px]">
                            {guru.jabatan || "Guru"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                            {guru.statusKepegawaian || "PNS"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {guru.jenisKelamin || "Laki-laki"}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {guru.noHp || "-"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {isAdmin ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditTeacher(guru)}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors cursor-pointer"
                                title="Edit Data Guru"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTeacher(guru)}
                                className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
                                title="Hapus Guru"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-400 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700">
                              Terdaftar
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: INPUT & EDIT DATA GURU                                             */}
      {/* ========================================================================= */}
      {isTeacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-white" />
                <h3 className="font-extrabold text-sm">
                  {editingTeacher ? "Edit Data Guru" : "Tambah Guru Baru"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTeacherModalOpen(false)}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap Guru Beserta Gelar *
                </label>
                <input
                  type="text"
                  required
                  value={teacherForm.nama}
                  onChange={(e) => setTeacherForm({ ...teacherForm, nama: e.target.value })}
                  placeholder="Contoh: Dra. Hj. Siti Aminah, M.Pd."
                  className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    NIP / NUPTK
                  </label>
                  <input
                    type="text"
                    value={teacherForm.nip}
                    onChange={(e) => setTeacherForm({ ...teacherForm, nip: e.target.value })}
                    placeholder="19850101 201001 1 005"
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Status Kepegawaian
                  </label>
                  <select
                    value={teacherForm.statusKepegawaian}
                    onChange={(e) => setTeacherForm({ ...teacherForm, statusKepegawaian: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none cursor-pointer"
                  >
                    <option value="PNS">PNS</option>
                    <option value="PPPK">PPPK</option>
                    <option value="Honorer">Honorer / Non-ASN</option>
                    <option value="GTT">GTT (Guru Tidak Tetap)</option>
                    <option value="Tetap Yayasan">Tetap Yayasan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Jabatan / Tugas Pengampu *
                </label>
                <input
                  type="text"
                  required
                  value={teacherForm.jabatan}
                  onChange={(e) => setTeacherForm({ ...teacherForm, jabatan: e.target.value })}
                  placeholder="Contoh: Guru Kelas 1, Guru PAI, Guru PJOK, Kepala Sekolah"
                  className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={teacherForm.jenisKelamin}
                    onChange={(e) => setTeacherForm({ ...teacherForm, jenisKelamin: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none cursor-pointer"
                  >
                    <option value="Laki-laki">Laki-laki (L)</option>
                    <option value="Perempuan">Perempuan (P)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    No. WhatsApp / HP
                  </label>
                  <input
                    type="text"
                    value={teacherForm.noHp}
                    onChange={(e) => setTeacherForm({ ...teacherForm, noHp: e.target.value })}
                    placeholder="081234567890"
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsTeacherModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
                >
                  Simpan Data Guru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
