# 17. ARSITEKTUR DEPLOYMENT PRODUCTION

Aplikasi UPRAK HOTEL menggunakan infrastruktur berikut:

- Frontend dan backend: Vercel.
- Database production: MySQL 8 di Railway.
- ORM: Prisma.
- Payment Gateway: Midtrans.
- Development lokal: Windows, Laragon, dan MySQL lokal.

## A. Ketentuan Vercel

- Pastikan aplikasi Next.js kompatibel dengan deployment Vercel.
- Gunakan environment variables untuk seluruh konfigurasi sensitif.
- Jangan pernah mengekspos kredensial database atau API secret ke Client Components.
- Pastikan API Routes dan Server Actions berjalan dengan baik di lingkungan Vercel.
- Perhatikan batas waktu eksekusi serverless function.
- Perhatikan batas koneksi database agar tidak menghabiskan koneksi MySQL.

## B. Ketentuan Railway MySQL

- Gunakan Railway MySQL sebagai database production.
- Hubungkan aplikasi melalui environment variable `DATABASE_URL`.
- Gunakan informasi koneksi Railway yang sesuai untuk koneksi dari Vercel.
- Atur pengelolaan koneksi Prisma agar tidak menghabiskan batas koneksi database.
- Jangan pernah menuliskan kredensial database secara langsung di source code.
- Gunakan Prisma Migrate untuk perubahan struktur database.
- Gunakan `prisma migrate deploy` untuk menjalankan migrasi di production.
- Siapkan strategi backup dan pemulihan database.

## C. Lingkungan Development dan Production

Pisahkan konfigurasi lokal dan production:

- Development lokal menggunakan MySQL dari Laragon.
- Production menggunakan MySQL dari Railway.
- Jangan menggunakan kredensial production di lingkungan lokal.
- Sediakan file `.env.example` tanpa kredensial asli.
- Simpan environment variables production melalui pengaturan Vercel.
- Jangan memasukkan file `.env` ke Git.

# 18. INTEGRASI PAYMENT GATEWAY MIDTRANS

Gunakan Midtrans sebagai sistem pembayaran UPRAK HOTEL.

## A. Ketentuan Umum

- Mulai pengembangan menggunakan Midtrans Sandbox.
- Gunakan Midtrans Snap untuk halaman pembayaran pelanggan.
- Buat transaksi pembayaran melalui server.
- Simpan Midtrans Server Key hanya di server.
- Jangan pernah mengekspos Server Key ke frontend.
- Simpan transaction ID dan order ID Midtrans di database.
- Buat endpoint khusus untuk menerima notifikasi webhook.
- Verifikasi signature setiap notifikasi Midtrans di server.
- Tangani notifikasi pembayaran berulang secara idempotent.
- Verifikasi status transaksi sebelum mengubah status pembayaran.
- Jangan mempercayai redirect frontend sebagai bukti pembayaran berhasil.
- Pisahkan status pembayaran dan status reservasi.
- Catat setiap perubahan status pembayaran untuk kebutuhan audit.

## B. Status Pembayaran

Sistem harus mampu menangani status pembayaran Midtrans yang relevan:

- Pending.
- Settlement.
- Capture.
- Deny.
- Expire.
- Cancel.
- Refund.

Pastikan setiap status dipetakan ke status internal aplikasi secara benar. Jangan mengubah status transaksi secara sembarangan atau mengabaikan kemungkinan notifikasi datang tidak berurutan.

## C. Alur Pembayaran

1. Pelanggan membuat reservasi.
2. Server memvalidasi data reservasi dan ketersediaan kamar.
3. Server membuat catatan pembayaran di database.
4. Server meminta Snap Token kepada Midtrans.
5. Pelanggan melakukan pembayaran melalui Midtrans Snap.
6. Midtrans mengirim notifikasi ke endpoint webhook aplikasi.
7. Server memverifikasi signature dan status transaksi.
8. Server memperbarui status pembayaran dan reservasi menggunakan transaksi database.
9. Dashboard pelanggan dan staf menampilkan status terbaru.

