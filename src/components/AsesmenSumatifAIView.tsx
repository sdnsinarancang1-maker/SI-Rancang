import React, { useState } from "react";
import { ClipboardList, Printer, Download, Loader2, Sparkles, AlertTriangle, FileText, CheckSquare } from "lucide-react";
import { Pengaturan } from "../types";
import { notifySimpanError, notifySimpanSuccess } from "../lib/swal";
import { downloadWordDocument, printHtmlDocument, sanitizeAdminHtml } from "../lib/docExportHelper";

interface AsesmenSumatifAIViewProps {
  config: Pengaturan;
}

export const AsesmenSumatifAIView: React.FC<AsesmenSumatifAIViewProps> = ({ config }) => {
  const [form, setForm] = useState({
    namaSekolah: config.Nama_Sekolah || "SDN 1 Sinarancang",
    namaGuru: config.Nama_Guru || "",
    nipGuru: config.NIP_Guru || "-",
    namaKepsek: config.Nama_Kepsek || "Kepala Sekolah",
    nipKepsek: config.NIP_Kepsek || "-",
    kotaTanggal: `${config.Tempat_Tanda_Tangan || "Cirebon"}, 14 Juli 2026`,
    mataPelajaran: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kelasFase: "Fase B / Kelas IV",
    semester: "Semester 1 (Ganjil)",
    tahunAjaran: "2026/2027",
    jenisAsesmen: "Sumatif Akhir Lingkup Materi (SALM)",
    topik: "Tumbuhan, Sumber Kehidupan di Bumi",
    tpSpesifik:
      "Peserta didik mampu mengidentifikasi bagian tubuh tumbuhan, menganalisis proses fotosintesis, serta mengaitkannya dengan kelestarian ekosistem.",
    jumlahPg: "10",
    jumlahIsian: "5",
    jumlahUraian: "5",
    levelKognitif: "Proporsional LOTS (C1-C2), MOTS (C3), & HOTS (C4-C6)"
  });

  const [loading, setLoading] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const handleGenerate = async () => {
    if (!form.mataPelajaran.trim() || !form.topik.trim() || !form.tpSpesifik.trim()) {
      notifySimpanError("Mata Pelajaran, Topik, dan Tujuan Pembelajaran wajib diisi.");
      return;
    }

    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/generate-asesmen-sumatif", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await res.json();
      if (data.status === "success" && data.html) {
        setGeneratedHtml(sanitizeAdminHtml(data.html));
        notifySimpanSuccess("Bank Soal & Instrumen Asesmen Sumatif berhasil dibuat!");
      } else {
        throw new Error(data.message || "Gagal membuat asesmen sumatif.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Terjadi kesalahan saat memproses Asesmen Sumatif AI.");
      notifySimpanError(err?.message || "Gagal menyusun instrumen Asesmen Sumatif AI.");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    printHtmlDocument(generatedHtml, `Asesmen Sumatif - ${form.mataPelajaran} - ${form.topik}`, "portrait");
  };

  const handleDownloadWord = () => {
    downloadWordDocument(
      generatedHtml,
      `Asesmen_Sumatif_${form.mataPelajaran}_${form.topik}`,
      `Asesmen Sumatif - ${form.mataPelajaran}`,
      "portrait"
    );
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[80vh]">
      {/* Left Form Panel */}
      <div className="w-full lg:w-[440px] bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 flex flex-col shrink-0 overflow-hidden">
        <div className="p-5 bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-900 text-white space-y-1.5">
          <div className="flex items-center space-x-2">
            <ClipboardList className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-base tracking-tight">Asesmen Sumatif AI</h2>
          </div>
          <p className="text-xs text-slate-300 font-medium">
            Generator Bank Soal HOTS, Kisi-Kisi, Kunci Jawaban &amp; Pedoman Penskoran
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
          {errorMsg && (
            <div className="p-3 bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-semibold rounded-xl flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Sekolah</label>
              <input
                id="namaSekolah"
                type="text"
                value={form.namaSekolah}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Guru Penyusun</label>
              <input
                id="namaGuru"
                type="text"
                value={form.namaGuru}
                onChange={handleChange}
                placeholder="Nama & Gelar"
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Mata Pelajaran *</label>
              <input
                id="mataPelajaran"
                type="text"
                value={form.mataPelajaran}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Fase / Kelas *</label>
              <input
                id="kelasFase"
                type="text"
                value={form.kelasFase}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Jenis Asesmen</label>
              <select
                id="jenisAsesmen"
                value={form.jenisAsesmen}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none font-semibold"
              >
                <option value="Sumatif Akhir Lingkup Materi (SALM)">Sumatif Lingkup Materi</option>
                <option value="Sumatif Tengah Semester (STS)">Sumatif Tengah Semester (STS)</option>
                <option value="Sumatif Akhir Semester (SAS)">Sumatif Akhir Semester (SAS)</option>
                <option value="Sumatif Akhir Tahun (SAT)">Sumatif Akhir Tahun (SAT)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Semester &amp; Tahun</label>
              <input
                id="semester"
                type="text"
                value={form.semester}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Topik / Lingkup Materi *</label>
            <input
              id="topik"
              type="text"
              value={form.topik}
              onChange={handleChange}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none font-bold text-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tujuan Pembelajaran (TP) yang Diuji *</label>
            <textarea
              id="tpSpesifik"
              rows={3}
              value={form.tpSpesifik}
              onChange={handleChange}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none leading-relaxed"
            />
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Komposisi Jumlah Soal
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Pilihan Ganda</label>
                <input
                  id="jumlahPg"
                  type="number"
                  min={0}
                  max={40}
                  value={form.jumlahPg}
                  onChange={handleChange}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-center"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Isian / PGK</label>
                <input
                  id="jumlahIsian"
                  type="number"
                  min={0}
                  max={20}
                  value={form.jumlahIsian}
                  onChange={handleChange}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-center"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Uraian HOTS</label>
                <input
                  id="jumlahUraian"
                  type="number"
                  min={0}
                  max={15}
                  value={form.jumlahUraian}
                  onChange={handleChange}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-center"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Distribusi Kognitif Taksonomi Bloom</label>
              <select
                id="levelKognitif"
                value={form.levelKognitif}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 outline-none"
              >
                <option value="Proporsional LOTS (C1-C2), MOTS (C3), & HOTS (C4-C6)">Proporsional (LOTS + MOTS + HOTS)</option>
                <option value="Dominan HOTS Penalaran & Studi Kasus (C4-C6)">Dominan HOTS (C4-C6)</option>
                <option value="Dasar & Aplikasi Kontekstual (C1-C3)">Dasar &amp; Aplikasi (C1-C3)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-extrabold py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Menyusun Bank Soal Sumatif...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>GENERATE ASESMEN SUMATIF AI</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Workspace */}
      <div className="flex-1 bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-white">Pratinjau Kisi-Kisi, Bank Soal &amp; Kunci Jawaban</h3>
              <p className="text-[11px] text-slate-500">Siap cetak PDF A4 atau unduh Word (.doc) untuk diedit</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              onClick={handlePrint}
              disabled={!generatedHtml}
              className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak PDF</span>
            </button>
            <button
              onClick={handleDownloadWord}
              disabled={!generatedHtml}
              className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Word (.DOC)</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-950/80 custom-scrollbar">
          {!generatedHtml && !loading && (
            <div className="h-[500px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-white/60 dark:bg-slate-900/60">
              <CheckSquare className="w-16 h-16 text-slate-300 dark:text-slate-600 mb-4" />
              <h4 className="font-bold text-slate-700 dark:text-slate-300 text-base">Instrumen Asesmen Sumatif Belum Dibuat</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Tentukan jumlah soal PG, Isian, dan Uraian HOTS di sebelah kiri lalu klik <b>GENERATE ASESMEN SUMATIF AI</b>.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-[500px] flex flex-col items-center justify-center text-center p-8 space-y-4">
              <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
              <h4 className="font-bold text-slate-800 dark:text-white text-base">Merancang Kisi-Kisi &amp; Soal Sumatif...</h4>
              <p className="text-xs text-slate-500 max-w-md">
                AI sedang menyusun kisi-kisi taksonomi Bloom, soal pilihan ganda, isian, uraian HOTS, beserta kunci jawaban &amp; rubrik penskoran.
              </p>
            </div>
          )}

          {generatedHtml && !loading && (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 p-8 sm:p-10 shadow-xl rounded-xl border border-slate-200 text-xs leading-relaxed">
              <div
                dangerouslySetInnerHTML={{ __html: generatedHtml }}
                className="prose max-w-none prose-h1:text-lg prose-h1:font-black prose-h1:text-center prose-h1:text-slate-900 prose-h2:text-sm prose-h2:font-bold prose-h2:border-b-2 prose-h2:border-slate-800 prose-h2:pb-1 prose-h2:mt-6 prose-table:w-full prose-table:border-collapse prose-th:border prose-th:border-slate-700 prose-th:p-2 prose-th:bg-slate-900 prose-th:text-white prose-td:border prose-td:border-slate-300 prose-td:p-2"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
