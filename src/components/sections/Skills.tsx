import { getLocale, getTranslations } from "next-intl/server";
import { pick, skillGroups } from "@/content/data";
import { BentoGrid } from "../motion/BentoGrid";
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
          <li key={g.title.en} className={SPANS[i % SPANS.length]}>
            <div data-tile className="glass relative h-full overflow-hidden rounded-3xl p-7">
              <span className="tile-glow" aria-hidden="true" />
              <h3 className="heading relative text-xl text-fg">{pick(g.title, locale)}</h3>
              <ul className="relative mt-6 flex flex-wrap gap-2">
                {g.items.map((item) => (
                  <li
                    key={item}
                    className="rounded-lg border border-line bg-bg px-3 py-1.5 text-fg transition-transform duration-200 ease-out hover:-translate-y-0.5"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </BentoGrid>
    </Section>
  );
}
