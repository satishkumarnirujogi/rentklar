import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ContractCheck,
  type ContractCheckData,
} from "@/components/case/contract-check";
import { Link, redirect } from "@/i18n/navigation";
import { requireCaseOwner } from "@/lib/auth/case-owner";
import type { CostCategory } from "@/lib/categories";
import { createAdminClient } from "@/lib/supabase/admin";

interface ContractPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export default async function ContractPage({ params }: ContractPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  try {
    await requireCaseOwner(id);
  } catch {
    redirect({ href: "/", locale });
    return null;
  }

  const t = await getTranslations("contract");
  const admin = createAdminClient();
  const [{ data: billRow }, { data: itemRows }] = await Promise.all([
    admin.from("bills").select("raw_json").eq("check_id", id).maybeSingle(),
    admin
      .from("bill_items")
      .select("item_index, name_de, name_en, category")
      .eq("check_id", id)
      .order("item_index", { ascending: true }),
  ]);

  const rawJson = (billRow?.raw_json ?? {}) as {
    contractCheck?: ContractCheckData;
  };

  const items = (itemRows ?? []).map((row) => ({
    index: Number(row.item_index),
    nameDe: String(row.name_de),
    nameEn: String(row.name_en || row.name_de),
    category: String(row.category || "other") as CostCategory,
  }));

  return (
    <section className="mx-auto flex max-w-[720px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>
        <Link href={`/case/${id}`} className="text-sm font-medium text-[#1F4FD8] hover:underline">
          {t("backToCase")}
        </Link>
      </div>
      <p className="text-base text-[#6B6B6B]">{t("subtitle")}</p>
      <ContractCheck
        caseId={id}
        items={items}
        initialResult={rawJson.contractCheck ?? null}
      />
    </section>
  );
}
