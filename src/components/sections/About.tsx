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
      {/* headline and bio read as one column; the portrait is a small framed print beside them */}
      <div className="grid gap-x-8 gap-y-8 md:grid-cols-[minmax(0,1fr)_11rem] md:gap-y-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-x-16">
        <div className="min-w-0 md:col-start-1 md:row-start-1 md:self-end">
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
          className="relative w-44 self-center justify-self-center md:col-start-2 md:row-span-2 md:row-start-1 md:w-full"
        >
          <span aria-hidden="true" className="portrait-map" />
          <div className="glass relative rounded-2xl p-2">
            <div className="relative isolate aspect-[4/5] overflow-hidden rounded-xl">
              <Image
                src="/images/profile.png"
                alt={profile.name}
                width={1080}
                height={1350}
                sizes="(min-width: 1024px) 15rem, 11rem"
                className="h-full w-full object-cover dark:brightness-90"
              />
              <span aria-hidden="true" className="portrait-tint" />
            </div>
          </div>
        </div>

        {/* bio */}
        <div className="px-4 sm:px-5 md:col-start-1 md:row-start-2 md:self-start">
          <p data-reveal="lines" className="max-w-[58ch] text-lg leading-relaxed text-muted lg:text-xl lg:leading-relaxed">
            {t.rich("bio", rich)}
          </p>
        </div>

        {/* one instrument panel: numbers on the left, what is true now on the right */}
        <div
          data-reveal="item"
          className="glass grid rounded-3xl md:col-span-2 md:mt-4 lg:grid-cols-2"
        >
          <div className="flex flex-col p-6 sm:p-8">
            <h3 className="text-sm text-muted">{t("statsTitle")}</h3>
            <dl className="mt-4 grid flex-1 grid-cols-3 content-center gap-3 sm:gap-6">
              {stats.map((s) => (
                <div key={s.label} className="min-w-0 border-l border-line pl-3 sm:pl-4">
                  <dt className="sr-only">{s.label}</dt>
                  <dd data-reveal="words" className="heading text-4xl text-accent sm:text-5xl">{s.value}</dd>
                  <dd className="mt-2 text-sm leading-snug text-fg">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid gap-5 border-t border-line p-6 sm:grid-cols-2 sm:p-8 lg:border-l lg:border-t-0">
            <div className="sm:col-span-2">
              <h3 className="flex items-center gap-2 text-sm text-muted">
                <span aria-hidden="true" className="pulse-dot size-2 rounded-full bg-accent" />
                {t("nowTitle")}
              </h3>
              <p className="mt-1.5 text-lg text-fg">{t("now")}</p>
            </div>
            <div>
              <h3 className="text-sm text-muted">{t("locationTitle")}</h3>
              <p className="mt-1.5 flex items-center gap-1.5 text-fg">
                <MapPin className="size-4 shrink-0 text-accent" aria-hidden="true" />
                {pick(profile.location, locale)}
              </p>
            </div>
            <div>
              <h3 className="text-sm text-muted">{t("webTitle")}</h3>
              <p className="mt-1.5 text-fg">{t("web")}</p>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
