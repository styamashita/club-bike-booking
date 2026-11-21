"use client";

import { useFormStatus } from "react-dom";

type Props = {
  children: React.ReactNode;
  /** primary：黒い主ボタン／secondary：白地に細い枠線のボタン */
  variant?: "primary" | "secondary";
};

const base =
  "inline-flex h-12 w-full items-center justify-center rounded-md px-5 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed";

const variants = {
  primary: "bg-neutral-900 text-white hover:bg-neutral-700 disabled:bg-neutral-400",
  secondary:
    "border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50 disabled:text-neutral-400",
};

/**
 * フォームの送信ボタン。送信中は押せなくして「処理中…」と表示する（二度押し防止）。
 */
export function SubmitButton({ children, variant = "primary" }: Props) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={`${base} ${variants[variant]}`}
    >
      {pending ? "処理中…" : children}
    </button>
  );
}
