# Sistem Jadual Waktu SMK Baling 2027 — Fasa 2

## Keputusan akses
- Log masuk Google (Gmail atau DELIMa).
- Akaun baharu bermula dengan status `pending`.
- Pentadbir meluluskan akaun dan menetapkan peranan.
- Guru yang diluluskan boleh membaca data sekolah.
- Hanya pentadbir boleh menambah, mengubah atau memadam data induk dalam konfigurasi keselamatan awal ini.

## Seni bina
- Firebase Authentication: identiti akaun Google.
- Cloud Firestore: pangkalan data berpusat.
- `users/{uid}`: profil, status kelulusan dan peranan.
- `schoolData/main/teachers/{id}`, `classes/{id}`, `subjects/{id}`, `settings/{id}`: data sekolah.

## Langkah konfigurasi Firebase
1. Buka https://console.firebase.google.com/ dan cipta projek baharu bernama `smk-baling-jadual-waktu-2027`.
2. Tambah aplikasi Web dan salin konfigurasi Firebase.
3. Dalam Authentication > Sign-in method, aktifkan Google.
4. Dalam Authentication > Settings > Authorized domains, tambah domain GitHub Pages yang akan digunakan.
5. Cipta pangkalan data Cloud Firestore. Pilih lokasi rantau yang sesuai dan kekalkan pilihan lokasi selepas projek dicipta.
6. Terbitkan kandungan `firestore.rules` ini melalui Firestore > Rules.
7. Fail `firebase/firebase-config.js` telah diisi berdasarkan konfigurasi Web App yang diberikan. Semak nilainya di Firebase Console jika konfigurasi projek berubah.
8. Deploy aplikasi melalui HTTPS (contohnya GitHub Pages).

## Menetapkan pentadbir pertama (wajib)
1. Log masuk sekali melalui aplikasi menggunakan akaun Google yang akan menjadi pentadbir.
2. Di Firebase Console > Authentication > Users, salin UID akaun tersebut.
3. Di Firestore > Data, cipta dokumen koleksi `users` dengan Document ID = UID tadi.
4. Isi medan:
   - `uid` (string) = UID
   - `email` (string) = e-mel pentadbir
   - `displayName` (string) = nama pentadbir
   - `role` (string) = `admin`
   - `status` (string) = `approved`
5. Selepas itu akaun tersebut mempunyai kuasa pentadbir berdasarkan Firestore Rules.

## Kelulusan guru
Setiap guru log masuk menggunakan Google. Profil baharu perlu direkodkan sebagai `pending`. Pentadbir menyemak e-mel dan UID sebelum meluluskan dengan `status = approved` dan `role = teacher`. Jangan meluluskan akaun yang tidak dapat disahkan sebagai guru sekolah.

## Struktur fail
- `firebase/firebase-client.js`: fungsi asas Authentication dan Firestore.
- `firebase/firebase-config.js.example`: templat konfigurasi, bukan konfigurasi sebenar.
- `firebase/firestore.rules`: kawalan keselamatan pelayan.
- `FASA2-PANDUAN-FIREBASE.md`: panduan konfigurasi.

## Status pembangunan dan batasan
Ini ialah pakej asas integrasi backend Fasa 2. Ia belum bersambung ke projek Firebase sebenar kerana konfigurasi projek sekolah belum diberikan. Modul Firebase ini juga belum disambungkan sepenuhnya kepada skrin pengurusan sedia ada; aplikasi Fasa 1 masih menggunakan IndexedDB setempat sehingga integrasi UI dan migrasi data disiapkan. Jangan gunakan sebagai sistem multi-pengguna rasmi sebelum konfigurasi, integrasi, ujian akaun guru dan ujian Firestore Rules selesai.

## Amalan keselamatan
- Jangan kongsi kata laluan atau fail konfigurasi peribadi.
- `apiKey` Firebase untuk aplikasi web bukan kata laluan, tetapi Firestore Rules tetap wajib ketat.
- Jangan ubah Rules kepada `allow read, write: if true`.
- Semak senarai pengguna yang diluluskan secara berkala.


## Integrasi aplikasi web — kemas kini ini
1. Muat naik dan gantikan `index.html`, `app.js`, `sw.js`, dan `firebase/firebase-client.js` dalam repositori GitHub.
2. Pastikan `firebase/firebase-config.js` wujud dengan konfigurasi Web App sebenar daripada Firebase Console.
3. Pastikan `firebase/firebase-config.js` menggunakan `projectId: "smk-baling-jadual-waktu"`.
4. GitHub Pages akan deploy semula selepas commit.

## Aliran akaun pertama
1. Buka laman GitHub Pages dan klik "Teruskan dengan Google".
2. Log masuk menggunakan akaun Google pentadbir yang dipilih.
3. Aplikasi akan mencipta profil `pending`. Dapatkan UID akaun itu di Firebase Console > Authentication > Users.
4. Firestore > Data: cipta/kemas kini dokumen `users/{UID}` dan tetapkan `uid` (string), `email` (string), `displayName` (string), `role` = `admin` (string), `status` = `approved` (string). Pastikan document ID sama dengan UID.
5. Log keluar dan log masuk semula. Akaun itu akan mendapat paparan pentadbir.

## Aliran guru
- Guru log masuk Google. Profil baharu disimpan sebagai `pending`.
- Pentadbir membuka menu "Kelulusan pengguna" dalam aplikasi untuk meluluskan permohonan.
- Guru diluluskan boleh membaca rekod. Hanya pentadbir boleh mengubah data induk.

## Nota penting
- Aplikasi menggunakan Firestore sebagai sumber data untuk versi integrasi ini; ia tidak lagi membaca IndexedDB lama.
- Rekod setempat daripada Fasa 1 tidak dipindahkan secara automatik. Eksport sandaran lama boleh digunakan sebagai rujukan; fungsi pemulihan Firestore perlu dilakukan oleh pentadbir selepas akaun pentadbir aktif.
- Uji menggunakan akaun pentadbir dan satu akaun guru ujian sebelum penggunaan sebenar.
- Untuk PWA, selepas deploy baharu, lakukan hard refresh (Ctrl+Shift+R) atau tutup/buka semula aplikasi jika paparan lama masih dicache.
