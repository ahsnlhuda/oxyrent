# OxyRent Pro - Aplikasi Penyewaan & Isi Ulang Tabung Oksigen Medis

**OxyRent Pro** adalah aplikasi web full-stack profesional dan siap pakai yang dirancang khusus untuk bisnis penyewaan tabung oksigen medis/industri dan jasa isi ulang oksigen di Indonesia.

---

## 🌟 Fitur Utama System

- **Multi-Role Authentication & Access Control (RBAC)**:
  - **Super Admin**: Akses seluruh cabang, manajemen user, dan pengaturan global.
  - **Owner**: Dashboard KPI bisnis, analisis omzet, laba, piutang, dan stok.
  - **Admin Operasional**: Transaksi sewa baru, pengembalian, isi ulang, dan stok gudang.
  - **Kurir**: Tampilan mobile-optimized untuk jadwal antar/jemput, Google Maps navigation, foto bukti serah terima, & tanda tangan digital pelanggan.
- **Master Data Lengkap**:
  - Pelanggan (NIK, WA, alamat, kecamatan, kota, catatan medis).
  - Tabung Oksigen (Nomor seri, QR/Barcode, ukuran 1m³-6m³, jenis medis/industri, status FULL/EMPTY/RENTED/SERVICE, tanggal hydrotest).
  - Daftar Harga Cabang (Tarif harian/mingguan/bulanan, deposit tabung, biaya antar).
- **Modul Transaksi Sewa Tabung**:
  - Auto penomoran invoice `SW-YYYYMMDD-XXXX`.
  - Scanner QR code tabung via kamera / manual input.
  - Kalkulasi otomatis biaya sewa, deposit tabung, biaya pengantaran, diskon, & jatuh tempo.
  - Perubahan status tabung menjadi `RENTED` secara otomatis.
- **Modul Pengembalian Tabung**:
  - Hitung denda keterlambatan otomatis per hari.
  - Evaluasi fisik tabung (Bagus -> `EMPTY`, Rusak -> `SERVICE`, Hilang -> `LOST`).
  - Pencairan / pengembalian deposit otomatis.
- **Modul Isi Ulang Oksigen**:
  - Catat tekanan awal & tekanan akhir (Bar/PSI).
  - Perubahan status tabung menjadi `FULL` & penambahan stok siap sewa.
- **WhatsApp Notification Service**:
  - Integrasi mudah dengan Fonnte / Wablas / WhatsApp Cloud API.
  - 1-Klik kirim invoice sewa, pengingat H-1 jatuh tempo, alert keterlambatan denda, dan tanda terima pengembalian deposit.
- **Laporan & Ekspor Data**:
  - Laporan Sewa, Isi Ulang, Stok Gudang, dan Keuangan/Kas Harian.
  - Export instant ke **PDF** (dengan `jsPDF` & `jspdf-autotable`) dan **Excel** (`.xlsx`).

---

## 🔑 Akun Demo Login Instan

Anda dapat masuk dengan mudah menggunakan tombol **1-Klik Demo Login** di halaman login atau menggunakan kredensial berikut:

| Role | Email | Password | Hak Akses Utama |
| --- | --- | --- | --- |
| **Super Admin** | `admin@oxyrent.local` | `Admin123!` | Semua cabang, user, & pengaturan |
| **Owner** | `owner@oxyrent.local` | `Owner123!` | Dashboard bisnis & laporan omzet |
| **Admin Operasional** | `operasional@oxyrent.local` | `Admin123!` | Input sewa, pengembalian, & isi ulang |
| **Kurir** | `kurir@oxyrent.local` | `Kurir123!` | Tampilan mobile kurir, Maps, & tanda tangan |

---

## 🏗️ Struktur Folder Proyek

