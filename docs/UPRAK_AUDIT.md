# Audit Kesesuaian UPRAK Hotel

Tanggal audit: 16 Desember 2026

## 1. Ringkasan Eksekutif

Proyek saat ini merupakan aplikasi hotel berbasis **Next.js 16, TypeScript, Prisma, dan MySQL**, bukan aplikasi PHP/MySQL/XAMPP seperti yang ditetapkan kisi-kisi resmi UPRAK. Seluruh audit pada laporan ini dilakukan melalui inspeksi implementasi aktual dan dokumentasi proyek; tidak ada migrasi, seed, perubahan database, konfigurasi, dependency, atau kode yang dijalankan atau diubah.

Repository berada pada cabang `main` dan git status saat audit bersih.

### Kesimpulan cepat

| Area | Kondisi |
|---|---|
| Arsitektur teknologi | **TIDAK SESUAI** — Next.js/TypeScript/Prisma, bukan PHP/XAMPP |
| Hash password MD5 | **TIDAK SESUAI** — proyek menggunakan bcrypt, tidak ada implementasi MD5 |
| Konsep hash dan login | **SEBAGIAN SESUAI** — password tidak disimpan plaintext dan verifikasi login ada |
| Database hotel | **SESUAI** — schema MySQL/Prisma lengkap untuk user, customer, kamar, reservasi, dan pembayaran |
| Login/logout dan role | **SESUAI** untuk alur staff/customer dan pemisahan ADMIN/MANAGER/STAFF/CUSTOMER |
| Dashboard | **SEBAGIAN SESUAI** — dashboard memakai beberapa data database, tetapi ada angka dan grafik statis |
| CRUD kamar | **SEBAGIAN SESUAI** — backend CRUD ada, tetapi UI dashboard belum terhubung sepenuhnya |
| Customer dan booking | **BELUM SESUAI** — registrasi ada, tetapi alur pemesanan customer/pembayaran belum tersedia |
| Midtrans | **SESUAI IMPLEMENTASI SERVER**, tetapi **BERSTATUS PERLU PENGUJIAN** untuk konfigurasi/provider nyata |
| Offline | **BELUM TERBUKTI** — aplikasi bergantung pada Node.js dan MySQL lokal; tidak ada bukti berupa paket PHP/XAMPP |
| Fitur tambahan | **SEBAGIAN ADA** — banyak model/schema dan API tertentu tersedia, tetapi tidak semua memiliki UI operasional |

## 2. Metodologi

Audit memeriksa bukti dari:

- Schema dan migrasi Prisma.
- Route API Next.js.
- Service reservasi dan pembayaran.
- Implementasi login, session, RBAC, OTP, dan logout.
- Halaman public dan dashboard.
- Seed data.
- Script QA yang terdapat di repository.
- Progress proyek dan `.env.example`.

Tidak ada pengujian live terhadap server/database yang dijalankan sebagai bagian audit ini. Titik yang memerlukan verifikasi runtime diberi status **PERLU PENGUJIAN**.

## 3. Kesesuaian dengan Kisi-Kisi Resmi

| No. kisi-kisi | Kompetensi/indikator | Kondisi aktual | Status |
|---|---|---|---|
| 1 | Perancangan aplikasi hotel | Struktur Next.js, public pages, dashboard, dan role tersedia | SEBAGIAN SESUAI |
| 2 | Pembuatan database hotel | MySQL melalui Prisma dengan migration SQL | SESUAI |
| 3 | Tabel pengguna/admin/user | Model `User` memiliki role dan status akun | SESUAI |
| 4 | Tabel kamar hotel | Model `Room`, `RoomType`, dan `Facility` tersedia | SESUAI |
| 5 | Halaman login | Login staff dan customer terpisah tersedia | SESUAI |
| 6 | MD5 | Tidak ada MD5; password memakai bcrypt 12 rounds | TIDAK SESUAI |
| 7 | Hash | bcrypt untuk password; OTP memakai HMAC-SHA256 | SESUAI SEBAGAI KONSEP, BUKAN SESUAI MD5 |
| 8 | Validasi login | Server membandingkan password dengan `passwordHash` melalui bcrypt | SESUAI |
| 9 | Dashboard | Dashboard staf terhubung ke data Prisma untuk sebagian ringkasan dan reservasi | SEBAGIAN SESUAI |
| 10 | CRUD kamar | API CRUD room/room-type ada; halaman UI belum memiliki aksi interaktif lengkap | SEBAGIAN SESUAI |
| 11 | Password tidak disimpan plaintext | Implementasi database menyimpan `passwordHash`; seed memiliki string password demo yang hanya digunakan untuk menghasilkan hash | SESUAI UTAMA; PERLU PENGUJIAN HASIL DB |
| 12 | Presentasi | Fitur dapat dipresentasikan, tetapi penyajian MD5 tidak tersedia | PERLU PENYESUAIAN |