## D. Keamanan Pembayaran

- Gunakan validasi server-side.
- Gunakan order ID yang unik.
- Pastikan nominal pembayaran berasal dari perhitungan server.
- Jangan menerima nominal pembayaran dari frontend sebagai sumber kebenaran.
- Cegah pemrosesan webhook yang sama lebih dari satu kali.
- Jangan mengubah pembayaran yang sudah berhasil menjadi pending hanya karena menerima notifikasi lama.
- Catat seluruh aktivitas pembayaran yang penting.
- Pisahkan konfigurasi Sandbox dan Production.
- Gunakan idempotency dan mekanisme penguncian yang sesuai untuk mencegah perubahan transaksi bersamaan yang tidak konsisten.

# 19. STANDAR DEPLOYMENT DAN PRODUCTION

Sebelum aplikasi dipublikasikan:

1. Periksa seluruh environment variables.
2. Pastikan koneksi Vercel ke Railway MySQL berfungsi.
3. Jalankan migrasi database dengan prosedur yang aman.
4. Pastikan konfigurasi Prisma sesuai lingkungan production.
5. Uji proses registrasi dan login.
6. Uji seluruh hak akses ADMIN, MANAGER, dan STAFF.
7. Uji proses reservasi dan pencegahan double booking.
8. Uji pembayaran Midtrans Sandbox.
9. Uji webhook dan notifikasi pembayaran.
10. Uji penanganan webhook duplikat.
11. Pastikan tidak ada secret yang terekspos di browser.
12. Pastikan error ditangani dan dicatat dengan benar.
13. Siapkan backup database sebelum deployment penting.

Jangan menganggap aplikasi yang berhasil berjalan di localhost otomatis berhasil berjalan di production.

# 20. ATURAN PENGEMBANGAN INTEGRASI

- Implementasikan integrasi Midtrans menggunakan service layer.
- Pisahkan konfigurasi payment gateway dari business logic reservasi.
- Buat fungsi khusus untuk membuat transaksi, memverifikasi notifikasi, dan memperbarui status pembayaran.
- Gunakan TypeScript untuk seluruh proses integrasi.
- Validasi semua data yang masuk.
- Jangan menaruh seluruh proses pembayaran di dalam satu API Route.
- Gunakan mock atau Sandbox selama pengembangan.
- Jangan mengaktifkan pembayaran production sebelum seluruh pengujian selesai.
- Pisahkan provider eksternal dari business logic agar mudah diuji dan dipelihara.
- Jangan membuat integrasi palsu atau menganggap simulasi sebagai transaksi sungguhan.

# 21. PRINSIP UTAMA

Bangun aplikasi dengan mempertimbangkan deployment production sejak awal.

Prioritaskan:
- Keamanan aplikasi.
- Konsistensi database.
- Kestabilan transaksi.
- Pencegahan double booking.
- Keamanan pembayaran.
- Pengelolaan koneksi database.
- Kemudahan pemeliharaan.
- Kemudahan pengembangan fitur selanjutnya.

Jangan membuat implementasi yang hanya berfungsi di lingkungan lokal.

# 22. URUTAN IMPLEMENTASI PROJECT

Ikuti seluruh aturan deployment dan integrasi pada bagian 17–21.

Pengembangan harus dilakukan secara bertahap dengan urutan berikut:

## Tahap 1 — Persiapan dan Fondasi Project

- Periksa konfigurasi Next.js dan struktur proyek.
- Pastikan TypeScript dan Tailwind CSS berfungsi.
- Siapkan struktur folder.
- Siapkan environment variables.
- Pastikan konfigurasi kompatibel dengan deployment Vercel.

## Tahap 2 — Database dan Prisma

