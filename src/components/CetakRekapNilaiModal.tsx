import React from "react";
import { Printer, Download, X, FileSpreadsheet } from "lucide-react";
import { Pengaturan, Siswa, DataNilai, UserAccount } from "../types";
import { showToastSuccess } from "../lib/swal";
import { downloadRekapNilaiExcel } from "../lib/excelHelper";

export interface RekapStudentRow {
  no: number;
  id: string;
  nisn: string;
  nama: string;
  // Map of assessment type to score
  scores: Record<string, number | "">;
  singleScore: number | "";
  averageScore: number | "";
  predikat: string;
  status: "Tuntas" | "Belum Tuntas" | "-";
}

interface CetakRekapNilaiModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: Pengaturan;
  currentUser?: UserAccount | null;
  kelas: string;
  mapel: string;
  jenisPenilaian: string;
  rekapMode: "single" | "ledger";
  semester: string;
  tahunAjaran: string;
  kkm: number;
  availableJenisList: string[];
  studentRows: RekapStudentRow[];
  summaryStats: {
    totalSiswa: number;
    siswaDinilai: number;
    siswaTuntas: number;
    siswaBelumTuntas: number;
    persenTuntas: string;
    avgNilai: string;
    maxNilai: string;
    minNilai: string;
    columnAverages: Record<string, string>;
  };
}

