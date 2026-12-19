import React, { useState, useEffect, useMemo } from "react";
import { 
  Star, 
  Save, 
  CheckCircle2, 
  History, 
  Pencil, 
  Trash2, 
  Search, 
  Filter, 
  X, 
  Printer, 
  Download, 
  FileSpreadsheet, 
  BarChart3, 
  Award, 
  CheckCircle, 
  AlertCircle,
  BookOpen,
  Layers,
  Sparkles
} from "lucide-react";
import { Siswa, Mapel, DataNilai, Pengaturan, UserAccount } from "../types";
import { saveDocument, deleteDocument, batchSaveDocuments, batchDeleteDocuments, sanitizeFirestoreDocId, COLLECTIONS } from "../lib/firebase";
import { 
  notifySimpanSuccess, 
  notifySimpanError, 
  notifyEditSuccess, 
  notifyEditError, 
  notifyHapusSuccess, 
  notifyHapusError, 
  confirmDeleteAlert,
  showToastSuccess
} from "../lib/swal";
import { CetakRekapNilaiModal, RekapStudentRow } from "./CetakRekapNilaiModal";
import { CetakLegerSemuaMapelModal, LegerStudentRow } from "./CetakLegerSemuaMapelModal";
import { downloadRekapNilaiExcel, downloadLegerSemuaMapelExcel } from "../lib/excelHelper";

interface InputPenilaianViewProps {
  siswaList: Siswa[];
  mapelList: Mapel[];
  nilaiList: DataNilai[];
  config: Pengaturan;
  currentUser?: UserAccount | null;
  usersList?: UserAccount[];
  assignedKelas?: string[];
}

interface SavedPreferences {
  inputKelas: string;
  inputMapel: string;
  inputJenis: string;
  rekapKelas: string;
  rekapMapel: string;
  rekapJenis: string;
  rekapMode: "single" | "ledger";
  kkm: number;
  semester: string;
  tahunAjaran: string;
}

