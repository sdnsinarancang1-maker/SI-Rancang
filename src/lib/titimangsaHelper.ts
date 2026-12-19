import { Pengaturan } from "../types";

export interface ResolvedTitimangsa {
  tempat: string;
  tanggalStr: string;
  fullTitimangsa: string;
}

export function formatIndonesianDate(dateObj: Date): string {
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = months[dateObj.getMonth()];
  const year = dateObj.getFullYear();
  return `${day} ${month} ${year}`;
}

export function getLastDayOfMonthDate(year: number, month: number): Date {
  return new Date(year, month, 0);
}

/**
 * Resolves titimangsa (Place & Date for signatures and report footers)
 * based on user settings in Pengaturan or specific on-the-fly overrides.
 */
export function getResolvedTitimangsa(
  config?: Pengaturan | null,
  periodMonthYear?: string, // e.g. "2026-05" or "2026-05-31"
  overrideDate?: string
): ResolvedTitimangsa {
  const tempat = (config?.Titimangsa_Tempat || config?.Tempat_Tanda_Tangan || config?.Kota || "Cirebon").trim();

  // 1. If explicit override is given (e.g., from on-the-fly titimangsa controller)
  if (overrideDate && overrideDate.trim()) {
    let formattedDate = overrideDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(formattedDate)) {
      const parts = formattedDate.split("-");
      const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      formattedDate = formatIndonesianDate(d);
    }
    return {
      tempat,
      tanggalStr: formattedDate,
      fullTitimangsa: `${tempat}, ${formattedDate}`
    };
  }

  const opsi = config?.Titimangsa_Opsi || "otomatis";

  // 2. If config specifies manual custom date
  if (opsi === "manual" && config?.Titimangsa_Tanggal_Manual) {
    let formattedDate = config.Titimangsa_Tanggal_Manual.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(formattedDate)) {
      const parts = formattedDate.split("-");
      const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      formattedDate = formatIndonesianDate(d);
    }
    return {
      tempat,
      tanggalStr: formattedDate,
      fullTitimangsa: `${tempat}, ${formattedDate}`
    };
  }

  // 3. If config specifies end of reporting month
  if (opsi === "akhir_bulan" && periodMonthYear) {
    try {
      const parts = periodMonthYear.split("-");
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      if (!isNaN(year) && !isNaN(month)) {
        const lastDay = getLastDayOfMonthDate(year, month);
        const formattedDate = formatIndonesianDate(lastDay);
        return {
          tempat,
          tanggalStr: formattedDate,
          fullTitimangsa: `${tempat}, ${formattedDate}`
        };
      }
    } catch {
      // fallback
    }
  }

  // 4. Default: Today's date
  const todayFormatted = formatIndonesianDate(new Date());
  return {
    tempat,
    tanggalStr: todayFormatted,
    fullTitimangsa: `${tempat}, ${todayFormatted}`
  };
}
