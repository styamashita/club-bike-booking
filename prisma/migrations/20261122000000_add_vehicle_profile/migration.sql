-- 部車の紹介用の列を追加する（prisma/data/vehicles.json の項目に対応）
-- - Table Editor から部車を足しても動くように、追加する列はすべて任意（NULL 可）
-- - 評価（ratings）と特徴（features）は JSON（jsonb）で持つ
-- - slug は詳細ページの URL と seed の照合に使うのでユニークにする（NULL はいくつあってもよい）
-- - 変更前後の schema.prisma の差分（prisma migrate diff --from-schema）から作った。
--   reservations の排他制約・CHECK 制約には触れていない

-- AlterTable
ALTER TABLE "vehicles" ADD COLUMN     "brand" TEXT,
ADD COLUMN     "brand_kana" TEXT,
ADD COLUMN     "category" TEXT,
ADD COLUMN     "caution" TEXT,
ADD COLUMN     "color" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "edition" TEXT,
ADD COLUMN     "features" JSONB,
ADD COLUMN     "image" TEXT,
ADD COLUMN     "model" TEXT,
ADD COLUMN     "price" TEXT,
ADD COLUMN     "ratings" JSONB,
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "summary" TEXT,
ADD COLUMN     "year" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_slug_key" ON "vehicles"("slug");
