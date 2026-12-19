import React, { useState } from "react";
import {
  Heart,
  Sparkles,
  Printer,
  Download,
  BookOpen,
  Loader2,
  CheckCircle2,
  Layers,
  Calendar,
  FileSpreadsheet,
  Award,
  FileCheck,
  Wand2,
  ClipboardCheck,
  FileBadge,
  Building2
} from "lucide-react";
import { Pengaturan } from "../types";
import { notifySimpanError, notifySimpanSuccess } from "../lib/swal";
import { downloadWordDocument, printHtmlDocument, sanitizeAdminHtml } from "../lib/docExportHelper";

interface GeneratorPerangkatKbcAIViewProps {
  config: Pengaturan;
}

const PANCA_CINTA_OPTIONS = [
  "Cinta Allah & Rasul-Nya",
  "Cinta Diri & Sesama Manusia",
  "Cinta Ilmu Pengetahuan",
  "Cinta Bangsa & Negara",
  "Cinta Alam & Lingkungan"
];

const NILAI_PPRA_OPTIONS = [
  "Berkeadaban (Ta'addub)",
  "Keteladanan (Qudwah)",
  "Kewarganegaraan & Kebangsaan (Muwathanah)",
  "Mengambil Jalan Tengah (Tawasuth)",
  "Berimbang (Tawazun)",
  "Lurus & Tegas (I'tidal)",
  "Kesetaraan (Musawah)",
  "Musyawarah (Syura)",
  "Toleransi (Tasamuh)",
  "Dinamis & Inovatif (Tathawwur wa Ibtikar)"
];

