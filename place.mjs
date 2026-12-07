/* Where a visitor is, as the homepage's headline names it, from Cloudflare's
   reading of their IP (request.cf). Pure, so test/ covers it.

   A town on a costa names the costa, elsewhere in a coastal region names the
   region, and anything else, including no location at all, reads Spain. A
   wrong place reads worse than a general one, so only what IP location gets
   right is named: a town is trusted only inside its own region, and Madrid is
   never named, because Spanish mobile networks place phones there wherever
   they are. Search engines crawl from outside Spain and index Spain. */

export const SPAIN = { en: "in Spain", es: "en España" };

const COSTAS = {
    VC: {
        place: { en: "on the Costa Blanca", es: "de la Costa Blanca" },
        towns: ["alicante", "alacant", "elche", "elx", "benidorm", "torrevieja", "orihuela", "orihuela costa", "denia", "javea", "xabia", "altea", "calpe", "calp", "moraira", "teulada", "benissa", "villajoyosa", "la vila joiosa", "santa pola", "guardamar del segura", "pilar de la horadada", "el campello", "san vicente del raspeig", "sant vicent del raspeig", "finestrat", "l'alfas del pi", "alfaz del pi", "pego", "elda", "petrer", "alcoy", "alcoi", "villena", "novelda", "crevillent", "rojales", "ciudad quesada"],
    },
    AN: {
        place: { en: "on the Costa del Sol", es: "de la Costa del Sol" },
        towns: ["malaga", "marbella", "estepona", "fuengirola", "benalmadena", "torremolinos", "mijas", "nerja", "manilva", "casares", "rincon de la victoria", "velez-malaga", "torre del mar", "benahavis", "san pedro de alcantara", "alhaurin de la torre", "alhaurin el grande", "coin"],
    },
};

const REGIONS = {
    VC: { en: "in the Valencia region", es: "de la Comunidad Valenciana" },
    AN: { en: "in Andalusia", es: "de Andalucía" },
    IB: { en: "in the Balearic Islands", es: "de las Islas Baleares" },
    CN: { en: "in the Canary Islands", es: "de Canarias" },
    MC: { en: "in Murcia", es: "de la Región de Murcia" },
    CT: { en: "in Catalonia", es: "de Cataluña" },
};

// "Jávea", "JAVEA" and "Xàbia" all reach the list's spelling
const normalise = (name) => name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export function placeFor(cf) {
    if (cf?.country !== "ES") return SPAIN;
    const costa = COSTAS[cf.regionCode];
    if (costa && cf.city && costa.towns.includes(normalise(cf.city))) return costa.place;
    return REGIONS[cf.regionCode] ?? SPAIN;
}

export function headline(place) {
    return {
        title: {
            en: `Sonco – The real estate platform for agencies ${place.en}`,
            es: `Sonco – La plataforma inmobiliaria para agencias ${place.es}`,
        },
        h1: {
            en: `<em>The</em> real estate platform for agencies ${place.en}`,
            es: `<em>La</em> plataforma inmobiliaria para agencias ${place.es}`,
        },
        description: {
            en: `Listings, contacts, portal publishing and your website in one place, for estate agencies ${place.en}. Built by a local estate agent.`,
            es: `Inmuebles, contactos, publicación en portales y tu web en un solo lugar, para agencias inmobiliarias ${place.es}. Creado por un agente inmobiliario de aquí.`,
        },
    };
}
