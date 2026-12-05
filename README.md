# Sistem Jadual Waktu SMK BALING 2027 — Fasa 1

## Kandungan
- `index.html` — antara muka PWA
- `styles.css` — reka bentuk responsif
- `app.js` — fungsi pengurusan data dan IndexedDB
- `manifest.webmanifest` — metadata pemasangan PWA
- `sw.js` — cache asas untuk mod luar talian
- `assets/icon.svg` — ikon aplikasi

## Fungsi Fasa 1
1. Dashboard data asas.
2. CRUD guru, kelas dan mata pelajaran.
3. Import CSV untuk setiap kategori.
4. Sandaran dan pemulihan data JSON.
5. Tetapan asas sekolah.
6. PWA responsif dan cache luar talian.

## Cara uji
Jalankan melalui pelayan web HTTPS atau localhost. Service worker tidak berfungsi sepenuhnya jika fail dibuka terus menggunakan `file://`.
Untuk GitHub Pages:
1. Muat naik semua fail dan folder projek ke repositori.
2. Aktifkan Settings > Pages > Deploy from a branch.
3. Pilih branch `main` dan folder `/root`.
4. Buka URL Pages menggunakan Chrome/Edge atau Safari.

## Format CSV import

### Guru
`code,name`
```
G01,NAMA GURU PERTAMA
G02,NAMA GURU KEDUA
```

### Kelas
`form,code,name`
```
1,1AH,1 AL-HIKMAH
2,2AH,2 AL-HIKMAH
```

### Mata pelajaran
`code,name,forms,periods`
```
BM,BAHASA MELAYU,"1,2,3,4,5",5
```
Untuk `forms`, jika koma dalam CSV, letakkan nilai dalam tanda petik.

## Penting — skop penyimpanan Fasa 1
Fasa 1 menggunakan IndexedDB dalam pelayar. Data disimpan pada peranti/pelayar yang digunakan dan belum disegerakkan antara guru atau komputer lain. Buat sandaran JSON secara berkala. Sebelum penggunaan rasmi ramai pengguna, Fasa 2 perlu menambah pangkalan data awan, pengesahan pengguna dan kawalan akses.

## Perkara yang belum ditetapkan
- Bilangan slot sehari bagi menengah rendah dan menengah atas.
- Masa mula, masa tamat, tempoh setiap waktu.
- Masa rehat dan perhimpunan.
- Senarai kelas sebenar dan subjek mengikut kelas.
- Guru yang mengajar setiap subjek bagi setiap kelas.


## Keutamaan penjadualan yang ditetapkan
- Bilangan waktu sehari: 15 (tetapan awal yang diminta).
- Strategi pengisian: utamakan slot paling awal; isi slot awal dahulu sebelum slot lewat.
- Peraturan ini akan digunakan oleh enjin penjanaan automatik pada Fasa 3.
- Bilangan 15 waktu sehari perlu disahkan bersama struktur waktu sebenar sekolah sebelum jadual rasmi dijana.
