// Ett betyg per förvaltare, på samma skala som folk känner igen: 1 till 5 stjärnor.
// Ren logik utan beroenden, testad i scripts/rating.test.mjs.
import type { Provider } from "./types.ts";

/** Minsta antal omdömen för att ett betyg från en omdömessajt ska visas. Färre säger för lite. */
export const MIN_REVIEWS = 20;

export interface Stars {
  /** 1 till 5 med en decimal. */
  value: number;
  /** reco: snittet av omdömen på Reco. survey: Prognoscentrets mätning bland brf-styrelser, omräknad till 1 till 5. */
  basis: "reco" | "survey";
  /** Antal omdömen, bara för reco. */
  count: number | null;
  /** Mätår, bara för survey. */
  year: number | null;
  /** Kort förklaring som syns under stjärnorna. */
  label: string;
  /** Längre förklaring för den som vill veta hur betyget räknats. */
  detail: string;
  url: string;
  checked: string;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Betyget väljs i den här ordningen:
 * 1. Oberoende omdömen på Reco, om det finns minst 20.
 * 2. Prognoscentrets mätning bland brf-styrelser. Den ges på en skala 0 till 100 och delas med 20.
 * Betyg som förvaltaren själv anger, och betyg med för få omdömen, används inte.
 */
export function starRating(p: Pick<Provider, "facts" | "sources">): Stars | null {
  const src = (id: string) => {
    const s = p.sources.find((x) => x.id === id);
    if (!s) throw new Error(`Källa ${id} saknas`);
    return s;
  };
  const independent = p.facts.ratings.filter((r) => r.by !== "förvaltaren");

  const reco = independent.filter((r) => r.kind === "reco" && r.scale === 5 && (r.count ?? 0) >= MIN_REVIEWS).sort((a, b) => (b.count ?? 0) - (a.count ?? 0))[0];
  if (reco) {
    const s = src(reco.source);
    return {
      value: round1(reco.value),
      basis: "reco",
      count: reco.count ?? null,
      year: null,
      label: `${(reco.count ?? 0).toLocaleString("sv-SE")} omdömen`,
      detail: `Snittet av ${(reco.count ?? 0).toLocaleString("sv-SE")} omdömen på Reco.`,
      url: s.url,
      checked: s.checked,
    };
  }

  const survey = independent.filter((r) => r.kind === "nki" && r.scale === 100).sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  if (survey) {
    const s = src(survey.source);
    return {
      value: round1(Math.min(5, Math.max(1, survey.value / 20))),
      basis: "survey",
      count: null,
      year: survey.year ?? null,
      label: `Styrelsernas betyg${survey.year ? ` ${survey.year}` : ""}`,
      detail: `Prognoscentrets mätning bland brf-styrelser${survey.year ? ` ${survey.year}` : ""}, omräknad till 1 till 5 (${survey.value} av 100).`,
      url: s.url,
      checked: s.checked,
    };
  }
  return null;
}

/** "3,8" */
export const starText = (v: number) => v.toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
