"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LetterAddressFields } from "@/lib/letters/types";

interface LetterAddressCardProps {
  address: LetterAddressFields;
  onChange: (next: LetterAddressFields) => void;
}

/** Address and date input form for filling out German landlord letters. */
export function LetterAddressCard({
  address,
  onChange,
}: LetterAddressCardProps) {
  const t = useTranslations("letters");
  const patch = (next: Partial<LetterAddressFields>) =>
    onChange({ ...address, ...next });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("detailsTitle")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm text-[#1A1A1A]">
          <span>{t("tenantName")}</span>
          <input
            type="text"
            required
            value={address.tenantName}
            onChange={(e) => patch({ tenantName: e.target.value })}
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-[#1A1A1A]">
          <span>{t("tenantAddress")}</span>
          <textarea
            rows={2}
            required
            value={address.tenantAddress}
            onChange={(e) => patch({ tenantAddress: e.target.value })}
            className="rounded-[8px] border border-[#E5E5E0] bg-white p-2.5 text-base"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-[#1A1A1A]">
          <span>{t("flatAddress")}</span>
          <input
            type="text"
            required
            value={address.flatAddress}
            onChange={(e) => patch({ flatAddress: e.target.value })}
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-[#1A1A1A]">
          <span>{t("landlordName")}</span>
          <input
            type="text"
            required
            value={address.landlordName}
            onChange={(e) => patch({ landlordName: e.target.value })}
            className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-[#1A1A1A]">
          <span>{t("landlordAddress")}</span>
          <textarea
            rows={2}
            required
            value={address.landlordAddress}
            onChange={(e) => patch({ landlordAddress: e.target.value })}
            className="rounded-[8px] border border-[#E5E5E0] bg-white p-2.5 text-base"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm text-[#1A1A1A]">
            <span>{t("city")}</span>
            <input
              type="text"
              required
              value={address.city}
              onChange={(e) => patch({ city: e.target.value })}
              className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-[#1A1A1A]">
            <span>{t("replyBy")}</span>
            <input
              type="date"
              required
              value={address.replyBy}
              onChange={(e) => patch({ replyBy: e.target.value })}
              className="h-10 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base"
            />
          </label>
        </div>
      </CardContent>
    </Card>
  );
}
