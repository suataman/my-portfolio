import { getTranslations } from "next-intl/server";
import { rich } from "@/lib/rich";
import { LockOn } from "../motion/LockOn";
import { StackScene } from "../StackScene";

export async function Web() {
  const t = await getTranslations("web");
  const examples = t("examples").split(" · ");
  return (
    <section id="web">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 md:grid-cols-[1.1fr_1fr] md:py-28">
        <div>
          <h2 data-reveal="words" className="heading text-[clamp(1.9rem,4vw,2.8rem)] text-fg">
            {t("title")}
          </h2>
          <p data-reveal="lines" className="mt-6 max-w-[56ch] text-lg leading-relaxed text-muted">
            {t.rich("text", rich)}
          </p>
          <LockOn className="mt-10">
            <ul className="space-y-3">
              {examples.map((e) => (
                <li key={e} data-reveal="item">
                  <span
                    data-lock
                    className="heading inline-block text-[clamp(1.35rem,2.6vw,1.9rem)] text-fg transition-colors data-locked:text-hud"
                  >
                    {e}
                  </span>
                </li>
              ))}
            </ul>
          </LockOn>
        </div>
        <StackScene />
      </div>
    </section>
  );
}
