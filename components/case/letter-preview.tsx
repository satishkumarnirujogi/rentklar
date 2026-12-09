"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BuiltLetter } from "@/lib/letters/types";

/** Split-view German letter (left) and aligned English meaning (right). */
export function LetterPreview({ letter }: { letter: BuiltLetter }) {
  const t = useTranslations("letters");

  return (
    <Card>
      <CardHeader className="grid grid-cols-1 gap-4 border-b border-[#E5E5E0] pb-3 md:grid-cols-2">
        <CardTitle>{t("germanHeading")}</CardTitle>
        <CardTitle className="text-[#6B6B6B]">{t("englishHeading")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 pt-4">
        <div className="grid grid-cols-1 gap-4 border-b border-[#E5E5E0] pb-4 text-sm md:grid-cols-2">
          <div className="whitespace-pre-line text-[#1A1A1A]">
            {`${letter.senderBlock}\n\n${letter.recipientBlock}\n\n${letter.dateLine}`}
          </div>
          <div className="whitespace-pre-line text-[#6B6B6B]">
            {`${letter.senderBlock}\n\n${letter.recipientBlock}\n\n${letter.dateLine}`}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <p className="whitespace-pre-line text-base font-semibold text-[#1A1A1A]">
            {letter.subjectDe}
          </p>
          <p className="whitespace-pre-line text-base font-semibold text-[#6B6B6B]">
            {letter.subjectEn}
          </p>
        </div>

        {letter.paragraphs.map((p, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-4 border-t border-[#E5E5E0]/60 pt-3 md:grid-cols-2"
          >
            <p className="whitespace-pre-line text-sm text-[#1A1A1A]">{p.de}</p>
            <p className="whitespace-pre-line text-sm text-[#6B6B6B]">{p.en}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
