import Link from "next/link";
import { CategoryLabel, OpennessLead } from "./CategoryText";
import { CategoryStats, PriceChart, ProviderCards } from "./CategoryVisual";
import { CompareBar } from "./CompareBar";
import { CompareProvider } from "./CompareProvider";
import { FeatureMatrix } from "./FeatureMatrix";
import { ArrowIcon } from "./icons";
import { KeyFactsTable } from "./KeyFactsTable";
import { OpennessMatrix } from "./OpennessMatrix";
import { PageHead } from "./PageHead";
import { PostMore } from "./PostMore";
import { ProviderListLd } from "./ProviderListLd";
import { JsonLd } from "./JsonLd";
import { Rich } from "./PostBody";
import { buildCompareData } from "@/lib/compare";
import { num } from "@/lib/format";
import { plainText } from "@/lib/post-text";
import { priceRow } from "@/lib/price";
import { starText } from "@/lib/rating";
import { getCompareData, getProviders } from "@/lib/data";
import { pricedCount } from "@/lib/matrix";
import { QUESTIONS } from "@/lib/offer";
import { CATEGORY, withBlock } from "@/lib/schema";
import type { Category } from "@/lib/types";

/** Hela jämförelsen för en kategori: filter, nyckeluppgifter, tjänstematris och öppenhet. */
/** Artiklar som hör till kategorin, längst ned på sidan. */
const READ_MORE: Record<Category, string[]> = {
  ekonomisk: ["vad-ingar-i-ekonomisk-forvaltning", "k3-brf", "bostadsrattsregistret"],
  teknisk: ["vad-ar-teknisk-forvaltning", "vad-kostar-teknisk-forvaltning", "underhallsplan-brf"],
};

