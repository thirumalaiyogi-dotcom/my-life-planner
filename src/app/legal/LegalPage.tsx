import Link from "next/link";

/** Contact for privacy and support questions (shown on the legal pages). */
export const SUPPORT_EMAIL = "thirumalaiyogi@gmail.com";
export const UPDATED = "18 December 2026";

/** Simple readable page for Privacy and Terms (public: no login needed). */
export default function LegalPage({ title, tamil, children }: { title: string; tamil: string; children: React.ReactNode }) {
  return (
    <main className="min-h-dvh px-4 py-8 sm:py-12">
      <article className="mx-auto max-w-2xl rounded-3xl bg-surface shadow-card p-5 sm:p-8 flex flex-col gap-4 leading-relaxed [&_h2]:font-display [&_h2]:font-extrabold [&_h2]:text-lg [&_h2]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mt-1">
        <Link href="/welcome" className="self-start text-sm font-bold underline underline-offset-4">← 2027 – My Life Planner</Link>
        <h1 className="font-display font-extrabold text-3xl leading-tight">{title}</h1>
        <p className="text-sm text-muted">Last updated: {UPDATED}</p>
        <p className="rounded-2xl bg-mustard text-[#111] ring-2 ring-[#111] p-3 text-[15px] font-semibold">{tamil}</p>
        {children}
        <h2>Contact</h2>
        <p>{SUPPORT_EMAIL ? <>Questions or requests: <a className="font-bold underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></> : "Questions or requests: use the support email shown on the Google sign-in screen of this app."}</p>
        <p className="text-sm text-muted pt-2 border-t-2 border-dashed border-line"><Link href="/legal/privacy" className="underline">Privacy Policy</Link> · <Link href="/legal/terms" className="underline">Terms of Service</Link></p>
      </article>
    </main>
  );
}
