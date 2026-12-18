import type { Metadata } from "next";
import LegalPage from "../LegalPage";

export const metadata: Metadata = { title: "Privacy Policy · 2027 – My Life Planner" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy"
      tamil="சுருக்கமாக: நீங்கள் app-ல் எழுதுவது உங்களுக்கு மட்டும். நாங்கள் விற்பதில்லை, விளம்பரம் இல்லை, உங்கள் வங்கியைப் படிப்பதில்லை. Settings-ல் உங்கள் data-வை download செய்யலாம், account-ஐ முழுவதும் நீக்கலாம்.">
      <p>2027 – My Life Planner (&quot;the app&quot;) is a personal planner and habit tracker. This page explains what we collect, why, and the choices you have.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account:</b> your email address and, if you use &quot;Continue with Google&quot;, your name and profile picture from Google. We only ask Google for basic profile and email.</li>
        <li><b>What you enter:</b> tasks, habits and check-ins, goals, important dates, health and growth logs (water, sleep, walking etc.), money entries (expenses, income, accounts, budgets, loans, savings) and any receipt photos you attach.</li>
        <li><b>Settings:</b> language, theme, text size, reminder times and similar choices.</li>
        <li><b>Reminders:</b> if you turn on notifications, your browser&apos;s push subscription so we can send the reminders you chose.</li>
        <li><b>Payments:</b> if you buy Pro, the order and payment IDs and status from Razorpay. Card, UPI and bank details are handled by Razorpay; we never see or store them.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run the app for you: show your plans, streaks, reports and reminders.</li>
        <li>To unlock Pro after a payment and to keep the app safe and working.</li>
        <li>We do <b>not</b> sell your data, show ads, or read your bank, SMS or UPI apps. Every money entry is typed by you.</li>
      </ul>

      <h2>Friends</h2>
      <p>If you add a friend with their code, you both see only simple numbers: your first name, avatar, how many habits you finished today and your weekly percentage. Your habit names, notes, health and money data are never shared. You can remove a friend at any time.</p>

      <h2>Where it is stored</h2>
      <p>Your data is stored in a secure cloud database (Supabase) with access rules so that each account can read only its own data. The app is hosted on Vercel. Some choices (like language and theme) are also kept on your device.</p>

      <h2>Cookies</h2>
      <p>We use only the cookies needed to keep you signed in. There are no advertising or tracking cookies.</p>

      <h2>Your choices</h2>
      <ul>
        <li><b>Download:</b> Profile → Reminders &amp; account → Your data → Download my data (a JSON file).</li>
        <li><b>Delete:</b> the same place → Delete my account. This removes your account and everything you saved, including receipt photos. It cannot be undone.</li>
        <li>You can turn reminders off at any time in Settings or in your phone&apos;s settings.</li>
      </ul>

      <h2>Children</h2>
      <p>The app is meant for people aged 13 and above.</p>

      <h2>Changes</h2>
      <p>If we change this policy we will update the date above, and tell you in the app for important changes.</p>
    </LegalPage>
  );
}
