import React, { useState, useEffect, useMemo } from "react";
import {
  FileSpreadsheet,
  Printer,
  Download,
  Save,
  RefreshCw,
  Building2,
  Users,
  Armchair,
  UserCheck,
  Eye,
  Plus,
  Trash2,
  Copy,
  ShieldAlert,
  Calendar,
  CheckCircle2,
  FileText
} from "lucide-react";
import type ExcelJS from "exceljs";
import {
  createExcelWorkbook,
  saveExcelJSWorkbook,
  applyGridBorders,
  makeThinBorder,
  setupSheetPrint
} from "../lib/excelHelper";
import {
  Siswa,
  LogAbsensi,
  Guru,
  LogAbsensiGuru,
  Pengaturan,
  UserAccount,
  Daftar1Record,
  Daftar1MuridSubRow,
  Daftar1GuruRow,
  Daftar1StatusPegawai,
  KelasSDKey
} from "../types";
import { saveDocument, COLLECTIONS } from "../lib/firebase";
import { getResolvedTitimangsa } from "../lib/titimangsaHelper";
import { printHtmlDocument, downloadWordDocument } from "../lib/docExportHelper";
import {
  notifySimpanSuccess,
  notifySimpanError,
  notifyUnduhSuccess,
  notifyUnduhError,
  showToastSuccess
} from "../lib/swal";

interface Daftar1ViewProps {
  daftar1List: Daftar1Record[];
  siswaList: Siswa[];
  absensiList: LogAbsensi[];
  guruList: Guru[];
  absensiGuruList: LogAbsensiGuru[];
  config: Pengaturan;
  currentUser?: UserAccount | null;
}

const KELAS_KEYS: KelasSDKey[] = ["I", "II", "III", "IV", "V", "VI"];

const STATUS_SEKOLAH_OPTIONS: Array<{ key: "a" | "b" | "c" | "d" | "e"; label: string }> = [
  { key: "a", label: "a. Negeri Biasa" },
  { key: "b", label: "b. Negeri Impres" },
  { key: "c", label: "c. Subsidi" },
  { key: "d", label: "d. Bantuan" },
  { key: "e", label: "e. Swasta Penuh" }
];

const STATUS_PEGAWAI_COLUMNS: Daftar1StatusPegawai[] = [
  "ASN PNS",
  "ASN PPPK",
  "ASN PPPK PW",
  "G. Honor",
  "H. Administrasi",
  "Honor Penjaga",
  "Honor Perpustakaan"
];

const BULAN_INDO = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember"
];

function createEmptyMuridSubRow(): Daftar1MuridSubRow {
  return {
    I: { l: "", p: "" },
    II: { l: "", p: "" },
    III: { l: "", p: "" },
    IV: { l: "", p: "" },
    V: { l: "", p: "" },
    VI: { l: "", p: "" }
  };
}

function createZeroMuridSubRow(): Daftar1MuridSubRow {
  return {
    I: { l: 0, p: 0 },
    II: { l: 0, p: 0 },
    III: { l: 0, p: 0 },
    IV: { l: 0, p: 0 },
    V: { l: 0, p: 0 },
    VI: { l: 0, p: 0 }
  };
}

function toNum(v: number | string | undefined): number {
  if (v === "" || v === undefined || v === null) return 0;
  const parsed = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
  return isNaN(parsed) ? 0 : parsed;
}

function parseKelasToSD(rawKelas?: string): KelasSDKey | null {
  if (!rawKelas) return null;
  const k = rawKelas.toUpperCase().replace(/KELAS/g, "").trim();
  if (/^6\b|^VI\b/.test(k)) return "VI";
  if (/^5\b|^V\b/.test(k)) return "V";
  if (/^4\b|^IV\b/.test(k)) return "IV";
  if (/^3\b|^III\b/.test(k)) return "III";
  if (/^2\b|^II\b/.test(k)) return "II";
  if (/^1\b|^I\b/.test(k)) return "I";
  if (k.startsWith("VI")) return "VI";
  if (k.startsWith("IV")) return "IV";
  if (k.startsWith("V")) return "V";
  if (k.startsWith("III")) return "III";
  if (k.startsWith("II")) return "II";
  if (k.startsWith("I")) return "I";
  if (k.startsWith("6")) return "VI";
  if (k.startsWith("5")) return "V";
  if (k.startsWith("4")) return "IV";
  if (k.startsWith("3")) return "III";
  if (k.startsWith("2")) return "II";
  if (k.startsWith("1")) return "I";
  return null;
}

function isFemaleGender(raw?: string): boolean {
  const g = (raw || "").trim().toLowerCase();
  return g === "p" || g === "perempuan" || g === "wanita" || g === "female" || g === "f";
}

function formatMonthYearLabel(ym: string): string {
  const parts = ym.split("-");
  if (parts.length !== 2) return ym;
  const y = parts[0];
  const mIdx = parseInt(parts[1], 10) - 1;
  if (mIdx >= 0 && mIdx < 12) {
    return `${BULAN_INDO[mIdx]} ${y}`;
  }
  return ym;
}

function buildDefaultRecord(
  bulanTahun: string,
  config: Pengaturan,
  guruList: Guru[]
): Daftar1Record {
  const defaultSchoolName = (config?.Nama_Sekolah || "SD NEGERI 1 SINARANCANG").toUpperCase();
  const initialGuruRows: Daftar1GuruRow[] =
    guruList.length > 0
      ? guruList.map((g, idx) => ({
          id: g.id || `guru_${idx + 1}`,
          nama: g.nama || "",
          ttl: "",
          nip: g.nip || "-",
          noKarpeg: "-",
          jenisKelamin: isFemaleGender(g.jenisKelamin) ? "P" : "L",
          agama: "Islam",
          statusKawin: "K",
          anakDibawah18: "-",
          ijazah: "S1",
          tahunIjazah: "-",
          jabatan: g.jabatan || "Guru Kelas",
          masaKerjaTahun: "-",
          masaKerjaBulan: "-",
          mulaiBekerja: "-",
          mengajarDiKelas: g.mapel || "-",
          tanggalSkTerakhir: "-",
          noSkTerakhir: "-",
          golRuang: "-",
          gajiPokok: "-",
          statusPegawai:
            g.statusKepegawaian === "PNS"
              ? "ASN PNS"
              : g.statusKepegawaian === "PPPK"
              ? "ASN PPPK"
              : "G. Honor",
          sakit: "-",
          ijin: "-",
          alfa: "-",
          keterangan: "-"
        }))
      : [
          {
            id: "default_1",
            nama: config?.Nama_Kepsek || "NUNUNG NURIAH, S.Pd.I",
            ttl: "",
            nip: config?.NIP_Kepsek || "-",
            noKarpeg: "-",
            jenisKelamin: "P",
            agama: "Islam",
            statusKawin: "K",
            anakDibawah18: "-",
            ijazah: "S1",
            tahunIjazah: "-",
            jabatan: "Kepala Sekolah",
            masaKerjaTahun: "-",
            masaKerjaBulan: "-",
            mulaiBekerja: "-",
            mengajarDiKelas: "I-VI",
            tanggalSkTerakhir: "-",
            noSkTerakhir: "-",
            golRuang: "IV.b",
            gajiPokok: "-",
            statusPegawai: "ASN PNS",
            sakit: "-",
            ijin: "-",
            alfa: "-",
            keterangan: "-"
          }
        ];

  return {
    id: bulanTahun,
    bulanTahun,
    bahasaPengantar: ["INDONESIA", "SUNDA", "JAWA"],
    namaSekolah: defaultSchoolName,
    statusSekolah: "b",
    tahunPendirian: "1980/1981",
    nss: "101021709023",
    npsn: config?.NPSN || "20215008",
    alamat: config?.Alamat_Sekolah || "Jl. Ds. Sinarancang",
    desaKecamatan: "Sinarancang, Mundu",
    kabupaten: config?.Kota || "Cirebon",
    propinsi: "JAWA BARAT",
    tanahRows: [
      { label: "Pemerintah", daratSawah: "2.043", noPersil: "0213", tahunPembelian: "", hargaRp: "" },
      { label: "Yayasan", daratSawah: "", noPersil: "", tahunPembelian: "", hargaRp: "" },
      { label: "Perseorangan", daratSawah: "", noPersil: "", tahunPembelian: "", hargaRp: "" }
    ],
    bangunanRows: [
      { label: "Pemerintah", baikBgn: "", baikRgn: "", sedangBgn: "3", sedangRgn: "8", rusakBgn: "1", rusakRgn: "3" },
      { label: "Yayasan", baikBgn: "", baikRgn: "", sedangBgn: "", sedangRgn: "", rusakBgn: "", rusakRgn: "" },
      { label: "Perseorangan", baikBgn: "", baikRgn: "", sedangBgn: "", sedangRgn: "", rusakBgn: "", rusakRgn: "" }
    ],
    menyewaPerbulan: "",
    menumpangDiSd: "",
    jenisBangunanRows: [
      { key: "a", label: "a. Bangunan Sekolah", p: "P", sp: "", dr: "", thP: "80/81", thSp: "", thDr: "", keterangan: "" },
      { key: "b", label: "b. Madrasah", p: "", sp: "", dr: "", thP: "", thSp: "", thDr: "", keterangan: "" },
      { key: "c", label: "c. Rumah Dinas", p: "", sp: "", dr: "", thP: "", thSp: "", thDr: "", keterangan: "" },
      { key: "c1", label: "1. Kepala Sekolah", indent: true, p: "P", sp: "", dr: "", thP: "80/81", thSp: "", thDr: "", keterangan: "Rusak Berat" },
      { key: "c2", label: "2. Guru", indent: true, p: "", sp: "", dr: "", thP: "", thSp: "", thDr: "", keterangan: "" },
      { key: "c3", label: "3. Penjaga SD", indent: true, p: "", sp: "", dr: "", thP: "", thSp: "", thDr: "", keterangan: "" },
      { key: "d", label: "d. Lain-lain", p: "", sp: "", dr: "", thP: "", thSp: "", thDr: "", keterangan: "" }
    ],
    airBersih: "Mata Air",
    perkakasRows: [
      { nama: "Bangku", baik: 0, sedang: 0, rusak: 0 },
      { nama: "Meja Murid", baik: 66, sedang: 21, rusak: 11 },
      { nama: "Kursi Murid", baik: 126, sedang: 37, rusak: 44 },
      { nama: "Kursi Guru", baik: 13, sedang: 0, rusak: 2 },
      { nama: "Lemari", baik: 1, sedang: 2, rusak: 2 },
      { nama: "Meja Guru", baik: 13, sedang: 0, rusak: 2 },
      { nama: "Papan Tulis", baik: 5, sedang: 1, rusak: 0 },
      { nama: "Kursi Tamu", baik: 1, sedang: 0, rusak: 0 },
      { nama: "Rak Buku", baik: 0, sedang: 3, rusak: 0 }
    ],
    absenSakit: 0,
    absenIzin: 0,
    absenLain: 0,
    absenPersen: "0,000",
    rombelCounts: { I: 1, II: 1, III: 1, IV: 1, V: 1, VI: 1 },
    jmlKlsPembangunan: "",
    muridAwalIndonesia: createZeroMuridSubRow(),
    muridAwalAsing: createEmptyMuridSubRow(),
    muridKeluarIndonesia: createZeroMuridSubRow(),
    muridKeluarAsing: createEmptyMuridSubRow(),
    muridMasukIndonesia: createZeroMuridSubRow(),
    muridMasukAsing: createEmptyMuridSubRow(),
    guruRows: initialGuruRows,
    korwilLabel: "Korwil Bidang Pendidikan",
    korwilWilayah: "Kecamatan Mundu",
    korwilNama: "BARNAS, S.Pd. M.M",
    korwilNip: "19670503 199103 1 013",
    kepsekJabatan: `Kepala ${config?.Nama_Sekolah || "SDN 1 Sinarancang"}`,
    kepsekNama: config?.Nama_Kepsek || "NUNUNG NURIAH, S.Pd.I",
    kepsekNip: config?.NIP_Kepsek || "19660711 199202 1 001",
    titimangsaOverride: ""
  };
}

