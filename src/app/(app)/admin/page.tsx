"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, LoadingRows, PageHeader, Segmented } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import { useToast } from "@/components/Toast";
import { Art } from "@/components/art/Art";
import { locale, t } from "@/lib/t";

type User = { id: string; name: string | null; email: string; joined: string; last_seen: string | null; has_access: boolean; paid_at: string | null; habits: number; tasks: number; goals: number };
type Overview = {
  total: number; pro_paid: number; free_access: number; free_plan: number; new_7d: number; new_30d: number;
  active_1d: number; active_7d: number; active_30d: number; revenue_paise: number; revenue_30d_paise: number; checkouts: number; paid_count: number;
  usage: Record<"habits" | "tasks" | "goals" | "health" | "money", number>;
  days: { d: string; signups: number; active: number }[];
  payments: { email: string | null; amount: number; status: string; at: string }[];
  users: User[];
};
type Filter = "all" | "paid" | "free" | "plan";

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;
// Razorpay standard fee: 2% + 18% GST on the fee.
const afterFees = (paise: number) => Math.round(paise * (1 - 0.02 * 1.18) / 100) * 100;
const fmtDate = (s: string | null) => (s ? new Date(s).toLocaleDateString(locale(), { day: "numeric", month: "short" }) : "–");
function ago(s: string | null) {
  if (!s) return t("never");
  const days = Math.floor((Date.now() - new Date(s).getTime()) / 86400000);
  return days <= 0 ? t("today") : days === 1 ? t("yesterday") : t("{n} days ago", { n: days });
}