export const GeneratorPerangkatKbcAIView: React.FC<GeneratorPerangkatKbcAIViewProps> = ({ config }) => {
  const [activeDoc, setActiveDoc] = useState<string>("acp_kbc");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingProgress, setGeneratingProgress] = useState("");
  const [generatedDocs, setGeneratedDocs] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    school: config.Nama_Sekolah || "SDN 1 Sinarancang",
    subject: "Pendidikan Agama Islam & Budi Pekerti",
    singkatanMapel: "PAI",
    level: "Fase B / Kelas IV",
    year: "2026/2027",
    totalJp: "144 JP / Tahun",
    jpPerMinggu: "4 JP/Minggu",
    topik: "Meneladani Akhlak Mulia & Kasih Sayang terhadap Sesama serta Alam",
    tpSpesifik:
      "Peserta didik mampu mempraktikkan sikap kasih sayang, adab santun, dan kepedulian terhadap sesama serta kelestarian lingkungan sebagai wujud keimanan kepada Allah Swt. dan teladan Rasulullah saw.",
    modelPembelajaran: "Project Based Learning (PjBL) Berbasis Cinta",
    jumlahPertemuan: "2",
    teacher: config.Nama_Guru || "Guru Pengampu",
    nipTeacher: config.NIP_Guru || "-",
    cityDate: `${config.Tempat_Tanda_Tangan || "Cirebon"}, 14 Juli 2026`,
    principal: config.Nama_Kepsek || "Kepala Sekolah",
    nipPrincipal: config.NIP_Kepsek || "-",
    cpElemen:
      "Elemen Al-Qur'an Hadis, Akidah, Akhlak, Fikih, dan Sejarah Peradaban Islam / Kompetensi Inti Mata Pelajaran yang mengintegrasikan kasih sayang dan rahmatan lil alamin.",
    pancaCinta: [...PANCA_CINTA_OPTIONS],
    nilaiPpra: [...NILAI_PPRA_OPTIONS]
  });

  const docTypeList = [
    { id: "acp_kbc", label: "1. ACP KBC", fullTitle: "Analisis Capaian Pembelajaran KBC (ACP KBC)", icon: BookOpen, orientation: "portrait" as const },
    { id: "tp_kbc", label: "2. TP KBC", fullTitle: "Tujuan Pembelajaran KBC (TP KBC)", icon: FileCheck, orientation: "portrait" as const },
    { id: "atp_kbc", label: "3. ATP KBC", fullTitle: "Alur Tujuan Pembelajaran KBC (ATP KBC)", icon: Layers, orientation: "landscape" as const },
    { id: "prota_kbc", label: "4. PROTA KBC", fullTitle: "Program Tahunan KBC (PROTA KBC)", icon: Calendar, orientation: "portrait" as const },
    { id: "prosem_kbc", label: "5. PROSEM KBC", fullTitle: "Program Semester KBC (PROSEM KBC)", icon: FileSpreadsheet, orientation: "landscape" as const },
    { id: "kktp_kbc", label: "6. KKTP KBC", fullTitle: "Kriteria Ketercapaian TP KBC (KKTP KBC)", icon: Award, orientation: "landscape" as const },
    { id: "modul_ajar_kbc", label: "7. Modul Ajar KBC", fullTitle: "Modul Ajar KBC (Tag PC & PPRA)", icon: Wand2, orientation: "portrait" as const },
    { id: "lkpd_kbc", label: "8. LKPD KBC", fullTitle: "LKPD KBC (Empatik, Emoji Sintak & Refleksi)", icon: ClipboardCheck, orientation: "portrait" as const },
    { id: "rubrik_formatif_kbc", label: "9. Rubrik Formatif KBC", fullTitle: "Rubrik Penilaian Formatif KBC (4 Level)", icon: FileBadge, orientation: "landscape" as const },
    { id: "rubrik_sumatif_kbc", label: "10. Rubrik Sumatif KBC", fullTitle: "Rubrik Penilaian Sumatif KBC (Bobot 100%)", icon: Award, orientation: "landscape" as const }
  ];

  const toggleSelection = (field: "pancaCinta" | "nilaiPpra", item: string) => {
    setFormData((prev) => {
      const exists = prev[field].includes(item);
      const next = exists ? prev[field].filter((x) => x !== item) : [...prev[field], item];
      return { ...prev, [field]: next };
    });
  };

  const handleGenerateDoc = async (targetType: string) => {
    if (formData.pancaCinta.length === 0 || formData.nilaiPpra.length === 0) {
      notifySimpanError("Pilih minimal 1 Panca Cinta dan 1 Nilai PPRA terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    const docMeta = docTypeList.find((d) => d.id === targetType);
    setGeneratingProgress(`Menyusun ${docMeta?.fullTitle || targetType}...`);

    try {
      const res = await fetch("/api/ai/generate-perangkat-kbc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docType: targetType, formData })
      });
      const data = await res.json();
      if (data.status === "success" && data.html) {
        setGeneratedDocs((prev) => ({
          ...prev,
          [targetType]: sanitizeAdminHtml(data.html)
        }));
        notifySimpanSuccess(`${docMeta?.fullTitle || "Dokumen KBC"} berhasil dibuat!`);
      } else {
        throw new Error(data.message || "Gagal menghasilkan dokumen KBC.");
      }
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal membuat dokumen KBC.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateAllDocs = async () => {
    if (formData.pancaCinta.length === 0 || formData.nilaiPpra.length === 0) {
      notifySimpanError("Pilih minimal 1 Panca Cinta dan 1 Nilai PPRA terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    let successCount = 0;

    for (let i = 0; i < docTypeList.length; i++) {
      const docMeta = docTypeList[i];
      setGeneratingProgress(`[${i + 1}/${docTypeList.length}] Menyusun ${docMeta.fullTitle}...`);
      try {
        const res = await fetch("/api/ai/generate-perangkat-kbc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ docType: docMeta.id, formData })
        });
        const data = await res.json();
        if (data.status === "success" && data.html) {
          setGeneratedDocs((prev) => ({
            ...prev,
            [docMeta.id]: sanitizeAdminHtml(data.html)
          }));
          successCount++;
        }
      } catch (err) {
        console.error(`Gagal pada ${docMeta.id}:`, err);
      }
    }

    setIsGenerating(false);
    if (successCount > 0) {
      notifySimpanSuccess(`${successCount} dari 10 Dokumen KBC & PPRA berhasil dibuat!`);
    } else {
      notifySimpanError("Gagal menghasilkan paket dokumen KBC.");
    }
  };

  const activeDocMeta = docTypeList.find((d) => d.id === activeDoc);

  const handlePrintA4 = () => {
    printHtmlDocument(
      generatedDocs[activeDoc],
      activeDocMeta?.fullTitle || "Perangkat Ajar KBC",
      activeDocMeta?.orientation || "portrait"
    );
  };

  const handleDownloadWord = () => {
    downloadWordDocument(
      generatedDocs[activeDoc],
      `KBC_${activeDoc.toUpperCase()}_${formData.subject}_${formData.level}`,
      activeDocMeta?.fullTitle || "Perangkat Ajar KBC",
      activeDocMeta?.orientation || "portrait"
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white rounded-2xl p-6 md:p-7 shadow-xl border border-emerald-800/80">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 text-emerald-300 font-bold text-xs uppercase tracking-wider">
              <Heart className="w-4 h-4 text-rose-400" />
              <span>Kurikulum Berbasis Cinta (KBC) &amp; 10 Nilai PPRA</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Generator Perangkat Ajar KBC (10 Dokumen)
            </h2>
            <p className="text-emerald-100/90 text-xs md:text-sm leading-relaxed">
              Susun 10 paket dokumen lengkap terintegrasi Panca Cinta dan Nilai Rahmatan lil Alamin (PPRA) mulai dari ACP, TP, ATP, PROTA, PROSEM, KKTP, Modul Ajar bertag <code className="text-amber-300 font-semibold">(PC | PPRA)</code>, LKPD ber-emoji santun, hingga Rubrik Formatif &amp; Sumatif Qudwah.
            </p>
          </div>

          <button
            onClick={handleGenerateAllDocs}
            disabled={isGenerating}
            className="bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black px-5 py-3 rounded-xl shadow-lg transition flex items-center justify-center space-x-2 text-xs md:text-sm cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Semua 10 Dokumen KBC</span>
          </button>
        </div>
      </div>

      {/* Form Input Identitas, Materi & Pilihan KBC/PPRA */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-6">
        <h3 className="text-base font-black text-slate-800 dark:text-slate-100 flex items-center space-x-2 border-b border-slate-200 dark:border-slate-700 pb-3">
          <Building2 className="w-5 h-5 text-emerald-600" />
          <span>Identitas, 1 TP Spesifik, Panca Cinta &amp; 10 Nilai PPRA</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3.5 text-xs">
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Satuan Pendidikan / Madrasah</label>
            <input
              type="text"
              value={formData.school}
              onChange={(e) => setFormData({ ...formData, school: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Mata Pelajaran</label>
            <input
              type="text"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Singkatan Mapel</label>
            <input
              type="text"
              value={formData.singkatanMapel}
              onChange={(e) => setFormData({ ...formData, singkatanMapel: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Fase / Kelas</label>
            <input
              type="text"
              value={formData.level}
              onChange={(e) => setFormData({ ...formData, level: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Tahun Pelajaran</label>
            <input
              type="text"
              value={formData.year}
              onChange={(e) => setFormData({ ...formData, year: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Total JP / JP per Minggu</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={formData.totalJp}
                onChange={(e) => setFormData({ ...formData, totalJp: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
              />
              <input
                type="text"
                value={formData.jpPerMinggu}
                onChange={(e) => setFormData({ ...formData, jpPerMinggu: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
              />
            </div>
          </div>
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Model Pembelajaran (Modul &amp; LKPD)</label>
            <input
              type="text"
              value={formData.modelPembelajaran}
              onChange={(e) => setFormData({ ...formData, modelPembelajaran: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Jumlah Pertemuan &amp; TTD Kota</label>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={1}
                max={5}
                value={formData.jumlahPertemuan}
                onChange={(e) => setFormData({ ...formData, jumlahPertemuan: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold text-center"
              />
              <input
                type="text"
                value={formData.cityDate}
                onChange={(e) => setFormData({ ...formData, cityDate: e.target.value })}
                className="col-span-2 w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Topik &amp; 1 TP Spesifik (untuk Modul KBC, LKPD &amp; Rubrik)</label>
            <input
              type="text"
              value={formData.topik}
              onChange={(e) => setFormData({ ...formData, topik: e.target.value })}
              placeholder="Topik utama pembelajaran..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold mb-2"
            />
            <textarea
              rows={2}
              value={formData.tpSpesifik}
              onChange={(e) => setFormData({ ...formData, tpSpesifik: e.target.value })}
              placeholder="1 Tujuan Pembelajaran Spesifik..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 leading-relaxed"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Capaian Pembelajaran (CP) / Elemen Mapel</label>
            <textarea
              rows={4}
              value={formData.cpElemen}
              onChange={(e) => setFormData({ ...formData, cpElemen: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 leading-relaxed"
            />
          </div>
        </div>

        {/* Panca Cinta & 10 Nilai PPRA Interactive Selection */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-700">
          <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300">
                5 Pilar Panca Cinta ({formData.pancaCinta.length}/5 dipilih)
              </span>
              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, pancaCinta: [...PANCA_CINTA_OPTIONS] }))}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Pilih Semua
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PANCA_CINTA_OPTIONS.map((pc) => {
                const selected = formData.pancaCinta.includes(pc);
                return (
                  <button
                    key={pc}
                    type="button"
                    onClick={() => toggleSelection("pancaCinta", pc)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      selected
                        ? "bg-emerald-700 text-white border-emerald-700 shadow-xs"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {pc}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                10 Nilai PPRA ({formData.nilaiPpra.length}/10 dipilih)
              </span>
              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, nilaiPpra: [...NILAI_PPRA_OPTIONS] }))}
                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Pilih Semua
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NILAI_PPRA_OPTIONS.map((ppra) => {
                const selected = formData.nilaiPpra.includes(ppra);
                return (
                  <button
                    key={ppra}
                    type="button"
                    onClick={() => toggleSelection("nilaiPpra", ppra)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      selected
                        ? "bg-teal-700 text-white border-teal-700 shadow-xs"
                        : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {ppra}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 10 Documents Tab Switcher */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 dark:border-slate-700 pb-3">
          <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm md:text-base">
            Pilih Paket Dokumen KBC &amp; PPRA (10 Dokumen)
          </h3>
          <button
            onClick={() => handleGenerateDoc(activeDoc)}
            disabled={isGenerating}
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-xl text-xs transition flex items-center space-x-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>Generate {activeDocMeta?.label}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {docTypeList.map((doc) => {
            const Icon = doc.icon;
            const isTabActive = activeDoc === doc.id;
            const isDone = Boolean(generatedDocs[doc.id]);

            return (
              <button
                key={doc.id}
                onClick={() => setActiveDoc(doc.id)}
                className={`flex flex-col items-center text-center p-3 rounded-xl border text-xs font-bold transition-all relative cursor-pointer ${
                  isTabActive
                    ? "bg-emerald-700 text-white border-emerald-700 shadow-md"
                    : isDone
                    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100"
                    : "bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className={`w-4 h-4 mb-1 ${isTabActive ? "text-white" : isDone ? "text-emerald-600" : "text-slate-500"}`} />
                <span className="truncate w-full">{doc.label}</span>
                <span className={`text-[9px] mt-0.5 ${isTabActive ? "text-emerald-100" : "text-slate-400"}`}>
                  A4 {doc.orientation === "landscape" ? "Landscape" : "Portrait"}
                </span>
                {isDone && (
                  <CheckCircle2 className={`w-3.5 h-3.5 absolute top-1.5 right-1.5 ${isTabActive ? "text-white" : "text-emerald-600 dark:text-emerald-400"}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Progress Bar */}
      {isGenerating && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-5 rounded-2xl flex items-center justify-center space-x-3">
          <Loader2 className="w-6 h-6 text-emerald-700 dark:text-emerald-400 animate-spin" />
          <p className="font-bold text-emerald-900 dark:text-emerald-200 text-sm">
            {generatingProgress || "Sedang merancang dokumen KBC & PPRA..."}
          </p>
        </div>
      )}

      {/* Preview & Export Workspace */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
        <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-emerald-400" />
            <span className="font-extrabold text-sm text-white">
              {activeDocMeta?.fullTitle}
            </span>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              onClick={handlePrintA4}
              disabled={!generatedDocs[activeDoc]}
              className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 py-2 rounded-xl text-xs transition flex items-center justify-center space-x-2 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak PDF (A4 {activeDocMeta?.orientation === "landscape" ? "Landscape" : "Portrait"})</span>
            </button>
            <button
              onClick={handleDownloadWord}
              disabled={!generatedDocs[activeDoc]}
              className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl text-xs transition flex items-center justify-center space-x-2 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Word (.doc)</span>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-x-auto min-h-[480px] bg-slate-100 dark:bg-slate-950">
          {generatedDocs[activeDoc] ? (
            <div
              className="bg-white text-slate-900 p-8 rounded-xl shadow-md border border-slate-300 max-w-5xl mx-auto font-sans leading-relaxed text-sm"
              dangerouslySetInnerHTML={{ __html: generatedDocs[activeDoc] }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
              <Heart className="w-12 h-12 text-emerald-600/40" />
              <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg">
                Belum Ada Dokumen {activeDocMeta?.label}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                Klik tombol <b>Generate {activeDocMeta?.label}</b> atau <b>Generate Semua 10 Dokumen KBC</b> untuk menghasilkan perangkat terintegrasi Panca Cinta &amp; PPRA.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
