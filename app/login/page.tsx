"use client";

import { useActionState } from "react";
import { login } from "./action";
import { ProductSide } from "./product-side";

const field = "min-h-12 rounded-xl border border-edge bg-paper px-3 text-ink";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, null);
  return (
    // Phone: just the form. Wide screen: what the product is on the left, the form on the right.
    <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 p-4 lg:grid-cols-2 lg:p-6">
      <ProductSide />
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <div>
        <p className="text-lg font-semibold text-care-deep lg:hidden">LacakPasien</p>
        <h1 className="mt-1 text-2xl font-semibold">Staff login</h1>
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
      {/* For judges and testers. Passwords are not in the repo: they are in the Devpost submission. */}
      <p className="text-sm leading-relaxed text-ink-soft">
        Demo accounts: <span className="text-ink">nurse@lacakpasien.test</span> (nurse) and{" "}
        <span className="text-ink">manager@lacakpasien.test</span> (manager). The passwords are in the Devpost
        submission. All patients are made up.
      </p>
      </div>
    </main>
  );
}
