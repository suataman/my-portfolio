import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Plane } from "lucide-react";
import { certificates, education, experience, pick } from "@/content/data";
import { Section } from "./Section";

/* Five stops on a six-column grid. Each card spans two columns, so neighbours sit on opposite
   sides of the route and every stop lands at n/6 of the width. */
const PLACES = [
  "lg:col-start-1",
  "lg:col-start-2",
  "lg:col-start-3",
  "lg:col-start-4",
  "lg:col-start-5",
];

export async function Experience() {
  const t = await getTranslations("experience");
  const locale = await getLocale();

  // Oldest first; education is the last stop
  const stops = [
    ...[...experience].reverse().map((e) => ({
      key: e.org,
      period: e.period,
      kind: pick(e.kind, locale),
      title: pick(e.role, locale),
      org: e.org,
      description: pick(e.description, locale),
      tags: e.tags,
    })),
    {
      key: "education",
      period: education.period,
      kind: t("education"),
      title: pick(education.degree, locale),
      org: null,
      description: pick(education.school, locale),
      tags: [],
    },
  ];

  return (
    <Section id="experience" title={t("title")}>
      <div className="relative">
        <span aria-hidden="true" className="timeline-fill absolute inset-y-0 left-0 w-px bg-accent lg:hidden" />

        <ol className="border-l border-line lg:grid lg:grid-cols-6 lg:grid-rows-[1fr_3rem_1fr] lg:border-l-0">
          {stops.map((s, i) => {
            const above = i % 2 === 0;
            const last = i === stops.length - 1;
            return (
              <li
                key={s.key}
                className={`relative pb-6 pl-7 last:pb-0 lg:col-span-2 lg:px-1.5 lg:pb-0 ${PLACES[i] ?? ""} ${
                  above ? "lg:row-start-1 lg:self-end" : "lg:row-start-3 lg:self-start"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 hidden h-6 w-px bg-line lg:block ${above ? "top-full" : "bottom-full"}`}
                />
                <span
                  aria-hidden="true"
                  className={`absolute -left-[5.5px] top-6 z-10 size-2.5 rounded-full border-2 border-accent bg-bg lg:left-1/2 lg:-translate-x-1/2 ${
                    above
                      ? "lg:top-[calc(100%+1.5rem)] lg:-translate-y-1/2"
                      : "lg:bottom-[calc(100%+1.5rem)] lg:top-auto lg:translate-y-1/2"
                  } ${last ? "max-lg:hidden" : ""}`}
                />
                {last && (
                  <Plane
                    aria-hidden="true"
                    className="absolute -left-[8.5px] top-5 size-4 rotate-[135deg] bg-bg text-accent lg:hidden"
                  />
                )}

                <div data-reveal="item" className="glass rounded-xl p-4">
                  <p className="font-mono text-sm text-muted">
                    {s.period}, {s.kind}
                  </p>
                  <h3 className="mt-2 text-base font-semibold leading-snug text-fg">
                    {s.title}
                    {s.org && <span className="font-normal text-muted">, {s.org}</span>}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.description}</p>
                  {s.tags.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {s.tags.map((tag) => (
                        <li key={tag} className="rounded-md border border-line bg-bg px-2 py-1 text-xs text-fg">
                          {tag}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {/* The flight route, from the first stop to the last; rows 1 and 3 are equal, so it is centred */}
        <div
          aria-hidden="true"
          data-reveal="in"
          className="route pointer-events-none absolute inset-x-[calc(100%/6)] top-1/2 -mt-3.5 hidden h-7 lg:block"
        >
          <span className="absolute inset-x-0 top-1/2 -mt-px border-t-2 border-dashed border-line" />
          <span className="route-fill absolute inset-x-0 top-1/2 -mt-px h-0.5 bg-accent" />
          {/* As wide as the route, so translateX(-100%) to 0 carries the aircraft from first stop to last */}
          <span className="route-flight absolute inset-0 z-20">
            <span className="absolute right-0 top-0 grid size-7 translate-x-1/2 place-items-center rounded-full border border-accent bg-bg">
              <Plane className="size-4 rotate-45 text-accent" />
            </span>
          </span>
        </div>
      </div>

      {certificates.length > 0 && (
        <div data-reveal="item" className="mt-16">
          <h3 className="border-b border-line pb-3 font-semibold text-fg">
            {t("certificates", { count: certificates.length })}
          </h3>
          <ul className="mt-5 grid gap-6 md:grid-cols-2">
            {certificates.map((c) => {
              const title = pick(c.title, locale);
              return (
                <li key={c.id} className="flex items-center gap-4 sm:gap-5">
                  {c.image && (
                    <a
                      href={c.image.src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-28 shrink-0 overflow-hidden rounded-lg border border-line transition-colors hover:border-accent sm:w-44"
                    >
                      <Image
                        src={c.image.src}
                        alt={title}
                        width={c.image.width}
                        height={c.image.height}
                        sizes="(min-width: 640px) 11rem, 7rem"
                        className="h-auto w-full"
                      />
                      <span className="sr-only">{t("viewCertificate")}</span>
                    </a>
                  )}
                  <div className="min-w-0">
                    <p className="text-fg">{title}</p>
                    <p className="text-sm text-muted">
                      {c.issuer}
                      {c.date && `, ${c.date}`}
                    </p>
                    {c.url && (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-sm text-accent underline-offset-4 hover:underline"
                      >
                        {t("verifyCertificate")}
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Section>
  );
}
