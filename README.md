# YouTube Educational Podcast Clipper + Motion Graphic

Pipeline otomatis untuk mengubah video podcast edukasi YouTube panjang menjadi klip vertikal **9:16 (`1080x1920`, 30 FPS konstan)** dengan auto-crop wajah (EMA smoothing + split-screen 2 pembicara), subtitle kinetik sinkron kata-per-kata, kartu motion graphic edukasi (`stat`, `callout`, `bullet`), dan caption siap unggah.

## Arsitektur Ringkas
- **Laptop Lokal + GitHub**: pengembangan & preview template Remotion (`remotion-project/`) serta penyimpanan notebook (`colab/podcast_clipper.ipynb`).
- **Google Colab Pro (GPU T4)**: eksekusi pipeline end-to-end (`yt-dlp` → `WhisperX large-v3` → `9Router API / Gemini-Web/gemini-2.5-flash` → `MediaPipe` auto-crop → `Remotion --gl=swangle`) sepenuhnya di disk lokal VM `/content/work/`.
- **Google Drive (`/content/drive/MyDrive/PodcastClipper/`)**: penyimpanan permanen `cookies.txt`, cache `node_modules.tar.gz`, dan folder `output/`.

Dokumentasi detail: [docs/PRD.md](docs/PRD.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/TASKS.md](docs/TASKS.md).

---

## 1. Preview Lokal di Laptop (Remotion Studio)

Prasyarat: **Node.js 20+** dan **FFmpeg**.

```bash
cd remotion-project
npm install
```

Jika `remotion-project/public/clip_cropped.mp4` belum ada (file `.mp4` di-ignore Git), buat video dummy 6 detik `1080x1920` 30 FPS:

```bash
mkdir -p public
ffmpeg -y -f lavfi -i "color=c=0x162238:s=1080x1920:r=30:d=6" \
  -f lavfi -i "sine=frequency=440:sample_rate=44100:duration=6" \
  -af "volume=0.05" -c:v libx264 -pix_fmt yuv420p -r 30 -vsync cfr \
  -c:a aac -b:a 128k -shortest public/clip_cropped.mp4
```

Buka preview interaktif Remotion Studio:

```bash
npx remotion studio
```

Opsional — cek tipe & uji render CLI dengan data dummy:

```bash
npx tsc --noEmit
npx remotion render src/index.ts PodcastClip out/test_dummy.mp4 \
  --props=../sample/dummy_props.json --gl=swangle
```

---

## 2. Push ke GitHub & Buka di Google Colab Pro

1. Pastikan status repo bersih (`node_modules/`, `*.mp4`, `cookies.txt`, `remotion-project/out/` otomatis diabaikan oleh `.gitignore`), lalu push ke GitHub:
   ```bash
   git add .
   git commit -m "Initial podcast clipper template and Colab pipeline"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/<REPO>.git
   git push -u origin main
   ```
2. Buka [Google Colab](https://colab.research.google.com/):
   - Pilih **File → Open notebook → GitHub**, masukkan URL repo Anda, lalu buka `colab/podcast_clipper.ipynb` (atau unggah file `.ipynb` secara manual via tab **Upload**).
3. Aktifkan GPU T4: **Runtime → Change runtime type → Hardware accelerator: `T4 GPU` → Save**.

---

## 3. Setup Kredensial & Google Drive (Sekali Saja)

1. **`ROUTER9_API_KEY` di Colab Secrets** *(wajib)*:
   - Klik ikon kunci (**Secrets**) di sidebar kiri Google Colab.
   - Tambahkan secret baru bernama `ROUTER9_API_KEY` berisi API key dari dashboard 9Router Anda (`https://herbalcarebytasya.my.id/`). *(Nama lama `GEMINI_API_KEY` juga tetap didukung sebagai fallback.)*
   - Aktifkan toggle **Notebook access** untuk notebook ini.
2. **`cookies.txt` di Google Drive** *(wajib/sangat disarankan karena IP Colab sering diblokir YouTube tanpa cookies)*:
   - Cara export resmi agar cookies tidak cepat kadaluarsa (wiki `yt-dlp`):
     1. Buka jendela **Incognito/Private** baru → login ke YouTube.
     2. Di tab yang sama, buka `https://www.youtube.com/robots.txt` (pastikan hanya ada 1 tab ini).
     3. Export cookies `youtube.com` format Netscape (`cookies.txt`) via ekstensi browser (mis. *Get cookies.txt LOCALLY*), lalu **tutup jendela Incognito**.
   - Unggah ke Google Drive di lokasi:
     ```text
     /content/drive/MyDrive/PodcastClipper/cookies.txt
     ```
   - *Alternatif fallback*: Anda juga bisa mengisi `YOUTUBE_URL` dengan path file `.mp4` yang sudah diunggah ke Google Drive (mis. `/content/drive/MyDrive/PodcastClipper/podcast.mp4`).
3. **Cache `node_modules.tar.gz`** *(otomatis)*:
   - Pada eksekusi pertama, Cell 2 otomatis memasang paket + Chrome Headless Shell lalu menyimpan arsip `/content/drive/MyDrive/PodcastClipper/node_modules.tar.gz`. Sesi berikutnya langsung mengekstrak cache ini dalam hitungan detik.

---

## 4. Produksi Harian (Ganti URL → Run All)

1. Buka `colab/podcast_clipper.ipynb` di Google Colab Pro (`T4 GPU`).
2. Pada form **Cell 1**:
   - Isi `YOUTUBE_URL` dengan link episode podcast target.
   - Pastikan `REPO_URL` menunjuk ke repo GitHub Anda (cukup diatur sekali lalu simpan notebook).
   - Atur `MAX_CLIPS` (default `3`), `LANGUAGE` (default `id`), `API_BASE_URL` (default `https://herbalcarebytasya.my.id/v1`), dan `LLM_MODEL` (default `Gemini-Web/gemini-2.5-flash`).
3. Jalankan **Runtime → Run all** *(atau jalankan Cell 1–4 terlebih dahulu untuk meninjau hasil kurasi AI, lalu lanjut jalankan Cell 5)*.
4. Ambil hasil akhir di Google Drive:
   ```text
   /content/drive/MyDrive/PodcastClipper/output/<YYYYMMDD>_<video_id>/
   ├── clip_01.mp4
   ├── clip_01_caption.txt
   ├── clip_02.mp4
   ├── clip_02_caption.txt
   ├── clip_03.mp4
   └── clip_03_caption.txt
   ```
