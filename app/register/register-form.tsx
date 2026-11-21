"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { registerMember, type RegisterState } from "./actions";

const initialState: RegisterState = { error: null };

const inputClass =
  "block h-12 w-full rounded-md border border-neutral-300 bg-white px-3 text-base text-neutral-900 focus:border-neutral-900 focus:outline-none";

export function RegisterForm({ defaultName }: { defaultName: string }) {
  const [state, formAction] = useActionState(registerMember, initialState);

  return (
    <form action={formAction} className="space-y-8">
      <div className="space-y-2">
        <label htmlFor="name" className="block text-sm font-medium">
          表示名
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={20}
          autoComplete="nickname"
          defaultValue={state.name ?? defaultName}
          className={inputClass}
        />
        <p className="text-xs text-neutral-500">20文字まで</p>
      </div>

      <div className="space-y-2">
        <label htmlFor="passphrase" className="block text-sm font-medium">
          合言葉
        </label>
        <input
          id="passphrase"
          name="passphrase"
          type="password"
          required
          autoComplete="off"
          className={inputClass}
        />
        <p className="text-xs text-neutral-500">
          部の管理者から聞いた合言葉を入力してください
        </p>
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <SubmitButton>登録する</SubmitButton>
    </form>
  );
}
