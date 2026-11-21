-- すべてのテーブルで RLS（行レベルセキュリティ）を有効にする。ポリシーはあえて作らない。
-- 理由：Supabase の publishable key は公開されているため、Data API 経由で
--       anon / authenticated ロールにテーブルを直接読み書きされないようにする。
--       アプリは Prisma（postgres ユーザー。テーブルの所有者なので RLS の対象外）で読み書きするので影響はない。
-- _prisma_migrations（マイグレーション履歴）も public スキーマにあるので同じく有効にする。

ALTER TABLE "members" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "vehicles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reservations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
