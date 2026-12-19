import React, { useState } from "react";
import { Printer, Download, X, FileSpreadsheet, Calendar, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Pengaturan, UserAccount, Tabungan } from "../types";
import { showToastSuccess } from "../lib/swal";

export interface DailyTransactionSummary {
  tanggal: string;
  totalMasuk: number;
  totalKeluar: number;
  netto: number;
  totalTransaksi: number;
  totalSiswa: number;
  kelasList: string[];
  transactions: Tabungan[];
}

export interface MonthlyTransactionSummary {
  bulanKey: string;
  namaBulan: string;
  tahun: string;
  bulan: string;
  totalMasuk: number;
  totalKeluar: number;
  netto: number;
  totalTransaksi: number;
  totalSiswa: number;
  totalHariAktif: number;
  kelasList: string[];
  transactions: Tabungan[];
}

export interface MonthlyPeriodTotals {
  totalBulan: number;
  totalMasuk: number;
  totalKeluar: number;
  totalNetto: number;
  totalTransaksi: number;
  totalSiswa: number;
  totalHari: number;
}

export interface StudentMonthlySummary {
  id: string;
  idSiswa: string;
  namaSiswa: string;
  nisn: string;
  kelas: string;
  bulanKey: string;
  namaBulan: string;
  totalMasuk: number;
  totalKeluar: number;
  netto: number;
  totalTransaksi: number;
}

interface CetakRekapHarianTabunganModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: Pengaturan;
  currentUser?: UserAccount | null;
  isAdmin: boolean;
  teacherAssignedKelas: string[];
  selectedKelasFilter: string;
  selectedTanggalFilter: string;
  dailySummaries: DailyTransactionSummary[];
  dailyPeriodTotals: {
    totalMasuk: number;
    totalKeluar: number;
    totalNetto: number;
    totalTransaksi: number;
    totalSiswa: number;
    totalHari: number;
  };
  monthlySummaries?: MonthlyTransactionSummary[];
  monthlyPeriodTotals?: MonthlyPeriodTotals;
  studentMonthlySummaries?: StudentMonthlySummary[];
  initialMode?: "bulanan" | "bulanan_siswa" | "ringkas" | "rinci";
}

