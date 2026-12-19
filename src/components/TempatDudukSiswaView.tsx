import React, { useState, useMemo, useEffect } from "react";
import {
  Armchair,
  Users,
  Save,
  Shuffle,
  ArrowDownAZ,
  ArrowLeftRight,
  RotateCcw,
  Printer,
  FileSpreadsheet,
  Search,
  Lock,
  Eye,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  X,
  ArrowLeft,
  Monitor,
  SlidersHorizontal
} from "lucide-react";
import {
  Siswa,
  UserAccount,
  Pengaturan,
  PengaturanKelas,
  DenahTempatDuduk
} from "../types";
import { saveDocument, COLLECTIONS } from "../lib/firebase";
import { notifySimpanSuccess, notifySimpanError, notifyUnduhSuccess, notifyUnduhError } from "../lib/swal";
import { printHtmlDocument } from "../lib/docExportHelper";
import {
  createExcelWorkbook,
  saveExcelJSWorkbook,
  makeThinBorder,
  setupSheetPrint
} from "../lib/excelHelper";

interface TempatDudukSiswaViewProps {
  siswaList: Siswa[];
  availableKelasList: string[];
  assignedKelas?: string[];
  pengaturanKelasList: PengaturanKelas[];
  denahList: DenahTempatDuduk[];
  currentUser?: UserAccount | null;
  config: Pengaturan;
  onBackToPortal?: () => void;
}

const getDenahDocId = (kelasName: string) =>
  `denah_${kelasName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")}`;

const isFemaleGender = (jk?: string) => {
  const val = (jk || "").toLowerCase().trim();
  return val === "perempuan" || val === "p" || val === "wanita" || val === "female" || val === "f";
};

const getGenderCode = (jk?: string): "L" | "P" => (isFemaleGender(jk) ? "P" : "L");

