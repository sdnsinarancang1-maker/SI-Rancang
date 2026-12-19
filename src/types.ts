export interface Siswa {
  id: string;
  nisn: string;
  nama: string;
  kelas: string;
  jenisKelamin?: string; // 'Laki-laki' | 'Perempuan' | 'L' | 'P'
  nis?: string;
  nik?: string;
  akteLahir?: string;
  alamat?: string;
  tinggiBadan?: string;
  beratBadan?: string;
  emailSiswa?: string;
  tempatLahir?: string;
  tanggalLahir?: string; // YYYY-MM-DD
  ttl?: string; // Tempat, Tanggal Lahir
  usia?: string;
  namaAyah?: string;
  nikAyah?: string;
  pekerjaanAyah?: string;
  namaIbu?: string;
  nikIbu?: string;
  pekerjaanIbu?: string;
  updatedAt?: number;
}

export interface Tabungan {
  id: string;
  tanggal: string; // YYYY-MM-DD
  idSiswa: string;
  namaSiswa: string;
  kelas: string;
  jenis: 'masuk' | 'keluar';
  nominal: number;
  keterangan?: string;
  updatedAt?: number;
}

export interface TabunganGuru {
  id: string;
  tanggal: string; // YYYY-MM-DD
  idGuru: string;
  namaGuru: string;
  nipGuru?: string;
  jenis: 'masuk' | 'keluar';
  nominal: number;
  keterangan?: string;
  petugasPencatat?: string;
  createdById?: string;
  updatedAt?: number;
}

export interface KasSekolah {
  id: string;
  tanggal: string; // YYYY-MM-DD
  noBukti?: string;
  jenis: 'masuk' | 'keluar'; // Pemasukan / Pengeluaran
  kategori: string;
  nominal: number;
  keterangan: string;
  penanggungJawab?: string;
  createdById?: string;
  createdByName?: string;
  createdByUsername?: string;
  petugasPencatat?: string;
  updatedAt?: number;
}

export interface InfaqRecord {
  id: string;
  tanggal: string; // YYYY-MM-DD
  kelas: string;
  jenis: 'masuk' | 'keluar';
  nominal: number;
  keterangan?: string;
  namaPetugas?: string;
  updatedAt?: number;
}

export interface Mapel {
  id: string;
  namaMapel: string;
  semester: string;
  tahunAjaran: string;
  updatedAt?: number;
}

export interface Jadwal {
  id: string;
  hari: string;
  jam: string;
  kelas: string;
  mapel: string;
  updatedAt?: number;
}

export interface LogAbsensi {
  id: string;
  waktu: string; // YYYY-MM-DD
  tanggal: string;
  kelas: string;
  mapel: string;
  idSiswa: string;
  namaSiswa: string;
  status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';
  bulan: string;
  tahun: string;
  namaGuru: string;
  recordedByRole?: 'admin' | 'guru' | 'wali_murid';
  recordedById?: string;
  updatedAt?: number;
}

export interface DataNilai {
  id: string;
  waktu: string;
  jenis: string; // e.g. UH1, UTS, UAS, Tugas 1
  mapel: string;
  kelas: string;
  idSiswa: string;
  namaSiswa: string;
  nilai: number | '';
  namaGuru: string;
  recordedByRole?: 'admin' | 'guru' | 'wali_murid';
  recordedById?: string;
  updatedAt?: number;
}

export interface JurnalAgenda {
  id: string;
  tanggal: string;
  jam: string;
  kelas: string;
  mapel: string;
  materi: string;
  status: string; // Terlaksana / Tunda
  absenSiswa: string;
  ket?: string;
  namaGuru: string;
  updatedAt?: number;
}

export interface SiswaBimbingan {
  id: string;
  namaSiswa: string;
  kelas: string;
  updatedAt?: number;
}

export interface BimbinganWali {
  id: string;
  tanggal: string;
  namaSiswa: string;
  kelas: string;
  jenis: string; // Akademik, Pribadi, Sosial, Keterampilan
  kasus: string;
  tindakLanjut: string;
  guruWali: string;
  updatedAt?: number;
}

