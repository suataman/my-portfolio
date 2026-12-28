import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { otherProjects, pick, profile } from "@/content/data";
import { repoUrl } from "@/lib/github";
import { GithubIcon } from "../icons";
import { BentoGrid } from "../motion/BentoGrid";

/** The smaller repositories, each with a drawing of its subject inside a detection box. */
export async function MoreOnGitHub() {
  const t = await getTranslations("projects");
  const locale = await getLocale();

  return (
    <div className="mt-20">
      <h3 data-reveal="words" className="heading text-2xl text-fg">{t("otherTitle")}</h3>

      <BentoGrid className="mt-6 grid gap-4 md:grid-cols-3">
        {otherProjects.map((o) => (
          <li key={o.repo} data-reveal="item">
            <a
              data-tile
              href={repoUrl(o.repo)}
              target="_blank"
              rel="noopener noreferrer"
              className="repo-tile glass relative flex h-full flex-col overflow-hidden rounded-3xl"
            >
              <span className="tile-glow" aria-hidden="true" />

              <span className="relative block h-36 overflow-hidden border-b border-line" aria-hidden="true">
                <span className="repo-map" />
                <span className="repo-box">
                  <i />
                  <i />
                  <i />
                  <i />
                  <RepoDrawing repo={o.repo} />
                </span>
              </span>

              <span className="relative flex flex-1 flex-col p-6">
                <span className="break-words font-mono text-sm text-muted">{o.repo}</span>
                <span className="heading mt-3 text-xl text-fg">{o.title}</span>
                <span className="mt-3 leading-relaxed text-muted">{pick(o.description, locale)}</span>
                <span className="mt-auto flex items-center justify-between gap-3 pt-6">
                  <span className="flex items-center gap-2 text-sm text-fg">
                    <span className="size-2 rounded-full bg-hud" aria-hidden="true" />
                    {o.language}
                  </span>
                  <span className="repo-go" aria-hidden="true">
                    <ArrowUpRight className="size-5" />
                  </span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </BentoGrid>

      <div data-reveal="item" className="mt-4">
        <a
          href={`${profile.links.github}?tab=repositories`}
          target="_blank"
          rel="noopener noreferrer"
          className="repo-tile glass flex min-h-20 items-center gap-4 rounded-3xl px-6 py-4"
        >
          <GithubIcon className="size-7 shrink-0 text-fg" />
          <span className="min-w-0">
            <span className="heading block text-lg text-fg">{t("allRepos")}</span>
            <span className="block break-words font-mono text-sm text-muted">github.com/{profile.githubUser}</span>
          </span>
          <span className="repo-route hidden flex-1 sm:block" aria-hidden="true" />
          <span className="repo-go ml-auto sm:ml-0" aria-hidden="true">
            <ArrowRight className="size-5" />
          </span>
        </a>
      </div>
    </div>
  );
}

/* Illustrations of each subject, not data. Parts with .repo-part move while the tile is hovered. */
function RepoDrawing({ repo }: { repo: string }) {
  return (
    <svg viewBox="0 0 120 64" className="h-16 w-30 fill-none stroke-hud" strokeWidth="2" strokeLinecap="round">
      {repo === "chat-sentiment-app" ? (
        <>
          <g className="repo-part [--to:translateX(-4px)]">
            <path d="M8 8h58a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H20l-12 8V14a6 6 0 0 1 6-6" />
            <path d="M20 19h36" opacity="0.6" />
          </g>
          <g className="repo-part [--to:translateX(4px)]">
            <path d="M54 36h52a6 6 0 0 1 6 6v20l-12-8H54a6 6 0 0 1-6-6v-6a6 6 0 0 1 6-6" />
            <path d="M62 45h8l4-5 6 9 4-4h14" className="stroke-accent" />
          </g>
        </>
      ) : repo === "descriptive-sound-analysis" ? (
        [10, 22, 38, 52, 30, 16, 44, 58, 34, 20, 40, 26, 12].map((h, i) => (
          <path
            key={i}
            d={`M${6 + i * 9} ${32 - h / 2}v${h}`}
            strokeWidth="3"
            className={`repo-part origin-center [transform-box:fill-box] ${
              i % 2 ? "[--to:scaleY(0.55)]" : "[--to:scaleY(1.3)]"
            }`}
          />
        ))
      ) : (
        <>
          {[8, 28, 48].map((y, i) => (
            <g key={y}>
              <path d={`M10 ${y}H6v10h4`} opacity="0.6" />
              <path
                d={`M18 ${y + 5}h${[40, 28, 34][i]}`}
                className={`repo-part ${i % 2 ? "[--to:translateX(3px)]" : "[--to:translateX(7px)]"}`}
              />
            </g>
          ))}
          <path d="M76 58h40" opacity="0.6" />
          {[20, 34, 46].map((h, i) => (
            <path
              key={h}
              d={`M${84 + i * 12} 56v-${h}`}
              strokeWidth="6"
              strokeLinecap="butt"
              className="repo-part origin-bottom stroke-accent [--to:scaleY(1.15)] [transform-box:fill-box]"
            />
          ))}
        </>
      )}
    </svg>
  );
}
