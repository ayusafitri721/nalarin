# Setup Pembayaran Midtrans Snap

Alur pembayaran berlangsung penuh di website: tombol **Bayar Sekarang** membuka Snap popup (QRIS, VA, e-wallet), lalu webhook Midtrans memperbarui status pendaftaran otomatis.

## 1. Jalankan migrasi database
Jalankan `supabase/migrations/0008_payment_gateway.sql` di Supabase SQL Editor setelah migrasi `0006` dan `0007`.

## 2. Daftar & ambil kredensial Midtrans
1. Daftar di https://dashboard.midtrans.com (mulai dari **Sandbox**).
2. Buka **Settings → Access Keys**, ambil:
   - **Server Key** (rahasia, hanya di server)
   - **Client Key** (untuk Snap popup di browser)
3. Jika sudah siap produksi, ambil kredensial dari dashboard **Production** dan verifikasi akun bisnis di Midtrans.

## 3. Isi environment variable (Vercel → Settings → Environment Variables)
| Nama | Nilai | Prefix |
| --- | --- | --- |
| `SUPABASE_URL` | Project URL Supabase | (tidak ada) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key Supabase (rahasia, jangan pakai `VITE_`) | (tidak ada) |
| `MIDTRANS_SERVER_KEY` | Server Key Midtrans | (tidak ada) |
| `MIDTRANS_CLIENT_KEY` | Client Key Midtrans | (tidak ada) |
| `MIDTRANS_IS_PRODUCTION` | `false` untuk sandbox, `true` untuk produksi | (tidak ada) |
| `VITE_MIDTRANS_IS_PRODUCTION` | `false` untuk sandbox, `true` untuk produksi | `VITE_` |

Server & service role key **tidak pernah** dikirim ke browser. Hanya `VITE_MIDTRANS_IS_PRODUCTION` yang dibutuhkannya (untuk indikator mode sandbox di UI).

Untuk development lokal, isi di `.env.local` dengan nama yang sama.

## 4. Pasang Webhook di Midtrans
Di dashboard Midtrans → **Settings → Webhooks**, isi:
- **Payment Notification URL**: `https://<domain-kamu>/api/payment/webhook`

Midtrans mengirim notifikasi ke endpoint ini dengan header `signature_key`; server memverifikasi SHA-512 sebelum mengubah status pembayaran. Status `PAID` otomatis mengubah `registrations.registration_status` menjadi `COMPLETED` dan mengaktifkan enrollment. Admin tidak perlu mengubah status pembayaran manual.

## Endpoint
- `POST /api/payment/create` — body `{ registrationNumber, email }`, mengembalikan `snapToken` + `clientKey`
- `POST /api/payment/webhook` — menerima notifikasi Midtrans

## Catatan keamanan
- Server Key & Service Role Key **tidak pernah** dikirim ke browser (tanpa prefix `VITE_`).
- Nominal tagihan selalu diambil dari `program_price_snapshot` di database, bukan dari request browser.
- Webhook menolak signature tidak valid (403) dan idempoten terhadap notifikasi duplikat.