export interface UserThemeConfig {
  id: string;
  name: string;
  description?: string;
  isAiGenerated?: boolean;
  promptUsed?: string;
  primaryColor: string;
  secondaryColor: string;
  accentGlow?: string;
  bgType?: "gradient" | "mesh" | "aurora" | "pattern" | "cyber" | "minimal" | "photo";
  bgGradientLight: string;
  bgGradientDark: string;
  bgImageUrl?: string;
  bgOverlayOpacity?: number;
  bgBlur?: number;
  cardStyle?: "glass" | "solid" | "vibrant" | "neo";
  ambientGlowColor?: string;
  sidebarTone?: "match" | "dark" | "glass";
  updatedAt?: number;
}

export interface UserAccount {
  id: string;
  username: string;
  password?: string;
  nama: string;
  nip?: string;
  role: 'admin' | 'guru' | 'wali_murid';
  assignedKelas?: string[]; // e.g. ["VII A", "VII B"]
  studentId?: string;
  studentNama?: string;
  studentNisn?: string;
  studentKelas?: string;
  themeConfig?: UserThemeConfig;
  updatedAt?: number;
}

export interface KritikSaran {
  id: string;
  tanggal: string; // YYYY-MM-DD HH:mm
  studentId: string;
  studentNama: string;
  kelas: string;
  pengirimNama: string; // e.g. "Orang Tua / Wali (Nama Siswa)"
  kategori: 'siswa_guru' | 'sekolah' | 'sistem_pembelajaran';
  pesan: string;
  balasan?: string;
  balasanTanggal?: string;
  balasanOleh?: string;
  status: 'baru' | 'dibatasi' | 'ditindaklanjuti';
  statusPersetujuan?: 'menunggu' | 'disetujui' | 'ditolak';
  persetujuanTanggal?: string;
  persetujuanOleh?: string;
  persetujuanCatatan?: string;
  updatedAt?: number;
}

export interface PengaturanKelas {
  id: string; // e.g. "kelas_vii_a"
  namaKelas: string; // e.g. "VII A"
  waliKelasId?: string;
  waliKelasNama?: string;
  guruPaiId?: string;
  guruPaiNama?: string;
  guruPjokId?: string;
  guruPjokNama?: string;
  guruEskulId?: string;
  guruEskulNama?: string;
  namaEskul?: string; // e.g. "Pramuka", "Futsal", "Tari"
  isDeleted?: boolean;
  updatedAt?: number;
}

export interface Pengaturan {
  Nama_Guru: string;
  NIP_Guru: string;
  Pemerintah: string;
  Nama_Sekolah: string;
  Alamat_Sekolah: string;
  Nama_Kepsek: string;
  NIP_Kepsek: string;
  Tempat_Tanda_Tangan: string;
  Logo_Kiri: string;
  Logo_Kanan: string;
  Logo_Sekolah?: string;
  Ttd_Kepsek?: string;
  Cap_Sekolah?: string;
  Kota?: string;
  NPSN?: string;
  username?: string;
  password?: string;
  isDatabaseCleared?: boolean;
  themeConfig?: UserThemeConfig;
  Background_Login?: string;
  Background_App?: string;
  Titimangsa_Tempat?: string;
  Titimangsa_Opsi?: 'otomatis' | 'manual' | 'akhir_bulan';
  Titimangsa_Tanggal_Manual?: string;
}

export interface Guru {
  id: string;
  nama: string;
  nip?: string;
  nuptk?: string;
  jabatan?: string; // e.g. "Guru Kelas 1", "Guru PAI", "Guru PJOK", "Kepala Sekolah"
  mapel?: string;
  jenisKelamin?: 'Laki-laki' | 'Perempuan' | 'L' | 'P';
  noHp?: string;
  email?: string;
  statusKepegawaian?: 'PNS' | 'PPPK' | 'Honorer' | 'GTT' | 'Tetap Yayasan';
  userId?: string;
  updatedAt?: number;
}

export interface LogAbsensiGuru {
  id: string;
  tanggal: string; // YYYY-MM-DD
  waktu?: string; // YYYY-MM-DD
  idGuru: string;
  namaGuru: string;
  nipGuru?: string;
  jabatan?: string;
  status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpa' | 'Dinas Luar';
  jamMasuk?: string;
  keterangan?: string;
  bulan: string; // MM
  tahun: string; // YYYY
  petugasPencatat?: string;
  updatedAt?: number;
}

