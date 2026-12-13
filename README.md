# Kuitansi Otomatis — Tetangga Bandung

Halaman web untuk membuat kuitansi PDF secara otomatis. Semua proses terjadi di browser:
tidak ada data tamu yang dikirim atau disimpan di server mana pun.

## File yang dipakai aplikasi

| File | Isi |
|---|---|
| `index.html` | Halaman form |
| `app.js` | Logika hitung dan pembuat PDF |
| `config.js` | **Pengaturan**: harga, data tuan rumah, link Maps, daftar hari libur |
| `logo.js` | Logo yang ditempel di PDF |
| `logo tetangga bandungfinal.jpg` | Logo di bagian atas halaman |

> **Jangan** upload `kuitansi dhiya.pdf` atau kuitansi lain ke GitHub: repositori GitHub Pages
> bersifat publik, sehingga data tamu di dalamnya bisa dilihat siapa saja.

## Cara memasang di GitHub Pages (lewat website, tanpa install apa pun)

1. Login ke github.com, klik **+** di kanan atas, lalu **New repository**.
2. Isi nama, misalnya `kuitansi`. Pilih **Public**, lalu klik **Create repository**.
3. Di halaman repositori baru, klik tautan **uploading an existing file**.
4. Seret kelima file di tabel atas ke halaman itu, lalu klik **Commit changes**.
5. Buka **Settings**, lalu **Pages** (menu kiri).
6. Di **Branch**, pilih `main` dan folder `/ (root)`, lalu klik **Save**.
7. Tunggu sekitar 1–2 menit, lalu muat ulang halaman. Alamatnya akan muncul, misalnya
   `https://NAMA-AKUN.github.io/kuitansi/`. Simpan sebagai bookmark atau tambahkan ke layar utama HP.

## Mengubah pengaturan

Buka `config.js` di GitHub, klik ikon pensil (Edit), ubah nilainya, lalu klik **Commit changes**.
Dalam 1–2 menit halaman sudah memakai pengaturan baru.

- **Harga standar**: `hargaWeekday`, `hargaWeekend`, `hargaKhusus` (hari libur/khusus)
- **Hari libur otomatis**: tambahkan baris di `hariLibur`, contoh:
  ```js
  hariLibur: {
    "2027-03-10": "Idul Fitri",
    "2027-03-11": "Idul Fitri",
  },
  ```
  Tanggal yang ditulis adalah **malam menginap**. Malam itu otomatis memakai tarif hari khusus.

## Cara pakai

1. Isi nomor kuitansi (angka depan saja). Bulan dan tahun di nomor mengikuti tanggal terbit.
   Setelah kuitansi pertama dibuat, nomor berikutnya otomatis terisi +1 (diingat per perangkat/browser).
2. Isi nama dan ponsel tamu. Ponsel otomatis diberi tanda strip.
3. Isi tanggal check-in dan check-out. Setiap malam muncul sebagai kotak:
   - Jumat, Sabtu, Minggu otomatis **weekend**.
   - Klik kotak malam mana pun untuk menjadikannya **hari khusus** (misal hari libur). Klik lagi untuk membatalkan.
   - Di kuitansi, malam weekday, weekend, dan hari khusus dirinci terpisah di baris "Biaya sewa akomodasi".
4. Harga weekday, weekend, dan hari khusus sudah terisi otomatis dan bisa diganti.
   Centang **Default** di sebelah harga agar harga itu otomatis terisi setiap kali aplikasi dibuka
   (tersimpan di perangkat/browser itu saja). Hapus centang untuk kembali ke harga standar di `config.js`.
5. Item tambahan dan diskon boleh dikosongkan. Kalau kosong, tidak muncul di kuitansi.
6. Klik **Simpan PDF**. File `kuitansi - [nama depan].pdf` langsung terunduh.

Catatan: halaman butuh koneksi internet saat dibuka, karena pustaka pembuat PDF (jsPDF) dimuat dari internet.