/** Owner-only numbers: users, who is active, payments and money in. Data comes from admin_overview() (checks is_admin). */
export default function AdminPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [denied, setDenied] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const confirm = useConfirm();
  const toast = useToast();

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);
  useEffect(() => {
    let live = true;
    createClient().rpc("admin_overview").then(({ data, error }) => {
      if (!live) return;
      if (error) setDenied(true); else setData(data as Overview);
    });
    return () => { live = false; };
  }, [version]);

  const users = useMemo(() => {
    if (!data) return [];
    const s = q.trim().toLowerCase();
    return data.users.filter((u) =>
      (filter === "all" || (filter === "paid" && u.paid_at) || (filter === "free" && u.has_access && !u.paid_at) || (filter === "plan" && !u.has_access)) &&
      (!s || u.email?.toLowerCase().includes(s) || u.name?.toLowerCase().includes(s)));
  }, [data, q, filter]);

  async function toggle(u: User) {
    const on = !u.has_access;
    if (!(await confirm({ title: on ? t("Give Pro free to {x}?", { x: u.email }) : t("Move {x} to the free plan?", { x: u.email }), confirm: on ? t("Give Pro") : t("Move"), danger: !on }))) return;
    const { error } = await createClient().rpc("admin_set_access", { target: u.id, on_off: on });
    if (error) { toast(error.message, "info"); return; }
    toast(on ? t("Pro given") : t("Moved to free plan"));
    load();
  }

  if (denied) return (
    <>
      <PageHeader title={t("Admin")} back="/profile" />
      <Card className="flex flex-col items-center text-center gap-3">
        <Art name="arun-peek" width={200} className="h-auto w-44" />
        <p className="font-display font-extrabold text-lg">{t("Only the app owner can see this page.")}</p>
      </Card>
    </>
  );

  if (!data) return (<><PageHeader title={t("Admin")} back="/profile" /><LoadingRows rows={5} /></>);

  const maxDay = Math.max(1, ...data.days.map((d) => Math.max(d.active, d.signups)));
  const tiles: [string, string | number, string, string][] = [
    ["👥", data.total, t("Users"), "#d9c4ff"],
    ["🔥", data.active_7d, t("Active this week"), "#ffab9f"],
    ["✨", data.pro_paid, t("Paid user"), "#9be27a"],
    ["💰", rupees(data.revenue_paise), t("Money in"), "#ffc93c"],
  ];
  const usage: [string, number][] = [[t("Habits"), data.usage.habits], [t("Tasks"), data.usage.tasks], [t("Goals"), data.usage.goals], [t("Health & growth"), data.usage.health], [t("Money"), data.usage.money]];

  return (
    <>
      <PageHeader title={t("Admin")} back="/profile" />

      <dl className="grid grid-cols-2 gap-3 mb-4">
        {tiles.map(([e, n, l, bg]) => (
          <div key={l} className="shadow-card rounded-3xl p-3 text-[#111] flex flex-col gap-1" style={{ background: bg }}>
            <dt className="text-sm font-bold flex items-center gap-1.5"><span aria-hidden="true">{e}</span>{l}</dt>
            <dd className="font-number text-[clamp(1.5rem,8vw,2.1rem)] leading-tight">{n}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3">
        <Card>
          <h2 className="card-title mb-3">{t("People")}</h2>
          <ul className="grid grid-cols-3 gap-2 text-center">
            {([[data.active_1d, t("Today")], [data.active_7d, t("7 days")], [data.active_30d, t("30 days")]] as const).map(([n, l]) => (
              <li key={l} className="rounded-2xl ring-2 ring-[color:var(--outline)] py-2"><span className="block font-number text-2xl">{n}</span><span className="text-xs font-bold">{t("Active")} · {l}</span></li>
            ))}
            {([[data.new_7d, t("New · 7 days")], [data.free_access, t("Testers")], [data.free_plan, t("Free plan")]] as const).map(([n, l]) => (
              <li key={l} className="rounded-2xl ring-2 ring-[color:var(--outline)] py-2"><span className="block font-number text-2xl">{n}</span><span className="text-xs font-bold">{l}</span></li>
            ))}
          </ul>
        </Card>

        <Card>
          <div className="flex items-baseline justify-between mb-3 gap-2 flex-wrap">
            <h2 className="card-title">{t("Last 14 days")}</h2>
            <span className="text-xs font-bold flex gap-3">
              <span className="flex items-center gap-1"><i className="size-3 rounded-sm bg-[#7cc8ff] ring-1 ring-[#111]" />{t("Active")}</span>
              <span className="flex items-center gap-1"><i className="size-3 rounded-sm bg-[#ff8ac6] ring-1 ring-[#111]" />{t("New")}</span>
            </span>
          </div>
          <div className="flex items-end gap-1 h-32" role="img" aria-label={t("Active users and sign-ups per day")}>
            {data.days.map((d) => (
              <div key={d.d} className="flex-1 flex flex-col items-center justify-end h-full gap-0.5" title={`${d.d}: ${d.active} / ${d.signups}`}>
                <div className="w-full flex items-end justify-center gap-px h-full">
                  <span className="w-1/2 rounded-t bg-[#7cc8ff] ring-1 ring-[#111]" style={{ height: `${(d.active / maxDay) * 100}%`, minHeight: d.active ? 4 : 0 }} />
                  <span className="w-1/2 rounded-t bg-[#ff8ac6] ring-1 ring-[#111]" style={{ height: `${(d.signups / maxDay) * 100}%`, minHeight: d.signups ? 4 : 0 }} />
                </div>
                <span className="text-[9px] font-bold text-muted">{Number(d.d.slice(8))}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="card-title mb-3">{t("Money in")}</h2>
          <dl className="grid grid-cols-2 gap-2 mb-3">
            <div className="rounded-2xl ring-2 ring-[color:var(--outline)] p-2"><dt className="text-xs font-bold">{t("All time")}</dt><dd className="font-number text-xl">{rupees(data.revenue_paise)}</dd><dd className="text-xs text-muted">{t("after Razorpay fee ≈ {x}", { x: rupees(afterFees(data.revenue_paise)) })}</dd></div>
            <div className="rounded-2xl ring-2 ring-[color:var(--outline)] p-2"><dt className="text-xs font-bold">{t("30 days")}</dt><dd className="font-number text-xl">{rupees(data.revenue_30d_paise)}</dd><dd className="text-xs text-muted">{t("{a} paid of {b} tries", { a: data.paid_count, b: data.checkouts })}</dd></div>
          </dl>
          {data.payments.length === 0 ? <p className="text-sm text-muted">{t("No payments yet.")}</p> : (
            <ul className="flex flex-col">
              {data.payments.map((p, i) => (
                <li key={i} className="flex items-center gap-2 py-2 border-b-2 border-dashed border-line last:border-b-0 text-sm">
                  <span className={`px-2 py-0.5 rounded-full ring-2 ring-[#111] text-[#111] text-xs font-black ${p.status === "paid" ? "bg-[#9be27a]" : p.status === "failed" ? "bg-[#ffab9f]" : "bg-field"}`}>{t(p.status)}</span>
                  <span className="flex-1 min-w-0 truncate">{p.email ?? "–"}</span>
                  <span className="font-number">{rupees(p.amount)}</span>
                  <span className="text-xs text-muted w-14 text-right">{fmtDate(p.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="card-title mb-3">{t("What people use")}</h2>
          <ul className="flex flex-col gap-2">
            {usage.map(([l, n]) => (
              <li key={l} className="flex items-center gap-3 text-sm font-semibold">
                <span className="w-28 shrink-0">{l}</span>
                <span className="flex-1 h-4 rounded-full ring-2 ring-[color:var(--outline)] overflow-hidden bg-field">
                  <span className="block h-full bg-[#d9c4ff]" style={{ width: `${data.total ? (n / data.total) * 100 : 0}%` }} />
                </span>
                <span className="font-number w-10 text-right">{n}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="card-title mb-3">{t("Users")} <span className="font-number">({users.length})</span></h2>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search email or name")} aria-label={t("Search email or name")} className="w-full h-12 rounded-full px-4 mb-3" />
          <div className="mb-3">
            <Segmented label={t("Users")} value={filter} onChange={setFilter}
              options={[["all", t("All")], ["paid", t("Paid user")], ["free", t("Testers")], ["plan", t("Free")]]} />
          </div>
          <ul className="flex flex-col gap-2">
            {users.map((u) => (
              <li key={u.id} className="rounded-2xl ring-2 ring-[color:var(--outline)] p-3 flex flex-col gap-1.5">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate">{u.name || u.email?.split("@")[0]}</p>
                    <p className="text-sm text-muted truncate">{u.email}</p>
                  </div>
                  <span className={`shrink-0 px-2 py-0.5 rounded-full ring-2 ring-[#111] text-[#111] text-xs font-black ${u.paid_at ? "bg-[#9be27a]" : u.has_access ? "bg-[#d9c4ff]" : "bg-field"}`}>
                    {u.paid_at ? t("Paid user") : u.has_access ? t("Tester") : t("Free plan")}
                  </span>
                </div>
                <p className="text-xs font-semibold">
                  {t("Joined {d}", { d: fmtDate(u.joined) })} · {t("Last seen {d}", { d: ago(u.last_seen) })}
                </p>
                <p className="text-xs text-muted">{t("{h} habits · {t} tasks · {g} goals", { h: u.habits, t: u.tasks, g: u.goals })}</p>
                {!u.paid_at && (
                  <button type="button" onClick={() => toggle(u)} className="tap self-start mt-1 h-10 px-4 rounded-full ring-2 ring-[color:var(--outline)] text-sm font-bold">
                    {u.has_access ? t("Move to free plan") : t("Give Pro free")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
