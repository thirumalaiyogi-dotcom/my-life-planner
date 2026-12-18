"use client";

import { t } from "@/lib/t";
import { PageHeader } from "@/components/ui";
import ProGate from "@/components/ProGate";
import FinanceTab from "@/components/track/FinanceTab";

export default function MoneyPage() {
  return (
    <>
      <PageHeader title={t("Money & savings")} back="/progress" />
      <ProGate what={t("Money manager")} from="money"><FinanceTab /></ProGate>
    </>
  );
}
