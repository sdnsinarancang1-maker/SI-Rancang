// Utility for parsing Place and Date of Birth (Tempat dan Tanggal Lahir)
// from legacy fields such as 'emailSiswa' or free-form strings.

const MONTH_MAP: Record<string, number> = {
  // Indonesian full names
  januari: 1,
  februari: 2,
  pebruari: 2,
  maret: 3,
  april: 4,
  mei: 5,
  juni: 6,
  juli: 7,
  agustus: 8,
  september: 9,
  oktober: 10,
  nopember: 11,
  november: 11,
  desember: 12,
  // Indonesian & English abbreviations
  jan: 1,
  feb: 2,
  peb: 2,
  mar: 3,
  apr: 4,
  jun: 6,
  jul: 7,
  agu: 8,
  ags: 8,
  aug: 8,
  sep: 9,
  okt: 10,
  oct: 10,
  nov: 11,
  nop: 11,
  des: 12,
  dec: 12,
  // English full names
  january: 1,
  february: 2,
  march: 3,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  october: 10,
  december: 12,
};

export interface ParsedTTL {
  tempatLahir: string;
  tanggalLahir: string; // YYYY-MM-DD
  ttlDisplay: string;   // e.g. "Cirebon, 12 Mei 2014"
  hasValidDate: boolean;
  hasValidPlace: boolean;
  isExtracted: boolean;
  original: string;
}

/**
 * Format title case for city/regency name (e.g. "CIREBON" -> "Cirebon")
 */
