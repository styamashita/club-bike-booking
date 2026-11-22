import type { MetadataRoute } from "next";

/**
 * Android のホーム画面に追加したときの名前とアイコン（iPhone は app/apple-icon.png を使う）。
 * display は "browser"：ホーム画面のアイコンから、いつものブラウザでこのアプリを開く
 * （アプリのように独立した画面にすると、Google ログインの動きが端末によって変わるため）。
 * 色は白（globals.css の背景と同じ）。アイコンは app/icon.svg と同じ絵を PNG にしたもの。
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "部車予約",
    short_name: "部車予約",
    description: "サイクリング部の部車を予約するアプリ",
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
