"use client";
import { useEffect } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { verificarExness, type ResultadoExness } from "@/app/exness/actions";

function Boton() {
  const { pending } = useFormStatus();
  return <button className="btn sd" disabled={pending}>{pending ? "Verificando…" : "Validar mi cuenta"}</button>;
}

export default function FormExness() {
  const [res, accion] = useFormState<ResultadoExness | null, FormData>(verificarExness, null);
  useEffect(() => { if (res?.ok) window.location.assign("/inicio"); }, [res]);
  return (
    <form action={accion} className="fm">
      <label>Correo con el que creaste tu cuenta de Exness
        <input name="correo" type="email" autoComplete="email" required placeholder="tucorreo@ejemplo.com" />
      </label>
      {res && <p className={res.ok ? "okmsg" : "alerta"}>{res.mensaje}</p>}
      <Boton />
    </form>
  );
}
