# Product Requirements Document (PRD)

## 1. Ringkasan Produk
**YouTube Educational Podcast Clipper + Motion Graphic** adalah pipeline otomatis untuk mengubah video podcast edukasi YouTube berdurasi panjang menjadi **3 klip vertikal (9:16)** siap unggah (YouTube Shorts, Instagram Reels, TikTok) yang dilengkapi:
- Auto-crop wajah pembicara secara halus (EMA smoothing).
- Subtitle kinetik word-level yang sinkron 100% di 30 FPS konstan.
- Motion graphic edukasi (judul hook pembuka + kartu callout konsep/statistik/inti materi + SFX ringan).
- Teks caption siap pakai per klip.

---

## 2. Pembagian Lingkungan
| Lingkungan | Peran |
| :--- | :--- |
| **Laptop Lokal + GitHub** | Pengembangan & preview template Remotion (React/TypeScript) serta penyimpanan source code dan notebook `.ipynb`. |
| **Google Colab Pro (GPU T4)** | Mesin eksekusi pipeline end-to-end (download -> transkripsi -> kurasi AI -> auto-crop -> render Remotion). |
| **Google Drive 5TB** (`/content/drive/MyDrive/PodcastClipper/`) | Penyimpanan permanen untuk `cookies.txt`, cache `node_modules.tar.gz`, aset SFX/font, dan folder `output/`. |

---

## 3. Input & Output MVP

### Input
1. **URL YouTube** satu episode podcast edukasi.
2. **Konfigurasi opsional di notebook**: bahasa transkripsi (default auto/ID), target jumlah klip (default `3`), rentang durasi klip (default `35–60` detik).
3. **Kredensial & Aset Eksternal** (tidak pernah di-commit):
   - `ROUTER9_API_KEY` (atau fallback `GEMINI_API_KEY`) melalui **Colab Secrets**.
   - `cookies.txt` di `/content/drive/MyDrive/PodcastClipper/cookies.txt`.
   - Aset font & SFX di `/content/drive/MyDrive/PodcastClipper/assets/`.

### Output (per eksekusi)
Disimpan di `/content/drive/MyDrive/PodcastClipper/output/<video_id>_<YYYYMMDD>/`:
- **3 Video Klip Final** (`clip_01.mp4`, `clip_02.mp4`, `clip_03.mp4`):
  - Rasio & Resolusi: **9:16 — `1080x1920`**
  - Frame Rate: **30 FPS konstan (CFR)**
  - Codec: H.264 (video) + AAC (audio)
  - Visual: Auto-crop pembicara aktif, hook title 2–3 detik awal, subtitle kinetik sinkron kata-per-kata, dan motion graphic callout edukasi.
- **3 File Caption** (`clip_01_caption.txt`, `clip_02_caption.txt`, `clip_03_caption.txt`):
  - Berisi hook teks, ringkasan singkat isi klip, CTA, dan hashtag relevan.

---

## 4. Ruang Lingkup MVP

### In-Scope
- Download video YouTube via `yt-dlp` menggunakan `cookies.txt`.
- Transkripsi & forced alignment word-level menggunakan `WhisperX large-v3`.
- Kurasi 3 momen edukasi paling menarik + ekstraksi data callout & caption melalui `9Router API` (`Gemini-Web/gemini-2.5-flash`, OpenAI-compatible) dengan schema Pydantic.
- Auto-crop 9:16 berbasis `MediaPipe` dengan EMA smoothing dan penguncian 30 FPS konstan.
- Template Remotion modular (React/TS) dengan preview lokal menggunakan dummy data.
- Render headless di Colab menggunakan Remotion (`--gl=swangle`) dan caching `node_modules.tar.gz` di Drive.
- Penyalinan hanya file hasil akhir ke Google Drive.

### Out-of-Scope (MVP)
- Web app, REST API, database, atau antrean job server.
- Auto-upload / penjadwalan langsung ke YouTube, TikTok, atau Instagram.
- Layout multi-speaker split-screen dinamis (MVP fokus mengikuti wajah pembicara dominan).
- Pembuatan B-roll video generatif atau pemrosesan batch playlist.

---

## 5. Aturan Wajib Sistem
1. **KISS & Modular**: komponen tipis, jelas tanggung jawabnya, tanpa over-engineering.
2. **Isolasi Disk Colab**: seluruh download, crop, dan render wajib berjalan di `/content/work/` (disk lokal VM), bukan langsung di FUSE `/content/drive/`.
3. **Zero Hardcoded Secrets**: API key hanya dari Colab Secrets; cookies hanya dibaca dari path Google Drive.
4. **Kunci 30 FPS Konstan**: video hasil crop dan komposisi Remotion wajib 30 FPS CFR agar subtitle kinetik tidak drift.

---

## 6. Kriteria Selesai (Definition of Done)
- [ ] Template Remotion dapat di-preview di laptop lokal dengan dummy video + dummy `clip_props.json` tanpa error.
- [ ] Notebook Colab berjalan end-to-end dari 1 URL YouTube hingga menghasilkan 3 `.mp4` + 3 `_caption.txt` di Google Drive `output/`.
- [ ] Pemeriksaan `ffprobe` memastikan setiap output beresolusi `1080x1920` dengan frame rate konstan `30/1` (30 FPS).
- [ ] Subtitle kinetik dan motion graphic callout sinkron dengan ucapan dari detik pertama hingga akhir klip.
- [ ] Pergerakan crop kamera halus mengikuti pembicara tanpa jitter berlebih.
- [ ] Repository GitHub bersih dari `node_modules/`, file `.mp4`, `cookies.txt`, dan kredensial apa pun.
