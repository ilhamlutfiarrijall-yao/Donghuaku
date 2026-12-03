# DonghuaKu — Aplikasi Android

Aplikasi (bukan WebView link) dengan tampilan bergaya Donghive: dark UI, navigasi bawah melayang,
Home, Jadwal Rilis, Jelajah, Pustaka, Detail, Pemutar video kustom, Profil.
Semua data (judul, poster, episode, streaming video) **diambil langsung dari server web DonghuaKu** lewat API `/api/*` dan `/stream/*`.
Ikon & logo sama dengan web (kotak emas + huruf 动).

## Cara membuat APK (paling mudah, tanpa install apa pun)
1. Buat repo baru di GitHub, upload **seluruh isi folder ini** (termasuk folder `.github`).
2. Buka tab **Actions → Build APK → Run workflow**.
3. Tunggu ±5–8 menit, lalu unduh artifact **DonghuaKu-apk** → ekstrak → install `app-debug.apk`.

## Atau build sendiri (PC + Android Studio / JDK 17 + Node 20)
```
npm install
npx cap add android
npx @capacitor/assets generate --android --iconBackgroundColor '#f5a524' --splashBackgroundColor '#0b0b0e'
npx cap sync android
cd android && ./gradlew assembleDebug
```
APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## Server
- Default: `https://liyamu.my.id` (dari `WEBSITE_URL` di `.env` web Anda).
- Ganti kapan saja di app: **Profil → Server & Pengaturan** (mendukung http:// dan https://), atau ubah `DEFAULT_SERVER` di `www/js/core.js`.
- Server harus bisa diakses publik dari HP (CORS `/api` sudah aktif di web Anda).

### WAJIB: update server web dulu (login/daftar + MongoDB)
Ekstrak `DonghuaKu-Web-Update.zip` menimpa project web Anda, pastikan `MONGODB_URI` terisi, lalu restart server.
Update ini juga menambah `banner`, `lastUploadedAt`, `lastReleaseDate` di API (hero, label "Baru", Jadwal Rilis).
Tanpa update, app tetap bisa menonton sebagai tamu, tapi Masuk/Daftar akan gagal.

## Akun
Profil → **Masuk / Daftar**. Akun disimpan di MongoDB server dan **sama dengan akun di web** (`/masuk`, `/buat-akun`).
Favorit, riwayat tonton, posisi video, dan cek-in tersinkron otomatis web ↔ app. Login bersifat opsional (tamu tetap bisa nonton).

## Fitur
Hero & Episode Terbaru · Populer · Lanjutkan Nonton (posisi tersimpan per episode) · Jadwal Rilis per hari ·
Akun (daftar/masuk, sinkron web ↔ app) · Pustaka (urut, cari, filter, favorit) · Genre & Acak · Detail (sinopsis, series terkait, daftar episode + progres) ·
Pemutar: kualitas, kecepatan, ±10 dtk (dobel tap), fullscreen landscape, sleep timer, auto-next · Profil, cek-in harian.

Tidak ada di app: komentar, EXP/shop, download offline.