- Rancang database MySQL.
- Implementasikan schema Prisma.
- Buat relasi dan constraint yang diperlukan.
- Konfigurasikan koneksi MySQL lokal dari Laragon.
- Jalankan migration.
- Uji operasi database.
- Siapkan seeding data awal.

## Tahap 3 — Authentication dan Authorization

- Implementasikan login staff.
- Implementasikan login customer.
- Implementasikan registrasi customer.
- Implementasikan session.
- Implementasikan role dan permission.
- Siapkan fondasi verifikasi OTP.

## Tahap 4 — Design System dan UI

- Implementasikan desain Modern Boutique Hotel — Warm Luxury.
- Buat reusable components.
- Buat layout dashboard.
- Buat layout customer website.
- Pastikan tampilan responsif.
- Ikuti seluruh aturan desain pada bagian Design System.

## Tahap 5 — Modul Utama Hotel Management System

Implementasikan secara bertahap:

- Dashboard.
- Manajemen kamar.
- Manajemen tipe kamar.
- Manajemen fasilitas.
- Manajemen pelanggan.
- Manajemen reservasi.
- Guest checkout.
- Check-in dan check-out.
- Housekeeping.
- Layanan tambahan.
- Promo dan voucher.
- Komplain dan ulasan.
- Laporan.
- Audit log.
- Pengaturan sistem.

## Tahap 6 — Integrasi Midtrans

- Implementasikan Midtrans Sandbox.
- Implementasikan pembuatan transaksi melalui server.
- Implementasikan Snap Token.
- Implementasikan webhook.
- Implementasikan verifikasi signature.
- Implementasikan idempotency.
- Uji seluruh status pembayaran.
- Uji proses refund sesuai kebutuhan.

## Tahap 7 — Integrasi WhatsApp OTP

- Implementasikan provider OTP.
- Gunakan mock provider selama development jika kredensial belum tersedia.
- Implementasikan verifikasi nomor.
- Implementasikan expiry, cooldown, rate limiting, dan batas percobaan.
- Uji seluruh alur OTP.

## Tahap 8 — Testing dan Validasi

- Uji seluruh fitur.
- Uji authorization setiap role.
- Uji validasi form.
- Uji pencegahan double booking.
- Uji transaksi database.
- Uji webhook duplikat.
- Uji keamanan endpoint.
- Perbaiki bug sebelum deployment.

## Tahap 9 — Persiapan Production

- Siapkan Railway MySQL.
- Konfigurasikan koneksi database production.
- Siapkan environment variables Vercel.
- Siapkan backup database.
- Jalankan `prisma migrate deploy`.
- Pastikan tidak ada credential yang masuk Git.

## Tahap 10 — Deployment Vercel

- Deploy aplikasi ke Vercel.
- Uji koneksi Vercel ke Railway MySQL.
- Uji authentication dan authorization.
- Uji reservasi.
- Uji Midtrans Sandbox dan webhook.
- Periksa log dan error production.
- Lakukan validasi akhir sebelum mengaktifkan konfigurasi pembayaran production.

## Aturan Penyelesaian Setiap Tahap

1. Setiap tahap harus diuji sebelum dinyatakan selesai.
2. Jangan melanjutkan ke tahap berikutnya jika terdapat masalah kritis.
3. Perbarui `PROJECT_PROGRESS.md` setelah menyelesaikan setiap tahap.
4. Catat file yang dibuat atau diubah.
5. Catat dependency yang ditambahkan.
6. Catat hasil pengujian.
7. Catat masalah yang belum diselesaikan.
8. Jangan mengarang konfigurasi atau kredensial.
9. Jika terdapat konfigurasi atau kredensial yang belum tersedia, jelaskan kepada developer.
10. Minta persetujuan developer jika terdapat perubahan arsitektur atau keputusan teknis yang berdampak besar.

