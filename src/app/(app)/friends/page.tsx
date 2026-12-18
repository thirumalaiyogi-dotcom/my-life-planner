"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, LoadingRows, PageHeader, SubTabs, HABIT_TABS } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import { useToast } from "@/components/Toast";
import { AVATARS, Art, Avatar, type AvatarName } from "@/components/art/Art";
import { haptic } from "@/lib/haptic";
import { t } from "@/lib/t";

type Row = { id: string; name: string; avatar: string | null; done_today: number; due_today: number; week_pct: number; active_days: number; cheered: boolean; cheers_to_me: number };

const face = (a: string | null): AvatarName => ((AVATARS as readonly string[]).includes(a ?? "") ? (a as AvatarName) : "arun");

/**
 * Friends: add each other with a 6-letter code, see today's habit progress (numbers only,
 * never habit names, tasks, money or health) and send a 👏.
 */
export default function FriendsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const toast = useToast();
  const confirm = useConfirm();

  useEffect(() => {
    let live = true;
    const s = createClient();
    s.auth.getUser().then(async ({ data }) => {
      if (!data.user || !live) return;
      setMe(data.user.id);
      const [p, b] = await Promise.all([
        s.from("profiles").select("friend_code").eq("id", data.user.id).maybeSingle(),
        s.rpc("friend_board"),
      ]);
      if (!live) return;
      setCode(p.data?.friend_code ?? "");
      setRows((b.data as Row[] | null) ?? []);
    });
    return () => { live = false; };
  }, [version]);

  const reload = () => setVersion((v) => v + 1);
  const mine = rows?.find((r) => r.id === me);
  const friends = (rows ?? []).filter((r) => r.id !== me).sort((a, b) => b.week_pct - a.week_pct || b.done_today - a.done_today);
  const cheersIn = friends.filter((f) => f.cheers_to_me > 0);
  const invite = t("Join me on My Life Planner! Let's keep our habits together. My friend code: {c}", { c: code }) + " https://my-life-planner-hazel.vercel.app";

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const c = input.trim().toUpperCase();
    if (c.length < 6) return;
    setBusy(true);
    const { data, error } = await createClient().rpc("add_friend", { code: c });
    setBusy(false);
    if (error) {
      toast(error.message.includes("own") ? t("This is your own code") : error.message.includes("No one") ? t("No one has this code. Check and try again.") : error.message, "info");
      return;
    }
    haptic("success");
    toast(t("{x} is now your friend!", { x: data as string }));
    setInput("");
    reload();
  }

  async function cheer(f: Row) {
    haptic("success");
    setRows((rs) => rs?.map((r) => (r.id === f.id ? { ...r, cheered: true } : r)) ?? null);
    const { error } = await createClient().rpc("send_cheer", { friend: f.id, emoji: "👏" });
    if (error) { toast(error.message, "info"); reload(); return; }
    toast(t("You cheered {x} 👏", { x: f.name }));
  }

  async function remove(f: Row) {
    if (!(await confirm({ title: t("Remove {x} from friends?", { x: f.name }), text: t("You will stop seeing each other's progress."), confirm: t("Remove"), danger: true }))) return;
    await createClient().rpc("remove_friend", { friend: f.id });
    reload();
  }

  async function share() {
    try {
      if (navigator.share) { await navigator.share({ text: invite }); return; }
    } catch { return; }
    try { await navigator.clipboard.writeText(invite); toast(t("Invite copied. Paste it in WhatsApp.")); } catch {}
  }

  return (
    <>
      <PageHeader avatar fit title={t("Friends")} />
      <SubTabs label={t("Habits")} current="/friends" items={HABIT_TABS()} />

      {!rows ? <LoadingRows rows={4} /> : (
        <div className="flex flex-col gap-3">
          {cheersIn.length > 0 && (
            <div className="rounded-3xl bg-[#ffc2dd] text-[#111] shadow-card p-4 flex items-center gap-3">
              <span className="text-3xl" aria-hidden="true">👏</span>
              <p className="font-display font-extrabold leading-snug">
                {t("{x} cheered for you today!", { x: cheersIn.map((f) => f.name).join(", ") })}
              </p>
            </div>
          )}

          {mine && (
            <div className="rounded-3xl bg-mustard text-[#111] shadow-card p-4 flex items-center gap-3">
              <Avatar size={52} />
              <div className="flex-1 min-w-0">
                <p className="font-display font-extrabold">{t("You")}</p>
                <p className="text-sm font-semibold">{t("{a} of {b} habits today", { a: mine.done_today, b: mine.due_today })} · {t("This week")} {mine.week_pct}%</p>
              </div>
            </div>
          )}

          {friends.length === 0 ? (
            <Card className="flex flex-col items-center text-center gap-2">
              <Art name="group" width={300} className="h-auto w-64" />
              <p className="font-display font-extrabold text-lg">{t("Habits are easier with friends")}</p>
              <p className="text-sm text-muted">{t("Add a friend with their code. You will see each other's habit progress: only numbers, never your habit names, tasks, money or health.")}</p>
            </Card>
          ) : (
            <Card>
              <h2 className="card-title mb-3">{t("This week")}</h2>
              <ol className="flex flex-col">
                {friends.map((f, i) => {
                  const pct = f.due_today ? Math.round((f.done_today / f.due_today) * 100) : 0;
                  return (
                    <li key={f.id} className="flex items-center gap-3 py-3 border-b-2 border-dashed border-line last:border-b-0">
                      <span className="w-6 text-center font-number text-lg" aria-label={t("Rank {n}", { n: i + 1 })}>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</span>
                      <Avatar name={face(f.avatar)} size={44} />
                      <button type="button" onClick={() => remove(f)} className="flex-1 min-w-0 text-left" aria-label={t("{x}: options", { x: f.name })}>
                        <span className="block font-bold truncate">{f.name}</span>
                        <span className="block text-xs font-semibold text-muted">
                          {t("Today {a}/{b}", { a: f.done_today, b: f.due_today })} · {t("Week {n}%", { n: f.week_pct })} · 🔥 {t("{n} days", { n: f.active_days })}
                        </span>
                        <span className="mt-1 block h-2.5 rounded-full ring-2 ring-[color:var(--outline)] overflow-hidden bg-field">
                          <span className="block h-full bg-good" style={{ width: `${pct}%` }} />
                        </span>
                      </button>
                      <button type="button" onClick={() => cheer(f)} disabled={f.cheered} aria-label={t("Cheer {x}", { x: f.name })}
                        className={`tap shrink-0 h-11 px-3 rounded-full ring-2 ring-[color:var(--outline)] font-bold text-sm ${f.cheered ? "bg-good-soft" : "bg-[#ffc2dd] text-[#111] shadow-[3px_3px_0_#111]"}`}>
                        {f.cheered ? "👏 ✓" : "👏"}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="text-xs text-muted mt-2">{t("Tap a name to remove a friend.")}</p>
            </Card>
          )}

          <Card className="flex flex-col gap-3">
            <h2 className="card-title">{t("Your friend code")}</h2>
            <div className="flex items-center gap-2">
              <span className="flex-1 h-14 rounded-2xl bg-field ring-2 ring-[color:var(--outline)] grid place-items-center font-number text-2xl tracking-[0.25em] select-all">{code || "······"}</span>
              <button type="button" onClick={share} className="tap h-14 px-4 rounded-full bg-[#9be27a] text-[#111] ring-2 ring-[#111] shadow-[3px_3px_0_#111] font-bold">{t("Invite")}</button>
            </div>
            <form onSubmit={add} className="flex items-center gap-2">
              <label className="sr-only" htmlFor="fcode">{t("Friend's code")}</label>
              <input id="fcode" value={input} onChange={(e) => setInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
                placeholder={t("Friend's code")} autoCapitalize="characters" autoComplete="off"
                className="flex-1 min-w-0 h-12 rounded-full px-4 font-number tracking-widest" />
              <button disabled={busy || input.length < 6} className="tap h-12 px-5 rounded-full bg-brand font-bold disabled:opacity-50">{t("Add")}</button>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