## 4. Audit Database dan Schema

### Yang benar-benar ada

- Provider database adalah MySQL dan `DATABASE_URL` berasal dari environment.
- Prisma mengelola model user, customer, tipe kamar, fasilitas, kamar, reservasi, pembayaran, housekeeping, layanan tambahan, voucher, komplain, ulasan, notification, audit log, dan OTP.
- Migration SQL tersedia pada:
  - `prisma/migrations/20261209064308_init/migration.sql`
  - `prisma/migrations/20261210000000_midtrans_notification_idempotency/migration.sql`
  - `prisma/migrations/20261210050000_otp_rate_limits/migration.sql`
- Tabel `User.passwordHash` memiliki tipe string dan tidak menyimpan password mentah pada operasi aplikasi.
- Relasi dan indeks tersedia pada entitas utama, termasuk unik room number, unik email/phone, serta indeks reservasi untuk periode dan room.

Bukti utama: [schema Prisma](../prisma/schema.prisma), [migration awal](../prisma/migrations/20261209064308_init/migration.sql).

### Temuan

- Tidak ditemukan file SQL dump database MySQL siap impor di root project. Yang tersedia adalah migration Prisma.
- Tidak ditemukan tabel/kolom bernama MD5 atau password MD5.
- Hash password menggunakan bcrypt dengan cost 12 pada runtime dan seed.
- String password demo memang terdapat pada `prisma/seed.mjs`, tetapi karakter tersebut digunakan untuk membuat hash dan bukan password yang dikirim ke table sebagai plaintext.

## 5. Audit Login, Logout, dan Role

### Implementasi aktual

- Login staff menerima hanya role internal ADMIN, MANAGER, dan STAFF.
- Login customer hanya menerima role CUSTOMER.
- Password di-hash dan diverifikasi dengan bcrypt.
- Session memakai JWT HS256 dan cookie HttpOnly `uprak_session`.
- Cookie berstatus Secure pada production, SameSite=Lax, dan masa berlaku tujuh hari.
- Route dashboard dilindungi oleh proxy dan pemeriksaan role server.
- Route API memakai pemeriksaan sesi dan daftar role yang diizinkan.
- Logout menghapus cookie session melalui endpoint server.
- Login dan register memiliki validasi Zod serta pemeriksaan same-origin.

Bukti utama:

- [password.ts](../src/lib/auth/password.ts)
- [session.ts](../src/lib/auth/session.ts)
- [authorization.ts](../src/lib/auth/authorization.ts)
- [login staff](../app/api/auth/login/route.ts)
- [login customer](../app/api/auth/customer/login/route.ts)
- [logout](../app/api/auth/logout/route.ts)
- [proxy Next.js](../src/proxy.ts)

### Matriks role dari implementasi

| Role | Dashboard | Kamar | Reservasi | Customer | Pembayaran | Laporan |
|---|---|---|---|---|---|---|
| ADMIN | Ya | Ya | Ya | Ya | Ya | Ya |
| MANAGER | Ya | Ya | Ya | Ya | Ya | Ya |
| STAFF | Ya | Ya | Ya | Tidak | Tidak | Tidak |
| CUSTOMER | Tidak | Tidak | Tidak melalui dashboard | Tidak | Tidak | Tidak |

Status endpoint dan halaman perlu diverifikasi kembali secara runtime karena audit tidak menjalankan browser matrix.

## 6. Audit Customer

### Yang sudah ada

- Halaman login customer.
- Halaman registrasi customer dengan nama, email, nomor telepon, dan password.
- Setelah audit ini, OTP dihapus dari UI dan alur registrasi; nomor telepon disimpan sebagai data biasa tanpa verifikasi.
- Endpoint/provider OTP dan model database tetap ada, tetapi tidak dipanggil oleh alur registrasi.
- OTP diproses sebagai HMAC-SHA256, bukan kode plaintext di database.
- Akun dan data customer disimpan pada model `User` dan `Customer`.
- Halaman akun customer memverifikasi session `CUSTOMER`.

Bukti utama:

- [customer registration](../app/api/auth/customer/register/route.ts)
- [OTP service](../src/lib/otp/service.ts)
- [account page](../app/account/page.tsx)

