import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { ExternalIcon } from "@/components/icons";
import { JsonLd } from "@/components/JsonLd";
import { ProviderLogo } from "@/components/ProviderLogo";
import { PageHead } from "@/components/PageHead";
import { MissingSection, ServiceSection } from "@/components/ServiceSection";
import { SourceLink } from "@/components/SourceLink";
import { getCompareData, getProvider, getProviders, requireSource } from "@/lib/data";
import { placeIndex, placePages, placeSlug } from "@/lib/places";
import { getPost } from "@/lib/posts";
import { plainText } from "@/lib/post-text";
import { dateLong, shortUrl } from "@/lib/format";
import { overviewRows } from "@/lib/overview";
import { priceRow } from "@/lib/price";
import { priceLabel, VAT_TEXT } from "@/lib/price-label";
import { CATEGORIES, CATEGORY } from "@/lib/schema";
import { SITE } from "@/lib/site";
import { MIN_REVIEWS, starRating, starText } from "@/lib/rating";
import { Stars } from "@/components/Stars";
import type { Category, Provider, Service } from "@/lib/types";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getProviders().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProvider(slug);
  if (!p) return {};
  const services = [p.ekonomisk && "ekonomisk", p.teknisk && "teknisk"].filter(Boolean).join(" och ");
  const rating = starRating(p);
  const bits = [
    `${p.name} erbjuder ${services} förvaltning för bostadsrättsföreningar.`,
    p.facts.clients ? `${p.facts.clients.value.toLocaleString("sv-SE")} kunder.` : "",
    rating ? `Betyg ${starText(rating.value)} av 5.` : "",
    "Pris, omdömen och villkor med källa.",
  ].filter(Boolean);
  // Sökordet "<namn> förvaltning brf" först. Namn som redan slutar på Förvaltning får inte ordet två gånger.
  const base = /förvaltning$/i.test(p.name) ? p.name : `${p.name} förvaltning`;
  // Styrelser söker på "<namn> recensioner" och "<namn> förvaltning".
  const long = `${base}: omdömen, recensioner och pris`;
  const title = long.length <= 60 ? long : `${p.name}: omdömen, recensioner och pris`;
  const description = bits.join(" ").replace(/\u00a0/g, " ");
  return { title: { absolute: title }, description, alternates: { canonical: `/forvaltare/${p.slug}` }, openGraph: { title, description, url: `/forvaltare/${p.slug}`, images: ["/opengraph-image.png"] } };
}

const SERVICE_LABEL = { ekonomisk: "Ekonomisk förvaltning", teknisk: "Teknisk förvaltning", fastighetsskotsel: "Fastighetsskötsel" } as const;
const SERVICE_STATE: Record<Service, string> = { yes: "Ja", no: "Nej", unknown: "Anges inte" };
const SCOPE_LABEL = { ekonomisk: "Ekonomisk förvaltning", teknisk: "Teknisk förvaltning", general: "Allmänt om förvaltaren" } as const;

function QuickFacts({ p }: { p: Provider }) {
  return (
    <dl className="facts">
      {CATEGORIES.map((c: Category) => {
        const b = p[c];
        if (!b) {
          return (
            <div key={c} className="facts-row">
              <dt className="facts-label">{CATEGORY[c].label}</dt>
              <dd className="facts-value">
                <span className="muted">{p.services[c] === "no" ? "Erbjuds inte" : "Ej funnet"}</span>
              </dd>
            </div>
          );
        }
        const quick = priceRow({ slug: p.slug, name: p.name, pricing: b.pricing }, 50);
        return (
          <Fragment key={c}>
            <div className="facts-row">
              <dt className="facts-label">Pris, {CATEGORY[c].label.toLowerCase()}, 50 lägenheter</dt>
              <dd className="facts-value">
                {quick.perYear !== null ? (
                  <>
                    <strong className="facts-big">{priceLabel(quick, quick.perYear, "year")}</strong>
                    <span className="fine">
                      {quick.basis}, {VAT_TEXT[quick.vat]}
                    </span>
                  </>
                ) : (
                  <strong className="facts-big">Pris på offert</strong>
                )}
              </dd>
            </div>
            <div className="facts-row">
              <dt className="facts-label">Uppsägningstid, {CATEGORY[c].label.toLowerCase()}</dt>
              <dd className="facts-value">{b.terms.notice ?? <span className="muted">Ej funnet</span>}</dd>
            </div>
          </Fragment>
        );
      })}
      <div className="facts-row">
        <dt className="facts-label">Webbplats</dt>
        <dd className="facts-value">
          <a className="link" href={p.website} target="_blank" rel="noopener noreferrer">
            {shortUrl(p.website)}
            <ExternalIcon />
          </a>
        </dd>
      </div>
      {p.legalName && (
        <div className="facts-row">
          <dt className="facts-label">Bolagsnamn</dt>
          <dd className="facts-value">{p.legalName}</dd>
        </div>
      )}
      {p.region && (
        <div className="facts-row">
          <dt className="facts-label">Region</dt>
          <dd className="facts-value">{p.region}</dd>
        </div>
      )}
      <div className="facts-row">
        <dt className="facts-label">Senast läst</dt>
        <dd className="facts-value">{dateLong(p.checked)}</dd>
      </div>
    </dl>
  );
}

