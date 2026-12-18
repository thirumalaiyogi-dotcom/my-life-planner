import type { Metadata } from "next";
import LegalPage from "../LegalPage";

export const metadata: Metadata = { title: "Terms of Service · 2027 – My Life Planner" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service"
      tamil="சுருக்கமாக: இது உங்கள் தனிப்பட்ட திட்டமிடல் app. நியாயமாகப் பயன்படுத்துங்கள். Pro ஒருமுறை ₹99, மாதக் கட்டணம் இல்லை. இது மருத்துவ அல்லது நிதி ஆலோசனை அல்ல.">
      <p>By creating an account or using 2027 – My Life Planner (&quot;the app&quot;) you agree to these terms.</p>

      <h2>Your account</h2>
      <ul>
        <li>Keep your login safe. You are responsible for what is done with your account.</li>
        <li>Give a real email address so you can reset your password.</li>
        <li>Do not misuse the app: no attempts to access other people&apos;s data, break security, or overload the service.</li>
      </ul>

      <h2>Free and Pro</h2>
      <ul>
        <li>The free plan includes up to 3 habits, 3 goals and the planner.</li>
        <li>Pro is a <b>one-time payment of ₹99</b> (no monthly fee). It unlocks unlimited habits and goals, the money manager, reports, the status card and badges for as long as the app is offered.</li>
        <li>Payments are processed by Razorpay. Prices may change for new buyers; a Pro purchase you already made stays valid.</li>
      </ul>

      <h2>Your content</h2>
      <p>What you enter is yours. You let us store and show it to you so the app can work. You can download or delete it at any time (see the Privacy Policy).</p>

      <h2>Not professional advice</h2>
      <p>Health, habit and money features are for personal tracking only. They are not medical, financial or legal advice.</p>

      <h2>Service</h2>
      <ul>
        <li>We work to keep the app available and your data safe, but the app is provided &quot;as is&quot; and may sometimes be unavailable or change.</li>
        <li>To the extent the law allows, we are not liable for indirect losses from using the app.</li>
        <li>We may suspend accounts that break these terms.</li>
      </ul>

      <h2>Law</h2>
      <p>These terms are governed by the laws of India.</p>

      <h2>Changes</h2>
      <p>We may update these terms. We will change the date above, and tell you in the app for important changes.</p>
    </LegalPage>
  );
}
