"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

/** Hand-drawn character art (transparent WebP in /public/art). Sizes are the files' real pixel sizes. */
const ART = {
  "arun-peek": [720, 437], "arun-study": [720, 475], "arun-beanbag": [720, 479], "arun-stairs": [661, 720],
  "arun-fist": [648, 720], "arun-thumbs": [651, 720], "priya-coffee": [672, 720], "priya-freeday": [650, 720],
  "priya-cheer": [644, 720], "meena-water": [642, 720], "search-empty": [668, 720], group: [720, 474],
} as const;
export type ArtName = keyof typeof ART;

/** One illustration. Decorative by default (empty alt). `width` is the shown width in px. */
export function Art({ name, width, className = "", alt = "", priority }: { name: ArtName; width: number; className?: string; alt?: string; priority?: boolean }) {
  const [w, h] = ART[name];
  return <Image src={`/art/${name}.webp`} alt={alt} width={width} height={Math.round((width * h) / w)} className={`select-none pointer-events-none ${className}`} priority={priority} draggable={false} />;
}

/** The three avatar faces people can pick from (cropped from the group picture). */
export const AVATARS = ["priya", "arun", "meena"] as const;
export type AvatarName = (typeof AVATARS)[number];
const KEY = "mlp-avatar", EVENT = "mlp-avatar";

function sub(fn: () => void) {
  window.addEventListener(EVENT, fn); window.addEventListener("storage", fn);
  return () => { window.removeEventListener(EVENT, fn); window.removeEventListener("storage", fn); };
}
export function useAvatar(): AvatarName {
  return useSyncExternalStore(sub, () => {
    try { const v = localStorage.getItem(KEY); return (AVATARS as readonly string[]).includes(v ?? "") ? (v as AvatarName) : "priya"; } catch { return "priya"; }
  }, () => "priya");
}
export function setAvatar(a: AvatarName) {
  try { localStorage.setItem(KEY, a); } catch {}
  window.dispatchEvent(new Event(EVENT));
  // Friends see this face too.
  const s = createClient();
  s.auth.getUser().then(({ data }) => { if (data.user) s.from("profiles").update({ avatar: a }).eq("id", data.user.id).then(() => {}); });
}

/** Round avatar with the Neo Brutalism outline. Uses the person's pick unless `name` is given. */
export function Avatar({ size = 56, name, ring = true, className = "" }: { size?: number; name?: AvatarName; ring?: boolean; className?: string }) {
  const mine = useAvatar();
  const a = name ?? mine;
  return (
    <span className={`inline-block align-middle rounded-full overflow-hidden bg-mustard ${ring ? "ring-[2.5px] ring-[color:var(--outline)]" : ""} ${className}`} style={{ width: size, height: size }}>
      <Image src={`/art/avatar-${a}.webp`} alt="" width={size} height={size} className="size-full object-cover" draggable={false} />
    </span>
  );
}