### Gap

- Halaman customer tidak menampilkan riwayat reservasi.
- Tidak ditemukan endpoint/halaman pemesanan khusus customer.
- Endpoint reservasi menerima hanya ADMIN, MANAGER, dan STAFF.
- Form pencarian pada beranda hanya mengarah ke halaman kamar; tanggal dan jumlah tamu tidak diproses.
- Tombol kamar pada card mengarah ke registrasi, bukan ke alur booking.
- Account page hanya menampilkan nama dan sesi berhasil; belum menjadi dashboard customer operasional.

**Status customer booking: BELUM SESUAI / PERLU PENGUJIAN END-TO-END.**

## 7. Audit Booking dan Reservasi

### Implementasi backend

- Reservasi dihitung berdasarkan tipe kamar dan jumlah malam.
- Server memeriksa tanggal, tipe kamar, ketersediaan, dan konflik periode.
- Konflik menggunakan rentang check-in/check-out yang benar.
- Pembuatan reservasi memakai transaksi Prisma dengan isolation `Serializable`.
- Pemilihan/lock room memakai `FOR UPDATE`.
- Status reservasi dibatasi transisi yang logis.
- Audit log dicatat untuk create, update status, dan cancel.

Bukti utama: [reservation service](../src/lib/hotel/reservation-service.ts), [reservation API](../app/api/hotel/reservations/route.ts), [status reservation API](../app/api/hotel/reservations/[id]/route.ts).

### Gap UI dan hak akses

- Endpoint POST reservasi hanya untuk staff/internal role.
- Halaman dashboard menampilkan reservasi dari database.
- Tombol “Reservasi baru”, “Detail”, filter, dan pencarian pada UI belum terhubung ke aksi API.
- Tidak ada UI customer untuk membuat booking.
- Check-in/check-out dan no-show memiliki backend pada service/route, tetapi belum ada dashboard interaktif khusus.

**Status double booking: BACKEND DIDUKUNG, PERLU PENGUJIAN KOMPETITIF LANJUTAN.**

## 8. Audit CRUD Kamar dan Fasilitas

### Implementasi backend

- CRUD room tersedia.
- CRUD tipe kamar tersedia.
- CRUD fasilitas tersedia.
- CRUD room dan room type membatasi create/update/delete pada ADMIN/MANAGER.
- Staff memiliki akses read kamar, tipe kamar, dan reservasi sesuai role.
- Nomor kamar dan nama tipe/fasilitas memiliki validasi unik.

Bukti utama:

- [room API](../app/api/hotel/rooms/route.ts)
- [room type API](../app/api/hotel/room-types/route.ts)
- [facility API](../app/api/hotel/facilities/route.ts)
- [rooms dashboard](../app/dashboard/rooms/page.tsx)

### Gap

- Tombol tambah/kelola pada halaman room tidak memanggil dialog atau API.
- Form pencarian dan filter kamar adalah elemen statis.
- Tidak ada aksi edit/hapus interaktif pada halaman UI.

**Status CRUD kamar: API SESUAI SEBAGIAN, UI CRUD PERLU PENGUJIAN DAN PENYELESAIAN.**

## 9. Audit Midtrans

### Implementasi yang terverifikasi dari kode

- Midtrans dipanggil dari service server, bukan browser.
- Support mock mode untuk development.
- Snap token dibuat melalui server.
- Nominal diambil dari reservation dan dibandingkan dengan input grossAmount.
- Order ID unik dibuat dengan prefix hotel dan kode reservasi.
- Signature webhook SHA512 Midtrans diverifikasi.
- Notifikasi production juga memverifikasi status melalui endpoint status Midtrans.
- Nominal dan order status konsisten diperiksa sebelum pemrosesan.
- Notifikasi duplikat ditangani dengan unique notification key dan exception Prisma P2002.
- Notifikasi lama tidak menurunkan payment settlement/capture menjadi pending/deny/expire/cancel.
- Settlement/capture mengubah reservasi menjadi CONFIRMED.
- Cancel/expire/refund mengubah reservasi menjadi CANCELLED.
- Status pembayaran tidak boleh diubah langsung melalui PATCH API; route PATCH berstatus 405.
- Riwayat status dan audit log dicatat.

Bukti utama:

- [Midtrans service](../src/lib/payments/midtrans.ts)
- [notification processor](../src/lib/payments/process-notification.ts)
- [payment webhook](../app/api/midtrans/notification/route.ts)
- [payment API](../app/api/hotel/payments/route.ts)
- [status API](../app/api/midtrans/status/[orderId]/route.ts)
- [status transition](../src/lib/payments/payment-service.ts)