export const CetakRekapHarianTabunganModal: React.FC<CetakRekapHarianTabunganModalProps> = ({
  isOpen,
  onClose,
  config,
  currentUser,
  isAdmin,
  teacherAssignedKelas,
  selectedKelasFilter,
  selectedTanggalFilter,
  dailySummaries,
  dailyPeriodTotals,
  monthlySummaries = [],
  monthlyPeriodTotals = {
    totalBulan: 0,
    totalMasuk: 0,
    totalKeluar: 0,
    totalNetto: 0,
    totalTransaksi: 0,
    totalSiswa: 0,
    totalHari: 0,
  },
  studentMonthlySummaries = [],
  initialMode = "ringkas",
}) => {
  const [printDetailMode, setPrintDetailMode] = useState<"bulanan" | "bulanan_siswa" | "ringkas" | "rinci">(
    initialMode
  );

  React.useEffect(() => {
    if (initialMode) {
      setPrintDetailMode(initialMode);
    }
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const currentTeacherName = currentUser?.nama || config.Nama_Guru || "Pengelola Tabungan";
  const currentTeacherNip = currentUser?.nip || config.NIP_Guru || "-";

  const formatRp = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  const formatDateIndo = (dateStr: string) => {
    try {
      if (!dateStr || dateStr === "Tanpa Tanggal") return dateStr;
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const date = new Date(year, month, day);
        return new Intl.DateTimeFormat("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(date);
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCSV = () => {
    try {
      const isBulanan = printDetailMode === "bulanan";
      const isBulananSiswa = printDetailMode === "bulanan_siswa";
      const isHarian = printDetailMode === "ringkas";

      const titleLine = isBulanan
        ? `"LAPORAN REKAPITULASI TRANSAKSI TABUNGAN SISWA PER BULAN"`
        : isBulananSiswa
        ? `"LAPORAN REKAPITULASI TRANSAKSI TABUNGAN BULANAN PER SISWA"`
        : isHarian
        ? `"LAPORAN REKAPITULASI TRANSAKSI TABUNGAN SISWA PER HARI"`
        : `"LAPORAN RINCIAN TRANSAKSI TABUNGAN SISWA"`;

      const schoolLine = `"${config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH"}"`;
      const metaAkun = `"Lingkup Akun","${
        isAdmin ? "Keseluruhan Sekolah (Semua Kelas)" : `Kelas Binaan Guru (${teacherAssignedKelas.join(", ") || "Kelas Binaan"})`
      }"`;
      const metaKelas = `"Filter Kelas","${selectedKelasFilter ? `Kelas ${selectedKelasFilter}` : "Semua Kelas"}"`;
      const metaTanggal = `"Filter Tanggal","${selectedTanggalFilter ? formatDateIndo(selectedTanggalFilter) : "Semua Tanggal"}"`;
      const metaPetugas = `"Petugas / Guru","${currentTeacherName} (NIP: ${currentTeacherNip})"`;
      const metaCetak = `"Tanggal Cetak","${new Date().toLocaleDateString("id-ID")}"`;

      let csvLines: string[] = [
        titleLine,
        schoolLine,
        "",
        metaAkun,
        metaKelas,
        metaTanggal,
        metaPetugas,
        metaCetak,
        "",
      ];

      if (isBulanan) {
        csvLines.push(`"No","Bulan & Tahun","Hari Aktif","Kelas","Jumlah Transaksi","Total Setor (Masuk)","Total Tarik (Keluar)","Netto Bulanan"`);
        monthlySummaries.forEach((m, idx) => {
          csvLines.push(
            `"${idx + 1}","${m.namaBulan}","${m.totalHariAktif} Hari","${m.kelasList.join(", ") || "-"}","${m.totalTransaksi} Transaksi (${m.totalSiswa} Siswa)","${m.totalMasuk}","${m.totalKeluar}","${m.netto}"`
          );
        });
        csvLines.push("");
        csvLines.push(`"","TOTAL AKUMULASI PERIODE (${monthlySummaries.length} Bulan)","","","${monthlyPeriodTotals.totalTransaksi} Transaksi","${monthlyPeriodTotals.totalMasuk}","${monthlyPeriodTotals.totalKeluar}","${monthlyPeriodTotals.totalNetto}"`);
      } else if (isBulananSiswa) {
        csvLines.push(`"No","NISN","Nama Siswa","Kelas","Bulan & Tahun","Jumlah Transaksi","Total Setor (Masuk)","Total Tarik (Keluar)","Netto Bulanan"`);
        let totalSetorSiswa = 0;
        let totalTarikSiswa = 0;
        studentMonthlySummaries.forEach((sm, idx) => {
          totalSetorSiswa += sm.totalMasuk;
          totalTarikSiswa += sm.totalKeluar;
          csvLines.push(
            `"${idx + 1}","${sm.nisn || "-"}","${sm.namaSiswa}","${sm.kelas}","${sm.namaBulan}","${sm.totalTransaksi} Transaksi","${sm.totalMasuk}","${sm.totalKeluar}","${sm.netto}"`
          );
        });
        csvLines.push("");
        csvLines.push(`"","TOTAL KESELURUHAN (${studentMonthlySummaries.length} Baris Data)","","","","","${totalSetorSiswa}","${totalTarikSiswa}","${totalSetorSiswa - totalTarikSiswa}"`);
      } else if (isHarian) {
        csvLines.push(`"No","Hari & Tanggal","Kelas","Jumlah Transaksi","Total Setor (Masuk)","Total Tarik (Keluar)","Netto Harian"`);
        dailySummaries.forEach((d, idx) => {
          csvLines.push(
            `"${idx + 1}","${formatDateIndo(d.tanggal)}","${d.kelasList.join(", ") || "-"}","${d.totalTransaksi} Transaksi (${d.totalSiswa} Siswa)","${d.totalMasuk}","${d.totalKeluar}","${d.netto}"`
          );
        });
        csvLines.push("");
        csvLines.push(`"","TOTAL KESELURUHAN PERIODE","","${dailyPeriodTotals.totalTransaksi} Transaksi","${dailyPeriodTotals.totalMasuk}","${dailyPeriodTotals.totalKeluar}","${dailyPeriodTotals.totalNetto}"`);
      } else {
        csvLines.push(`"No","Tanggal","Nama Siswa","Kelas","Jenis Transaksi","Nominal Masuk","Nominal Keluar","Keterangan"`);
        let rowIdx = 1;
        dailySummaries.forEach((d) => {
          d.transactions.forEach((tx) => {
            const masuk = tx.jenis === "masuk" ? tx.nominal : 0;
            const keluar = tx.jenis === "keluar" ? tx.nominal : 0;
            csvLines.push(
              `"${rowIdx++}","${tx.tanggal}","${tx.namaSiswa}","${tx.kelas}","${tx.jenis === "masuk" ? "Setor" : "Tarik"}","${masuk}","${keluar}","${tx.keterangan || "-"}"`
            );
          });
        });
        csvLines.push("");
        csvLines.push(`"","TOTAL","","","","${dailyPeriodTotals.totalMasuk}","${dailyPeriodTotals.totalKeluar}",""`);
      }

      const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      const filePrefix = isBulanan ? "Rekap_Tabungan_Bulanan_" : isBulananSiswa ? "Rekap_Tabungan_Bulanan_Per_Siswa_" : isHarian ? "Rekap_Tabungan_Harian_" : "Rincian_Tabungan_Siswa_";
      link.setAttribute(
        "download",
        `${filePrefix}${selectedKelasFilter ? `Kelas_${selectedKelasFilter}_` : ""}${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToastSuccess("File CSV Rekap Tabungan berhasil diunduh!");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Modal Toolbar (Non-printable) */}
        <div className="flex flex-wrap items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 shrink-0 gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                {printDetailMode === "bulanan"
                  ? "Cetak Rekap Bulanan Tabungan"
                  : printDetailMode === "bulanan_siswa"
                  ? "Cetak Rekap Bulanan Per Siswa"
                  : printDetailMode === "ringkas"
                  ? "Cetak Rekap Harian Tabungan"
                  : "Cetak Rincian Transaksi Tabungan"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAdmin
                  ? "Mode Admin: Rekap Keseluruhan Sekolah"
                  : `Mode Guru: Sesuai Akun (${teacherAssignedKelas.join(", ") || "Kelas Binaan"})`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* View Mode in print preview */}
            <div className="flex items-center bg-slate-200/80 dark:bg-slate-700 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setPrintDetailMode("bulanan")}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  printDetailMode === "bulanan"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-black"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Per Bulan
              </button>
              <button
                type="button"
                onClick={() => setPrintDetailMode("bulanan_siswa")}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  printDetailMode === "bulanan_siswa"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-black"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Bulanan Siswa
              </button>
              <button
                type="button"
                onClick={() => setPrintDetailMode("ringkas")}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  printDetailMode === "ringkas"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-black"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Per Hari
              </button>
              <button
                type="button"
                onClick={() => setPrintDetailMode("rinci")}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  printDetailMode === "rinci"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-black"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Rinci Siswa
              </button>
            </div>

            <button
              onClick={handleDownloadCSV}
              type="button"
              className="px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl flex items-center space-x-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span>CSV</span>
            </button>

            <button
              onClick={handlePrint}
              type="button"
              className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-md flex items-center space-x-1.5 cursor-pointer transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Sekarang</span>
            </button>

            <button
              onClick={onClose}
              type="button"
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Preview Container */}
        <div className="p-4 sm:p-8 overflow-y-auto flex-1 bg-slate-100 dark:bg-slate-950 flex justify-center custom-scrollbar">
          <div
            id="printable-daily-tabungan"
            className="bg-white text-slate-900 w-full max-w-[850px] p-8 sm:p-10 rounded-2xl shadow-lg border border-slate-200 print:border-none print:shadow-none print:p-0 print:m-0 print:w-full print:max-w-none text-xs"
          >
            {/* Kop Sekolah dengan Logo Kiri dan Logo Kanan */}
            <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-center justify-between gap-3 text-center">
              {(config.Logo_Kiri || config.Logo_Sekolah) ? (
                <img
                  src={config.Logo_Kiri || config.Logo_Sekolah}
                  alt="Logo Kiri Kop"
                  className="w-16 h-16 object-contain shrink-0"
                />
              ) : (
                <div className="w-16 h-16 shrink-0 hidden sm:block" />
              )}

              <div className="flex-1">
                {config.Pemerintah && (
                  <p className="text-[11px] uppercase font-bold tracking-widest text-slate-700">
                    {config.Pemerintah}
                  </p>
                )}
                <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 mt-0.5">
                  {config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH NEGERI"}
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {config.Alamat_Sekolah || "Jl. Pendidikan No. 1, Desa / Kelurahan, Kecamatan, Kota / Kabupaten"}
                </p>
              </div>

              {(config.Logo_Kanan || config.Logo_Sekolah) ? (
                <img
                  src={config.Logo_Kanan || config.Logo_Sekolah}
                  alt="Logo Kanan Kop"
                  className="w-16 h-16 object-contain shrink-0"
                />
              ) : (
                <div className="w-16 h-16 shrink-0 hidden sm:block" />
              )}
            </div>

            {/* Document Title */}
            <div className="text-center my-4">
              <h3 className="text-sm sm:text-base font-black uppercase underline decoration-2 underline-offset-4 tracking-wide text-slate-950">
                {printDetailMode === "bulanan"
                  ? "LAPORAN REKAPITULASI TRANSAKSI TABUNGAN SISWA BULANAN"
                  : printDetailMode === "bulanan_siswa"
                  ? "LAPORAN REKAPITULASI TRANSAKSI TABUNGAN BULANAN PER SISWA"
                  : printDetailMode === "ringkas"
                  ? "LAPORAN REKAPITULASI TRANSAKSI TABUNGAN SISWA HARIAN"
                  : "LAPORAN RINCIAN TRANSAKSI TABUNGAN SISWA"}
              </h3>
              <p className="text-[11px] text-slate-600 font-semibold mt-1">
                {isAdmin
                  ? "Lingkup: Akses Administrator (Keseluruhan Kelas)"
                  : `Lingkup: Akun Guru (${teacherAssignedKelas.join(", ") || "Kelas Binaan"})`}
              </p>
            </div>

            {/* Metadata Info Grid */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200 mb-4">
              <div>
                <span className="text-slate-500 font-medium">Filter Kelas: </span>
                <span className="font-bold text-slate-900">
                  {selectedKelasFilter ? `Kelas ${selectedKelasFilter}` : "Semua Kelas"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Petugas / Pengelola: </span>
                <span className="font-bold text-slate-900">{currentTeacherName}</span>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Periode Transaksi: </span>
                <span className="font-bold text-slate-900">
                  {printDetailMode === "bulanan"
                    ? `${monthlySummaries.length} Bulan Aktif`
                    : printDetailMode === "bulanan_siswa"
                    ? `${studentMonthlySummaries.length} Data Siswa Terdaftar`
                    : selectedTanggalFilter
                    ? formatDateIndo(selectedTanggalFilter)
                    : "Semua Tanggal Transaksi"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Tanggal Cetak: </span>
                <span className="font-bold text-slate-900">
                  {new Date().toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>

            {/* Table 1: Mode Bulanan */}
            {printDetailMode === "bulanan" ? (
              <div className="overflow-x-auto my-3">
                <table className="w-full text-left border-collapse text-xs border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                      <th className="p-2 border border-slate-300 text-center w-10">No</th>
                      <th className="p-2 border border-slate-300 min-w-[150px]">Bulan & Tahun</th>
                      <th className="p-2 border border-slate-300 text-center w-24">Hari Aktif</th>
                      <th className="p-2 border border-slate-300 text-center w-28">Kelas</th>
                      <th className="p-2 border border-slate-300 text-center w-32">Jml Transaksi</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[110px]">Setor (Masuk)</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[110px]">Tarik (Keluar)</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[110px]">Netto Bulanan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlySummaries.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-4 text-center text-slate-400 italic border border-slate-300">
                          Tidak ada transaksi yang tercatat pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      monthlySummaries.map((m, i) => (
                        <tr key={m.bulanKey} className="border-b border-slate-200 hover:bg-slate-50">
                          <td className="p-2 border border-slate-300 text-center font-bold text-slate-500">{i + 1}</td>
                          <td className="p-2 border border-slate-300 font-bold text-slate-900">
                            {m.namaBulan}
                          </td>
                          <td className="p-2 border border-slate-300 text-center font-semibold text-slate-700">
                            {m.totalHariAktif} Hari
                          </td>
                          <td className="p-2 border border-slate-300 text-center font-semibold text-slate-700">
                            {m.kelasList.join(", ") || "-"}
                          </td>
                          <td className="p-2 border border-slate-300 text-center font-bold text-slate-800">
                            {m.totalTransaksi} Tx ({m.totalSiswa} Siswa)
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-bold text-emerald-700">
                            + {formatRp(m.totalMasuk)}
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-bold text-red-700">
                            - {formatRp(m.totalKeluar)}
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-black text-slate-900">
                            {m.netto >= 0 ? `+ ${formatRp(m.netto)}` : `- ${formatRp(Math.abs(m.netto))}`}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-black border-t-2 border-slate-400 text-slate-900">
                      <td colSpan={4} className="p-2 border border-slate-300 text-center uppercase tracking-wider">
                        Total Akumulasi Periode ({monthlySummaries.length} Bulan)
                      </td>
                      <td className="p-2 border border-slate-300 text-center">
                        {monthlyPeriodTotals.totalTransaksi} Transaksi
                      </td>
                      <td className="p-2 border border-slate-300 text-right text-emerald-700">
                        {formatRp(monthlyPeriodTotals.totalMasuk)}
                      </td>
                      <td className="p-2 border border-slate-300 text-right text-red-700">
                        {formatRp(monthlyPeriodTotals.totalKeluar)}
                      </td>
                      <td className="p-2 border border-slate-300 text-right text-slate-950">
                        {formatRp(monthlyPeriodTotals.totalNetto)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : printDetailMode === "bulanan_siswa" ? (
              /* Table: Mode Bulanan Siswa */
              <div className="overflow-x-auto my-3">
                <table className="w-full text-left border-collapse text-xs border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                      <th className="p-2 border border-slate-300 text-center w-10">No</th>
                      <th className="p-2 border border-slate-300 whitespace-nowrap">NISN</th>
                      <th className="p-2 border border-slate-300 min-w-[140px]">Nama Siswa</th>
                      <th className="p-2 border border-slate-300 text-center w-16">Kelas</th>
                      <th className="p-2 border border-slate-300 min-w-[120px]">Bulan & Tahun</th>
                      <th className="p-2 border border-slate-300 text-center w-24">Jml Tx</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[100px]">Setor (Masuk)</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[100px]">Tarik (Keluar)</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[100px]">Netto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentMonthlySummaries.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-4 text-center text-slate-400 italic border border-slate-300">
                          Tidak ada transaksi bulanan siswa yang tercatat pada filter ini.
                        </td>
                      </tr>
                    ) : (
                      studentMonthlySummaries.map((sm, i) => (
                        <tr key={sm.id || `${sm.idSiswa}_${sm.bulanKey}`} className="border-b border-slate-200 hover:bg-slate-50">
                          <td className="p-2 border border-slate-300 text-center font-bold text-slate-500">{i + 1}</td>
                          <td className="p-2 border border-slate-300 text-slate-600 font-mono text-[11px] whitespace-nowrap">{sm.nisn || "-"}</td>
                          <td className="p-2 border border-slate-300 font-bold text-slate-900">{sm.namaSiswa}</td>
                          <td className="p-2 border border-slate-300 text-center font-bold text-slate-700">{sm.kelas}</td>
                          <td className="p-2 border border-slate-300 font-medium text-slate-800">{sm.namaBulan}</td>
                          <td className="p-2 border border-slate-300 text-center font-semibold text-slate-700">{sm.totalTransaksi} Tx</td>
                          <td className="p-2 border border-slate-300 text-right font-bold text-emerald-700">
                            + {formatRp(sm.totalMasuk)}
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-bold text-red-700">
                            - {formatRp(sm.totalKeluar)}
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-black text-slate-900">
                            {sm.netto >= 0 ? `+ ${formatRp(sm.netto)}` : `- ${formatRp(Math.abs(sm.netto))}`}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {studentMonthlySummaries.length > 0 && (
                    <tfoot>
                      {(() => {
                        const totalMasuk = studentMonthlySummaries.reduce((sum, x) => sum + x.totalMasuk, 0);
                        const totalKeluar = studentMonthlySummaries.reduce((sum, x) => sum + x.totalKeluar, 0);
                        const totalTx = studentMonthlySummaries.reduce((sum, x) => sum + x.totalTransaksi, 0);
                        const netto = totalMasuk - totalKeluar;
                        return (
                          <tr className="bg-slate-100 font-black border-t-2 border-slate-400 text-slate-900">
                            <td colSpan={5} className="p-2 border border-slate-300 text-center uppercase tracking-wider">
                              Total Akumulasi ({studentMonthlySummaries.length} Data Transaksi Siswa)
                            </td>
                            <td className="p-2 border border-slate-300 text-center">
                              {totalTx} Tx
                            </td>
                            <td className="p-2 border border-slate-300 text-right text-emerald-700">
                              + {formatRp(totalMasuk)}
                            </td>
                            <td className="p-2 border border-slate-300 text-right text-red-700">
                              - {formatRp(totalKeluar)}
                            </td>
                            <td className="p-2 border border-slate-300 text-right text-slate-950">
                              {netto >= 0 ? "+" : "-"} {formatRp(Math.abs(netto))}
                            </td>
                          </tr>
                        );
                      })()}
                    </tfoot>
                  )}
                </table>
              </div>
            ) : printDetailMode === "ringkas" ? (
              <div className="overflow-x-auto my-3">
                <table className="w-full text-left border-collapse text-xs border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                      <th className="p-2 border border-slate-300 text-center w-10">No</th>
                      <th className="p-2 border border-slate-300 min-w-[140px]">Hari & Tanggal</th>
                      <th className="p-2 border border-slate-300 text-center w-28">Kelas</th>
                      <th className="p-2 border border-slate-300 text-center w-28">Jml Transaksi</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[110px]">Setor (Masuk)</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[110px]">Tarik (Keluar)</th>
                      <th className="p-2 border border-slate-300 text-right min-w-[110px]">Netto Harian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailySummaries.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-4 text-center text-slate-400 italic border border-slate-300">
                          Tidak ada transaksi yang tercatat pada filter ini.
                        </td>
                      </tr>
                    ) : (
                      dailySummaries.map((d, i) => (
                        <tr key={d.tanggal} className="border-b border-slate-200 hover:bg-slate-50">
                          <td className="p-2 border border-slate-300 text-center font-bold text-slate-500">{i + 1}</td>
                          <td className="p-2 border border-slate-300 font-bold text-slate-900">
                            {formatDateIndo(d.tanggal)}
                          </td>
                          <td className="p-2 border border-slate-300 text-center font-semibold text-slate-700">
                            {d.kelasList.join(", ") || "-"}
                          </td>
                          <td className="p-2 border border-slate-300 text-center font-bold text-slate-800">
                            {d.totalTransaksi} Tx ({d.totalSiswa} Siswa)
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-bold text-emerald-700">
                            + {formatRp(d.totalMasuk)}
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-bold text-red-700">
                            - {formatRp(d.totalKeluar)}
                          </td>
                          <td className="p-2 border border-slate-300 text-right font-black text-slate-900">
                            {d.netto >= 0 ? `+ ${formatRp(d.netto)}` : `- ${formatRp(Math.abs(d.netto))}`}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-black border-t-2 border-slate-400 text-slate-900">
                      <td colSpan={3} className="p-2 border border-slate-300 text-center uppercase tracking-wider">
                        Total Akumulasi Periode ({dailySummaries.length} Hari)
                      </td>
                      <td className="p-2 border border-slate-300 text-center">
                        {dailyPeriodTotals.totalTransaksi} Transaksi
                      </td>
                      <td className="p-2 border border-slate-300 text-right text-emerald-700">
                        {formatRp(dailyPeriodTotals.totalMasuk)}
                      </td>
                      <td className="p-2 border border-slate-300 text-right text-red-700">
                        {formatRp(dailyPeriodTotals.totalKeluar)}
                      </td>
                      <td className="p-2 border border-slate-300 text-right text-slate-950">
                        {formatRp(dailyPeriodTotals.totalNetto)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              /* Table: Rinci (Per Siswa per Hari) */
              <div className="overflow-x-auto my-3">
                <table className="w-full text-left border-collapse text-xs border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                      <th className="p-2 border border-slate-300 text-center w-10">No</th>
                      <th className="p-2 border border-slate-300 whitespace-nowrap">Tanggal</th>
                      <th className="p-2 border border-slate-300">Nama Siswa</th>
                      <th className="p-2 border border-slate-300 text-center w-16">Kelas</th>
                      <th className="p-2 border border-slate-300 text-right">Setor (Masuk)</th>
                      <th className="p-2 border border-slate-300 text-right">Tarik (Keluar)</th>
                      <th className="p-2 border border-slate-300">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailySummaries.flatMap((d) => d.transactions).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-4 text-center text-slate-400 italic border border-slate-300">
                          Tidak ada transaksi yang tercatat.
                        </td>
                      </tr>
                    ) : (
                      (() => {
                        let counter = 1;
                        return dailySummaries.map((day) => (
                          <React.Fragment key={day.tanggal}>
                            <tr className="bg-slate-100 font-bold text-[11px] text-slate-800 border-t border-b border-slate-300">
                              <td colSpan={4} className="p-2 pl-3">
                                📅 {formatDateIndo(day.tanggal)} ({day.totalTransaksi} Transaksi)
                              </td>
                              <td className="p-2 text-right text-emerald-700">
                                + {formatRp(day.totalMasuk)}
                              </td>
                              <td className="p-2 text-right text-red-700">
                                - {formatRp(day.totalKeluar)}
                              </td>
                              <td className="p-2 text-right font-black">
                                Netto: {formatRp(day.netto)}
                              </td>
                            </tr>
                            {day.transactions.map((tx) => (
                              <tr key={tx.id} className="border-b border-slate-200 hover:bg-slate-50">
                                <td className="p-2 border border-slate-300 text-center text-slate-500 font-bold">
                                  {counter++}
                                </td>
                                <td className="p-2 border border-slate-300 whitespace-nowrap text-slate-700 font-medium">
                                  {tx.tanggal}
                                </td>
                                <td className="p-2 border border-slate-300 font-bold text-slate-900">
                                  {tx.namaSiswa}
                                </td>
                                <td className="p-2 border border-slate-300 text-center font-semibold text-slate-700">
                                  {tx.kelas}
                                </td>
                                <td className="p-2 border border-slate-300 text-right font-bold text-emerald-700 whitespace-nowrap">
                                  {tx.jenis === "masuk" ? formatRp(tx.nominal) : "-"}
                                </td>
                                <td className="p-2 border border-slate-300 text-right font-bold text-red-700 whitespace-nowrap">
                                  {tx.jenis === "keluar" ? formatRp(tx.nominal) : "-"}
                                </td>
                                <td className="p-2 border border-slate-300 text-slate-600 italic">
                                  {tx.keterangan || "-"}
                                </td>
                              </tr>
                            ))}
                          </React.Fragment>
                        ));
                      })()
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-black border-t-2 border-slate-400 text-slate-900">
                      <td colSpan={4} className="p-2 border border-slate-300 text-center uppercase tracking-wider">
                        Total Akumulasi Periode
                      </td>
                      <td className="p-2 border border-slate-300 text-right text-emerald-700">
                        {formatRp(dailyPeriodTotals.totalMasuk)}
                      </td>
                      <td className="p-2 border border-slate-300 text-right text-red-700">
                        {formatRp(dailyPeriodTotals.totalKeluar)}
                      </td>
                      <td className="p-2 border border-slate-300 text-slate-950">
                        Netto: {formatRp(dailyPeriodTotals.totalNetto)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {/* Signatures Section */}
            <div className="grid grid-cols-2 gap-8 mt-10 text-xs text-slate-900 pt-4 break-inside-avoid">
              <div className="text-center">
                <p>Mengetahui,</p>
                <p className="font-semibold">Kepala Sekolah</p>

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

                <p className="font-bold underline decoration-1 underline-offset-2">
                  {config.Nama_Kepsek || "Nama Kepala Sekolah"}
                </p>
                <p className="text-[11px] text-slate-600">NIP. {config.NIP_Kepsek || "-"}</p>
              </div>

              <div className="text-center">
                <p>{config.Tempat_Tanda_Tangan || "Tempat"}, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
                <p className="font-semibold">
                  {isAdmin ? "Pengelola Tabungan / Administrator" : "Guru / Wali Kelas"}
                </p>
                <div className="h-20" />
                <p className="font-bold underline decoration-1 underline-offset-2">
                  {currentTeacherName}
                </p>
                <p className="text-[11px] text-slate-600">NIP. {currentTeacherNip}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
