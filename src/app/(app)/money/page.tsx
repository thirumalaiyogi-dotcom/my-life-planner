"use client";

import { t } from "@/lib/t";
import { PageHeader } from "@/components/ui";
import FinanceTab from "@/components/track/FinanceTab";

export default function MoneyPage() {
  return (
    <>
      <PageHeader title={t("Money & savings")} back="/progress" />
      <FinanceTab />
    </>
  );
}
