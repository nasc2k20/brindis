"use client";

import { motion } from "motion/react";
import { useTransition } from "react";
import { setDemoRole } from "@/lib/admin-actions";
import type { Role } from "@/lib/types";

/** Solo en modo demo: alterna entre ver el panel como administrador o como cliente. */
export function DemoRoleSwitch({ role }: { role: Role }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-[11px] text-ink-soft md:inline">Demo · ver como</span>
      <div className={`flex rounded-full bg-sage-soft p-1 ${pending ? "opacity-60" : ""}`} role="radiogroup" aria-label="Ver el panel como">
        {(["admin", "cliente"] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={role === r}
            disabled={pending}
            onClick={() => role !== r && start(() => setDemoRole(r))}
            className={`relative min-h-[32px] cursor-pointer rounded-full px-3 text-xs font-semibold ${role === r ? "text-white" : "text-ink"}`}
          >
            {role === r && <motion.span layoutId="demo-role" className="absolute inset-0 rounded-full bg-moss" />}
            <span className="relative">{r === "admin" ? "Admin" : "Cliente"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
