import React, { useState, useEffect, useRef } from "react";
import { IdCard, Printer, Eye, Download, ShieldCheck, ExternalLink, PenTool, FileCheck, CheckCircle2, AlertTriangle } from "lucide-react";
import QRCode from "qrcode";
import JsBarcode from "jsbarcode";
import { jsPDF } from "jspdf";
import { Siswa, Pengaturan } from "../types";
import { notifyCetakSuccess, notifyCetakError } from "../lib/swal";

interface CetakKartuQRViewProps {
  siswaList: Siswa[];
  config: Pengaturan;
  onNavigateToUploadTtd?: () => void;
}

export const CetakKartuQRView: React.FC<CetakKartuQRViewProps> = ({ siswaList, config, onNavigateToUploadTtd }) => {
  const [selectedKelas, setSelectedKelas] = useState("");
  const [previewSiswa, setPreviewSiswa] = useState<Siswa | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [loginQrDataUrl, setLoginQrDataUrl] = useState<string>("");
  const barcodeRef = useRef<SVGSVGElement | null>(null);

  const loginUrl = typeof window !== "undefined" ? window.location.origin : "https://edadmin.sch.id";

  const kelasOptions = Array.from(new Set(siswaList.map((s) => s.kelas).filter(Boolean))).sort();

  // Filter students for selected class
  const studentsInClass = siswaList.filter((s) => s.kelas === selectedKelas);

  useEffect(() => {
    if (!selectedKelas && kelasOptions.length > 0) {
      setSelectedKelas(kelasOptions[0]);
    }
  }, [kelasOptions, selectedKelas]);

  useEffect(() => {
    // Generate QR Code for Login Portal
    QRCode.toDataURL(loginUrl, { margin: 1, width: 150 })
      .then((url) => setLoginQrDataUrl(url))
      .catch(console.error);
  }, [loginUrl]);

  useEffect(() => {
    if (studentsInClass.length > 0) {
      const s = studentsInClass[0];
      setPreviewSiswa(s);

      // Generate QR
      QRCode.toDataURL(s.nisn || s.id, { margin: 1, width: 200 })
        .then((url) => setQrDataUrl(url))
        .catch(console.error);

      // Generate Barcode
      if (barcodeRef.current) {
        try {
          JsBarcode(barcodeRef.current, s.nisn || s.id, {
            format: "CODE128",
            displayValue: true,
            height: 35,
            width: 1.8,
            fontSize: 12,
            background: "#ffffff",
            lineColor: "#000000"
          });
        } catch (e) {
          console.warn(e);
        }
      }
    } else {
      setPreviewSiswa(null);
      setQrDataUrl("");
    }
  }, [selectedKelas, siswaList]);

  // Generate and Download PDF Kartu Pelajar (A4 Portrait - 3 Cards per Page)
  const handleExportPDF = async () => {
    if (!selectedKelas) {
      notifyCetakError("Silakan pilih kelas terlebih dahulu!");
      return;
    }

    if (studentsInClass.length === 0) {
      notifyCetakError("Belum ada data siswa di kelas ini.");
      return;
    }

    try {
      const doc = new jsPDF({
        orientation: "p",
        unit: "pt",
        format: "a4"
      });

    const namaSekolah = (config.Nama_Sekolah || "SMA NEGERI 1 KOTA").toUpperCase();
    const alamatSekolah = (config.Alamat_Sekolah || "Jalan Pendidikan No. 1").toUpperCase();
    const kepsek = config.Nama_Kepsek || "Nama Kepala Sekolah, M.Pd.";
    const nipKepsek = config.NIP_Kepsek || "19800101 200501 1 001";
    const tempatTTD = config.Tempat_Tanda_Tangan || "Kota";

    const cardW = 153;
    const cardH = 242;
    const gapX = 20;

    const startX_Depan = 134.64;
    const startX_Belakang = startX_Depan + cardW + gapX;
    const startY = 38.5;
    const gapY = 20;

    const chunk = 3;
    for (let i = 0; i < studentsInClass.length; i += chunk) {
      const batch = studentsInClass.slice(i, i + chunk);
      if (i > 0) doc.addPage();

      for (let rowIdx = 0; rowIdx < batch.length; rowIdx++) {
        const s = batch[rowIdx];
        const currentY = startY + rowIdx * (cardH + gapY);

        const idSiswa = String(s.nisn || s.id);
        const namaSiswa = (s.nama || "-").toUpperCase();
        const kelasSiswa = s.kelas || "-";

        // --- DEPAN KARTU ---
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(startX_Depan, currentY, cardW, cardH, 4, 4, "FD");
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.5);
        doc.roundedRect(startX_Depan, currentY, cardW, cardH, 4, 4, "S");

        // Header Blue Banner
        doc.setFillColor(30, 58, 138);
        doc.roundedRect(startX_Depan, currentY, cardW, 50, 4, 4, "F");
        doc.rect(startX_Depan, currentY + 25, cardW, 25, "F");

        // School Logo on front if available
        const logoUrl = config.Logo_Sekolah || config.Logo_Kiri || config.Logo_Kanan;
        if (logoUrl) {
          try {
            doc.addImage(logoUrl, "PNG", startX_Depan + 8, currentY + 10, 28, 28);
          } catch (e) {
            console.warn("Error adding front logo:", e);
          }
        }

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        const schoolLines = doc.splitTextToSize(namaSekolah, logoUrl ? cardW - 46 : cardW - 20);
        doc.text(schoolLines, logoUrl ? startX_Depan + 42 + (cardW - 46) / 2 : startX_Depan + cardW / 2, currentY + 16, { align: "center" });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.5);
        const alamatLines = doc.splitTextToSize(alamatSekolah, logoUrl ? cardW - 46 : cardW - 20);
        doc.text(alamatLines, logoUrl ? startX_Depan + 42 + (cardW - 46) / 2 : startX_Depan + cardW / 2, currentY + 28 + (schoolLines.length > 1 ? 4 : 0), { align: "center" });

        // Kartu Pelajar Title
        doc.setTextColor(30, 58, 138);
        doc.setFontSize(9.5);
        doc.setFont("helvetica", "bold");
        doc.text("KARTU PELAJAR", startX_Depan + cardW / 2, currentY + 65, { align: "center" });
        doc.setDrawColor(59, 130, 246);
        doc.setLineWidth(1);
        doc.line(startX_Depan + 20, currentY + 70, startX_Depan + cardW - 20, currentY + 70);

        // Student Info Box
        let tableY = currentY + 78;
        const tableX = startX_Depan + 8;
        const tableW = cardW - 16;

        doc.setDrawColor(200, 210, 230);
        doc.setLineWidth(0.5);

        // Row Nama
        doc.setFillColor(245, 248, 255);
        doc.rect(tableX, tableY, tableW, 14, "F");
        doc.rect(tableX, tableY, tableW, 14, "S");
        doc.setTextColor(30, 58, 138);
        doc.setFontSize(6.5);
        doc.setFont("helvetica", "bold");
        doc.text("NAMA", tableX + 3, tableY + 9);
        doc.setTextColor(0, 0, 0);
        doc.text(": " + (namaSiswa.length > 20 ? namaSiswa.substring(0, 20) + "..." : namaSiswa), tableX + 30, tableY + 9);

        // Row NISN
        tableY += 14;
        doc.setFillColor(255, 255, 255);
        doc.rect(tableX, tableY, tableW, 14, "F");
        doc.rect(tableX, tableY, tableW, 14, "S");
        doc.setTextColor(30, 58, 138);
        doc.text("NISN", tableX + 3, tableY + 9);
        doc.setTextColor(0, 0, 0);
        doc.text(": " + idSiswa, tableX + 30, tableY + 9);

        // Row Kelas
        tableY += 14;
        doc.setFillColor(245, 248, 255);
        doc.rect(tableX, tableY, tableW, 14, "F");
        doc.rect(tableX, tableY, tableW, 14, "S");
        doc.setTextColor(30, 58, 138);
        doc.text("KELAS", tableX + 3, tableY + 9);
        doc.setTextColor(0, 0, 0);
        doc.text(": " + kelasSiswa, tableX + 30, tableY + 9);

        // QR Code Image
        const qrUrl = await QRCode.toDataURL(idSiswa, { margin: 1, width: 200 });
        const qrSize = 75;
        const qrX = startX_Depan + (cardW - qrSize) / 2;
        const qrY = currentY + 138;
        doc.addImage(qrUrl, "PNG", qrX, qrY, qrSize, qrSize);

        // Footer Blue Strip
        doc.setFillColor(30, 58, 138);
        doc.roundedRect(startX_Depan, currentY + cardH - 15, cardW, 15, 4, 4, "F");
        doc.rect(startX_Depan, currentY + cardH - 15, cardW, 5, "F");

        // --- BELAKANG KARTU ---
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(startX_Belakang, currentY, cardW, cardH, 4, 4, "FD");
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.5);
        doc.roundedRect(startX_Belakang, currentY, cardW, cardH, 4, 4, "S");

        // Header Blue Banner
        doc.setFillColor(30, 58, 138);
        doc.roundedRect(startX_Belakang, currentY, cardW, 22, 4, 4, "F");
        doc.rect(startX_Belakang, currentY + 10, cardW, 12, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.text("KETENTUAN & AKSES PORTAL", startX_Belakang + cardW / 2, currentY + 14, { align: "center" });

        // Rules text
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(5.5);
        doc.setFont("helvetica", "normal");
        const rules = [
          "1. Kartu resmi diterbitkan oleh pihak sekolah.",
          "2. Wajib dibawa saat belajar, absensi & administrasi.",
          "3. Berlaku selama siswa aktif terdaftar di sekolah.",
          "4. Bila hilang/rusak, segera lapor ke Tata Usaha."
        ];

        let ry = currentY + 28;
        rules.forEach((rule) => {
          const splitR = doc.splitTextToSize(rule, cardW - 16);
          doc.text(splitR, startX_Belakang + 8, ry);
          ry += splitR.length * 7.5;
        });

        // Box Link Utama ke Halaman Login (User Request)
        const loginBoxY = currentY + 60;
        const loginBoxH = 33;
        doc.setFillColor(240, 246, 255);
        doc.setDrawColor(191, 219, 254);
        doc.setLineWidth(0.5);
        doc.roundedRect(startX_Belakang + 6, loginBoxY, cardW - 12, loginBoxH, 3, 3, "FD");

        // Clickable interactive link in PDF directly navigating to login portal
        doc.link(startX_Belakang + 6, loginBoxY, cardW - 12, loginBoxH, { url: loginUrl });

        doc.setTextColor(30, 58, 138);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6);
        doc.text("LINK UTAMA HALAMAN LOGIN:", startX_Belakang + 10, loginBoxY + 8);

        doc.setTextColor(15, 23, 42);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(5);
        const urlLines = doc.splitTextToSize(loginUrl, cardW - 46);
        doc.text(urlLines, startX_Belakang + 10, loginBoxY + 16);

        doc.setTextColor(100, 116, 139);
        doc.setFontSize(4.5);
        doc.text("Scan QR untuk langsung masuk portal", startX_Belakang + 10, loginBoxY + 26);

        // Mini QR Code for Login URL
        try {
          const loginQrData = await QRCode.toDataURL(loginUrl, { margin: 1, width: 120 });
          doc.addImage(loginQrData, "PNG", startX_Belakang + cardW - 34, loginBoxY + 3.5, 26, 26);
        } catch (e) {
          console.warn("Error adding login QR:", e);
        }

        // Signature section (Kepala Sekolah)
        const ttdY = currentY + 98;
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(5.5);
        doc.setFont("helvetica", "normal");
        doc.text(
          `${tempatTTD}, ${new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}`,
          startX_Belakang + cardW - 10,
          ttdY,
          { align: "right" }
        );
        doc.text("Kepala Sekolah,", startX_Belakang + cardW - 10, ttdY + 7, { align: "right" });

        // Cap Sekolah (School Stamp) if available
        if (config.Cap_Sekolah) {
          try {
            doc.addImage(config.Cap_Sekolah, "PNG", startX_Belakang + cardW - 74, ttdY + 7, 28, 28);
          } catch (e) {
            console.warn("Error adding cap to card:", e);
          }
        }

        // Ttd Kepsek (Principal Signature) if available
        if (config.Ttd_Kepsek) {
          try {
            doc.addImage(config.Ttd_Kepsek, "PNG", startX_Belakang + cardW - 54, ttdY + 9, 42, 20);
          } catch (e) {
            console.warn("Error adding ttd to card:", e);
          }
        }

        doc.setFontSize(7);
        doc.setFont("helvetica", "bold");
        doc.text(kepsek, startX_Belakang + cardW - 10, ttdY + 35, { align: "right" });

        const nameWidth = doc.getTextWidth(kepsek);
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(startX_Belakang + cardW - 10 - nameWidth, ttdY + 37, startX_Belakang + cardW - 10, ttdY + 37);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.5);
        if (nipKepsek) {
          doc.text("NIP. " + nipKepsek, startX_Belakang + cardW - 10, ttdY + 44, { align: "right" });
        }

        // Barcode
        const barcodeY = currentY + 154;
        const bcCanvas = document.createElement("canvas");
        try {
          JsBarcode(bcCanvas, idSiswa, {
            format: "CODE128",
            displayValue: true,
            height: 32,
            width: 2,
            margin: 0,
            fontSize: 11,
            background: "#ffffff",
            lineColor: "#000000"
          });
          const bcWidth = 100;
          const bcX = startX_Belakang + (cardW - bcWidth) / 2;
          doc.addImage(bcCanvas.toDataURL("image/jpeg"), "JPEG", bcX, barcodeY, bcWidth, 22);
        } catch (e) {
          console.warn(e);
        }

        // Footer Blue Strip
        doc.setFillColor(30, 58, 138);
        doc.roundedRect(startX_Belakang, currentY + cardH - 14, cardW, 14, 4, 4, "F");
        doc.rect(startX_Belakang, currentY + cardH - 14, cardW, 4, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(6.5);
        doc.setFont("helvetica", "bold");
        doc.text("IDENTITAS DIGITAL SISWA", startX_Belakang + cardW / 2, currentY + cardH - 4.5, { align: "center" });
      }
    }

    doc.save(`Kartu_Pelajar_Kelas_${selectedKelas}.pdf`);
      notifyCetakSuccess(`Kartu Pelajar Kelas ${selectedKelas} berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mengunduh Kartu Pelajar.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <IdCard className="w-5 h-5 text-blue-600" />
              Cetak Kartu Pelajar QR Code (Presisi 3 Deret)
            </h2>
            <p className="text-xs text-slate-500">
              Kartu pelajar format Portrait Formal dengan QR Code presisi di depan, Link Login & Pengesahan Resmi di belakang.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value)}
              className="px-3.5 py-2 text-xs font-bold border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
            >
              <option value="">Pilih Kelas</option>
              {kelasOptions.map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>

            <button
              onClick={handleExportPDF}
              disabled={!selectedKelas || studentsInClass.length === 0}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Cetak PDF ({studentsInClass.length} Kartu)</span>
            </button>
          </div>
        </div>

        {/* Status Pengesahan Cetak Otomatis (TTD, Cap, & Link Login) */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Status Pengesahan Kartu:
            </span>

            {config.Ttd_Kepsek ? (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                TTD Kepsek Terpasang
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                TTD Kepsek Belum Ada
              </span>
            )}

            {config.Cap_Sekolah ? (
              <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 text-[10px] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                Cap Sekolah Terpasang
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Cap Belum Ada
              </span>
            )}

            <span className="text-[11px] text-slate-500 font-mono hidden lg:inline">
              Link Login: <strong className="text-slate-700 dark:text-slate-300">{loginUrl}</strong>
            </span>
          </div>

          {onNavigateToUploadTtd && (
            <button
              type="button"
              onClick={onNavigateToUploadTtd}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer shrink-0 self-start md:self-auto"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Upload TTD & Cap Sekolah</span>
            </button>
          )}
        </div>

        {/* Live Preview Display */}
        {previewSiswa ? (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 text-center mb-4">
              Pratinjau Desain Kartu (Depan & Belakang)
            </p>

            <div className="flex flex-col md:flex-row items-center justify-center gap-6 bg-slate-100 dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
              {/* DEPAN */}
              <div className="w-[216px] h-[342px] bg-white text-slate-900 relative rounded-lg overflow-hidden shadow-xl border border-slate-300 shrink-0">
                <div className="h-[64px] bg-blue-900 text-white p-2 text-center flex items-center justify-center gap-2">
                  {(config.Logo_Sekolah || config.Logo_Kiri || config.Logo_Kanan) && (
                    <img
                      src={config.Logo_Sekolah || config.Logo_Kiri || config.Logo_Kanan}
                      alt="Logo Sekolah"
                      className="w-10 h-10 object-contain shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 text-center">
                    <p className="text-[9px] font-bold uppercase leading-tight line-clamp-2">
                      {config.Nama_Sekolah || "NAMA SEKOLAH ANDA"}
                    </p>
                    <p className="text-[6.5px] text-blue-200 mt-0.5 line-clamp-2">
                      {config.Alamat_Sekolah || "Alamat Sekolah"}
                    </p>
                  </div>
                </div>

                <p className="text-center font-black text-blue-900 text-xs mt-2.5">KARTU PELAJAR</p>
                <div className="w-3/4 mx-auto h-[1.5px] bg-blue-400 my-1" />

                <div className="mx-3 mt-2.5 rounded border border-blue-200 text-[9px] overflow-hidden">
                  <div className="flex bg-blue-50 p-1.5 border-b border-blue-200">
                    <span className="w-12 font-bold text-blue-900">NAMA</span>
                    <span className="font-bold truncate flex-1">: {previewSiswa.nama}</span>
                  </div>
                  <div className="flex bg-white p-1.5 border-b border-blue-200">
                    <span className="w-12 font-bold text-blue-900">NISN</span>
                    <span className="font-bold truncate flex-1">: {previewSiswa.nisn}</span>
                  </div>
                  <div className="flex bg-blue-50 p-1.5">
                    <span className="w-12 font-bold text-blue-900">KELAS</span>
                    <span className="font-bold truncate flex-1">: {previewSiswa.kelas}</span>
                  </div>
                </div>

                {qrDataUrl && (
                  <div className="w-24 h-24 mx-auto mt-3 p-1 bg-white border border-slate-200 rounded-lg shadow-xs flex items-center justify-center">
                    <img src={qrDataUrl} alt="QR Code" className="w-full h-full object-contain" />
                  </div>
                )}

                <div className="absolute bottom-0 inset-x-0 h-4 bg-blue-900" />
              </div>

              {/* BELAKANG */}
              <div className="w-[216px] h-[342px] bg-white text-slate-900 relative rounded-lg overflow-hidden shadow-xl border border-slate-300 shrink-0">
                <div className="h-[26px] bg-blue-900 text-white flex items-center justify-center">
                  <p className="text-[9px] font-bold uppercase tracking-wider">KETENTUAN & AKSES PORTAL</p>
                </div>

                <div className="px-3 pt-2 text-[7.5px] space-y-0.5 font-medium text-slate-800 leading-tight">
                  <p>1. Kartu resmi diterbitkan oleh pihak sekolah.</p>
                  <p>2. Wajib dibawa saat belajar, absensi & administrasi.</p>
                  <p>3. Berlaku selama siswa aktif terdaftar di sekolah.</p>
                  <p>4. Bila hilang/rusak, segera lapor ke Tata Usaha.</p>
                </div>

                {/* Link Utama ke Halaman Login Box */}
                <div className="mx-2.5 my-1.5 p-1.5 bg-blue-50/90 rounded-lg border border-blue-200 flex items-center justify-between gap-1.5 shadow-xs">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 text-[7.5px] font-bold text-blue-900 uppercase">
                      <ExternalLink className="w-2.5 h-2.5 text-blue-600 shrink-0" />
                      <span>Portal Login:</span>
                    </div>
                    <p className="text-[7px] font-mono text-slate-700 truncate mt-0.5">
                      {loginUrl}
                    </p>
                    <p className="text-[6px] text-slate-500">
                      Scan QR untuk akses akun
                    </p>
                  </div>
                  {loginQrDataUrl && (
                    <div className="w-9 h-9 p-0.5 bg-white rounded border border-blue-200 shrink-0 flex items-center justify-center shadow-xs">
                      <img src={loginQrDataUrl} alt="QR Login" className="w-full h-full object-contain" />
                    </div>
                  )}
                </div>

                {/* Pengesahan Kepala Sekolah (Signature + Stamp) */}
                <div className="px-3 text-[7.5px] text-right relative">
                  <p className="text-slate-600">{config.Tempat_Tanda_Tangan || "Kota"}, Tanggal</p>
                  <p className="font-semibold text-slate-900">Kepala Sekolah,</p>

                  <div className="h-9 relative flex items-center justify-end my-0.5">
                    {config.Cap_Sekolah && (
                      <img
                        src={config.Cap_Sekolah}
                        alt="Cap Sekolah"
                        className="absolute right-12 -top-1 w-11 h-11 object-contain opacity-85 pointer-events-none mix-blend-multiply"
                      />
                    )}
                    {config.Ttd_Kepsek ? (
                      <img
                        src={config.Ttd_Kepsek}
                        alt="TTD Kepsek"
                        className="h-9 max-w-[90px] object-contain relative z-10"
                      />
                    ) : onNavigateToUploadTtd ? (
                      <button
                        type="button"
                        onClick={onNavigateToUploadTtd}
                        className="h-7 px-2 border border-dashed border-amber-400 bg-amber-50/70 hover:bg-amber-100 rounded text-[7px] text-amber-800 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        title="Klik untuk upload TTD & Cap Kepsek"
                      >
                        <PenTool className="w-2.5 h-2.5" />
                        <span>+ Upload TTD & Cap</span>
                      </button>
                    ) : (
                      <div className="h-6 w-16" />
                    )}
                  </div>

                  <p className="font-bold border-b border-black pb-0.5 inline-block text-[8px]">
                    {config.Nama_Kepsek || "Nama Kepala Sekolah"}
                  </p>
                  <p className="text-[7px] text-slate-600 mt-0.5">NIP. {config.NIP_Kepsek || "-"}</p>
                </div>

                <div className="absolute bottom-5 inset-x-0 flex justify-center">
                  <svg ref={barcodeRef} className="max-w-[130px] h-7" />
                </div>

                <div className="absolute bottom-0 inset-x-0 h-4 bg-blue-900 flex items-center justify-center">
                  <span className="text-[7.5px] font-bold text-white tracking-widest">IDENTITAS DIGITAL</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-slate-400 text-xs border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            Pilih kelas di atas untuk melihat pratinjau kartu pelajar.
          </div>
        )}
      </div>
    </div>
  );
};
