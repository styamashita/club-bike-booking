# 部車予約（サイクリング部）

> 採用ご担当の方へ：前半に、このプロジェクトの概要・画面・構成・工夫した点・開発の進め方をまとめています。後半は、運用と開発のための説明です。

## 概要

- サイクリング部（部員51人）の共有自転車10台を、部員がスマホから予約する Web アプリです。
- ゴールは「誰が・いつ・どの部車を使うかが一目でわかり、二重予約が起きない」ことです。
- 2026年11月22日に公開し、部で運用しています。
- 費用は0円です（Vercel の Hobby プランと Supabase の Free プランの無料枠。独自ドメインは使っていません）。

## 画面

スマホの幅で撮った画面です。部員の名前や予約は見本のデータです（実在の部員の情報は写していません）。

<table>
  <tr>
    <td align="center" valign="top"><img src="docs/images/top.png" width="180" alt="予約一覧の画面"><br>予約一覧<br><sub>これからの予約と利用中の予約</sub></td>
    <td align="center" valign="top"><img src="docs/images/new-reservation.png" width="180" alt="予約作成の画面"><br>予約作成<br><sub>部車を写真で選ぶ</sub></td>
    <td align="center" valign="top"><img src="docs/images/calendar.png" width="180" alt="空き状況の画面"><br>空き状況<br><sub>部車×7日間の表。自分の予約は緑</sub></td>
    <td align="center" valign="top"><img src="docs/images/vehicle-detail.png" width="180" alt="部車の詳細の画面"><br>部車の詳細<br><sub>写真・評価・特徴から予約へ</sub></td>
  </tr>
</table>

## 構成

```mermaid
flowchart LR
  browser["ブラウザ（スマホ）"] -->|HTTPS| app["Next.js<br/>Vercel・東京リージョン"]
  app -->|Prisma| db[("Supabase Postgres<br/>RLS 有効・Data API 無効")]
  app -->|"@supabase/ssr"| auth["Supabase Auth"]
  auth -->|OAuth| google["Google ログイン"]
  schedules["Vercel Schedules<br/>1日3回"] -->|"GET /api/keep-alive"| app
```

- 画面の表示と、データの読み書き・権限チェックは、すべて Next.js のサーバー側（Server Components・Server Actions）で行います。
- データベースの読み書きは Prisma だけで行い、Supabase のライブラリ（`@supabase/ssr`）はログインにだけ使います。

## 工夫した点

### 二重予約を DB の排他制約で防ぐ

同じ部車で時間が重なる予約を、Postgres の排他制約（btree_gist の `EXCLUDE USING gist`）で禁止しています。予約の区間は `[開始, 終了)` なので、10:00 に返す予約と 10:00 に借りる予約は両立します。同時に2件届いても、後の方は DB が必ず弾きます。アプリ側でもトランザクションの中で重なりを確かめ、どの予約と重なっているかをわかりやすく伝えます。

### Data API を切り、RLS をかける

Supabase の公開用の鍵（publishable key）はブラウザに渡るため、Data API を無効にし、全テーブルで RLS をポリシーなしで有効にしています。テーブルを読み書きできるのはサーバー側の Prisma だけです。

### 権限をデータに触る直前で確かめる

ログインと部員登録の確認は、Proxy（Middleware）に任せず、各ページと Server Action の最初で毎回行います（`requireMember()`。トークンは `getClaims()` で検証）。予約のキャンセルは、削除の条件に「本人の予約」と「まだ終わっていない」を入れた1つの SQL で行うので、他人の予約や終わった予約は消せません。

### keep-alive で Supabase の一時停止を防ぐ

Supabase の無料プランは、利用が少ないと1週間ほどで一時停止します。そこで Vercel Schedules が1日3回（日本時間 0・8・16時）、`CRON_SECRET` を付けて `/api/keep-alive` を呼び、専用テーブルの1行を更新しています。

それぞれの判断と理由は [docs/decisions.md](docs/decisions.md) にまとめています。

## 開発の進め方

- このアプリは、AI のコーディングエージェント **Claude Code** と一緒に作りました。
- **自分が行ったこと**：要件を決めること、設計の判断、外部サービス（Supabase・Google Cloud・Vercel）の設定、動作の確認。
- **Claude Code が行ったこと**：コードを書くこと。
- [CLAUDE.md](CLAUDE.md) は、Claude Code への指示書です。技術構成・作る機能と作らない機能・必ず守るルール（権限チェック、二重予約の防止、秘密情報の扱いなど）・デザインの決まりを書いています。
- 依頼ごとに「計画を見せてから実装 → lint と build → スマホ幅で画面を確認 → コミット」の順で進め、設計の判断は [docs/decisions.md](docs/decisions.md) に「判断／理由」の形で残しました。

