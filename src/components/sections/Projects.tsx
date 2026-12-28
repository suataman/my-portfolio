import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { featuredProjects, otherProjects, pick, profile, type Project } from "@/content/data";
import { getRepoStars, repoUrl } from "@/lib/github";
import { GithubIcon } from "../icons";
import { BentoGrid } from "../motion/BentoGrid";
import { ProjectStage } from "../motion/ProjectStage";
import { Pipeline } from "../Pipeline";
import { Section } from "./Section";

export async function Projects() {
  const t = await getTranslations("projects");
  const locale = await getLocale();
  const stars = await getRepoStars();

  return (
    <Section id="projects" title={t("title")}>
      <ProjectStage slugs={featuredProjects.map((p) => p.slug)}>
        {featuredProjects.map((p) => (
          <ProjectPanel
            key={p.slug}
            project={p}
            locale={locale}
            star={p.repo ? stars[p.repo] : undefined}
          />
        ))}
      </ProjectStage>

      <div className="mt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h3 data-reveal="words" className="heading text-xl text-fg">{t("otherTitle")}</h3>
          <a
            href={`${profile.links.github}?tab=repositories`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted hover:text-fg underline underline-offset-4 decoration-line"
          >
            {t("allRepos")}
          </a>
        </div>
        <BentoGrid className="mt-6 grid gap-4 md:grid-cols-[1.25fr_1fr]">
          {otherProjects.map((o, i) => (
            <li key={o.repo} data-reveal="item" className={i === 0 ? "md:row-span-2" : ""}>
              <a
                data-tile
                href={repoUrl(o.repo)}
                target="_blank"
                rel="noopener noreferrer"
                className="glass group relative flex h-full flex-col overflow-hidden rounded-3xl p-7"
              >
                <span className="tile-glow" aria-hidden="true" />
                <span className="relative flex h-full flex-col transition-transform duration-150 group-active:scale-[0.98]">
                  <span
                    className={`heading text-fg ${i === 0 ? "max-w-[12ch] text-3xl sm:text-4xl" : "text-xl"}`}
                  >
                    {o.title}
                  </span>
                  <span className={`mt-3 max-w-[44ch] leading-relaxed text-muted ${i === 0 ? "text-lg" : ""}`}>
                    {pick(o.description, locale)}
                  </span>
                  <span className="mt-auto pt-6 text-sm text-accent">{o.language}</span>
                </span>
              </a>
            </li>
          ))}
        </BentoGrid>
      </div>
    </Section>
  );
}

async function ProjectPanel({
  project: p,
  locale,
  star,
}: {
  project: Project;
  locale: string;
  star?: number;
}) {
  const t = await getTranslations("projects");
  const steps = p.pipeline.map((s) => pick(s, locale));

  // With models on screen the flat visual becomes a caption under the text, clear of the model.
  // The text column itself must stay untransformed so the title link can cover the whole panel.
  return (
    <article
      data-panel
      className="group glass relative isolate grid overflow-hidden rounded-3xl md:grid-cols-2 stage:min-h-[calc(100svh-4rem)] stage:content-center stage:items-center stage:gap-x-12 stage:overflow-visible stage:rounded-none stage:border-0 stage:bg-none stage:bg-transparent stage:shadow-none"
    >
      <div className="flex flex-col p-7 sm:p-9 stage:p-0">
        <p data-reveal="lines" className="text-sm text-muted">
          {pick(p.context, locale)}
        </p>
        <h3 className="heading mt-2 text-2xl text-fg sm:text-[1.75rem] stage:mt-4 stage:text-[clamp(2.2rem,4.1vw,3.6rem)] stage:leading-[1.02]">
          <Link
            data-reveal="words"
            href={`/projects/${p.slug}`}
            className="after:absolute after:inset-0 after:z-[5] after:content-['']"
          >
            {pick(p.title, locale)}
          </Link>
        </h3>
        <p data-reveal="lines" className="mt-3 max-w-[52ch] leading-relaxed text-muted stage:mt-6 stage:text-lg">
          {pick(p.summary, locale)}
        </p>
        <ul className="mt-5 flex flex-wrap gap-1.5">
          {p.tags.map((tag) => (
            <li key={tag} className="rounded-md border border-line bg-bg px-2 py-1 text-xs text-fg">
              {tag}
            </li>
          ))}
        </ul>
        {/* Clicks between the links fall through to the title link that covers the panel */}
        <div className="pointer-events-none relative z-10 mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-6 text-sm stage:mt-0 stage:pt-6 stage:text-base">
          <Link
            href={`/projects/${p.slug}`}
            className="pointer-events-auto scroll-mb-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-ink transition hover:brightness-110 active:scale-[0.97]"
          >
            {t("details")}
            <span className="sr-only">: {pick(p.title, locale)}</span>
            <ArrowRight
              className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
          {p.repo && (
            <a
              href={repoUrl(p.repo)}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto scroll-mb-6 inline-flex min-h-11 items-center gap-1.5 text-muted underline-offset-4 hover:text-fg hover:underline"
            >
              <GithubIcon className="size-4" />
              {t("code")}
              {star ? (
                <span className="inline-flex items-center gap-0.5" aria-label={`${star} ${t("stars")}`}>
                  <Star className="size-3.5" aria-hidden="true" />
                  {star}
                </span>
              ) : null}
            </a>
          )}
        </div>
      </div>

      <div
        className="glass-plate relative flex min-h-56 items-center border-t border-line md:border-t-0 md:border-l stage:aspect-[4/3] stage:max-h-[26rem] stage:w-full stage:overflow-hidden stage:rounded-3xl stage:border stage:shadow-[inset_0_1px_0_var(--edge),0_40px_70px_-40px_var(--shade)] models:col-start-1 models:aspect-auto models:max-h-none models:min-h-0 models:overflow-visible models:pt-6 models:rounded-none models:border-0 models:bg-transparent models:bg-none models:shadow-none"
      >
        {p.image ? (
          <Image
            src={p.image.src}
            alt={pick(p.image.alt, locale)}
            width={p.image.width}
            height={p.image.height}
            sizes="(min-width: 768px) 34rem, 100vw"
            className="h-full w-full object-cover object-left models:h-24 models:w-auto models:rounded-xl models:border models:border-line"
          />
        ) : (
          <div className="w-full p-7 sm:p-9 models:flex models:items-end models:gap-7 models:p-0">
            {p.metrics && (
              <div className="mb-6 models:mb-0 models:shrink-0">
                <p className="heading text-5xl text-accent stage:text-7xl models:text-4xl">{p.metrics.rows[0].at(-1)}</p>
                <p className="mt-1 text-muted models:text-sm">
                  {p.metrics.columns.at(-1)}, {p.metrics.rows[0][0]}
                </p>
              </div>
            )}
            <Pipeline steps={steps} layout={p.metrics ? "flow-compact" : "cascade"} />
          </div>
        )}
      </div>
    </article>
  );
}
