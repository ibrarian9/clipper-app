# Architecture & Data Flow

## 1. Aturan Wajib Arsitektur
1. **KISS & Modular**: pisahkan tanggung jawab antara template render (`remotion-project/`) dan orkestrasi pipeline (`colab/podcast_clipper.ipynb`). Kontrak komunikasi tunggal di antara keduanya adalah file JSON `props_{clip_id}.json`.
2. **Eksekusi di Disk Lokal VM Colab (`/content/work/`)**: Google Drive di Colab berjalan di atas FUSE yang lambat dan rawan bottleneck/error saat I/O video acak (FFmpeg/Chromium). Semua proses download, transkripsi, crop, dan render dilakukan di `/content/work/`. Hanya hasil final (`.mp4` + `_caption.txt`) yang disalin ke `/content/drive/MyDrive/PodcastClipper/output/`.
3. **Keamanan Kredensial**: `ROUTER9_API_KEY` (dengan fallback `GEMINI_API_KEY`) dibaca melalui `google.colab.userdata.get(...)`. File `cookies.txt` disalin dari Drive ke `/content/work/cookies.txt` sebelum dipakai `yt-dlp` (agar `yt-dlp` tidak menulis balik ke file asli di Drive). Tidak ada rahasia di kode atau Git.
4. **Lock 30 FPS Konstan (CFR)**: video segmen klip dinormalisasi ke tepat 30 FPS konstan (`-r 30 -vsync cfr`) sebelum/saat crop dan komposisi Remotion dikunci pada `fps = 30`. Semua timestamp (detik) dikonversi secara deterministik dengan `Math.round(sec * 30)` sehingga subtitle kinetik tidak mengalami drift.

---

## 2. Alur Data End-to-End

```mermaid
flowchart TD
    A["Input: YouTube URL + Colab Secrets + GDrive cookies.txt"] --> B["1. yt-dlp Download -> /content/work/source.mp4"]
    B --> C["2. WhisperX large-v3 (GPU T4) -> /content/work/transcript_words.json"]
    C --> D["3. 9Router API (Gemini-Web/gemini-2.5-flash via openai SDK + Pydantic) -> /content/work/curated_clips.json"]
    D --> E["4. MediaPipe Auto-Crop (EMA 0.08 + Split-Screen 2 Wajah) + FFmpeg CFR 30fps -> clip_cropped.mp4"]
    E --> F["5. Props Builder (timestamp relatif 0.0 + durasi ffprobe) -> /content/work/props_{clip_id}.json"]
    F --> G["6. Remotion Render (src/index.ts PodcastClip --gl=swangle --concurrency=4) -> {clip_id}.mp4 + _caption.txt"]
    G --> H["7. Copy Final Output -> /content/drive/MyDrive/PodcastClipper/output/<YYYYMMDD>_<video_id>/"]
```

### Ringkasan Tiap Tahap
1. **Bootstrap Colab & Cache (Cell 1 & 2)**:
   - Mount Google Drive dan siapkan direktori kerja lokal VM `/content/work/`.
   - Install FFmpeg, library sistem Headless Chromium, Node.js 22, `yt-dlp[default]`, `mediapipe`, `opencv-python-headless`, `openai`, dan `whisperx`.
   - Clone/pull repository ke `/content/work/repo/` dan tautkan `/content/work/remotion-app` -> `/content/work/repo/remotion-project`.
   - Jika `/content/drive/MyDrive/PodcastClipper/node_modules.tar.gz` tersedia, salin ke `/content/work/` lalu ekstrak ke `/content/work/remotion-app`. Jika belum ada, jalankan `npm install` + `npx remotion browser ensure`, kompres di disk lokal VM, lalu salin ke Drive.
2. **Download (`yt-dlp`) & Transkripsi Word-Level (`WhisperX large-v3`) (Cell 3)**:
   - Unduh video terbaik maks 1080p MP4 ke `/content/work/source.mp4` memakai salinan lokal `/content/work/cookies.txt` (fallback tanpa cookies + peringatan jika belum ada).
   - Jalankan `whisperx` `large-v3` di GPU T4 (`compute_type="float16"`) lalu forced alignment (wav2vec2) untuk mendapatkan timestamp presisi per kata -> `/content/work/transcript_words.json`, lalu bersihkan VRAM GPU (`torch.cuda.empty_cache()`).
