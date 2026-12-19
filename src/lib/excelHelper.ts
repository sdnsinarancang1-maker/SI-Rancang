import ExcelJS from "exceljs";
import * as XLSX from "xlsx";

export interface ExportRekapNilaiOptions {
  namaSekolah: string;
  kelas: string;
  mapel: string;
  jenisPenilaian: string;
  rekapMode: "single" | "ledger";
  semester: string;
  tahunAjaran: string;
  kkm: number;
  namaGuru: string;
  nipGuru: string;
  availableJenisList: string[];
  studentRows: Array<{
    no: number;
    nisn: string;
    nama: string;
    scores: Record<string, number | "">;
    singleScore: number | "";
    averageScore: number | "";
    predikat: string;
    status: string;
  }>;
  summaryStats: {
    avgNilai: string;
    maxNilai: string;
    minNilai: string;
    persenTuntas: string;
    siswaTuntas: number;
    siswaDinilai: number;
  };
}

export interface ExportLegerSemuaMapelOptions {
  namaSekolah: string;
  kelas: string;
  semester: string;
  tahunAjaran: string;
  kkm: number;
  namaGuru: string;
  nipGuru: string;
  mapelList: Array<{ id: string; namaMapel: string; ringkasan?: string }>;
  studentRows: Array<{
    no: number;
    nisn: string;
    nama: string;
    jenisKelamin?: string;
    scores: Record<string, number | "">;
    totalNilai: number;
    rataRata: number;
    ranking: number;
    predikat: string;
    status: string;
  }>;
  mapelAverages: Record<string, number | "">;
  mapelMax: Record<string, number | "">;
  mapelMin: Record<string, number | "">;
  mapelTuntasCount: Record<string, number>;
  basisNilai?: string;
}

export const createExcelWorkbook = (): ExcelJS.Workbook => {
  const Ctor = (ExcelJS as any).Workbook || (ExcelJS as any).default?.Workbook;
  const wb: ExcelJS.Workbook = new Ctor();
  wb.creator = "Administrasi Kelas & Sekolah";
  wb.created = new Date();
  return wb;
};

export const makeThinBorder = (argb = "FF000000"): Partial<ExcelJS.Borders> => ({
  top: { style: "thin", color: { argb } },
  left: { style: "thin", color: { argb } },
  bottom: { style: "thin", color: { argb } },
  right: { style: "thin", color: { argb } }
});

export const applyGridBorders = (
  ws: ExcelJS.Worksheet,
  startRow: number,
  startCol: number,
  endRow: number,
  endCol: number,
  argb = "FF000000"
) => {
  const border = makeThinBorder(argb);
  for (let r = startRow; r <= endRow; r++) {
    const row = ws.getRow(r);
    for (let c = startCol; c <= endCol; c++) {
      row.getCell(c).border = border;
    }
  }
};

export const setupSheetPrint = (
  ws: ExcelJS.Worksheet,
  orientation: "landscape" | "portrait" = "landscape",
  fitToHeight = 0
) => {
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight,
    horizontalCentered: true,
    margins: {
      left: 0.3,
      right: 0.3,
      top: 0.35,
      bottom: 0.35,
      header: 0.15,
      footer: 0.15
    }
  };
};

export const saveExcelJSWorkbook = async (
  wb: ExcelJS.Workbook,
  filename: string
): Promise<boolean> => {
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
};