/** Text och frågor om kategorin. Siffrorna räknas ur samma data som korten, så att texten aldrig säger emot dem. */
function categoryCopy(category: Category, rows: ReturnType<typeof buildCompareData>["rows"]["ekonomisk"]) {
  const n = 50;
  const total = rows.length;
  const prices = rows
    .map((r) => ({ r, p: priceRow({ slug: r.slug, name: r.name, pricing: r.pricing }, n) }))
    .filter((x) => x.p.perYear !== null)
    .sort((a, b) => (a.p.perYear ?? 0) - (b.p.perYear ?? 0));
  const rated = rows.filter((r) => r.rating).sort((a, b) => (b.rating?.value ?? 0) - (a.rating?.value ?? 0));
  const noticeCount = rows.filter((r) => r.notice).length;
  const noticeText = noticeCount === 0 ? `Ingen av de ${total} förvaltarna skriver ut uppsägningstiden för sitt avtal.` : `${noticeCount} av ${total} förvaltare skriver ut uppsägningstiden för sitt avtal.`;
  const stars = (v: number) => `${starText(v)} av 5`;
  const topNki = rated.length > 0 ? `${rated[0].name} har bäst betyg från kunderna, ${stars(rated[0].rating?.value ?? 0)}${rated.length > 1 ? `, följt av ${rated[1].name} med ${stars(rated[1].rating?.value ?? 0)}` : ""}.` : "";

  if (category === "ekonomisk") {
    const priceText =
      prices.length > 0
        ? `${prices.length} av ${total} förvaltare anger ett pris. För ${n} lägenheter ligger det mellan ${num(prices[0].p.perYear ?? 0)} och ${num(prices[prices.length - 1].p.perYear ?? 0)} kr per år. Övriga lämnar pris på offert.`
        : `Ingen av de ${total} förvaltarna anger ett pris. Priset får ni genom offert.`;
    return {
      title: "Ekonomisk förvaltning för brf i korthet",
      paras: [
        `Ekonomisk förvaltning betyder att en förvaltare sköter föreningens bokföring, avisering av avgifter, leverantörsfakturor, budget, bokslut och årsredovisning. Styrelsen har kvar ansvaret och attesterar fakturorna. Läs mer i [vad som ingår i ekonomisk förvaltning](/kunskap/vad-ingar-i-ekonomisk-forvaltning).`,
        `${priceText} Se [ekonomisk förvaltning brf pris](/prisguide) för er storlek och [vilken förvaltare som är billigast](/kunskap/billigaste-forvaltaren-brf).`,
        `${noticeText} ${topNki} Betygen kommer från omdömen på Reco och från [en mätning bland brf-styrelser](/kunskap/basta-forvaltaren-brf).`,
      ],
      faq: [
        { q: "Vad kostar ekonomisk förvaltning för en brf?", a: `${priceText} Mindre föreningar betalar mer per lägenhet. Räkna på er storlek i [prisguiden](/prisguide).` },
        { q: "Vad ingår i ekonomisk förvaltning?", a: "Normalt löpande bokföring, leverantörsfakturor, avisering av avgifter, budget, bokslut, årsredovisning och deklaration. Överlåtelser, pantnoteringar och flerårsbudget kostar ofta extra. Se [vad som ingår](/kunskap/vad-ingar-i-ekonomisk-forvaltning)." },
        ...(topNki ? [{ q: "Vilken ekonomisk förvaltare har nöjdast kunder?", a: `${topNki} Betygen är 1 till 5 stjärnor från omdömen på Reco eller en mätning bland brf-styrelser. Se [bästa förvaltaren för brf](/kunskap/basta-forvaltaren-brf).` }] : []),
        { q: "Hur byter vi ekonomisk förvaltare?", a: "Kontrollera uppsägningstiden i ert avtal, be minst tre förvaltare om offert på samma underlag, besluta i styrelsen och säg upp skriftligt. Alla steg finns i [Så byter ni förvaltare](/byta-forvaltare)." },
      ],
    };
  }
  return {
    title: "Teknisk förvaltning för brf i korthet",
    paras: [
      `Teknisk förvaltning är stödet till styrelsen i frågor om fastigheten: underhållsplan, tillsyn, besiktningar, upphandling av entreprenörer och myndighetskrav. Fastighetsskötsel, den dagliga driften, säljs ofta separat. Läs mer i [vad teknisk förvaltning är](/kunskap/vad-ar-teknisk-forvaltning).`,
      `${prices.length === 0 ? `Ingen av de ${total} förvaltarna anger ett pris för teknisk förvaltning.` : `${prices.length} av ${total} förvaltare anger ett pris.`} Priset beror på fastighetens storlek, skick och vilka tjänster som ska ingå. Se [vad teknisk förvaltning kostar](/kunskap/vad-kostar-teknisk-forvaltning) och [hur ni begär offert på teknisk förvaltning](/kunskap/offert-teknisk-forvaltning).`,
      `${noticeText} ${topNki}`,
    ],
    faq: [
      { q: "Vad kostar teknisk förvaltning för en brf?", a: "Ingen av förvaltarna i jämförelsen skriver ut pris för själva tjänsten. Priset beror på fastighetens storlek, skick och vilka tjänster som ska ingå. Se [vad teknisk förvaltning kostar](/kunskap/vad-kostar-teknisk-forvaltning)." },
      { q: "Vad är skillnaden mellan teknisk förvaltning och fastighetsskötsel?", a: "Teknisk förvaltning handlar om att planera och följa upp fastigheten på lång sikt. Fastighetsskötsel är den dagliga driften, som ronderingar, lampbyten och enklare felanmälningar. Se [vad teknisk förvaltning är](/kunskap/vad-ar-teknisk-forvaltning)." },
      { q: "Hur begär vi offert på teknisk förvaltning?", a: "Bestäm vad som ska ingå, skriv ett tydligt underlag och skicka samma underlag till minst tre förvaltare. Se [offert på teknisk förvaltning](/kunskap/offert-teknisk-forvaltning)." },
      ...(topNki ? [{ q: "Vilken teknisk förvaltare har nöjdast kunder?", a: `${topNki} Betyget gäller förvaltaren som helhet, inte bara teknisk förvaltning.` }] : []),
    ],
  };
}