### Kondisi nyata

- `.env.example` membuat Midtrans mock mode aktif secara default.
- Real Server Key/Client Key/Merchant ID belum dikonfirmasi tersedia.
- Tidak ada UI pembayaran customer yang menampilkan Snap/redirect.
- Payment dashboard berisi ringkasan nominal statis dan tabel database.
- Real Sandbox, webhook domain, dan redirect masih memerlukan lingkungan eksternal.

**Status Midtrans: implementasi server lengkap secara struktur; REAL SANDBOX/WEBHOOK PERLU PENGUJIAN.**

## 10. Audit Dashboard dan Fitur Tambahan

### Dashboard

- Ringkasan kamar tersedia, kamar terisi, reservasi mendatang, customer, dan pembayaran berhasil mengambil data dari Prisma.
- Reservasi terbaru mengambil data dari Prisma.
- Status kamar pada panel dashboard masih berupa angka statis, bukan aggregate database.
- Payment summary card berisi angka hari ini/pending/refund yang statis.
- Halaman laporan seluruhnya menggunakan nilai statis, grafik statis, dan tidak menghitung data database.
- Tombol ekspor laporan belum terhubung ke proses ekspor.

### Housekeeping

- API GET/POST/PATCH tersedia dan dapat mengubah status room.
- Tidak ada halaman dashboard housekeeping khusus.
- Status room dapat berubah ke AVAILABLE/CLEANING dari task housekeeping.

### Customer CRUD

- API GET/POST/PATCH/DELETE tersedia untuk ADMIN/MANAGER.
- Halaman dashboard menampilkan customer dari database.
- Pencarian UI belum terhubung ke API.

### Fitur tambahan pada schema/API

- Voucher: model tersedia, belum ditemukan route/UI operasional.
- Extra service: model tersedia, belum ditemukan route/UI operasional.
- Complaint: model tersedia, belum ditemukan route/UI operasional.
- Review: model tersedia, belum ditemukan route/UI operasional.
- Notification: model tersedia, belum ditemukan route/UI operasional.
- Audit log: model dan pencatatan pada reservation/payment tersedia.
- Housekeeping: API tersedia; UI khusus belum ditemukan.

## 11. Audit OTP WhatsApp (nonaktif pada alur registrasi)

OTP sebelumnya menjadi prasyarat registrasi. Perubahan berikutnya menghapus UI dan prasyarat tersebut sesuai arahan developer. Nomor telepon tetap wajib, tetapi tidak diverifikasi melalui OTP. Endpoint dan provider lama masih tersedia namun tidak digunakan oleh registrasi.

### Implementasi aktual

- OTP enam digit dihasilkan secara cryptographically random.
- Disimpan sebagai HMAC-SHA256 dengan kombinasi phone dan kode.
- Masa berlaku lima menit.
- Cooldown resend satu menit.
- Maksimum lima attempt per OTP.
- Batas pengiriman dan verifikasi berdasarkan phone/IP.
- OTP diverifikasi sekali dan dikonsumsi saat registrasi berhasil.
- Provider mock tersedia hanya untuk development.
- Provider Meta WhatsApp mendukung konfigurasi environment.

Bukti utama:

- [OTP service](../src/lib/otp/service.ts)
- [OTP provider](../src/lib/otp/provider.ts)
- [OTP send API](../app/api/auth/otp/send/route.ts)

**Status saat ini: tidak aktif pada alur aplikasi. Provider Meta nyata belum dikonfigurasi dan tidak diperlukan selama OTP tetap nonaktif.**

## 12. Audit Keamanan

| Kontrol | Kondisi |
|---|---|
| Password tidak plaintext | Ada: `passwordHash` pada User |
| Algoritma password | bcrypt cost 12, lebih kuat daripada MD5 tetapi bukan MD5 |
| Session | Signed JWT dalam HttpOnly cookie |
| Production secret | Server menolak fallback AUTH_SECRET di production |
| RBAC route dashboard | Ada melalui proxy dan requireRole server |
| RBAC API | Ada melalui requireApiRole |
| Validasi input | Zod untuk auth dan banyak route hotel |
| Same-origin | Login, register, OTP, dan logout memeriksa origin |
| Payment signature | SHA512 Midtrans, ditambah status check production |
| Payment idempotency | Unique notification key dan pengecekan P2002 |
| Double booking | Lock/pagination/Serializable reservation service |
| Secret di Git | `.env*` diabaikan kecuali `.env.example`; contoh tidak berisi kredensial aktual |
| Database production | Environment `DATABASE_URL` dipisahkan; belum ada verifikasi Railway |