3. **Kurasi AI (`9Router API` OpenAI-compatible + Pydantic) (Cell 4)**:
   - Ambil `ROUTER9_API_KEY` (atau fallback `GEMINI_API_KEY`) dari `google.colab.userdata`, lalu panggil endpoint `https://herbalcarebytasya.my.id/v1` menggunakan SDK `openai` dengan model `Gemini-Web/gemini-2.5-flash` dan validasi Pydantic `CurationPlan` (berjenjang `chat.completions.parse` -> `json_object` -> ekstraksi JSON ketat).
   - Output tervalidasi otomatis: hingga `MAX_CLIPS` klip (35–60 detik), `clip_id`, `start`/`end`, `hook_title`, `topic_tag`, `caption_sosmed`, dan 2–4 `cues` (`stat`, `callout`, `bullet`) berjeda minimal 10 detik dan tidak menabrak 3.5 detik awal -> `/content/work/curated_clips.json`.
4. **Auto-Crop & Lock 30 FPS (`MediaPipe` + EMA + Split-Screen + `FFmpeg`) (Cell 5)**:
   - Potong segmen klip & kunci ke **30 FPS CFR** (`-r 30 -vsync cfr`, deteksi otomatis `h264_nvenc` dengan fallback `libx264`).
   - Deteksi wajah memakai MediaPipe (`FaceDetectorAdapter` yang kompatibel dengan `mp.solutions` maupun Tasks API):
     - **1 wajah**: ikuti pembicara dengan EMA smoothing (`alpha = 0.08`) + deadzone kecil.
     - **2 wajah berjauhan (wide shot 2 pembicara)**: mode split-screen atas-bawah (`1080x960` × 2) dengan hysteresis & transisi crossfade halus.
   - Mux video hasil crop + audio asli (30 FPS CFR) ke `/content/work/remotion-app/public/clip_cropped.mp4`.
   - Hitung durasi aktual via `ffprobe` dan susun `/content/work/props_{clip_id}.json` dengan seluruh timestamp `words` dan `cues` dinormalisasi relatif terhadap `0.0` (awal klip) dan dijamin berada dalam durasi klip.
5. **Render Motion Graphic (`Remotion`) & Export ke Google Drive (Cell 5)**:
   - Jalankan render headless di `/content/work/remotion-app`:
     ```bash
     npx remotion render src/index.ts PodcastClip /content/work/{clip_id}.mp4 \
       --props=/content/work/props_{clip_id}.json \
       --gl=swangle \
       --concurrency=4
     ```
   - Tulis `/content/work/{clip_id}_caption.txt`, lalu salin **hanya file final** (`.mp4` + `_caption.txt`) ke `/content/drive/MyDrive/PodcastClipper/output/<YYYYMMDD>_<video_id>/`.

---

## 3. Struktur Direktori

### A. Repository Lokal & GitHub (`podcast-clipper/`)
```text
podcast-clipper/
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   └── TASKS.md
├── remotion-project/
│   ├── package.json
│   ├── remotion.config.ts
│   ├── tsconfig.json
│   ├── public/                 # clip_cropped.mp4 (lokal/runtime, di-ignore Git)
│   └── src/
│       ├── index.ts
│       ├── Root.tsx
│       ├── PodcastClip.tsx
│       ├── types.ts
│       └── components/
│           ├── HookTitle.tsx
│           ├── MotionCard.tsx
│           └── KineticSubtitle.tsx
├── sample/
│   └── dummy_props.json        # Data dummy 6 detik untuk pengujian lokal
├── colab/
│   └── podcast_clipper.ipynb   # Pipeline Colab Pro T4 end-to-end (Fase 2)
├── .gitignore
└── README.md                   # Panduan lengkap (Fase 3)
```

