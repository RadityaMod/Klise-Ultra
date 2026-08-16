# Klise-Ultra

Portal pembayaran KLISE berbasis Node.js dengan integrasi Midtrans Snap, custom kiosk browser, skrip trigger booth, autostart server Windows, dan paket installer pendukung.

Panduan instalasi lengkap tersedia di `PANDUAN_INSTALASI_PC_BARU.txt`.

## Menjalankan server

```powershell
cd klise-midtrans-node
copy .env.example .env
npm install
npm start
```

Buka `http://localhost:8080/` setelah kredensial Midtrans diisi di `.env`.

> Jangan commit file `.env` karena berisi kredensial Midtrans.
