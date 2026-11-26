-- Supabase 無料プランの自動一時停止を防ぐためのテーブル keep_alive を追加する。
-- - Vercel の Schedules が1日3回 /api/keep-alive を呼び、id=1 の行の last_seen_at を更新する
-- - 変更前後の schema.prisma の差分（prisma migrate diff --from-schema）から作った。
--   members・vehicles・reservations には触れていない（reservations の排他制約・CHECK 制約もそのまま）
-- - ほかのテーブルと同じく RLS を有効にする（ポリシーなし）。publishable key で直接読み書きされないようにするため

-- CreateTable
CREATE TABLE "keep_alive" (
    "id" INTEGER NOT NULL,
    "last_seen_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "keep_alive_pkey" PRIMARY KEY ("id")
);


-- RLS を有効にする（ポリシーはあえて作らない。アプリはテーブルの所有者として Prisma で読み書きする）
ALTER TABLE "keep_alive" ENABLE ROW LEVEL SECURITY;
