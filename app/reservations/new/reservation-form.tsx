"use client";

import { useActionState } from "react";
import { inputClass } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import { createReservation, type ReservationFormState } from "./actions";

type Vehicle = { id: string; name: string; note: string | null };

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
            <label
              key={vehicle.id}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-neutral-300 px-4 py-3 has-checked:border-accent has-checked:ring-1 has-checked:ring-accent"
            >
              <input
                type="radio"
                name="vehicleId"
                value={vehicle.id}
                required
                defaultChecked={
                  values ? values.vehicleId === vehicle.id : vehicles.length === 1
                }
                className="mt-1 size-4 accent-accent"
              />
              <span className="min-w-0">
                <span className="block font-medium">{vehicle.name}</span>
                {vehicle.note && (
                  <span className="block text-sm text-neutral-500">
                    {vehicle.note}
                  </span>
                )}
              </span>
            </label>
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
