"use client";

import { useEffect, useState } from "react";

/** Registra el service worker y avisa cuando no hay señal. */
export function SinConexion() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const actualizar = () => setOffline(!navigator.onLine);
    actualizar();
    window.addEventListener("online", actualizar);
    window.addEventListener("offline", actualizar);
    return () => {
      window.removeEventListener("online", actualizar);
      window.removeEventListener("offline", actualizar);
    };
  }, []);

  if (!offline) return null;
  return (
    <div className="offline" role="status">
      Sin conexión · mostrando lo último guardado
    </div>
  );
}
