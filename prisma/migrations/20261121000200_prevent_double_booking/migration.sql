-- 二重予約を DB でも防ぐ。
-- アプリはトランザクションの中で重なりを確認してから作成するが、同時に2件来た場合や
-- Table Editor から直接入力した場合でも重なる予約が入らないよう、DB の制約で最終的に守る。

-- btree_gist：uuid の「=」を GiST インデックス（排他制約）で扱うために必要。
-- Supabase の作法に合わせて extensions スキーマに入れる
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

-- 終了は開始より後でなければならない
ALTER TABLE "reservations"
  ADD CONSTRAINT "reservations_end_after_start" CHECK ("end_at" > "start_at");

-- 同じ部車で [開始, 終了) が重なる予約を禁止する（排他制約）。
-- '[)' は「開始を含み、終了を含まない」区間。10:00 に終わる予約と 10:00 に始まる予約は重ならない
ALTER TABLE "reservations"
  ADD CONSTRAINT "reservations_no_overlap"
  EXCLUDE USING gist ("vehicle_id" WITH =, tstzrange("start_at", "end_at", '[)') WITH &&);
