# Itsamuro Portfolio

Website portfolio Alung Mubarok (Itsamuro). React + Vite, hash router,
di-hosting lewat GitHub Pages.

Live: https://amuropanda.github.io/itsamuro/

## Perintah

```cmd
npm install          # sekali saja
npm run dev          # mode kerja (Edit Layout dan Media Manager aktif)
npm run build        # build produksi
npm run preview      # lihat hasil build
npm run lint
npm run check:layout # cek overflow dan error di banyak lebar layar (dev harus aktif)
```

## Struktur penting

- `src/pages` — Home, Portfolio, About, Contact, ProjectGallery
- `src/data/portfolio.js` — daftar perusahaan, kategori, dan sub-kategori
- `public/assets/projects/<path>/cover` dan `/gallery` — gambar proyek
- `src/data/mediaManager.json` — urutan gallery dan link YouTube (diatur lewat Media Manager)
- `src/data/layoutSettings.json` — pengaturan Edit Layout per perangkat
- `src/config/breakpoints.js` — Desktop ≥1025px, Tablet 601–1024px, Mobile ≤600px

## Edit Layout dan Media Manager

Keduanya hanya muncul di `npm run dev`. Perubahan disimpan ke file JSON di
`src/data`, lalu di-commit dan di-push. Setiap Save Edit Layout membuat
backup di `src/data/layout-backups` (tidak ikut Git).

## Publish

GitHub Actions membangun dan men-deploy setiap push ke `main`.
Kerjakan perubahan di branch `feature/visual-edit-layout`, lalu gabungkan ke `main`.

## Backup versi awal

Tag `original-backup-v1` dan branch `backup/original` menyimpan versi
sebelum redesain.