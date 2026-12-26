# Implementation Tasks

## Tahap 0 — Perencanaan & Struktur Proyek
- [x] Buat struktur folder proyek (`docs/`, `remotion-project/`, `sample/`, `colab/`).
- [x] Tulis `docs/PRD.md`, `docs/ARCHITECTURE.md`, dan `docs/TASKS.md`.
- [x] Buat `.gitignore` (abaikan `node_modules/`, `*.mp4`, `cookies.txt`, dan file sementara).
- [x] Review & konfirmasi pengguna sebelum masuk ke Fase 1.

---

## Fase 1 — Template Remotion + Dummy Preview (Lokal)
- [x] Inisialisasi proyek Remotion v4 (`remotion-project/`: `package.json`, `remotion.config.ts` dengan format `jpeg` + `overwriteOutput: true`, `tsconfig.json`, `src/index.ts`).
- [x] Implementasikan `src/Root.tsx` dengan Composition `id="PodcastClip"` (`1080x1920`, `fps = 30`) dan `calculateMetadata` untuk menghitung `durationInFrames` dinamis dari `props.durationInSeconds`.
- [x] Bangun komposisi utama `src/PodcastClip.tsx` dengan 4 layer modular:
  - Layer 1: `<OffthreadVideo src={staticFile("clip_cropped.mp4")} />` + subtle bottom readability gradient.
  - Layer 2: `HookTitle` banner modern di 3.2 detik pertama dengan animasi spring.
  - Layer 3: Komponen `MotionCard` modular membaca array `cues` dengan 3 tipe visual (`stat`, `callout`, `bullet` berurutan).
  - Layer 4: `KineticSubtitle` (chunk 3 kata per baris di area aman bawah, kata aktif membesar dengan spring & aksen kuning, kata lainnya putih dengan stroke/shadow tegas).
- [x] Buat `sample/dummy_props.json` (data dummy 6 detik: `words` + 2 `cues`) dan generate video dummy 6 detik `1080x1920` 30 FPS CFR ke `remotion-project/public/clip_cropped.mp4` via FFmpeg.
- [x] Verifikasi lokal: `npm install`, `npx tsc --noEmit`, uji render still frame (`test_frame_stat.jpg`, `test_frame_bullet.jpg`), serta uji render penuh `out/test_dummy.mp4` (`--gl=swangle`) + `ffprobe` (`1080x1920`, `30/1` FPS, 180 frame).

---

## Fase 2 — Pipeline End-to-End Google Colab (`colab/podcast_clipper.ipynb`)
- [x] Buat `colab/podcast_clipper.ipynb` (valid JSON nbformat v4 & 100% pure Python tervalidasi `ast.parse`) dengan 5 sel kode terstruktur:
  - **Cell 1 (Konfigurasi & Mount Drive)**: Form `#@param` (`YOUTUBE_URL`, `REPO_URL`, `DRIVE_BASE_DIR`, `MAX_CLIPS`, `LANGUAGE`), mount Google Drive, dan persiapan disk lokal VM `/content/work/`.
  - **Cell 2 (Setup Environment & Cache Node Modules)**: Install FFmpeg + library Headless Chromium, Node.js 20, `yt-dlp`, `mediapipe`, `opencv-python-headless`, `google-genai`, `whisperx`; clone/`git pull` repo ke `/content/work/remotion-app`; restore atau bangun cache `node_modules.tar.gz` (termasuk `npx remotion browser ensure`) di `DRIVE_BASE_DIR`.
  - **Cell 3 (Download & Transkripsi WhisperX)**: Download maks 1080p `.mp4` ke `/content/work/source.mp4` dengan salinan lokal `cookies.txt` (fallback tanpa cookies + peringatan jelas), jalankan `WhisperX large-v3` (`float16`, CUDA) + forced alignment per kata -> `/content/work/transcript_words.json`, lalu bersihkan VRAM GPU (`torch.cuda.empty_cache()`).
  - **Cell 4 (Kurasi Klip & Skenario Motion Graphic via Gemini API)**: Ambil `GEMINI_API_KEY` dari `google.colab.userdata`, kirim transkrip segmen ke `gemini-2.5-flash` dengan Pydantic `response_schema` ketat (klip 35–60 detik, `clip_id`, `start`, `end`, `hook_title`, `topic_tag`, `caption_sosmed`, dan 2–4 `cues` `stat`/`callout`/`bullet` berjeda ≥10s & tidak menabrak 3.5s awal), dan tampilkan ringkasan review sebelum render.
  - **Cell 5 (Auto-Crop MediaPipe + Batch Render Remotion + Export Drive 5TB)**: Potong segmen & kunci 30 FPS CFR (`h264_nvenc` otomatis, fallback `libx264`), auto-crop 16:9 -> 9:16 (`1080x1920`) dengan MediaPipe (1 wajah EMA `alpha=0.08`, 2 wajah berjauhan mode split-screen atas-bawah halus), mux audio asli ke `/content/work/remotion-app/public/clip_cropped.mp4`, normalisasi kata & cues relatif `0.0` cocok 100% dengan `PodcastClipProps` -> `/content/work/props_{clip_id}.json`, render `npx remotion render src/index.ts PodcastClip ... --gl=swangle --concurrency=4`, dan salin hasil akhir `.mp4` + `_caption.txt` ke `{DRIVE_BASE_DIR}/output/{tanggal}_{video_id}/`.
- [x] Validasi lokal: `json.loads()` `.ipynb`, `ast.parse()` + `compile()` seluruh 5 sel kode, unit test `build_clip_props()` terhadap `PodcastClipProps`, dan uji render still frame `callout` lewat `npx remotion still src/index.ts PodcastClip`.

---

## Fase 3 — Validasi End-to-End & README
- [x] Audit konsistensi `remotion-project/src/PodcastClip.tsx` (`types.ts`, `Root.tsx`, `MotionCard.tsx`) vs `colab/podcast_clipper.ipynb`: nama field JSON (`durationInSeconds`, `hookTitle`, `topicTag`, `words`, `cues`), tipe cue (`stat`/`callout`/`bullet`), kunci 30 FPS CFR, resolusi `1080x1920`, path `public/clip_cropped.mp4`, dan jeda aman Hook 3.2s vs ≥3.5s.
- [x] Audit keamanan & kebersihan repo lewat `git status` (tidak ada secrets, `cookies.txt`, `node_modules/`, atau file `.mp4` yang ter-track Git).
- [x] Tulis `README.md` ringkas (preview lokal `npx remotion studio`, push GitHub & buka di Colab Pro, setup `GEMINI_API_KEY` & `cookies.txt` Drive, serta alur produksi harian).
- [ ] Uji coba langsung di Google Colab Pro (GPU T4) oleh pengguna memakai 1 URL podcast edukasi YouTube asli dan validasi output akhir di Google Drive.
