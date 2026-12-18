# 404 AI (Clean Rebuild)

Dibangun ulang dari awal dengan fokus stabilitas:
- `api/chat.js`: mode JSON langsung (tanpa SSE streaming yang sering terpotong di serverless), validasi body aman, pesan error jelas.
- `public/index.html`: menu `+` (`position: fixed`), status bar error/info terlihat jelas, upload foto/video/file (batas 6MB per lampiran), kamera langsung (foto & rekam video), mic (Web Speech API), multi-sesi `localStorage`, dan PWA installable.

## Cara Deploy
1. Push isi folder ini ke GitHub.
2. Import di Vercel.
3. Set Environment Variable `GEMINI_API_KEY` dari Google AI Studio.
4. Klik Deploy.
