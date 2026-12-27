import { Fragment } from "react";
import { getTranslations } from "next-intl/server";
import { Download } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { profile } from "@/content/data";
import { rich } from "@/lib/rich";
import { LockOn } from "../motion/LockOn";
import { Viewfinder } from "../Viewfinder";

const delay = (i: number) => ({ "--i": i }) as React.CSSProperties;

export async function Hero() {
  const t = await getTranslations("hero");
  const focus = t("focus").split(" · ");

  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-20 sm:px-8 md:grid-cols-[1.15fr_1fr] md:pt-20 md:pb-28 short:pt-7 short:pb-16">
      <div>
        <p className="hero-in inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-fg">
          <span className="pulse-dot size-2 rounded-full bg-accent" aria-hidden="true" />
          {t("badge")}
        </p>

        <h1 className="mt-8 short:mt-4">
          <span className="hero-in block text-lg text-muted" style={delay(1)}>
            {profile.name}, {t("role")}
          </span>
          <span className="display mt-3 block text-balance text-[clamp(2.6rem,min(7vw,10.5vh),5.2rem)] max-md:text-[clamp(2.6rem,7vw,5.2rem)] text-fg">
            <LockOn as="span" tour pad={4} className="block">
              {t("headline")
                .split(" ")
                .map((word, i) => (
                  <Fragment key={word}>
                    {i > 0 && " "}
                    <span data-lock className="hero-word" style={delay(i)}>
                      <span>{word}</span>
                    </span>
                  </Fragment>
                ))}
            </LockOn>
          </span>
        </h1>

        <p className="hero-slide mt-6 max-w-[34rem] short:mt-4 text-lg leading-relaxed text-muted">
          {t.rich("intro", rich)}
        </p>

        <ul className="mt-7 flex short:mt-5 flex-wrap gap-x-3 gap-y-2.5">
          {focus.map((f, i) => (
            <li
              key={f}
              className="hero-in tag-lock px-2.5 py-1 text-sm text-fg"
              style={delay(5 + i)}
            >
              {f}
            </li>
          ))}
        </ul>

        <div className="hero-in mt-9 flex short:mt-5 flex-wrap items-center gap-3" style={delay(9)}>
          <a
            href={profile.cv.ml}
            download
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-semibold text-accent-ink transition-transform active:scale-[0.97]"
          >
            <Download className="size-4" aria-hidden="true" />
            {t("cta")}
          </a>
          <Link
            href="/#projects"
            className="rounded-lg border border-line px-5 py-3 font-semibold text-fg hover:border-fg/40 transition-colors"
          >
            {t("projects")}
          </Link>
          <a
            href={profile.cv.web}
            download
            className="px-2 py-3 text-sm text-muted underline decoration-line underline-offset-4 hover:text-fg"
          >
            {t("ctaWeb")}
          </a>
        </div>
      </div>

      <Viewfinder label="engineer" status="tracking: locked" alt={t("avatarAlt")} />
    </section>
  );
}