export function CategoryView({ category }: { category: Category }) {
  const providers = getProviders();
  const compare = getCompareData();
  const total = withBlock(providers, category).length;
  const priced = pricedCount(providers, category);
  const label = CATEGORY[category].label;
  const otherCategory: Category = category === "ekonomisk" ? "teknisk" : "ekonomisk";
  const copy = categoryCopy(category, compare.rows[category]);

  const priceSentence =
    priced === 0
      ? "Ingen av dem anger något pris för själva tjänsten på sin webbplats, så priset får ni genom offert."
      : `${priced} av dem anger något pris på sin webbplats. Resten svarar på förfrågan.`;

  return (
    <>
      <ProviderListLd name={`Förvaltare av ${label.toLowerCase()} för bostadsrättsföreningar`} items={withBlock(providers, category).map((x) => x.provider)} />
      <PageHead
        title={`${label} för brf`}
        lead={`${CATEGORY[category].what} Här jämförs ${total} förvaltare på det de själva skriver. ${priceSentence}`}
        crumbs={[{ href: CATEGORY[category].path, label }]}
      />

      <CompareProvider data={compare} initialCategory={category} lockCategory>
        <div className="hub-region">
          <CompareBar />

          <section className="hub" id="oversikt" aria-labelledby="cv-title">
            <div className="container">
              <h2 className="sr-only" id="cv-title">
                Översikt
              </h2>
              <CategoryStats />
              <PriceChart />
            </div>
          </section>

          <section className="hub" id="jamfor-aktorer" aria-labelledby="kf-title">
            <div className="container">
              <div className="hub-head">
                <h2 className="h3" id="kf-title">
                  Förvaltarna
                </h2>
                <p className="muted hub-lead">Ingen har betalat för sin plats. Tryck på ett kort för att se allt om förvaltaren.</p>
              </div>
              <ProviderCards />
              <details className="mx-adv">
                <summary>Visa alla uppgifter som tabell, med källor</summary>
                <KeyFactsTable />
              </details>
            </div>
          </section>

          <section className="hub hub-last" id="tjanster" aria-labelledby="fm-title">
            <div className="container">
              <div className="hub-head">
                <h2 className="h3" id="fm-title">
                  Tjänster inom <CategoryLabel lower />
                </h2>
                <p className="muted hub-lead">Hur många av förvaltarna som har varje tjänst. Tryck på en rad för att se vilka.</p>
              </div>
              <FeatureMatrix />
            </div>
          </section>

          <section className="band section" id="oppenhet" aria-labelledby="matrix-title">
            <div className="container">
              <div className="section-head center">
                <h2 className="h2" id="matrix-title">
                  Vad står på förvaltarnas webbplatser?
                </h2>
                <p className="lead">
                  <OpennessLead />
                </p>
              </div>
              <OpennessMatrix />
            </div>
          </section>
        </div>
      </CompareProvider>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: copy.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plainText(f.a) } })),
        }}
      />
      <section className="section-tight cat-copy" aria-labelledby="cat-copy-title">
        <div className="container-narrow">
          <h2 className="h3" id="cat-copy-title">
            {copy.title}
          </h2>
          {copy.paras.map((t) => (
            <p key={t} className="cat-copy-p">
              <Rich text={t} />
            </p>
          ))}
          <h2 className="h3 cat-faq-title" id="cat-faq">
            Vanliga frågor om {label.toLowerCase()}
          </h2>
          <dl className="post-faq cat-faq">
            {copy.faq.map((f) => (
              <div key={f.q}>
                <dt>{f.q}</dt>
                <dd>
                  <Rich text={f.a} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section-tight" aria-labelledby="ask-title">
        <div className="container-narrow">
          <h2 className="h3" id="ask-title">
            Frågor att ställa till alla
          </h2>
          <p className="muted ask-lead">Det som saknas i tabellerna ovan går att få svar på genom en offert. Ställ samma frågor till alla förvaltare, så går svaren att jämföra.</p>
          <ol className="ask-list">
            {QUESTIONS[category].map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
          <div className="ask-actions">
            <Link className="btn btn-dark" href={`/byta-forvaltare?mall=${category}#offert`}>
              Offertmall
              <span className="btn-icon">
                <ArrowIcon />
              </span>
            </Link>
            <Link className="link" href={CATEGORY[otherCategory].path}>
              {CATEGORY[otherCategory].label}
            </Link>
            <Link className="link" href="/jamfor">
              Jämför sida vid sida
            </Link>
          </div>
          <PostMore slugs={READ_MORE[category]} />
        </div>
      </section>
    </>
  );
}