export interface ModulFormState {
  namaGuru: string;
  namaSekolah: string;
  tahunAjaran: string;
  jenjang: string;
  fase: string;
  kelas: string;
  waktu: string;
  mataPelajaran: string;
  topik: string;
  subTopik: string;
  jumlahPertemuan: string;
  model: string;
  metode?: string;
  tujuan: string;
  karakteristik: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export type KelasSDKey = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';

export interface Daftar1KelasGenderCount {
  l: number | '';
  p: number | '';
}

export type Daftar1MuridSubRow = Record<KelasSDKey, Daftar1KelasGenderCount>;

export interface Daftar1TanahRow {
  label: string; // Pemerintah | Yayasan | Perseorangan
  daratSawah: string;
  noPersil: string;
  tahunPembelian: string;
  hargaRp: string;
}

export interface Daftar1BangunanRow {
  label: string; // Pemerintah | Yayasan | Perseorangan
  baikBgn: string;
  baikRgn: string;
  sedangBgn: string;
  sedangRgn: string;
  rusakBgn: string;
  rusakRgn: string;
}

export interface Daftar1JenisBangunanRow {
  key: string;
  label: string;
  indent?: boolean;
  p: string;
  sp: string;
  dr: string;
  thP: string;
  thSp: string;
  thDr: string;
  keterangan: string;
}

export interface Daftar1PerkakasRow {
  nama: string;
  baik: number | '';
  sedang: number | '';
  rusak: number | '';
}

export type Daftar1StatusPegawai =
  | 'ASN PNS'
  | 'ASN PPPK'
  | 'ASN PPPK PW'
  | 'G. Honor'
  | 'H. Administrasi'
  | 'Honor Penjaga'
  | 'Honor Perpustakaan';

export interface Daftar1GuruRow {
  id: string;
  nama: string;
  ttl: string;
  nip: string;
  noKarpeg: string;
  jenisKelamin: 'L' | 'P';
  agama: string;
  statusKawin: 'K' | 'TK';
  anakDibawah18: string;
  ijazah: string;
  tahunIjazah: string;
  jabatan: string;
  masaKerjaTahun: string;
  masaKerjaBulan: string;
  mulaiBekerja: string;
  mengajarDiKelas: string;
  tanggalSkTerakhir: string;
  noSkTerakhir: string;
  golRuang: string;
  gajiPokok: string;
  statusPegawai: Daftar1StatusPegawai | '';
  sakit: string;
  ijin: string;
  alfa: string;
  keterangan: string;
}

export interface Daftar1Record {
  id: string; // YYYY-MM e.g. "2026-11"
  bulanTahun: string; // YYYY-MM
  bahasaPengantar: string[];
  namaSekolah: string;
  statusSekolah: 'a' | 'b' | 'c' | 'd' | 'e';
  tahunPendirian: string;
  nss: string;
  npsn: string;
  alamat: string;
  desaKecamatan: string;
  kabupaten: string;
  propinsi: string;
  tanahRows: Daftar1TanahRow[];
  bangunanRows: Daftar1BangunanRow[];
  menyewaPerbulan: string;
  menumpangDiSd: string;
  jenisBangunanRows: Daftar1JenisBangunanRow[];
  airBersih: string;
  perkakasRows: Daftar1PerkakasRow[];
  absenSakit: number | '';
  absenIzin: number | '';
  absenLain: number | '';
  absenPersen: string;
  rombelCounts: Record<KelasSDKey, number | ''>;
  jmlKlsPembangunan: string;
  muridAwalIndonesia: Daftar1MuridSubRow;
  muridAwalAsing: Daftar1MuridSubRow;
  muridKeluarIndonesia: Daftar1MuridSubRow;
  muridKeluarAsing: Daftar1MuridSubRow;
  muridMasukIndonesia: Daftar1MuridSubRow;
  muridMasukAsing: Daftar1MuridSubRow;
  guruRows: Daftar1GuruRow[];
  korwilLabel: string;
  korwilWilayah: string;
  korwilNama: string;
  korwilNip: string;
  kepsekJabatan: string;
  kepsekNama: string;
  kepsekNip: string;
  titimangsaOverride?: string;
  absenMuridManual?: boolean;
  absenGuruManualIds?: string[];
  updatedAt?: number;
}

export interface DenahTempatDuduk {
  id: string;
  kelas: string;
  rows: number;
  cols: number;
  seatMode: 'single' | 'pair';
  teacherDeskPos: 'kiri' | 'tengah' | 'kanan';
  seats: Record<string, string>;
  rotasiLabel?: string;
  catatan?: string;
  updatedBy?: string;
  updatedAt?: number;
}

