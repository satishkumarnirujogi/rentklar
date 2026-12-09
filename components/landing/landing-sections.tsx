import {
  BarChart3,
  Calculator,
  CalendarClock,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Gauge,
  Leaf,
  Lock,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { useTranslations } from "next-intl";

/** Landing page sections 2 to 6: How it works, What we check, What we don't, Privacy, and FAQ. */
export function LandingSections() {
  const t = useTranslations("landing");

  const steps = [
    { icon: <Camera className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, title: t("step1Title"), body: t("step1Body") },
    { icon: <BarChart3 className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, title: t("step2Title"), body: t("step2Body") },
    { icon: <FileText className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, title: t("step3Title"), body: t("step3Body") },
  ];

  const tiles = [
    { icon: <Clock className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, label: t("tile1") },
    { icon: <CalendarClock className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, label: t("tile2") },
    { icon: <ShieldAlert className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, label: t("tile3") },
    { icon: <Calculator className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, label: t("tile4") },
    { icon: <Flame className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, label: t("tile5") },
    { icon: <Gauge className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, label: t("tile6") },
    { icon: <Leaf className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, label: t("tile7") },
    { icon: <TrendingUp className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />, label: t("tile8") },
  ];

  const faqs = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("faq4Q"), a: t("faq4A") },
    { q: t("faq5Q"), a: t("faq5A") },
  ];

  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-4">
        <h2 className="text-[24px] font-semibold text-[#1A1A1A]">
          {t("howItWorksTitle")}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {steps.map((s) => (
            <div key={s.title} className="flex flex-col gap-2 rounded-[12px] border border-[#E5E5E0] bg-white p-5">
              {s.icon}
              <h3 className="text-base font-semibold text-[#1A1A1A]">{s.title}</h3>
              <p className="text-sm text-[#6B6B6B]">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-[24px] font-semibold text-[#1A1A1A]">
          {t("whatWeCheckTitle")}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="flex flex-col gap-2 rounded-[12px] border border-[#E5E5E0] bg-white p-4">
              {tile.icon}
              <span className="text-sm font-medium text-[#1A1A1A]">{tile.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E5E0] bg-white p-6">
          <h2 className="text-[18px] font-semibold text-[#1A1A1A]">
            {t("whatWeDontTitle")}
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#6B6B6B]">
            <li>{t("dont1")}</li>
            <li>{t("dont2")}</li>
            <li>{t("dont3")}</li>
          </ul>
        </div>

        <div className="flex flex-col justify-center gap-3 rounded-[12px] border border-[#E5E5E0] bg-white p-6">
          <div className="flex items-center gap-2 text-[#1E8E5A]">
            <Lock className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-[18px] font-semibold text-[#1A1A1A]">
              {t("privacyTitle")}
            </h2>
          </div>
          <p className="flex items-start gap-2 text-base text-[#6B6B6B]">
            <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#1E8E5A]" aria-hidden="true" />
            <span>{t("privacyBody")}</span>
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-[24px] font-semibold text-[#1A1A1A]">
          {t("faqTitle")}
        </h2>
        <div className="flex flex-col gap-3">
          {faqs.map((faq) => (
            <details
              key={faq.q}
              className="rounded-[12px] border border-[#E5E5E0] bg-white px-5 py-4"
            >
              <summary className="cursor-pointer text-base font-medium text-[#1A1A1A]">
                {faq.q}
              </summary>
              <p className="mt-2 text-sm text-[#6B6B6B]">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
