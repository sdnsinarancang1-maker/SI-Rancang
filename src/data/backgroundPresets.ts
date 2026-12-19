import sinarancangNamedBg from "../assets/images/sinarancang_named_bg_1791857692856.jpg";
import schoolKidsBg from "../assets/images/school_kids_bg_1791854477581.jpg";
import teacherKidsBg from "../assets/images/teacher_kids_bg_1791854882172.jpg";

export interface BackgroundPreset {
  id: string;
  name: string;
  category: "sekolah_asli" | "halaman" | "kelas";
  description: string;
  url: string;
  isDefaultLogin?: boolean;
  isDefaultApp?: boolean;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: "sinarancang_animasi",
    name: "SDN 1 Sinarancang - Animasi Gedung Hijau, Guru & Siswa",
    category: "sekolah_asli",
    description: "Animasi 3D resmi SDN 1 Sinarancang: plang gedung bertuliskan 'SDN 1 SINARANCANG', dinding hijau, teras batu kali, guru berbatik & murid SD ceria.",
    url: sinarancangNamedBg,
    isDefaultLogin: true
  },
  {
    id: "halaman_sekolah_ceria",
    name: "Halaman Sekolah Ceria - Siswa SD Merah Putih",
    category: "halaman",
    description: "Animasi 3D siswa-siswi SD berseragam merah putih ceria membawa tas & buku di halaman sekolah.",
    url: schoolKidsBg
  },
  {
    id: "ruang_kelas_belajar",
    name: "Ruang Kelas Interaktif - Guru & Siswa Belajar",
    category: "kelas",
    description: "Animasi 3D guru bersama siswa-siswi SD di dalam ruang kelas cerah dengan papan tulis 'Selamat Pagi! Ayo Belajar!'.",
    url: teacherKidsBg,
    isDefaultApp: true
  }
];

export const DEFAULT_LOGIN_BACKGROUND = sinarancangNamedBg;
export const DEFAULT_APP_BACKGROUND = teacherKidsBg;

