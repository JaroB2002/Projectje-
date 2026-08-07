// =========================================================
// Per-pagina SEO: titel + meta description bijwerken.
//
// Dit raakt niet aan de kernbeperking van een SPA (Google's eerste
// crawl-golf ziet de server-HTML, pas de tweede golf ziet JS-wijzigingen
// zoals deze) — maar het kost niets, helpt bij de tweede rendering-golf,
// en zorgt sowieso voor een correct browsertabblad per pagina.
// =========================================================
const SITE_NAME = "aanwezig.be";
const DEFAULT_DESCRIPTION =
  "Maak in enkele minuten een gratis online aanwezigheidslijst voor je feest, verjaardag, BBQ of evenement. Verstuur 1 link, en je gasten laten zelf weten of ze komen.";

export function injectFaqSchema() {
  const faq = [
    { q: "Is aanwezig.be gratis?", a: "Ja, volledig. Je kan gratis een account maken en onbeperkt evenementen aanmaken." },
    { q: "Heeft mijn gast een account nodig?", a: "Nee. Wie de link krijgt, kan meteen zijn aanwezigheid doorgeven zonder te registreren." },
    { q: "Kan ik mijn antwoord nog wijzigen?", a: "Ja, via de persoonlijke link die je na het invullen krijgt kan je je antwoord op elk moment aanpassen." },
    { q: "Voor welke evenementen kan ik dit gebruiken?", a: "Voor eender welk moment waarbij je wil weten wie er komt: verjaardagen, BBQ's, huiswarmings, bruiloften, teamevents, buurtfeesten, en meer." },
  ];

  let script = document.getElementById("faq-schema");
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "faq-schema";
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  });
}

export function setPageMeta(title, description) {
  document.title = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — De online aanwezigheidslijst`;

  const desc = description || DEFAULT_DESCRIPTION;
  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement("meta");
    metaDesc.setAttribute("name", "description");
    document.head.appendChild(metaDesc);
  }
  metaDesc.setAttribute("content", desc);

  let ogTitle = document.querySelector('meta[property="og:title"]');
  if (!ogTitle) {
    ogTitle = document.createElement("meta");
    ogTitle.setAttribute("property", "og:title");
    document.head.appendChild(ogTitle);
  }
  ogTitle.setAttribute("content", document.title);

  let ogDesc = document.querySelector('meta[property="og:description"]');
  if (!ogDesc) {
    ogDesc = document.createElement("meta");
    ogDesc.setAttribute("property", "og:description");
    document.head.appendChild(ogDesc);
  }
  ogDesc.setAttribute("content", desc);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", location.origin + location.pathname);
}
