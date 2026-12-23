# ♠ Capsa Banting Pro — Multiplayer (1–4 Pemain)

Permainan kartu **Capsa Banting (Big Two)** autentik Indonesia yang dapat dimainkan **Solo (1 pemain vs 3 AI)** maupun **Online Multiplayer (1–4 pemain)** via WebRTC P2P (PeerJS), dengan kursi kosong otomatis diisi oleh AI Bot cerdas.

## Fitur Utama
- **Multiplayer Fleksibel (1–4 Pemain)**: Buat ruangan online dengan kode 5 huruf & link undangan (`?room=KODE`). Mulai dengan 1, 2, 3, atau 4 pemain manusia — kursi kosong otomatis diisi AI Bot.
- **Host-Authoritative & Anti-Cheat**: Setiap pemain hanya menerima kartu tangannya sendiri; tampilan meja diputar otomatis sehingga posisi Anda selalu di bawah.
- **Tahan Putus Koneksi**: Jika pemain terputus di tengah ronde, AI Bot otomatis mengambil alih sementara dan pemain bisa menyambung kembali.
- **Aturan Capsa Banting Indonesia Lengkap**:
  - Urutan nilai `3` → `2` dan kembang `♦ < ♣ < ♥ < ♠`
  - Wajib `3♦` pada pembukaan Ronde 1
  - Hierarki 5 kartu: Straight, Flush, Full House, Four of a Kind, Straight Flush
  - **BOM Kartu 2** (+50 chip bonus) & **Dragon / Naga** (menang mutlak 3×)
  - Sistem pengali hukuman bertingkat (1× / 2× / 3× / 4× Babak Belur) + penalti sisa kartu `2`
- **3 Karakter AI**: Pak Budi (Taktis), Siti (Agresif), dan Raka (Card Counter).
- **Quick Emotes, Pelacak Kartu, Saran Taktis, & Efek Suara Web Audio API**.

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

## Build Produksi
```bash
npm run build
```
