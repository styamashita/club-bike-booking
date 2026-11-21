// 部車の初期データを入れる（npx prisma db seed で実行）
// 部車が1台もないときだけ、仮の部車を2台入れる。名前はあとで Table Editor で直してよい
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

config({ path: ".env.local", quiet: true });

// CLI と同じく Session pooler（5432番）の DIRECT_URL で接続する
const adapter = new PrismaPg({ connectionString: process.env.DIRECT_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const count = await prisma.vehicle.count();
  if (count > 0) {
    console.log(`部車はすでに ${count} 台あるので、何もしません。`);
    return;
  }

  await prisma.vehicle.createMany({
    data: [{ name: "部車A（仮）" }, { name: "部車B（仮）" }],
  });
  console.log("仮の部車を2台登録しました。");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