export function formatPlaceName(str: string): string {
  if (!str) return "";
  const cleaned = str.trim().replace(/^[\s,;:\-]+|[\s,;:\-]+$/g, "");
  if (!cleaned) return "";

  return cleaned
    .split(/\s+/)
    .map(word => {
      if (word.length <= 1) return word.toUpperCase();
      // Handle abbreviations like "KAB." or "KOTA"
      if (word.toLowerCase() === "kab" || word.toLowerCase() === "kab.") return "Kab.";
      if (word.toLowerCase() === "kota") return "Kota";
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

/**
 * Try parsing a string chunk into a YYYY-MM-DD date.
 * Supports:
 * - 12 Mei 2014, 12-Mei-2014
 * - 12-05-2014, 12/05/2014, 12.05.2014
 * - 2014-05-12, 2014/05/12
 */
export function parseDateString(dateStr: string): string | null {
  if (!dateStr) return null;
  const clean = dateStr.trim();

  // Pattern 1: ISO YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = clean.match(/^(\d{4})[\-\/\.](\d{1,2})[\-\/\.](\d{1,2})$/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    if (isValidDateParts(y, m, d)) {
      return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  // Pattern 2: DD-MM-YYYY or DD/MM/YYYY
  const numDmyMatch = clean.match(/^(\d{1,2})[\-\/\.](\d{1,2})[\-\/\.](\d{4})$/);
  if (numDmyMatch) {
    const d = parseInt(numDmyMatch[1], 10);
    const m = parseInt(numDmyMatch[2], 10);
    const y = parseInt(numDmyMatch[3], 10);
    if (isValidDateParts(y, m, d)) {
      return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  // Pattern 3: DD [MonthName] YYYY (e.g. "12 Mei 2014", "12-Mei-2014")
  const wordMatch = clean.match(/^(\d{1,2})[\s\-\/\.]+([a-zA-Z]+)[\s\-\/\.]+(\d{4})$/);
  if (wordMatch) {
    const d = parseInt(wordMatch[1], 10);
    const monthWord = wordMatch[2].toLowerCase();
    const y = parseInt(wordMatch[3], 10);
    const m = MONTH_MAP[monthWord];
    if (m && isValidDateParts(y, m, d)) {
      return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  // Pattern 4: [MonthName] DD, YYYY
  const wordMatch2 = clean.match(/^([a-zA-Z]+)[\s\-\/\.]+(\d{1,2})[\s\-\/\,]+(\d{4})$/);
  if (wordMatch2) {
    const monthWord = wordMatch2[1].toLowerCase();
    const d = parseInt(wordMatch2[2], 10);
    const y = parseInt(wordMatch2[3], 10);
    const m = MONTH_MAP[monthWord];
    if (m && isValidDateParts(y, m, d)) {
      return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  // Native Date fallback
  const dObj = new Date(clean);
  if (!isNaN(dObj.getTime()) && dObj.getFullYear() >= 1990 && dObj.getFullYear() <= 2030) {
    const y = dObj.getFullYear();
    const m = dObj.getMonth() + 1;
    const d = dObj.getDate();
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  return null;
}

function isValidDateParts(y: number, m: number, d: number): boolean {
  if (y < 1980 || y > 2030) return false;
  if (m < 1 || m > 12) return false;
  if (d < 1 || d > 31) return false;
  return true;
}

/**
 * Main parser: Extracts Place and Date of birth from a raw text (e.g. emailSiswa)
 */
export function extractTTLFromText(rawText?: string | null): ParsedTTL {
  const result: ParsedTTL = {
    tempatLahir: "",
    tanggalLahir: "",
    ttlDisplay: "",
    hasValidDate: false,
    hasValidPlace: false,
    isExtracted: false,
    original: rawText || ""
  };

  if (!rawText || typeof rawText !== "string") {
    return result;
  }

  let text = rawText.trim();
  if (!text) return result;

  // Remove common prefixes if any (e.g. "email:", "ttl:", "tgl lahir:")
  text = text.replace(/^(email|ttl|tempat|tgl\s*lahir|tempat\s*tanggal\s*lahir)\s*[:=\-]\s*/i, "").trim();

  // If text is a standard email address and contains NO spaces or birth indicators (e.g. "student@gmail.com")
  // and no numbers resembling years, do not force it into TTL
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) && !/\d{4}/.test(text)) {
    return result;
  }

  // Case 1: Has comma separator (e.g. "Cirebon, 12 Mei 2014" or "Kuningan, 12-05-2014")
  if (text.includes(",")) {
    const commaIndex = text.indexOf(",");
    const part1 = text.substring(0, commaIndex).trim();
    const part2 = text.substring(commaIndex + 1).trim();

    // Try parsing part2 as date
    const dateFromPart2 = parseDateString(part2);
    if (dateFromPart2) {
      result.tempatLahir = formatPlaceName(part1);
      result.tanggalLahir = dateFromPart2;
      result.hasValidDate = true;
      result.hasValidPlace = Boolean(result.tempatLahir);
      result.isExtracted = true;
      result.ttlDisplay = result.tempatLahir 
        ? `${result.tempatLahir}, ${formatIndonesianDateSimple(dateFromPart2)}`
        : formatIndonesianDateSimple(dateFromPart2);
      return result;
    }

    // Try parsing part1 as date (in case format is "12 Mei 2014, Cirebon")
    const dateFromPart1 = parseDateString(part1);
    if (dateFromPart1) {
      result.tempatLahir = formatPlaceName(part2);
      result.tanggalLahir = dateFromPart1;
      result.hasValidDate = true;
      result.hasValidPlace = Boolean(result.tempatLahir);
      result.isExtracted = true;
      result.ttlDisplay = result.tempatLahir 
        ? `${result.tempatLahir}, ${formatIndonesianDateSimple(dateFromPart1)}`
        : formatIndonesianDateSimple(dateFromPart1);
      return result;
    }
  }

  // Case 2: No comma, find embedded date pattern using regex
  // Subcase 2A: Word month (e.g. "Cirebon 12 Mei 2014" or "Majalengka 5 Agustus 2013")
  const wordDateRegex = /(\d{1,2})[\s\-\/\.]+([a-zA-Z]+)[\s\-\/\.]+(\d{4})/;
  const matchWord = text.match(wordDateRegex);
  if (matchWord && MONTH_MAP[matchWord[2].toLowerCase()]) {
    const dateStr = matchWord[0];
    const parsedDate = parseDateString(dateStr);
    if (parsedDate) {
      const placePart = text.replace(dateStr, "").replace(/[,;\-:]/g, "").trim();
      result.tempatLahir = formatPlaceName(placePart);
      result.tanggalLahir = parsedDate;
      result.hasValidDate = true;
      result.hasValidPlace = Boolean(result.tempatLahir);
      result.isExtracted = true;
      result.ttlDisplay = result.tempatLahir 
        ? `${result.tempatLahir}, ${formatIndonesianDateSimple(parsedDate)}`
        : formatIndonesianDateSimple(parsedDate);
      return result;
    }
  }

  // Subcase 2B: Numeric DD-MM-YYYY or DD/MM/YYYY (e.g. "Cirebon 12-05-2014")
  const numDmyRegex = /(\d{1,2})[\-\/\.](\d{1,2})[\-\/\.](\d{4})/;
  const matchNum = text.match(numDmyRegex);
  if (matchNum) {
    const dateStr = matchNum[0];
    const parsedDate = parseDateString(dateStr);
    if (parsedDate) {
      const placePart = text.replace(dateStr, "").replace(/[,;\-:]/g, "").trim();
      result.tempatLahir = formatPlaceName(placePart);
      result.tanggalLahir = parsedDate;
      result.hasValidDate = true;
      result.hasValidPlace = Boolean(result.tempatLahir);
      result.isExtracted = true;
      result.ttlDisplay = result.tempatLahir 
        ? `${result.tempatLahir}, ${formatIndonesianDateSimple(parsedDate)}`
        : formatIndonesianDateSimple(parsedDate);
      return result;
    }
  }

  // Subcase 2C: ISO YYYY-MM-DD (e.g. "Cirebon 2014-05-12")
  const isoRegex = /(\d{4})[\-\/\.](\d{1,2})[\-\/\.](\d{1,2})/;
  const matchIso = text.match(isoRegex);
  if (matchIso) {
    const dateStr = matchIso[0];
    const parsedDate = parseDateString(dateStr);
    if (parsedDate) {
      const placePart = text.replace(dateStr, "").replace(/[,;\-:]/g, "").trim();
      result.tempatLahir = formatPlaceName(placePart);
      result.tanggalLahir = parsedDate;
      result.hasValidDate = true;
      result.hasValidPlace = Boolean(result.tempatLahir);
      result.isExtracted = true;
      result.ttlDisplay = result.tempatLahir 
        ? `${result.tempatLahir}, ${formatIndonesianDateSimple(parsedDate)}`
        : formatIndonesianDateSimple(parsedDate);
      return result;
    }
  }

  // Subcase 2D: Only date was entered
  const onlyDate = parseDateString(text);
  if (onlyDate) {
    result.tanggalLahir = onlyDate;
    result.hasValidDate = true;
    result.isExtracted = true;
    result.ttlDisplay = formatIndonesianDateSimple(onlyDate);
    return result;
  }

  // Subcase 2E: Only a place name without date, and not a standard email
  if (!text.includes("@") && text.length >= 3 && !/^\d+$/.test(text)) {
    result.tempatLahir = formatPlaceName(text);
    result.hasValidPlace = true;
    result.isExtracted = true;
    result.ttlDisplay = result.tempatLahir;
    return result;
  }

  return result;
}

function formatIndonesianDateSimple(dateStr: string): string {
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    if (!y || !m || !d) return dateStr;
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    return `${d} ${months[m - 1] || ""} ${y}`;
  } catch {
    return dateStr;
  }
}
