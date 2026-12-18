# Swizzle HQ

Ruang kerja persiapan peluncuran Swizzle untuk Jefri dan Dhika.

## Jalankan

Gunakan Node.js 22+. Jalankan `npm ci` dan `npm run dev`. Buka port 3000. Tanpa konfigurasi Supabase, aplikasi membuka demo dengan enam resep dan empat milestone contoh. Demo tersimpan di browser dan terpisah dari workspace bersama. Untuk server produksi, jalankan `npm run build` lalu `npm start`.

## Workspace bersama

1. Untuk Supabase lokal, jalankan `supabase start` dan `supabase db reset` pada database pengembangan baru. Untuk hosted, hubungkan proyek menggunakan `supabase link --project-ref PROJECT_REF` lalu jalankan `supabase db push`.
2. Undang dua akun melalui Supabase Auth dan atur kata sandinya. Nonaktifkan pendaftaran publik di produksi. Tambahkan UUID akun ke `public.members` melalui SQL Editor sebagai admin, menggunakan nama Jefri dan Dhika sebagai `display_name`.
3. Salin `.env.example` ke `.env.local` dan isi URL proyek dan anon/publishable key. Jangan gunakan service-role key di frontend. Jalankan ulang dev server atau build ulang untuk produksi.
4. Masuk sebagai tiap akun dan buat satu referensi bersama. Periksa kedua akun dapat melihatnya setelah memuat ulang. Uji akun ketiga tanpa membership untuk memastikan tabel dan bucket privat menolak akses.

Seed demo dijalankan sekali per browser. Workspace bersama dimulai kosong.

## Pemeriksaan

Jalankan `npm run lint`, `npm run typecheck`, dan `npm run build`. Setelah instalasi baru, jalankan build terlebih dahulu untuk membuat deklarasi tipe Next.js.

## Backlog

- Kalkulator HPP per porsi
- Perbandingan penawaran vendor gerobak
