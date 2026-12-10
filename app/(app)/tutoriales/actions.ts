"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { perfilActual } from "@/lib/sesion";
import { fallo } from "@/lib/subida";
import { esVideoValido } from "@/lib/video";
import { rutaTutoriales } from "@/lib/tutoriales";
import { rutaSegura } from "@/lib/seguridad";
import { registrar } from "@/lib/auditoria";

async function soloAdmin() {
  const p = await perfilActual();
  if (p.rol !== "admin") throw new Error("Solo el administrador puede hacer esto.");
}

export async function agregarTutorial(f: FormData) {
  await soloAdmin();
  const titulo = String(f.get("titulo") ?? "").trim();
  const categoria = String(f.get("categoria") ?? "").trim() || "General";
  const youtube_url = String(f.get("youtube_url") ?? "").trim();
  const ruta = await rutaTutoriales();
  if (!titulo) fallo(ruta, "Escribe el título del tutorial.");
  if (!esVideoValido(youtube_url)) fallo(ruta, "El enlace del video no es válido (Vimeo o YouTube).");
  const { error } = await createClient().from("tutoriales").insert({ titulo, categoria, youtube_url });
  if (error) fallo(ruta, "No se pudo guardar: " + error.message);
  revalidatePath(ruta);
  redirect(ruta);
}

// Editar un tutorial (título, categoría y enlace del video; p. ej. cuando se reemplazó el video). Solo administradores.
export async function editarTutorial(f: FormData) {
  await soloAdmin();
  const base = await rutaTutoriales();
  const volver = rutaSegura(f.get("volver"), base);
  const id = String(f.get("id") ?? "");
  const titulo = String(f.get("titulo") ?? "").trim();
  const categoria = String(f.get("categoria") ?? "").trim() || "General";
  const youtube_url = String(f.get("youtube_url") ?? "").trim();
  if (!titulo) fallo(volver, "Escribe el título del tutorial.");
  if (!esVideoValido(youtube_url)) fallo(volver, "El enlace del video no es válido (Vimeo o YouTube).");
  const { data: ok, error } = await createClient().from("tutoriales").update({ titulo, categoria, youtube_url }).eq("id", id).select("id");
  if (error) fallo(volver, "No se pudo guardar: " + error.message);
  if (!ok || ok.length === 0) fallo(volver, "No se pudo guardar el cambio (el tutorial ya no existe o no tienes permiso).");
  await registrar("editar_tutorial", id, titulo);
  revalidatePath(base);
  redirect(volver);
}

export async function eliminarTutorial(f: FormData) {
  await soloAdmin();
  await createClient().from("tutoriales").delete().eq("id", String(f.get("id") ?? ""));
  const ruta = await rutaTutoriales();
  revalidatePath(ruta);
  redirect(ruta);
}