export const CetakRekapNilaiModal: React.FC<CetakRekapNilaiModalProps> = ({
  isOpen,
  onClose,
  config,
  currentUser,
  kelas,
  mapel,
  jenisPenilaian,
  rekapMode,
  semester,
  tahunAjaran,
  kkm,
  availableJenisList,
  studentRows,
  summaryStats,
}) => {
  if (!isOpen) return null;

  const currentTeacherName = currentUser?.nama || config.Nama_Guru || "Guru Mata Pelajaran";
  const currentTeacherNip = currentUser?.nip || config.NIP_Guru || "-";

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadExcel = async () => {
    try {
      await downloadRekapNilaiExcel({
        namaSekolah: config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH",
        kelas,
        mapel,
        jenisPenilaian,
        rekapMode,
        semester,
        tahunAjaran,
        kkm,
        namaGuru: currentTeacherName,
        nipGuru: currentTeacherNip,
        availableJenisList,
        studentRows,
        summaryStats,
      });
      showToastSuccess("File rekap nilai (.xlsx) berhasil diunduh!");
    } catch (err) {
      console.error("Gagal download Excel:", err);
      // Fallback to CSV if needed
      handleDownloadCSV();
    }
  };

  const handleDownloadCSV = () => {
    try {
      const titleLine = `"LAPORAN REKAPITULASI NILAI HASIL BELAJAR SISWA"`;
      const schoolLine = `"${config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH NEGERI"}"`;
      const metaKelas = `"Kelas","${kelas}"`;
      const metaMapel = `"Mata Pelajaran","${mapel}"`;
      const metaJenis = `"Jenis Penilaian","${rekapMode === "ledger" ? "Ledger Gabungan Semua Penilaian" : jenisPenilaian}"`;
      const metaKKM = `"KKM / KKTP","${kkm}"`;
      const metaPeriode = `"Semester / TP","${semester} - TP ${tahunAjaran}"`;
      const metaGuru = `"Guru Pengampu","${currentTeacherName} (NIP: ${currentTeacherNip})"` ;
      const metaDate = `"Tanggal Cetak","${new Date().toLocaleDateString("id-ID")}"`;

      let headerRow = "";
      if (rekapMode === "single") {
        headerRow = `"No","NISN","Nama Siswa","Nilai","Predikat","Status Ketuntasan"`;
      } else {
        const cols = availableJenisList.map((j) => `"${j}"`).join(",");
        headerRow = `"No","NISN","Nama Siswa",${cols},"Rata-Rata","Predikat","Status Ketuntasan"`;
      }

      const dataRows = studentRows.map((row) => {
        if (rekapMode === "single") {
          return `"${row.no}","${row.nisn || "-"}","${row.nama}","${row.singleScore !== "" ? row.singleScore : "-"}","${row.predikat}","${row.status}"`;
        } else {
          const scoreCols = availableJenisList
            .map((j) => (row.scores[j] !== undefined && row.scores[j] !== "" ? `"${row.scores[j]}"` : `"-"`))
            .join(",");
          return `"${row.no}","${row.nisn || "-"}","${row.nama}",${scoreCols},"${row.averageScore !== "" ? row.averageScore : "-"}","${row.predikat}","${row.status}"`;
        }
      });

      const statAvg = `"Rata-rata Kelas","${summaryStats.avgNilai}"`;
      const statMax = `"Nilai Tertinggi","${summaryStats.maxNilai}"`;
      const statMin = `"Nilai Terendah","${summaryStats.minNilai}"`;
      const statTuntas = `"Persentase Ketuntasan","${summaryStats.persenTuntas}% (${summaryStats.siswaTuntas}/${summaryStats.siswaDinilai} Siswa)"`;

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
        statAvg,
        statMax,
        statMin,
        statTuntas,
      ].join("\r\n");

      // UTF-8 BOM for proper Excel viewing
      const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const cleanJenis = rekapMode === "ledger" ? "Ledger" : jenisPenilaian.replace(/[^a-zA-Z0-9]/g, "_");
      link.setAttribute(
        "download",
        `Rekap_Nilai_${kelas.replace(/\s+/g, "_")}_${mapel.replace(/\s+/g, "_")}_${cleanJenis}_${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToastSuccess("File rekap nilai berhasil diunduh (format CSV/Excel)!");
    } catch (err) {
      console.error("Gagal download CSV:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Embedded print CSS for crisp, isolated print layout */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-penilaian-document, #printable-penilaian-document * {
            visibility: visible !important;
          }
          #printable-penilaian-document {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 1.5cm !important;
            background: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white shrink-0 no-print">
          <div className="flex items-center space-x-2">
            <Printer className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-bold">Cetak & Unduh Rekap Nilai Siswa</span>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-400/30">
              Kelas {kelas} - {mapel}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleDownloadExcel}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
              title="Unduh file format Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Unduh Excel (.xlsx)</span>
            </button>

            <button
              onClick={handleDownloadCSV}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 font-semibold rounded-xl text-xs flex items-center space-x-1 transition-all cursor-pointer border border-slate-700"
              title="Unduh format CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
              title="Cetak langsung atau simpan PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Laporan</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
              title="Tutup Modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div
          id="printable-penilaian-document"
          className="p-8 overflow-y-auto custom-scrollbar bg-white text-slate-900 space-y-5 print:p-0"
        >
          {/* Kop Surat Sekolah dengan Logo Kiri dan Logo Kanan */}
          <div className="border-b-4 border-double border-slate-900 pb-4 text-center relative flex items-center justify-between gap-3">
            {(config.Logo_Kiri || config.Logo_Sekolah) ? (
              <img
                src={config.Logo_Kiri || config.Logo_Sekolah}
                alt="Logo Kiri Kop"
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 hidden sm:block" />
            )}

            <div className="flex-1 px-2 text-center">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                {config.Pemerintah || "PEMERINTAH KABUPATEN / PROVINSI"}
              </h3>
              <h2 className="text-base sm:text-lg font-black uppercase text-slate-950">
                {config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH NEGERI"}
              </h2>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {config.Alamat_Sekolah || "Jalan Pendidikan No. 1, Indonesia"}
              </p>
            </div>

            {(config.Logo_Kanan || config.Logo_Sekolah) ? (
              <img
                src={config.Logo_Kanan || config.Logo_Sekolah}
                alt="Logo Kanan Kop"
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 hidden sm:block" />
            )}
          </div>

          {/* Title of Document */}
          <div className="text-center space-y-1">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-950 underline decoration-2">
              DAFTAR NILAI DAN REKAPITULASI HASIL BELAJAR SISWA
            </h3>
            <p className="text-xs font-bold text-slate-700">
              Tahun Pelajaran: {tahunAjaran} &nbsp;|&nbsp; {semester}
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 text-xs font-semibold border border-slate-300 rounded-xl p-3 bg-slate-50/70 gap-y-1.5">
            <div>
              <span className="text-slate-500">Mata Pelajaran:</span>{" "}
              <span className="font-bold text-slate-900">{mapel}</span>
            </div>
            <div>
              <span className="text-slate-500">Kelas / Rombel:</span>{" "}
              <span className="font-bold text-slate-900">Kelas {kelas}</span>
            </div>
            <div>
              <span className="text-slate-500">Jenis Asesmen:</span>{" "}
              <span className="font-bold text-amber-700">
                {rekapMode === "ledger" ? "Ledger Gabungan Seluruh Penilaian" : jenisPenilaian}
              </span>
            </div>
            <div>
              <span className="text-slate-500">KKM / KKTP:</span>{" "}
              <span className="font-bold text-slate-900">{kkm}</span>
            </div>
            <div>
              <span className="text-slate-500">Guru Pengampu:</span>{" "}
              <span className="font-bold text-slate-900">{currentTeacherName}</span>
            </div>
            <div>
              <span className="text-slate-500">NIP Guru:</span>{" "}
              <span className="font-mono text-slate-900">{currentTeacherNip}</span>
            </div>
          </div>

          {/* Table Data */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse border border-slate-900">
              <thead>
                <tr className="bg-slate-100 text-slate-950 font-black border border-slate-900 text-center">
                  <th className="border border-slate-900 p-2 w-10">No</th>
                  <th className="border border-slate-900 p-2 w-28">NISN</th>
                  <th className="border border-slate-900 p-2 text-left">Nama Lengkap Siswa</th>

                  {rekapMode === "single" ? (
                    <th className="border border-slate-900 p-2 w-20">Nilai</th>
                  ) : (
                    availableJenisList.map((j) => (
                      <th key={j} className="border border-slate-900 p-2 min-w-16">
                        {j}
                      </th>
                    ))
                  )}

                  {rekapMode === "ledger" && (
                    <th className="border border-slate-900 p-2 w-20">Rata-Rata</th>
                  )}
                  <th className="border border-slate-900 p-2 w-24">Predikat</th>
                  <th className="border border-slate-900 p-2 w-28">Keterangan</th>
                </tr>
              </thead>

              <tbody>
                {studentRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={rekapMode === "single" ? 6 : availableJenisList.length + 5}
                      className="p-6 text-center text-slate-400 italic border border-slate-900"
                    >
                      Belum ada data siswa / penilaian pada kriteria ini.
                    </td>
                  </tr>
                ) : (
                  studentRows.map((row) => (
                    <tr key={row.id} className="border border-slate-900 hover:bg-slate-50">
                      <td className="border border-slate-900 p-2 text-center font-bold text-slate-700">
                        {row.no}
                      </td>
                      <td className="border border-slate-900 p-2 text-center font-mono text-slate-600">
                        {row.nisn || "-"}
                      </td>
                      <td className="border border-slate-900 p-2 font-bold text-slate-900">
                        {row.nama}
                      </td>

                      {rekapMode === "single" ? (
                        <td className="border border-slate-900 p-2 text-center font-black text-slate-950 text-sm">
                          {row.singleScore !== "" ? row.singleScore : "-"}
                        </td>
                      ) : (
                        availableJenisList.map((j) => (
                          <td key={j} className="border border-slate-900 p-2 text-center font-bold">
                            {row.scores[j] !== undefined && row.scores[j] !== ""
                              ? row.scores[j]
                              : "-"}
                          </td>
                        ))
                      )}

                      {rekapMode === "ledger" && (
                        <td className="border border-slate-900 p-2 text-center font-black text-blue-700">
                          {row.averageScore !== "" ? row.averageScore : "-"}
                        </td>
                      )}

                      <td className="border border-slate-900 p-2 text-center font-semibold text-slate-800">
                        {row.predikat}
                      </td>

                      <td className="border border-slate-900 p-2 text-center font-bold">
                        <span
                          className={
                            row.status === "Tuntas"
                              ? "text-emerald-700 font-extrabold"
                              : row.status === "Belum Tuntas"
                              ? "text-rose-700 font-extrabold"
                              : "text-slate-400"
                          }
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

              {/* Table Footer: Summary Statistics */}
              <tfoot>
                <tr className="bg-slate-100 font-black border-t-2 border-slate-900 text-slate-950">
                  <td colSpan={3} className="border border-slate-900 p-2 text-right uppercase">
                    RATA-RATA KELAS:
                  </td>

                  {rekapMode === "single" ? (
                    <td className="border border-slate-900 p-2 text-center text-sm font-black text-amber-700">
                      {summaryStats.avgNilai}
                    </td>
                  ) : (
                    availableJenisList.map((j) => (
                      <td key={j} className="border border-slate-900 p-2 text-center text-xs font-black">
                        {summaryStats.columnAverages[j] || "-"}
                      </td>
                    ))
                  )}

                  {rekapMode === "ledger" && (
                    <td className="border border-slate-900 p-2 text-center text-sm font-black text-blue-700">
                      {summaryStats.avgNilai}
                    </td>
                  )}

                  <td colSpan={2} className="border border-slate-900 p-2 text-center text-[11px]">
                    Ketuntasan: {summaryStats.persenTuntas}% ({summaryStats.siswaTuntas}/{summaryStats.siswaDinilai} Siswa)
                  </td>
                </tr>

                <tr className="bg-slate-50 font-bold border border-slate-900 text-slate-800 text-[11px]">
                  <td colSpan={3} className="border border-slate-900 p-1.5 text-right uppercase">
                    NILAI TERTINGGI / TERENDAH:
                  </td>
                  <td
                    colSpan={rekapMode === "single" ? 3 : availableJenisList.length + 3}
                    className="border border-slate-900 p-1.5 text-left px-3"
                  >
                    Tertinggi: <span className="font-black text-emerald-700">{summaryStats.maxNilai}</span> &nbsp;|&nbsp; Terendah:{" "}
                    <span className="font-black text-rose-700">{summaryStats.minNilai}</span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Signature Section */}
          <div className="pt-6 grid grid-cols-2 text-center text-xs break-inside-avoid">
            <div>
              <p className="font-bold text-slate-950 uppercase">Mengetahui,</p>
              <p className="font-bold text-slate-950 uppercase">Kepala Sekolah</p>

              <div className="h-20 relative flex items-center justify-center my-1">
                {config.Cap_Sekolah && (
                  <img
                    src={config.Cap_Sekolah}
                    alt="Cap Sekolah"
                    className="absolute left-1/4 -top-1 w-20 h-20 object-contain opacity-85 pointer-events-none mix-blend-multiply"
                  />
                )}
                {config.Ttd_Kepsek ? (
                  <img
                    src={config.Ttd_Kepsek}
                    alt="TTD Kepsek"
                    className="h-16 max-w-[160px] object-contain relative z-10"
                  />
                ) : (
                  <div className="h-16" />
                )}
              </div>

              <p className="font-black text-slate-950 underline decoration-1">
                {config.Nama_Kepsek || "Nama Kepala Sekolah"}
              </p>
              <p className="text-[11px] font-mono text-slate-600">
                NIP. {config.NIP_Kepsek || "-"}
              </p>
            </div>

            <div>
              <p className="font-medium text-slate-700">
                {config.Tempat_Tanda_Tangan || "Tempat"},{" "}
                {new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <p className="font-bold text-slate-950 uppercase">
                Guru Mata Pelajaran / Wali Kelas
              </p>
              <div className="h-20" />
              <p className="font-black text-slate-950 underline decoration-1">
                {currentTeacherName}
              </p>
              <p className="text-[11px] font-mono text-slate-600">
                NIP. {currentTeacherNip}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
