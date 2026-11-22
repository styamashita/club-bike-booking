"use client";

import { useFormStatus } from "react-dom";

/**
 * 予約の「キャンセル」ボタン。押し間違いを防ぐため、確認してから送信する。
 * 送信中は押せなくする。赤はエラー専用なので、見た目はグレーの枠線ボタンにする。
 */
export function CancelButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm("この予約をキャンセルしますか？")) {
          event.preventDefault();
        }
      }}
      className="h-11 shrink-0 whitespace-nowrap rounded-md border border-neutral-300 bg-white px-4 text-sm text-neutral-700 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:text-neutral-400"
    >
      {pending ? "処理中…" : "キャンセル"}
    </button>
  );
}