// Backwards-compatible fallback helper for SheetJS workbooks
export const saveWorkbookAsExcel = (wb: XLSX.WorkBook, filename: string) => {
  try {
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    console.error("Gagal mendownload file Excel:", error);
    XLSX.writeFile(wb, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
    return true;
  }
};

export interface StyledSheetSpec {
  name: string;
  orientation?: "landscape" | "portrait";
  fitToHeight?: number;
  titleRows?: Array<{ text: string; bold?: boolean; size?: number }>;
  metaInfo?: string;
  headers: string[];
  colWidths: number[];
  colAlignments?: Array<"left" | "center" | "right">;
  colNumFmts?: Array<string | undefined>;
  rows: Array<Array<string | number>>;
  totalRow?: Array<string | number>;
  headerBgArgb?: string;
}

export const addStyledTableSheet = (wb: ExcelJS.Workbook, spec: StyledSheetSpec) => {
  const ws = wb.addWorksheet(spec.name.slice(0, 31));
  const numCols = spec.headers.length;
  let currRow = 1;

  // Title rows (Kop)
  if (spec.titleRows && spec.titleRows.length > 0) {
    spec.titleRows.forEach((tr) => {
      ws.mergeCells(currRow, 1, currRow, numCols);
      const cell = ws.getCell(currRow, 1);
      cell.value = tr.text;
      cell.font = {
        name: "Arial",
        size: tr.size ?? 11,
        bold: tr.bold ?? true,
        color: { argb: "FF0F172A" }
      };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      ws.getRow(currRow).height = 20;
      currRow++;
    });
  }

  if (spec.metaInfo) {
    ws.mergeCells(currRow, 1, currRow, numCols);
    const cell = ws.getCell(currRow, 1);
    cell.value = spec.metaInfo;
    cell.font = { name: "Arial", size: 9.5, italic: true, color: { argb: "FF334155" } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    ws.getRow(currRow).height = 17;
    currRow++;
  }

  if ((spec.titleRows && spec.titleRows.length > 0) || spec.metaInfo) {
    ws.getRow(currRow).height = 8;
    currRow++;
  }

  // Table Header
  const headerRowIdx = currRow;
  const headerBg = spec.headerBgArgb || "FF1E3A8A";
  const headerRow = ws.getRow(headerRowIdx);
  headerRow.height = 26;
  spec.headers.forEach((h, i) => {
    const c = headerRow.getCell(i + 1);
    c.value = h;
    c.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerBg } };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = makeThinBorder("FF1E293B");
  });
  currRow++;

  // Data Rows
  spec.rows.forEach((rVals, rIdx) => {
    const row = ws.getRow(currRow);
    row.height = 20;
    const isAlt = rIdx % 2 === 1;
    rVals.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: "Arial", size: 9, color: { argb: "FF0F172A" } };
      if (isAlt) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      }
      cell.alignment = {
        horizontal: spec.colAlignments?.[cIdx] || (typeof val === "number" ? "center" : "left"),
        vertical: "middle",
        wrapText: true
      };
      if (spec.colNumFmts?.[cIdx] && typeof val === "number") {
        cell.numFmt = spec.colNumFmts[cIdx]!;
      }
      cell.border = makeThinBorder("FF334155");
    });
    currRow++;
  });

  // Total Footer Row
  if (spec.totalRow && spec.totalRow.length > 0) {
    const row = ws.getRow(currRow);
    row.height = 22;
    spec.totalRow.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
      cell.alignment = {
        horizontal: spec.colAlignments?.[cIdx] || (typeof val === "number" ? "center" : "left"),
        vertical: "middle",
        wrapText: true
      };
      if (spec.colNumFmts?.[cIdx] && typeof val === "number") {
        cell.numFmt = spec.colNumFmts[cIdx]!;
      }
      cell.border = {
        top: { style: "medium", color: { argb: "FF0F172A" } },
        bottom: { style: "double", color: { argb: "FF0F172A" } },
        left: { style: "thin", color: { argb: "FF334155" } },
        right: { style: "thin", color: { argb: "FF334155" } }
      };
    });
  }

  // Column widths
  spec.colWidths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });

  setupSheetPrint(ws, spec.orientation || "landscape", spec.fitToHeight ?? 0);
  return ws;
};

/**
 * Download Rekap Nilai 1 Mapel (Per Asesmen atau Ledger 1 Mapel) dalam format Excel .XLSX berbingkai rapi
 */
