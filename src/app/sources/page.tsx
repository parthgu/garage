import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { cars } from "@/cars";
import { vehicleNoun } from "@/cars/metadata";
import type { CarManifest, ModelBinding, ModelCredit } from "@/cars/types";
import { Wordmark } from "@/components/ui/Wordmark";
import { AUTHOR, REPO, SITE_TITLE, SOURCES_DOC } from "@/site";

export const metadata: Metadata = {
  title: `${SITE_TITLE} - Sources`,
  description: "Credits and licences for the 3D models, and where every number on the site comes from.",
};

/** A document the site's figures were checked against: one `### \`id\` — publisher` entry of docs/SOURCES.md. */
interface SourceDoc {
  publisher: string;
  /** the entry's first line: the document's title, publisher and date */
  text: string;
  url?: string;
}

/**
 * docs/SOURCES.md is the record of where every number comes from (with the wording
 * quoted). This page lists the documents themselves; it reads them from that file at
 * build time, so the two cannot drift apart.
 */
function readSourceDocs() {
  const docs = new Map<string, SourceDoc>();
  let lines: string[];
  try {
    lines = fs.readFileSync(path.join(process.cwd(), "docs", "SOURCES.md"), "utf8").split("\n");
  } catch {
    return docs;
  }
  for (let i = 0; i < lines.length; i++) {
    const heading = /^### `([^`]+)` — (.+)$/.exec(lines[i]);
    if (!heading) continue;
    const body: string[] = [];
    for (let j = i + 1; j < lines.length && !lines[j].startsWith("#") && !lines[j].startsWith("|"); j++) {
      if (lines[j].trim()) body.push(lines[j].trim());
    }
    const url = body.map((line) => /<(https?:\/\/[^>]+)>/.exec(line)?.[1]).find(Boolean);
    // plain text: drop the Markdown emphasis, code ticks and the angle brackets around inline addresses
    const text = (body.find((line) => !line.startsWith("<")) ?? "").replace(/\*\*|`/g, "").replace(/<(https?:\/\/[^>]+)>/g, "$1");
    docs.set(heading[1], { publisher: heading[2], text, url });
  }
  return docs;
}

/** The credit of the model the site ships for a car (from the `binding.json` next to it). */
function readCredit(car: CarManifest): ModelCredit | null {
  try {
    const file = path.join(process.cwd(), "public", "models", car.slug, "binding.json");
    return (JSON.parse(fs.readFileSync(file, "utf8")) as ModelBinding).credit ?? null;
  } catch {
    return null;
  }
}

/** Every source id a car's figures point at, in the order they first appear. */
function sourceIds(car: CarManifest) {
  const specs = [...car.headline, ...car.overview.specs, ...Object.values(car.info).flatMap((info) => info.specs)];
  return [...new Set(specs.map((spec) => spec.source))];
}

const link = "underline decoration-ink/25 underline-offset-[3px] transition-colors hover:decoration-ink";

function External({ href, children }: { href?: string; children: React.ReactNode }) {
  return href ? (
    <a className={link} href={href}>
      {children}
    </a>
  ) : (
    <>{children}</>
  );
}

export default function Sources() {
  const docs = readSourceDocs();

  return (
    <main className="paper fixed inset-0 overflow-x-hidden overflow-y-auto">
      <header className="relative h-24">
        {/* plain links: the lineup is one long-lived page (canvas, loaded models), so going back to it is a fresh start */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="label absolute top-7 left-6 text-ink-soft transition-colors hover:text-ink sm:top-8 sm:left-7" href="/">
          ← All cars
        </a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          className="absolute top-[1.5625rem] left-1/2 -translate-x-1/2 text-ink sm:top-[1.8125rem]"
          href="/"
          aria-label="Garage: all cars"
        >
          <Wordmark />
        </a>
      </header>

      <div className="mx-auto max-w-[62rem] px-6 pt-10 pb-24 sm:px-7 sm:pt-16">
        <h1 className="display text-[2.75rem] font-bold tracking-[-0.02em] text-ink italic sm:text-[4.5rem]">Sources</h1>
        <p className="mt-6 max-w-[38rem] text-[0.9375rem] leading-relaxed text-ink-soft">
          The vehicles on this site are 3D models made by other people and shared under Creative Commons licences. Each is credited below,
          with its licence and what was changed. The figures come from the manufacturers&apos; own published material; the few that no
          manufacturer published are estimates, and say so below.
        </p>

        {cars.map((car, i) => {
          const credit = readCredit(car);
          const used = sourceIds(car)
            .map((id) => docs.get(id))
            .filter((doc): doc is SourceDoc => !!doc);
          return (
            <section
              key={car.slug}
              id={car.slug}
              className="mt-14 grid scroll-mt-8 gap-x-12 gap-y-6 border-t border-ink/15 pt-7 md:grid-cols-[15rem_1fr]"
            >
              <div>
                <p className="label text-ink-soft">{String(i + 1).padStart(2, "0")}</p>
                <h2 className="display mt-3 text-[1.375rem] font-medium text-ink" style={{ textTransform: "none" }}>
                  <span className="text-ink-soft">{car.make}</span> {car.title} {car.subtitle}
                </h2>
                <p className="label mt-3 text-ink-soft">
                  {car.modelYear} · {car.chassis}
                </p>
              </div>

              <div className="space-y-8 text-[0.9375rem] leading-relaxed text-ink">
                <div>
                  <h3 className="label text-ink-soft">3D model</h3>
                  {credit ? (
                    <div className="mt-3 space-y-2">
                      <p>
                        <External href={credit.url}>“{credit.title}”</External> by{" "}
                        <External href={credit.authorUrl}>{credit.author}</External>, licensed under{" "}
                        <External href={credit.licenseUrl}>{credit.license}</External>.
                      </p>
                      {credit.basedOn && (
                        <p>
                          That model credits <External href={credit.basedOn.url}>“{credit.basedOn.title}”</External> by{" "}
                          <External href={credit.basedOn.authorUrl}>{credit.basedOn.author}</External>, licensed under{" "}
                          {credit.basedOn.license}.
                        </p>
                      )}
                      {credit.changes && (
                        <p className="text-ink-soft">Changes made for this site: {credit.changes.replace(/^modified:\s*/i, "")}.</p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-ink-soft">No model is credited for this {vehicleNoun(car)}.</p>
                  )}
                </div>

                {used.length > 0 && (
                  <div>
                    <h3 className="label text-ink-soft">Figures</h3>
                    <ul className="mt-3 space-y-3">
                      {used.map((doc) => (
                        <li key={doc.publisher + doc.text}>
                          <External href={doc.url}>{doc.publisher}</External>
                          <span className="block text-[0.8125rem] leading-relaxed text-ink-soft">{doc.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          );
        })}

        <section className="mt-14 grid gap-x-12 gap-y-6 border-t border-ink/15 pt-7 md:grid-cols-[15rem_1fr]">
          <h2 className="display text-[1.375rem] font-medium text-ink" style={{ textTransform: "none" }}>
            Everything else
          </h2>
          <div className="space-y-4 text-[0.9375rem] leading-relaxed text-ink">
            <p>
              Made by <External href={AUTHOR.url}>{AUTHOR.name}</External>.
            </p>
            <p>
              This is a non-commercial project: no ads, no sponsorship, nothing for sale. It is not affiliated with or endorsed by any
              manufacturer; vehicle names are used descriptively.
            </p>
            <p>
              Typefaces: <External href="https://fonts.google.com/specimen/Tomorrow">Tomorrow</External> by Tony de Marco and Monika Bartels
              and <External href="https://rsms.me/inter/">Inter</External> by Rasmus Andersson, both under the SIL Open Font License 1.1.
            </p>
            <p className="text-ink-soft">
              Every number on the site, with the exact wording it was taken from, is in{" "}
              <External href={SOURCES_DOC}>the full source list</External>. The code is on <External href={REPO}>GitHub</External>.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