### Risiko yang perlu dicatat

- Proyek menyimpan string password demo pada seed source. Ini tidak mengubah password database menjadi plaintext, tetapi untuk ujian keamanan produksi kredensial demo sebaiknya dijelaskan sebagai seed-only.
- Midtrans raw notification dan signature disimpan di database, sesuai kebutuhan audit; tidak terdapat Midtrans Server Key di schema/browser.
- OTP hash secret harus unik dan kuat pada production.
- Race dan double booking membutuhkan pengujian konkuren langsung pada database.

## 13. Audit Script QA

Repository memiliki script [scripts/qa-stage8.mjs](../scripts/qa-stage8.mjs) yang dirancang untuk:

- menolak database selain `uprak_hotel` lokal;
- menguji login, logout, cross-origin, dan role matrix;
- menguji RBAC API;
- menguji CRUD dan validasi;
- menguji double booking konkuren;
- menguji status reservasi;
- menguji mock Midtrans dan OTP;
- membersihkan fixture setelah pengujian.

Namun audit ini tidak menjalankan script tersebut karena tidak akan mengubah database atau memulai flow yang dapat menambah/menghapus data. Progress proyek menyebutkan 108 pemeriksaan telah lulus, tetapi status tersebut berasal dari dokumentasi progres dan tidak diverifikasi ulang pada audit ini.

**PERLU PENGUJIAN: jalankan QA stage 8 hanya setelah persetujuan untuk mengaktifkan server dan database lokal.**

## 14. Daftar GAP Utama untuk Standar UPRAK

1. **Kritis:** tidak memakai PHP/XAMPP sebagai arsitektur resmi.
2. **Kritis:** tidak memakai MD5. Password memakai bcrypt.
3. **Kritis:** tidak ada alur booking customer dari beranda/akun.
4. **Penting:** dashboard room/reservation/payment/reports memiliki tombol/filter statis atau angka statis.
5. **Penting:** UI CRUD kamar belum terhubung ke API.
6. **Penting:** tidak ada dashboard customer history atau status pembayaran.
7. **Penting:** fitur voucher, extra service, complaint, review, dan notification hanya berupa model/schema atau belum terintegrasi UI.
8. **Penting:** tidak ditemukan SQL dump MySQL siap submit, hanya migration Prisma.
9. **Penting:** real Midtrans memerlukan kredensial dan pengujian provider; OTP WhatsApp saat ini nonaktif.
10. **Penting:** laporan/revenue/occupancy static tidak dapat digunakan sebagai laporan operasional nyata.

## 15. Penilaian Terhadap Bobot Kisi-Kisi

| Area bobot | Estimasi kesesuaian saat ini |
|---|---|
| Perancangan aplikasi 10% | Sebagian besar memenuhi, tetapi tidak sesuai stack PHP/MD5 |
| Database dan tabel 15% | Tinggi |
| Halaman login 10% | Tinggi |
| Implementasi MD5 15% | Tidak memenuhi |
| Hash dan validasi login 15% | Tinggi untuk keamanan hash modern, tetapi salah materi MD5 |
| Dashboard dan CRUD kamar 20% | Sebagian: data dan backend ada, UI CRUD interaktif belum lengkap |
| Pengujian keamanan database 10% | Sebagian: struktur aman dan QA tersedia, hasil live belum diaudit ulang |
| Presentasi 5% | Dapat dipresentasikan setelah penjelasan MD5 dan arsitektur |

## 16. Kesimpulan Audit

Proyek memiliki fondasi aplikasi hotel yang kuat secara arsitektur modern dan lebih aman daripada persyaratan MD5. Namun proyek saat ini **tidak dapat dinyatakan sesuai kisi-kisi resmi UPRAK** jika penilaian mensyaratkan:

- PHP,
- XAMPP,
- MySQL klasik,
- implementasi MD5,
- dan demonstrasi database yang menunjukkan nilai MD5.

Sebaliknya, proyek menunjukkan implementasi yang lebih advanced:

- bcrypt,
- JWT session,
- RBAC,
- transaksi database,
- pencegahan double booking,
- Midtrans webhook,
- OTP WhatsApp,
- audit log,
- dan schema domain lengkap.

Tidak ada kode, migration, seed, konfigurasi, dependency, atau database yang diubah selama audit ini.