**PRINSIP AKHIR:** Bangun UPRAK HOTEL secara bertahap, terstruktur, aman, dan siap production. Prioritaskan kualitas implementasi dibandingkan kecepatan menyelesaikan seluruh fitur.

# 23. DESIGN SYSTEM — UPRAK HOTEL

## A. Konsep Visual

Gunakan konsep **Modern Boutique Hotel — Warm Luxury**.

Karakter desain:
- Elegan, hangat, modern, dan profesional.
- Minimalis dengan kesan premium.
- Tampilan bersih dan tidak terlalu ramai.
- Konsisten di seluruh halaman dan role.
- Responsive untuk desktop, tablet, dan mobile.

## B. Palet Warna

Gunakan warna utama berikut:

- Warm Ivory: `#F6F1E8` — background utama.
- Soft Champagne: `#E7D8C3` — background sekunder.
- Deep Forest Green: `#25483B` — sidebar dan tombol utama.
- Muted Gold: `#B58B58` — aksen dan highlight.
- Warm Taupe: `#796B5D` — teks sekunder.
- Espresso: `#332C25` — teks utama.

Gunakan CSS variables atau design tokens agar warna konsisten.

Hindari penggunaan warna secara berlebihan. Pastikan kontras teks tetap nyaman dibaca.

## C. Typography

- Gunakan Plus Jakarta Sans.
- Terapkan hierarki heading yang jelas.
- Gunakan ukuran dan ketebalan font secara konsisten.
- Utamakan keterbacaan dan kenyamanan pengguna.

## D. Dashboard Internal

Buat dashboard dengan:
- Sidebar Deep Forest Green.
- Navbar yang bersih dan minimalis.
- Background Warm Ivory.
- Summary cards untuk statistik.
- Grafik pendapatan dan okupansi.
- Tabel reservasi terbaru.
- Aktivitas terbaru.
- Status badge yang konsisten.

Sediakan navigasi sesuai role ADMIN, MANAGER, dan STAFF.

## E. Halaman Manajemen

Gunakan pola desain konsisten untuk:
- Manajemen kamar.
- Manajemen tipe kamar.
- Reservasi.
- Customer.
- Pembayaran.
- Check-in dan check-out.
- Housekeeping.
- Laporan.

Gunakan tabel yang mudah dibaca, filter, pencarian, pagination, form yang terstruktur, serta dialog konfirmasi untuk tindakan penting.

## F. Customer Website

Buat tampilan website hotel yang memiliki:
- Hero section dengan foto hotel.
- Form pencarian kamar dan tanggal menginap.
- Daftar kamar dengan foto dan harga.
- Informasi fasilitas.
- Galeri hotel.
- Testimoni pelanggan.
- Footer berisi informasi hotel.

Tampilan harus memberikan kesan hangat, premium, dan terpercaya.

## G. Reusable Components

Buat komponen reusable:
- Button
- Input
- Select
- Date picker
- Dialog / Modal
- Dropdown
- Sidebar
- Navbar
- Breadcrumb
- Data table
- Status badge
- Summary card
- Loading state
- Empty state
- Error state

Hindari duplikasi komponen dan styling.

## H. Aturan Implementasi UI/UX

1. Gunakan Tailwind CSS dan shadcn/ui.
2. Gunakan Lucide Icons.
3. Utamakan komponen reusable.
4. Gunakan Server Components secara default.
5. Gunakan Client Components hanya saat diperlukan.
6. Pastikan seluruh halaman responsif.
7. Perhatikan konsistensi spacing, radius, typography, dan warna.
8. Sediakan loading, empty, dan error states.
9. Gunakan konfirmasi untuk tindakan penting.
10. Pastikan aksesibilitas dan navigasi mudah dipahami.

**PRINSIP UTAMA:** Seluruh halaman UPRAK HOTEL wajib mengikuti Design System ini. Jangan membuat desain berbeda-beda antarhalaman atau menggunakan tampilan dashboard generik.