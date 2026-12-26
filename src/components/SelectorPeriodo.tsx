"use client";

import { useRouter } from "next/navigation";
import { IconoCaret } from "./Iconos";

export function SelectorPeriodo({ anios, actual }: { anios: number[]; actual: number | null }) {
  const router = useRouter();
  return (
    <label className="pill-select periodo">
      <span>{actual ?? "Todo el tiempo"}</span>
      <IconoCaret className="pill-caret" />
      <select
        aria-label="Período"
        value={actual ?? ""}
        onChange={(e) => router.replace(e.target.value ? `/perfil?periodo=${e.target.value}` : "/perfil", { scroll: false })}
      >
        <option value="">Todo el tiempo</option>
        {anios.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
      </select>
    </label>
  );
}