export const InputPenilaianView: React.FC<InputPenilaianViewProps> = ({
  siswaList,
  mapelList,
  nilaiList,
  config,
  currentUser,
  assignedKelas: assignedKelasProp,
}) => {
  const normalizeKey = (val?: string) => (val || "").trim().replace(/\s+/g, " ").toLowerCase();

  // Navigation Sub-tab: "input" | "rekap" | "leger_semua" | "riwayat"
  const [activeSubTab, setActiveSubTab] = useState<"input" | "rekap" | "leger_semua" | "riwayat">("input");

  // User Identification & Account-specific key
  const userKey = currentUser?.id || currentUser?.username || "default";
  const isGuru = currentUser?.role === "guru";
  const assignedKelas =
    assignedKelasProp && assignedKelasProp.length > 0
      ? assignedKelasProp
      : (currentUser?.assignedKelas || []);

  // Available classes
  const kelasOptions = useMemo(() => {
    const set = new Set<string>(siswaList.map((s) => s.kelas).filter((k): k is string => Boolean(k)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id", { numeric: true, sensitivity: "base" }));
  }, [siswaList]);

  // Determine initial preferred class for this account
  const defaultAccountKelas = useMemo(() => {
    if (isGuru && assignedKelas.length > 0) {
      const matched = assignedKelas
        .map((ak) => kelasOptions.find((k) => normalizeKey(k) === normalizeKey(ak)))
        .find(Boolean);
      if (matched) return matched;
      return assignedKelas[0];
    }
    return kelasOptions[0] || "";
  }, [isGuru, assignedKelas, kelasOptions]);

  const defaultAccountMapel = useMemo(() => {
    return mapelList[0]?.namaMapel || "";
  }, [mapelList]);

  // Input State
  const [selectedKelas, setSelectedKelas] = useState<string>(defaultAccountKelas);
  const [selectedMapel, setSelectedMapel] = useState<string>(defaultAccountMapel);
  const [jenisPenilaian, setJenisPenilaian] = useState<string>("UH 1");
  const [gradesMap, setGradesMap] = useState<Record<string, number | "">>({});
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Rekap State
  const [rekapKelas, setRekapKelas] = useState<string>(defaultAccountKelas);
  const [rekapMapel, setRekapMapel] = useState<string>(defaultAccountMapel);
  const [rekapJenis, setRekapJenis] = useState<string>("UH 1");
  const [rekapMode, setRekapMode] = useState<"single" | "ledger">("single");
  const [kkm, setKkm] = useState<number>(75);
  const [rekapSemester, setRekapSemester] = useState<string>("Semester 1 (Ganjil)");
  const [rekapTahunAjaran, setRekapTahunAjaran] = useState<string>("2025/2026");
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);

  // Leger Semua Mapel State
  const [legerKelas, setLegerKelas] = useState<string>(defaultAccountKelas);
  const [legerSemester, setLegerSemester] = useState<string>("Semester 1 (Ganjil)");
  const [legerTahunAjaran, setLegerTahunAjaran] = useState<string>("2025/2026");
  const [legerNilaiMode, setLegerNilaiMode] = useState<string>("rata_rata");
  const [legerKkm, setLegerKkm] = useState<number>(75);
  const [legerSearch, setLegerSearch] = useState<string>("");
  const [legerSortBy, setLegerSortBy] = useState<"ranking" | "nama" | "no">("ranking");
  const [showLegerPrintModal, setShowLegerPrintModal] = useState<boolean>(false);

  // Riwayat Table Filter & Edit State
  const [riwayatKelasFilter, setRiwayatKelasFilter] = useState<string>("");
  const [riwayatMapelFilter, setRiwayatMapelFilter] = useState<string>("");
  const [riwayatJenisFilter, setRiwayatJenisFilter] = useState<string>("");
  const [riwayatSearchFilter, setRiwayatSearchFilter] = useState<string>("");
  const [editingNilaiId, setEditingNilaiId] = useState<string | null>(null);
  const [editNilaiData, setEditNilaiData] = useState<DataNilai | null>(null);

  // 1. SYNC & RESTORE PREFERENCES PER AKUN MASING-MASING (validating against active kelasOptions/mapelList)
  useEffect(() => {
    const storageKey = `edadmin_penilaian_pref_${userKey}`;
    const saved = localStorage.getItem(storageKey);
    const hasKelas = (val?: string) => Boolean(val && kelasOptions.some((k) => normalizeKey(k) === normalizeKey(val)));
    const resolveKelas = (val?: string) =>
      kelasOptions.find((k) => normalizeKey(k) === normalizeKey(val)) || defaultAccountKelas;
    const resolveMapel = (val?: string) =>
      mapelList.find((m) => normalizeKey(m.namaMapel) === normalizeKey(val))?.namaMapel || defaultAccountMapel;

    if (saved) {
      try {
        const parsed: SavedPreferences = JSON.parse(saved);
        if (parsed.inputKelas && hasKelas(parsed.inputKelas)) {
          setSelectedKelas(resolveKelas(parsed.inputKelas));
        } else if (defaultAccountKelas) {
          setSelectedKelas(defaultAccountKelas);
        }
        if (parsed.inputMapel && mapelList.some((m) => normalizeKey(m.namaMapel) === normalizeKey(parsed.inputMapel))) {
          setSelectedMapel(resolveMapel(parsed.inputMapel));
        } else if (defaultAccountMapel) {
          setSelectedMapel(defaultAccountMapel);
        }
        if (parsed.inputJenis) setJenisPenilaian(parsed.inputJenis);
        if (parsed.rekapKelas && hasKelas(parsed.rekapKelas)) {
          setRekapKelas(resolveKelas(parsed.rekapKelas));
        } else if (defaultAccountKelas) {
          setRekapKelas(defaultAccountKelas);
        }
        if (parsed.rekapMapel && mapelList.some((m) => normalizeKey(m.namaMapel) === normalizeKey(parsed.rekapMapel))) {
          setRekapMapel(resolveMapel(parsed.rekapMapel));
        } else if (defaultAccountMapel) {
          setRekapMapel(defaultAccountMapel);
        }
        if (parsed.rekapJenis) setRekapJenis(parsed.rekapJenis);
        if (parsed.rekapMode) setRekapMode(parsed.rekapMode);
        if (typeof parsed.kkm === "number") setKkm(parsed.kkm);
        if (parsed.semester) setRekapSemester(parsed.semester);
        if (parsed.tahunAjaran) setRekapTahunAjaran(parsed.tahunAjaran);
      } catch {
        // Ignore JSON error
      }
    } else {
      if (defaultAccountKelas) {
        setSelectedKelas(defaultAccountKelas);
        setRekapKelas(defaultAccountKelas);
      }
      if (defaultAccountMapel) {
        setSelectedMapel(defaultAccountMapel);
        setRekapMapel(defaultAccountMapel);
      }
    }
    if (defaultAccountKelas && (!legerKelas || !hasKelas(legerKelas))) {
      setLegerKelas(defaultAccountKelas);
    }
  }, [userKey, defaultAccountKelas, defaultAccountMapel, kelasOptions.length, mapelList.length]);

  // Persist preferences whenever account changes selection
  const savePreferences = (overrides?: Partial<SavedPreferences>) => {
    const storageKey = `edadmin_penilaian_pref_${userKey}`;
    const dataToSave: SavedPreferences = {
      inputKelas: selectedKelas,
      inputMapel: selectedMapel,
      inputJenis: jenisPenilaian,
      rekapKelas,
      rekapMapel,
      rekapJenis,
      rekapMode,
      kkm,
      semester: rekapSemester,
      tahunAjaran: rekapTahunAjaran,
      ...overrides,
    };
    localStorage.setItem(storageKey, JSON.stringify(dataToSave));
  };

  // 2. INPUT TAB: Load existing grades for selected class, mapel, & assessment
  const studentsInInputClass = useMemo(() => {
    const targetKey = normalizeKey(selectedKelas);
    return siswaList
      .filter((s) => normalizeKey(s.kelas) === targetKey)
      .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  }, [siswaList, selectedKelas]);

  useEffect(() => {
    if (selectedKelas && selectedMapel && jenisPenilaian) {
      const targetKelasKey = normalizeKey(selectedKelas);
      const targetMapelKey = normalizeKey(selectedMapel);
      const targetJenisKey = normalizeKey(jenisPenilaian);

      const existingGrades = nilaiList
        .filter(
          (n) =>
            normalizeKey(n.kelas) === targetKelasKey &&
            normalizeKey(n.mapel) === targetMapelKey &&
            normalizeKey(n.jenis) === targetJenisKey
        )
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      const map: Record<string, number | ""> = {};
      studentsInInputClass.forEach((s) => {
        const sNameKey = normalizeKey(s.nama);
        const found = existingGrades.find(
          (g) =>
            g.idSiswa === s.id ||
            (s.nisn && g.idSiswa === s.nisn) ||
            (sNameKey && normalizeKey(g.namaSiswa) === sNameKey)
        );
        map[s.id] = found && found.nilai !== "" && found.nilai !== undefined ? found.nilai : "";
      });

      setGradesMap(map);
    }
  }, [selectedKelas, selectedMapel, jenisPenilaian, nilaiList, studentsInInputClass]);

  const handleGradeChange = (studentId: string, value: string) => {
    const num = value === "" ? "" : Math.min(100, Math.max(0, Number(value)));
    setGradesMap((prev) => ({ ...prev, [studentId]: num }));
  };

  const handleSaveNilai = async () => {
    if (!selectedKelas || !selectedMapel || !jenisPenilaian) {
      notifySimpanError("Silakan pilih Kelas, Mapel, dan Jenis Penilaian.");
      return;
    }

    if (studentsInInputClass.length === 0) {
      notifySimpanError("Belum ada siswa di kelas ini.");
      return;
    }

    const todayStr = new Date().toISOString().split("T")[0];
    const targetKelasKey = normalizeKey(selectedKelas);
    const targetMapelKey = normalizeKey(selectedMapel);
    const targetJenisKey = normalizeKey(jenisPenilaian);
    const duplicateIdsToDelete: string[] = [];

    const itemsToSave: DataNilai[] = studentsInInputClass.map((s) => {
      const docId = sanitizeFirestoreDocId(`${selectedKelas}_${selectedMapel}_${jenisPenilaian}_${s.id}`);
      const sNameKey = normalizeKey(s.nama);

      // Detect stale duplicate records for the same student/class/mapel/jenis
      nilaiList.forEach((n) => {
        if (
          normalizeKey(n.kelas) === targetKelasKey &&
          normalizeKey(n.mapel) === targetMapelKey &&
          normalizeKey(n.jenis) === targetJenisKey &&
          (n.idSiswa === s.id || (s.nisn && n.idSiswa === s.nisn) || (sNameKey && normalizeKey(n.namaSiswa) === sNameKey)) &&
          n.id !== docId
        ) {
          duplicateIdsToDelete.push(n.id);
        }
      });

      return {
        id: docId,
        waktu: todayStr,
        jenis: jenisPenilaian.trim(),
        mapel: selectedMapel,
        kelas: selectedKelas,
        idSiswa: s.id,
        namaSiswa: s.nama,
        nilai: gradesMap[s.id] !== undefined ? gradesMap[s.id] : "",
        namaGuru: currentUser?.nama || config.Nama_Guru || "Guru Mata Pelajaran",
        recordedByRole: currentUser?.role || "admin",
        recordedById: currentUser?.id || "",
      };
    });

    try {
      await batchSaveDocuments(COLLECTIONS.DATA_NILAI, itemsToSave);
      if (duplicateIdsToDelete.length > 0) {
        await batchDeleteDocuments(COLLECTIONS.DATA_NILAI, duplicateIdsToDelete).catch(() => {});
      }
      savePreferences();
      notifySimpanSuccess(`Nilai ${jenisPenilaian} kelas ${selectedKelas} tersimpan & tersinkron untuk Guru dan Admin!`);
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyimpan nilai.");
    }
  };

  // 3. REKAPITULASI & CETAK TAB: Synchronized Data Computations
  const studentsInRekapClass = useMemo(() => {
    const targetKey = normalizeKey(rekapKelas);
    return siswaList
      .filter((s) => normalizeKey(s.kelas) === targetKey)
      .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  }, [siswaList, rekapKelas]);

  // Dynamically extract all assessment types present in Firestore for this Class + Mapel
  const availableJenisForRekap = useMemo(() => {
    const set = new Set<string>();
    const targetKelasKey = normalizeKey(rekapKelas);
    const targetMapelKey = normalizeKey(rekapMapel);
    nilaiList.forEach((n) => {
      if (normalizeKey(n.kelas) === targetKelasKey && normalizeKey(n.mapel) === targetMapelKey && n.jenis) {
        set.add(n.jenis.trim());
      }
    });
    const arr = Array.from(set);
    if (arr.length === 0) {
      return ["UH 1", "UH 2", "UTS", "UAS"];
    }
    return arr.sort();
  }, [nilaiList, rekapKelas, rekapMapel]);

  // Keep rekapJenis synced with available assessment types when data updates
  useEffect(() => {
    if (availableJenisForRekap.length > 0 && !availableJenisForRekap.some((j) => normalizeKey(j) === normalizeKey(rekapJenis))) {
      setRekapJenis(availableJenisForRekap[0]);
    }
  }, [availableJenisForRekap, rekapJenis]);

  // Compute student rows for Rekapitulasi (supports both single assessment & complete ledger)
  const studentRows: RekapStudentRow[] = useMemo(() => {
    const targetKelasKey = normalizeKey(rekapKelas);
    const targetMapelKey = normalizeKey(rekapMapel);

    return studentsInRekapClass.map((s, idx) => {
      const sNameKey = normalizeKey(s.nama);
      const studentGrades = nilaiList
        .filter(
          (n) =>
            normalizeKey(n.kelas) === targetKelasKey &&
            normalizeKey(n.mapel) === targetMapelKey &&
            (n.idSiswa === s.id || (s.nisn && n.idSiswa === s.nisn) || (sNameKey && normalizeKey(n.namaSiswa) === sNameKey))
        )
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      const scoresMap: Record<string, number | ""> = {};
      availableJenisForRekap.forEach((j) => {
        const jKey = normalizeKey(j);
        const found = studentGrades.find((g) => normalizeKey(g.jenis) === jKey);
        scoresMap[j] = found && found.nilai !== "" && found.nilai !== undefined ? Number(found.nilai) : "";
      });

      // Single score
      const rekapJenisKey = normalizeKey(rekapJenis);
      const singleFound = studentGrades.find((g) => normalizeKey(g.jenis) === rekapJenisKey);
      const singleScore =
        singleFound && singleFound.nilai !== "" && singleFound.nilai !== undefined
          ? Number(singleFound.nilai)
          : "";

      // Average score for ledger
      const validNumbers = Object.values(scoresMap).filter((v) => typeof v === "number") as number[];
      const avg =
        validNumbers.length > 0
          ? Math.round(validNumbers.reduce((a, b) => a + b, 0) / validNumbers.length)
          : "";

      // Evaluation criteria
      const effectiveScore = rekapMode === "single" ? singleScore : avg;
      let predikat = "-";
      let status: "Tuntas" | "Belum Tuntas" | "-" = "-";

      if (typeof effectiveScore === "number") {
        if (effectiveScore >= 90) predikat = "A (Sangat Baik)";
        else if (effectiveScore >= 80) predikat = "B (Baik)";
        else if (effectiveScore >= 70) predikat = "C (Cukup)";
        else predikat = "D (Perlu Bimbingan)";

        status = effectiveScore >= kkm ? "Tuntas" : "Belum Tuntas";
      }

      return {
        no: idx + 1,
        id: s.id,
        nisn: s.nisn || "",
        nama: s.nama,
        scores: scoresMap,
        singleScore,
        averageScore: avg,
        predikat,
        status,
      };
    });
  }, [studentsInRekapClass, nilaiList, rekapKelas, rekapMapel, rekapJenis, rekapMode, kkm, availableJenisForRekap]);

  // Rekap Summary Statistics
  const summaryStats = useMemo(() => {
    const totalSiswa = studentRows.length;
    const scores = studentRows
      .map((r) => (rekapMode === "single" ? r.singleScore : r.averageScore))
      .filter((s) => typeof s === "number") as number[];

    const siswaDinilai = scores.length;
    const siswaTuntas = studentRows.filter((r) => r.status === "Tuntas").length;
    const siswaBelumTuntas = studentRows.filter((r) => r.status === "Belum Tuntas").length;
    const persenTuntas =
      siswaDinilai > 0 ? ((siswaTuntas / siswaDinilai) * 100).toFixed(1) : "0";
    const avgNilai =
      siswaDinilai > 0 ? (scores.reduce((a, b) => a + b, 0) / siswaDinilai).toFixed(1) : "-";
    const maxNilai = siswaDinilai > 0 ? Math.max(...scores).toString() : "-";
    const minNilai = siswaDinilai > 0 ? Math.min(...scores).toString() : "-";

    // Column averages for Ledger mode
    const columnAverages: Record<string, string> = {};
    availableJenisForRekap.forEach((j) => {
      const colScores = studentRows
        .map((r) => r.scores[j])
        .filter((v) => typeof v === "number") as number[];
      columnAverages[j] =
        colScores.length > 0
          ? (colScores.reduce((a, b) => a + b, 0) / colScores.length).toFixed(1)
          : "-";
    });

    return {
      totalSiswa,
      siswaDinilai,
      siswaTuntas,
      siswaBelumTuntas,
      persenTuntas,
      avgNilai,
      maxNilai,
      minNilai,
      columnAverages,
    };
  }, [studentRows, rekapMode, availableJenisForRekap]);

  // Quick Download CSV Handler from main tab
  const handleQuickDownloadCSV = () => {
    const titleLine = `"LAPORAN REKAPITULASI NILAI HASIL BELAJAR SISWA"`;
    const schoolLine = `"${config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH NEGERI"}"`;
    const metaKelas = `"Kelas","${rekapKelas}"`;
    const metaMapel = `"Mata Pelajaran","${rekapMapel}"`;
    const metaJenis = `"Jenis Penilaian","${rekapMode === "ledger" ? "Ledger Gabungan Semua Penilaian" : rekapJenis}"`;
    const metaKKM = `"KKM / KKTP","${kkm}"`;
    const metaPeriode = `"Semester / TP","${rekapSemester} - TP ${rekapTahunAjaran}"`;
    const metaGuru = `"Guru Pengampu","${currentUser?.nama || config.Nama_Guru || "Guru"} (NIP: ${currentUser?.nip || config.NIP_Guru || "-"})"`;
    const metaDate = `"Tanggal Cetak","${new Date().toLocaleDateString("id-ID")}"`;

    let headerRow = "";
    if (rekapMode === "single") {
      headerRow = `"No","NISN","Nama Siswa","Nilai","Predikat","Status Ketuntasan"`;
    } else {
      const cols = availableJenisForRekap.map((j) => `"${j}"`).join(",");
      headerRow = `"No","NISN","Nama Siswa",${cols},"Rata-Rata","Predikat","Status Ketuntasan"`;
    }

    const dataRows = studentRows.map((row) => {
      if (rekapMode === "single") {
        return `"${row.no}","${row.nisn || "-"}","${row.nama}","${row.singleScore !== "" ? row.singleScore : "-"}","${row.predikat}","${row.status}"`;
      } else {
        const scoreCols = availableJenisForRekap
          .map((j) => (row.scores[j] !== undefined && row.scores[j] !== "" ? `"${row.scores[j]}"` : `"-"`))
          .join(",");
        return `"${row.no}","${row.nisn || "-"}","${row.nama}",${scoreCols},"${row.averageScore !== "" ? row.averageScore : "-"}","${row.predikat}","${row.status}"`;
      }
    });

    const csvContent = [
      titleLine,
      schoolLine,
      "",
      metaKelas,
      metaMapel,
      metaJenis,
      metaKKM,
      metaPeriode,
      metaGuru,
      metaDate,
      "",
      headerRow,
      ...dataRows,
      "",
      `"RINGKASAN STATISTIK:"`,
      `"Rata-rata Kelas","${summaryStats.avgNilai}"`,
      `"Nilai Tertinggi","${summaryStats.maxNilai}"`,
      `"Nilai Terendah","${summaryStats.minNilai}"`,
      `"Persentase Ketuntasan","${summaryStats.persenTuntas}% (${summaryStats.siswaTuntas}/${summaryStats.siswaDinilai} Siswa)"`,
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const cleanJenis = rekapMode === "ledger" ? "Ledger" : rekapJenis.replace(/[^a-zA-Z0-9]/g, "_");
    link.setAttribute(
      "download",
      `Rekap_Nilai_${rekapKelas.replace(/\s+/g, "_")}_${rekapMapel.replace(/\s+/g, "_")}_${cleanJenis}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToastSuccess("File rekap nilai berhasil diunduh (Excel/CSV)!");
  };

  // Quick Download Excel Handler (.xlsx)
  const handleQuickDownloadExcel = async () => {
    try {
      await downloadRekapNilaiExcel({
        namaSekolah: config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH",
        kelas: rekapKelas,
        mapel: rekapMapel,
        jenisPenilaian: rekapJenis,
        rekapMode,
        semester: rekapSemester,
        tahunAjaran: rekapTahunAjaran,
        kkm,
        namaGuru: currentUser?.nama || config.Nama_Guru || "Guru Mata Pelajaran",
        nipGuru: currentUser?.nip || config.NIP_Guru || "-",
        availableJenisList: availableJenisForRekap,
        studentRows,
        summaryStats,
      });
      showToastSuccess("File rekap nilai (.xlsx) berhasil diunduh!");
    } catch (err) {
      console.error("Gagal unduh Excel, mencoba CSV:", err);
      handleQuickDownloadCSV();
    }
  };

  // 3. LEGER SEMUA MAPEL: Data Preparation & Calculations
  const studentsInLegerClass = useMemo(() => {
    const targetKey = normalizeKey(legerKelas);
    return siswaList
      .filter((s) => normalizeKey(s.kelas) === targetKey)
      .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  }, [siswaList, legerKelas]);

  // Helper to match assessment type with tolerance for aliases and spacing
  const isJenisMatch = (gradeJenis?: string, targetMode?: string): boolean => {
    if (!gradeJenis || !targetMode) return false;
    const g = gradeJenis.trim().toLowerCase();
    const t = targetMode.trim().toLowerCase();
    if (g === t) return true;
    if (g.replace(/\s+/g, "") === t.replace(/\s+/g, "")) return true;

    // Match aliases inside parentheses e.g. "Ulangan Harian 1 (UH 1)" matches "UH 1", "UH1", or "Ulangan Harian 1"
    const inParentheses = t.match(/\(([^)]+)\)/);
    if (inParentheses && inParentheses[1]) {
      const parts = inParentheses[1].split(/[\/,]/).map((p) => p.trim().toLowerCase());
      if (parts.some((p) => p === g || p.replace(/\s+/g, "") === g.replace(/\s+/g, ""))) {
        return true;
      }
    }

    // Match main title before parentheses
    const beforeParen = t.replace(/\([^)]+\)/g, "").trim().toLowerCase();
    if (beforeParen && (beforeParen === g || beforeParen.replace(/\s+/g, "") === g.replace(/\s+/g, ""))) {
      return true;
    }

    // Reverse match if gradeJenis has parentheses
    const gInParen = g.match(/\(([^)]+)\)/);
    if (gInParen && gInParen[1]) {
      const parts = gInParen[1].split(/[\/,]/).map((p) => p.trim().toLowerCase());
      if (parts.some((p) => p === t || p.replace(/\s+/g, "") === t.replace(/\s+/g, ""))) {
        return true;
      }
    }

    return false;
  };

  // Dynamically extract all assessment types present in Firestore for this Class & overall
  const availableJenisForLeger = useMemo(() => {
    const classJenisCountMap = new Map<string, number>();
    const otherClassesJenisSet = new Set<string>();

    const targetClassClean = legerKelas?.trim().toLowerCase() || "";

    nilaiList.forEach((n) => {
      if (!n.jenis || n.jenis.trim() === "") return;
      const trimmed = n.jenis.trim();
      const nClassClean = n.kelas?.trim().toLowerCase() || "";
      const hasValidScore = n.nilai !== "" && n.nilai !== undefined && !isNaN(Number(n.nilai));

      if (nClassClean === targetClassClean && hasValidScore) {
        classJenisCountMap.set(trimmed, (classJenisCountMap.get(trimmed) || 0) + 1);
      } else if (hasValidScore) {
        otherClassesJenisSet.add(trimmed);
      }
    });

    const inputtedInClass = Array.from(classJenisCountMap.entries()).map(([jenis, count]) => ({
      jenis,
      count,
    }));

    // Sort by count descending
    inputtedInClass.sort((a, b) => b.count - a.count);

    const knownClassSet = new Set(inputtedInClass.map((i) => i.jenis.toLowerCase()));

    const fromOtherClasses = Array.from(otherClassesJenisSet)
      .filter((j) => !knownClassSet.has(j.toLowerCase()));

    const standardPresets = [
      "Sumatif Lingkup Materi 1 (SLM 1)",
      "Sumatif Lingkup Materi 2 (SLM 2)",
      "Sumatif Lingkup Materi 3 (SLM 3)",
      "Sumatif Tengah Semester (STS)",
      "Sumatif Akhir Semester (SAS)",
      "Ulangan Harian 1 (UH 1)",
      "Ulangan Harian 2 (UH 2)",
      "Ulangan Harian 3 (UH 3)",
      "PTS",
      "PAS / UAS",
      "Formatif",
      "Tugas",
      "Projek P5",
    ].filter((s) => !knownClassSet.has(s.toLowerCase()));

    return {
      inputtedInClass,
      fromOtherClasses,
      standardPresets,
    };
  }, [nilaiList, legerKelas]);

  const rawLegerStudentRows: LegerStudentRow[] = useMemo(() => {
    if (studentsInLegerClass.length === 0) return [];

    const targetClassClean = legerKelas?.trim().toLowerCase() || "";

    const computed = studentsInLegerClass.map((s, idx) => {
      // Find all grades for this student in this class with loose matching
      const studentGrades = nilaiList.filter((n) => {
        const nClassClean = n.kelas?.trim().toLowerCase() || "";
        if (nClassClean !== targetClassClean) return false;

        const matchId = n.idSiswa === s.id;
        const matchNisn = Boolean(s.nisn && n.idSiswa === s.nisn);
        const matchName = Boolean(s.nama && n.namaSiswa?.trim().toLowerCase() === s.nama.trim().toLowerCase());
        return matchId || matchNisn || matchName;
      });

      const scores: Record<string, number | ""> = {};
      let total = 0;
      let countWithScore = 0;

      mapelList.forEach((m) => {
        const targetMapelName = m.namaMapel?.trim().toLowerCase() || "";
        const targetMapelId = m.id?.trim().toLowerCase() || "";

        const mapelGrades = studentGrades.filter((g) => {
          if (!g.mapel) return false;
          const gMapel = g.mapel.trim().toLowerCase();
          return gMapel === targetMapelName || gMapel === targetMapelId;
        });

        // Sort newest first
        const sortedMapelGrades = [...mapelGrades].sort((a, b) => {
          const timeA = a.updatedAt || (a.waktu ? new Date(a.waktu).getTime() : 0);
          const timeB = b.updatedAt || (b.waktu ? new Date(b.waktu).getTime() : 0);
          return timeB - timeA;
        });

        let finalScore: number | "" = "";

        if (legerNilaiMode === "rata_rata") {
          const nums = sortedMapelGrades
            .filter(
              (g) =>
                g.nilai !== "" &&
                g.nilai !== undefined &&
                !isNaN(Number(g.nilai)) &&
                Number(g.nilai) >= 0
            )
            .map((g) => Number(g.nilai));
          if (nums.length > 0) {
            finalScore = Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
          }
        } else {
          const specific = sortedMapelGrades.find(
            (g) =>
              isJenisMatch(g.jenis, legerNilaiMode) &&
              g.nilai !== "" &&
              g.nilai !== undefined &&
              !isNaN(Number(g.nilai))
          );
          if (specific) {
            finalScore = Number(specific.nilai);
          }
        }

        scores[m.namaMapel] = finalScore;
        scores[m.id] = finalScore;

        if (typeof finalScore === "number") {
          total += finalScore;
          countWithScore++;
        }
      });

      const avg = countWithScore > 0 ? Math.round((total / countWithScore) * 10) / 10 : 0;
      let predikat = "-";
      let status = "-";
      if (countWithScore > 0) {
        if (avg >= 90) predikat = "A";
        else if (avg >= 80) predikat = "B";
        else if (avg >= 70) predikat = "C";
        else predikat = "D";

        status = avg >= legerKkm ? "Tuntas" : "Belum Tuntas";
      }

      return {
        no: idx + 1,
        id: s.id,
        nisn: s.nisn || "",
        nama: s.nama,
        jenisKelamin: s.jenisKelamin || "-",
        scores,
        totalNilai: total,
        rataRata: avg,
        ranking: 0,
        predikat,
        status,
      };
    });

    // Assign ranking based on totalNilai descending
    const sortedForRank = [...computed].sort((a, b) => b.totalNilai - a.totalNilai);
    sortedForRank.forEach((item, rIdx) => {
      const target = computed.find((u) => u.id === item.id);
      if (target) {
        target.ranking = target.totalNilai > 0 ? rIdx + 1 : computed.length;
      }
    });

    return computed;
  }, [studentsInLegerClass, nilaiList, mapelList, legerKelas, legerNilaiMode, legerKkm]);

  // Filtered & Sorted Leger Student Rows
  const legerStudentRows: LegerStudentRow[] = useMemo(() => {
    let list = [...rawLegerStudentRows];

    if (legerSearch.trim()) {
      const q = legerSearch.toLowerCase();
      list = list.filter((s) => s.nama.toLowerCase().includes(q) || s.nisn.includes(q));
    }

    if (legerSortBy === "ranking") {
      return list.sort((a, b) => {
        if (a.ranking === b.ranking) return a.nama.localeCompare(b.nama);
        return a.ranking - b.ranking;
      });
    } else if (legerSortBy === "nama") {
      return list.sort((a, b) => a.nama.localeCompare(b.nama));
    } else {
      return list.sort((a, b) => a.no - b.no);
    }
  }, [rawLegerStudentRows, legerSearch, legerSortBy]);

  // Leger Mapel Column Statistics
  const legerMapelStats = useMemo(() => {
    const averages: Record<string, number | ""> = {};
    const maxScores: Record<string, number | ""> = {};
    const minScores: Record<string, number | ""> = {};
    const tuntasCounts: Record<string, number> = {};

    mapelList.forEach((m) => {
      const validScores = rawLegerStudentRows
        .map((r) => r.scores[m.namaMapel])
        .filter((v) => typeof v === "number") as number[];

      if (validScores.length > 0) {
        averages[m.namaMapel] = Math.round((validScores.reduce((a, b) => a + b, 0) / validScores.length) * 10) / 10;
        maxScores[m.namaMapel] = Math.max(...validScores);
        minScores[m.namaMapel] = Math.min(...validScores);
        tuntasCounts[m.namaMapel] = validScores.filter((v) => v >= legerKkm).length;
      } else {
        averages[m.namaMapel] = "";
        maxScores[m.namaMapel] = "";
        minScores[m.namaMapel] = "";
        tuntasCounts[m.namaMapel] = 0;
      }
    });

    return { averages, maxScores, minScores, tuntasCounts };
  }, [mapelList, rawLegerStudentRows, legerKkm]);

  // Overall Leger Summary Stats
  const overallLegerStats = useMemo(() => {
    const scoredStudents = rawLegerStudentRows.filter((r) => r.totalNilai > 0);
    const totalSiswa = rawLegerStudentRows.length;
    if (scoredStudents.length === 0) {
      return {
        totalSiswa,
        avgKelas: "-",
        siswaTuntas: 0,
        persenTuntas: "0",
        highestTotal: "-",
        highestStudent: "-",
      };
    }

    const avgKelas = (
      scoredStudents.reduce((acc, s) => acc + s.rataRata, 0) / scoredStudents.length
    ).toFixed(1);
    const siswaTuntas = scoredStudents.filter((s) => s.status === "Tuntas").length;
    const persenTuntas = Math.round((siswaTuntas / scoredStudents.length) * 100);
    const bestStudent = [...scoredStudents].sort((a, b) => b.totalNilai - a.totalNilai)[0];

    return {
      totalSiswa,
      avgKelas,
      siswaTuntas,
      persenTuntas: persenTuntas.toString(),
      highestTotal: bestStudent?.totalNilai ? bestStudent.totalNilai.toString() : "-",
      highestStudent: bestStudent?.nama || "-",
    };
  }, [rawLegerStudentRows]);

  // Handle Download Leger Excel
  const handleDownloadLegerExcel = async () => {
    try {
      const modeLabel =
        legerNilaiMode === "rata_rata"
          ? "Rata-Rata Akhir Semua Asesmen"
          : legerNilaiMode;

      await downloadLegerSemuaMapelExcel({
        namaSekolah: config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH",
        kelas: legerKelas,
        semester: legerSemester,
        tahunAjaran: legerTahunAjaran,
        kkm: legerKkm,
        basisNilai: modeLabel,
        namaGuru: currentUser?.nama || config.Nama_Guru || "Guru Kelas / Wali Kelas",
        nipGuru: currentUser?.nip || config.NIP_Guru || "-",
        mapelList,
        studentRows: rawLegerStudentRows,
        mapelAverages: legerMapelStats.averages,
        mapelMax: legerMapelStats.maxScores,
        mapelMin: legerMapelStats.minScores,
        mapelTuntasCount: legerMapelStats.tuntasCounts,
      });
      showToastSuccess("File Leger Semua Mapel (.xlsx) berhasil diunduh!");
    } catch (err) {
      console.error(err);
      notifySimpanError("Gagal mengunduh file Excel Leger.");
    }
  };

  // 4. RIWAYAT TAB: Filtering & CRUD (sorted newest first for instant Guru/Admin sync verification)
  const filteredRiwayatList = useMemo(() => {
    return nilaiList
      .filter((item) => {
        const matchKelas = !riwayatKelasFilter || normalizeKey(item.kelas) === normalizeKey(riwayatKelasFilter);
        const matchMapel = !riwayatMapelFilter || normalizeKey(item.mapel) === normalizeKey(riwayatMapelFilter);
        const matchJenis = !riwayatJenisFilter || (item.jenis || "").toLowerCase().includes(riwayatJenisFilter.toLowerCase());
        const matchSearch = !riwayatSearchFilter || (item.namaSiswa || "").toLowerCase().includes(riwayatSearchFilter.toLowerCase());
        return matchKelas && matchMapel && matchJenis && matchSearch;
      })
      .sort((a, b) => {
        const updDiff = (b.updatedAt || 0) - (a.updatedAt || 0);
        if (updDiff !== 0) return updDiff;
        return (b.waktu || "").localeCompare(a.waktu || "");
      });
  }, [nilaiList, riwayatKelasFilter, riwayatMapelFilter, riwayatJenisFilter, riwayatSearchFilter]);

  const handleStartEditNilai = (item: DataNilai) => {
    setEditingNilaiId(item.id);
    setEditNilaiData({ ...item });
  };

  const handleSaveEditedNilai = async (id: string) => {
    if (!editNilaiData) return;
    try {
      await saveDocument(COLLECTIONS.DATA_NILAI, id, {
        ...editNilaiData,
        namaGuru: currentUser?.nama || editNilaiData.namaGuru || config.Nama_Guru || "Admin",
        recordedByRole: currentUser?.role || editNilaiData.recordedByRole || "admin",
        recordedById: currentUser?.id || editNilaiData.recordedById || ""
      });
      setEditingNilaiId(null);
      setEditNilaiData(null);
      notifyEditSuccess("Data nilai siswa berhasil diperbarui dan tersinkron!");
    } catch (err: any) {
      notifyEditError(err.message || "Gagal memperbarui data nilai.");
    }
  };

  const handleDeleteNilai = async (id: string) => {
    const isConfirmed = await confirmDeleteAlert("Hapus Data Nilai?", "Apakah Anda yakin ingin menghapus data nilai siswa ini?");
    if (isConfirmed) {
      try {
        await deleteDocument(COLLECTIONS.DATA_NILAI, id);
        notifyHapusSuccess("Data nilai berhasil dihapus.");
      } catch (err: any) {
        notifyHapusError(err.message || "Gagal menghapus data nilai.");
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-menu Navigation Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 gap-1.5">
        <button
          onClick={() => setActiveSubTab("input")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
            activeSubTab === "input"
              ? "bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Star className="w-4 h-4" />
          <span>Input Nilai</span>
        </button>

        <button
          onClick={() => setActiveSubTab("rekap")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
            activeSubTab === "rekap"
              ? "bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Printer className="w-4 h-4" />
          <span>Rekap Per Mapel</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 font-extrabold">
            {studentsInRekapClass.length} Siswa
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab("leger_semua")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
            activeSubTab === "leger_semua"
              ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Leger Semua Mapel</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold">
            {mapelList.length} Mapel
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab("riwayat")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
            activeSubTab === "riwayat"
              ? "bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <History className="w-4 h-4" />
          <span>Riwayat Data</span>
          {nilaiList.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold">
              {nilaiList.length}
            </span>
          )}
        </button>
      </div>

      {/* Account Info Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 rounded-xl text-xs">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Akun Login: <strong className="text-slate-900 dark:text-white">{currentUser?.nama || config.Nama_Guru || "Pengguna"}</strong> ({currentUser?.role === "admin" ? "Administrator" : "Guru"})
          </span>
          {isGuru && assignedKelas.length > 0 && (
            <span className="text-[11px] bg-amber-200/70 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 px-2 py-0.5 rounded-lg font-bold">
              Kelas Diampu: {assignedKelas.join(", ")}
            </span>
          )}
        </div>
        <div className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
          Pilihan menu & filter Anda tersimpan otomatis per akun & data tersinkron langsung.
        </div>
      </div>

      {/* SUB-TAB 1: INPUT NILAI */}
      {activeSubTab === "input" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500" />
              Input Nilai Akademik Siswa
            </h2>
            <p className="text-xs text-slate-500">
              Input nilai harian, ulangan, tugas, PTS, dan PAS siswa per kelas dan mata pelajaran.
            </p>
          </div>

          {/* Selection Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-950/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pilih Kelas *</label>
              <select
                value={selectedKelas}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedKelas(val);
                  savePreferences({ inputKelas: val });
                }}
                className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              >
                <option value="">Pilih Kelas</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pilih Mata Pelajaran *</label>
              <select
                value={selectedMapel}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedMapel(val);
                  savePreferences({ inputMapel: val });
                }}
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

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Jenis Penilaian *</label>
              <input
                type="text"
                placeholder="Contoh: UH 1 / Tugas 1 / UTS / UAS"
                value={jenisPenilaian}
                onChange={(e) => {
                  const val = e.target.value;
                  setJenisPenilaian(val);
                  savePreferences({ inputJenis: val });
                }}
                className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              />
            </div>
          </div>

          {statusMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                statusMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Grade Entry Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-200">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3 text-center w-12">No</th>
                  <th className="p-3">Nama Lengkap Siswa</th>
                  <th className="p-3 text-center w-36">Input Nilai (0-100)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {!selectedKelas || !selectedMapel ? (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-slate-400">
                      Silakan pilih Kelas, Mapel, dan Jenis Penilaian terlebih dahulu.
                    </td>
                  </tr>
                ) : studentsInInputClass.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-slate-400">
                      Tidak ada siswa terdaftar di Kelas {selectedKelas}.
                    </td>
                  </tr>
                ) : (
                  studentsInInputClass.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                      <td className="p-3 text-center font-semibold text-slate-500">{idx + 1}</td>
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-100">{s.nama}</td>
                      <td className="p-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          placeholder="0"
                          value={gradesMap[s.id] !== undefined ? gradesMap[s.id] : ""}
                          onChange={(e) => handleGradeChange(s.id, e.target.value)}
                          className="w-24 text-center px-3 py-1.5 font-black text-sm border-2 rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-amber-600 focus:border-amber-500 outline-none"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleSaveNilai}
              disabled={studentsInInputClass.length === 0}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-2 shadow-md cursor-pointer transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Nilai ke Firebase</span>
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: REKAP, CETAK & DOWNLOAD */}
      {activeSubTab === "rekap" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-5">
            {/* Header & Action Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Printer className="w-5 h-5 text-amber-500" />
                  Rekapitulasi, Cetak & Download Rekap Nilai
                </h2>
                <p className="text-xs text-slate-500">
                  Laporan rekap nilai resmi per asesmen atau ledger matriks lengkap, siap dicetak PDF atau diunduh ke Excel/CSV.
                </p>
              </div>

              {/* Action Buttons: Cetak Laporan & Unduh Excel/CSV */}
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={handleQuickDownloadExcel}
                  disabled={studentsInRekapClass.length === 0}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                  title="Unduh Rekap Nilai format Excel (.xlsx)"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Download Excel (.xlsx)</span>
                </button>

                <button
                  onClick={handleQuickDownloadCSV}
                  disabled={studentsInRekapClass.length === 0}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 active:scale-95 disabled:opacity-50 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center space-x-1 transition-all cursor-pointer border border-slate-200 dark:border-slate-600"
                  title="Unduh format CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>

                <button
                  onClick={() => setShowPrintModal(true)}
                  disabled={studentsInRekapClass.length === 0}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 active:scale-95 disabled:opacity-50 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                  title="Buka Preview & Cetak Laporan Resmi"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Laporan</span>
                </button>
              </div>
            </div>

            {/* Mode Selector & Filter Row */}
            <div className="bg-slate-50 dark:bg-slate-950/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Mode Tampilan Rekap:
                </span>
                <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl">
                  <button
                    onClick={() => {
                      setRekapMode("single");
                      savePreferences({ rekapMode: "single" });
                    }}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center space-x-1 ${
                      rekapMode === "single"
                        ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>Per Jenis Penilaian</span>
                  </button>
                  <button
                    onClick={() => {
                      setRekapMode("ledger");
                      savePreferences({ rekapMode: "ledger" });
                    }}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center space-x-1 ${
                      rekapMode === "ledger"
                        ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Ledger Matriks Gabungan (Semua Asesmen)</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Filter Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kelas *</label>
                  <select
                    value={rekapKelas}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRekapKelas(val);
                      savePreferences({ rekapKelas: val });
                    }}
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="">Pilih Kelas</option>
                    {kelasOptions.map((k) => (
                      <option key={k} value={k}>
                        Kelas {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mata Pelajaran *</label>
                  <select
                    value={rekapMapel}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRekapMapel(val);
                      savePreferences({ rekapMapel: val });
                    }}
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="">Pilih Mapel</option>
                    {mapelList.map((m) => (
                      <option key={m.id} value={m.namaMapel}>
                        {m.namaMapel}
                      </option>
                    ))}
                  </select>
                </div>

                {rekapMode === "single" && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Jenis Penilaian *</label>
                    <select
                      value={rekapJenis}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRekapJenis(val);
                        savePreferences({ rekapJenis: val });
                      }}
                      className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                    >
                      {availableJenisForRekap.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">KKM / KKTP</label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    value={kkm}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 75;
                      setKkm(val);
                      savePreferences({ kkm: val });
                    }}
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Semester & TP</label>
                  <input
                    type="text"
                    value={`${rekapSemester} - ${rekapTahunAjaran}`}
                    onChange={(e) => {
                      // simple display or toggle
                    }}
                    readOnly
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Statistics Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Total Siswa</p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white">{summaryStats.totalSiswa}</p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/40 p-3 rounded-xl border border-blue-200 dark:border-blue-800/60">
                <p className="text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase">Siswa Dinilai</p>
                <p className="text-lg font-extrabold text-blue-800 dark:text-blue-200">{summaryStats.siswaDinilai}</p>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/40 p-3 rounded-xl border border-amber-200 dark:border-amber-800/60">
                <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase">Rata-Rata Kelas</p>
                <p className="text-lg font-extrabold text-amber-800 dark:text-amber-200">{summaryStats.avgNilai}</p>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">Nilai Tertinggi</p>
                <p className="text-lg font-extrabold text-emerald-800 dark:text-emerald-200">{summaryStats.maxNilai}</p>
              </div>
              <div className="bg-rose-50 dark:bg-rose-950/40 p-3 rounded-xl border border-rose-200 dark:border-rose-800/60">
                <p className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase">Nilai Terendah</p>
                <p className="text-lg font-extrabold text-rose-800 dark:text-rose-200">{summaryStats.minNilai}</p>
              </div>
              <div className="bg-teal-50 dark:bg-teal-950/40 p-3 rounded-xl border border-teal-200 dark:border-teal-800/60">
                <p className="text-[10px] font-bold text-teal-700 dark:text-teal-300 uppercase">Siswa Tuntas</p>
                <p className="text-lg font-extrabold text-teal-800 dark:text-teal-200">{summaryStats.siswaTuntas}</p>
              </div>
              <div className="bg-purple-50 dark:bg-purple-950/40 p-3 rounded-xl border border-purple-200 dark:border-purple-800/60 col-span-2 sm:col-span-1">
                <p className="text-[10px] font-bold text-purple-700 dark:text-purple-300 uppercase">% Ketuntasan</p>
                <p className="text-lg font-extrabold text-purple-800 dark:text-purple-200">{summaryStats.persenTuntas}%</p>
              </div>
            </div>

            {/* Rekap Table Preview */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-200">
                <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3 text-center w-12">No</th>
                    <th className="p-3 w-28">NISN</th>
                    <th className="p-3">Nama Lengkap Siswa</th>

                    {rekapMode === "single" ? (
                      <th className="p-3 text-center w-24">Nilai</th>
                    ) : (
                      availableJenisForRekap.map((j) => (
                        <th key={j} className="p-3 text-center min-w-16">
                          {j}
                        </th>
                      ))
                    )}

                    {rekapMode === "ledger" && (
                      <th className="p-3 text-center w-24 bg-blue-50/50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300">
                        Rata-Rata
                      </th>
                    )}
                    <th className="p-3 text-center w-32">Predikat</th>
                    <th className="p-3 text-center w-28">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {studentRows.length === 0 ? (
                    <tr>
                      <td colSpan={rekapMode === "single" ? 6 : availableJenisForRekap.length + 5} className="p-8 text-center text-slate-400">
                        Belum ada siswa terdaftar di Kelas {rekapKelas}.
                      </td>
                    </tr>
                  ) : (
                    studentRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        <td className="p-3 text-center font-bold text-slate-500">{row.no}</td>
                        <td className="p-3 font-mono text-slate-500">{row.nisn || "-"}</td>
                        <td className="p-3 font-bold text-slate-800 dark:text-slate-100">{row.nama}</td>

                        {rekapMode === "single" ? (
                          <td className="p-3 text-center font-black text-sm text-slate-900 dark:text-white">
                            {row.singleScore !== "" ? row.singleScore : "-"}
                          </td>
                        ) : (
                          availableJenisForRekap.map((j) => (
                            <td key={j} className="p-3 text-center font-bold">
                              {row.scores[j] !== undefined && row.scores[j] !== "" ? row.scores[j] : "-"}
                            </td>
                          ))
                        )}

                        {rekapMode === "ledger" && (
                          <td className="p-3 text-center font-black text-sm text-blue-600 dark:text-blue-400 bg-blue-50/30 dark:bg-blue-950/20">
                            {row.averageScore !== "" ? row.averageScore : "-"}
                          </td>
                        )}

                        <td className="p-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                          {row.predikat}
                        </td>

                        <td className="p-3 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase inline-flex items-center space-x-1 ${
                              row.status === "Tuntas"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : row.status === "Belum Tuntas"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                : "text-slate-400"
                            }`}
                          >
                            {row.status === "Tuntas" && <CheckCircle className="w-3 h-3 mr-0.5" />}
                            {row.status === "Belum Tuntas" && <AlertCircle className="w-3 h-3 mr-0.5" />}
                            <span>{row.status}</span>
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal Cetak Rekap */}
          <CetakRekapNilaiModal
            isOpen={showPrintModal}
            onClose={() => setShowPrintModal(false)}
            config={config}
            currentUser={currentUser}
            kelas={rekapKelas}
            mapel={rekapMapel}
            jenisPenilaian={rekapJenis}
            rekapMode={rekapMode}
            semester={rekapSemester}
            tahunAjaran={rekapTahunAjaran}
            kkm={kkm}
            availableJenisList={availableJenisForRekap}
            studentRows={studentRows}
            summaryStats={summaryStats}
          />
        </div>
      )}

      {/* SUB-TAB: REKAP NILAI LEGER SEMUA MAPEL */}
      {activeSubTab === "leger_semua" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-5">
            {/* Header & Action Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-500" />
                  Rekap Nilai Leger Semua Mata Pelajaran
                </h2>
                <p className="text-xs text-slate-500">
                  Matriks kumpulan nilai komprehensif seluruh mata pelajaran per kelas, perhitungan total nilai, rata-rata, peringkat siswa, dan ketuntasan KKM.
                </p>
              </div>

              {/* Action Buttons: Cetak Leger & Unduh Excel */}
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={handleDownloadLegerExcel}
                  disabled={studentsInLegerClass.length === 0}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                  title="Unduh Rekap Leger Semua Mapel format Excel (.xlsx)"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Download Excel (.xlsx)</span>
                </button>

                <button
                  onClick={() => setShowLegerPrintModal(true)}
                  disabled={studentsInLegerClass.length === 0}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 active:scale-95 disabled:opacity-50 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                  title="Buka Pratinjau & Cetak Leger Resmi"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Leger Lengkap</span>
                </button>
              </div>
            </div>

            {/* Filter & Setup Controls */}
            <div className="bg-slate-50 dark:bg-slate-950/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                {/* Pilih Kelas */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Kelas Leger
                  </label>
                  <select
                    value={legerKelas}
                    onChange={(e) => setLegerKelas(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    {kelasOptions.map((k) => (
                      <option key={k} value={k}>
                        Kelas {k}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Semester */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Semester
                  </label>
                  <select
                    value={legerSemester}
                    onChange={(e) => setLegerSemester(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  >
                    <option value="Semester 1 (Ganjil)">Semester 1 (Ganjil)</option>
                    <option value="Semester 2 (Genap)">Semester 2 (Genap)</option>
                  </select>
                </div>

                {/* Tahun Ajaran */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Tahun Pelajaran
                  </label>
                  <input
                    type="text"
                    value={legerTahunAjaran}
                    onChange={(e) => setLegerTahunAjaran(e.target.value)}
                    placeholder="2025/2026"
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>

                {/* Mode Pengambilan Nilai */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">
                      Pilihan Nilai Mapel
                    </label>
                    {availableJenisForLeger.inputtedInClass.length > 0 && (
                      <span className="text-[9px] font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                        Tersinkron
                      </span>
                    )}
                  </div>
                  <select
                    value={legerNilaiMode}
                    onChange={(e) => setLegerNilaiMode(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none text-slate-800 dark:text-slate-100"
                  >
                    <option value="rata_rata">
                      ⭐ Rata-Rata Akhir Semua Asesmen (Otomatis Singkron)
                    </option>

                    {availableJenisForLeger.inputtedInClass.length > 0 && (
                      <optgroup label={`⚡ Asesmen Terinput di Kelas ${legerKelas} (${availableJenisForLeger.inputtedInClass.length} Jenis Asesmen)`}>
                        {availableJenisForLeger.inputtedInClass.map((item, idx) => (
                          <option key={`inputted-${item.jenis}-${idx}`} value={item.jenis}>
                            ✓ {item.jenis} ({item.count} nilai terisi)
                          </option>
                        ))}
                      </optgroup>
                    )}

                    {availableJenisForLeger.fromOtherClasses.length > 0 && (
                      <optgroup label="📋 Asesmen Terinput dari Kelas Lain">
                        {availableJenisForLeger.fromOtherClasses.map((j, idx) => (
                          <option key={`other-${j}-${idx}`} value={j}>
                            {j}
                          </option>
                        ))}
                      </optgroup>
                    )}

                    <optgroup label="📚 Pilihan Asesmen Standar / Lainnya">
                      {availableJenisForLeger.standardPresets.map((preset, idx) => (
                        <option key={`preset-${preset}-${idx}`} value={preset}>
                          {preset}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* KKM / KKTP */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Standar KKM / KKTP
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={legerKkm}
                    onChange={(e) => setLegerKkm(Number(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                </div>
              </div>

              {/* Search & Sort Row */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="relative w-full sm:w-72">
                  <input
                    type="text"
                    placeholder="Cari siswa di leger..."
                    value={legerSearch}
                    onChange={(e) => setLegerSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>

                <div className="flex items-center space-x-2 text-xs">
                  <span className="text-slate-500 font-bold text-[11px]">Urutkan:</span>
                  <div className="flex bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg">
                    <button
                      onClick={() => setLegerSortBy("ranking")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        legerSortBy === "ranking"
                          ? "bg-white dark:bg-slate-900 text-amber-600 shadow-xs"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      Peringkat
                    </button>
                    <button
                      onClick={() => setLegerSortBy("nama")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        legerSortBy === "nama"
                          ? "bg-white dark:bg-slate-900 text-amber-600 shadow-xs"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      Nama A-Z
                    </button>
                    <button
                      onClick={() => setLegerSortBy("no")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        legerSortBy === "no"
                          ? "bg-white dark:bg-slate-900 text-amber-600 shadow-xs"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      No Urut
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics Statistics Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400">Total Siswa Leger</span>
                <p className="text-xl font-black text-slate-800 dark:text-white mt-0.5">
                  {overallLegerStats.totalSiswa} <span className="text-xs font-normal text-slate-500">Siswa</span>
                </p>
              </div>

              <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400">Rata-Rata Kelas Leger</span>
                <p className="text-xl font-black text-slate-800 dark:text-white mt-0.5">
                  {overallLegerStats.avgKelas} <span className="text-xs font-normal text-slate-500">/ 100</span>
                </p>
              </div>

              <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">Ketuntasan Siswa</span>
                <p className="text-xl font-black text-slate-800 dark:text-white mt-0.5">
                  {overallLegerStats.persenTuntas}% <span className="text-xs font-normal text-slate-500">({overallLegerStats.siswaTuntas} Tuntas)</span>
                </p>
              </div>

              <div className="p-3 bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400">Peringkat 1 (Tertinggi)</span>
                <p className="text-xs font-black text-slate-800 dark:text-white truncate mt-1" title={overallLegerStats.highestStudent}>
                  {overallLegerStats.highestStudent}
                </p>
                <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300">
                  Total Nilai: {overallLegerStats.highestTotal}
                </span>
              </div>
            </div>

            {/* Active Assessment Indicator Ribbon */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-slate-500">Basis Nilai Ditampilkan:</span>
                <span className="font-extrabold px-2 py-0.5 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                  {legerNilaiMode === "rata_rata"
                    ? "⭐ Rata-Rata Akhir Semua Asesmen Terinput"
                    : `📌 Nilai Asesmen: ${legerNilaiMode}`}
                </span>
                {legerNilaiMode !== "rata_rata" && (
                  <span className="text-slate-400 text-[11px]">
                    (Nilai setiap kolom mapel diambil dari jenis asesmen &quot;{legerNilaiMode}&quot;)
                  </span>
                )}
              </div>

              {legerNilaiMode !== "rata_rata" && (
                <button
                  onClick={() => setLegerNilaiMode("rata_rata")}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Kembalikan ke Rata-Rata Akhir ↺
                </button>
              )}
            </div>

            {/* Leger Matrix Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-200">
                <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-700 text-center">
                  <tr>
                    <th className="p-2.5 w-10">No</th>
                    <th className="p-2.5 w-24">NISN</th>
                    <th className="p-2.5 text-left min-w-[150px]">Nama Lengkap Siswa</th>
                    <th className="p-2.5 w-8">L/P</th>
                    {mapelList.map((m) => (
                      <th
                        key={m.id}
                        className="p-2.5 min-w-[70px] max-w-[100px] text-center"
                        title={m.namaMapel}
                      >
                        <div className="truncate text-[10px]">{m.ringkasan || m.namaMapel.slice(0, 10)}</div>
                      </th>
                    ))}
                    <th className="p-2.5 w-16 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                      Total
                    </th>
                    <th className="p-2.5 w-16 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400">
                      Rata
                    </th>
                    <th className="p-2.5 w-14">Rank</th>
                    <th className="p-2.5 w-14">Predikat</th>
                    <th className="p-2.5 w-24">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {legerStudentRows.length === 0 ? (
                    <tr>
                      <td colSpan={mapelList.length + 9} className="p-8 text-center text-slate-400">
                        Tidak ada data siswa ditemukan di Kelas {legerKelas}.
                      </td>
                    </tr>
                  ) : (
                    legerStudentRows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors"
                      >
                        <td className="p-2.5 text-center font-semibold text-slate-500">{row.no}</td>
                        <td className="p-2.5 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {row.nisn || "-"}
                        </td>
                        <td className="p-2.5 font-bold text-slate-800 dark:text-slate-100">{row.nama}</td>
                        <td className="p-2.5 text-center text-slate-600 dark:text-slate-400">{row.jenisKelamin || "-"}</td>
                        {mapelList.map((m) => {
                          const score = row.scores[m.namaMapel] !== undefined ? row.scores[m.namaMapel] : row.scores[m.id];
                          const isUnderKkm = typeof score === "number" && score < legerKkm;
                          return (
                            <td
                              key={m.id}
                              className={`p-2.5 text-center font-semibold ${
                                isUnderKkm
                                  ? "text-red-600 dark:text-red-400 font-bold bg-red-50/40 dark:bg-red-950/20"
                                  : ""
                              }`}
                            >
                              {score !== "" && score !== undefined ? score : "-"}
                            </td>
                          );
                        })}
                        <td className="p-2.5 text-center font-black bg-amber-50/60 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400">
                          {row.totalNilai || "-"}
                        </td>
                        <td className="p-2.5 text-center font-black bg-blue-50/60 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400">
                          {row.rataRata || "-"}
                        </td>
                        <td className="p-2.5 text-center font-bold">
                          {row.ranking === 1 ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 font-black text-[11px] inline-flex items-center gap-0.5">
                              ⭐ 1
                            </span>
                          ) : row.ranking === 2 ? (
                            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200 font-bold text-[11px]">
                              2
                            </span>
                          ) : row.ranking === 3 ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 font-bold text-[11px]">
                              3
                            </span>
                          ) : (
                            <span className="text-slate-500 font-semibold">{row.ranking || "-"}</span>
                          )}
                        </td>
                        <td className="p-2.5 text-center font-bold">{row.predikat}</td>
                        <td className="p-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              row.status === "Tuntas"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : row.status === "Belum Tuntas"
                                ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                : "text-slate-400"
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

                {/* Footer Statistics */}
                <tfoot className="bg-slate-100 dark:bg-slate-900 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                  <tr>
                    <td colSpan={4} className="p-2.5 text-right uppercase text-[10px] text-slate-600 dark:text-slate-400">
                      Rata-Rata Kelas
                    </td>
                    {mapelList.map((m) => (
                      <td key={m.id} className="p-2 text-center font-black text-slate-800 dark:text-white">
                        {legerMapelStats.averages[m.namaMapel] !== undefined && legerMapelStats.averages[m.namaMapel] !== ""
                          ? legerMapelStats.averages[m.namaMapel]
                          : "-"}
                      </td>
                    ))}
                    <td colSpan={5}></td>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-slate-950/70 text-[10px]">
                    <td colSpan={4} className="p-1.5 text-right uppercase text-slate-500">
                      Nilai Tertinggi
                    </td>
                    {mapelList.map((m) => (
                      <td key={m.id} className="p-1 text-center font-bold text-emerald-600 dark:text-emerald-400">
                        {legerMapelStats.maxScores[m.namaMapel] !== undefined && legerMapelStats.maxScores[m.namaMapel] !== ""
                          ? legerMapelStats.maxScores[m.namaMapel]
                          : "-"}
                      </td>
                    ))}
                    <td colSpan={5}></td>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-slate-950/70 text-[10px]">
                    <td colSpan={4} className="p-1.5 text-right uppercase text-slate-500">
                      Nilai Terendah
                    </td>
                    {mapelList.map((m) => (
                      <td key={m.id} className="p-1 text-center font-bold text-red-600 dark:text-red-400">
                        {legerMapelStats.minScores[m.namaMapel] !== undefined && legerMapelStats.minScores[m.namaMapel] !== ""
                          ? legerMapelStats.minScores[m.namaMapel]
                          : "-"}
                      </td>
                    ))}
                    <td colSpan={5}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Modal Cetak Leger Semua Mapel */}
          <CetakLegerSemuaMapelModal
            isOpen={showLegerPrintModal}
            onClose={() => setShowLegerPrintModal(false)}
            config={config}
            currentUser={currentUser}
            kelas={legerKelas}
            semester={legerSemester}
            tahunAjaran={legerTahunAjaran}
            kkm={legerKkm}
            basisNilai={
              legerNilaiMode === "rata_rata"
                ? "Rata-Rata Akhir Semua Asesmen"
                : legerNilaiMode
            }
            mapelList={mapelList}
            studentRows={rawLegerStudentRows}
            mapelAverages={legerMapelStats.averages}
            mapelMax={legerMapelStats.maxScores}
            mapelMin={legerMapelStats.minScores}
            mapelTuntasCount={legerMapelStats.tuntasCounts}
          />
        </div>
      )}

      {/* SUB-TAB 3: RIWAYAT & EDIT DATA NILAI */}
      {activeSubTab === "riwayat" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-amber-500" />
              Riwayat & Manajemen Entri Nilai
            </h2>
            <p className="text-xs text-slate-500">
              Kelola, edit satuan, dan hapus rekaman data nilai siswa yang tersimpan di Firebase Firestore.
            </p>
          </div>

          {/* Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filter Kelas</label>
              <select
                value={riwayatKelasFilter}
                onChange={(e) => setRiwayatKelasFilter(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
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
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filter Mapel</label>
              <select
                value={riwayatMapelFilter}
                onChange={(e) => setRiwayatMapelFilter(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              >
                <option value="">Semua Mapel</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.namaMapel}>
                    {m.namaMapel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filter Jenis Penilaian</label>
              <input
                type="text"
                placeholder="UH / UTS / Tugas..."
                value={riwayatJenisFilter}
                onChange={(e) => setRiwayatJenisFilter(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cari Nama Siswa</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ketik nama..."
                  value={riwayatSearchFilter}
                  onChange={(e) => setRiwayatSearchFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>
          </div>

          {/* Interactive Table with Action Buttons: Edit, Simpan, Hapus */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-200">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3 text-center w-12">No</th>
                  <th className="p-3">Tanggal / Waktu</th>
                  <th className="p-3 text-center">Kelas</th>
                  <th className="p-3">Mata Pelajaran</th>
                  <th className="p-3">Jenis Penilaian</th>
                  <th className="p-3">Nama Siswa</th>
                  <th className="p-3">Penginput (Guru/Admin)</th>
                  <th className="p-3 text-center w-24">Nilai</th>
                  <th className="p-3 text-center w-32">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {filteredRiwayatList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      Tidak ada data nilai ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredRiwayatList.map((item, idx) => {
                    const isEditing = editingNilaiId === item.id;

                    if (isEditing && editNilaiData) {
                      return (
                        <tr key={item.id} className="bg-amber-50/70 dark:bg-amber-950/40">
                          <td className="p-3 text-center font-bold text-amber-600">{idx + 1}</td>
                          <td className="p-2">
                            <input
                              type="date"
                              value={editNilaiData.waktu || ""}
                              onChange={(e) => setEditNilaiData({ ...editNilaiData, waktu: e.target.value })}
                              className="px-2 py-1 text-xs font-bold border rounded bg-white dark:bg-slate-800 border-amber-400 outline-none w-32"
                            />
                          </td>
                          <td className="p-2 text-center">
                            <input
                              type="text"
                              value={editNilaiData.kelas}
                              onChange={(e) => setEditNilaiData({ ...editNilaiData, kelas: e.target.value })}
                              className="px-2 py-1 text-xs font-bold border rounded bg-white dark:bg-slate-800 border-amber-400 outline-none text-center w-20"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={editNilaiData.mapel}
                              onChange={(e) => setEditNilaiData({ ...editNilaiData, mapel: e.target.value })}
                              className="px-2 py-1 text-xs font-bold border rounded bg-white dark:bg-slate-800 border-amber-400 outline-none w-full"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={editNilaiData.jenis}
                              onChange={(e) => setEditNilaiData({ ...editNilaiData, jenis: e.target.value })}
                              className="px-2 py-1 text-xs font-bold border rounded bg-white dark:bg-slate-800 border-amber-400 outline-none w-full"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={editNilaiData.namaSiswa}
                              onChange={(e) => setEditNilaiData({ ...editNilaiData, namaSiswa: e.target.value })}
                              className="px-2 py-1 text-xs font-bold border rounded bg-white dark:bg-slate-800 border-amber-400 outline-none w-full"
                            />
                          </td>
                          <td className="p-2 text-xs text-slate-500">
                            {currentUser?.nama || item.namaGuru || "-"}
                          </td>
                          <td className="p-2 text-center">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={editNilaiData.nilai}
                              onChange={(e) =>
                                setEditNilaiData({
                                  ...editNilaiData,
                                  nilai: e.target.value === "" ? "" : Number(e.target.value),
                                })
                              }
                              className="px-2 py-1 text-xs font-black border rounded bg-white dark:bg-slate-800 border-amber-400 outline-none text-center w-20 text-amber-600"
                            />
                          </td>
                          <td className="p-2 text-center">
                            <div className="flex items-center justify-center space-x-1">
                              <button
                                onClick={() => handleSaveEditedNilai(item.id)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg text-xs font-bold flex items-center space-x-1 shadow-xs cursor-pointer"
                                title="Simpan Perubahan"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>Simpan</span>
                              </button>
                              <button
                                onClick={() => {
                                  setEditingNilaiId(null);
                                  setEditNilaiData(null);
                                }}
                                className="bg-slate-300 hover:bg-slate-400 text-slate-800 dark:bg-slate-700 dark:text-slate-200 px-2 py-1 rounded-lg text-xs font-bold cursor-pointer"
                                title="Batal"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        <td className="p-3 text-center font-semibold text-slate-500">{idx + 1}</td>
                        <td className="p-3 font-semibold whitespace-nowrap">{item.waktu || "-"}</td>
                        <td className="p-3 text-center font-bold">
                          <span className="bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-md">{item.kelas}</span>
                        </td>
                        <td className="p-3 font-bold text-slate-800 dark:text-slate-100">{item.mapel}</td>
                        <td className="p-3 font-semibold text-amber-700 dark:text-amber-400">{item.jenis}</td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-slate-100">{item.namaSiswa}</td>
                        <td className="p-3 text-[11px] text-slate-600 dark:text-slate-300">
                          <span className="font-semibold">{item.namaGuru || "-"}</span>
                          {item.recordedByRole && (
                            <span className={`ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              item.recordedByRole === "admin"
                                ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                                : "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                            }`}>
                              {item.recordedByRole}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center font-black text-sm text-blue-600 dark:text-blue-400">
                          {item.nilai !== "" && item.nilai !== undefined ? item.nilai : "-"}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <button
                              onClick={() => handleStartEditNilai(item)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                              title="Edit Data"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteNilai(item.id)}
                              className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                              title="Hapus Data"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
