import React, { useState } from "react";
import { Wand2, Printer, Download, Sparkles, FileText, Loader2, AlertTriangle, BookOpen, Target, HeartHandshake, Smile } from "lucide-react";
import { ModulFormState, Pengaturan } from "../types";
import { notifySimpanSuccess, notifySimpanError } from "../lib/swal";
import { printHtmlDocument, downloadWordDocument, sanitizeAdminHtml } from "../lib/docExportHelper";

interface ModulAjarAIViewProps {
  config: Pengaturan;
}

export const ModulAjarAIView: React.FC<ModulAjarAIViewProps> = ({ config }) => {
  const [form, setForm] = useState<ModulFormState & { tpSpesifik: string; deepLearningFocus: string }>({
    namaGuru: config.Nama_Guru || "",
    namaSekolah: config.Nama_Sekolah || "",
    tahunAjaran: "2026/2027",
    jenjang: "SD",
    fase: "Fase B (Kelas 3-4)",
    kelas: "IV",
    waktu: "2 x 35 Menit",
    mataPelajaran: "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    topik: "Tumbuhan, Sumber Kehidupan di Bumi",
    subTopik: "Fotosintesis dan Peran Tumbuhan bagi Ekosistem",
    jumlahPertemuan: "2",
    model: "Problem Based Learning (PBL)",
    metode: "",
    tujuan: "Peserta didik mampu menyelidiki proses fotosintesis pada tumbuhan serta mengaitkannya dengan pentingnya menjaga kelestarian lingkungan sekitar.",
    tpSpesifik: "Peserta didik mampu menyelidiki proses fotosintesis pada tumbuhan serta mengaitkannya dengan pentingnya menjaga kelestarian lingkungan sekitar.",
    deepLearningFocus: "Mindful Learning (Berkesadaran Penuh), Meaningful Learning (Bermakna & Kontekstual), dan Joyful Learning (Menggembirakan & Interaktif)",
    karakteristik: "Siswa antusias belajar melalui observasi langsung, percobaan sederhana, dan diskusi kelompok."
  });

  const [loading, setLoading] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [id]: value,
      ...(id === "tpSpesifik" ? { tujuan: value } : {})
    }));
  };

  const handleGenerate = async () => {
    if (
      !form.namaGuru ||
      !form.namaSekolah ||
      !form.tahunAjaran ||
      !form.jenjang ||
      !form.fase ||
      !form.kelas ||
      !form.mataPelajaran ||
      !form.topik ||
      !form.tpSpesifik.trim() ||
      !form.waktu ||
      !form.model
    ) {
      notifySimpanError("Mohon lengkapi seluruh kolom wajib bertanda bintang (*), termasuk 1 TP Spesifik.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/generate-modul", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          namaKepsek: config.Nama_Kepsek || "Kepala Sekolah",
          nipKepsek: config.NIP_Kepsek || "-",
          nipGuru: config.NIP_Guru || "-",
          kotaTanggal: `${config.Tempat_Tanda_Tangan || "Cirebon"}, 14 Juli 2026`
        })
      });

      const data = await res.json();
      if (data.status === "success" && data.html) {
        const cleaned = sanitizeAdminHtml(data.html);
        setGeneratedHtml(cleaned);
        setSuccessMsg("Modul Ajar Deep Learning untuk 1 TP Spesifik berhasil disusun!");
        notifySimpanSuccess("Modul Ajar Deep Learning AI berhasil dibuat dan siap dicetak!");
      } else {
        throw new Error(data.message || "Gagal membuat modul AI.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan saat memproses generator AI.");
      notifySimpanError(err.message || "Terjadi kesalahan saat memproses generator AI.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportWord = () => {
    downloadWordDocument(
      generatedHtml,
      `Modul_Ajar_DeepLearning_${form.topik || "Modul"}`,
      `Modul Ajar Deep Learning - ${form.topik}`,
      "portrait"
    );
  };

  const handlePrint = () => {
    printHtmlDocument(
      generatedHtml,
      `Modul Ajar Deep Learning - ${form.topik}`,
      "portrait"
    );
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[80vh]">
      {/* Left Form Panel */}
      <div className="w-full lg:w-[440px] bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 flex flex-col shrink-0 overflow-hidden">
        {/* Header */}
        <div className="p-5 bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white space-y-1.5">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-base tracking-tight">Modul Ajar Deep Learning AI</h2>
          </div>
          <p className="text-xs text-blue-200 font-medium">
            Mindful, Meaningful &amp; Joyful Learning untuk 1 Tujuan Pembelajaran Spesifik
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-sky-200 border border-white/15">
              <Target className="w-3 h-3" /> Mindful
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-emerald-200 border border-white/15">
              <HeartHandshake className="w-3 h-3" /> Meaningful
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-amber-200 border border-white/15">
              <Smile className="w-3 h-3" /> Joyful
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {errorMsg && (
            <div className="p-3 bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 text-xs font-semibold rounded-xl flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 text-xs font-semibold rounded-xl flex items-center space-x-2">
              <Sparkles className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Section Data Pengajar */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700 pb-1">
              Data Pengajar &amp; Sekolah
            </p>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Nama Guru / Penyusun *</label>
              <input
                type="text"
                id="namaGuru"
                value={form.namaGuru}
                onChange={handleChange}
                placeholder="Gelar dan Nama Lengkap"
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Nama Sekolah *</label>
                <input
                  type="text"
                  id="namaSekolah"
                  value={form.namaSekolah}
                  onChange={handleChange}
                  placeholder="SDN 1 Sinarancang"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tahun Ajaran *</label>
                <input
                  type="text"
                  id="tahunAjaran"
                  value={form.tahunAjaran}
                  onChange={handleChange}
                  placeholder="2026/2027"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section Informasi Modul */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700 pb-1">
              Identitas Modul &amp; 1 TP Spesifik
            </p>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Jenjang *</label>
                <select
                  id="jenjang"
                  value={form.jenjang}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                >
                  <option value="PAUD/TK">PAUD/TK</option>
                  <option value="SD">SD / MI</option>
                  <option value="SMP">SMP / MTs</option>
                  <option value="SMA">SMA / MA</option>
                  <option value="SMK">SMK</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Fase *</label>
                <select
                  id="fase"
                  value={form.fase}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                >
                  <option value="Fase Fondasi (PAUD)">Fase Fondasi</option>
                  <option value="Fase A (Kelas 1-2)">Fase A (Kelas 1-2)</option>
                  <option value="Fase B (Kelas 3-4)">Fase B (Kelas 3-4)</option>
                  <option value="Fase C (Kelas 5-6)">Fase C (Kelas 5-6)</option>
                  <option value="Fase D (Kelas 7-9)">Fase D (Kelas 7-9)</option>
                  <option value="Fase E (Kelas 10)">Fase E (Kelas 10)</option>
                  <option value="Fase F (Kelas 11-12)">Fase F (Kelas 11-12)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Kelas *</label>
                <input
                  type="text"
                  id="kelas"
                  value={form.kelas}
                  onChange={handleChange}
                  placeholder="IV"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Alokasi Waktu *</label>
                <input
                  type="text"
                  id="waktu"
                  value={form.waktu}
                  onChange={handleChange}
                  placeholder="2 x 35 Menit"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Mata Pelajaran *</label>
              <input
                type="text"
                id="mataPelajaran"
                value={form.mataPelajaran}
                onChange={handleChange}
                placeholder="IPAS / Bahasa Indonesia"
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Bab / Topik Utama *</label>
              <input
                type="text"
                id="topik"
                value={form.topik}
                onChange={handleChange}
                placeholder="Topik Pembelajaran"
                className="w-full px-3 py-2 text-xs font-bold text-blue-900 dark:text-blue-200 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase mb-1">
                1 Tujuan Pembelajaran (TP) Spesifik *
              </label>
              <textarea
                id="tpSpesifik"
                rows={3}
                value={form.tpSpesifik}
                onChange={handleChange}
                placeholder="Tuliskan 1 TP spesifik yang akan dirancang menjadi Modul Ajar Deep Learning..."
                className="w-full px-3 py-2 text-xs border rounded-lg bg-blue-50/50 dark:bg-slate-900 border-blue-200 dark:border-blue-800 outline-none leading-relaxed font-medium"
              />
            </div>
          </div>

          {/* Section Model & Deep Learning */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700 pb-1">
              Model &amp; Pendekatan Deep Learning
            </p>

            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-100 dark:border-blue-900 space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-blue-900 dark:text-blue-200 uppercase mb-1">Penekanan Deep Learning *</label>
                <select
                  id="deepLearningFocus"
                  value={form.deepLearningFocus}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none"
                >
                  <option value="Mindful Learning (Berkesadaran Penuh), Meaningful Learning (Bermakna & Kontekstual), dan Joyful Learning (Menggembirakan & Interaktif)">
                    Lengkap: Mindful + Meaningful + Joyful Learning
                  </option>
                  <option value="Mindful Learning (Kesadaran Penuh, Reflektif, dan Metakognisi)">
                    Fokus Utama: Mindful Learning (Berkesadaran)
                  </option>
                  <option value="Meaningful Learning (Koneksi Nyata & Pemecahan Masalah Kontekstual)">
                    Fokus Utama: Meaningful Learning (Bermakna)
                  </option>
                  <option value="Joyful Learning (Eksplorasi Seru, Kolaboratif & Menggembirakan)">
                    Fokus Utama: Joyful Learning (Menggembirakan)
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-blue-900 dark:text-blue-200 uppercase mb-1">Pertemuan *</label>
                  <select
                    id="jumlahPertemuan"
                    value={form.jumlahPertemuan}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none"
                  >
                    <option value="1">1 Pertemuan</option>
                    <option value="2">2 Pertemuan</option>
                    <option value="3">3 Pertemuan</option>
                    <option value="4">4 Pertemuan</option>
                    <option value="5">5 Pertemuan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-blue-900 dark:text-blue-200 uppercase mb-1">Model *</label>
                  <select
                    id="model"
                    value={form.model}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none"
                  >
                    <option value="Problem Based Learning (PBL)">PBL (Problem Based)</option>
                    <option value="Project Based Learning (PjBL)">PjBL (Project Based)</option>
                    <option value="Discovery Learning">Discovery Learning</option>
                    <option value="Inquiry Learning">Inquiry Learning</option>
                    <option value="Cooperative Learning">Cooperative Learning</option>
                    <option value="Teaching at the Right Level (TaRL)">TaRL</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-blue-900 dark:text-blue-200 uppercase mb-1">Metode &amp; Karakteristik Murid</label>
                <input
                  type="text"
                  id="metode"
                  value={form.metode || ""}
                  onChange={handleChange}
                  placeholder="Diskusi, Eksperimen, Presentasi (opsional)"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none mb-2"
                />
                <input
                  type="text"
                  id="karakteristik"
                  value={form.karakteristik}
                  onChange={handleChange}
                  placeholder="Karakteristik gaya belajar murid..."
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-extrabold py-3 px-4 rounded-xl shadow-lg transition-transform hover:scale-101 flex items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Meracik Modul Deep Learning...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-5 h-5 text-amber-300" />
                <span>GENERATE MODUL DEEP LEARNING</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Preview Workspace */}
      <div className="flex-1 bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
        {/* Workspace Toolbar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-white">Pratinjau Modul Ajar (1 TP Spesifik)</h3>
              <p className="text-[11px] text-slate-500">Siap cetak PDF A4 atau ekspor ke Microsoft Word (.doc)</p>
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
              onClick={handleExportWord}
              disabled={!generatedHtml}
              className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Word (.DOC)</span>
            </button>
          </div>
        </div>

        {/* Content Display */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-950/80 custom-scrollbar">
          {!generatedHtml && !loading && (
            <div className="h-[500px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-white/50 dark:bg-slate-900/50">
              <BookOpen className="w-16 h-16 text-slate-300 dark:text-slate-600 mb-4" />
              <h4 className="font-bold text-slate-700 dark:text-slate-300 text-base">Modul Ajar Deep Learning Siap Dirancang</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Masukkan 1 Tujuan Pembelajaran (TP) spesifik pada panel kiri dan klik <b>GENERATE MODUL DEEP LEARNING</b>.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-[500px] flex flex-col items-center justify-center text-center p-8 space-y-4">
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
              <h4 className="font-bold text-slate-800 dark:text-white text-base">Menyusun Modul Pembelajaran Mendalam...</h4>
              <p className="text-xs text-slate-500 max-w-md">
                AI sedang memetakan sintak {form.model} dengan prinsip Mindful, Meaningful, dan Joyful Learning khusus untuk TP yang Anda tentukan.
              </p>
            </div>
          )}

          {generatedHtml && !loading && (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 p-8 sm:p-10 shadow-xl rounded-xl border border-slate-200 text-xs leading-relaxed space-y-4">
              <div
                dangerouslySetInnerHTML={{ __html: generatedHtml }}
                className="prose max-w-none prose-h1:text-lg prose-h1:font-black prose-h1:text-center prose-h1:text-blue-950 prose-h2:text-sm prose-h2:font-bold prose-h2:border-b-2 prose-h2:border-blue-900 prose-h2:pb-1 prose-h2:mt-6 prose-table:w-full prose-table:border-collapse prose-th:border prose-th:border-slate-700 prose-th:p-2 prose-th:bg-blue-950 prose-th:text-white prose-th:font-bold prose-th:text-center prose-td:border prose-td:border-slate-300 prose-td:p-2 prose-td:text-slate-800"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