export default async function ProviderPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const p = getProvider(slug);
  if (!p) notFound();

  const groupSrc = p.group ? requireSource(p, p.group.source) : null;
  const ov = overviewRows([p])[0];
  const facts = [
    { label: "Grundad", fact: ov.founded },
    { label: "Kunder", fact: ov.clients },
    { label: "Kontor", fact: ov.offices },
    { label: "Anställda", fact: ov.employees },
  ];

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: p.legalName ?? p.name,
        alternateName: p.legalName ? p.name : undefined,
        url: p.website,
        logo: p.logo ? `${SITE.url}${p.logo.file}` : undefined,
        description: p.summary,
        foundingDate: p.facts.founded ? String(p.facts.founded.year) : undefined,
        numberOfEmployees: p.facts.employees ? { "@type": "QuantitativeValue", value: p.facts.employees.value } : undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Start", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "Förvaltare", item: `${SITE.url}/forvaltare` },
          { "@type": "ListItem", position: 3, name: p.name, item: `${SITE.url}/forvaltare/${p.slug}` },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={ld} />
      <PageHead breadcrumbLd={false} logo={<ProviderLogo name={p.name} logo={p.logo ? { file: p.logo.file, ratio: p.logo.width / p.logo.height } : null} size="lg" />} title={p.name} lead={p.summary} crumbs={[{ href: "/forvaltare", label: "Förvaltare" }]} />

      <div className="page-body">
        <div className="container profile">
          <aside className="profile-aside" aria-label="Snabbfakta">
            <div className="tile profile-card">
              <h2 className="h4">Snabbfakta</h2>
              <QuickFacts p={p} />
              <nav aria-label="Hoppa till" className="jump">
                <p className="fine">Hoppa till</p>
                <ul className="jump-list small">
                  {CATEGORIES.map((c) => (
                    <li key={c}>
                      <a className="link" href={`#${c}`}>
                        {CATEGORY[c].label}
                      </a>
                    </li>
                  ))}
                  <li>
                    <a className="link" href="#kallor">
                      Källor
                    </a>
                  </li>
                </ul>
              </nav>
              <Link className="btn btn-dark profile-btn" href={`/jamfor?forvaltare=${p.slug}`}>
                Jämför med andra
              </Link>
              <p className="fine">
                Stämmer något inte? <Link className="link" href="/metod#rattelser">Så rättar vi</Link>.
              </p>
            </div>
          </aside>

          <div className="profile-main">
            <section className="pcat" id="oversikt" aria-labelledby="oversikt-title">
              <h2 className="h2 pcat-title" id="oversikt-title">
                Översikt
              </h2>
              <ul className="svc-list">
                {(Object.keys(SERVICE_LABEL) as (keyof typeof SERVICE_LABEL)[]).map((k) => (
                  <li key={k} className="svc" data-state={p.services[k]}>
                    <span className="svc-dot" aria-hidden="true" />
                    <span>{SERVICE_LABEL[k]}</span>
                    <strong className="svc-state">{SERVICE_STATE[p.services[k]]}</strong>
                  </li>
                ))}
              </ul>

              {p.group && groupSrc && (
                <div className="psub">
                  <h3 className="h4 psub-head">Ägare och organisation</h3>
                  <p className="psec-text">{p.group.text}</p>
                  <p className="fine psec-src">
                    Förvaltarens egen uppgift. <SourceLink url={groupSrc.url} checked={groupSrc.checked} />
                  </p>
                </div>
              )}

              <div className="psub">
                <h3 className="h4 psub-head">Storlek och erfarenhet</h3>
                <dl className="pfacts">
                  {facts.map((f) => (
                    <div key={f.label} className="pfacts-row">
                      <dt className="pfacts-label">{f.label}</dt>
                      <dd className="pfacts-value">
                        {f.fact ? (
                          <>
                            {f.fact.text} <SourceLink url={f.fact.url} checked={f.fact.checked} />
                          </>
                        ) : (
                          <span className="muted">Anges inte på sidorna vi läste.</span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="psub">
                <h3 className="h4 psub-head">Betyg från kunder</h3>
                {ov.rating ? (
                  <div className="prating">
                    <Stars value={ov.rating.value} size={24} />
                    <p className="psec-text">
                      {ov.rating.detail} <SourceLink url={ov.rating.url} checked={ov.rating.checked} />
                    </p>
                  </div>
                ) : (
                  <p className="muted psec-text">Vi har inte hittat något oberoende betyg med tillräckligt många omdömen.</p>
                )}
                {otherRatings(ov).length > 0 && (
                  <>
                    <p className="fine psec-src">Andra betyg som inte räknas in:</p>
                    <ul className="bullets">
                      {otherRatings(ov).map((r) => (
                        <li key={r.key}>
                          {r.text} <SourceLink url={r.url} checked={r.checked} />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              <div className="psub">
                <h3 className="h4 psub-head">Avtal och byte</h3>
                {ov.terms.length > 0 ? (
                  <ul className="bullets">
                    {ov.terms.map((t, i) => (
                      <li key={i}>
                        {t.text} <SourceLink url={t.url} checked={t.checked} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted psec-text">Förvaltaren publicerar inga avtalsvillkor. Fråga efter avtalstid, uppsägningstid, uppstartsavgift och hur priset räknas upp.</p>
                )}
              </div>
            </section>

            {CATEGORIES.map((c) => {
              const b = p[c];
              return b ? <ServiceSection key={c} provider={p} category={c} block={b} /> : <MissingSection key={c} provider={p} category={c} />;
            })}

            {(p.notes ?? []).length > 0 && (
              <section className="pcat" id="anteckningar" aria-labelledby="anteckningar-title">
                <h2 className="h2 pcat-title" id="anteckningar-title">
                  Anteckningar
                </h2>
                <ul className="bullets">
                  {(p.notes ?? []).map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </section>
            )}

            <Alternatives p={p} />

            <RelatedLinks p={p} />

            <section className="pcat" id="kallor" aria-labelledby="kallor-title">
              <h2 className="h2 pcat-title" id="kallor-title">
                Källor
              </h2>
              <ul className="sources">
                {p.sources.map((s) => (
                  <li key={s.id} className="source-item">
                    <a className="link" href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.title}
                      <ExternalIcon />
                    </a>
                    <p className="fine">
                      {SCOPE_LABEL[s.scope]}. {shortUrl(s.url)}. Läst {dateLong(s.checked)}.{s.pageDate ? ` Sidan anger: ${s.pageDate}.` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}

/** Vägar vidare från profilen: kategorisidorna, en jämförelse, orterna förvaltaren nämner och guider om att välja och byta. */
function RelatedLinks({ p }: { p: Provider }) {
  const data = getCompareData();
  const own = CATEGORIES.flatMap((c) => data.rows[c].filter((r) => r.slug === p.slug));
  const pageSlugs = new Set(placePages(placeIndex([...data.rows.ekonomisk, ...data.rows.teknisk])).map((x) => x.slug));
  const places = [...new Map(own.flatMap((r) => r.coverage.places).map((name) => [placeSlug(name), name])).entries()].filter(([slug]) => pageSlugs.has(slug)).slice(0, 8);
  const cat: Category = p.ekonomisk ? "ekonomisk" : "teknisk";
  const peer = data.rows[cat].find((r) => r.slug !== p.slug && r.pricing.model !== "on_request") ?? data.rows[cat].find((r) => r.slug !== p.slug);
  const guides = ["basta-forvaltaren-brf", "uppsagningstid-forvaltningsavtal", cat === "ekonomisk" ? "vad-ingar-i-ekonomisk-forvaltning" : "vad-ar-teknisk-forvaltning"].flatMap((s) => getPost(s) ?? []);

  return (
    <section className="pcat" id="jamfor-vidare" aria-labelledby="jamfor-vidare-title">
      <h2 className="h2 pcat-title" id="jamfor-vidare-title">
        Jämför {p.name} med andra förvaltare
      </h2>
      <ul className="rel-links">
        {CATEGORIES.filter((c) => p[c]).map((c) => (
          <li key={c}>
            <Link className="link" href={CATEGORY[c].path}>
              Alla förvaltare för {CATEGORY[c].label.toLowerCase()} i brf
            </Link>
          </li>
        ))}
        {peer && (
          <li>
            <Link className="link" href={`/jamfor?kategori=${cat}&forvaltare=${p.slug},${peer.slug}`}>
              {p.name} och {peer.name} sida vid sida
            </Link>
          </li>
        )}
        <li>
          <Link className="link" href="/prisguide">
            Vad kostar en brf förvaltare?
          </Link>
        </li>
        {guides.map((g) => (
          <li key={g.slug}>
            <Link className="link" href={`/kunskap/${g.slug}`}>
              {plainText(g.title)}
            </Link>
          </li>
        ))}
      </ul>
      {places.length > 0 && (
        <>
          <h3 className="h4 rel-sub">Orter som {p.name} nämner</h3>
          <ul className="rel-chips">
            {places.map(([slug, name]) => (
              <li key={slug}>
                <Link href={`/forvaltare-i/${slug}`}>Brf förvaltare i {name}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Andra förvaltare med samma huvudtjänst. Svarar på sökningar som "alternativ till HSB". Ordningen är kundnöjdhet, sedan namn. */
function Alternatives({ p }: { p: Provider }) {
  const data = getCompareData();
  const cat: Category = p.ekonomisk ? "ekonomisk" : "teknisk";
  const n = 50;
  const others = data.rows[cat]
    .filter((r) => r.slug !== p.slug)
    .sort((a, b) => (b.rating?.value ?? -1) - (a.rating?.value ?? -1) || a.name.localeCompare(b.name, "sv"));
  if (others.length === 0) return null;
  return (
    <section className="pcat" id="alternativ" aria-labelledby="alternativ-title">
      <h2 className="h2 pcat-title" id="alternativ-title">
        Alternativ till {p.name}
      </h2>
      <p className="muted">
        Andra förvaltare av {CATEGORY[cat].label.toLowerCase()} i jämförelsen, med pris för {n} lägenheter och betyg från kunder. Bäst betyg först.
      </p>
      <ul className="alt-list">
        {others.map((r) => {
          const pr = cat === "ekonomisk" ? priceRow({ slug: r.slug, name: r.name, pricing: r.pricing }, n) : null;
          return (
            <li key={r.slug}>
              <Link className="alt-name" href={`/forvaltare/${r.slug}`}>
                {r.name}
              </Link>
              <span className="alt-facts">
                {pr && pr.perYear !== null ? `${priceLabel(pr, pr.perYear, "year")} per år` : "Pris på offert"}
                <span aria-hidden="true"> · </span>
                {r.rating ? `${starText(r.rating.value)} av 5 stjärnor` : "Inget betyg ännu"}
                {r.region ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    {r.region}
                  </>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const SITE_NAME = { reco: "Reco", trustpilot: "Trustpilot", google: "Google", egen: "förvaltarens egen kundportal", nki: "Prognoscentret" } as const;

/** Betyg som finns men inte ligger till grund för stjärnorna, i vardagligt språk. */
function otherRatings(ov: ReturnType<typeof overviewRows>[number]) {
  return ov.ratings
    .filter((r) => !(ov.rating && r.url === ov.rating.url))
    .map((r, i) => {
      const value = r.scale === 100 ? starText(r.value / 20) : starText(r.value);
      if (r.scale === 100) return { key: `${r.kind}${i}`, text: `${value} av 5 i mätningen bland brf-styrelser${r.year ? ` ${r.year}` : ""}.`, url: r.url, checked: r.checked };
      const why = r.ownClaim ? "enligt förvaltaren själv" : r.count !== null && r.count < MIN_REVIEWS ? `från bara ${r.count} omdömen` : "";
      return { key: `${r.kind}${i}`, text: `${value} av 5 på ${SITE_NAME[r.kind]}${why ? `, ${why}` : ""}.`, url: r.url, checked: r.checked };
    });
}
