import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Plane } from "lucide-react";
import { certificates, education, experience, pick } from "@/content/data";
import { FlightPlan } from "../motion/FlightPlan";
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

/* Stops at quarters of the width, alternately 30% and 70% down; FlightPlan uses the same numbers. */
const ROUTE =
  "M0 30C50 30 50 70 100 70C150 70 150 30 200 30C250 30 250 70 300 70C350 70 350 30 400 30";

/** The flight path from the first stop to the last; rows 1 and 3 are equal, so it is centred. */
function FlightRoute() {
  return (
    <div
      aria-hidden="true"
      data-route
      className="pointer-events-none absolute inset-x-[calc(100%/6)] top-1/2 -mt-12 hidden h-24 lg:block"
    >
      <RouteLine className="stroke-line" strokeWidth={2} strokeDasharray="4 7" />

      {/* the flown part: a curtain and its content move against each other, which unrolls the trail */}
      <div data-curtain className="absolute inset-0 overflow-hidden">
        <div data-trail className="absolute inset-0">
          <RouteLine className="stroke-accent opacity-20" strokeWidth={10} />
          <RouteLine className="stroke-accent" strokeWidth={2.5} />
        </div>
      </div>

      {/* as large as the route, so percent transforms place the aircraft anywhere on it */}
      <div data-plane className="absolute inset-0 z-20">
        <span className="absolute left-full top-[30%] grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-accent bg-bg shadow-[0_0_24px_-4px_var(--accent)]">
          <span data-nose className="block">
            <Plane className="size-5 rotate-45 text-accent" />
          </span>
        </span>
      </div>
    </div>
  );
}

function RouteLine(props: React.SVGProps<SVGPathElement>) {
  return (
    <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
      <path d={ROUTE} fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" {...props} />
    </svg>
  );
}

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
      <FlightPlan>
        <ol className="lg:grid lg:grid-cols-6 lg:grid-rows-[1fr_6rem_1fr]">
          {stops.map((s, i) => {
            const above = i % 2 === 0;
            const last = i === stops.length - 1;
            return (
              <li
                key={s.key}
                data-stop
                className={`route-stop relative pb-6 pl-7 last:pb-0 lg:col-span-2 lg:px-1.5 lg:pb-0 ${PLACES[i] ?? ""} ${
                  above ? "lg:row-start-1 lg:self-end" : "lg:row-start-3 lg:self-start"
                }`}
              >
                {/* small screens: the route runs down the left edge, one segment per stop */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-[1.5px] top-0 w-0.5 bg-line lg:hidden ${last ? "h-6" : "h-full"}`}
                >
                  <span data-segment className="block h-full w-full origin-top bg-accent" />
                </span>
                {/* wide screens: from the card to its stop on the curve */}
                <span
                  data-stem
                  aria-hidden="true"
                  className={`absolute left-1/2 -ml-px hidden h-[1.8rem] w-0.5 from-accent to-transparent lg:block ${
                    above ? "top-full origin-bottom bg-linear-to-t" : "bottom-full origin-top bg-linear-to-b"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`absolute -left-[7px] top-[1.15rem] z-10 size-3.5 lg:left-1/2 lg:-ml-[7px] ${
                    above ? "lg:top-[calc(100%+1.8rem-7px)]" : "lg:bottom-[calc(100%+1.8rem-7px)] lg:top-auto"
                  } ${last ? "max-lg:hidden" : ""}`}
                >
                  <span data-ping className="absolute inset-0 rounded-full border-2 border-accent opacity-0" />
                  <span className="route-dot absolute inset-0 rounded-full border-2 border-line bg-bg">
                    <span data-lit className="absolute -inset-0.5 grid place-items-center rounded-full border-2 border-accent bg-bg">
                      <span className="size-1.5 rounded-full bg-accent" />
                    </span>
                  </span>
                </span>
                {last && (
                  <Plane
                    aria-hidden="true"
                    className="absolute -left-[8.5px] top-5 size-4 rotate-[135deg] bg-bg text-accent lg:hidden"
                  />
                )}

                <div data-card>
                  <div className="route-card glass relative overflow-hidden rounded-2xl p-4">
                    <p className="heading text-2xl text-fg">{s.period}</p>
                    <p className="mt-1 font-mono text-sm text-muted">{s.kind}</p>
                    <h3 className="mt-3 border-t border-line pt-3 text-base font-semibold leading-snug text-fg">
                      {s.title}
                      {s.org && <span className="font-normal text-muted">, {s.org}</span>}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{s.description}</p>
                    {s.tags.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-1.5">
                        {s.tags.map((tag) => (
                          <li key={tag} className="rounded-md border border-line bg-bg px-2 py-0.5 text-sm text-fg">
                            {tag}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <FlightRoute />
      </FlightPlan>

      {certificates.length > 0 && (
        <div data-reveal="item" className="mt-16">
          <h3 className="flex items-center gap-4 font-semibold text-fg">
            {t("certificates", { count: certificates.length })}
            <span aria-hidden="true" className="flex-1 border-t-2 border-dashed border-line" />
          </h3>
          <ul className="mt-5 grid gap-4 lg:grid-cols-2">
            {certificates.map((c) => {
              const title = pick(c.title, locale);
              return (
                <li key={c.id} className="route-card glass relative flex items-center gap-4 overflow-hidden rounded-2xl p-4 sm:gap-5">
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