export const downloadRekapNilaiExcel = async (options: ExportRekapNilaiOptions) => {
  const {
    namaSekolah,
    kelas,
    mapel,
    jenisPenilaian,
    rekapMode,
    semester,
    tahunAjaran,
    kkm,
    namaGuru,
    nipGuru,
    availableJenisList,
    studentRows,
    summaryStats
  } = options;

  const wb = createExcelWorkbook();
  const sheetName =
    rekapMode === "ledger"
      ? "Ledger Nilai"
      : `Nilai_${jenisPenilaian.slice(0, 15).replace(/[^a-zA-Z0-9]/g, "_")}`;
  const ws = wb.addWorksheet(sheetName);

  const headers =
    rekapMode === "single"
      ? ["No", "NISN", "Nama Siswa", `Nilai (${jenisPenilaian})`, "Predikat", "Status Ketuntasan"]
      : ["No", "NISN", "Nama Siswa", ...availableJenisList, "Rata-Rata", "Predikat", "Status Ketuntasan"];
  const totalCols = headers.length;

  // Kop & Judul
  ws.mergeCells(1, 1, 1, totalCols);
  ws.getCell(1, 1).value = "LAPORAN REKAPITULASI NILAI HASIL BELAJAR SISWA";
  ws.getCell(1, 1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF0F172A" } };
  ws.getCell(1, 1).alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(1).height = 22;

  ws.mergeCells(2, 1, 2, totalCols);
  ws.getCell(2, 1).value = namaSekolah ? namaSekolah.toUpperCase() : "SEKOLAH DASAR NEGERI";
  ws.getCell(2, 1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FF1E3A8A" } };
  ws.getCell(2, 1).alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(2).height = 20;

  ws.getRow(3).height = 8;

  // Metadata Grid (Rows 4-7)
  const metaRows: Array<[string, string | number, string, string | number]> = [
    ["Kelas", kelas, "Semester", semester],
    ["Mata Pelajaran", mapel, "Tahun Pelajaran", tahunAjaran],
    [
      "Jenis Penilaian",
      rekapMode === "ledger" ? "Ledger Matriks (Semua Asesmen)" : jenisPenilaian,
      "KKM / KKTP",
      kkm
    ],
    [
      "Guru Pengampu",
      `${namaGuru} (NIP: ${nipGuru || "-"})`,
      "Tanggal Unduh",
      new Date().toLocaleDateString("id-ID")
    ]
  ];

  metaRows.forEach((m, i) => {
    const r = 4 + i;
    ws.getRow(r).height = 18;
    ws.getCell(r, 1).value = m[0];
    ws.getCell(r, 1).font = { name: "Arial", size: 9, bold: true };
    ws.mergeCells(r, 2, r, 3);
    ws.getCell(r, 2).value = `: ${m[1]}`;
    ws.getCell(r, 2).font = { name: "Arial", size: 9 };
    ws.getCell(r, 4).value = m[2];
    ws.getCell(r, 4).font = { name: "Arial", size: 9, bold: true };
    ws.getCell(r, 5).value = `: ${m[3]}`;
    ws.getCell(r, 5).font = { name: "Arial", size: 9 };
  });

  ws.getRow(8).height = 8;

  // Header Table (Row 9)
  const headerRow = ws.getRow(9);
  headerRow.height = 26;
  headers.forEach((h, i) => {
    const c = headerRow.getCell(i + 1);
    c.value = h;
    c.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = makeThinBorder("FF0F172A");
  });

  // Data Rows
  let currRow = 10;
  studentRows.forEach((row, idx) => {
    const rVals =
      rekapMode === "single"
        ? [
            row.no,
            row.nisn || "-",
            row.nama,
            typeof row.singleScore === "number" ? row.singleScore : "",
            row.predikat,
            row.status
          ]
        : [
            row.no,
            row.nisn || "-",
            row.nama,
            ...availableJenisList.map((j) =>
              typeof row.scores[j] === "number" ? row.scores[j] : ""
            ),
            typeof row.averageScore === "number" ? row.averageScore : "",
            row.predikat,
            row.status
          ];

    const excelRow = ws.getRow(currRow);
    excelRow.height = 20;
    const isAlt = idx % 2 === 1;
    rVals.forEach((val, cIdx) => {
      const cell = excelRow.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: "Arial", size: 9, color: { argb: "FF0F172A" } };
      if (isAlt) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      }
      cell.alignment = {
        horizontal: cIdx === 2 ? "left" : "center",
        vertical: "middle",
        wrapText: true
      };
      cell.border = makeThinBorder("FF334155");
    });
    currRow++;
  });

  currRow++; // blank row

  // Ringkasan Statistik
  ws.mergeCells(currRow, 1, currRow, 4);
  ws.getCell(currRow, 1).value = "RINGKASAN STATISTIK KELAS";
  ws.getCell(currRow, 1).font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
  ws.getCell(currRow, 1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF334155" } };
  ws.getCell(currRow, 1).alignment = { horizontal: "left", vertical: "middle" };
  applyGridBorders(ws, currRow, 1, currRow, 4, "FF334155");
  ws.getRow(currRow).height = 20;
  currRow++;

  const statsItems: Array<[string, string]> = [
    ["Rata-Rata Kelas", summaryStats.avgNilai],
    ["Nilai Tertinggi", summaryStats.maxNilai],
    ["Nilai Terendah", summaryStats.minNilai],
    [
      "Ketuntasan Siswa",
      `${summaryStats.persenTuntas}% (${summaryStats.siswaTuntas}/${summaryStats.siswaDinilai} Siswa)`
    ]
  ];
  statsItems.forEach(([label, val]) => {
    ws.mergeCells(currRow, 1, currRow, 2);
    ws.mergeCells(currRow, 3, currRow, 4);
    ws.getCell(currRow, 1).value = label;
    ws.getCell(currRow, 1).font = { name: "Arial", size: 9, bold: true };
    ws.getCell(currRow, 3).value = val;
    ws.getCell(currRow, 3).font = { name: "Arial", size: 9 };
    ws.getCell(currRow, 3).alignment = { horizontal: "center", vertical: "middle" };
    applyGridBorders(ws, currRow, 1, currRow, 4, "FF334155");
    ws.getRow(currRow).height = 18;
    currRow++;
  });

  // Column Widths matching print
  const widths = [5, 16, 28];
  if (rekapMode === "single") {
    widths.push(15, 13, 18);
  } else {
    availableJenisList.forEach(() => widths.push(11));
    widths.push(12, 13, 18);
  }
  widths.forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  setupSheetPrint(ws, rekapMode === "ledger" ? "landscape" : "portrait", 0);

  const cleanMapel = mapel.replace(/[^a-zA-Z0-9]/g, "_");
  const cleanKelas = kelas.replace(/[^a-zA-Z0-9]/g, "_");
  const cleanMode = rekapMode === "ledger" ? "Ledger" : jenisPenilaian.replace(/[^a-zA-Z0-9]/g, "_");
  const filename = `Rekap_Nilai_${cleanKelas}_${cleanMapel}_${cleanMode}_${new Date().toISOString().slice(0, 10)}.xlsx`;

  return saveExcelJSWorkbook(wb, filename);
};

/**
 * Download Rekap Nilai Leger Semua Mata Pelajaran dengan border, lebar kolom, dan format cetak rapi
 */
export const downloadLegerSemuaMapelExcel = async (options: ExportLegerSemuaMapelOptions) => {
  const {
    namaSekolah,
    kelas,
    semester,
    tahunAjaran,
    kkm,
    namaGuru,
    nipGuru,
    mapelList,
    studentRows,
    mapelAverages,
    mapelMax,
    mapelMin,
    mapelTuntasCount
  } = options;

  const wb = createExcelWorkbook();
  const ws = wb.addWorksheet(`Leger_Kelas_${kelas.replace(/[^a-zA-Z0-9]/g, "_")}`.slice(0, 31));

  const mapelHeaders = mapelList.map((m) => m.namaMapel);
  const tableHeaders = [
    "No",
    "NISN",
    "Nama Lengkap Siswa",
    "L/P",
    ...mapelHeaders,
    "Total Nilai",
    "Rata-Rata",
    "Peringkat",
    "Predikat",
    "Ketuntasan"
  ];
  const totalCols = tableHeaders.length;

  // Kop
  ws.mergeCells(1, 1, 1, totalCols);
  ws.getCell(1, 1).value = "LEGER NILAI HASIL BELAJAR SISWA (SEMUA MATA PELAJARAN)";
  ws.getCell(1, 1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF0F172A" } };
  ws.getCell(1, 1).alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(1).height = 22;

  ws.mergeCells(2, 1, 2, totalCols);
  ws.getCell(2, 1).value = namaSekolah ? namaSekolah.toUpperCase() : "SEKOLAH DASAR NEGERI";
  ws.getCell(2, 1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FF1E3A8A" } };
  ws.getCell(2, 1).alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(2).height = 20;

  ws.getRow(3).height = 8;

  const metaRows: Array<[string, string | number, string, string | number]> = [
    ["Kelas", kelas, "Semester", semester],
    ["Tahun Pelajaran", tahunAjaran, "Standar KKM/KKTP", kkm],
    [
      "Wali / Guru Kelas",
      `${namaGuru} (NIP: ${nipGuru || "-"})`,
      "Basis Nilai Mapel",
      options.basisNilai || "Rata-Rata Akhir Semua Asesmen"
    ],
    ["Tanggal Unduh", new Date().toLocaleDateString("id-ID"), "", ""]
  ];
  metaRows.forEach((m, i) => {
    const r = 4 + i;
    ws.getRow(r).height = 18;
    ws.getCell(r, 1).value = m[0];
    ws.getCell(r, 1).font = { name: "Arial", size: 9, bold: true };
    ws.mergeCells(r, 2, r, 3);
    ws.getCell(r, 2).value = `: ${m[1]}`;
    ws.getCell(r, 2).font = { name: "Arial", size: 9 };
    if (m[2]) {
      ws.getCell(r, 5).value = m[2];
      ws.getCell(r, 5).font = { name: "Arial", size: 9, bold: true };
      ws.mergeCells(r, 6, r, Math.min(totalCols, 8));
      ws.getCell(r, 6).value = `: ${m[3]}`;
      ws.getCell(r, 6).font = { name: "Arial", size: 9 };
    }
  });

  ws.getRow(8).height = 8;

  // Table Headers (Row 9)
  const headerRow = ws.getRow(9);
  headerRow.height = 28;
  tableHeaders.forEach((h, i) => {
    const c = headerRow.getCell(i + 1);
    c.value = h;
    c.font = { name: "Arial", size: 9, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = makeThinBorder("FF0F172A");
  });

  // Student Rows
  let currRow = 10;
  studentRows.forEach((row, idx) => {
    const scores = mapelList.map((m) => {
      const val =
        row.scores[m.namaMapel] !== undefined ? row.scores[m.namaMapel] : row.scores[m.id];
      return typeof val === "number" ? val : "";
    });
    const rVals = [
      row.no,
      row.nisn || "-",
      row.nama,
      row.jenisKelamin || "-",
      ...scores,
      row.totalNilai || "",
      row.rataRata || "",
      row.ranking || "-",
      row.predikat || "-",
      row.status || "-"
    ];
    const excelRow = ws.getRow(currRow);
    excelRow.height = 20;
    const isAlt = idx % 2 === 1;
    rVals.forEach((val, cIdx) => {
      const cell = excelRow.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: "Arial", size: 9, color: { argb: "FF0F172A" } };
      if (isAlt) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      }
      cell.alignment = {
        horizontal: cIdx === 2 ? "left" : "center",
        vertical: "middle",
        wrapText: true
      };
      cell.border = makeThinBorder("FF334155");
    });
    currRow++;
  });

  // Footer statistics rows
  const addStatFooter = (label: string, vals: Array<string | number>, bgArgb: string) => {
    const rVals = ["", "", label, "", ...vals, "", "", "", "", ""];
    const row = ws.getRow(currRow);
    row.height = 20;
    rVals.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgArgb } };
      cell.alignment = {
        horizontal: cIdx === 2 ? "left" : "center",
        vertical: "middle"
      };
      cell.border = makeThinBorder("FF334155");
    });
    currRow++;
  };

  addStatFooter(
    "RATA-RATA KELAS",
    mapelList.map((m) => {
      const val = mapelAverages[m.namaMapel] !== undefined ? mapelAverages[m.namaMapel] : mapelAverages[m.id];
      return typeof val === "number" ? val : "";
    }),
    "FFE0F2FE"
  );
  addStatFooter(
    "NILAI TERTINGGI",
    mapelList.map((m) => {
      const val = mapelMax[m.namaMapel] !== undefined ? mapelMax[m.namaMapel] : mapelMax[m.id];
      return typeof val === "number" ? val : "";
    }),
    "FFDCFCE7"
  );
  addStatFooter(
    "NILAI TERENDAH",
    mapelList.map((m) => {
      const val = mapelMin[m.namaMapel] !== undefined ? mapelMin[m.namaMapel] : mapelMin[m.id];
      return typeof val === "number" ? val : "";
    }),
    "FFFEF9C3"
  );
  addStatFooter(
    "JUMLAH SISWA TUNTAS",
    mapelList.map((m) => {
      const val = mapelTuntasCount[m.namaMapel] !== undefined ? mapelTuntasCount[m.namaMapel] : mapelTuntasCount[m.id];
      return typeof val === "number" ? `${val} Siswa` : "";
    }),
    "FFF1F5F9"
  );

  currRow += 2;
  // Signatures
  ws.getCell(currRow, 3).value = "Mengetahui,";
  ws.getCell(currRow, totalCols - 2).value = "Guru Kelas / Wali Kelas,";
  ws.getCell(currRow + 1, 3).value = "Kepala Sekolah";
  ws.getCell(currRow + 4, 3).value = "( ........................................ )";
  ws.getCell(currRow + 4, totalCols - 2).value = namaGuru;
  ws.getCell(currRow + 4, totalCols - 2).font = { name: "Arial", size: 9, bold: true, underline: true };
  ws.getCell(currRow + 5, 3).value = "NIP. -";
  ws.getCell(currRow + 5, totalCols - 2).value = `NIP. ${nipGuru || "-"}`;

  // Widths matching print
  const widths = [5, 15, 28, 5, ...mapelList.map(() => 12), 12, 11, 10, 11, 16];
  widths.forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  setupSheetPrint(ws, "landscape", 0);

  const cleanKelas = kelas.replace(/[^a-zA-Z0-9]/g, "_");
  const filename = `Leger_Nilai_Semua_Mapel_${cleanKelas}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return saveExcelJSWorkbook(wb, filename);
};
