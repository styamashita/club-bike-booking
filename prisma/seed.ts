// 部車のデータを登録・更新する（npx prisma db seed で実行）
// - prisma/data/vehicles.json を読み、slug で照合して upsert する（何度実行しても重複しない）
// - 全部の部車をひとつのトランザクションで書く（途中で失敗したら何も変わらない）
// - isActive（予約の停止）と note は Table Editor で管理するので、ここでは触らない
// - vehicles.json にない部車は消さない
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../generated/prisma/client";

config({ path: ".env.local", quiet: true });

// vehicles.json の1台分（null の項目はそのまま空として保存する）
type VehicleJson = {
  slug: string;
  name: string;
  brand?: string | null;
  brandKana?: string | null;
  country?: string | null;
  model?: string | null;
  edition?: string | null;
  category?: string | null;
  color?: string | null;
  year?: string | null;
  price?: string | null;
  ratings?: Prisma.InputJsonValue | null;
  features?: Prisma.InputJsonValue | null;
  summary?: string | null;
  caution?: string | null;
  image?: string | null;
};

// URL に使うので、英小文字・数字・ハイフンだけにする（例：giant-tcr-1）
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function loadVehicles(): VehicleJson[] {
  // prisma db seed はプロジェクトのルートで実行される
  const path = join(process.cwd(), "prisma", "data", "vehicles.json");
  const data = JSON.parse(readFileSync(path, "utf8")) as { vehicles?: unknown };
  if (!Array.isArray(data.vehicles)) {
    throw new Error("vehicles.json に vehicles の配列がありません。");
  }

  // 書き込む前に全部確かめて、1台でもおかしければ何もしない
  const seen = new Set<string>();
  data.vehicles.forEach((vehicle: Partial<VehicleJson>, index) => {
    const label = `vehicles.json の ${index + 1} 台目`;
    if (typeof vehicle.name !== "string" || vehicle.name.trim() === "") {
      throw new Error(`${label}：name がありません。`);
    }
    if (typeof vehicle.slug !== "string" || !SLUG_PATTERN.test(vehicle.slug)) {
      throw new Error(
        `${label}（${vehicle.name}）：slug は英小文字・数字・ハイフンで書いてください。`,
      );
    }
    if (seen.has(vehicle.slug)) {
      throw new Error(`${label}（${vehicle.name}）：slug「${vehicle.slug}」が重複しています。`);
    }
    seen.add(vehicle.slug);
  });

  return data.vehicles as VehicleJson[];
}

// JSON にある項目だけを書く（isActive・note・id・createdAt は含めない）
function toData(vehicle: VehicleJson) {
  return {
    slug: vehicle.slug,
    name: vehicle.name,
    brand: vehicle.brand ?? null,
    brandKana: vehicle.brandKana ?? null,
    country: vehicle.country ?? null,
    model: vehicle.model ?? null,
    edition: vehicle.edition ?? null,
    category: vehicle.category ?? null,
    color: vehicle.color ?? null,
    year: vehicle.year ?? null,
    price: vehicle.price ?? null,
    // JSON 型の列を空にするときは DbNull を使う（JSON の null 値と区別するため）
    ratings: vehicle.ratings ?? Prisma.DbNull,
    features: vehicle.features ?? Prisma.DbNull,
    summary: vehicle.summary ?? null,
    caution: vehicle.caution ?? null,
    image: vehicle.image ?? null,
  };
}

// CLI と同じく Session pooler（5432番）の DIRECT_URL で接続する
const adapter = new PrismaPg({ connectionString: process.env.DIRECT_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const vehicles = loadVehicles();

  await prisma.$transaction(
    vehicles.map((vehicle) => {
      const data = toData(vehicle);
      return prisma.vehicle.upsert({
        where: { slug: vehicle.slug },
        create: data,
        update: data,
      });
    }),
  );

  console.log(`部車 ${vehicles.length} 台を登録・更新しました。`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