```text
oxyrent-pro/ (d:\OX)
├── server/                    # Express + Node.js + TypeScript Backend
│   ├── src/
│   │   ├── config/            # JWT & environment config
│   │   ├── controllers/       # Auth, Customers, Cylinders, Rentals, Refills, Deliveries, Payments, Reports
│   │   ├── middleware/        # JWT Authentication & Role-based Access Control
│   │   ├── routes/            # REST API endpoints (/api/...)
│   │   └── utils/             # Document number generator (SW-*, RT-*, RF-*, PY-*, DO-*)
│   ├── prisma/
│   │   ├── schema.prisma      # Schema Prisma (SQLite / PostgreSQL ready)
│   │   └── seed.ts            # Seed data bahasa Indonesia lengkap
│   └── package.json
├── client/                    # React + Vite + TypeScript + TailwindCSS Frontend
│   ├── src/
│   │   ├── components/        # Layout, Sidebar, Topbar, StatCard, QRScannerModal, SignaturePadModal, InvoiceModal
│   │   ├── context/           # AuthContext & quick role switcher
│   │   ├── pages/             # Login, Dashboard, Master Data, Transaksi, Kurir, Laporan, Pengaturan
│   │   ├── services/          # API client, WhatsApp templates, PDF/Excel export helpers
│   │   └── types/             # TypeScript data definitions
│   └── package.json
├── .env.example               # Contoh environment variables
├── package.json               # Monorepo setup scripts
└── README.md
```

---

## 💻 Panduan Instalasi & Jalankan Lokal

### Prerequisites
- Node.js version 18.x atau lebih baru
- npm

### Langkah-Langkah:

1. **Clone & Setup Dependensi**:
   ```bash
   # Di direktori proyek (d:\OX)
   npm run setup
   ```

2. **Migrasi & Seed Database**:
   ```bash
   npm run prisma:migrate
   npm run prisma:seed
   ```

3. **Jalankan Aplikasi Development**:
   ```bash
   npm run dev
   ```
   - **Frontend React (Vite)**: `http://localhost:5173`
   - **Backend Express API**: `http://localhost:5000`

---

## 🌐 Panduan Deploy ke Production

### 1. Database (Supabase / Railway PostgreSQL)
1. Buat database PostgreSQL baru di Supabase / Railway.
2. Salin `DATABASE_URL` (contoh: `postgresql://postgres:password@db.supabase.co:5432/postgres?schema=public`).
3. Pada `server/prisma/schema.prisma`, ubah `provider = "sqlite"` menjadi `provider = "postgresql"`.
4. Jalankan `npx prisma db push` untuk membuat tabel di PostgreSQL.

### 2. Backend Server (Railway / Render)
1. Hubungkan repository GitHub ke Railway atau Render.
2. Set Root Directory: `server`.
3. Tambahkan Environment Variables:
   - `PORT=5000`
   - `DATABASE_URL=...`
   - `JWT_SECRET=your_super_secret_jwt_key`
   - `NODE_ENV=production`
4. Build command: `npm run build`
5. Start command: `npm start`

### 3. Frontend Web App (Vercel)
1. Import repository ke Vercel.
2. Set Root Directory: `client`.
3. Set Environment Variable:
   - `VITE_API_URL=https://your-api.railway.app/api`
4. Deploy!

---

## 📱 Dokumentasi Endpoints API

- `POST /api/auth/login` - Login user
- `POST /api/auth/quick-login` - Quick switch role demo
- `GET /api/dashboard/summary` - Ringkasan KPI & chart omzet 30 hari
- `GET /api/customers` - Daftar pelanggan & pencarian
- `POST /api/customers` - Tambah pelanggan baru
- `GET /api/cylinders` - Stok tabung & filter status/ukuran
- `GET /api/cylinders/lookup/:identifier` - Verification QR barcode tabung
- `POST /api/rentals` - Buat transaksi sewa baru (SW-*)
- `POST /api/returns` - Proses pengembalian tabung & denda (RT-*)
- `POST /api/refills` - Catat isi ulang & update status FULL (RF-*)
- `GET /api/deliveries` - Jadwal antar jemput & mobile kurir
- `PUT /api/deliveries/:id/status` - Update status kurir & tanda tangan
- `GET /api/reports/rentals` - Laporan sewa tabung
- `GET /api/reports/financial` - Laporan arus kas & piutang

---

## 📄 Lisensi
© 2026 OxyRent Pro. Hak cipta dilindungi undang-undang. Dimanfaatkan untuk penyedia oksigen medis dan industri di Indonesia.
