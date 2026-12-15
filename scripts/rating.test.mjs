import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { starRating, MIN_REVIEWS } from "../lib/rating.ts";

const src = [{ id: "s1", url: "https://exempel.se/a", checked: "2026-11-06" }];
const p = (ratings) => ({ facts: { ratings }, sources: src });
const reco = (value, count, by = "oberoende") => ({ kind: "reco", value, scale: 5, count, by, source: "s1", text: "" });
const nki = (value, year) => ({ kind: "nki", value, scale: 100, year, by: "oberoende", source: "s1", text: "" });

test("Omdömen på Reco med minst 20 omdömen går före mätningen", () => {
  const r = starRating(p([nki(74, 2025), reco(4.4, 116)]));
  assert.equal(r.value, 4.4);
  assert.equal(r.basis, "reco");
});

test("Mätningen räknas om till 1 till 5 när Reco saknas eller har för få omdömen", () => {
  const r = starRating(p([reco(1.4, MIN_REVIEWS - 1), nki(78, 2025)]));
  assert.equal(r.value, 3.9);
  assert.equal(r.basis, "survey");
});

test("Förvaltarens egna betyg räknas inte", () => {
  assert.equal(starRating(p([reco(4.4, 500, "förvaltaren")])), null);
});

test("Alla förvaltare i datan får ett betyg mellan 1 och 5 eller inget alls", () => {
  for (const f of fs.readdirSync("data/providers")) {
    const prov = JSON.parse(fs.readFileSync(`data/providers/${f}`, "utf8"));
    const r = starRating(prov);
    if (r) assert.ok(r.value >= 1 && r.value <= 5, `${f}: ${r.value}`);
  }
});
