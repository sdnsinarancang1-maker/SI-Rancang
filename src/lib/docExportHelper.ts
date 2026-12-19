import { notifyCetakSuccess, notifySimpanError, notifyUnduhError, notifyUnduhSuccess } from "./swal";

export function sanitizeAdminHtml(rawHtml: string): string {
  if (!rawHtml) return "";
  let clean = rawHtml
    .replace(/^```[a-zA-Z]*\n?/gm, "")
    .replace(/```/g, "")
    .trim();

  // Remove accidental print buttons or instructions inside AI HTML
  clean = clean.replace(/<button[^>]*>[\s\S]*?cetak[\s\S]*?<\/button>/gi, "");
  clean = clean.replace(/<a[^>]*>[\s\S]*?cetak[\s\S]*?<\/a>/gi, "");
  clean = clean.replace(/🖨️?\s*Cetak\s*Dokumen/gi, "");
  clean = clean.replace(/🖨️/g, "");
  return clean;
}

export function printHtmlDocument(
  rawHtml: string,
  title: string = "Dokumen Administrasi Guru",
  orientation: "portrait" | "landscape" = "portrait"
) {
  if (!rawHtml) {
    notifySimpanError("Belum ada dokumen yang dihasilkan untuk dicetak.");
    return;
  }

  const activeHtml = sanitizeAdminHtml(rawHtml);
  const fullHtml = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      @page {
        size: A4 ${orientation};
        margin: ${orientation === "landscape" ? "1.0cm" : "1.4cm"};
      }
      body {
        font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
        color: #0f172a;
        background: #ffffff;
        margin: 0;
        padding: 0;
        font-size: 10pt;
        line-height: 1.4;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      h1 { font-size: 14pt; text-align: center; font-weight: 800; margin: 0 0 10px 0; color: #0f172a; }
      h2 { font-size: 11.5pt; font-weight: 700; border-bottom: 1.5px solid #1a3a5c; padding-bottom: 3px; margin: 14px 0 8px 0; color: #1a3a5c; }
      h3 { font-size: 10.5pt; font-weight: 700; margin: 10px 0 5px 0; color: #1e293b; }
      h4 { font-size: 10pt; font-weight: 700; margin: 8px 0 4px 0; color: #334155; }
      p { margin: 0 0 6px 0; }
      ul, ol { margin: 0 0 8px 0; padding-left: 18px; }
      li { margin-bottom: 3px; }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 12px;
        page-break-inside: auto;
      }
      thead { display: table-header-group; }
      tr { page-break-inside: avoid; break-inside: avoid; }
      th, td {
        border: 1px solid #475569;
        padding: 5px 7px;
        font-size: 9.2pt;
        vertical-align: top;
      }
      th {
        background-color: #1a3a5c !important;
        color: #ffffff !important;
        font-weight: 700;
        text-align: center;
      }
      table[style*="border:none"],
      table[style*="border: none"],
      table[style*="border:0"],
      table[style*="border: 0"],
      table.ttd-table,
      table.signature-table {
        border: none !important;
      }
      table[style*="border:none"] td,
      table[style*="border: none"] td,
      table[style*="border:0"] td,
      table[style*="border: 0"] td,
      table.ttd-table td,
      table.signature-table td {
        border: none !important;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
      }
    </style>
  </head>
  <body>
    ${activeHtml}
  </body>
</html>`;

  try {
    // Use hidden iframe to print smoothly inside sandboxed/iframe environments
    const existingFrame = document.getElementById("edadmin-print-iframe") as HTMLIFrameElement | null;
    if (existingFrame) {
      existingFrame.remove();
    }

    const iframe = document.createElement("iframe");
    iframe.id = "edadmin-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow?.document || iframe.contentDocument;
    if (frameDoc) {
      frameDoc.open();
      frameDoc.write(fullHtml);
      frameDoc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          notifyCetakSuccess("Dialog cetak PDF siap!");
        } catch {
          notifySimpanError("Browser menolak dialog cetak otomatis. Coba unduh Word (.doc).");
        }
      }, 450);
    } else {
      notifySimpanError("Gagal menyiapkan pratinjau cetak PDF.");
    }
  } catch {
    notifySimpanError("Gagal memulai cetak dokumen.");
  }
}

export function downloadWordDocument(
  rawHtml: string,
  fileNameBase: string,
  docTitle: string,
  orientation: "portrait" | "landscape" = "portrait"
) {
  if (!rawHtml) {
    notifySimpanError("Belum ada dokumen yang dihasilkan untuk diunduh.");
    return;
  }

  try {
    const activeHtml = sanitizeAdminHtml(rawHtml);
    const wordPageSize = orientation === "landscape" ? "841.9pt 595.3pt" : "595.3pt 841.9pt";

    const wordContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <meta charset="utf-8">
          <title>${docTitle}</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
              <w:DoNotOptimizeForCustomXSL/>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            @page WordSection1 {
              size: ${wordPageSize};
              mso-page-orientation: ${orientation};
              margin: 36.0pt 36.0pt 36.0pt 36.0pt;
            }
            div.WordSection1 {
              page: WordSection1;
            }
            body {
              font-family: 'Calibri', 'Arial', sans-serif;
              font-size: 10.5pt;
              color: #000000;
            }
            h1 { font-size: 14pt; font-weight: bold; text-align: center; margin-bottom: 10pt; }
            h2 { font-size: 11.5pt; font-weight: bold; border-bottom: 1.5pt solid #1a3a5c; padding-bottom: 3pt; margin-top: 14pt; margin-bottom: 6pt; color: #1a3a5c; }
            h3 { font-size: 10.5pt; font-weight: bold; margin-top: 10pt; margin-bottom: 4pt; }
            table {
              border-collapse: collapse;
              width: 100%;
              margin-bottom: 12pt;
            }
            td, th {
              border: 1pt solid #1a3a5c;
              padding: 5pt 7pt;
              vertical-align: top;
              font-size: 9.5pt;
            }
            th {
              background-color: #1a3a5c !important;
              color: #ffffff !important;
              font-weight: bold;
              text-align: center;
              mso-pattern: fill #1a3a5c;
            }
            table[style*="border:none"],
            table[style*="border: none"],
            table[style*="border:0"],
            table[style*="border: 0"],
            table.ttd-table,
            table.signature-table {
              border: none !important;
              mso-border-alt: none !important;
            }
            table[style*="border:none"] td,
            table[style*="border: none"] td,
            table[style*="border:0"] td,
            table[style*="border: 0"] td,
            table.ttd-table td,
            table.signature-table td {
              border: none !important;
              mso-border-alt: none !important;
            }
            img {
              display: none !important;
            }
          </style>
        </head>
        <body>
          <div class="WordSection1">
            ${activeHtml}
          </div>
        </body>
      </html>
    `;

    const blob = new Blob(["\ufeff", wordContent], {
      type: "application/msword;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileNameBase.replace(/[^a-zA-Z0-9_-]/g, "_")}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    notifyUnduhSuccess(`File Word (.doc) ${docTitle} berhasil diunduh!`);
  } catch {
    notifyUnduhError("Gagal mengunduh file Word (.doc).");
  }
}
