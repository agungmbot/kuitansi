// =====================================================================
//  PENGATURAN KUITANSI — ubah nilai di file ini bila ada perubahan.
// =====================================================================
window.KUITANSI_CONFIG = {
  // Kode di tengah nomor kuitansi: 05/TB/11/2026
  kodeNomor: "TB",

  // Data tuan rumah (selalu tetap di kuitansi)
  tuanRumah: {
    nama: "Syarifah Khalida",
    ponsel: "0815-711-4356",
  },

  // Data properti
  properti: {
    nama: "Tetangga Bandung",
    alamat: "Jl Muararajeun Baru no 31 Bandung 40122",
    teksLink: "peta lokasi",
    linkMaps: "https://maps.app.goo.gl/eBLWq3EU7SLbDbuE7",
  },

  // Harga standar per malam (bisa diganti di form setiap kali membuat kuitansi).
  // Kalau di halaman dicentang "Default", harga yang dicentang itu yang dipakai di perangkat tersebut.
  hargaWeekday: 600000,
  hargaWeekend: 695000,
  hargaKhusus: 695000, // hari libur / hari khusus

  // Malam yang dihitung tarif weekend, berdasarkan hari menginap malam itu.
  // 0 = Minggu, 1 = Senin, 2 = Selasa, 3 = Rabu, 4 = Kamis, 5 = Jumat, 6 = Sabtu
  hariWeekend: [5, 6, 0],

  // Daftar hari libur / hari khusus yang otomatis memakai tarif hari khusus.
  // Format: "TAHUN-BULAN-TANGGAL": "Nama hari libur",
  // Tanggal = malam menginap (tanggal tamu sudah ada di penginapan malam itu).
  // Contoh (hapus tanda // di depan untuk mengaktifkan):
  hariLibur: {
    // "2026-12-25": "Hari Natal",
    // "2027-01-01": "Tahun Baru",
  },
};
