"use client";

import { useRouter } from "next/navigation";

export function Volver() {
  const router = useRouter();
  return (
    <button
      className="volver"
      aria-label="Volver"
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  );
}
