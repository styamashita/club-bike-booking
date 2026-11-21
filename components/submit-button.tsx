"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/styles";

type Props = {
  children: React.ReactNode;
  /** primary：黒い主ボタン／secondary：白地に細い枠線のボタン */
  variant?: keyof typeof buttonClass;
};

/**
 * フォームの送信ボタン。送信中は押せなくして「処理中…」と表示する（二度押し防止）。
 */
export function SubmitButton({ children, variant = "primary" }: Props) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className={buttonClass[variant]}>
      {pending ? "処理中…" : children}
    </button>
  );
}