### B. Disk Lokal VM Colab (`/content/work/`)
```text
/content/work/
├── run_meta.json               # Konfigurasi sesi dari Cell 1
├── cookies.txt                 # Salinan sementara dari GDrive (jika ada)
├── repo/                       # Clone/pull repo GitHub
├── remotion-app -> repo/remotion-project   # Symlink app Remotion + node_modules
│   └── public/clip_cropped.mp4 # Video klip aktif 9:16 30fps
├── source.mp4                  # Video asli maks 1080p dari yt-dlp
├── transcript_words.json       # Output WhisperX large-v3 word-level + segments
├── curated_clips.json          # Output kurasi 9Router / Gemini-Web/gemini-2.5-flash (Pydantic)
├── props_clip_0{1..3}.json     # Props Remotion per klip (relatif 0.0s)
├── clip_0{1..3}.mp4            # Hasil render final sebelum disalin ke Drive
└── clip_0{1..3}_caption.txt
```

### C. Google Drive (`/content/drive/MyDrive/PodcastClipper/`)
```text
/content/drive/MyDrive/PodcastClipper/
├── cookies.txt                 # Opsional (disarankan untuk yt-dlp)
├── node_modules.tar.gz         # Cache otomatis node_modules + Headless Shell Remotion
├── assets/                     # Opsional: custom fonts/sfx untuk pengembangan lanjut
└── output/
    └── <YYYYMMDD>_<video_id>/
        ├── clip_01.mp4
        ├── clip_01_caption.txt
        ├── clip_02.mp4
        ├── clip_02_caption.txt
        ├── clip_03.mp4
        └── clip_03_caption.txt
```

---

## 4. Kontrak Data: Skema `clip_props.json`

File `clip_props.json` menjadi jembatan tunggal antara pipeline Python (Colab) dan template React/TypeScript (`remotion-project/`). Video sumber untuk klip aktif selalu diletakkan di `remotion-project/public/clip_cropped.mp4` (dibaca melalui `staticFile("clip_cropped.mp4")`). Semua timestamp (`start`, `end`) wajib **relatif terhadap awal klip (`0.0`)** dan berada dalam rentang `[0, durationInSeconds]`.

### Contoh Valid
```json
{
  "durationInSeconds": 45.2,
  "hookTitle": "Kenapa Otak Lupa 70% Materi dalam 24 Jam?",
  "topicTag": "Neuroscience",
  "words": [
    { "word": "Sebenarnya", "start": 0.12, "end": 0.58 },
    { "word": "forgetting", "start": 0.60, "end": 1.08 },
    { "word": "curve", "start": 1.10, "end": 1.45 }
  ],
  "cues": [
    {
      "type": "stat",
      "start": 4.5,
      "end": 8.0,
      "value": "70%",
      "label": "Materi hilang dalam 24 jam tanpa pengulangan"
    },
    {
      "type": "callout",
      "start": 15.2,
      "end": 19.5,
      "title": "Spaced Repetition",
      "text": "Mengulang informasi dengan jeda waktu makin lebar mengunci memori jangka panjang."
    },
    {
      "type": "bullet",
      "start": 34.0,
      "end": 39.0,
      "title": "Inti Praktis",
      "items": [
        "Review catatan di hari ke-1",
        "Uji ingatan di hari ke-3",
        "Praktik aktif di hari ke-7"
      ]
    }
  ]
}
```

### Definisi Field
| Field | Tipe | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `durationInSeconds` | `number` | Ya | Durasi aktual video hasil crop (dari `ffprobe`), dipakai `calculateMetadata` -> `durationInFrames = Math.round(durationInSeconds * 30)` pada FPS terkunci `30`. |
| `hookTitle` | `string` | Ya | Judul pembuka singkat yang tampil pada `3.2` detik pertama di safe-zone atas. |
| `topicTag` | `string` | Tidak | Label kategori/topik edukasi opsional di atas `hookTitle`. |
| `words` | `WordTiming[]` | Ya | Daftar kata bertimestamp dari WhisperX (`{ word, start, end }`), dikelompokkan 3 kata per baris di `KineticSubtitle`. |
| `cues` | `MotionCue[]` | Ya | Daftar kartu `MotionCard`: `stat` (`value`, `label`), `callout` (`title?`, `text`), atau `bullet` (`title?`, `items: string[]`), masing-masing dengan `start` & `end` (detik). |

> Catatan: Teks caption media sosial tidak dimasukkan ke `clip_props.json` karena tidak dirender di dalam video; pipeline Colab menuliskannya langsung ke `clip_0X_caption.txt`.
