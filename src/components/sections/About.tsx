import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { MapPin } from "lucide-react";
import { experience, featuredProjects, pick, profile } from "@/content/data";
import { rich } from "@/lib/rich";
import { Section } from "./Section";

export async function About() {
  const t = await getTranslations("about");
  const locale = await getLocale();

  const teknofestTeams = experience.filter((e) => e.org.includes("TEKNOFEST")).length;
  const internships = experience.filter((e) => e.kind.en === "Internship").length;

  const stats = [
    { value: String(teknofestTeams), label: t("statTeknofest") },
    { value: String(internships), label: t("statInternships") },
    { value: String(featuredProjects.length), label: t("statProjects") },
  ];

  return (
    <Section id="about" ownHeading>
      <div className="grid gap-4 md:grid-cols-6">
        {/* headline: beside the portrait on wide screens, above everything otherwise */}
        <div className="mb-6 min-w-0 self-center md:col-span-6 lg:col-span-4 lg:col-start-3 lg:row-start-1 lg:mb-0 lg:py-3">
          <h2 className="text-fg">
            {t.rich("title", {
              calm: (chunks) => (
                <span
                  data-reveal="words"
                  className="mb-2 block px-4 text-[clamp(1.35rem,2.6vw,2rem)] font-medium leading-tight text-muted sm:px-5"
                >
                  {chunks}
                </span>
              ),
              focus: (chunks) => (
                <span className="relative block w-fit max-w-full px-4 py-3 sm:w-min sm:px-5 sm:py-4">
                  <span data-reveal="words" className="display block text-balance text-[clamp(2.4rem,5.2vw,3.9rem)]">
                    {chunks}
                  </span>
                  <span data-reveal="in" className="headline-lock" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                </span>
              ),
              // keeps a phrase on one line where there is room for it
              w: (chunks) => <span className="sm:whitespace-nowrap">{chunks}</span>,
            })}
          </h2>
        </div>

        {/* portrait */}
        <div
          data-reveal="item"
          className="relative overflow-hidden glass rounded-3xl md:col-span-2 md:row-span-2 lg:col-start-1 lg:row-start-1"
        >
          <Image
            src="/images/profile.png"
            alt={profile.name}
            width={1080}
            height={1350}
            sizes="(min-width: 768px) 22rem, 100vw"
            className="h-full w-full object-cover"
          />
        </div>

        {/* bio */}
        <div data-reveal="item" className="glass rounded-3xl p-7 md:col-span-4 lg:col-start-3 lg:row-start-2 lg:p-9">
          <p data-reveal="lines" className="max-w-[62ch] text-lg leading-relaxed text-muted lg:text-xl lg:leading-relaxed">
            {t.rich("bio", rich)}
          </p>
        </div>

        {/* numbers */}
        <div data-reveal="item" className="glass rounded-3xl p-7 md:col-span-2 lg:col-span-3">
          <h3 className="text-sm text-muted">{t("statsTitle")}</h3>
          <dl className="mt-4 space-y-3">
            {stats.map((s) => (
              <div key={s.label} className="flex items-baseline gap-3">
                <dt className="sr-only">{s.label}</dt>
                <dd data-reveal="words" className="heading w-20 shrink-0 text-3xl text-accent">{s.value}</dd>
                <dd className="text-fg">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* now + location + web */}
        <div data-reveal="item" className="flex flex-col justify-between gap-6 glass rounded-3xl p-7 md:col-span-2 lg:col-span-3">
          <div>
            <h3 className="text-sm text-muted">{t("nowTitle")}</h3>
            <p className="mt-2 text-fg">{t("now")}</p>
          </div>
          <div>
            <h3 className="text-sm text-muted">{t("locationTitle")}</h3>
            <p className="mt-2 flex items-center gap-1.5 text-fg">
              <MapPin className="size-4 text-accent" aria-hidden="true" />
              {pick(profile.location, locale)}
            </p>
          </div>
          <div>
            <h3 className="text-sm text-muted">{t("webTitle")}</h3>
            <p className="mt-2 text-fg">{t("web")}</p>
          </div>
        </div>
      </div>
    </Section>
  );
}
