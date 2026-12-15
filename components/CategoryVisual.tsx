"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCompare } from "./CompareProvider";
import { ArrowIcon } from "./icons";
import { ProviderLogo } from "./ProviderLogo";
import { Rating } from "./Stars";
import type { CompareRow } from "@/lib/compare";
import { num } from "@/lib/format";
import { priceRow, type PriceRow } from "@/lib/price";
import { priceLabel, VAT_TEXT } from "@/lib/price-label";

// Den visuella delen av kategorisidorna: nyckeltal, prisdiagram och ett kort per förvaltare.
// Allt räknas ur samma data som tabellerna, som finns kvar längre ned för den som vill se varje uppgift.

const priceOf = (r: CompareRow, n: number): PriceRow => priceRow({ slug: r.slug, name: r.name, pricing: r.pricing }, n);

/** Fyra siffror överst som sammanfattar läget för vald ort och storlek. */
export function CategoryStats() {
  const { shown, n, category } = useCompare();
  const rows = shown.map((s) => s.row);
  const prices = rows.map((r) => priceOf(r, n).perYear).filter((v): v is number => v !== null);
  const notice = rows.filter((r) => r.notice).length;
  const rated = rows.filter((r) => r.rating).length;
  const low = prices.length > 0 ? Math.min(...prices) : null;
  const high = prices.length > 1 ? Math.max(...prices) : null;

  const tiles = [
    { k: "Förvaltare", v: String(rows.length), sub: "i jämförelsen" },
    { k: "Anger pris", v: `${prices.length} av ${rows.length}`, sub: "resten lämnar offert" },
    category === "ekonomisk"
      ? { k: `Lägsta publicerade pris, ${n} lgh`, v: low === null ? "Inget" : `${num(low)} kr`, sub: high === null ? "per år" : `per år, högsta ${num(high)} kr` }
      : { k: "Har betyg från kunder", v: `${rated} av ${rows.length}`, sub: "1 till 5 stjärnor" },
    { k: "Anger uppsägningstid", v: `${notice} av ${rows.length}`, sub: "på sina egna sidor" },
  ];

  return (
    <dl className="cv-stats">
      {tiles.map((t) => (
        <div key={t.k} className="cv-stat">
          <dt>{t.k}</dt>
          <dd>
            <strong>{t.v}</strong>
            <span>{t.sub}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Liggande staplar för de förvaltare som anger ett pris, billigast först. Övriga står under som namn. */
export function PriceChart() {
  const { shown, n, category } = useCompare();
  const rows = shown.map((s) => ({ r: s.row, p: priceOf(s.row, n) }));
  const priced = rows.filter((x) => x.p.perYear !== null).sort((a, b) => (a.p.perYear ?? 0) - (b.p.perYear ?? 0));
  const offer = rows.filter((x) => x.p.perYear === null);
  const max = Math.max(1, ...priced.map((x) => x.p.perYear ?? 0));

  if (priced.length === 0) {
    return (
      <div className="cv-chart cv-chart-empty">
        <p className="cv-chart-title">Pris</p>
        <p>
          Ingen av förvaltarna anger ett pris för {category === "teknisk" ? "teknisk förvaltning" : `${n} lägenheter`} på sin webbplats. Priset beror på fastigheten, så be om offert på samma underlag
          från flera.
        </p>
      </div>
    );
  }

  return (
    <figure className="cv-chart">
      <figcaption className="cv-chart-title">
        Pris per år för {n} lägenheter <span>enligt förvaltarnas egna uppgifter</span>
      </figcaption>
      <ol className="cv-bars">
        {priced.map(({ r, p }) => (
          <li key={r.slug} className="cv-bar-row">
            <Link className="cv-bar-name" href={`/forvaltare/${r.slug}`}>
              {r.name}
            </Link>
            <span className="cv-bar-track" aria-hidden="true">
              <span className="cv-bar-fill" style={{ width: `${((p.perYear ?? 0) / max) * 100}%` }} />
            </span>
            <span className="cv-bar-value">
              {priceLabel(p, p.perYear ?? 0, "year")}
            </span>
            <span className="cv-bar-note">
              {p.basis}, {VAT_TEXT[p.vat]}
            </span>
          </li>
        ))}
      </ol>
      {offer.length > 0 && (
        <p className="cv-offer">
          <span className="cv-offer-k">Pris på offert</span> {offer.map((x) => x.r.name).join(", ")}
        </p>
      )}
    </figure>
  );
}

type Sort = "name" | "price" | "rating";
const SORTS: { key: Sort; label: string }[] = [
  { key: "name", label: "Namn" },
  { key: "price", label: "Lägst pris" },
  { key: "rating", label: "Bäst betyg" },
];

/** Ett kort per förvaltare med det viktigaste: pris, betyg från kunder och var de finns. */
export function ProviderCards() {
  const { shown, n, ort } = useCompare();
  const [sort, setSort] = useState<Sort>("name");

  const list = useMemo(() => {
    const rows = shown.map((s) => ({ ...s, price: priceOf(s.row, n) }));
    const last = (v: number | null) => (v === null ? Number.POSITIVE_INFINITY : v);
    if (sort === "price") return [...rows].sort((a, b) => last(a.price.perYear) - last(b.price.perYear));
    if (sort === "rating") return [...rows].sort((a, b) => (b.row.rating?.value ?? -1) - (a.row.rating?.value ?? -1));
    return rows;
  }, [shown, n, sort]);

  if (shown.length === 0) return <p className="cv-empty">Ingen förvaltare nämner orten {ort.trim()} på sidorna vi läste.</p>;

  return (
    <>
      <div className="pc-sort" role="group" aria-label="Sortera förvaltarna">
        <span className="pc-sort-k">Sortera</span>
        <div className="seg">
          {SORTS.filter((s) => s.key !== "price" || list.some((x) => x.price.perYear !== null)).map((s) => (
            <button key={s.key} type="button" className="seg-btn" aria-pressed={sort === s.key} onClick={() => setSort(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <ul className="pc-grid">
        {list.map(({ row: r, price: p }) => {
          return (
            <li key={r.slug} className="pc">
              <div className="pc-head">
                <Link className="pc-id logo-link" href={`/forvaltare/${r.slug}`}>
                  <ProviderLogo name={r.name} logo={r.logo} size="sm" />
                  <span className="pc-name">{r.name}</span>
                </Link>
                {r.region && <span className="pc-pill">{r.region}</span>}
              </div>

              <div className="pc-price">
                {p.perYear !== null ? (
                  <>
                    <strong>{priceLabel(p, p.perYear, "year")}</strong>
                    <span>
                      per år, {n} lgh. {p.basis}
                    </span>
                  </>
                ) : (
                  <>
                    <strong className="pc-muted">Pris på offert</strong>
                    <span>{r.pricedExtras[0] ? `Tillägg med pris: ${r.pricedExtras[0].label}` : "Inget pris på sidan"}</span>
                  </>
                )}
              </div>

              <div className="pc-rating">
                <span className="pc-k">Betyg från kunder</span>
                <Rating rating={r.rating} />
              </div>

              <ul className="pc-facts">
                <li>{r.coverage.scope === "national" ? "Finns i hela landet" : r.coverage.scope === "regional" ? (r.region ? `Finns i ${r.region}` : `Finns i ${r.coverage.places.slice(0, 2).join(", ")}${r.coverage.places.length > 2 ? " med flera" : ""}`) : "Område anges inte"}</li>
                <li>{r.notice ? "Uppsägningstiden står på deras sida" : "Fråga om uppsägningstiden"}</li>
                {r.levelNames.length > 1 && <li>{r.levelNames.length} paket att välja mellan</li>}
              </ul>

              <Link className="pc-go" href={`/forvaltare/${r.slug}`}>
                Se profil <ArrowIcon size={12} />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