---

## 運用・開発のための説明

ここから下は、部での運用と開発のための説明です。

サイクリング部（部員約50人）の部車を、部員がスマホから予約する Web アプリです。
「誰が・いつ・どの部車を使うかが一目でわかり、二重予約が起きない」ことをゴールにしています。

## 主な機能

- Google ログイン／ログアウト
- 初回だけの部員登録（表示名と部の合言葉。合言葉はサーバー側で照合）
- 予約一覧（トップページ）：これからの予約と利用中の予約を日付順に表示（部車・期間・予約者・メモ）
- 予約の作成と、自分の予約のキャンセル（終わった予約はキャンセルできない）
- 空き状況（`/calendar`）：縦に部車、横に今日から7日間の週の表で、予約を開始〜終了の長さの帯で表示（自分の予約だけアクセント色）。帯をタップすると予約の内容、空いているマスをタップするとその部車とその日を入れた予約画面が開く。ヘッダーとトップから開く
- 過去の予約（`/history`）：今日までの30日間に終わった予約（今日終わった分も含む）を新しい順に表示（閲覧のみ）。トップの予約一覧の下から開く
- 部車の紹介：一覧（`/vehicles`）と詳細（`/vehicles/[slug]`）。写真・評価・特徴など。詳細から「この部車を予約する」で予約画面へ。詳細の「最近の利用」に、その部車の終わった予約を新しい順に5件表示
- プライバシーポリシー（`/privacy`、ログイン不要）

管理者画面は作っていません。部車の停止や予約の修正は、Supabase の Table Editor で行います。

## 使った技術と選んだ理由

| 技術 | 用途 | 選んだ理由 |
|---|---|---|
| Next.js 16（App Router・TypeScript） | 画面とサーバー処理 | Server Components と Server Actions で、DB の読み書きと権限チェックをすべてサーバー側に置ける。Vercel にそのまま載る |
| Tailwind CSS v4 | 見た目 | 色・フォントを `app/globals.css` のテーマ1か所にまとめられ、モノトーンのデザインルールを守りやすい |
| Prisma 7（`@prisma/adapter-pg`） | DB の読み書き・マイグレーション | 型のついたクエリとマイグレーションの履歴管理ができる。Prisma のスキーマで書けない排他制約も、マイグレーションの SQL に書ける |
| Supabase（Postgres と Auth だけ） | データベースとログイン | 無料枠で Postgres と Google ログインがそろう。Data API は無効にし、全テーブルで RLS（ポリシーなし）を有効にして、公開されている鍵からテーブルを直接読み書きできないようにしている |
| `@supabase/ssr` | ログイン状態の管理 | Cookie ベースのセッションを Next.js のサーバー側で扱う公式の方法。サーバーでは `getClaims()` で検証し、`getSession()` は信用しない |
| Vercel（Hobby・東京リージョン hnd1） | 公開 | Next.js と相性がよく無料。DB と同じ東京で関数を動かして、往復の遅れを減らす |
| lucide-react | アイコン（評価の星） | 線の細いモノクロのアイコンで、デザインのルールに合う |

## 二重予約防止の仕組み

同じ部車で時間が重なる予約は、**データベースの排他制約**で防いでいます（`prisma/migrations/20261121000200_prevent_double_booking/migration.sql`）。

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

ALTER TABLE "reservations" ADD CONSTRAINT "reservations_end_after_start"
  CHECK ("end_at" > "start_at");

ALTER TABLE "reservations" ADD CONSTRAINT "reservations_no_overlap"
  EXCLUDE USING gist ("vehicle_id" WITH =, tstzrange("start_at", "end_at", '[)') WITH &&);
