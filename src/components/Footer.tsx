import { getTranslations } from "next-intl/server";
import { modelCredits, profile } from "@/content/data";
import { GithubIcon, LinkedinIcon, MediumIcon } from "./icons";

export async function Footer() {
  const t = await getTranslations("footer");
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          © {new Date().getFullYear()} {profile.name}. {t("built")}.
        </p>
        <SocialLinks />
      </div>
      <ModelCredits />
    </footer>
  );
}

/** Who made the 3D models and the map data. */
async function ModelCredits() {
  const t = await getTranslations("footer");
  const { models, licence, terrainUrl } = modelCredits;
  const link = (href: string, text: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:text-fg">
      {text}
    </a>
  );
  return (
    <p className="mx-auto max-w-6xl px-5 pb-6 text-xs leading-relaxed text-muted sm:px-8">
      {t("credits")}:{" "}
      {models.map((m) => (
        <span key={m.url}>
          “{link(m.url, m.title)}” {t("by")} {link(m.authorUrl, m.author)};{" "}
        </span>
      ))}
      {link(licence.url, licence.name)}, {t("modified")}. {t("terrain")}: {link(terrainUrl, "Terrain Tiles")}{" "}
      {t("terrainSource")}, {t("imagery")}. {t("camera")}.
    </p>
  );
}

export function SocialLinks({ size = "size-5" }: { size?: string }) {
  const items = [
    { href: profile.links.github, label: "GitHub", Icon: GithubIcon },
    { href: profile.links.linkedin, label: "LinkedIn", Icon: LinkedinIcon },
    { href: profile.links.medium, label: "Medium", Icon: MediumIcon },
  ];
  return (
    <ul className="flex items-center gap-1">
      {items.map(({ href, label, Icon }) => (
        <li key={label}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="grid size-10 place-items-center rounded-md text-muted hover:text-accent transition-colors"
          >
            <Icon className={size} />
          </a>
        </li>
      ))}
    </ul>
  );
}
