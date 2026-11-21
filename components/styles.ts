// フォーム部品とボタンの見た目（各画面でそろえるために1か所にまとめる）

/** 入力欄（文字は 16px にして、iPhone で入力時に拡大されないようにする） */
export const inputClass =
  "block w-full rounded-md border border-neutral-300 bg-white px-3 text-base text-neutral-900 focus:border-neutral-900 focus:outline-none";

const buttonBase =
  "inline-flex h-12 w-full items-center justify-center rounded-md px-5 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed";

/** primary：黒い主ボタン／secondary：白地に細い枠線のボタン */
export const buttonClass = {
  primary: `${buttonBase} bg-neutral-900 text-white hover:bg-neutral-700 disabled:bg-neutral-400`,
  secondary: `${buttonBase} border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50 disabled:text-neutral-400`,
};
