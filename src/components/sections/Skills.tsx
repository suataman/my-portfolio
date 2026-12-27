import { getLocale, getTranslations } from "next-intl/server";
import { pick, skillGroups } from "@/content/data";
import { BentoGrid } from "../motion/BentoGrid";
import { LockOn } from "../motion/LockOn";
import { SkillGlyph } from "../SkillGlyph";
import { Section } from "./Section";

/** Tile widths on the six-column bento, in the order of `skillGroups`. */
const SPANS = ["lg:col-span-4", "lg:col-span-2", "lg:col-span-3", "lg:col-span-3"];

export async function Skills() {
  const t = await getTranslations("skills");
  const locale = await getLocale();

  return (
    <Section id="skills" title={t("title")}>
      <BentoGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {skillGroups.map((g, i) => (
          <li key={g.title.en} data-reveal="item" className={SPANS[i % SPANS.length]}>
            <div data-tile className="glass relative h-full overflow-hidden rounded-3xl p-7">
              <span className="tile-glow" aria-hidden="true" />
              <div className="relative flex min-h-20 items-start justify-between gap-4">
                <h3 className="text-muted">{pick(g.title, locale)}</h3>
                <SkillGlyph index={i} />
              </div>
              <LockOn className="mt-5" pad={5}>
                <ul className="flex flex-wrap gap-x-6 gap-y-2.5">
                  {g.items.map((item) => (
                    <li
                      key={item}
                      data-lock
                      className="heading text-[1.45rem] text-fg transition-colors data-locked:text-hud"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </LockOn>
            </div>
          </li>
        ))}
      </BentoGrid>
    </Section>
  );
}
