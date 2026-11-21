# 設計上の判断

各項目は「判断／理由」の形で書く。

## 土台づくりとログイン（2026-11-21）

- **Prisma は 7.10.1 に固定（`prisma` / `@prisma/client` / `@prisma/adapter-pg` を完全一致で指定）**／npm の latest タグが 8.0 の RC を指していたため、最新の安定版に固定した。CLI とクライアントのバージョンずれも防げる。
- **テーブル名・列名は snake_case（`@@map` / `@map`）**／Supabase の Table Editor や素の SQL で、引用符なしで扱えるようにするため。
- **id（gen_random_uuid()）と created_at（now()）は DB 側の既定値で作る**／Table Editor から行を追加してもアプリ側の処理なしで正しく動くようにするため。
- **members.auth_user_id から auth.users へ外部キーを張らない（ユニーク制約だけ）**／Prisma は public スキーマだけを管理しており、Supabase が管理する auth スキーマに依存させないため。
- **RLS はポリシーなしで有効化し、初期とは別のマイグレーションにした。`_prisma_migrations` も対象にした**／publishable key は公開されているので、Data API 経由で直接読み書きされないようにするため。アプリはテーブルの所有者（postgres）として Prisma で読み書きするので影響はない。
- **マイグレーションは DB に接続せず `prisma migrate diff --from-empty` で作った**／.env.local がまだない段階でも作れて、適用（`migrate deploy`）は本番と同じ手順で行えるため。
- **DB に接続するユーザーは既定の postgres**／部の規模では専用ユーザーを分ける利点が小さく、設定の手間とミスを減らすため。
- **prisma.config.ts では `env()` ではなく `process.env.DIRECT_URL` を使う**／`env()` は未設定だとエラーになり、DIRECT_URL を置かない Vercel のビルド（prisma generate）が落ちるため。
- **合言葉は SHA-256 にそろえてから `timingSafeEqual` で比べる。CLUB_PASSPHRASE が空なら誰も登録できない**／比較にかかる時間から合言葉を推測されないようにし、設定漏れのときに誰でも登録できてしまう事故を防ぐため。
- **権限チェックは各ページと Server Action の中の `requireMember()` で行い、Proxy は未ログイン時の転送だけにする**／Proxy は matcher の書き方しだいで素通りする可能性があり、本当のチェックはデータに触る直前で行うのが確実なため。
- **ログアウトはリンク（GET）ではなくフォームの POST（Server Action）**／画像タグなどを使って他のサイトから勝手にログアウトさせられないようにするため。
- **create-next-app の既定どおり Cache Components（`cacheComponents: true`）を残し、Cookie を読む部分は `<Suspense>` で囲む**／最新版の既定で、Next.js 公式の with-supabase 例も同じ書き方のため。見出しなどの固定部分が先に表示される。
- **next.config.ts で `agentRules: false` にし、`next dev` が AGENTS.md を自動で作らないようにした**／AI 向けのルールは CLAUDE.md に一本化し、内容が食い違ったりファイルが勝手に増えたりしないようにするため。
- **依存パッケージのインストールスクリプト（npm 11 で既定では止まる）は許可していない**／`@prisma/engines` と `esbuild` のスクリプトを止めたままでも、Prisma CLI・tsx・ビルドが動くことを確認したため。
