-- 19JutaKerja — seed data. Run after schema.sql in Supabase SQL Editor.
-- 7 sample workers for Panggil Jagoan + 1 business gig.
insert into worker_profiles (id, name, headline, skills, rate, rating, completed, portfolio) values
('w1','Andi','Fotografer & videografer acara', array['Fotografi','Video Editing'], 150000, 4.9, 42, 'Prewedding, event, produk UMKM.'),
('w2','Bima','Desainer grafis, logo & feed', array['Desain Grafis','Branding'], 120000, 4.8, 35, 'Logo, feed Instagram, poster.'),
('w3','Raka','Fotografer OOTD & produk', array['Fotografi','Foto & Konten'], 100000, 4.9, 51, 'OOTD Braga, foto produk, lookbook.'),
('w4','Tia','Admin online & input data', array['Online & Digital','Admin'], 80000, 4.7, 28, 'Input data, kelola marketplace.'),
('w5','Nadia','Antre & titip beli, Jabodetabek', array['Antre & Titip','Titip Beli'], 75000, 4.8, 63, 'Antre tiket, titip oleh-oleh.'),
('w6','Sari','Teman aktivitas & pendamping acara', array['Teman Aktivitas','Nemenin'], 90000, 4.9, 47, 'Pendamping kondangan, teman jalan.'),
('w7','Dodi','Tukang serabutan & bantu pindahan', array['Fisik','Bantu Harian'], 100000, 4.6, 31, 'Pindahan, rakit furnitur, bersih-bersih.')
on conflict (id) do nothing;
insert into gigs (id, title, category, budget, city, location_type, gig_type, spots, filled, deadline, description, is_business, business_name, created_at) values
('g1','Antrein tiket konser di GBK, aku lagi di kantor','Antre & Titip',150000,'Jakarta / Senayan','Di lokasi','Single',1,0,'2026-12-20','Antre dari jam 8 pagi, tiket sudah dibayar online.',false,null,'2026-12-08'),
('g2','Temenin makan sate di Blok M, traktiran aku','Teman Aktivitas',100000,'Jakarta / Blok M','Di lokasi','Single',1,0,'2026-12-15','Temenin makan siang, ngobrol santai.',false,null,'2026-12-08'),
('g3','Rapiin feed Instagram jualan batik aku','Online & Digital',250000,'Remote','Remote','Single',1,0,'2026-12-18','9 grid rapi, tone warna batik.',false,null,'2026-12-07'),
('g4','Fotoin outfit buat konten OOTD di Braga','Foto & Konten',75000,'Bandung / Braga','Di lokasi','Single',1,0,'2026-12-14','Foto OOTD 20 shot, edit ringan.',false,null,'2026-12-07'),
('g5','Bantu cari kucing hilang di sekitar Tembalang','Hewan & Tumbuhan',200000,'Semarang / Tembalang','Di lokasi','Single',1,0,'2026-12-16','Kucing oren, kalung merah.',false,null,'2026-12-06'),
('g6','Dicari Staff Harian Kitchen — Dapur Nusantara, 10 spot','Fisik',75000,'Jakarta','Di lokasi','Multi Spot',10,3,'2026-12-22','Staff harian kitchen, shift 8 jam, makan siang ditanggung.',true,'Dapur Nusantara','2026-12-08')
on conflict (id) do nothing;
insert into business_gigs (id, business_name, total_spots, total_budget) values
('g6','Dapur Nusantara',10,750000)
on conflict (id) do nothing;