```

- 予約の区間は `[開始, 終了)`（終了の時刻は含まない）なので、10:00 に返す予約と 10:00 に借りる予約は両立します。重なりの条件は「新しい開始 < 既存の終了 かつ 新しい終了 > 既存の開始」です。
- 同時に2件来ても、後から来た INSERT は先の方の確定を待ってから制約違反（SQLSTATE 23P01）になるため、二重予約は起きません。Table Editor から直接入れた場合も守られます。
- アプリ側（`app/reservations/new/actions.ts` の Server Action）でも、**同じトランザクションの中で**「部車が予約できるか（isActive）」と「重なる予約がないか」を確認してから作成します。重なっている予約の日時を、わかりやすく伝えるためです。
- この事前確認をすり抜けた同時送信は、排他制約の違反（Prisma の `P2039` に入っている 23P01）を見分けて「その時間帯はすでに予約があります」と返します。
- 終了 > 開始は、入力チェックに加えて CHECK 制約でも守ります。
- 今後マイグレーションを作るときは、この2つの制約を消す・変える SQL が含まれていないか必ず確認します。

入力チェック（終了 > 開始、過去の日時は不可、1回の予約は最長7日、停止中の部車は不可）と、「ログイン済みかつ部員登録済みか」の確認は、Server Action の中で毎回行います。

## セットアップ手順

### 必要なもの

- Node.js 22.12 以上（supabase-js と Prisma 7 の要件）
- Supabase のプロジェクト（リージョンは東京）
- Google Cloud の OAuth クライアント（種類は「ウェブアプリケーション」）

### 1. Supabase と Google の設定

1. Supabase → Authentication → Sign In / Providers → Google を開き、表示される Callback URL（`https://<プロジェクト>.supabase.co/auth/v1/callback`）を控える
2. Google Cloud Console → Google Auth Platform → クライアントで OAuth クライアントを作り、「承認済みのリダイレクト URI」に 1 の Callback URL を入れる
3. Supabase の Google プロバイダーを有効にし、Google の Client ID と Client Secret を入れる
4. Supabase → Authentication → URL Configuration で、Site URL を `http://localhost:3000`、Redirect URLs に `http://localhost:3000/auth/callback` を入れる
5. Supabase の Data API を無効にする（supabase-js はログインにだけ使い、テーブルは Prisma で読み書きするため）

### 2. アプリ

```bash
git clone <このリポジトリの URL>
cd club-car-booking
npm install
cp .env.example .env.local   # 値は .env.example のコメントに沿って入れる
npx prisma migrate deploy     # テーブル・RLS・排他制約を作る
npx prisma db seed            # prisma/data/vehicles.json の部車を登録する
npm run dev                   # http://localhost:3000 で開く
```

- 環境変数は `.env.local` にまとめています（Prisma CLI も `.env.local` を読みます）。`.env.local` はコミットしません。
- アプリ実行時は `DATABASE_URL`（Transaction pooler・6543番・`?pgbouncer=true`）、マイグレーションなど Prisma CLI は `DIRECT_URL`（Session pooler・5432番）を使います。

### 部車の追加・修正

- 写真は `public/vehicles/` に置きます（横長 4:3・幅 1200px 程度の JPEG）。
- 情報は `prisma/data/vehicles.json` に書き、`npx prisma db seed` で反映します。slug で照合するので、何度実行しても重複しません。
- 予約の停止（`is_active`）は Table Editor で切り替えます（seed では変わりません）。

### Vercel に公開するとき

- Environment Variables に `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`、`DATABASE_URL`、`CLUB_PASSPHRASE`、`CRON_SECRET` を入れます（`DIRECT_URL` は不要）。
- `CRON_SECRET` は、Supabase の一時停止を防ぐ定期実行（Vercel の Schedules が1日3回 `/api/keep-alive` を呼ぶ。設定は `vercel.json`）の認証に使います。16文字以上のランダムな文字列にし、設定や変更のあとは再デプロイします。
- ビルドは `npm run build`（`prisma generate` → `next build`）のままで動きます。関数のリージョンは `vercel.json` で東京（hnd1）にしています。
- Supabase の Site URL と Redirect URLs に、公開した URL（`https://<アプリ>.vercel.app` と `https://<アプリ>.vercel.app/auth/callback`）を足します。
- Google の OAuth 同意画面に、ホームページとプライバシーポリシー（`/privacy`）の URL を入れます。

## 主なファイル

```
app/
  page.tsx                  予約一覧（トップページ）
  reservations/new/         予約作成（actions.ts に二重予約防止と入力チェック）
  vehicles/                 部車の一覧・詳細
  login/ register/ privacy/ auth/callback/
lib/
  auth.ts                   ログイン・部員の確認（requireMember）
  datetime.ts               日本時間との変換と表示
  supabase/                 Supabase のクライアントとセッション更新
proxy.ts                    セッション更新と、未ログイン時の転送
prisma/
  schema.prisma             データモデル
  migrations/               マイグレーション（RLS・排他制約を含む）
  data/vehicles.json        部車のデータ（seed が読む）
docs/decisions.md           設計上の判断とその理由
```

## 設計の判断

設計で迷ったところと、そう決めた理由は [docs/decisions.md](docs/decisions.md) にまとめています。
