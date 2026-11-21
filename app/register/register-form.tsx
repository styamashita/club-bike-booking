"use client";

import { useActionState } from "react";
import { inputClass } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import { registerMember, type RegisterState } from "./actions";

const initialState: RegisterState = { error: null };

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
          className={`${inputClass} h-12`}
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
          className={`${inputClass} h-12`}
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
