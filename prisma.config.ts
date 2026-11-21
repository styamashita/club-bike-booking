import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma CLI は .env を自動で読まないので、Next.js と同じ .env.local を読み込む
config({ path: ".env.local", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // マイグレーションなど CLI は Session pooler（5432番）の DIRECT_URL を使う。
    // env() は未設定だとエラーになるため process.env を使う
    // （Vercel には DIRECT_URL を置かないので、ビルド時の prisma generate が落ちないように）
    url: process.env.DIRECT_URL,
  },
});
