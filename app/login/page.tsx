"use client";

import { useActionState } from "react";
import { login } from "./action";

const field = "min-h-12 rounded-xl border border-edge bg-paper px-3 text-ink";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, null);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-4">
      <div>
        <p className="text-lg font-bold tracking-tight text-care-deep">LacakPasien</p>
        <h1 className="mt-1 text-2xl font-bold">Staff login</h1>
      </div>
      <form action={formAction} className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-5">
        <label className="flex flex-col gap-1.5 font-semibold">
          Email
          <input name="email" type="email" autoComplete="username" required className={field} />
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">
          Password
          <input name="password" type="password" autoComplete="current-password" required className={field} />
        </label>

        {state?.error && (
          <p className="rounded-xl bg-warn p-3 text-warn-ink" role="alert">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-xl bg-care font-semibold text-paper hover:bg-care-deep disabled:opacity-50"
        >
          {pending ? "Logging in..." : "Log in"}
        </button>
      </form>
    </main>
  );
}