const escapeHtml = (str: string) =>
  String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const TempatDudukSiswaView: React.FC<TempatDudukSiswaViewProps> = ({
  siswaList,
  availableKelasList,
  assignedKelas = [],
  pengaturanKelasList,
  denahList,
  currentUser,
  config,
  onBackToPortal
}) => {
  const role = currentUser?.role || "guru";
  const isAdmin = role === "admin";
  const isGuru = role === "guru";
  const isSiswa = role === "wali_murid";
  const canEdit = isAdmin || isGuru;

  // Match student record if logged in as siswa / wali_murid
  const currentSiswaAccount = useMemo(() => {
    if (!isSiswa || !currentUser) return null;
    return (
      siswaList.find((s) => {
        if (currentUser.studentId && s.id === currentUser.studentId) return true;
        if (currentUser.studentNisn && s.nisn && s.nisn.trim() === currentUser.studentNisn.trim()) return true;
        if (
          currentUser.studentNama &&
          s.nama &&
          s.nama.toLowerCase().trim() === currentUser.studentNama.toLowerCase().trim()
        )
          return true;
        if (currentUser.username && s.nisn && s.nisn.trim() === currentUser.username.trim()) return true;
        if (
          currentUser.username &&
          s.nama &&
          s.nama.toLowerCase().trim() === currentUser.username.toLowerCase().trim()
        )
          return true;
        return false;
      }) || null
    );
  }, [isSiswa, currentUser, siswaList]);

  // Strict role-based class list
  const allowedKelasList = useMemo(() => {
    if (isAdmin) {
      const set = new Set<string>(availableKelasList);
      pengaturanKelasList.forEach((p) => {
        if (!p.isDeleted && p.namaKelas) set.add(p.namaKelas);
      });
      siswaList.forEach((s) => {
        if (s.kelas) set.add(s.kelas);
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
    }

    if (isGuru) {
      const guruSet = new Set<string>(
        assignedKelas.length > 0 ? assignedKelas : currentUser?.assignedKelas || []
      );
      return Array.from(guruSet).sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
    }

    // Siswa / wali_murid: ONLY their own class
    const studentClass =
      currentSiswaAccount?.kelas ||
      currentUser?.studentKelas ||
      currentUser?.assignedKelas?.[0] ||
      "";
    return studentClass ? [studentClass] : [];
  }, [
    isAdmin,
    isGuru,
    availableKelasList,
    pengaturanKelasList,
    siswaList,
    assignedKelas,
    currentUser,
    currentSiswaAccount
  ]);

  const [selectedKelas, setSelectedKelas] = useState<string>(() => allowedKelasList[0] || "");

  // Keep selectedKelas synchronized with allowedKelasList
  useEffect(() => {
    if (allowedKelasList.length === 0) {
      setSelectedKelas("");
    } else if (!selectedKelas || !allowedKelasList.includes(selectedKelas)) {
      setSelectedKelas(allowedKelasList[0]);
    }
  }, [allowedKelasList, selectedKelas]);

  // Class students sorted by name
  const classStudents = useMemo(() => {
    if (!selectedKelas) return [];
    return siswaList
      .filter((s) => s.kelas === selectedKelas)
      .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  }, [siswaList, selectedKelas]);

  const studentById = useMemo(() => {
    const map = new Map<string, Siswa>();
    classStudents.forEach((s) => map.set(s.id, s));
    return map;
  }, [classStudents]);

  // Homeroom teacher & class metadata
  const kelasMeta = useMemo(() => {
    return pengaturanKelasList.find((p) => !p.isDeleted && p.namaKelas === selectedKelas) || null;
  }, [pengaturanKelasList, selectedKelas]);

  // Saved denah from Firestore
  const savedDenah = useMemo(() => {
    if (!selectedKelas) return null;
    const expectedId = getDenahDocId(selectedKelas);
    return (
      denahList.find(
        (d) =>
          d.id === expectedId ||
          (d.kelas || "").trim().toLowerCase() === selectedKelas.trim().toLowerCase()
      ) || null
    );
  }, [denahList, selectedKelas]);

  // Local editable draft state
  const [rows, setRows] = useState<number>(4);
  const [cols, setCols] = useState<number>(4);
  const [seatMode, setSeatMode] = useState<"single" | "pair">("pair");
  const [teacherDeskPos, setTeacherDeskPos] = useState<"kiri" | "tengah" | "kanan">("kiri");
  const [seats, setSeats] = useState<Record<string, string>>({});
  const [rotasiLabel, setRotasiLabel] = useState<string>("");
  const [catatan, setCatatan] = useState<string>("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Interactive editing state
  const [swapMode, setSwapMode] = useState(false);
  const [swapFirstKey, setSwapFirstKey] = useState<string | null>(null);
  const [pickerSeatKey, setPickerSeatKey] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [rosterSearch, setRosterSearch] = useState("");
  const [selectedUnassignedId, setSelectedUnassignedId] = useState<string | null>(null);

  // Sync draft state whenever selectedKelas or savedDenah changes (if no local edits pending or class changed)
  useEffect(() => {
    setSwapMode(false);
    setSwapFirstKey(null);
    setPickerSeatKey(null);
    setSelectedUnassignedId(null);

    if (savedDenah) {
      setRows(Math.min(8, Math.max(2, savedDenah.rows || 4)));
      setCols(Math.min(6, Math.max(2, savedDenah.cols || 4)));
      setSeatMode(savedDenah.seatMode === "single" ? "single" : "pair");
      setTeacherDeskPos(savedDenah.teacherDeskPos || "kiri");
      // Filter out student IDs that no longer exist in this class
      const validIds = new Set(classStudents.map((s) => s.id));
      const cleanSeats: Record<string, string> = {};
      Object.entries(savedDenah.seats || {}).forEach(([key, sid]) => {
        if (typeof sid === "string" && sid && validIds.has(sid)) {
          cleanSeats[key] = sid;
        }
      });
      setSeats(cleanSeats);
      setRotasiLabel(savedDenah.rotasiLabel || "");
      setCatatan(savedDenah.catatan || "");
      setHasUnsavedChanges(false);
    } else {
      const defaultCols = 4;
      const defaultMode: "single" | "pair" = "pair";
      const seatsPerRow = defaultCols * 2;
      const neededRows = Math.max(4, Math.min(8, Math.ceil(Math.max(1, classStudents.length) / seatsPerRow)));
      setRows(neededRows);
      setCols(defaultCols);
      setSeatMode(defaultMode);
      setTeacherDeskPos("kiri");
      setSeats({});
      setRotasiLabel("");
      setCatatan("");
      setHasUnsavedChanges(false);
    }
  }, [selectedKelas, savedDenah?.id, savedDenah?.updatedAt]);

  // All valid seat keys in current grid order (front row 0 -> back row N-1)
  const orderedSeatKeys = useMemo(() => {
    const keys: string[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (seatMode === "pair") {
          keys.push(`${r}-${c}-L`);
          keys.push(`${r}-${c}-R`);
        } else {
          keys.push(`${r}-${c}`);
        }
      }
    }
    return keys;
  }, [rows, cols, seatMode]);

  // Reverse map: siswaId -> seatKey (within active orderedSeatKeys)
  const studentSeatMap = useMemo(() => {
    const activeKeySet = new Set(orderedSeatKeys);
    const map = new Map<string, string>();
    Object.entries(seats).forEach(([key, sid]) => {
      if (activeKeySet.has(key) && typeof sid === "string" && sid && studentById.has(sid)) {
        map.set(sid, key);
      }
    });
    return map;
  }, [seats, orderedSeatKeys, studentById]);

  const unassignedStudents = useMemo(() => {
    return classStudents.filter((s) => !studentSeatMap.has(s.id));
  }, [classStudents, studentSeatMap]);

  const filteredUnassigned = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return unassignedStudents;
    return unassignedStudents.filter(
      (s) => s.nama.toLowerCase().includes(q) || (s.nisn || "").toLowerCase().includes(q)
    );
  }, [unassignedStudents, rosterSearch]);

  const filteredPickerStudents = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const list = q
      ? classStudents.filter(
          (s) => s.nama.toLowerCase().includes(q) || (s.nisn || "").toLowerCase().includes(q)
        )
      : classStudents;
    // Sort unassigned first so picking empty students is effortless
    return [...list].sort((a, b) => {
      const aAssigned = studentSeatMap.has(a.id) ? 1 : 0;
      const bAssigned = studentSeatMap.has(b.id) ? 1 : 0;
      if (aAssigned !== bAssigned) return aAssigned - bAssigned;
      return a.nama.localeCompare(b.nama, "id", { sensitivity: "base" });
    });
  }, [classStudents, pickerSearch, studentSeatMap]);

  const maleCount = useMemo(
    () => classStudents.filter((s) => !isFemaleGender(s.jenisKelamin)).length,
    [classStudents]
  );
  const femaleCount = classStudents.length - maleCount;
  const occupiedCount = studentSeatMap.size;
  const totalCapacity = orderedSeatKeys.length;

  // Check if a student matches logged-in student account
  const isLoggedInStudentSeat = (siswa: Siswa | undefined) => {
    if (!isSiswa || !siswa) return false;
    if (currentSiswaAccount && siswa.id === currentSiswaAccount.id) return true;
    if (currentUser?.studentId && siswa.id === currentUser.studentId) return true;
    if (currentUser?.studentNisn && siswa.nisn && siswa.nisn.trim() === currentUser.studentNisn.trim())
      return true;
    if (
      currentUser?.studentNama &&
      siswa.nama.toLowerCase().trim() === currentUser.studentNama.toLowerCase().trim()
    )
      return true;
    return false;
  };

  // Format human-readable seat label e.g. "Baris 1 • Meja 2 (Kiri)"
  const formatSeatLabel = (key: string) => {
    const parts = key.split("-");
    const r = Number(parts[0]) + 1;
    const c = Number(parts[1]) + 1;
    const side = parts[2] === "L" ? " (Kiri)" : parts[2] === "R" ? " (Kanan)" : "";
    return `Baris ${r}, Meja ${c}${side}`;
  };

  // Assign a student to a specific seat (removing them from any previous seat to avoid duplicates)
  const assignStudentToSeat = (seatKey: string, siswaId: string | null) => {
    if (!canEdit) return;
    setSeats((prev) => {
      const next: Record<string, string> = {};
      Object.entries(prev).forEach(([k, v]) => {
        if (k === seatKey) return;
        if (siswaId && v === siswaId) return;
        if (typeof v === "string" && v) {
          next[k] = v;
        }
      });
      if (siswaId) {
        next[seatKey] = siswaId;
      }
      return next;
    });
    setHasUnsavedChanges(true);
    setSelectedUnassignedId(null);
    setPickerSeatKey(null);
    setPickerSearch("");
  };

  // Handle clicking any seat cell
  const handleSeatClick = (seatKey: string) => {
    if (!canEdit) return;

    // Quick-assign from roster selection
    if (selectedUnassignedId) {
      assignStudentToSeat(seatKey, selectedUnassignedId);
      return;
    }

    // Swap mode: pick 2 seats to swap
    if (swapMode) {
      if (!swapFirstKey) {
        setSwapFirstKey(seatKey);
        return;
      }
      if (swapFirstKey === seatKey) {
        setSwapFirstKey(null);
        return;
      }
      setSeats((prev) => {
        const next = { ...prev };
        const firstVal = next[swapFirstKey];
        const secondVal = next[seatKey];
        if (secondVal) next[swapFirstKey] = secondVal;
        else delete next[swapFirstKey];
        if (firstVal) next[seatKey] = firstVal;
        else delete next[seatKey];
        return next;
      });
      setSwapFirstKey(null);
      setHasUnsavedChanges(true);
      return;
    }

    // Normal mode: open student picker modal for this seat
    setPickerSearch("");
    setPickerSeatKey(seatKey);
  };

  // Quick change seatMode (migrate existing seats cleanly if possible)
  const handleChangeSeatMode = (newMode: "single" | "pair") => {
    if (!canEdit || newMode === seatMode) return;
    const assignedOrdered = orderedSeatKeys
      .map((k) => seats[k])
      .filter((sid): sid is string => Boolean(sid && studentById.has(sid)));

    const nextCols = newMode === "single" ? Math.max(cols, 5) : Math.min(cols, 4);
    const nextSeatsPerRow = newMode === "pair" ? nextCols * 2 : nextCols;
    const nextRows = Math.max(rows, Math.min(8, Math.ceil(Math.max(classStudents.length, assignedOrdered.length) / nextSeatsPerRow) || 4));

    const nextKeys: string[] = [];
    for (let r = 0; r < nextRows; r++) {
      for (let c = 0; c < nextCols; c++) {
        if (newMode === "pair") {
          nextKeys.push(`${r}-${c}-L`, `${r}-${c}-R`);
        } else {
          nextKeys.push(`${r}-${c}`);
        }
      }
    }

    const migrated: Record<string, string> = {};
    assignedOrdered.forEach((sid, idx) => {
      if (idx < nextKeys.length) {
        migrated[nextKeys[idx]] = sid;
      }
    });

    setSeatMode(newMode);
    setCols(nextCols);
    setRows(nextRows);
    setSeats(migrated);
    setHasUnsavedChanges(true);
  };

  // Auto-fill: Alphabetical order
  const handleAutoFillAbjad = () => {
    if (!canEdit || classStudents.length === 0) return;
    const seatsPerRow = cols * (seatMode === "pair" ? 2 : 1);
    const neededRows = Math.min(8, Math.max(rows, Math.ceil(classStudents.length / seatsPerRow)));
    const targetKeys: string[] = [];
    for (let r = 0; r < neededRows; r++) {
      for (let c = 0; c < cols; c++) {
        if (seatMode === "pair") {
          targetKeys.push(`${r}-${c}-L`, `${r}-${c}-R`);
        } else {
          targetKeys.push(`${r}-${c}`);
        }
      }
    }
    const nextSeats: Record<string, string> = {};
    classStudents.forEach((s, idx) => {
      if (idx < targetKeys.length) {
        nextSeats[targetKeys[idx]] = s.id;
      }
    });
    if (neededRows !== rows) setRows(neededRows);
    setSeats(nextSeats);
    setHasUnsavedChanges(true);
  };

  // Auto-fill: Shuffle / Rolling Tempat Duduk
  const handleShuffleSeats = () => {
    if (!canEdit || classStudents.length === 0) return;
    const shuffled = [...classStudents];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const seatsPerRow = cols * (seatMode === "pair" ? 2 : 1);
    const neededRows = Math.min(8, Math.max(rows, Math.ceil(shuffled.length / seatsPerRow)));
    const targetKeys: string[] = [];
    for (let r = 0; r < neededRows; r++) {
      for (let c = 0; c < cols; c++) {
        if (seatMode === "pair") {
          targetKeys.push(`${r}-${c}-L`, `${r}-${c}-R`);
        } else {
          targetKeys.push(`${r}-${c}`);
        }
      }
    }
    const nextSeats: Record<string, string> = {};
    shuffled.forEach((s, idx) => {
      if (idx < targetKeys.length) {
        nextSeats[targetKeys[idx]] = s.id;
      }
    });
    if (neededRows !== rows) setRows(neededRows);
    setSeats(nextSeats);
    setHasUnsavedChanges(true);
  };

  // Auto-fill: Alternating L / P
  const handleAlternatingGender = () => {
    if (!canEdit || classStudents.length === 0) return;
    const boys = classStudents.filter((s) => !isFemaleGender(s.jenisKelamin));
    const girls = classStudents.filter((s) => isFemaleGender(s.jenisKelamin));
    const mixed: Siswa[] = [];
    const maxLen = Math.max(boys.length, girls.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < boys.length) mixed.push(boys[i]);
      if (i < girls.length) mixed.push(girls[i]);
    }
    const seatsPerRow = cols * (seatMode === "pair" ? 2 : 1);
    const neededRows = Math.min(8, Math.max(rows, Math.ceil(mixed.length / seatsPerRow)));
    const targetKeys: string[] = [];
    for (let r = 0; r < neededRows; r++) {
      for (let c = 0; c < cols; c++) {
        if (seatMode === "pair") {
          targetKeys.push(`${r}-${c}-L`, `${r}-${c}-R`);
        } else {
          targetKeys.push(`${r}-${c}`);
        }
      }
    }
    const nextSeats: Record<string, string> = {};
    mixed.forEach((s, idx) => {
      if (idx < targetKeys.length) {
        nextSeats[targetKeys[idx]] = s.id;
      }
    });
    if (neededRows !== rows) setRows(neededRows);
    setSeats(nextSeats);
    setHasUnsavedChanges(true);
  };

  const handleClearSeats = () => {
    if (!canEdit) return;
    setSeats({});
    setHasUnsavedChanges(true);
  };

  // Save to Firestore
  const handleSaveDenah = async () => {
    if (!canEdit || !selectedKelas) return;
    setIsSaving(true);
    try {
      const docId = getDenahDocId(selectedKelas);
      const activeKeySet = new Set(orderedSeatKeys);
      const filteredSeats: Record<string, string> = {};
      Object.entries(seats).forEach(([k, v]) => {
        if (activeKeySet.has(k) && typeof v === "string" && v && studentById.has(v)) {
          filteredSeats[k] = v;
        }
      });

      const payload: DenahTempatDuduk = {
        id: docId,
        kelas: selectedKelas,
        rows,
        cols,
        seatMode,
        teacherDeskPos,
        seats: filteredSeats,
        rotasiLabel: rotasiLabel.trim(),
        catatan: catatan.trim(),
        updatedBy: currentUser?.nama || config.Nama_Guru || "Admin",
        updatedAt: Date.now()
      };

      await saveDocument(COLLECTIONS.DENAH_TEMPAT_DUDUK, docId, payload);
      setHasUnsavedChanges(false);
      notifySimpanSuccess(`Denah tempat duduk Kelas ${selectedKelas} berhasil disimpan.`);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal menyimpan denah tempat duduk.");
    } finally {
      setIsSaving(false);
    }
  };

  // Printable Titimangsa helper
  const getTitimangsaStr = () => {
    const tempat = config.Titimangsa_Tempat || config.Tempat_Tanda_Tangan || "Sinarancang";
    if (config.Titimangsa_Opsi === "manual" && config.Titimangsa_Tanggal_Manual) {
      return `${tempat}, ${config.Titimangsa_Tanggal_Manual}`;
    }
    const now = new Date();
    const formatted = now.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    return `${tempat}, ${formatted}`;
  };

  // Print PDF / HTML
  const handlePrintPdf = () => {
    if (!selectedKelas) return;
    const waliName = kelasMeta?.waliKelasNama || config.Nama_Guru || "Wali Kelas";
    const schoolName = (config.Nama_Sekolah || "SDN 1 SINARANCANG").toUpperCase();

    const teacherDeskHtml = `
      <table style="width:100%; border:none; margin-bottom:10px;" class="signature-table">
        <tr>
          <td style="width:33%; text-align:left; border:none; vertical-align:middle;">
            ${
              teacherDeskPos === "kiri"
                ? `<div style="display:inline-block; border:1.5px solid #1e3a8a; background:#eff6ff; padding:6px 14px; border-radius:6px; font-weight:700; font-size:9pt; color:#1e3a8a;">MEJA GURU<br/><span style="font-weight:400; font-size:8pt; color:#334155;">${escapeHtml(waliName)}</span></div>`
                : ""
            }
          </td>
          <td style="width:34%; text-align:center; border:none; vertical-align:middle;">
            <div style="border:2px solid #0f172a; background:#f8fafc; padding:6px 12px; font-weight:800; font-size:9.5pt; letter-spacing:1px; margin-bottom:6px;">PAPAN TULIS (DEPAN KELAS)</div>
            ${
              teacherDeskPos === "tengah"
                ? `<div style="display:inline-block; border:1.5px solid #1e3a8a; background:#eff6ff; padding:5px 14px; border-radius:6px; font-weight:700; font-size:9pt; color:#1e3a8a;">MEJA GURU (${escapeHtml(waliName)})</div>`
                : ""
            }
          </td>
          <td style="width:33%; text-align:right; border:none; vertical-align:middle;">
            ${
              teacherDeskPos === "kanan"
                ? `<div style="display:inline-block; border:1.5px solid #1e3a8a; background:#eff6ff; padding:6px 14px; border-radius:6px; font-weight:700; font-size:9pt; color:#1e3a8a;">MEJA GURU<br/><span style="font-weight:400; font-size:8pt; color:#334155;">${escapeHtml(waliName)}</span></div>`
                : ""
            }
          </td>
        </tr>
      </table>
    `;

    let gridRowsHtml = "";
    for (let r = 0; r < rows; r++) {
      let cellsHtml = `<td style="width:52px; background:#f1f5f9; font-weight:700; text-align:center; vertical-align:middle; font-size:8pt;">Baris ${r + 1}</td>`;
      for (let c = 0; c < cols; c++) {
        const deskNum = r * cols + c + 1;
        if (seatMode === "pair") {
          const sL = studentById.get(seats[`${r}-${c}-L`] || "");
          const sR = studentById.get(seats[`${r}-${c}-R`] || "");
          cellsHtml += `
            <td style="padding:4px; vertical-align:top; background:#ffffff;">
              <div style="font-size:7pt; color:#64748b; font-weight:700; text-align:center; border-bottom:1px dashed #cbd5e1; margin-bottom:4px; padding-bottom:2px;">Meja ${deskNum}</div>
              <table style="width:100%; border:none; margin:0;" class="signature-table">
                <tr>
                  <td style="width:50%; border:1px solid #cbd5e1; padding:4px; text-align:center; background:${sL ? (isFemaleGender(sL.jenisKelamin) ? "#fdf2f8" : "#f0f9ff") : "#f8fafc"}; font-size:8pt;">
                    ${
                      sL
                        ? `<strong>${escapeHtml(sL.nama)}</strong><br/><span style="font-size:7pt; color:#475569;">(${getGenderCode(sL.jenisKelamin)})</span>`
                        : `<span style="color:#94a3b8; font-style:italic;">Kosong</span>`
                    }
                  </td>
                  <td style="width:50%; border:1px solid #cbd5e1; padding:4px; text-align:center; background:${sR ? (isFemaleGender(sR.jenisKelamin) ? "#fdf2f8" : "#f0f9ff") : "#f8fafc"}; font-size:8pt;">
                    ${
                      sR
                        ? `<strong>${escapeHtml(sR.nama)}</strong><br/><span style="font-size:7pt; color:#475569;">(${getGenderCode(sR.jenisKelamin)})</span>`
                        : `<span style="color:#94a3b8; font-style:italic;">Kosong</span>`
                    }
                  </td>
                </tr>
              </table>
            </td>
          `;
        } else {
          const s = studentById.get(seats[`${r}-${c}`] || "");
          cellsHtml += `
            <td style="padding:6px; text-align:center; vertical-align:middle; background:${s ? (isFemaleGender(s.jenisKelamin) ? "#fdf2f8" : "#f0f9ff") : "#f8fafc"};">
              <div style="font-size:7pt; color:#64748b; margin-bottom:3px;">Meja ${deskNum}</div>
              ${
                s
                  ? `<strong style="font-size:8.5pt;">${escapeHtml(s.nama)}</strong><br/><span style="font-size:7.5pt; color:#475569;">(${getGenderCode(s.jenisKelamin)}) ${s.nisn ? `• ${escapeHtml(s.nisn)}` : ""}</span>`
                  : `<span style="color:#94a3b8; font-style:italic; font-size:8pt;">Kosong</span>`
              }
            </td>
          `;
        }
      }
      gridRowsHtml += `<tr>${cellsHtml}</tr>`;
    }

    const html = `
      <div style="text-align:center; border-bottom:2px solid #0f172a; padding-bottom:8px; margin-bottom:12px;">
        <div style="font-size:10pt; font-weight:700; color:#334155;">${escapeHtml(config.Pemerintah || "PEMERINTAH KABUPATEN")}</div>
        <div style="font-size:13pt; font-weight:800; color:#0f172a;">${escapeHtml(schoolName)}</div>
        <div style="font-size:11pt; font-weight:800; color:#1e3a8a; margin-top:4px;">DENAH TEMPAT DUDUK SISWA KELAS ${escapeHtml(selectedKelas)}</div>
        <div style="font-size:8.5pt; color:#475569; margin-top:2px;">
          Jumlah Siswa: ${classStudents.length} (L: ${maleCount}, P: ${femaleCount}) &bull; Terisi: ${occupiedCount}/${totalCapacity} Kursi
          ${rotasiLabel ? ` &bull; Periode: ${escapeHtml(rotasiLabel)}` : ""}
        </div>
      </div>

      ${teacherDeskHtml}

      <table>
        <tbody>
          ${gridRowsHtml}
        </tbody>
      </table>

      ${
        catatan
          ? `<p style="font-size:8.5pt; margin-top:6px;"><strong>Catatan Kelas:</strong> ${escapeHtml(catatan)}</p>`
          : ""
      }

      <table style="width:100%; border:none; margin-top:16px;" class="signature-table">
        <tr>
          <td style="width:50%; text-align:center; border:none;">
            Mengetahui,<br/>Kepala Sekolah<br/><br/><br/><br/>
            <strong><u>${escapeHtml(config.Nama_Kepsek || "Kepala Sekolah")}</u></strong><br/>
            NIP. ${escapeHtml(config.NIP_Kepsek || "-")}
          </td>
          <td style="width:50%; text-align:center; border:none;">
            ${escapeHtml(getTitimangsaStr())}<br/>Wali Kelas ${escapeHtml(selectedKelas)}<br/><br/><br/><br/>
            <strong><u>${escapeHtml(waliName)}</u></strong><br/>
            NIP. ${escapeHtml(config.NIP_Guru || "-")}
          </td>
        </tr>
      </table>
    `;

    printHtmlDocument(html, `Denah Tempat Duduk Kelas ${selectedKelas}`, "landscape");
  };

  // Export Excel (.xlsx) with visual grid + student seat roster
  const handleExportExcel = async () => {
    if (!selectedKelas) return;
    try {
      const wb = createExcelWorkbook();
      const ws = wb.addWorksheet(`Denah_${selectedKelas.replace(/[^a-zA-Z0-9]/g, "_")}`.slice(0, 31));

      const gridColsCount = seatMode === "pair" ? cols * 2 + 1 : cols + 1;
      const waliName = kelasMeta?.waliKelasNama || config.Nama_Guru || "Wali Kelas";

      // Title
      ws.mergeCells(1, 1, 1, gridColsCount);
      ws.getCell(1, 1).value = `DENAH TEMPAT DUDUK SISWA KELAS ${selectedKelas.toUpperCase()}`;
      ws.getCell(1, 1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF0F172A" } };
      ws.getCell(1, 1).alignment = { horizontal: "center", vertical: "middle" };
      ws.getRow(1).height = 22;

      ws.mergeCells(2, 1, 2, gridColsCount);
      ws.getCell(2, 1).value = `${(config.Nama_Sekolah || "SDN 1 SINARANCANG").toUpperCase()} • Wali Kelas: ${waliName}${rotasiLabel ? ` • ${rotasiLabel}` : ""}`;
      ws.getCell(2, 1).font = { name: "Arial", size: 9.5, italic: true, color: { argb: "FF334155" } };
      ws.getCell(2, 1).alignment = { horizontal: "center", vertical: "middle" };
      ws.getRow(2).height = 18;

      // Whiteboard banner
      ws.mergeCells(4, 2, 4, gridColsCount);
      ws.getCell(4, 2).value = `PAPAN TULIS (DEPAN KELAS) — MEJA GURU DI ${teacherDeskPos.toUpperCase()}`;
      ws.getCell(4, 2).font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
      ws.getCell(4, 2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
      ws.getCell(4, 2).alignment = { horizontal: "center", vertical: "middle" };
      ws.getCell(4, 2).border = makeThinBorder("FF0F172A");
      ws.getRow(4).height = 22;

      let currRow = 6;

      // Column headers for desks
      const hdrRow = ws.getRow(currRow);
      hdrRow.height = 22;
      hdrRow.getCell(1).value = "Baris";
      hdrRow.getCell(1).font = { name: "Arial", size: 9, bold: true, color: { argb: "FFFFFFFF" } };
      hdrRow.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF334155" } };
      hdrRow.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
      hdrRow.getCell(1).border = makeThinBorder("FF0F172A");

      for (let c = 0; c < cols; c++) {
        if (seatMode === "pair") {
          const cStart = 2 + c * 2;
          ws.mergeCells(currRow, cStart, currRow, cStart + 1);
          const cell = hdrRow.getCell(cStart);
          cell.value = `Kolom Meja ${c + 1} (Kiri | Kanan)`;
          cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FFFFFFFF" } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
          cell.alignment = { horizontal: "center", vertical: "middle" };
          cell.border = makeThinBorder("FF0F172A");
          hdrRow.getCell(cStart + 1).border = makeThinBorder("FF0F172A");
        } else {
          const cell = hdrRow.getCell(2 + c);
          cell.value = `Kolom Meja ${c + 1}`;
          cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FFFFFFFF" } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
          cell.alignment = { horizontal: "center", vertical: "middle" };
          cell.border = makeThinBorder("FF0F172A");
        }
      }
      currRow++;

      // Desk grid rows
      for (let r = 0; r < rows; r++) {
        const row = ws.getRow(currRow);
        row.height = 34;
        const labelCell = row.getCell(1);
        labelCell.value = `Baris ${r + 1}`;
        labelCell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF0F172A" } };
        labelCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
        labelCell.alignment = { horizontal: "center", vertical: "middle" };
        labelCell.border = makeThinBorder("FF334155");

        for (let c = 0; c < cols; c++) {
          if (seatMode === "pair") {
            const sL = studentById.get(seats[`${r}-${c}-L`] || "");
            const sR = studentById.get(seats[`${r}-${c}-R`] || "");
            const pairs = [
              { colIdx: 2 + c * 2, s: sL },
              { colIdx: 2 + c * 2 + 1, s: sR }
            ];
            pairs.forEach(({ colIdx, s }) => {
              const cell = row.getCell(colIdx);
              cell.value = s ? `${s.nama} (${getGenderCode(s.jenisKelamin)})` : "(Kosong)";
              cell.font = {
                name: "Arial",
                size: 8.5,
                bold: Boolean(s),
                italic: !s,
                color: { argb: s ? "FF0F172A" : "FF94A3B8" }
              };
              cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: {
                  argb: s ? (isFemaleGender(s.jenisKelamin) ? "FFFDF2F8" : "FFF0F9FF") : "FFF8FAFC"
                }
              };
              cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
              cell.border = makeThinBorder("FF334155");
            });
          } else {
            const s = studentById.get(seats[`${r}-${c}`] || "");
            const cell = row.getCell(2 + c);
            cell.value = s ? `${s.nama} (${getGenderCode(s.jenisKelamin)})` : "(Kosong)";
            cell.font = {
              name: "Arial",
              size: 9,
              bold: Boolean(s),
              italic: !s,
              color: { argb: s ? "FF0F172A" : "FF94A3B8" }
            };
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: {
                argb: s ? (isFemaleGender(s.jenisKelamin) ? "FFFDF2F8" : "FFF0F9FF") : "FFF8FAFC"
              }
            };
            cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
            cell.border = makeThinBorder("FF334155");
          }
        }
        currRow++;
      }

      // Column widths matching classroom grid
      ws.getColumn(1).width = 11;
      for (let i = 2; i <= gridColsCount; i++) {
        ws.getColumn(i).width = seatMode === "pair" ? 18 : 24;
      }
      setupSheetPrint(ws, "landscape", 0);

      // Second sheet: Daftar Posisi Duduk Siswa
      const wsList = wb.addWorksheet("Daftar Posisi Siswa");
      wsList.mergeCells(1, 1, 1, 5);
      wsList.getCell(1, 1).value = `DAFTAR POSISI TEMPAT DUDUK SISWA - KELAS ${selectedKelas.toUpperCase()}`;
      wsList.getCell(1, 1).font = { name: "Arial", size: 11, bold: true };
      wsList.getCell(1, 1).alignment = { horizontal: "center", vertical: "middle" };
      wsList.getRow(1).height = 22;

      const listHeaders = ["No", "NISN", "Nama Lengkap Siswa", "L/P", "Posisi Tempat Duduk"];
      const lhRow = wsList.getRow(3);
      lhRow.height = 24;
      listHeaders.forEach((h, i) => {
        const cell = lhRow.getCell(i + 1);
        cell.value = h;
        cell.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = makeThinBorder("FF0F172A");
      });

      classStudents.forEach((s, idx) => {
        const row = wsList.getRow(4 + idx);
        row.height = 20;
        const posKey = studentSeatMap.get(s.id);
        const vals = [
          idx + 1,
          s.nisn || "-",
          s.nama,
          getGenderCode(s.jenisKelamin),
          posKey ? formatSeatLabel(posKey) : "Belum Ditentukan"
        ];
        vals.forEach((v, cIdx) => {
          const cell = row.getCell(cIdx + 1);
          cell.value = v;
          cell.font = { name: "Arial", size: 9, color: { argb: "FF0F172A" } };
          if (idx % 2 === 1) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
          }
          cell.alignment = {
            horizontal: cIdx === 2 || cIdx === 4 ? "left" : "center",
            vertical: "middle",
            wrapText: true
          };
          cell.border = makeThinBorder("FF334155");
        });
      });

      [6, 16, 30, 7, 28].forEach((w, i) => {
        wsList.getColumn(i + 1).width = w;
      });
      setupSheetPrint(wsList, "portrait", 0);

      const cleanKelas = selectedKelas.replace(/[^a-zA-Z0-9]/g, "_");
      await saveExcelJSWorkbook(
        wb,
        `Denah_Tempat_Duduk_${cleanKelas}_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
      notifyUnduhSuccess(`Denah tempat duduk Kelas ${selectedKelas} berhasil diunduh.`);
    } catch (err: any) {
      notifyUnduhError(err?.message || "Gagal mengunduh file Excel denah tempat duduk.");
    }
  };

  // Empty state if guru has no assigned classes or student has no class
  if (allowedKelasList.length === 0) {
    return (
      <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-xs">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {isGuru
              ? "Belum Ada Kelas yang Ditugaskan"
              : "Data Kelas Siswa Belum Ditemukan"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            {isGuru
              ? "Akun guru Anda belum memiliki penugasan kelas. Silakan hubungi Admin untuk menetapkan kelas di menu Pengaturan Kelas atau Manajemen User."
              : "Data kelas Anda belum terdaftar pada Master Siswa. Silakan hubungi wali kelas atau admin sekolah."}
          </p>
        </div>
        {onBackToPortal && (
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Portal Siswa</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-10">
      {/* Header & Role Access Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Armchair className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Denah Tempat Duduk Siswa
                </h1>
                {isAdmin && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    Akses Admin: Semua Kelas
                  </span>
                )}
                {isGuru && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Akses Guru: Kelas Terampu ({allowedKelasList.join(", ")})
                  </span>
                )}
                {isSiswa && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    <Eye className="w-3 h-3" />
                    <span>Kelas {selectedKelas} (Lihat Saja)</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {canEdit
                  ? "Atur tata letak meja, tukar posisi, atau rolling tempat duduk siswa per kelas secara visual."
                  : `Menampilkan posisi tempat duduk resmi untuk Kelas ${selectedKelas}${
                      kelasMeta?.waliKelasNama ? ` • Wali Kelas: ${kelasMeta.waliKelasNama}` : ""
                    }.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onBackToPortal && isSiswa && (
              <button
                type="button"
                onClick={onBackToPortal}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Portal Siswa</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Unduh Excel</span>
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={handleSaveDenah}
                disabled={isSaving}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs ${
                  hasUnsavedChanges
                    ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-500/30"
                    : "bg-blue-600 hover:bg-blue-700 text-white"
                } disabled:opacity-50`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? "Menyimpan..." : hasUnsavedChanges ? "Simpan Perubahan" : "Simpan Denah"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Class Selector Tabs (Admin sees all classes; Guru sees ONLY assigned classes; Siswa locked to own class) */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mr-1">
              {isSiswa ? "Kelas Anda:" : "Pilih Kelas:"}
            </span>
            {isSiswa ? (
              <span className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-extrabold">
                Kelas {selectedKelas}
              </span>
            ) : (
              allowedKelasList.map((k) => {
                const active = selectedKelas === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedKelas(k)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    Kelas {k}
                  </button>
                );
              })
            )}
          </div>

          {/* Class Summary Metrics (tabular-nums) */}
          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Siswa: <strong className="text-slate-900 dark:text-white">{classStudents.length}</strong></span>
              <span className="text-slate-400">({maleCount} L / {femaleCount} P)</span>
            </div>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <div className="text-slate-600 dark:text-slate-300">
              Duduk: <strong className="text-emerald-600 dark:text-emerald-400">{occupiedCount}</strong> / {totalCapacity} Kursi
            </div>
            {canEdit && unassignedStudents.length > 0 && (
              <>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <div className="text-amber-700 dark:text-amber-400 font-bold">
                  Belum Duduk: {unassignedStudents.length}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Student Highlight Banner (when logged in as Siswa) */}
      {isSiswa && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-extrabold">
              <Armchair className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                {currentSiswaAccount?.nama || currentUser?.studentNama || currentUser?.nama}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {currentSiswaAccount && studentSeatMap.has(currentSiswaAccount.id)
                  ? `Posisi duduk Anda: ${formatSeatLabel(studentSeatMap.get(currentSiswaAccount.id)!)}`
                  : "Posisi tempat duduk Anda belum ditentukan oleh wali kelas."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            <Lock className="w-3.5 h-3.5" />
            <span>Tampilan Hanya Lihat (Kelas {selectedKelas})</span>
          </div>
        </div>
      )}

      {/* Admin / Guru Layout & Arrangement Toolbar */}
      {canEdit && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Grid Configuration */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                <span>Tata Ruang:</span>
              </div>

              <label className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Baris</span>
                <select
                  value={rows}
                  onChange={(e) => {
                    setRows(Number(e.target.value));
                    setHasUnsavedChanges(true);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-white outline-none"
                >
                  {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Kolom Meja</span>
                <select
                  value={cols}
                  onChange={(e) => {
                    setCols(Number(e.target.value));
                    setHasUnsavedChanges(true);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-white outline-none"
                >
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>

              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => handleChangeSeatMode("pair")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    seatMode === "pair"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  2 Siswa/Meja (Sebangku)
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeSeatMode("single")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    seatMode === "single"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  1 Siswa/Meja
                </button>
              </div>

              <label className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Meja Guru</span>
                <select
                  value={teacherDeskPos}
                  onChange={(e) => {
                    setTeacherDeskPos(e.target.value as "kiri" | "tengah" | "kanan");
                    setHasUnsavedChanges(true);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-white outline-none"
                >
                  <option value="kiri">Depan Kiri</option>
                  <option value="tengah">Depan Tengah</option>
                  <option value="kanan">Depan Kanan</option>
                </select>
              </label>
            </div>

            {/* Period / Rotation label */}
            <div className="flex items-center gap-2 text-xs">
              <input
                type="text"
                value={rotasiLabel}
                onChange={(e) => {
                  setRotasiLabel(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                placeholder="Label periode (cth: Minggu ke-1)"
                className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white w-56 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleAutoFillAbjad}
              className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowDownAZ className="w-3.5 h-3.5" />
              <span>Isi Otomatis (Abjad)</span>
            </button>

            <button
              type="button"
              onClick={handleAlternatingGender}
              className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Selang-Seling L/P</span>
            </button>

            <button
              type="button"
              onClick={handleShuffleSeats}
              className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Acak / Rolling</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSwapMode((prev) => !prev);
                setSwapFirstKey(null);
                setSelectedUnassignedId(null);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                swapMode
                  ? "bg-violet-600 border-violet-600 text-white shadow-xs"
                  : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>
                {swapMode
                  ? swapFirstKey
                    ? "Pilih Kursi Kedua..."
                    : "Mode Tukar Aktif (Pilih Kursi 1)"
                  : "Tukar Posisi 2 Siswa"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleClearSeats}
              className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Kosongkan Denah</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace: Classroom Map + Unassigned Student Roster */}
      <div className={`grid grid-cols-1 ${canEdit ? "xl:grid-cols-12" : ""} gap-4`}>
        {/* Classroom Seating Map */}
        <div className={`${canEdit ? "xl:col-span-9" : ""} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5`}>
          {/* Front of Classroom: Whiteboard + Teacher's Desk */}
          <div className="space-y-3 pb-4 border-b border-dashed border-slate-200 dark:border-slate-700">
            <div className="max-w-md mx-auto bg-slate-100 dark:bg-slate-800 border-2 border-slate-400 dark:border-slate-600 rounded-xl py-2 px-4 text-center shadow-inner">
              <div className="flex items-center justify-center gap-2 text-xs font-extrabold tracking-wide text-slate-800 dark:text-slate-100 uppercase">
                <Monitor className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <span>Papan Tulis (Depan Kelas)</span>
              </div>
            </div>

            <div className="grid grid-cols-3 items-center gap-2 pt-1">
              <div className="flex justify-start">
                {teacherDeskPos === "kiri" && (
                  <div className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-700 text-left">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">
                      Meja Guru
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-white truncate block max-w-[160px]">
                      {kelasMeta?.waliKelasNama || config.Nama_Guru || "Wali Kelas"}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex justify-center">
                {teacherDeskPos === "tengah" && (
                  <div className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-700 text-center">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">
                      Meja Guru
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-white truncate block max-w-[180px]">
                      {kelasMeta?.waliKelasNama || config.Nama_Guru || "Wali Kelas"}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex justify-end">
                {teacherDeskPos === "kanan" && (
                  <div className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-700 text-right">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">
                      Meja Guru
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-white truncate block max-w-[160px]">
                      {kelasMeta?.waliKelasNama || config.Nama_Guru || "Wali Kelas"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Classroom Desks Grid */}
          <div className="overflow-x-auto pb-2">
            <div
              className="grid gap-3 min-w-[600px]"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`
              }}
            >
              {Array.from({ length: rows }).map((_, r) =>
                Array.from({ length: cols }).map((__, c) => {
                  const deskNumber = r * cols + c + 1;

                  if (seatMode === "pair") {
                    const leftKey = `${r}-${c}-L`;
                    const rightKey = `${r}-${c}-R`;
                    const leftStudent = studentById.get(seats[leftKey] || "");
                    const rightStudent = studentById.get(seats[rightKey] || "");

                    return (
                      <div
                        key={`desk-${r}-${c}`}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-2 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 px-1 tabular-nums">
                          <span>Meja {deskNumber}</span>
                          <span>Baris {r + 1}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {[
                            { key: leftKey, student: leftStudent, sideLabel: "Kiri" },
                            { key: rightKey, student: rightStudent, sideLabel: "Kanan" }
                          ].map(({ key, student, sideLabel }) => {
                            const isSelf = isLoggedInStudentSeat(student);
                            const isSwapFirst = swapFirstKey === key;
                            const genderCode = student ? getGenderCode(student.jenisKelamin) : null;

                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={!canEdit}
                                onClick={() => handleSeatClick(key)}
                                title={
                                  student
                                    ? `${student.nama} (${genderCode}) — ${formatSeatLabel(key)}`
                                    : `${formatSeatLabel(key)} (Kosong)`
                                }
                                className={`min-h-[72px] p-2 rounded-lg border text-left transition-all flex flex-col justify-between ${
                                  canEdit ? "cursor-pointer hover:shadow-xs active:scale-[0.98]" : "cursor-default"
                                } ${
                                  isSelf
                                    ? "bg-amber-100 dark:bg-amber-950/70 border-amber-500 ring-2 ring-amber-400/60"
                                    : isSwapFirst
                                    ? "bg-violet-100 dark:bg-violet-950/70 border-violet-500 ring-2 ring-violet-400/50"
                                    : student
                                    ? genderCode === "P"
                                      ? "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60"
                                      : "bg-sky-50/80 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/60"
                                    : selectedUnassignedId && canEdit
                                    ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-dashed border-emerald-400"
                                    : "bg-white dark:bg-slate-900 border-dashed border-slate-300 dark:border-slate-700"
                                }`}
                              >
                                {student ? (
                                  <>
                                    <div className="flex items-start justify-between gap-1 w-full">
                                      <span
                                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                                          genderCode === "P"
                                            ? "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300"
                                            : "bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300"
                                        }`}
                                      >
                                        {genderCode}
                                      </span>
                                      {isSelf && (
                                        <span className="text-[9px] font-black uppercase text-amber-800 dark:text-amber-300">
                                          Anda
                                        </span>
                                      )}
                                    </div>
                                    <div className="mt-1">
                                      <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight line-clamp-2">
                                        {student.nama}
                                      </p>
                                      {student.nisn && (
                                        <p className="text-[9px] text-slate-500 dark:text-slate-400 tabular-nums truncate mt-0.5">
                                          {student.nisn}
                                        </p>
                                      )}
                                    </div>
                                  </>
                                ) : (
                                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500">
                                    <Armchair className="w-3.5 h-3.5 mb-0.5 opacity-60" />
                                    <span className="text-[10px] font-medium">
                                      {canEdit ? "Pilih" : sideLabel}
                                    </span>
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  // Single-seat mode
                  const key = `${r}-${c}`;
                  const student = studentById.get(seats[key] || "");
                  const isSelf = isLoggedInStudentSeat(student);
                  const isSwapFirst = swapFirstKey === key;
                  const genderCode = student ? getGenderCode(student.jenisKelamin) : null;

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => handleSeatClick(key)}
                      title={
                        student
                          ? `${student.nama} (${genderCode}) — ${formatSeatLabel(key)}`
                          : `${formatSeatLabel(key)} (Kosong)`
                      }
                      className={`min-h-[88px] p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                        canEdit ? "cursor-pointer hover:shadow-xs active:scale-[0.98]" : "cursor-default"
                      } ${
                        isSelf
                          ? "bg-amber-100 dark:bg-amber-950/70 border-amber-500 ring-2 ring-amber-400/60"
                          : isSwapFirst
                          ? "bg-violet-100 dark:bg-violet-950/70 border-violet-500 ring-2 ring-violet-400/50"
                          : student
                          ? genderCode === "P"
                            ? "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60"
                            : "bg-sky-50/80 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/60"
                          : selectedUnassignedId && canEdit
                          ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-dashed border-emerald-400"
                          : "bg-white dark:bg-slate-900 border-dashed border-slate-300 dark:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full gap-1">
                        <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                          Meja {deskNumber}
                        </span>
                        {student && (
                          <span
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                              genderCode === "P"
                                ? "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300"
                                : "bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300"
                            }`}
                          >
                            {genderCode}
                          </span>
                        )}
                      </div>
                      {student ? (
                        <div className="mt-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                            {student.nama}
                          </p>
                          <div className="flex items-center justify-between mt-0.5">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {student.nisn || "-"}
                            </span>
                            {isSelf && (
                              <span className="text-[10px] font-black text-amber-800 dark:text-amber-300">
                                Tempat Duduk Anda
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                          <Armchair className="w-4 h-4 mb-0.5 opacity-60" />
                          <span className="text-[10px] font-medium">
                            {canEdit ? "Klik untuk isi" : "Kosong"}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Legend & Notes Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-sky-200 dark:bg-sky-900 border border-sky-400 inline-block" />
                <span>Siswa Laki-laki (L)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-200 dark:bg-rose-900 border border-rose-400 inline-block" />
                <span>Siswa Perempuan (P)</span>
              </span>
              {isSiswa && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-amber-300 border border-amber-500 inline-block" />
                  <span>Tempat Duduk Anda</span>
                </span>
              )}
            </div>

            {canEdit ? (
              <input
                type="text"
                value={catatan}
                onChange={(e) => {
                  setCatatan(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                placeholder="Catatan denah kelas (opsional)..."
                className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white sm:w-72 outline-none focus:ring-2 focus:ring-blue-500"
              />
            ) : catatan ? (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                <strong>Catatan:</strong> {catatan}
              </p>
            ) : null}
          </div>
        </div>

        {/* Side Roster Panel (Admin & Guru only) */}
        {canEdit && (
          <div className="xl:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col space-y-3 max-h-[680px]">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div>
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-white">
                  Daftar Belum Dapat Kursi
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {unassignedStudents.length === 0
                    ? "Semua siswa sudah memiliki kursi."
                    : "Klik siswa lalu klik kursi kosong pada denah."}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-extrabold tabular-nums">
                {unassignedStudents.length}
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                placeholder="Cari siswa..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
              {classStudents.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  Belum ada data siswa terdaftar di Kelas {selectedKelas}.
                </div>
              ) : filteredUnassigned.length === 0 ? (
                <div className="p-4 text-center space-y-1.5 border border-dashed border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-xl">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mx-auto" />
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {unassignedStudents.length === 0
                      ? "Semua siswa sudah tertata di kursi!"
                      : "Tidak ada siswa yang cocok dengan pencarian."}
                  </p>
                </div>
              ) : (
                filteredUnassigned.map((s) => {
                  const isSelected = selectedUnassignedId === s.id;
                  const gCode = getGenderCode(s.jenisKelamin);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSwapMode(false);
                        setSwapFirstKey(null);
                        setSelectedUnassignedId(isSelected ? null : s.id);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                        isSelected
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{s.nama}</p>
                        <p
                          className={`text-[10px] tabular-nums ${
                            isSelected ? "text-emerald-100" : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          NISN: {s.nisn || "-"}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : gCode === "P"
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300"
                            : "bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300"
                        }`}
                      >
                        {gCode}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {selectedUnassignedId && (
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
                <span>Klik kursi mana saja pada denah untuk menempatkan siswa terpilih.</span>
                <button
                  type="button"
                  onClick={() => setSelectedUnassignedId(null)}
                  className="font-bold underline shrink-0 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Seat Picker Modal (Admin & Guru) */}
      {canEdit && pickerSeatKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-blue-600" />
                  <span>Atur Kursi: {formatSeatLabel(pickerSeatKey)}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Pilih siswa Kelas {selectedKelas} untuk ditempatkan di kursi ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerSeatKey(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-100 dark:border-slate-800 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Cari nama atau NISN siswa..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>

              {seats[pickerSeatKey] && (
                <button
                  type="button"
                  onClick={() => assignStudentToSeat(pickerSeatKey, null)}
                  className="w-full py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold cursor-pointer transition-colors"
                >
                  Kosongkan Kursi Ini (Lepas {studentById.get(seats[pickerSeatKey])?.nama || "Siswa"})
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
              {filteredPickerStudents.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-6">
                  Tidak ada siswa ditemukan.
                </p>
              ) : (
                filteredPickerStudents.map((s) => {
                  const currentKey = studentSeatMap.get(s.id);
                  const isCurrentlyHere = currentKey === pickerSeatKey;
                  const gCode = getGenderCode(s.jenisKelamin);

                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => assignStudentToSeat(pickerSeatKey, s.id)}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isCurrentlyHere
                          ? "bg-blue-50 dark:bg-blue-950/50 border-blue-400 text-blue-900 dark:text-blue-200"
                          : "bg-slate-50 hover:bg-blue-50 dark:bg-slate-800/70 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{s.nama}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {isCurrentlyHere
                            ? "Sedang duduk di kursi ini"
                            : currentKey
                            ? `Pindah dari: ${formatSeatLabel(currentKey)}`
                            : "Belum duduk"}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                          gCode === "P"
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300"
                            : "bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300"
                        }`}
                      >
                        {gCode}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
