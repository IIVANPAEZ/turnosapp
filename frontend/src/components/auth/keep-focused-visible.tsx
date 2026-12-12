"use client";

import { useEffect } from "react";

/**
 * Celular: al tocar un campo, lo centra en lo que queda de pantalla arriba del teclado
 * (si no, en el login el teclado tapaba el usuario y la contraseña). Espera a que el teclado termine de abrir.
 */
export function KeepFocusedVisible() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const center = (el: Element) => el.scrollIntoView({ block: "center", behavior: "smooth" });
    const onFocus = (e: FocusEvent) => {
      const el = e.target;
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
      if (!window.matchMedia("(max-width: 1023px)").matches) return;
      clearTimeout(timer);
      timer = setTimeout(() => center(el), 300);
    };
    // Si el teclado cambia de alto con el campo ya elegido (iOS), se vuelve a centrar.
    const onResize = () => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) center(el);
    };
    document.addEventListener("focusin", onFocus);
    window.visualViewport?.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("focusin", onFocus);
      window.visualViewport?.removeEventListener("resize", onResize);
    };
  }, []);
  return null;
}
