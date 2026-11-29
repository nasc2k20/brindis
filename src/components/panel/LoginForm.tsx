"use client";

import { useActionState } from "react";
import { signIn } from "@/lib/admin-actions";
import { Field, Spinner } from "./ui";

export function LoginForm() {
  const [error, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Correo" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </Field>
      <Field label="Contraseña" htmlFor="password">
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </Field>
      {error && (
        <p role="alert" className="rounded-xl bg-blush/50 px-4 py-2 text-sm">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-solid mt-2 w-full" disabled={pending}>
        {pending ? <Spinner /> : "Entrar"}
      </button>
    </form>
  );
}
