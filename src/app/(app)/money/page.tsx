"use client";

import { t } from "@/lib/t";
import { PageHeader } from "@/components/ui";
import ProGate from "@/components/ProGate";
import FinanceTab from "@/components/track/FinanceTab";

export default function MoneyPage() {
  return (
    <>
      <PageHeader avatar fit title={t("Money & savings")} />
      <ProGate what={t("Money manager")} from="money"><FinanceTab /></ProGate>
    </>
  );
}
