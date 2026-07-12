"use client";

import { ArrowRight, LockKeyhole } from "lucide-react";
import { type FormEvent, useActionState, useState } from "react";
import { z } from "zod";
import { TARGET_URI_PARAM } from "@/lib/auth-redirects";
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  setPasswordFormSchema,
} from "@/lib/auth-validation";
import { setPasswordAction } from "./actions";
import { initialSetPasswordState } from "./state";

type SetPasswordFormProps = {
  targetUri: string;
};

type SetPasswordFieldErrors = {
  password?: string;
  confirmPassword?: string;
};

export default function SetPasswordForm({ targetUri }: SetPasswordFormProps) {
  const [state, formAction, isPending] = useActionState(
    setPasswordAction,
    initialSetPasswordState,
  );
  const [fieldErrors, setFieldErrors] = useState<SetPasswordFieldErrors>({});

  function clearFieldError(field: keyof SetPasswordFieldErrors) {
    setFieldErrors((errors) =>
      errors[field] ? { ...errors, [field]: undefined } : errors,
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const parsedFields = setPasswordFormSchema.safeParse({
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
      [TARGET_URI_PARAM]: formData.get(TARGET_URI_PARAM) ?? undefined,
    });

    if (!parsedFields.success) {
      event.preventDefault();

      const errors = z.flattenError(parsedFields.error).fieldErrors;

      setFieldErrors({
        password: errors.password?.[0],
        confirmPassword: errors.confirmPassword?.[0],
      });
      return;
    }

    setFieldErrors({});
  }

  return (
    <form
      action={formAction}
      className="mt-8 space-y-5 text-left"
      noValidate
      onSubmit={handleSubmit}
    >
      <input type="hidden" name={TARGET_URI_PARAM} value={targetUri} />

      <label className="block space-y-2">
        <span className="text-sm font-medium text-white/75">Password</span>
        <span
          className={`flex h-12 items-center gap-3 border bg-white/5 px-4 transition focus-within:bg-white/10 ${
            fieldErrors.password
              ? "border-red-300/60 focus-within:border-red-200"
              : "border-white/15 focus-within:border-blue-300/60"
          }`}
        >
          <LockKeyhole className="h-4 w-4 text-blue-100" />
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            aria-describedby={
              fieldErrors.password ? "set-password-error" : undefined
            }
            aria-invalid={Boolean(fieldErrors.password)}
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            onChange={() => clearFieldError("password")}
            required
            placeholder="Create a password"
            className="w-full bg-transparent font-mono text-sm text-white outline-none placeholder:text-white/35"
          />
        </span>
        {fieldErrors.password ? (
          <p
            id="set-password-error"
            aria-live="polite"
            className="text-xs leading-5 text-red-200"
          >
            {fieldErrors.password}
          </p>
        ) : null}
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-white/75">
          Confirm password
        </span>
        <span
          className={`flex h-12 items-center gap-3 border bg-white/5 px-4 transition focus-within:bg-white/10 ${
            fieldErrors.confirmPassword
              ? "border-red-300/60 focus-within:border-red-200"
              : "border-white/15 focus-within:border-blue-300/60"
          }`}
        >
          <LockKeyhole className="h-4 w-4 text-blue-100" />
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            aria-describedby={
              fieldErrors.confirmPassword ? "confirm-password-error" : undefined
            }
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            onChange={() => clearFieldError("confirmPassword")}
            required
            placeholder="Confirm your password"
            className="w-full bg-transparent font-mono text-sm text-white outline-none placeholder:text-white/35"
          />
        </span>
        {fieldErrors.confirmPassword ? (
          <p
            id="confirm-password-error"
            aria-live="polite"
            className="text-xs leading-5 text-red-200"
          >
            {fieldErrors.confirmPassword}
          </p>
        ) : null}
      </label>

      {state.error ? (
        <p
          aria-live="polite"
          className="border border-red-300/30 bg-red-400/10 px-4 py-3 text-sm leading-6 text-red-100"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="group flex h-12 w-full items-center justify-center gap-2 border border-blue-300/30 bg-blue-300/10 px-5 font-mono font-semibold text-blue-50 transition hover:border-blue-200/70 hover:bg-blue-300/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Saving password..." : "Save password"}
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
      </button>
    </form>
  );
}
