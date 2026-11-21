"use client";

import Link from "next/link";
import { useActionState } from "react";
import { inputClass } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import { VehiclePhoto } from "@/components/vehicle-photo";
import { createReservation, type ReservationFormState } from "./actions";

type Vehicle = {
  id: string;
  name: string;
  note: string | null;
  color: string | null;
  /** 写真のパス（ないときは写真を出さない） */
  imageSrc: string | null;
  /** 詳細ページの URL（slug がない部車は null） */
  href: string | null;
};

const initialState: ReservationFormState = { error: null };

// iPhone の日時入力は文字が中央寄せになるので左にそろえる
const dateTimeInputClass = `${inputClass} h-12 [&::-webkit-date-and-time-value]:text-left`;

export function ReservationForm({
  vehicles,
  minValue,
}: {
  vehicles: Vehicle[];
  minValue: string;
}) {
  const [state, formAction] = useActionState(createReservation, initialState);
  const values = state.values;

  return (
    <form action={formAction} className="space-y-8">
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">部車</legend>
        <div className="space-y-2">
          {vehicles.map((vehicle) => (
            <div
              key={vehicle.id}
              className="flex items-stretch rounded-md border border-neutral-300 has-checked:border-accent has-checked:ring-1 has-checked:ring-accent"
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pr-2 pl-4">
                <input
                  type="radio"
                  name="vehicleId"
                  value={vehicle.id}
                  required
                  defaultChecked={
                    values ? values.vehicleId === vehicle.id : vehicles.length === 1
                  }
                  className="size-4 shrink-0 accent-accent"
                />
                {/* 名前を横に書いているので、写真の代替テキストは空にする */}
                {vehicle.imageSrc && (
                  <VehiclePhoto
                    src={vehicle.imageSrc}
                    alt=""
                    sizes="64px"
                    className="w-16 shrink-0"
                  />
                )}
                <span className="min-w-0">
                  <span className="block font-medium">{vehicle.name}</span>
                  {vehicle.color && (
                    <span className="block text-sm text-neutral-500">{vehicle.color}</span>
                  )}
                  {vehicle.note && (
                    <span className="block text-sm text-neutral-500">{vehicle.note}</span>
                  )}
                </span>
              </label>

              {/* 押し間違えて選択が変わらないよう、詳細へのリンクは label の外に置く。
                  同じタブで開く（Cache Components では、戻ったときに入力が残る） */}
              {vehicle.href && (
                <Link
                  href={vehicle.href}
                  className="flex shrink-0 items-center border-l border-neutral-200 px-4 text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                >
                  詳細<span className="sr-only">：{vehicle.name}</span>
                </Link>
              )}
            </div>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="startAt" className="block text-sm font-medium">
          開始日時
        </label>
        <input
          id="startAt"
          name="startAt"
          type="datetime-local"
          required
          min={minValue}
          defaultValue={values?.startAt}
          className={dateTimeInputClass}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="endAt" className="block text-sm font-medium">
          終了日時
        </label>
        <input
          id="endAt"
          name="endAt"
          type="datetime-local"
          required
          min={minValue}
          defaultValue={values?.endAt}
          className={dateTimeInputClass}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="memo" className="block text-sm font-medium">
          メモ<span className="ml-2 text-xs font-normal text-neutral-500">任意</span>
        </label>
        <textarea
          id="memo"
          name="memo"
          rows={3}
          maxLength={100}
          defaultValue={values?.memo}
          placeholder="行き先や用途など"
          className={`${inputClass} py-3 placeholder:text-neutral-400`}
        />
        <p className="text-xs text-neutral-500">100文字まで</p>
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <SubmitButton>予約する</SubmitButton>
    </form>
  );
}
