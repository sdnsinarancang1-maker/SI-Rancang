import React from "react";
import { Printer, Download, X, FileSpreadsheet, Award } from "lucide-react";
import { Pengaturan, UserAccount, Mapel } from "../types";
import { downloadLegerSemuaMapelExcel } from "../lib/excelHelper";
import { showToastSuccess } from "../lib/swal";

export interface LegerStudentRow {
  no: number;
  id: string;
  nisn: string;
  nama: string;
  jenisKelamin?: string;
  scores: Record<string, number | "">; // mapel name or id to score
  totalNilai: number;
  rataRata: number;
  ranking: number;
  predikat: string;
  status: string;
}

interface CetakLegerSemuaMapelModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: Pengaturan;
  currentUser?: UserAccount | null;
  kelas: string;
  semester: string;
  tahunAjaran: string;
  kkm: number;
  mapelList: Mapel[];
  studentRows: LegerStudentRow[];
  mapelAverages: Record<string, number | "">;
  mapelMax: Record<string, number | "">;
  mapelMin: Record<string, number | "">;
  mapelTuntasCount: Record<string, number>;
  basisNilai?: string;
}

export const CetakLegerSemuaMapelModal: React.FC<CetakLegerSemuaMapelModalProps> = ({
  isOpen,
  onClose,
  config,
  currentUser,
  kelas,
  semester,
  tahunAjaran,
  kkm,
  mapelList,
  studentRows,
  mapelAverages,
  mapelMax,
  mapelMin,
  mapelTuntasCount,
  basisNilai,
}) => {
  if (!isOpen) return null;

  const currentTeacherName = currentUser?.nama || config.Nama_Guru || "Guru Kelas / Wali Kelas";
  const currentTeacherNip = currentUser?.nip || config.NIP_Guru || "-";
  const logoKiri = config.Logo_Kiri || config.Logo_Sekolah || "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU";
  const logoKanan = config.Logo_Kanan || config.Logo_Sekolah || "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU";

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadExcel = async () => {
    try {
      await downloadLegerSemuaMapelExcel({
        namaSekolah: config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH",
        kelas,
        semester,
        tahunAjaran,
        kkm,
        basisNilai: basisNilai || "Rata-Rata Akhir Semua Asesmen",
        namaGuru: currentTeacherName,
        nipGuru: currentTeacherNip,
        mapelList,
        studentRows,
        mapelAverages,
        mapelMax,
        mapelMin,
        mapelTuntasCount,
      });
      showToastSuccess("File Leger Semua Mapel (.xlsx) berhasil diunduh!");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto">
      <div className="bg-white dark:bg-slate-900 w-full max-w-6xl max-h-[94vh] rounded-2xl shadow-2xl flex flex-col border border-slate-200 dark:border-slate-800 print:shadow-none print:border-none print:max-w-none print:max-h-none print:w-full print:rounded-none">
        {/* Modal Top Control Bar (Hidden when printing) */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50 print:hidden shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                Pratinjau & Cetak Leger Nilai Semua Mapel (Kelas {kelas})
              </h3>
              <p className="text-[11px] text-slate-500">
                Format resmi rekap nilai lengkap seluruh mata pelajaran Kurikulum Merdeka / Nasional.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleDownloadExcel}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
              title="Unduh format Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Unduh Excel (.xlsx)</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Dokumen</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 text-slate-900 dark:text-slate-100 print:text-black print:overflow-visible print:p-0 print:space-y-4">
          {/* Header Kop Surat Resmi dengan Logo Kiri dan Logo Kanan */}
          <div className="border-b-2 border-slate-900 pb-3 flex items-center justify-between gap-3 text-center">
            {logoKiri ? (
              <img
                src={logoKiri}
                alt="Logo Kiri"
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 hidden sm:block" />
            )}

            <div className="flex-1 space-y-0.5">
              <p className="text-[11px] uppercase font-bold tracking-widest text-slate-700 dark:text-slate-300 print:text-black">
                {config.Pemerintah || "PEMERINTAH DAERAH PROVINSI / KABUPATEN"}
              </p>
              <h1 className="text-base md:text-lg font-black tracking-wide uppercase">
                {config.Nama_Sekolah || "SEKOLAH DASAR / MENENGAH NEGERI"}
              </h1>
              <h2 className="text-xs md:text-sm font-extrabold uppercase text-slate-800 dark:text-slate-200 print:text-black">
                LEGER NILAI HASIL BELAJAR SISWA (KUMPULAN NILAI SEMUA MATA PELAJARAN)
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 print:text-slate-700">
                {config.Alamat_Sekolah ? `${config.Alamat_Sekolah}` : "Jalan Pendidikan Nasional"}
                {config.NPSN ? ` | NPSN: ${config.NPSN}` : ""}
              </p>
            </div>

            {logoKanan ? (
              <img
                src={logoKanan}
                alt="Logo Kanan"
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 hidden sm:block" />
            )}
          </div>

          {/* Info Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs border border-slate-200 dark:border-slate-800 print:border-black p-3 rounded-xl print:rounded-none">
            <div>
              <span className="text-slate-500 font-semibold block">Kelas:</span>
              <strong className="font-bold">Kelas {kelas}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Semester:</span>
              <strong className="font-bold">{semester}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Tahun Pelajaran:</span>
              <strong className="font-bold">{tahunAjaran}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Standar KKM / KKTP:</span>
              <strong className="font-bold">{kkm}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Basis Nilai Mapel:</span>
              <strong className="font-bold text-teal-700 dark:text-teal-300 print:text-black">
                {basisNilai || "Rata-Rata Akhir"}
              </strong>
            </div>
          </div>

          {/* Leger Matrix Table */}
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-[11px] border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-200 text-slate-800 dark:text-slate-200 print:text-black font-extrabold text-center">
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black w-8">No</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black w-24">NISN</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black text-left min-w-[140px]">
                    Nama Siswa
                  </th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black w-8">L/P</th>
                  {mapelList.map((m) => (
                    <th
                      key={m.id}
                      className="p-2 border border-slate-300 dark:border-slate-700 print:border-black min-w-[65px] max-w-[90px] text-center"
                      title={m.namaMapel}
                    >
                      <div className="truncate text-[10px]">{m.ringkasan || m.namaMapel.slice(0, 10)}</div>
                    </th>
                  ))}
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black w-14 bg-amber-50 dark:bg-amber-950/30 print:bg-slate-100">
                    Total
                  </th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black w-14 bg-blue-50 dark:bg-blue-950/30 print:bg-slate-100">
                    Rata
                  </th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black w-10">Rank</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black w-12">Predikat</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700 print:border-black w-20">Ketuntasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 dark:divide-slate-700 print:divide-black">
                {studentRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={ mapelList.length + 9 }
                      className="p-6 text-center text-slate-400 border border-slate-300 dark:border-slate-700 print:border-black"
                    >
                      Belum ada siswa atau data nilai di kelas ini.
                    </td>
                  </tr>
                ) : (
                  studentRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 print:hover:bg-transparent"
                    >
                      <td className="p-1.5 text-center font-semibold border border-slate-300 dark:border-slate-700 print:border-black">
                        {row.no}
                      </td>
                      <td className="p-1.5 text-center font-mono border border-slate-300 dark:border-slate-700 print:border-black">
                        {row.nisn || "-"}
                      </td>
                      <td className="p-1.5 font-bold border border-slate-300 dark:border-slate-700 print:border-black">
                        {row.nama}
                      </td>
                      <td className="p-1.5 text-center font-semibold border border-slate-300 dark:border-slate-700 print:border-black">
                        {row.jenisKelamin || "-"}
                      </td>
                      {mapelList.map((m) => {
                        const score = row.scores[m.namaMapel] !== undefined ? row.scores[m.namaMapel] : row.scores[m.id];
                        const isUnderKkm = typeof score === "number" && score < kkm;
                        return (
                          <td
                            key={m.id}
                            className={`p-1.5 text-center font-semibold border border-slate-300 dark:border-slate-700 print:border-black ${
                              isUnderKkm
                                ? "text-red-600 dark:text-red-400 font-bold bg-red-50/50 print:text-black print:bg-transparent"
                                : ""
                            }`}
                          >
                            {score !== "" && score !== undefined ? score : "-"}
                          </td>
                        );
                      })}
                      <td className="p-1.5 text-center font-black bg-amber-50/70 dark:bg-amber-950/20 print:bg-transparent border border-slate-300 dark:border-slate-700 print:border-black">
                        {row.totalNilai || "-"}
                      </td>
                      <td className="p-1.5 text-center font-black bg-blue-50/70 dark:bg-blue-950/20 print:bg-transparent border border-slate-300 dark:border-slate-700 print:border-black">
                        {row.rataRata || "-"}
                      </td>
                      <td className="p-1.5 text-center font-bold text-amber-600 dark:text-amber-400 print:text-black border border-slate-300 dark:border-slate-700 print:border-black">
                        {row.ranking || "-"}
                      </td>
                      <td className="p-1.5 text-center font-bold border border-slate-300 dark:border-slate-700 print:border-black">
                        {row.predikat}
                      </td>
                      <td className="p-1.5 text-center border border-slate-300 dark:border-slate-700 print:border-black">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            row.status === "Tuntas"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 print:bg-transparent print:text-black"
                              : row.status === "Belum Tuntas"
                              ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 print:bg-transparent print:text-black"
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

              {/* Table Footer Averages */}
              <tfoot>
                <tr className="bg-slate-100 dark:bg-slate-800 font-extrabold print:bg-slate-100 border-t-2 border-slate-400">
                  <td
                    colSpan={4}
                    className="p-2 text-right border border-slate-300 dark:border-slate-700 print:border-black uppercase text-[10px]"
                  >
                    Rata-Rata Kelas
                  </td>
                  {mapelList.map((m) => (
                    <td
                      key={m.id}
                      className="p-1.5 text-center border border-slate-300 dark:border-slate-700 print:border-black font-black"
                    >
                      {mapelAverages[m.namaMapel] !== undefined && mapelAverages[m.namaMapel] !== ""
                        ? mapelAverages[m.namaMapel]
                        : "-"}
                    </td>
                  ))}
                  <td colSpan={5} className="border border-slate-300 dark:border-slate-700 print:border-black"></td>
                </tr>

                <tr className="bg-slate-50 dark:bg-slate-900 font-bold print:bg-transparent text-[10px]">
                  <td
                    colSpan={4}
                    className="p-1.5 text-right border border-slate-300 dark:border-slate-700 print:border-black uppercase"
                  >
                    Nilai Tertinggi
                  </td>
                  {mapelList.map((m) => (
                    <td
                      key={m.id}
                      className="p-1 text-center border border-slate-300 dark:border-slate-700 print:border-black font-semibold text-emerald-600 print:text-black"
                    >
                      {mapelMax[m.namaMapel] !== undefined && mapelMax[m.namaMapel] !== ""
                        ? mapelMax[m.namaMapel]
                        : "-"}
                    </td>
                  ))}
                  <td colSpan={5} className="border border-slate-300 dark:border-slate-700 print:border-black"></td>
                </tr>

                <tr className="bg-slate-50 dark:bg-slate-900 font-bold print:bg-transparent text-[10px]">
                  <td
                    colSpan={4}
                    className="p-1.5 text-right border border-slate-300 dark:border-slate-700 print:border-black uppercase"
                  >
                    Nilai Terendah
                  </td>
                  {mapelList.map((m) => (
                    <td
                      key={m.id}
                      className="p-1 text-center border border-slate-300 dark:border-slate-700 print:border-black font-semibold text-red-600 print:text-black"
                    >
                      {mapelMin[m.namaMapel] !== undefined && mapelMin[m.namaMapel] !== ""
                        ? mapelMin[m.namaMapel]
                        : "-"}
                    </td>
                  ))}
                  <td colSpan={5} className="border border-slate-300 dark:border-slate-700 print:border-black"></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Dual Signature Section */}
          <div className="pt-6 grid grid-cols-2 gap-8 text-xs text-center print:pt-4">
            <div className="space-y-2">
              <div>
                <p>Mengetahui,</p>
                <p className="font-bold">Kepala Sekolah</p>
              </div>

              <div className="h-16 relative flex items-center justify-center my-1">
                {config.Cap_Sekolah && (
                  <img
                    src={config.Cap_Sekolah}
                    alt="Cap Sekolah"
                    className="absolute left-1/4 -top-1 w-16 h-16 object-contain opacity-85 pointer-events-none mix-blend-multiply"
                  />
                )}
                {config.Ttd_Kepsek ? (
                  <img
                    src={config.Ttd_Kepsek}
                    alt="TTD Kepsek"
                    className="h-14 max-w-[140px] object-contain relative z-10"
                  />
                ) : (
                  <div className="h-14" />
                )}
              </div>

              <div className="space-y-0.5">
                <p className="font-black underline">{config.Nama_Kepsek || "( .................................................... )"}</p>
                <p className="text-slate-500 print:text-black">{config.NIP_Kepsek ? `NIP. ${config.NIP_Kepsek}` : "NIP. -"}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <p>
                  {config.Tempat_Tanda_Tangan || config.Kota || "Ditetapkan di Sekolah"}, {new Date().toLocaleDateString("id-ID")}
                </p>
                <p className="font-bold">Guru Kelas / Wali Kelas</p>
              </div>
              <div className="h-16" />
              <div className="space-y-0.5">
                <p className="font-black underline">{currentTeacherName}</p>
                <p className="text-slate-500 print:text-black">NIP. {currentTeacherNip}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