function escapeHtml(text: string | number | undefined): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const Daftar1View: React.FC<Daftar1ViewProps> = ({
  daftar1List = [],
  siswaList = [],
  absensiList = [],
  guruList = [],
  absensiGuruList = [],
  config,
  currentUser
}) => {
  const isAdmin = currentUser?.role === "admin";

  const [selectedBulan, setSelectedBulan] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  const [editorTab, setEditorTab] = useState<
    "pratinjau" | "identitas" | "murid" | "sarpras" | "guru"
  >("pratinjau");

  const [draft, setDraft] = useState<Daftar1Record>(() =>
    buildDefaultRecord(selectedBulan, config, guruList)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [showQuickAbsenPanel, setShowQuickAbsenPanel] = useState(true);

  // Live Attendance Summary for selectedBulan (Siswa & Guru)
  const liveAbsenSummary = useMemo(() => {
    const [yr, mo] = selectedBulan.split("-");
    const monthAbsenSiswa = absensiList.filter((a) => {
      const dateStr = a.waktu || a.tanggal || "";
      if (dateStr.startsWith(`${yr}-${mo}`)) return true;
      if (a.tahun === yr && a.bulan?.padStart(2, "0") === mo) return true;
      return false;
    });

    let sakit = 0;
    let izin = 0;
    let lain = 0;
    monthAbsenSiswa.forEach((a) => {
      if (a.status === "Sakit") sakit++;
      else if (a.status === "Izin") izin++;
      else if (a.status === "Alpa") lain++;
    });

    const monthAbsenGuru = absensiGuruList.filter((a) => {
      const dateStr = a.tanggal || a.waktu || "";
      if (dateStr.startsWith(`${yr}-${mo}`)) return true;
      if (a.tahun === yr && a.bulan?.padStart(2, "0") === mo) return true;
      return false;
    });

    const getGuruAbsenForRow = (nama: string, id?: string) => {
      const normName = nama.trim().toLowerCase();
      const guruLogs = monthAbsenGuru.filter(
        (log) =>
          (id && log.idGuru === id) ||
          (log.namaGuru && log.namaGuru.trim().toLowerCase() === normName)
      );
      const gSakit = guruLogs.filter((l) => l.status === "Sakit").length;
      const gIzin = guruLogs.filter((l) => l.status === "Izin").length;
      const gAlfa = guruLogs.filter((l) => l.status === "Alpa").length;
      const gDl = guruLogs.filter((l) => l.status === "Dinas Luar").length;
      return {
        sakitCount: gSakit,
        izinCount: gIzin,
        alfaCount: gAlfa,
        dlCount: gDl,
        sakitStr: gSakit > 0 ? String(gSakit) : "-",
        ijinStr: gIzin > 0 ? String(gIzin) : "-",
        alfaStr: gAlfa > 0 ? String(gAlfa) : "-",
        dlKet: gDl > 0 ? `DL ${gDl}x` : ""
      };
    };

    const calcPctStr = (s: number, i: number, l: number, totalMuridFallback: number) => {
      const denom = (siswaList.length || totalMuridFallback || 1) * 25;
      const pctVal = ((s + i + l) / denom) * 100;
      return pctVal.toFixed(3).replace(".", ",");
    };

    return {
      sakit,
      izin,
      lain,
      totalSiswaLogs: monthAbsenSiswa.length,
      totalGuruLogs: monthAbsenGuru.length,
      getGuruAbsenForRow,
      calcPctStr
    };
  }, [selectedBulan, absensiList, absensiGuruList, siswaList.length]);

  const applyAutoSyncToRecord = (
    base: Daftar1Record,
    forceResetManual = false
  ): Daftar1Record => {
    const guruByIdOrName = new Map<string, Guru>();
    guruList.forEach((g) => {
      if (g.id) guruByIdOrName.set(g.id, g);
      if (g.nama) guruByIdOrName.set(g.nama.trim().toLowerCase(), g);
    });

    const manualMurid = forceResetManual ? false : Boolean(base.absenMuridManual);
    const manualGuruIds = new Set<string>(
      forceResetManual ? [] : base.absenGuruManualIds || []
    );

    const muridBaseCount = KELAS_KEYS.reduce(
      (acc, k) =>
        acc +
        toNum(base.muridAwalIndonesia?.[k]?.l) +
        toNum(base.muridAwalIndonesia?.[k]?.p),
      0
    );

    // Sync teacher rows (also append any newly registered guruList teachers not yet in base.guruRows)
    const existingNames = new Set(
      base.guruRows.map((r) => r.nama.trim().toLowerCase())
    );
    const existingIds = new Set(base.guruRows.map((r) => r.id));

    const extraGurus: Daftar1GuruRow[] = guruList
      .filter(
        (g) =>
          !existingIds.has(g.id) &&
          !existingNames.has((g.nama || "").trim().toLowerCase())
      )
      .map((g, idx) => ({
        id: g.id || `guru_extra_${idx + 1}`,
        nama: g.nama || "",
        ttl: "",
        nip: g.nip || "-",
        noKarpeg: "-",
        jenisKelamin: isFemaleGender(g.jenisKelamin) ? "P" : "L",
        agama: "Islam",
        statusKawin: "K",
        anakDibawah18: "-",
        ijazah: "S1",
        tahunIjazah: "-",
        jabatan: g.jabatan || "Guru Kelas",
        masaKerjaTahun: "-",
        masaKerjaBulan: "-",
        mulaiBekerja: "-",
        mengajarDiKelas: g.mapel || "-",
        tanggalSkTerakhir: "-",
        noSkTerakhir: "-",
        golRuang: "-",
        gajiPokok: "-",
        statusPegawai:
          g.statusKepegawaian === "PNS"
            ? "ASN PNS"
            : g.statusKepegawaian === "PPPK"
            ? "ASN PPPK"
            : "G. Honor",
        sakit: "-",
        ijin: "-",
        alfa: "-",
        keterangan: "-"
      }));

    const syncedGuruRows = [...base.guruRows, ...extraGurus].map((row) => {
      if (manualGuruIds.has(row.id)) return row;
      const masterG =
        guruByIdOrName.get(row.id) ||
        guruByIdOrName.get(row.nama.trim().toLowerCase());
      const stats = liveAbsenSummary.getGuruAbsenForRow(
        row.nama,
        masterG?.id || row.id
      );
      const nextKet =
        stats.dlKet ||
        (row.keterangan && !/^DL \d+x$/.test(row.keterangan)
          ? row.keterangan
          : "-");
      return {
        ...row,
        sakit: stats.sakitStr,
        ijin: stats.ijinStr,
        alfa: stats.alfaStr,
        keterangan: nextKet
      };
    });

    return {
      ...base,
      absenMuridManual: manualMurid,
      absenGuruManualIds: Array.from(manualGuruIds),
      absenSakit: manualMurid ? base.absenSakit : liveAbsenSummary.sakit,
      absenIzin: manualMurid ? base.absenIzin : liveAbsenSummary.izin,
      absenLain: manualMurid ? base.absenLain : liveAbsenSummary.lain,
      absenPersen: manualMurid
        ? base.absenPersen
        : liveAbsenSummary.calcPctStr(
            liveAbsenSummary.sakit,
            liveAbsenSummary.izin,
            liveAbsenSummary.lain,
            muridBaseCount
          ),
      guruRows: syncedGuruRows
    };
  };

  // Load saved record for selectedBulan, or inherit latest saved template / defaults + auto-sync attendance
  useEffect(() => {
    const existing = daftar1List.find(
      (item) => item.id === selectedBulan || item.bulanTahun === selectedBulan
    );
    if (existing) {
      setDraft(applyAutoSyncToRecord(existing, false));
      return;
    }
    // Check if any previous record exists so structural/master data carries over
    const sortedOthers = [...daftar1List].sort((a, b) =>
      (b.bulanTahun || "").localeCompare(a.bulanTahun || "")
    );
    if (sortedOthers.length > 0) {
      const latest = sortedOthers[0];
      const nextAwal = createZeroMuridSubRow();
      if (siswaList.length > 0) {
        siswaList.forEach((s) => {
          const k = parseKelasToSD(s.kelas);
          if (!k) return;
          if (isFemaleGender(s.jenisKelamin)) {
            nextAwal[k].p = toNum(nextAwal[k].p) + 1;
          } else {
            nextAwal[k].l = toNum(nextAwal[k].l) + 1;
          }
        });
      }
      const carried: Daftar1Record = {
        ...latest,
        id: selectedBulan,
        bulanTahun: selectedBulan,
        titimangsaOverride: "",
        absenMuridManual: false,
        absenGuruManualIds: [],
        muridAwalIndonesia: siswaList.length > 0 ? nextAwal : latest.muridAwalIndonesia,
        muridKeluarIndonesia: createZeroMuridSubRow(),
        muridMasukIndonesia: createZeroMuridSubRow()
      };
      setDraft(applyAutoSyncToRecord(carried, true));
    } else {
      const fresh = buildDefaultRecord(selectedBulan, config, guruList);
      if (siswaList.length > 0) {
        const nextAwal = createZeroMuridSubRow();
        siswaList.forEach((s) => {
          const k = parseKelasToSD(s.kelas);
          if (!k) return;
          if (isFemaleGender(s.jenisKelamin)) {
            nextAwal[k].p = toNum(nextAwal[k].p) + 1;
          } else {
            nextAwal[k].l = toNum(nextAwal[k].l) + 1;
          }
        });
        fresh.muridAwalIndonesia = nextAwal;
      }
      setDraft(applyAutoSyncToRecord(fresh, true));
    }
  }, [selectedBulan, daftar1List]);

  // Live auto-sync whenever absensiList, absensiGuruList, or guruList updates (preserving manual overrides)
  useEffect(() => {
    setDraft((prev) => applyAutoSyncToRecord(prev, false));
  }, [liveAbsenSummary, guruList]);

  // Derived student totals (Awal, Keluar, Masuk, Akhir = Awal - Keluar + Masuk, Penghabisan)
  const muridComputed = useMemo(() => {
    const akhirInd = createEmptyMuridSubRow();
    const akhirAsg = createEmptyMuridSubRow();

    const sumSubRow = (sub: Daftar1MuridSubRow) => {
      let l = 0;
      let p = 0;
      KELAS_KEYS.forEach((k) => {
        l += toNum(sub[k]?.l);
        p += toNum(sub[k]?.p);
      });
      return { l, p, total: l + p };
    };

    const hasAsingData = (sub: Daftar1MuridSubRow) =>
      KELAS_KEYS.some((k) => sub[k]?.l !== "" || sub[k]?.p !== "");

    KELAS_KEYS.forEach((k) => {
      const aL = toNum(draft.muridAwalIndonesia[k]?.l);
      const aP = toNum(draft.muridAwalIndonesia[k]?.p);
      const kL = toNum(draft.muridKeluarIndonesia[k]?.l);
      const kP = toNum(draft.muridKeluarIndonesia[k]?.p);
      const mL = toNum(draft.muridMasukIndonesia[k]?.l);
      const mP = toNum(draft.muridMasukIndonesia[k]?.p);
      akhirInd[k] = {
        l: Math.max(0, aL - kL + mL),
        p: Math.max(0, aP - kP + mP)
      };

      const hasAsg =
        hasAsingData(draft.muridAwalAsing) ||
        hasAsingData(draft.muridKeluarAsing) ||
        hasAsingData(draft.muridMasukAsing);
      if (hasAsg) {
        const aaL = toNum(draft.muridAwalAsing[k]?.l);
        const aaP = toNum(draft.muridAwalAsing[k]?.p);
        const akL = toNum(draft.muridKeluarAsing[k]?.l);
        const akP = toNum(draft.muridKeluarAsing[k]?.p);
        const amL = toNum(draft.muridMasukAsing[k]?.l);
        const amP = toNum(draft.muridMasukAsing[k]?.p);
        akhirAsg[k] = {
          l: Math.max(0, aaL - akL + amL),
          p: Math.max(0, aaP - akP + amP)
        };
      }
    });

    const awalIndSum = sumSubRow(draft.muridAwalIndonesia);
    const awalAsgSum = sumSubRow(draft.muridAwalAsing);
    const keluarIndSum = sumSubRow(draft.muridKeluarIndonesia);
    const keluarAsgSum = sumSubRow(draft.muridKeluarAsing);
    const masukIndSum = sumSubRow(draft.muridMasukIndonesia);
    const masukAsgSum = sumSubRow(draft.muridMasukAsing);
    const akhirIndSum = sumSubRow(akhirInd);
    const akhirAsgSum = sumSubRow(akhirAsg);

    const penghabisanPerKelas: Record<KelasSDKey, number> = {
      I: 0,
      II: 0,
      III: 0,
      IV: 0,
      V: 0,
      VI: 0
    };
    let penghabisanTotal = 0;
    KELAS_KEYS.forEach((k) => {
      const val =
        toNum(akhirInd[k].l) +
        toNum(akhirInd[k].p) +
        toNum(akhirAsg[k].l) +
        toNum(akhirAsg[k].p);
      penghabisanPerKelas[k] = val;
      penghabisanTotal += val;
    });

    const totalRombel = KELAS_KEYS.reduce(
      (acc, k) => acc + toNum(draft.rombelCounts[k]),
      0
    );

    return {
      akhirInd,
      akhirAsg,
      awalIndSum,
      awalAsgSum,
      keluarIndSum,
      keluarAsgSum,
      masukIndSum,
      masukAsgSum,
      akhirIndSum,
      akhirAsgSum,
      penghabisanPerKelas,
      penghabisanTotal,
      totalRombel,
      awalSemua: awalIndSum.total + awalAsgSum.total,
      keluarSemua: keluarIndSum.total + keluarAsgSum.total,
      masukSemua: masukIndSum.total + masukAsgSum.total,
      akhirSemua: akhirIndSum.total + akhirAsgSum.total
    };
  }, [draft]);

  // Derived Tanah & Bangunan sums
  const tanahSums = useMemo(() => {
    let luas = 0;
    let anyLuas = false;
    draft.tanahRows.forEach((r) => {
      const cleaned = r.daratSawah.replace(/\./g, "").replace(",", ".");
      const n = parseFloat(cleaned);
      if (!isNaN(n) && r.daratSawah.trim() !== "") {
        luas += n;
        anyLuas = true;
      }
    });
    return {
      luasFormatted: anyLuas ? luas.toLocaleString("id-ID") : ""
    };
  }, [draft.tanahRows]);

  const bangunanSums = useMemo(() => {
    const sumCol = (field: keyof typeof draft.bangunanRows[0]) => {
      let s = 0;
      let any = false;
      draft.bangunanRows.forEach((r) => {
        const val = String(r[field] ?? "").trim();
        if (val !== "") {
          const n = parseInt(val, 10);
          if (!isNaN(n)) {
            s += n;
            any = true;
          }
        }
      });
      return any ? String(s) : "";
    };
    const rowTotals = draft.bangunanRows.map((r) => {
      const bgn = toNum(r.baikBgn) + toNum(r.sedangBgn) + toNum(r.rusakBgn);
      const rgn = toNum(r.baikRgn) + toNum(r.sedangRgn) + toNum(r.rusakRgn);
      const hasAny =
        r.baikBgn !== "" ||
        r.sedangBgn !== "" ||
        r.rusakBgn !== "" ||
        r.baikRgn !== "" ||
        r.sedangRgn !== "" ||
        r.rusakRgn !== "";
      return {
        bgn: hasAny ? String(bgn) : "",
        rgn: hasAny ? String(rgn) : ""
      };
    });

    const baikBgn = sumCol("baikBgn");
    const baikRgn = sumCol("baikRgn");
    const sedangBgn = sumCol("sedangBgn");
    const sedangRgn = sumCol("sedangRgn");
    const rusakBgn = sumCol("rusakBgn");
    const rusakRgn = sumCol("rusakRgn");
    const totalBgn = toNum(baikBgn) + toNum(sedangBgn) + toNum(rusakBgn);
    const totalRgn = toNum(baikRgn) + toNum(sedangRgn) + toNum(rusakRgn);

    return {
      rowTotals,
      baikBgn,
      baikRgn,
      sedangBgn,
      sedangRgn,
      rusakBgn,
      rusakRgn,
      totalBgn: totalBgn > 0 ? String(totalBgn) : "",
      totalRgn: totalRgn > 0 ? String(totalRgn) : ""
    };
  }, [draft.bangunanRows]);

  // Derived Personal L/P from guruRows
  const personalCounts = useMemo(() => {
    const total = draft.guruRows.length;
    const l = draft.guruRows.filter((g) => g.jenisKelamin === "L").length;
    const p = draft.guruRows.filter((g) => g.jenisKelamin === "P").length;
    return { total, l, p };
  }, [draft.guruRows]);

  const totalAbsenMurid = useMemo(() => {
    return toNum(draft.absenSakit) + toNum(draft.absenIzin) + toNum(draft.absenLain);
  }, [draft.absenSakit, draft.absenIzin, draft.absenLain]);

  const resolvedTitimangsa = useMemo(() => {
    return getResolvedTitimangsa(config, selectedBulan, draft.titimangsaOverride);
  }, [config, selectedBulan, draft.titimangsaOverride]);

  // Sync automatically from Master Siswa, Student Attendance, and Master Guru + Teacher Attendance
  const handleSinkronOtomatis = () => {
    const nextAwal = createZeroMuridSubRow();
    const rombelSets: Record<KelasSDKey, Set<string>> = {
      I: new Set(),
      II: new Set(),
      III: new Set(),
      IV: new Set(),
      V: new Set(),
      VI: new Set()
    };

    siswaList.forEach((s) => {
      const k = parseKelasToSD(s.kelas);
      if (!k) return;
      rombelSets[k].add((s.kelas || k).trim().toUpperCase());
      if (isFemaleGender(s.jenisKelamin)) {
        nextAwal[k].p = toNum(nextAwal[k].p) + 1;
      } else {
        nextAwal[k].l = toNum(nextAwal[k].l) + 1;
      }
    });

    const nextRombel: Record<KelasSDKey, number> = {
      I: Math.max(rombelSets.I.size, toNum(draft.rombelCounts.I) || 1),
      II: Math.max(rombelSets.II.size, toNum(draft.rombelCounts.II) || 1),
      III: Math.max(rombelSets.III.size, toNum(draft.rombelCounts.III) || 1),
      IV: Math.max(rombelSets.IV.size, toNum(draft.rombelCounts.IV) || 1),
      V: Math.max(rombelSets.V.size, toNum(draft.rombelCounts.V) || 1),
      VI: Math.max(rombelSets.VI.size, toNum(draft.rombelCounts.VI) || 1)
    };

    // Student monthly attendance
    const [yr, mo] = selectedBulan.split("-");
    const monthAbsenSiswa = absensiList.filter((a) => {
      const dateStr = a.waktu || a.tanggal || "";
      if (dateStr.startsWith(`${yr}-${mo}`)) return true;
      if (a.tahun === yr && a.bulan?.padStart(2, "0") === mo) return true;
      return false;
    });

    let sakit = 0;
    let izin = 0;
    let lain = 0;
    monthAbsenSiswa.forEach((a) => {
      if (a.status === "Sakit") sakit++;
      else if (a.status === "Izin") izin++;
      else if (a.status === "Alpa") lain++;
    });

    const totalMuridCount = siswaList.length || muridComputed.akhirSemua || 1;
    const totalTidakHadir = sakit + izin + lain;
    // Percentage across ~25 effective days
    const pctVal = (totalTidakHadir / (totalMuridCount * 25)) * 100;
    const pctStr = pctVal.toFixed(3).replace(".", ",");

    // Teacher attendance in month
    const monthAbsenGuru = absensiGuruList.filter((a) => {
      const dateStr = a.tanggal || a.waktu || "";
      if (dateStr.startsWith(`${yr}-${mo}`)) return true;
      if (a.tahun === yr && a.bulan?.padStart(2, "0") === mo) return true;
      return false;
    });

    // Merge guruList into existing guruRows without losing detailed Kepegawaian fields
    const existingByName = new Map<string, Daftar1GuruRow>();
    draft.guruRows.forEach((gr) => {
      existingByName.set(gr.nama.trim().toLowerCase(), gr);
    });

    const mergedGurus: Daftar1GuruRow[] =
      guruList.length > 0
        ? guruList.map((g, idx) => {
            const prev = existingByName.get(g.nama.trim().toLowerCase());
            const guruLogs = monthAbsenGuru.filter(
              (log) =>
                log.idGuru === g.id ||
                log.namaGuru.trim().toLowerCase() === g.nama.trim().toLowerCase()
            );
            const gSakit = guruLogs.filter((l) => l.status === "Sakit").length;
            const gIzin = guruLogs.filter((l) => l.status === "Izin").length;
            const gAlfa = guruLogs.filter((l) => l.status === "Alpa").length;
            const gDl = guruLogs.filter((l) => l.status === "Dinas Luar").length;

            const statusPeg: Daftar1StatusPegawai =
              prev?.statusPegawai ||
              (g.statusKepegawaian === "PNS"
                ? "ASN PNS"
                : g.statusKepegawaian === "PPPK"
                ? "ASN PPPK"
                : "G. Honor");

            return {
              id: prev?.id || g.id || `guru_${idx + 1}`,
              nama: g.nama,
              ttl: prev?.ttl || "",
              nip: prev?.nip || g.nip || "-",
              noKarpeg: prev?.noKarpeg || "-",
              jenisKelamin: isFemaleGender(g.jenisKelamin) ? "P" : "L",
              agama: prev?.agama || "Islam",
              statusKawin: prev?.statusKawin || "K",
              anakDibawah18: prev?.anakDibawah18 || "-",
              ijazah: prev?.ijazah || "S1",
              tahunIjazah: prev?.tahunIjazah || "-",
              jabatan: prev?.jabatan || g.jabatan || "Guru Kelas",
              masaKerjaTahun: prev?.masaKerjaTahun || "-",
              masaKerjaBulan: prev?.masaKerjaBulan || "-",
              mulaiBekerja: prev?.mulaiBekerja || "-",
              mengajarDiKelas: prev?.mengajarDiKelas || g.mapel || "-",
              tanggalSkTerakhir: prev?.tanggalSkTerakhir || "-",
              noSkTerakhir: prev?.noSkTerakhir || "-",
              golRuang: prev?.golRuang || "-",
              gajiPokok: prev?.gajiPokok || "-",
              statusPegawai: statusPeg,
              sakit: gSakit > 0 ? String(gSakit) : "-",
              ijin: gIzin > 0 ? String(gIzin) : "-",
              alfa: gAlfa > 0 ? String(gAlfa) : "-",
              keterangan: gDl > 0 ? `DL ${gDl}x` : prev?.keterangan || "-"
            };
          })
        : draft.guruRows.map((row) => {
            const guruLogs = monthAbsenGuru.filter(
              (log) => log.namaGuru.trim().toLowerCase() === row.nama.trim().toLowerCase()
            );
            if (guruLogs.length === 0) return row;
            const gSakit = guruLogs.filter((l) => l.status === "Sakit").length;
            const gIzin = guruLogs.filter((l) => l.status === "Izin").length;
            const gAlfa = guruLogs.filter((l) => l.status === "Alpa").length;
            return {
              ...row,
              sakit: gSakit > 0 ? String(gSakit) : "-",
              ijin: gIzin > 0 ? String(gIzin) : "-",
              alfa: gAlfa > 0 ? String(gAlfa) : "-"
            };
          });

    setDraft((prev) => {
      const mergedDraft: Daftar1Record = {
        ...prev,
        muridAwalIndonesia: siswaList.length > 0 ? nextAwal : prev.muridAwalIndonesia,
        rombelCounts: siswaList.length > 0 ? nextRombel : prev.rombelCounts,
        absenSakit: sakit,
        absenIzin: izin,
        absenLain: lain,
        absenPersen: pctStr,
        absenMuridManual: false,
        absenGuruManualIds: [],
        guruRows: mergedGurus
      };
      return mergedDraft;
    });

    showToastSuccess(
      `Sinkronisasi ulang selesai (${siswaList.length} siswa, ${mergedGurus.length} guru/tendik). Data absensi tetap dapat diedit manual.`
    );
  };

  const updateAbsenMuridField = (
    field: "absenSakit" | "absenIzin" | "absenLain" | "absenPersen",
    value: number | "" | string
  ) => {
    setDraft((prev) => {
      const next = {
        ...prev,
        absenMuridManual: true,
        [field]: value
      } as Daftar1Record;

      if (field !== "absenPersen") {
        const totalMuridCount = siswaList.length || muridComputed.akhirSemua || 1;
        next.absenPersen = liveAbsenSummary.calcPctStr(
          toNum(next.absenSakit),
          toNum(next.absenIzin),
          toNum(next.absenLain),
          totalMuridCount
        );
      }
      return next;
    });
  };

  const handleResetSyncAbsenMurid = () => {
    setDraft((prev) => ({
      ...prev,
      absenMuridManual: false,
      absenSakit: liveAbsenSummary.sakit,
      absenIzin: liveAbsenSummary.izin,
      absenLain: liveAbsenSummary.lain,
      absenPersen: liveAbsenSummary.calcPctStr(
        liveAbsenSummary.sakit,
        liveAbsenSummary.izin,
        liveAbsenSummary.lain,
        muridComputed.akhirSemua
      )
    }));
    showToastSuccess("Absen murid disinkronkan ulang dari data absensi siswa.");
  };

  const updateGuruAbsenField = (
    idx: number,
    field: "sakit" | "ijin" | "alfa" | "keterangan",
    value: string
  ) => {
    setDraft((prev) => {
      const nextRows = [...prev.guruRows];
      const targetRow = nextRows[idx];
      if (!targetRow) return prev;
      nextRows[idx] = { ...targetRow, [field]: value };
      const manualIds = new Set(prev.absenGuruManualIds || []);
      if (field === "sakit" || field === "ijin" || field === "alfa") {
        manualIds.add(targetRow.id);
      }
      return {
        ...prev,
        absenGuruManualIds: Array.from(manualIds),
        guruRows: nextRows
      };
    });
  };

  const handleResetSyncAbsenGuru = () => {
    setDraft((prev) => applyAutoSyncToRecord({ ...prev, absenGuruManualIds: [] }, false));
    showToastSuccess("Absensi seluruh guru disinkronkan ulang dari Absensi Guru.");
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload: Daftar1Record = {
        ...draft,
        id: selectedBulan,
        bulanTahun: selectedBulan,
        updatedAt: Date.now()
      };
      await saveDocument(COLLECTIONS.DAFTAR_1, selectedBulan, payload);
      notifySimpanSuccess(
        `Laporan Daftar 1 bulan ${formatMonthYearLabel(selectedBulan)} berhasil disimpan.`
      );
    } catch {
      notifySimpanError("Gagal menyimpan data Daftar 1.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyFromPreviousMonth = () => {
    const others = daftar1List
      .filter((d) => d.bulanTahun !== selectedBulan)
      .sort((a, b) => (b.bulanTahun || "").localeCompare(a.bulanTahun || ""));
    if (others.length === 0) {
      showToastSuccess("Belum ada arsip Daftar 1 bulan lain yang dapat disalin.");
      return;
    }
    const source = others[0];
    setDraft({
      ...source,
      id: selectedBulan,
      bulanTahun: selectedBulan,
      titimangsaOverride: ""
    });
    showToastSuccess(`Data berhasil disalin dari arsip ${formatMonthYearLabel(source.bulanTahun)}.`);
  };

  const buildPrintableHtml = (): string => {
    const bulanLabel = formatMonthYearLabel(selectedBulan);

    const statusOptionsHtml = STATUS_SEKOLAH_OPTIONS.map((opt) => {
      const isSelected = draft.statusSekolah === opt.key;
      return `<div style="${isSelected ? "font-weight:bold;" : "text-decoration:line-through;"}">${escapeHtml(opt.label)}</div>`;
    }).join("");

    const renderMuridRowPair = (
      title: string,
      indRow: Daftar1MuridSubRow,
      asgRow: Daftar1MuridSubRow,
      indSum: { l: number; p: number; total: number },
      allTotal: number,
      showJmlPembangunan?: string
    ) => {
      const indCells = KELAS_KEYS.map(
        (k) =>
          `<td class="num">${escapeHtml(indRow[k]?.l === "" ? "" : indRow[k]?.l)}</td><td class="num">${escapeHtml(indRow[k]?.p === "" ? "" : indRow[k]?.p)}</td>`
      ).join("");
      const asgCells = KELAS_KEYS.map(
        (k) =>
          `<td class="num">${escapeHtml(asgRow[k]?.l === "" ? "" : asgRow[k]?.l)}</td><td class="num">${escapeHtml(asgRow[k]?.p === "" ? "" : asgRow[k]?.p)}</td>`
      ).join("");
      const hasAsg = KELAS_KEYS.some((k) => asgRow[k]?.l !== "" || asgRow[k]?.p !== "");
      const asgSumL = hasAsg
        ? KELAS_KEYS.reduce((s, k) => s + toNum(asgRow[k]?.l), 0)
        : "";
      const asgSumP = hasAsg
        ? KELAS_KEYS.reduce((s, k) => s + toNum(asgRow[k]?.p), 0)
        : "";

      return `
        <tr>
          <td rowspan="2" class="ket-cell">${escapeHtml(title)}</td>
          <td class="nas-cell">Indonesia</td>
          ${indCells}
          <td class="num">${indSum.l}</td>
          <td class="num">${indSum.p}</td>
          <td rowspan="2" class="num bold">${allTotal}</td>
          <td rowspan="2" class="num">${escapeHtml(showJmlPembangunan || "")}</td>
        </tr>
        <tr>
          <td class="nas-cell">Asing</td>
          ${asgCells}
          <td class="num">${asgSumL}</td>
          <td class="num">${asgSumP}</td>
        </tr>
      `;
    };

    // Composing exact 2-pane Page 1 layout matching uploaded DAFTAR I template
    const buildPage1Exact = `
      <div class="d1-page">
        <!-- TOP BLOCK TABLE -->
        <table class="d1-grid" style="margin-bottom:0;border-bottom:none;">
          <colgroup>
            <col style="width:17.5%">
            <col style="width:41.5%">
            <col style="width:41%">
          </colgroup>
          <tr>
            <td style="padding:4px 3px;vertical-align:middle;text-align:center;">
              <div style="font-size:9pt;margin-bottom:3px;">DAFTAR I</div>
              <div style="font-size:8pt;">BULAN</div>
              <div style="font-size:8.5pt;font-weight:bold;margin-bottom:6px;">${escapeHtml(bulanLabel)}</div>
              <div style="font-size:7.5pt;line-height:1.25;">BAHASA<br/>PENGANTAR<br/>${draft.bahasaPengantar.map((b) => escapeHtml(b)).join("<br/>")}</div>
            </td>
            <td style="padding:0;vertical-align:top;">
              <div style="text-align:center;font-weight:bold;font-size:9pt;padding:3px 4px;border-bottom:1px solid #000;">
                ${escapeHtml(draft.namaSekolah)}
              </div>
              <table class="inner-clean" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="width:36%;vertical-align:top;padding:5px 6px;">
                    <div style="margin-bottom:4px;">Status: *)</div>
                    <div style="padding-left:8px;line-height:1.35;">${statusOptionsHtml}</div>
                  </td>
                  <td style="width:64%;vertical-align:middle;padding:4px 6px;">
                    <table class="noborder-table" style="width:100%;">
                      <tr><td style="width:46%;">Tahun Pendirian</td><td>: ${escapeHtml(draft.tahunPendirian)}</td></tr>
                      <tr><td>N. S. S.</td><td>: ${escapeHtml(draft.nss)}</td></tr>
                      <tr><td>NPSN</td><td>: ${escapeHtml(draft.npsn)}</td></tr>
                      <tr><td>Alamat</td><td>: ${escapeHtml(draft.alamat)}</td></tr>
                      <tr><td>Desa/Kelurahan, Kecamatan</td><td>: ${escapeHtml(draft.desaKecamatan)}</td></tr>
                      <tr><td>Kabupaten</td><td>: ${escapeHtml(draft.kabupaten)}</td></tr>
                      <tr><td>Propinsi</td><td>: ${escapeHtml(draft.propinsi)}</td></tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
            <td style="padding:0;vertical-align:top;">
              <!-- SUB-TABLE A & B -->
              <table class="d1-inner" style="width:100%;border-collapse:collapse;">
                <colgroup>
                  <col style="width:28%"><col style="width:12%"><col style="width:12%">
                  <col style="width:10%"><col style="width:10%">
                  <col style="width:9%"><col style="width:9%"><col style="width:10%">
                </colgroup>
                <tr>
                  <td rowspan="2" class="bold" style="padding:2px 4px;vertical-align:middle;">A. TANAH</td>
                  <td colspan="2" class="center" style="font-size:6.8pt;">Luasnya M2</td>
                  <td colspan="2" rowspan="2" class="center" style="font-size:6.8pt;">Tahun<br/>Pembelian</td>
                  <td colspan="3" rowspan="2" class="center" style="font-size:6.8pt;">Harga Rp.</td>
                </tr>
                <tr>
                  <td class="center" style="font-size:6.2pt;">Darat/Sawah</td>
                  <td class="center" style="font-size:6.2pt;">No. Persil</td>
                </tr>
                ${draft.tanahRows
                  .map(
                    (r) => `
                  <tr>
                    <td style="padding:1px 4px;">${escapeHtml(r.label)}</td>
                    <td class="num">${escapeHtml(r.daratSawah)}</td>
                    <td class="center">${escapeHtml(r.noPersil)}</td>
                    <td colspan="2" class="center">${escapeHtml(r.tahunPembelian)}</td>
                    <td colspan="3" class="num">${escapeHtml(r.hargaRp)}</td>
                  </tr>`
                  )
                  .join("")}
                <tr>
                  <td style="padding:1px 4px;">Jumlah</td>
                  <td class="num">${escapeHtml(tanahSums.luasFormatted)}</td>
                  <td></td><td colspan="2"></td><td colspan="3"></td>
                </tr>
              </table>
              <table class="d1-inner" style="width:100%;border-collapse:collapse;border-top:none;">
                <colgroup>
                  <col style="width:28%"><col style="width:9%"><col style="width:9%">
                  <col style="width:9%"><col style="width:9%">
                  <col style="width:9%"><col style="width:9%">
                  <col style="width:9%"><col style="width:9%">
                </colgroup>
                <tr>
                  <td rowspan="2" class="bold" style="padding:2px 4px;font-size:6.8pt;">B. BANGUNAN<br/>RUANGAN</td>
                  <td colspan="2" class="center bold" style="font-size:6.8pt;">Baik</td>
                  <td colspan="2" class="center bold" style="font-size:6.8pt;">Sedang</td>
                  <td colspan="2" class="center bold" style="font-size:6.8pt;">Rusak</td>
                  <td colspan="2" class="center bold" style="font-size:6.8pt;">Jumlah</td>
                </tr>
                <tr>
                  <td class="center" style="font-size:6.2pt;">Bgn</td><td class="center" style="font-size:6.2pt;">Rgn</td>
                  <td class="center" style="font-size:6.2pt;">Bgn</td><td class="center" style="font-size:6.2pt;">Rgn</td>
                  <td class="center" style="font-size:6.2pt;">Bgn</td><td class="center" style="font-size:6.2pt;">Rgn</td>
                  <td class="center" style="font-size:6.2pt;">Bgn</td><td class="center" style="font-size:6.2pt;">Rgn</td>
                </tr>
                ${draft.bangunanRows
                  .map(
                    (r, i) => `
                  <tr>
                    <td style="padding:1px 4px;">${escapeHtml(r.label)}</td>
                    <td class="num">${escapeHtml(r.baikBgn)}</td><td class="num">${escapeHtml(r.baikRgn)}</td>
                    <td class="num">${escapeHtml(r.sedangBgn)}</td><td class="num">${escapeHtml(r.sedangRgn)}</td>
                    <td class="num">${escapeHtml(r.rusakBgn)}</td><td class="num">${escapeHtml(r.rusakRgn)}</td>
                    <td class="num">${escapeHtml(bangunanSums.rowTotals[i]?.bgn)}</td><td class="num">${escapeHtml(bangunanSums.rowTotals[i]?.rgn)}</td>
                  </tr>`
                  )
                  .join("")}
                <tr>
                  <td style="padding:1px 4px;">Jumlah</td>
                  <td class="num">${escapeHtml(bangunanSums.baikBgn)}</td><td class="num">${escapeHtml(bangunanSums.baikRgn)}</td>
                  <td class="num">${escapeHtml(bangunanSums.sedangBgn)}</td><td class="num">${escapeHtml(bangunanSums.sedangRgn)}</td>
                  <td class="num">${escapeHtml(bangunanSums.rusakBgn)}</td><td class="num">${escapeHtml(bangunanSums.rusakRgn)}</td>
                  <td class="num">${escapeHtml(bangunanSums.totalBgn)}</td><td class="num">${escapeHtml(bangunanSums.totalRgn)}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- LOWER SPLIT SECTION: LEFT MURID (59%) + RIGHT C..H (41%) -->
        <table class="d1-grid" style="margin-top:0;">
          <colgroup>
            <col style="width:59%">
            <col style="width:41%">
          </colgroup>
          <tr>
            <td style="padding:0;vertical-align:top;">
              <table class="d1-inner" style="width:100%;height:100%;border-collapse:collapse;">
                <colgroup>
                  <col style="width:20%">
                  <col style="width:8.5%">
                  ${KELAS_KEYS.map(() => `<col style="width:3.7%"><col style="width:3.7%">`).join("")}
                  <col style="width:4%">
                  <col style="width:4%">
                  <col style="width:9%">
                  <col style="width:10.1%">
                </colgroup>
                <tr>
                  <td colspan="2" rowspan="5" class="center-mid" style="font-size:8pt;">KETERANGAN</td>
                  <td colspan="16" class="center bold" style="font-size:8.5pt;padding:2px;">BANYAKNYA MURID</td>
                </tr>
                <tr>
                  <td colspan="12" class="center" style="font-size:7pt;">KELAS</td>
                  <td colspan="2" class="center" style="font-size:7pt;">Jumlah</td>
                  <td rowspan="4" class="center-mid" style="font-size:6.8pt;">Jumlah<br/>Murid<br/>Semua</td>
                  <td rowspan="4" class="center-mid" style="font-size:6.8pt;">Jml Kls<br/>Pembangun<br/>an</td>
                </tr>
                <tr>
                  ${KELAS_KEYS.map((k) => `<td colspan="2" class="center">${k}</td>`).join("")}
                  <td colspan="2" class="center">6</td>
                </tr>
                <tr>
                  ${KELAS_KEYS.map((k) => `<td colspan="2" class="center" style="font-size:6.8pt;line-height:1.1;">${escapeHtml(draft.rombelCounts[k])}<br/>Rombel</td>`).join("")}
                  <td colspan="2" class="center" style="font-size:6.8pt;line-height:1.1;">${muridComputed.totalRombel}<br/>Rombel</td>
                </tr>
                <tr>
                  ${KELAS_KEYS.map(() => `<td class="center">L</td><td class="center">P</td>`).join("")}
                  <td class="center">L</td><td class="center">P</td>
                </tr>
                ${renderMuridRowPair(
                  "Jumlah Murid Awal Bulan",
                  draft.muridAwalIndonesia,
                  draft.muridAwalAsing,
                  muridComputed.awalIndSum,
                  muridComputed.awalSemua,
                  draft.jmlKlsPembangunan
                )}
                ${renderMuridRowPair(
                  "Keluar dalam Bulan ini",
                  draft.muridKeluarIndonesia,
                  draft.muridKeluarAsing,
                  muridComputed.keluarIndSum,
                  muridComputed.keluarSemua,
                  ""
                )}
                ${renderMuridRowPair(
                  "Masuk dalam Bulan ini",
                  draft.muridMasukIndonesia,
                  draft.muridMasukAsing,
                  muridComputed.masukIndSum,
                  muridComputed.masukSemua,
                  ""
                )}
                ${renderMuridRowPair(
                  "Jumlah Murid Akhir Bulan",
                  muridComputed.akhirInd,
                  muridComputed.akhirAsg,
                  muridComputed.akhirIndSum,
                  muridComputed.akhirSemua,
                  ""
                )}
                <tr>
                  <td colspan="2" style="padding:5px 4px;font-size:7.2pt;">Jumlah pada penghabisan Bulan ini</td>
                  ${KELAS_KEYS.map(
                    (k) => `<td colspan="2" class="center">${muridComputed.penghabisanPerKelas[k]}</td>`
                  ).join("")}
                  <td colspan="2" class="center">${muridComputed.penghabisanTotal}</td>
                  <td class="center bold">${muridComputed.akhirSemua}</td>
                  <td></td>
                </tr>
              </table>
            </td>

            <!-- RIGHT PANE C..H -->
            <td style="padding:0;vertical-align:top;">
              <table class="d1-inner" style="width:100%;border-collapse:collapse;">
                <colgroup>
                  <col style="width:28%">
                  <col style="width:7%"><col style="width:7%"><col style="width:7%">
                  <col style="width:9%"><col style="width:7%"><col style="width:7%">
                  <col style="width:26%">
                </colgroup>
                <tr>
                  <td colspan="8" style="padding:2px 4px;">
                    <b>C. MENYEWA</b> &nbsp; Perbulan Rp. ${escapeHtml(draft.menyewaPerbulan || "...............")} MENUMPANG DI SD ${escapeHtml(draft.menumpangDiSd || "")}
                  </td>
                </tr>
                <tr>
                  <td colspan="8" style="padding:2px 4px;">
                    <b>D. JENIS/SIFAT BANGUNAN</b><br/>
                    <span style="font-size:6.5pt;">Isi dengan jumlah P. Permanen, SP. Semi Permanen, Dr. Darurat</span>
                  </td>
                </tr>
                <tr>
                  <td rowspan="2"></td>
                  <td rowspan="2" class="center-mid">P</td>
                  <td rowspan="2" class="center-mid">SP</td>
                  <td rowspan="2" class="center-mid">DR</td>
                  <td colspan="3" class="center" style="font-size:6.8pt;">Th. Pendirian</td>
                  <td rowspan="2" class="center-mid" style="font-size:6.8pt;">Keterangan</td>
                </tr>
                <tr>
                  <td class="center" style="font-size:6.5pt;">P</td>
                  <td class="center" style="font-size:6.5pt;">SP</td>
                  <td class="center" style="font-size:6.5pt;">DR</td>
                </tr>
                ${draft.jenisBangunanRows
                  .map(
                    (r) => `
                  <tr>
                    <td style="padding:1px 4px;${r.indent ? "padding-left:14px;" : ""}">${escapeHtml(r.label)}</td>
                    <td class="center">${escapeHtml(r.p)}</td>
                    <td class="center">${escapeHtml(r.sp)}</td>
                    <td class="center">${escapeHtml(r.dr)}</td>
                    <td class="center">${escapeHtml(r.thP)}</td>
                    <td class="center">${escapeHtml(r.thSp)}</td>
                    <td class="center">${escapeHtml(r.thDr)}</td>
                    <td class="center">${escapeHtml(r.keterangan)}</td>
                  </tr>`
                  )
                  .join("")}
                <tr>
                  <td colspan="8" style="padding:2px 4px;">
                    <b>E. PENYEDIAAN AIR BERSIH</b> &nbsp; ${escapeHtml(draft.airBersih)}
                  </td>
                </tr>
              </table>

              <!-- F. PERKAKAS -->
              <table class="d1-inner" style="width:100%;border-collapse:collapse;border-top:none;">
                <colgroup>
                  <col style="width:28%"><col style="width:18%"><col style="width:18%"><col style="width:18%"><col style="width:18%">
                </colgroup>
                <tr>
                  <td class="bold" style="padding:2px 4px;">F. PERKAKAS</td>
                  <td class="center">BAIK</td>
                  <td class="center">SEDANG</td>
                  <td class="center">RUSAK</td>
                  <td class="center">JUMLAH</td>
                </tr>
                ${draft.perkakasRows
                  .map((r) => {
                    const tot = toNum(r.baik) + toNum(r.sedang) + toNum(r.rusak);
                    return `
                      <tr>
                        <td style="padding:1px 4px;">${escapeHtml(r.nama)}</td>
                        <td class="num">${r.baik === "" ? "" : r.baik}</td>
                        <td class="num">${r.sedang === "" ? "" : r.sedang}</td>
                        <td class="num">${r.rusak === "" ? "" : r.rusak}</td>
                        <td class="num">${tot}</td>
                      </tr>`;
                  })
                  .join("")}
              </table>

              <!-- G. ABSEN MURID & H. JUMLAH PERSONAL -->
              <table class="d1-inner" style="width:100%;border-collapse:collapse;border-top:none;">
                <tr>
                  <td colspan="4" class="bold" style="padding:2px 4px;">G. ABSEN MURID</td>
                </tr>
                <tr>
                  <td class="center" style="width:24%;border-right:none;border-bottom:none;">${totalAbsenMurid}</td>
                  <td style="width:20%;border-left:none;border-bottom:none;">Orang</td>
                  <td style="width:32%;border-right:none;border-bottom:none;">Sakit &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:</td>
                  <td class="num" style="width:24%;border-left:none;border-bottom:none;">${toNum(draft.absenSakit)} Orang</td>
                </tr>
                <tr>
                  <td class="center" style="border-right:none;border-top:none;border-bottom:none;">${escapeHtml(draft.absenPersen || "0,000")}</td>
                  <td style="border-left:none;border-top:none;border-bottom:none;">%</td>
                  <td style="border-right:none;border-top:none;border-bottom:none;">Izin &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:</td>
                  <td class="num" style="border-left:none;border-top:none;border-bottom:none;">${toNum(draft.absenIzin)} Orang</td>
                </tr>
                <tr>
                  <td style="border-right:none;border-top:none;"></td>
                  <td style="border-left:none;border-top:none;"></td>
                  <td style="border-right:none;border-top:none;">Lain-lain :</td>
                  <td class="num" style="border-left:none;border-top:none;">${toNum(draft.absenLain)} Orang</td>
                </tr>
                <tr>
                  <td colspan="4" style="padding:2px 4px;">
                    <b>H. JUMLAH PERSONAL</b> &nbsp;&nbsp;: ${personalCounts.total} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; L= ${personalCounts.l} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; P= ${personalCounts.p}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <div style="font-size:7.5pt;font-weight:bold;margin-top:3px;">*) Coret yang tidak perlu</div>
      </div>
    `;

    const buildPage2Exact = `
      <div class="d1-page-break"></div>
      <div class="d1-page">
        <div style="text-align:center;font-weight:bold;font-size:9.5pt;margin-bottom:4px;font-family:'Times New Roman', serif;">
          DATA GURU ${escapeHtml(draft.namaSekolah.replace(/^SD NEGERI\s+/i, "SDN "))}
        </div>
        <table class="dg-grid">
          <thead>
            <tr>
              <th rowspan="2" style="width:2%;">No</th>
              <th rowspan="2" style="width:14%;">Nama<br/>Tempat, Tanggal lahir</th>
              <th rowspan="2" style="width:11%;">NIP<br/>No. Karpeg</th>
              <th rowspan="2" class="vert-th" style="width:2.3%;"><span>Laki-laki/<br/>Perempuan</span></th>
              <th rowspan="2" class="vert-th" style="width:2.8%;"><span>Agama</span></th>
              <th rowspan="2" class="vert-th" style="width:2.2%;"><span>Kawin/ Tak kawin</span></th>
              <th rowspan="2" class="vert-th" style="width:2.4%;"><span>Anak di bawah Umur<br/>18 Tahun</span></th>
              <th rowspan="2" style="width:4.4%;">Ijazah<br/>dan<br/>Tahun<br/>nya</th>
              <th rowspan="2" style="width:6.2%;">Jabatan<br/>Fungsional<br/>Tugas</th>
              <th rowspan="2" class="vert-th" style="width:4.8%;"><span>Masa kerja<br/>seluruhnya yang bisa<br/>dihitung untuk<br/>pensiunan</span></th>
              <th rowspan="2" class="vert-th" style="width:4.8%;"><span>Mulai bekerja di<br/>sekolah ini</span></th>
              <th rowspan="2" class="vert-th" style="width:3.2%;"><span>Mengajar di kelas</span></th>
              <th rowspan="2" style="width:13%;">Tanggal dan No. SK Terakhir</th>
              <th rowspan="2" style="width:3.4%;">Gol/<br/>Ruan<br/>g<br/>TMT</th>
              <th rowspan="2" style="width:4.8%;">Gaji<br/>Pokok</th>
              <th colspan="7">Status</th>
              <th colspan="4">Absensi</th>
            </tr>
            <tr>
              <th class="vert-th" style="width:1.9%;"><span>ASN PNS</span></th>
              <th class="vert-th" style="width:1.9%;"><span>ASN PPPK</span></th>
              <th class="vert-th" style="width:1.9%;"><span>ASN PPPK PW</span></th>
              <th class="vert-th" style="width:1.9%;"><span>G. Honor</span></th>
              <th class="vert-th" style="width:1.9%;"><span>H. Administrasi</span></th>
              <th class="vert-th" style="width:1.9%;"><span>Honor Penjaga</span></th>
              <th class="vert-th" style="width:1.9%;"><span>Honor Perpustakaan</span></th>
              <th class="vert-th" style="width:1.6%;"><span>Sakit</span></th>
              <th class="vert-th" style="width:1.6%;"><span>Ijin</span></th>
              <th class="vert-th" style="width:1.6%;"><span>Alfa</span></th>
              <th class="vert-th" style="width:2.5%;"><span>Keterangan</span></th>
            </tr>
            <tr>
              <th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th><th>9</th><th>10</th>
              <th>11</th><th>12</th><th>13</th><th>14</th><th>15</th>
              <th>16</th><th>17</th><th></th><th>18</th><th>19</th><th>20</th><th>21</th>
              <th>22</th><th>23</th><th>24</th><th>25</th>
            </tr>
          </thead>
          <tbody>
            ${draft.guruRows
              .map(
                (g, idx) => `
              <tr>
                <td class="center">${idx + 1}</td>
                <td style="text-align:left;padding:1.5px 3px;line-height:1.15;">
                  <div style="font-weight:bold;text-transform:uppercase;">${escapeHtml(g.nama)}</div>
                  <div>${escapeHtml(g.ttl)}</div>
                </td>
                <td class="center" style="line-height:1.15;">
                  <div>${escapeHtml(g.nip || "-")}</div>
                  <div>${escapeHtml(g.noKarpeg || "-")}</div>
                </td>
                <td class="center">${escapeHtml(g.jenisKelamin)}</td>
                <td class="center">${escapeHtml(g.agama || "Islam")}</td>
                <td class="center">${escapeHtml(g.statusKawin)}</td>
                <td class="center">${escapeHtml(g.anakDibawah18 || "-")}</td>
                <td class="center" style="line-height:1.15;">
                  <div>${escapeHtml(g.ijazah)}</div>
                  <div>${escapeHtml(g.tahunIjazah)}</div>
                </td>
                <td class="center" style="line-height:1.15;">${escapeHtml(g.jabatan)}</td>
                <td class="center" style="line-height:1.15;">
                  <div>${escapeHtml(g.masaKerjaTahun)}</div>
                  <div>${escapeHtml(g.masaKerjaBulan)}</div>
                </td>
                <td class="center">${escapeHtml(g.mulaiBekerja || "-")}</td>
                <td class="center">${escapeHtml(g.mengajarDiKelas || "-")}</td>
                <td class="center" style="line-height:1.15;font-size:6.3pt;">
                  <div>${escapeHtml(g.tanggalSkTerakhir || "-")}</div>
                  <div>${escapeHtml(g.noSkTerakhir || "-")}</div>
                </td>
                <td class="center">${escapeHtml(g.golRuang || "-")}</td>
                <td class="center">${escapeHtml(g.gajiPokok || "-")}</td>
                ${STATUS_PEGAWAI_COLUMNS.map(
                  (col) => `<td class="center" style="font-weight:bold;">${g.statusPegawai === col ? "&#8730;" : ""}</td>`
                ).join("")}
                <td class="center">${escapeHtml(g.sakit || "-")}</td>
                <td class="center">${escapeHtml(g.ijin || "-")}</td>
                <td class="center">${escapeHtml(g.alfa || "-")}</td>
                <td class="center">${escapeHtml(g.keterangan || "-")}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>

        <!-- SIGNATURE FOOTER -->
        <table class="ttd-table" style="width:100%;margin-top:16px;border:none;">
          <tr>
            <td style="width:32%;text-align:center;border:none;font-size:8pt;">
              <div>${escapeHtml(draft.korwilLabel)}</div>
              <div>${escapeHtml(draft.korwilWilayah)}</div>
              <div style="height:44px;"></div>
              <div style="font-weight:bold;text-decoration:underline;">${escapeHtml(draft.korwilNama)}</div>
              <div>NIP. ${escapeHtml(draft.korwilNip)}</div>
            </td>
            <td style="width:36%;border:none;"></td>
            <td style="width:32%;text-align:center;border:none;font-size:8pt;">
              <div>${escapeHtml(resolvedTitimangsa.fullTitimangsa)}</div>
              <div>${escapeHtml(draft.kepsekJabatan)}</div>
              <div style="height:44px;"></div>
              <div style="font-weight:bold;text-decoration:underline;">${escapeHtml(draft.kepsekNama)}</div>
              <div>NIP. ${escapeHtml(draft.kepsekNip)}</div>
            </td>
          </tr>
        </table>
      </div>
    `;

    return `
      <style>
        .d1-page {
          font-family: Arial, Helvetica, sans-serif;
          color: #000000;
          background: #ffffff;
          font-size: 7.2pt;
          line-height: 1.2;
        }
        .d1-page-break {
          page-break-before: always;
          break-before: page;
        }
        table.d1-grid, table.d1-inner, table.dg-grid {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 0;
        }
        table.d1-grid > tbody > tr > td,
        table.d1-inner td,
        table.dg-grid th,
        table.dg-grid td {
          border: 1px solid #000000 !important;
          background: #ffffff !important;
          color: #000000 !important;
          padding: 1.5px 3px;
          vertical-align: middle;
          font-size: 7pt;
        }
        table.noborder-table td {
          border: none !important;
          padding: 0.5px 2px !important;
          font-size: 7pt !important;
        }
        table.inner-clean td {
          border: none !important;
        }
        table.dg-grid th {
          font-weight: normal;
          text-align: center;
          font-size: 6.5pt;
          padding: 2px 1.5px;
        }
        .vert-th {
          height: 92px;
          vertical-align: middle !important;
          padding: 2px 1px !important;
        }
        .vert-th span {
          display: inline-block;
          writing-mode: vertical-rl;
          transform: rotate(180deg);
          white-space: normal;
          line-height: 1.05;
          font-size: 6.3pt;
          max-height: 88px;
        }
        .center { text-align: center; }
        .center-mid { text-align: center; vertical-align: middle; }
        .num { text-align: center; }
        .bold { font-weight: bold; }
        .ket-cell { text-align: left; padding: 3px 4px !important; }
        .nas-cell { text-align: center; font-size: 6.8pt; }
      </style>
      ${buildPage1Exact}
      ${buildPage2Exact}
    `;
  };

  const handlePrintPdf = () => {
    const html = buildPrintableHtml();
    printHtmlDocument(
      html,
      `DAFTAR 1 - ${draft.namaSekolah} - ${formatMonthYearLabel(selectedBulan)}`,
      "landscape"
    );
  };

  const handleExportWord = () => {
    const html = buildPrintableHtml();
    downloadWordDocument(
      html,
      `Daftar_1_${selectedBulan}`,
      `DAFTAR 1 ${formatMonthYearLabel(selectedBulan)}`,
      "landscape"
    );
  };

  const handleExportExcel = async () => {
    try {
      const wb = createExcelWorkbook();
      const bulanLabel = formatMonthYearLabel(selectedBulan);
      const borderBlack = makeThinBorder("FF000000");

      // ============================================================
      // SHEET 1: DAFTAR I (27 Kolom A..AA sesuai format cetak resmi)
      // ============================================================
      const ws1 = wb.addWorksheet("DAFTAR I");
      ws1.views = [{ showGridLines: true }];

      // Column widths matching 59% Left (Cols 1..18) + 41% Right (Cols 19..27)
      const s1Widths = [
        24, // 1: A - Keterangan
        10.5, // 2: B - Nasionalitas
        4.3, 4.3, // 3-4: I (L, P)
        4.3, 4.3, // 5-6: II (L, P)
        4.3, 4.3, // 7-8: III (L, P)
        4.3, 4.3, // 9-10: IV (L, P)
        4.3, 4.3, // 11-12: V (L, P)
        4.3, 4.3, // 13-14: VI (L, P)
        5, 5, // 15-16: Jml L, P
        9, // 17: Jumlah Murid Semua
        10, // 18: Jml Kls Pembangunan
        16, // 19: S - Label A..F
        6.2, // 20: T
        6.2, // 21: U
        6.2, // 22: V
        6.2, // 23: W
        6.2, // 24: X
        6.2, // 25: Y
        6.2, // 26: Z
        11 // 27: AA
      ];
      s1Widths.forEach((w, i) => {
        ws1.getColumn(i + 1).width = w;
      });

      // --- TOP-RIGHT PANE: A. TANAH & B. BANGUNAN RUANGAN (Cols 19..27) ---
      let rTopRight = 1;
      ws1.mergeCells(rTopRight, 19, rTopRight + 1, 19);
      ws1.getCell(rTopRight, 19).value = "A. TANAH";
      ws1.getCell(rTopRight, 19).font = { name: "Arial", size: 8, bold: true };
      ws1.getCell(rTopRight, 19).alignment = { horizontal: "left", vertical: "middle" };

      ws1.mergeCells(rTopRight, 20, rTopRight, 21);
      ws1.getCell(rTopRight, 20).value = "Luasnya M2";
      ws1.getCell(rTopRight, 20).font = { name: "Arial", size: 7.5 };
      ws1.getCell(rTopRight, 20).alignment = { horizontal: "center", vertical: "middle" };

      ws1.mergeCells(rTopRight, 22, rTopRight + 1, 23);
      ws1.getCell(rTopRight, 22).value = "Tahun\nPembelian";
      ws1.getCell(rTopRight, 22).font = { name: "Arial", size: 7.5 };
      ws1.getCell(rTopRight, 22).alignment = { horizontal: "center", vertical: "middle", wrapText: true };

      ws1.mergeCells(rTopRight, 24, rTopRight + 1, 27);
      ws1.getCell(rTopRight, 24).value = "Harga Rp.";
      ws1.getCell(rTopRight, 24).font = { name: "Arial", size: 7.5 };
      ws1.getCell(rTopRight, 24).alignment = { horizontal: "center", vertical: "middle" };

      ws1.getCell(rTopRight + 1, 20).value = "Darat/Sawah";
      ws1.getCell(rTopRight + 1, 20).font = { name: "Arial", size: 7 };
      ws1.getCell(rTopRight + 1, 20).alignment = { horizontal: "center", vertical: "middle" };
      ws1.getCell(rTopRight + 1, 21).value = "No. Persil";
      ws1.getCell(rTopRight + 1, 21).font = { name: "Arial", size: 7 };
      ws1.getCell(rTopRight + 1, 21).alignment = { horizontal: "center", vertical: "middle" };
      rTopRight += 2;

      draft.tanahRows.forEach((tr) => {
        ws1.getCell(rTopRight, 19).value = tr.label;
        ws1.getCell(rTopRight, 19).font = { name: "Arial", size: 8 };
        ws1.getCell(rTopRight, 19).alignment = { horizontal: "left", vertical: "middle" };

        ws1.getCell(rTopRight, 20).value = tr.daratSawah || "";
        ws1.getCell(rTopRight, 20).font = { name: "Arial", size: 8 };
        ws1.getCell(rTopRight, 20).alignment = { horizontal: "center", vertical: "middle" };

        ws1.getCell(rTopRight, 21).value = tr.noPersil || "";
        ws1.getCell(rTopRight, 21).font = { name: "Arial", size: 8 };
        ws1.getCell(rTopRight, 21).alignment = { horizontal: "center", vertical: "middle" };

        ws1.mergeCells(rTopRight, 22, rTopRight, 23);
        ws1.getCell(rTopRight, 22).value = tr.tahunPembelian || "";
        ws1.getCell(rTopRight, 22).font = { name: "Arial", size: 8 };
        ws1.getCell(rTopRight, 22).alignment = { horizontal: "center", vertical: "middle" };

        ws1.mergeCells(rTopRight, 24, rTopRight, 27);
        ws1.getCell(rTopRight, 24).value = tr.hargaRp || "";
        ws1.getCell(rTopRight, 24).font = { name: "Arial", size: 8 };
        ws1.getCell(rTopRight, 24).alignment = { horizontal: "center", vertical: "middle" };
        rTopRight++;
      });

      // Jumlah Tanah
      ws1.getCell(rTopRight, 19).value = "Jumlah";
      ws1.getCell(rTopRight, 19).font = { name: "Arial", size: 8 };
      ws1.getCell(rTopRight, 20).value = tanahSums.luasFormatted || "";
      ws1.getCell(rTopRight, 20).font = { name: "Arial", size: 8 };
      ws1.getCell(rTopRight, 20).alignment = { horizontal: "center", vertical: "middle" };
      ws1.mergeCells(rTopRight, 22, rTopRight, 23);
      ws1.mergeCells(rTopRight, 24, rTopRight, 27);
      rTopRight++;

      // B. BANGUNAN RUANGAN
      ws1.mergeCells(rTopRight, 19, rTopRight + 1, 19);
      ws1.getCell(rTopRight, 19).value = "B. BANGUNAN\nRUANGAN";
      ws1.getCell(rTopRight, 19).font = { name: "Arial", size: 7.5, bold: true };
      ws1.getCell(rTopRight, 19).alignment = { horizontal: "left", vertical: "middle", wrapText: true };

      const bGroups = ["Baik", "Sedang", "Rusak", "Jumlah"];
      bGroups.forEach((lbl, idx) => {
        const cStart = 20 + idx * 2;
        ws1.mergeCells(rTopRight, cStart, rTopRight, cStart + 1);
        ws1.getCell(rTopRight, cStart).value = lbl;
        ws1.getCell(rTopRight, cStart).font = { name: "Arial", size: 7.5, bold: true };
        ws1.getCell(rTopRight, cStart).alignment = { horizontal: "center", vertical: "middle" };

        ws1.getCell(rTopRight + 1, cStart).value = "Bgn";
        ws1.getCell(rTopRight + 1, cStart).font = { name: "Arial", size: 7 };
        ws1.getCell(rTopRight + 1, cStart).alignment = { horizontal: "center", vertical: "middle" };

        ws1.getCell(rTopRight + 1, cStart + 1).value = "Rgn";
        ws1.getCell(rTopRight + 1, cStart + 1).font = { name: "Arial", size: 7 };
        ws1.getCell(rTopRight + 1, cStart + 1).alignment = { horizontal: "center", vertical: "middle" };
      });
      rTopRight += 2;

      draft.bangunanRows.forEach((br, idx) => {
        const vals = [
          br.label,
          br.baikBgn, br.baikRgn,
          br.sedangBgn, br.sedangRgn,
          br.rusakBgn, br.rusakRgn,
          bangunanSums.rowTotals[idx]?.bgn || "", bangunanSums.rowTotals[idx]?.rgn || ""
        ];
        vals.forEach((v, ci) => {
          const cell = ws1.getCell(rTopRight, 19 + ci);
          cell.value = v;
          cell.font = { name: "Arial", size: 8 };
          cell.alignment = { horizontal: ci === 0 ? "left" : "center", vertical: "middle" };
        });
        rTopRight++;
      });

      const bTotals = [
        "Jumlah",
        bangunanSums.baikBgn, bangunanSums.baikRgn,
        bangunanSums.sedangBgn, bangunanSums.sedangRgn,
        bangunanSums.rusakBgn, bangunanSums.rusakRgn,
        bangunanSums.totalBgn, bangunanSums.totalRgn
      ];
      bTotals.forEach((v, ci) => {
        const cell = ws1.getCell(rTopRight, 19 + ci);
        cell.value = v;
        cell.font = { name: "Arial", size: 8 };
        cell.alignment = { horizontal: ci === 0 ? "left" : "center", vertical: "middle" };
      });
      const topBlockEndRow = Math.max(12, rTopRight);
      applyGridBorders(ws1, 1, 19, topBlockEndRow, 27, "FF000000");

      // --- TOP-LEFT PANE: DAFTAR I & IDENTITAS SEKOLAH (Cols 1..18, Rows 1..topBlockEndRow) ---
      ws1.mergeCells(1, 1, topBlockEndRow, 3);
      const d1TitleCell = ws1.getCell(1, 1);
      d1TitleCell.value = `DAFTAR I\nBULAN\n${bulanLabel}\nBAHASA\nPENGANTAR\n${draft.bahasaPengantar.join("\n")}`;
      d1TitleCell.font = { name: "Arial", size: 8.5, bold: true };
      d1TitleCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      applyGridBorders(ws1, 1, 1, topBlockEndRow, 3, "FF000000");

      // School Header (Row 1, Cols 4..18)
      ws1.mergeCells(1, 4, 1, 18);
      const schoolCell = ws1.getCell(1, 4);
      schoolCell.value = draft.namaSekolah;
      schoolCell.font = { name: "Arial", size: 9.5, bold: true };
      schoolCell.alignment = { horizontal: "center", vertical: "middle" };
      applyGridBorders(ws1, 1, 4, 1, 18, "FF000000");

      // Status Sekolah (Rows 2..topBlockEndRow, Cols 4..7) & School Info (Cols 8..18)
      ws1.mergeCells(2, 4, 2, 7);
      ws1.getCell(2, 4).value = "Status: *)";
      ws1.getCell(2, 4).font = { name: "Arial", size: 8 };
      ws1.getCell(2, 4).alignment = { horizontal: "left", vertical: "middle" };

      STATUS_SEKOLAH_OPTIONS.forEach((opt, idx) => {
        const r = 4 + idx;
        if (r <= topBlockEndRow) {
          ws1.mergeCells(r, 4, r, 7);
          const c = ws1.getCell(r, 4);
          c.value = `   ${opt.label}`;
          const isSel = draft.statusSekolah === opt.key;
          c.font = { name: "Arial", size: 8, bold: isSel, strike: !isSel };
          c.alignment = { horizontal: "left", vertical: "middle" };
        }
      });

      const schoolMetaLines: Array<[string, string]> = [
        ["Tahun Pendirian", draft.tahunPendirian || "-"],
        ["N. S. S.", draft.nss || "-"],
        ["NPSN", draft.npsn || "-"],
        ["Alamat", draft.alamat || "-"],
        ["Desa/Kelurahan, Kecamatan", draft.desaKecamatan || "-"],
        ["Kabupaten", draft.kabupaten || "-"],
        ["Propinsi", draft.propinsi || "-"]
      ];
      schoolMetaLines.forEach(([lbl, val], idx) => {
        const r = 3 + idx;
        if (r <= topBlockEndRow) {
          ws1.mergeCells(r, 8, r, 11);
          ws1.getCell(r, 8).value = lbl;
          ws1.getCell(r, 8).font = { name: "Arial", size: 8 };
          ws1.getCell(r, 8).alignment = { horizontal: "left", vertical: "middle" };

          ws1.mergeCells(r, 12, r, 18);
          ws1.getCell(r, 12).value = `: ${val}`;
          ws1.getCell(r, 12).font = { name: "Arial", size: 8 };
          ws1.getCell(r, 12).alignment = { horizontal: "left", vertical: "middle" };
        }
      });

      // Outer box border around D2:R{topBlockEndRow} without inner grid lines
      for (let r = 2; r <= topBlockEndRow; r++) {
        for (let c = 4; c <= 18; c++) {
          const b: Partial<ExcelJS.Borders> = {};
          if (r === 2) b.top = { style: "thin", color: { argb: "FF000000" } };
          if (r === topBlockEndRow) b.bottom = { style: "thin", color: { argb: "FF000000" } };
          if (c === 4) b.left = { style: "thin", color: { argb: "FF000000" } };
          if (c === 18) b.right = { style: "thin", color: { argb: "FF000000" } };
          ws1.getCell(r, c).border = b;
        }
      }

      // --- BOTTOM-RIGHT PANE: C..H (Cols 19..27, starting topBlockEndRow + 1) ---
      const bottomStartRow = topBlockEndRow + 1;
      let rBotRight = bottomStartRow;

      // C. MENYEWA
      ws1.mergeCells(rBotRight, 19, rBotRight, 27);
      ws1.getCell(rBotRight, 19).value = `C. MENYEWA   Perbulan Rp. ${draft.menyewaPerbulan || "..............."}   MENUMPANG DI SD ${draft.menumpangDiSd || ""}`;
      ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 8, bold: true };
      ws1.getCell(rBotRight, 19).alignment = { horizontal: "left", vertical: "middle" };
      applyGridBorders(ws1, rBotRight, 19, rBotRight, 27, "FF000000");
      rBotRight++;

      // D. JENIS/SIFAT BANGUNAN
      ws1.mergeCells(rBotRight, 19, rBotRight, 27);
      ws1.getCell(rBotRight, 19).value = "D. JENIS/SIFAT BANGUNAN\nIsi dengan jumlah P. Permanen, SP. Semi Permanen, Dr. Darurat";
      ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 7.5, bold: true };
      ws1.getCell(rBotRight, 19).alignment = { horizontal: "left", vertical: "middle", wrapText: true };
      ws1.getRow(rBotRight).height = 24;
      applyGridBorders(ws1, rBotRight, 19, rBotRight, 27, "FF000000");
      rBotRight++;

      // D Header (2 rows)
      const dHdrStart = rBotRight;
      ws1.mergeCells(rBotRight, 19, rBotRight + 1, 19);
      ws1.mergeCells(rBotRight, 20, rBotRight + 1, 20);
      ws1.getCell(rBotRight, 20).value = "P";
      ws1.mergeCells(rBotRight, 21, rBotRight + 1, 21);
      ws1.getCell(rBotRight, 21).value = "SP";
      ws1.mergeCells(rBotRight, 22, rBotRight + 1, 22);
      ws1.getCell(rBotRight, 22).value = "DR";
      ws1.mergeCells(rBotRight, 23, rBotRight, 25);
      ws1.getCell(rBotRight, 23).value = "Th. Pendirian";
      ws1.mergeCells(rBotRight, 26, rBotRight + 1, 27);
      ws1.getCell(rBotRight, 26).value = "Keterangan";

      [20, 21, 22, 23, 26].forEach((c) => {
        ws1.getCell(rBotRight, c).font = { name: "Arial", size: 7.5 };
        ws1.getCell(rBotRight, c).alignment = { horizontal: "center", vertical: "middle" };
      });
      ["P", "SP", "DR"].forEach((lbl, idx) => {
        const c = ws1.getCell(rBotRight + 1, 23 + idx);
        c.value = lbl;
        c.font = { name: "Arial", size: 7 };
        c.alignment = { horizontal: "center", vertical: "middle" };
      });
      rBotRight += 2;

      draft.jenisBangunanRows.forEach((jb) => {
        ws1.getCell(rBotRight, 19).value = jb.indent ? `   ${jb.label}` : jb.label;
        ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 7.5 };
        ws1.getCell(rBotRight, 19).alignment = { horizontal: "left", vertical: "middle" };

        [jb.p, jb.sp, jb.dr, jb.thP, jb.thSp, jb.thDr].forEach((v, idx) => {
          const c = ws1.getCell(rBotRight, 20 + idx);
          c.value = v || "";
          c.font = { name: "Arial", size: 7.5 };
          c.alignment = { horizontal: "center", vertical: "middle" };
        });

        ws1.mergeCells(rBotRight, 26, rBotRight, 27);
        ws1.getCell(rBotRight, 26).value = jb.keterangan || "";
        ws1.getCell(rBotRight, 26).font = { name: "Arial", size: 7.5 };
        ws1.getCell(rBotRight, 26).alignment = { horizontal: "center", vertical: "middle" };
        rBotRight++;
      });
      applyGridBorders(ws1, dHdrStart, 19, rBotRight - 1, 27, "FF000000");

      // E. PENYEDIAAN AIR BERSIH
      ws1.mergeCells(rBotRight, 19, rBotRight, 27);
      ws1.getCell(rBotRight, 19).value = `E. PENYEDIAAN AIR BERSIH   ${draft.airBersih || "-"}`;
      ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 8, bold: true };
      ws1.getCell(rBotRight, 19).alignment = { horizontal: "left", vertical: "middle" };
      applyGridBorders(ws1, rBotRight, 19, rBotRight, 27, "FF000000");
      rBotRight++;

      // F. PERKAKAS
      const fStart = rBotRight;
      ws1.getCell(rBotRight, 19).value = "F. PERKAKAS";
      ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 8, bold: true };
      const fColHeads = [
        { c1: 20, c2: 21, lbl: "BAIK" },
        { c1: 22, c2: 23, lbl: "SEDANG" },
        { c1: 24, c2: 25, lbl: "RUSAK" },
        { c1: 26, c2: 27, lbl: "JUMLAH" }
      ];
      fColHeads.forEach((h) => {
        ws1.mergeCells(rBotRight, h.c1, rBotRight, h.c2);
        const c = ws1.getCell(rBotRight, h.c1);
        c.value = h.lbl;
        c.font = { name: "Arial", size: 7.5, bold: true };
        c.alignment = { horizontal: "center", vertical: "middle" };
      });
      rBotRight++;

      draft.perkakasRows.forEach((pk) => {
        const tot = toNum(pk.baik) + toNum(pk.sedang) + toNum(pk.rusak);
        ws1.getCell(rBotRight, 19).value = pk.nama;
        ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 8 };
        ws1.getCell(rBotRight, 19).alignment = { horizontal: "left", vertical: "middle" };

        const fVals = [
          { c1: 20, c2: 21, val: pk.baik === "" ? "" : pk.baik },
          { c1: 22, c2: 23, val: pk.sedang === "" ? "" : pk.sedang },
          { c1: 24, c2: 25, val: pk.rusak === "" ? "" : pk.rusak },
          { c1: 26, c2: 27, val: tot }
        ];
        fVals.forEach((fv) => {
          ws1.mergeCells(rBotRight, fv.c1, rBotRight, fv.c2);
          const c = ws1.getCell(rBotRight, fv.c1);
          c.value = fv.val;
          c.font = { name: "Arial", size: 8 };
          c.alignment = { horizontal: "center", vertical: "middle" };
        });
        rBotRight++;
      });
      applyGridBorders(ws1, fStart, 19, rBotRight - 1, 27, "FF000000");

      // G. ABSEN MURID (Header + 3 rows)
      const gStart = rBotRight;
      ws1.mergeCells(rBotRight, 19, rBotRight, 27);
      ws1.getCell(rBotRight, 19).value = "G. ABSEN MURID";
      ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 8, bold: true };
      ws1.getCell(rBotRight, 19).alignment = { horizontal: "left", vertical: "middle" };
      applyGridBorders(ws1, rBotRight, 19, rBotRight, 27, "FF000000");
      rBotRight++;

      const gRowsData = [
        [String(totalAbsenMurid), "Orang", "Sakit :", `${toNum(draft.absenSakit)} Orang`],
        [draft.absenPersen || "0,000", "%", "Izin :", `${toNum(draft.absenIzin)} Orang`],
        ["", "", "Lain-lain :", `${toNum(draft.absenLain)} Orang`]
      ];
      gRowsData.forEach((gr, gIdx) => {
        ws1.mergeCells(rBotRight, 19, rBotRight, 20);
        ws1.getCell(rBotRight, 19).value = gr[0];
        ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 8 };
        ws1.getCell(rBotRight, 19).alignment = { horizontal: "center", vertical: "middle" };

        ws1.mergeCells(rBotRight, 21, rBotRight, 22);
        ws1.getCell(rBotRight, 21).value = gr[1];
        ws1.getCell(rBotRight, 21).font = { name: "Arial", size: 8 };
        ws1.getCell(rBotRight, 21).alignment = { horizontal: "left", vertical: "middle" };

        ws1.mergeCells(rBotRight, 23, rBotRight, 24);
        ws1.getCell(rBotRight, 23).value = gr[2];
        ws1.getCell(rBotRight, 23).font = { name: "Arial", size: 8 };
        ws1.getCell(rBotRight, 23).alignment = { horizontal: "left", vertical: "middle" };

        ws1.mergeCells(rBotRight, 25, rBotRight, 27);
        ws1.getCell(rBotRight, 25).value = gr[3];
        ws1.getCell(rBotRight, 25).font = { name: "Arial", size: 8 };
        ws1.getCell(rBotRight, 25).alignment = { horizontal: "right", vertical: "middle" };

        // Outer border for G box
        for (let c = 19; c <= 27; c++) {
          const b: Partial<ExcelJS.Borders> = {};
          if (gIdx === 0) b.top = { style: "thin", color: { argb: "FF000000" } };
          if (gIdx === gRowsData.length - 1) b.bottom = { style: "thin", color: { argb: "FF000000" } };
          if (c === 19) b.left = { style: "thin", color: { argb: "FF000000" } };
          if (c === 27) b.right = { style: "thin", color: { argb: "FF000000" } };
          ws1.getCell(rBotRight, c).border = b;
        }
        rBotRight++;
      });

      // H. JUMLAH PERSONAL
      ws1.mergeCells(rBotRight, 19, rBotRight, 27);
      ws1.getCell(rBotRight, 19).value = `H. JUMLAH PERSONAL  : ${personalCounts.total}        L = ${personalCounts.l}      P = ${personalCounts.p}`;
      ws1.getCell(rBotRight, 19).font = { name: "Arial", size: 8, bold: true };
      ws1.getCell(rBotRight, 19).alignment = { horizontal: "left", vertical: "middle" };
      applyGridBorders(ws1, rBotRight, 19, rBotRight, 27, "FF000000");
      const bottomEndRow = Math.max(rBotRight, bottomStartRow + 24);

      // --- BOTTOM-LEFT PANE: BANYAKNYA MURID (Cols 1..18, Rows bottomStartRow..bottomEndRow) ---
      ws1.mergeCells(bottomStartRow, 1, bottomStartRow + 4, 2);
      ws1.getCell(bottomStartRow, 1).value = "KETERANGAN";
      ws1.getCell(bottomStartRow, 1).font = { name: "Arial", size: 8.5 };
      ws1.getCell(bottomStartRow, 1).alignment = { horizontal: "center", vertical: "middle" };

      ws1.mergeCells(bottomStartRow, 3, bottomStartRow, 18);
      ws1.getCell(bottomStartRow, 3).value = "BANYAKNYA MURID";
      ws1.getCell(bottomStartRow, 3).font = { name: "Arial", size: 8.5, bold: true };
      ws1.getCell(bottomStartRow, 3).alignment = { horizontal: "center", vertical: "middle" };

      ws1.mergeCells(bottomStartRow + 1, 3, bottomStartRow + 1, 14);
      ws1.getCell(bottomStartRow + 1, 3).value = "KELAS";
      ws1.getCell(bottomStartRow + 1, 3).font = { name: "Arial", size: 7.5 };
      ws1.getCell(bottomStartRow + 1, 3).alignment = { horizontal: "center", vertical: "middle" };

      ws1.mergeCells(bottomStartRow + 1, 15, bottomStartRow + 1, 16);
      ws1.getCell(bottomStartRow + 1, 15).value = "Jumlah";
      ws1.getCell(bottomStartRow + 1, 15).font = { name: "Arial", size: 7.5 };
      ws1.getCell(bottomStartRow + 1, 15).alignment = { horizontal: "center", vertical: "middle" };

      ws1.mergeCells(bottomStartRow + 1, 17, bottomStartRow + 4, 17);
      ws1.getCell(bottomStartRow + 1, 17).value = "Jumlah\nMurid\nSemua";
      ws1.getCell(bottomStartRow + 1, 17).font = { name: "Arial", size: 7.5 };
      ws1.getCell(bottomStartRow + 1, 17).alignment = { horizontal: "center", vertical: "middle", wrapText: true };

      ws1.mergeCells(bottomStartRow + 1, 18, bottomStartRow + 4, 18);
      ws1.getCell(bottomStartRow + 1, 18).value = "Jml Kls\nPembangun\nan";
      ws1.getCell(bottomStartRow + 1, 18).font = { name: "Arial", size: 7.5 };
      ws1.getCell(bottomStartRow + 1, 18).alignment = { horizontal: "center", vertical: "middle", wrapText: true };

      KELAS_KEYS.forEach((k, idx) => {
        const cStart = 3 + idx * 2;
        ws1.mergeCells(bottomStartRow + 2, cStart, bottomStartRow + 2, cStart + 1);
        ws1.getCell(bottomStartRow + 2, cStart).value = k;
        ws1.getCell(bottomStartRow + 2, cStart).font = { name: "Arial", size: 8 };
        ws1.getCell(bottomStartRow + 2, cStart).alignment = { horizontal: "center", vertical: "middle" };

        ws1.mergeCells(bottomStartRow + 3, cStart, bottomStartRow + 3, cStart + 1);
        ws1.getCell(bottomStartRow + 3, cStart).value = `${draft.rombelCounts[k]}\nRombel`;
        ws1.getCell(bottomStartRow + 3, cStart).font = { name: "Arial", size: 7 };
        ws1.getCell(bottomStartRow + 3, cStart).alignment = { horizontal: "center", vertical: "middle", wrapText: true };

        ws1.getCell(bottomStartRow + 4, cStart).value = "L";
        ws1.getCell(bottomStartRow + 4, cStart).font = { name: "Arial", size: 7.5 };
        ws1.getCell(bottomStartRow + 4, cStart).alignment = { horizontal: "center", vertical: "middle" };

        ws1.getCell(bottomStartRow + 4, cStart + 1).value = "P";
        ws1.getCell(bottomStartRow + 4, cStart + 1).font = { name: "Arial", size: 7.5 };
        ws1.getCell(bottomStartRow + 4, cStart + 1).alignment = { horizontal: "center", vertical: "middle" };
      });

      ws1.mergeCells(bottomStartRow + 2, 15, bottomStartRow + 2, 16);
      ws1.getCell(bottomStartRow + 2, 15).value = 6;
      ws1.getCell(bottomStartRow + 2, 15).font = { name: "Arial", size: 8 };
      ws1.getCell(bottomStartRow + 2, 15).alignment = { horizontal: "center", vertical: "middle" };

      ws1.mergeCells(bottomStartRow + 3, 15, bottomStartRow + 3, 16);
      ws1.getCell(bottomStartRow + 3, 15).value = `${muridComputed.totalRombel}\nRombel`;
      ws1.getCell(bottomStartRow + 3, 15).font = { name: "Arial", size: 7 };
      ws1.getCell(bottomStartRow + 3, 15).alignment = { horizontal: "center", vertical: "middle", wrapText: true };

      ws1.getCell(bottomStartRow + 4, 15).value = "L";
      ws1.getCell(bottomStartRow + 4, 15).font = { name: "Arial", size: 7.5 };
      ws1.getCell(bottomStartRow + 4, 15).alignment = { horizontal: "center", vertical: "middle" };
      ws1.getCell(bottomStartRow + 4, 16).value = "P";
      ws1.getCell(bottomStartRow + 4, 16).font = { name: "Arial", size: 7.5 };
      ws1.getCell(bottomStartRow + 4, 16).alignment = { horizontal: "center", vertical: "middle" };
      ws1.getRow(bottomStartRow + 3).height = 24;

      // Student Data Pairs (4 pairs distributed cleanly down to bottomEndRow - 2)
      const dataAreaStart = bottomStartRow + 5;
      const totalDataRows = bottomEndRow - dataAreaStart + 1;
      const pairSpan = Math.max(2, Math.floor((totalDataRows - 2) / 4));
      const indSpan = Math.max(1, Math.ceil(pairSpan / 2));
      const asgSpan = Math.max(1, pairSpan - indSpan);

      const muridPairSpecs = [
        {
          title: "Jumlah Murid Awal Bulan",
          indRow: draft.muridAwalIndonesia,
          asgRow: draft.muridAwalAsing,
          indSum: muridComputed.awalIndSum,
          allTotal: muridComputed.awalSemua,
          klsPmb: draft.jmlKlsPembangunan || ""
        },
        {
          title: "Keluar dalam Bulan ini",
          indRow: draft.muridKeluarIndonesia,
          asgRow: draft.muridKeluarAsing,
          indSum: muridComputed.keluarIndSum,
          allTotal: muridComputed.keluarSemua,
          klsPmb: ""
        },
        {
          title: "Masuk dalam Bulan ini",
          indRow: draft.muridMasukIndonesia,
          asgRow: draft.muridMasukAsing,
          indSum: muridComputed.masukIndSum,
          allTotal: muridComputed.masukSemua,
          klsPmb: ""
        },
        {
          title: "Jumlah Murid Akhir Bulan",
          indRow: muridComputed.akhirInd,
          asgRow: muridComputed.akhirAsg,
          indSum: muridComputed.akhirIndSum,
          allTotal: muridComputed.akhirSemua,
          klsPmb: ""
        }
      ];

      let currLeftRow = dataAreaStart;
      muridPairSpecs.forEach((pair) => {
        const pStart = currLeftRow;
        const pEnd = pStart + indSpan + asgSpan - 1;
        const indEnd = pStart + indSpan - 1;
        const asgStart = indEnd + 1;

        ws1.mergeCells(pStart, 1, pEnd, 1);
        ws1.getCell(pStart, 1).value = pair.title;
        ws1.getCell(pStart, 1).font = { name: "Arial", size: 8 };
        ws1.getCell(pStart, 1).alignment = { horizontal: "left", vertical: "middle", wrapText: true };

        // Indonesia
        if (indEnd > pStart) ws1.mergeCells(pStart, 2, indEnd, 2);
        ws1.getCell(pStart, 2).value = "Indonesia";
        ws1.getCell(pStart, 2).font = { name: "Arial", size: 7.5 };
        ws1.getCell(pStart, 2).alignment = { horizontal: "center", vertical: "middle", wrapText: true };

        KELAS_KEYS.forEach((k, idx) => {
          const cL = 3 + idx * 2;
          const cP = cL + 1;
          if (indEnd > pStart) {
            ws1.mergeCells(pStart, cL, indEnd, cL);
            ws1.mergeCells(pStart, cP, indEnd, cP);
          }
          const vL = pair.indRow[k]?.l;
          const vP = pair.indRow[k]?.p;
          ws1.getCell(pStart, cL).value = vL === "" ? "" : vL;
          ws1.getCell(pStart, cL).font = { name: "Arial", size: 8 };
          ws1.getCell(pStart, cL).alignment = { horizontal: "center", vertical: "middle" };
          ws1.getCell(pStart, cP).value = vP === "" ? "" : vP;
          ws1.getCell(pStart, cP).font = { name: "Arial", size: 8 };
          ws1.getCell(pStart, cP).alignment = { horizontal: "center", vertical: "middle" };
        });

        if (indEnd > pStart) {
          ws1.mergeCells(pStart, 15, indEnd, 15);
          ws1.mergeCells(pStart, 16, indEnd, 16);
        }
        ws1.getCell(pStart, 15).value = pair.indSum.l;
        ws1.getCell(pStart, 15).font = { name: "Arial", size: 8 };
        ws1.getCell(pStart, 15).alignment = { horizontal: "center", vertical: "middle" };
        ws1.getCell(pStart, 16).value = pair.indSum.p;
        ws1.getCell(pStart, 16).font = { name: "Arial", size: 8 };
        ws1.getCell(pStart, 16).alignment = { horizontal: "center", vertical: "middle" };

        // Asing
        if (pEnd > asgStart) ws1.mergeCells(asgStart, 2, pEnd, 2);
        ws1.getCell(asgStart, 2).value = "Asing";
        ws1.getCell(asgStart, 2).font = { name: "Arial", size: 7.5 };
        ws1.getCell(asgStart, 2).alignment = { horizontal: "center", vertical: "middle" };

        const hasAsg = KELAS_KEYS.some((k) => pair.asgRow[k]?.l !== "" || pair.asgRow[k]?.p !== "");
        const asgSumL = hasAsg ? KELAS_KEYS.reduce((s, k) => s + toNum(pair.asgRow[k]?.l), 0) : "";
        const asgSumP = hasAsg ? KELAS_KEYS.reduce((s, k) => s + toNum(pair.asgRow[k]?.p), 0) : "";

        KELAS_KEYS.forEach((k, idx) => {
          const cL = 3 + idx * 2;
          const cP = cL + 1;
          if (pEnd > asgStart) {
            ws1.mergeCells(asgStart, cL, pEnd, cL);
            ws1.mergeCells(asgStart, cP, pEnd, cP);
          }
          const vL = pair.asgRow[k]?.l;
          const vP = pair.asgRow[k]?.p;
          ws1.getCell(asgStart, cL).value = vL === "" ? "" : vL;
          ws1.getCell(asgStart, cL).font = { name: "Arial", size: 8 };
          ws1.getCell(asgStart, cL).alignment = { horizontal: "center", vertical: "middle" };
          ws1.getCell(asgStart, cP).value = vP === "" ? "" : vP;
          ws1.getCell(asgStart, cP).font = { name: "Arial", size: 8 };
          ws1.getCell(asgStart, cP).alignment = { horizontal: "center", vertical: "middle" };
        });

        if (pEnd > asgStart) {
          ws1.mergeCells(asgStart, 15, pEnd, 15);
          ws1.mergeCells(asgStart, 16, pEnd, 16);
        }
        ws1.getCell(asgStart, 15).value = asgSumL;
        ws1.getCell(asgStart, 15).font = { name: "Arial", size: 8 };
        ws1.getCell(asgStart, 15).alignment = { horizontal: "center", vertical: "middle" };
        ws1.getCell(asgStart, 16).value = asgSumP;
        ws1.getCell(asgStart, 16).font = { name: "Arial", size: 8 };
        ws1.getCell(asgStart, 16).alignment = { horizontal: "center", vertical: "middle" };

        ws1.mergeCells(pStart, 17, pEnd, 17);
        ws1.getCell(pStart, 17).value = pair.allTotal;
        ws1.getCell(pStart, 17).font = { name: "Arial", size: 8.5, bold: true };
        ws1.getCell(pStart, 17).alignment = { horizontal: "center", vertical: "middle" };

        ws1.mergeCells(pStart, 18, pEnd, 18);
        ws1.getCell(pStart, 18).value = pair.klsPmb;
        ws1.getCell(pStart, 18).font = { name: "Arial", size: 8 };
        ws1.getCell(pStart, 18).alignment = { horizontal: "center", vertical: "middle" };

        currLeftRow = pEnd + 1;
      });

      // Jumlah pada penghabisan Bulan ini (currLeftRow..bottomEndRow)
      ws1.mergeCells(currLeftRow, 1, bottomEndRow, 2);
      ws1.getCell(currLeftRow, 1).value = "Jumlah pada penghabisan Bulan ini";
      ws1.getCell(currLeftRow, 1).font = { name: "Arial", size: 8 };
      ws1.getCell(currLeftRow, 1).alignment = { horizontal: "left", vertical: "middle", wrapText: true };

      KELAS_KEYS.forEach((k, idx) => {
        const cStart = 3 + idx * 2;
        ws1.mergeCells(currLeftRow, cStart, bottomEndRow, cStart + 1);
        ws1.getCell(currLeftRow, cStart).value = muridComputed.penghabisanPerKelas[k];
        ws1.getCell(currLeftRow, cStart).font = { name: "Arial", size: 8.5 };
        ws1.getCell(currLeftRow, cStart).alignment = { horizontal: "center", vertical: "middle" };
      });

      ws1.mergeCells(currLeftRow, 15, bottomEndRow, 16);
      ws1.getCell(currLeftRow, 15).value = muridComputed.penghabisanTotal;
      ws1.getCell(currLeftRow, 15).font = { name: "Arial", size: 8.5 };
      ws1.getCell(currLeftRow, 15).alignment = { horizontal: "center", vertical: "middle" };

      ws1.mergeCells(currLeftRow, 17, bottomEndRow, 17);
      ws1.getCell(currLeftRow, 17).value = muridComputed.akhirSemua;
      ws1.getCell(currLeftRow, 17).font = { name: "Arial", size: 8.5, bold: true };
      ws1.getCell(currLeftRow, 17).alignment = { horizontal: "center", vertical: "middle" };

      ws1.mergeCells(currLeftRow, 18, bottomEndRow, 18);

      applyGridBorders(ws1, bottomStartRow, 1, bottomEndRow, 18, "FF000000");

      // Note footer
      ws1.mergeCells(bottomEndRow + 1, 1, bottomEndRow + 1, 6);
      ws1.getCell(bottomEndRow + 1, 1).value = "*) Coret yang tidak perlu";
      ws1.getCell(bottomEndRow + 1, 1).font = { name: "Arial", size: 8, bold: true };

      for (let r = 1; r <= bottomEndRow; r++) {
        if (!ws1.getRow(r).height) ws1.getRow(r).height = 16;
      }
      setupSheetPrint(ws1, "landscape", 1);

      // ============================================================
      // SHEET 2: DATA GURU (26 Kolom A..Z sesuai format cetak resmi)
      // ============================================================
      const ws2 = wb.addWorksheet("DATA GURU");
      ws2.views = [{ showGridLines: true }];

      const s2Widths = [
        4.2, // 1: No
        25, // 2: Nama & TTL
        23, // 3: NIP / No. Karpeg
        4, // 4: L/P (vert)
        5.5, // 5: Agama (vert)
        4, // 6: Kawin/TK (vert)
        4.5, // 7: Anak <18 (vert)
        9, // 8: Ijazah & Tahun
        13, // 9: Jabatan
        11, // 10: Masa Kerja (vert)
        11, // 11: Mulai bekerja (vert)
        8, // 12: Mengajar di kelas (vert)
        25, // 13: Tgl & No SK Terakhir
        7.5, // 14: Gol/Ruang TMT
        11, // 15: Gaji Pokok
        3.8, 3.8, 3.8, 3.8, 3.8, 3.8, 3.8, // 16..22: Status Pegawai (vert)
        3.8, 3.8, 3.8, // 23..25: Sakit, Ijin, Alfa (vert)
        8 // 26: Keterangan (vert)
      ];
      s2Widths.forEach((w, i) => {
        ws2.getColumn(i + 1).width = w;
      });

      // Row 1: Title
      ws2.mergeCells(1, 1, 1, 26);
      ws2.getCell(1, 1).value = `DATA GURU ${draft.namaSekolah.replace(/^SD NEGERI\s+/i, "SDN ")}`;
      ws2.getCell(1, 1).font = { name: "Times New Roman", size: 11, bold: true };
      ws2.getCell(1, 1).alignment = { horizontal: "center", vertical: "middle" };
      ws2.getRow(1).height = 22;

      // Rows 2-3: 2-row merged table headers matching buildPage2Exact
      const directTwoRowHeaders: Array<{ col: number; label: string; vert?: boolean }> = [
        { col: 1, label: "No" },
        { col: 2, label: "Nama\nTempat, Tanggal lahir" },
        { col: 3, label: "NIP\nNo. Karpeg" },
        { col: 4, label: "Laki-laki/\nPerempuan", vert: true },
        { col: 5, label: "Agama", vert: true },
        { col: 6, label: "Kawin/ Tak kawin", vert: true },
        { col: 7, label: "Anak di bawah Umur\n18 Tahun", vert: true },
        { col: 8, label: "Ijazah\ndan\nTahun\nnya" },
        { col: 9, label: "Jabatan\nFungsional\nTugas" },
        { col: 10, label: "Masa kerja\nseluruhnya yang bisa\ndihitung untuk\npensiunan", vert: true },
        { col: 11, label: "Mulai bekerja di\nsekolah ini", vert: true },
        { col: 12, label: "Mengajar di kelas", vert: true },
        { col: 13, label: "Tanggal dan No. SK Terakhir" },
        { col: 14, label: "Gol/\nRuang\nTMT" },
        { col: 15, label: "Gaji\nPokok" }
      ];
      directTwoRowHeaders.forEach((h) => {
        ws2.mergeCells(2, h.col, 3, h.col);
        const c = ws2.getCell(2, h.col);
        c.value = h.label;
        c.font = { name: "Arial", size: 7.5 };
        c.alignment = h.vert
          ? { horizontal: "center", vertical: "middle", textRotation: 90, wrapText: true }
          : { horizontal: "center", vertical: "middle", wrapText: true };
      });

      ws2.mergeCells(2, 16, 2, 22);
      ws2.getCell(2, 16).value = "Status";
      ws2.getCell(2, 16).font = { name: "Arial", size: 8 };
      ws2.getCell(2, 16).alignment = { horizontal: "center", vertical: "middle" };

      ws2.mergeCells(2, 23, 2, 26);
      ws2.getCell(2, 23).value = "Absensi";
      ws2.getCell(2, 23).font = { name: "Arial", size: 8 };
      ws2.getCell(2, 23).alignment = { horizontal: "center", vertical: "middle" };

      const row3SubHeaders = [
        "ASN PNS", "ASN PPPK", "ASN PPPK PW", "G. Honor", "H. Administrasi", "Honor Penjaga", "Honor Perpustakaan",
        "Sakit", "Ijin", "Alfa", "Keterangan"
      ];
      row3SubHeaders.forEach((lbl, idx) => {
        const c = ws2.getCell(3, 16 + idx);
        c.value = lbl;
        c.font = { name: "Arial", size: 7.5 };
        c.alignment = { horizontal: "center", vertical: "middle", textRotation: 90, wrapText: true };
      });
      ws2.getRow(2).height = 18;
      ws2.getRow(3).height = 76;

      // Row 4: Column numbers (matching print exact numbering 1..25 with blank col 18)
      const colNumbers: Array<number | string> = [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
        16, 17, "", 18, 19, 20, 21, 22, 23, 24, 25
      ];
      colNumbers.forEach((num, idx) => {
        const c = ws2.getCell(4, idx + 1);
        c.value = num;
        c.font = { name: "Arial", size: 7.5 };
        c.alignment = { horizontal: "center", vertical: "middle" };
      });
      ws2.getRow(4).height = 15;
      applyGridBorders(ws2, 2, 1, 4, 26, "FF000000");

      // Data Rows (starting Row 5)
      let gRowIdx = 5;
      draft.guruRows.forEach((g, idx) => {
        const vals: Array<string | number> = [
          idx + 1,
          `${(g.nama || "").toUpperCase()}\n${g.ttl || ""}`,
          `${g.nip || "-"}\n${g.noKarpeg || "-"}`,
          g.jenisKelamin || "-",
          g.agama || "Islam",
          g.statusKawin || "-",
          g.anakDibawah18 || "-",
          `${g.ijazah || ""}\n${g.tahunIjazah || ""}`,
          g.jabatan || "-",
          `${g.masaKerjaTahun || ""}\n${g.masaKerjaBulan || ""}`,
          g.mulaiBekerja || "-",
          g.mengajarDiKelas || "-",
          `${g.tanggalSkTerakhir || "-"}\n${g.noSkTerakhir || "-"}`,
          g.golRuang || "-",
          g.gajiPokok || "-",
          ...STATUS_PEGAWAI_COLUMNS.map((col) => (g.statusPegawai === col ? "\u221A" : "")),
          g.sakit || "-",
          g.ijin || "-",
          g.alfa || "-",
          g.keterangan || "-"
        ];
        const row = ws2.getRow(gRowIdx);
        row.height = 28;
        vals.forEach((val, ci) => {
          const c = row.getCell(ci + 1);
          c.value = val;
          c.font = {
            name: "Arial",
            size: ci === 12 ? 7.5 : 8,
            bold: ci >= 15 && ci <= 21 && val === "\u221A"
          };
          c.alignment = {
            horizontal: ci === 1 ? "left" : "center",
            vertical: "middle",
            wrapText: true
          };
          c.border = borderBlack;
        });
        gRowIdx++;
      });

      // Signature Footer
      const sigRow = gRowIdx + 2;
      ws2.mergeCells(sigRow, 2, sigRow, 5);
      ws2.getCell(sigRow, 2).value = draft.korwilLabel;
      ws2.getCell(sigRow, 2).font = { name: "Arial", size: 8.5 };
      ws2.getCell(sigRow, 2).alignment = { horizontal: "center" };

      ws2.mergeCells(sigRow + 1, 2, sigRow + 1, 5);
      ws2.getCell(sigRow + 1, 2).value = draft.korwilWilayah;
      ws2.getCell(sigRow + 1, 2).font = { name: "Arial", size: 8.5 };
      ws2.getCell(sigRow + 1, 2).alignment = { horizontal: "center" };

      ws2.mergeCells(sigRow + 5, 2, sigRow + 5, 5);
      ws2.getCell(sigRow + 5, 2).value = draft.korwilNama;
      ws2.getCell(sigRow + 5, 2).font = { name: "Arial", size: 8.5, bold: true, underline: true };
      ws2.getCell(sigRow + 5, 2).alignment = { horizontal: "center" };

      ws2.mergeCells(sigRow + 6, 2, sigRow + 6, 5);
      ws2.getCell(sigRow + 6, 2).value = `NIP. ${draft.korwilNip}`;
      ws2.getCell(sigRow + 6, 2).font = { name: "Arial", size: 8.5 };
      ws2.getCell(sigRow + 6, 2).alignment = { horizontal: "center" };

      ws2.mergeCells(sigRow, 16, sigRow, 25);
      ws2.getCell(sigRow, 16).value = resolvedTitimangsa.fullTitimangsa;
      ws2.getCell(sigRow, 16).font = { name: "Arial", size: 8.5 };
      ws2.getCell(sigRow, 16).alignment = { horizontal: "center" };

      ws2.mergeCells(sigRow + 1, 16, sigRow + 1, 25);
      ws2.getCell(sigRow + 1, 16).value = draft.kepsekJabatan;
      ws2.getCell(sigRow + 1, 16).font = { name: "Arial", size: 8.5 };
      ws2.getCell(sigRow + 1, 16).alignment = { horizontal: "center" };

      ws2.mergeCells(sigRow + 5, 16, sigRow + 5, 25);
      ws2.getCell(sigRow + 5, 16).value = draft.kepsekNama;
      ws2.getCell(sigRow + 5, 16).font = { name: "Arial", size: 8.5, bold: true, underline: true };
      ws2.getCell(sigRow + 5, 16).alignment = { horizontal: "center" };

      ws2.mergeCells(sigRow + 6, 16, sigRow + 6, 25);
      ws2.getCell(sigRow + 6, 16).value = `NIP. ${draft.kepsekNip}`;
      ws2.getCell(sigRow + 6, 16).font = { name: "Arial", size: 8.5 };
      ws2.getCell(sigRow + 6, 16).alignment = { horizontal: "center" };

      setupSheetPrint(ws2, "landscape", 1);

      await saveExcelJSWorkbook(wb, `Daftar_1_${selectedBulan}.xlsx`);
      notifyUnduhSuccess(`File Excel Daftar 1 (${bulanLabel}) berhasil diunduh!`);
    } catch {
      notifyUnduhError("Gagal mengekspor Excel Daftar 1.");
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto mt-10 p-6 bg-white dark:bg-slate-800 rounded-2xl border border-red-200 dark:border-red-900/60 shadow-sm text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Akses Khusus Administrator
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Menu Laporan Bulanan Sekolah (Daftar 1) hanya tersedia untuk akun Admin / Operator Sekolah.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5 max-w-6xl mx-auto w-full">
      {/* Top Toolbar Card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shrink-0 shadow-md">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  DAFTAR 1 — Laporan Keadaan Sekolah &amp; Data Guru
                </h2>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300/60">
                  Khusus Admin
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Format standar resmi Laporan Bulanan Daftar I (Halaman 1) &amp; Data Guru 25 Kolom (Halaman 2) siap cetak A4 Landscape.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <input
                type="month"
                value={selectedBulan}
                onChange={(e) => setSelectedBulan(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 dark:text-white focus:outline-hidden"
              />
            </div>

            <button
              type="button"
              onClick={handleSinkronOtomatis}
              className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-xs font-bold flex items-center space-x-1.5 cursor-pointer active:scale-95 transition-all"
              title="Tarik otomatis jumlah siswa per kelas (L/P), absen murid, dan rekap absensi guru pada bulan terpilih"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sinkron Siswa &amp; Guru</span>
            </button>

            <button
              type="button"
              onClick={handleCopyFromPreviousMonth}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center space-x-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin Bulan Lain</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer active:scale-95 transition-all disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? "Menyimpan..." : "Simpan Daftar 1"}</span>
            </button>
          </div>
        </div>

        {/* Action Output Buttons & Sub-Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-700/70">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "pratinjau", label: "Pratinjau Cetak (2 Halaman)", icon: Eye },
              { id: "identitas", label: "1. Identitas & Tanah/Bangunan", icon: Building2 },
              { id: "murid", label: "2. Banyaknya Murid (I-VI)", icon: Users },
              { id: "sarpras", label: "3. Perkakas, Absen & TTD", icon: Armchair },
              { id: "guru", label: `4. Data Guru (${draft.guruRows.length})`, icon: UserCheck }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = editorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id as any)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF A4 Landscape</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={handleExportWord}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Word (.doc)</span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: PRATINJAU CETAK LIVE (Exact WYSIWYG Preview of Both Pages) */}
      {editorTab === "pratinjau" && (
        <div className="space-y-5">
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Pratinjau di bawah menampilkan tepat 2 halaman cetak A4 Landscape: <b>Halaman 1 (DAFTAR I)</b> dan <b>Halaman 2 (DATA GURU)</b>. Jumlah absen siswa &amp; guru otomatis tersinkron dan tetap dapat diedit langsung di bawah.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold">Titimangsa aktif: {resolvedTitimangsa.fullTitimangsa}</span>
              <button
                type="button"
                onClick={() => setShowQuickAbsenPanel((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 font-bold text-[11px] cursor-pointer hover:bg-amber-100/70"
              >
                {showQuickAbsenPanel ? "Sembunyikan Edit Cepat Absensi" : "Edit Cepat Absensi (Siswa & Guru)"}
              </button>
            </div>
          </div>

          {showQuickAbsenPanel && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-white dark:bg-slate-800 rounded-2xl p-4 border border-sky-200 dark:border-sky-800/60 shadow-xs">
              {/* Quick Edit Absen Murid */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                      <span>G. ABSEN MURID (Sinkron Otomatis)</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          draft.absenMuridManual
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        }`}
                      >
                        {draft.absenMuridManual ? "Diedit Manual" : "Otomatis Absen Siswa"}
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Data absen siswa bulan {formatMonthYearLabel(selectedBulan)}: S={liveAbsenSummary.sakit}, I={liveAbsenSummary.izin}, A/Lain={liveAbsenSummary.lain}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetSyncAbsenMurid}
                    className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Sinkron Ulang</span>
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1 text-[11px]">Sakit</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.absenSakit}
                      onChange={(e) =>
                        updateAbsenMuridField(
                          "absenSakit",
                          e.target.value === "" ? "" : parseInt(e.target.value, 10)
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1 text-[11px]">Izin</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.absenIzin}
                      onChange={(e) =>
                        updateAbsenMuridField(
                          "absenIzin",
                          e.target.value === "" ? "" : parseInt(e.target.value, 10)
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1 text-[11px]">Lain-lain</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.absenLain}
                      onChange={(e) =>
                        updateAbsenMuridField(
                          "absenLain",
                          e.target.value === "" ? "" : parseInt(e.target.value, 10)
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1 text-[11px]">Persen (%)</label>
                    <input
                      type="text"
                      value={draft.absenPersen}
                      onChange={(e) => updateAbsenMuridField("absenPersen", e.target.value)}
                      className="w-full px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-center"
                    />
                  </div>
                </div>
              </div>

              {/* Quick Edit Absensi Guru */}
              <div className="lg:col-span-7 space-y-2 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-700 pt-3 lg:pt-0 lg:pl-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                      <span>ABSENSI GURU HALAMAN 2 (Sinkron Otomatis)</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        Otomatis Absen Guru • Dapat Diedit
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Edit langsung kolom S (Sakit), I (Ijin), A (Alfa), atau Ket jika perlu penyesuaian manual.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetSyncAbsenGuru}
                    className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Sinkron Ulang Guru</span>
                  </button>
                </div>

                <div className="max-h-44 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                  <table className="w-full text-[11px] border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-900 sticky top-0 z-10">
                      <tr>
                        <th className="p-1.5 text-left border-b border-slate-200 dark:border-slate-700">Nama Guru/Tendik</th>
                        <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 w-12">S</th>
                        <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 w-12">I</th>
                        <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 w-12">A</th>
                        <th className="p-1.5 text-left border-b border-slate-200 dark:border-slate-700 w-24">Ket</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {draft.guruRows.map((g, idx) => {
                        const isManualRow = (draft.absenGuruManualIds || []).includes(g.id);
                        return (
                          <tr key={g.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                            <td className="p-1.5 font-semibold text-slate-700 dark:text-slate-200">
                              <span>{g.nama || `Guru #${idx + 1}`}</span>
                              {isManualRow && (
                                <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-bold">
                                  Manual
                                </span>
                              )}
                            </td>
                            <td className="p-1">
                              <input
                                type="text"
                                value={g.sakit}
                                onChange={(e) => updateGuruAbsenField(idx, "sakit", e.target.value)}
                                className="w-full px-1 py-0.5 text-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="text"
                                value={g.ijin}
                                onChange={(e) => updateGuruAbsenField(idx, "ijin", e.target.value)}
                                className="w-full px-1 py-0.5 text-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="text"
                                value={g.alfa}
                                onChange={(e) => updateGuruAbsenField(idx, "alfa", e.target.value)}
                                className="w-full px-1 py-0.5 text-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="text"
                                value={g.keterangan}
                                onChange={(e) => updateGuruAbsenField(idx, "keterangan", e.target.value)}
                                className="w-full px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <div
            className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-300 shadow-md overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: buildPrintableHtml() }}
          />
        </div>
      )}

      {/* TAB 2: IDENTITAS SEKOLAH, A. TANAH, B. BANGUNAN RUANGAN, C. MENYEWA, D. JENIS BANGUNAN */}
      {editorTab === "identitas" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* School Identity */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
            <h3 className="text-sm font-black text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-700 pb-2">
              Identitas Sekolah &amp; Status
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Nama Sekolah (Kop Atas Tengah)</label>
                <input
                  type="text"
                  value={draft.namaSekolah}
                  onChange={(e) => setDraft({ ...draft, namaSekolah: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Status Sekolah (* selain terpilih dicoret)</label>
                <select
                  value={draft.statusSekolah}
                  onChange={(e) => setDraft({ ...draft, statusSekolah: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-semibold"
                >
                  {STATUS_SEKOLAH_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Bahasa Pengantar (pisahkan koma)</label>
                <input
                  type="text"
                  value={draft.bahasaPengantar.join(", ")}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      bahasaPengantar: e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Tahun Pendirian</label>
                <input
                  type="text"
                  value={draft.tahunPendirian}
                  onChange={(e) => setDraft({ ...draft, tahunPendirian: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">N. S. S.</label>
                <input
                  type="text"
                  value={draft.nss}
                  onChange={(e) => setDraft({ ...draft, nss: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">NPSN</label>
                <input
                  type="text"
                  value={draft.npsn}
                  onChange={(e) => setDraft({ ...draft, npsn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Alamat</label>
                <input
                  type="text"
                  value={draft.alamat}
                  onChange={(e) => setDraft({ ...draft, alamat: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Desa/Kelurahan, Kecamatan</label>
                <input
                  type="text"
                  value={draft.desaKecamatan}
                  onChange={(e) => setDraft({ ...draft, desaKecamatan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Kabupaten</label>
                <input
                  type="text"
                  value={draft.kabupaten}
                  onChange={(e) => setDraft({ ...draft, kabupaten: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Propinsi</label>
                <input
                  type="text"
                  value={draft.propinsi}
                  onChange={(e) => setDraft({ ...draft, propinsi: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
            </div>
          </div>

          {/* A. TANAH & B. BANGUNAN RUANGAN */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
              <h3 className="text-sm font-black text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-700 pb-2">
                A. TANAH
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900">
                      <th className="p-2 text-left border border-slate-200 dark:border-slate-700">Kepemilikan</th>
                      <th className="p-2 text-center border border-slate-200 dark:border-slate-700">Darat/Sawah (M2)</th>
                      <th className="p-2 text-center border border-slate-200 dark:border-slate-700">No. Persil</th>
                      <th className="p-2 text-center border border-slate-200 dark:border-slate-700">Th. Beli</th>
                      <th className="p-2 text-center border border-slate-200 dark:border-slate-700">Harga Rp.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.tanahRows.map((row, idx) => (
                      <tr key={row.label}>
                        <td className="p-1.5 font-bold border border-slate-200 dark:border-slate-700">{row.label}</td>
                        {(["daratSawah", "noPersil", "tahunPembelian", "hargaRp"] as const).map((field) => (
                          <td key={field} className="p-1 border border-slate-200 dark:border-slate-700">
                            <input
                              type="text"
                              value={row[field]}
                              onChange={(e) => {
                                const next = [...draft.tanahRows];
                                next[idx] = { ...next[idx], [field]: e.target.value };
                                setDraft({ ...draft, tanahRows: next });
                              }}
                              className="w-full px-2 py-1 text-center rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
              <h3 className="text-sm font-black text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-700 pb-2">
                B. BANGUNAN RUANGAN
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900">
                      <th className="p-1.5 text-left border border-slate-200 dark:border-slate-700">Status</th>
                      <th className="p-1.5 text-center border border-slate-200 dark:border-slate-700">Baik Bgn</th>
                      <th className="p-1.5 text-center border border-slate-200 dark:border-slate-700">Baik Rgn</th>
                      <th className="p-1.5 text-center border border-slate-200 dark:border-slate-700">Sdg Bgn</th>
                      <th className="p-1.5 text-center border border-slate-200 dark:border-slate-700">Sdg Rgn</th>
                      <th className="p-1.5 text-center border border-slate-200 dark:border-slate-700">Rsk Bgn</th>
                      <th className="p-1.5 text-center border border-slate-200 dark:border-slate-700">Rsk Rgn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.bangunanRows.map((row, idx) => (
                      <tr key={row.label}>
                        <td className="p-1.5 font-bold border border-slate-200 dark:border-slate-700">{row.label}</td>
                        {(["baikBgn", "baikRgn", "sedangBgn", "sedangRgn", "rusakBgn", "rusakRgn"] as const).map((field) => (
                          <td key={field} className="p-1 border border-slate-200 dark:border-slate-700">
                            <input
                              type="text"
                              value={row[field]}
                              onChange={(e) => {
                                const next = [...draft.bangunanRows];
                                next[idx] = { ...next[idx], [field]: e.target.value };
                                setDraft({ ...draft, bangunanRows: next });
                              }}
                              className="w-12 px-1 py-1 text-center rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* C. MENYEWA & D. JENIS/SIFAT BANGUNAN */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
            <h3 className="text-sm font-black text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-700 pb-2">
              C. MENYEWA &amp; D. JENIS/SIFAT BANGUNAN
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">C. Menyewa Perbulan Rp.</label>
                <input
                  type="text"
                  placeholder="kosongkan jika tidak menyewa"
                  value={draft.menyewaPerbulan}
                  onChange={(e) => setDraft({ ...draft, menyewaPerbulan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Menumpang di SD</label>
                <input
                  type="text"
                  value={draft.menumpangDiSd}
                  onChange={(e) => setDraft({ ...draft, menumpangDiSd: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">E. Penyediaan Air Bersih</label>
                <input
                  type="text"
                  value={draft.airBersih}
                  onChange={(e) => setDraft({ ...draft, airBersih: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="overflow-x-auto pt-2">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900">
                    <th className="p-2 text-left border border-slate-200 dark:border-slate-700">Jenis Bangunan</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">P</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">SP</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">DR</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">Th. P</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">Th. SP</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">Th. DR</th>
                    <th className="p-2 text-left border border-slate-200 dark:border-slate-700">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.jenisBangunanRows.map((row, idx) => (
                    <tr key={row.key}>
                      <td className={`p-1.5 border border-slate-200 dark:border-slate-700 ${row.indent ? "pl-6" : "font-bold"}`}>
                        {row.label}
                      </td>
                      {(["p", "sp", "dr", "thP", "thSp", "thDr", "keterangan"] as const).map((field) => (
                        <td key={field} className="p-1 border border-slate-200 dark:border-slate-700">
                          <input
                            type="text"
                            value={row[field]}
                            onChange={(e) => {
                              const next = [...draft.jenisBangunanRows];
                              next[idx] = { ...next[idx], [field]: e.target.value };
                              setDraft({ ...draft, jenisBangunanRows: next });
                            }}
                            className={`w-full px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 ${
                              field === "keterangan" ? "min-w-[110px]" : "w-14 text-center"
                            }`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BANYAKNYA MURID */}
      {editorTab === "murid" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-white">
                Banyaknya Murid Per Kelas (I – VI)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Isi jumlah Awal Bulan, Keluar, dan Masuk. Jumlah Murid Akhir Bulan &amp; Penghabisan dihitung otomatis.
              </p>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className="font-bold text-slate-600 dark:text-slate-300">Jml Kls Pembangunan:</span>
              <input
                type="text"
                value={draft.jmlKlsPembangunan}
                onChange={(e) => setDraft({ ...draft, jmlKlsPembangunan: e.target.value })}
                placeholder="-"
                className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center font-bold"
              />
            </div>
          </div>

          {/* Rombel counts */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
            {KELAS_KEYS.map((k) => (
              <div key={k} className="text-xs">
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Rombel Kelas {k}
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.rombelCounts[k]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      rombelCounts: {
                        ...draft.rombelCounts,
                        [k]: e.target.value === "" ? "" : parseInt(e.target.value, 10)
                      }
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-bold"
                />
              </div>
            ))}
          </div>

          {/* Student movement tables */}
          {(
            [
              { key: "muridAwalIndonesia", title: "1. Jumlah Murid Awal Bulan (Indonesia)" },
              { key: "muridKeluarIndonesia", title: "2. Keluar dalam Bulan ini (Indonesia)" },
              { key: "muridMasukIndonesia", title: "3. Masuk dalam Bulan ini (Indonesia)" }
            ] as const
          ).map((section) => (
            <div key={section.key} className="overflow-x-auto">
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                {section.title}
              </p>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-900">
                    {KELAS_KEYS.map((k) => (
                      <th key={k} colSpan={2} className="p-1.5 text-center border border-slate-200 dark:border-slate-700">
                        Kelas {k}
                      </th>
                    ))}
                  </tr>
                  <tr className="bg-slate-50 dark:bg-slate-900/50">
                    {KELAS_KEYS.map((k) => (
                      <React.Fragment key={k}>
                        <th className="p-1 text-center border border-slate-200 dark:border-slate-700 text-sky-600">L</th>
                        <th className="p-1 text-center border border-slate-200 dark:border-slate-700 text-pink-600">P</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {KELAS_KEYS.map((k) => {
                      const sub = draft[section.key];
                      return (
                        <React.Fragment key={k}>
                          <td className="p-1 border border-slate-200 dark:border-slate-700">
                            <input
                              type="number"
                              min={0}
                              value={sub[k]?.l ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? "" : parseInt(e.target.value, 10);
                                setDraft({
                                  ...draft,
                                  [section.key]: {
                                    ...sub,
                                    [k]: { ...sub[k], l: val }
                                  }
                                });
                              }}
                              className="w-12 px-1 py-1 text-center rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
                            />
                          </td>
                          <td className="p-1 border border-slate-200 dark:border-slate-700">
                            <input
                              type="number"
                              min={0}
                              value={sub[k]?.p ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? "" : parseInt(e.target.value, 10);
                                setDraft({
                                  ...draft,
                                  [section.key]: {
                                    ...sub,
                                    [k]: { ...sub[k], p: val }
                                  }
                                });
                              }}
                              className="w-12 px-1 py-1 text-center rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
                            />
                          </td>
                        </React.Fragment>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          ))}

          {/* Auto-calculated summary */}
          <div className="bg-blue-50 dark:bg-blue-950/40 rounded-xl p-3.5 border border-blue-200 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-bold text-blue-900 dark:text-blue-200">
                Hasil Otomatis Akhir Bulan:
              </span>{" "}
              <span className="text-blue-700 dark:text-blue-300">
                L = <b>{muridComputed.akhirIndSum.l}</b> | P = <b>{muridComputed.akhirIndSum.p}</b> | Total = <b>{muridComputed.akhirSemua}</b> murid
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {KELAS_KEYS.map((k) => (
                <span key={k} className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200 border border-blue-200 dark:border-blue-800">
                  Kls {k}: {muridComputed.penghabisanPerKelas[k]}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: F. PERKAKAS, G. ABSEN MURID, H. PERSONAL & TTD */}
      {editorTab === "sarpras" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* F. PERKAKAS */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
            <h3 className="text-sm font-black text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-700 pb-2">
              F. PERKAKAS
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900">
                    <th className="p-2 text-left border border-slate-200 dark:border-slate-700">Nama Perkakas</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">BAIK</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">SEDANG</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">RUSAK</th>
                    <th className="p-2 text-center border border-slate-200 dark:border-slate-700">JUMLAH</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.perkakasRows.map((row, idx) => (
                    <tr key={row.nama}>
                      <td className="p-1.5 font-bold border border-slate-200 dark:border-slate-700">{row.nama}</td>
                      {(["baik", "sedang", "rusak"] as const).map((field) => (
                        <td key={field} className="p-1 border border-slate-200 dark:border-slate-700">
                          <input
                            type="number"
                            min={0}
                            value={row[field]}
                            onChange={(e) => {
                              const next = [...draft.perkakasRows];
                              next[idx] = {
                                ...next[idx],
                                [field]: e.target.value === "" ? "" : parseInt(e.target.value, 10)
                              };
                              setDraft({ ...draft, perkakasRows: next });
                            }}
                            className="w-16 px-2 py-1 text-center rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          />
                        </td>
                      ))}
                      <td className="p-1.5 text-center font-black border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                        {toNum(row.baik) + toNum(row.sedang) + toNum(row.rusak)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* G. ABSEN MURID + TANDA TANGAN */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-800 dark:text-white">
                    G. ABSEN MURID &amp; H. JUMLAH PERSONAL
                  </h3>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      draft.absenMuridManual
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    }`}
                  >
                    {draft.absenMuridManual ? "Diedit Manual" : "Sinkron Otomatis"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetSyncAbsenMurid}
                  className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Sinkron Ulang</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Sakit (Orang)</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.absenSakit}
                    onChange={(e) =>
                      updateAbsenMuridField(
                        "absenSakit",
                        e.target.value === "" ? "" : parseInt(e.target.value, 10)
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Izin (Orang)</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.absenIzin}
                    onChange={(e) =>
                      updateAbsenMuridField(
                        "absenIzin",
                        e.target.value === "" ? "" : parseInt(e.target.value, 10)
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Lain-lain (Orang)</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.absenLain}
                    onChange={(e) =>
                      updateAbsenMuridField(
                        "absenLain",
                        e.target.value === "" ? "" : parseInt(e.target.value, 10)
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Persentase (%)</label>
                  <input
                    type="text"
                    value={draft.absenPersen}
                    onChange={(e) => updateAbsenMuridField("absenPersen", e.target.value)}
                    placeholder="0,024"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                H. Jumlah Personal otomatis mengikuti tabel Data Guru: <b>{personalCounts.total}</b> (L={personalCounts.l}, P={personalCounts.p}).
              </p>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3">
              <h3 className="text-sm font-black text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-700 pb-2">
                Pejabat Penanda Tangan &amp; Titimangsa (Halaman 2)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Jabatan Korwil (Baris 1)</label>
                  <input
                    type="text"
                    value={draft.korwilLabel}
                    onChange={(e) => setDraft({ ...draft, korwilLabel: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Wilayah Korwil (Baris 2)</label>
                  <input
                    type="text"
                    value={draft.korwilWilayah}
                    onChange={(e) => setDraft({ ...draft, korwilWilayah: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Nama Korwil</label>
                  <input
                    type="text"
                    value={draft.korwilNama}
                    onChange={(e) => setDraft({ ...draft, korwilNama: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">NIP Korwil</label>
                  <input
                    type="text"
                    value={draft.korwilNip}
                    onChange={(e) => setDraft({ ...draft, korwilNip: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Override Tanggal Titimangsa (opsional)</label>
                  <input
                    type="date"
                    value={draft.titimangsaOverride || ""}
                    onChange={(e) => setDraft({ ...draft, titimangsaOverride: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Aktif: {resolvedTitimangsa.fullTitimangsa}
                  </span>
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Jabatan Kepala Sekolah</label>
                  <input
                    type="text"
                    value={draft.kepsekJabatan}
                    onChange={(e) => setDraft({ ...draft, kepsekJabatan: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Nama Kepala Sekolah</label>
                  <input
                    type="text"
                    value={draft.kepsekNama}
                    onChange={(e) => setDraft({ ...draft, kepsekNama: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">NIP Kepala Sekolah</label>
                  <input
                    type="text"
                    value={draft.kepsekNip}
                    onChange={(e) => setDraft({ ...draft, kepsekNip: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: DATA GURU (25 KOLOM) */}
      {editorTab === "guru" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-white">
                Data Kepegawaian Guru &amp; Tendik (Halaman 2 Daftar 1)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lengkapi rincian NIP/Karpeg, TTL, Ijazah, Masa Kerja, SK Terakhir, Golongan, Gaji Pokok, Status Kepegawaian, dan Absensi Guru.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  guruRows: [
                    ...draft.guruRows,
                    {
                      id: `guru_${Date.now()}`,
                      nama: "",
                      ttl: "",
                      nip: "-",
                      noKarpeg: "-",
                      jenisKelamin: "L",
                      agama: "Islam",
                      statusKawin: "K",
                      anakDibawah18: "-",
                      ijazah: "S1",
                      tahunIjazah: "",
                      jabatan: "Guru Kelas",
                      masaKerjaTahun: "",
                      masaKerjaBulan: "",
                      mulaiBekerja: "",
                      mengajarDiKelas: "",
                      tanggalSkTerakhir: "",
                      noSkTerakhir: "",
                      golRuang: "-",
                      gajiPokok: "-",
                      statusPegawai: "ASN PPPK",
                      sakit: "-",
                      ijin: "-",
                      alfa: "-",
                      keterangan: "-"
                    }
                  ]
                })
              }
              className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris Guru/Tendik</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.guruRows.map((g, idx) => (
              <div
                key={g.id}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                  <span className="font-black text-blue-700 dark:text-blue-400">
                    #{idx + 1} — {g.nama || "Baris Baru"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = draft.guruRows.filter((_, i) => i !== idx);
                      setDraft({ ...draft, guruRows: next });
                    }}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-100 dark:hover:bg-red-950/50 cursor-pointer"
                    title="Hapus baris"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  <div className="col-span-2">
                    <label className="font-bold text-slate-500 block mb-0.5">Nama Lengkap</label>
                    <input
                      type="text"
                      value={g.nama}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], nama: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="font-bold text-slate-500 block mb-0.5">Tempat, Tanggal Lahir</label>
                    <input
                      type="text"
                      placeholder="Cirebon, 01-03-1969"
                      value={g.ttl}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], ttl: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">NIP</label>
                    <input
                      type="text"
                      value={g.nip}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], nip: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">No. Karpeg</label>
                    <input
                      type="text"
                      value={g.noKarpeg}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], noKarpeg: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">L / P</label>
                    <select
                      value={g.jenisKelamin}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], jenisKelamin: e.target.value as "L" | "P" };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="L">L</option>
                      <option value="P">P</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Agama</label>
                    <input
                      type="text"
                      value={g.agama}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], agama: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Kawin / TK</label>
                    <select
                      value={g.statusKawin}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], statusKawin: e.target.value as "K" | "TK" };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="K">K</option>
                      <option value="TK">TK</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Anak &lt; 18 Th</label>
                    <input
                      type="text"
                      value={g.anakDibawah18}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], anakDibawah18: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Ijazah</label>
                    <input
                      type="text"
                      value={g.ijazah}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], ijazah: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Th. Ijazah</label>
                    <input
                      type="text"
                      value={g.tahunIjazah}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], tahunIjazah: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Jabatan Fungsional</label>
                    <input
                      type="text"
                      value={g.jabatan}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], jabatan: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Masa Kerja (Thn)</label>
                    <input
                      type="text"
                      placeholder="18 Tahun"
                      value={g.masaKerjaTahun}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], masaKerjaTahun: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Masa Kerja (Bln)</label>
                    <input
                      type="text"
                      placeholder="09 Bulan"
                      value={g.masaKerjaBulan}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], masaKerjaBulan: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Mulai Bekerja</label>
                    <input
                      type="text"
                      placeholder="01-08-2026"
                      value={g.mulaiBekerja}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], mulaiBekerja: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Mengajar Kelas</label>
                    <input
                      type="text"
                      placeholder="I-VI"
                      value={g.mengajarDiKelas}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], mengajarDiKelas: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Gol / Ruang TMT</label>
                    <input
                      type="text"
                      placeholder="IV.b / IX"
                      value={g.golRuang}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], golRuang: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Tgl SK Terakhir</label>
                    <input
                      type="text"
                      placeholder="05/08/2025"
                      value={g.tanggalSkTerakhir}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], tanggalSkTerakhir: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="font-bold text-slate-500 block mb-0.5">No. SK Terakhir</label>
                    <input
                      type="text"
                      value={g.noSkTerakhir}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], noSkTerakhir: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Gaji Pokok</label>
                    <input
                      type="text"
                      placeholder="4.499.700"
                      value={g.gajiPokok}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], gajiPokok: e.target.value };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 block mb-0.5">Status Pegawai</label>
                    <select
                      value={g.statusPegawai}
                      onChange={(e) => {
                        const next = [...draft.guruRows];
                        next[idx] = { ...next[idx], statusPegawai: e.target.value as Daftar1StatusPegawai };
                        setDraft({ ...draft, guruRows: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="">-- Pilih --</option>
                      {STATUS_PEGAWAI_COLUMNS.map((col) => (
                        <option key={col} value={col}>{col}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    <div>
                      <label className="font-bold text-slate-500 block mb-0.5 text-[10px]">S</label>
                      <input
                        type="text"
                        value={g.sakit}
                        onChange={(e) => updateGuruAbsenField(idx, "sakit", e.target.value)}
                        className="w-full px-1 py-1.5 text-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-500 block mb-0.5 text-[10px]">I</label>
                      <input
                        type="text"
                        value={g.ijin}
                        onChange={(e) => updateGuruAbsenField(idx, "ijin", e.target.value)}
                        className="w-full px-1 py-1.5 text-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-500 block mb-0.5 text-[10px]">A</label>
                      <input
                        type="text"
                        value={g.alfa}
                        onChange={(e) => updateGuruAbsenField(idx, "alfa", e.target.value)}
                        className="w-full px-1 py-1.5 text-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-500 block mb-0.5 text-[10px]">Ket</label>
                      <input
                        type="text"
                        value={g.keterangan}
                        onChange={(e) => updateGuruAbsenField(idx, "keterangan", e.target.value)}
                        className="w-full px-1 py-1.5 text-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
