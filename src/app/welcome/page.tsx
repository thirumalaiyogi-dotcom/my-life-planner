import WelcomeContent from "./WelcomeContent";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "2027 – My Life Planner · Plan your life. Build better habits.",
  description: "Daily planner, habit tracker, goals, health, growth and money in one simple app. ₹99 one-time.",
};

export default function WelcomePage() {
  return <WelcomeContent />;
}
