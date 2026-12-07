import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SPAIN, headline, placeFor } from "../place.mjs";

const COSTA_BLANCA = { en: "on the Costa Blanca", es: "de la Costa Blanca" };
const COSTA_DEL_SOL = { en: "on the Costa del Sol", es: "de la Costa del Sol" };

test("a visitor with no location, or from outside Spain, reads Spain", () => {
    assert.deepEqual(placeFor(undefined), SPAIN);
    assert.deepEqual(placeFor({}), SPAIN);
    assert.deepEqual(placeFor({ country: "GB", regionCode: "ENG", city: "London" }), SPAIN);
});

test("a town on a costa names the costa, whatever its spelling", () => {
    assert.deepEqual(placeFor({ country: "ES", regionCode: "VC", city: "Benidorm" }), COSTA_BLANCA);
    assert.deepEqual(placeFor({ country: "ES", regionCode: "VC", city: "Jávea" }), COSTA_BLANCA);
    assert.deepEqual(placeFor({ country: "ES", regionCode: "VC", city: "Xàbia" }), COSTA_BLANCA);
    assert.deepEqual(placeFor({ country: "ES", regionCode: "AN", city: "Marbella" }), COSTA_DEL_SOL);
    assert.deepEqual(placeFor({ country: "ES", regionCode: "AN", city: "Benalmádena" }), COSTA_DEL_SOL);
});

test("a town is only read inside its own region", () => {
    // A Valencia-region town name reported in another region is not trusted
    assert.notDeepEqual(placeFor({ country: "ES", regionCode: "AN", city: "Benidorm" }), COSTA_BLANCA);
});

test("elsewhere in a coastal region names the region", () => {
    assert.deepEqual(placeFor({ country: "ES", regionCode: "VC", city: "Valencia" }), { en: "in the Valencia region", es: "de la Comunidad Valenciana" });
    assert.deepEqual(placeFor({ country: "ES", regionCode: "AN", city: "Sevilla" }), { en: "in Andalusia", es: "de Andalucía" });
    assert.deepEqual(placeFor({ country: "ES", regionCode: "IB" }), { en: "in the Balearic Islands", es: "de las Islas Baleares" });
    assert.deepEqual(placeFor({ country: "ES", regionCode: "CN" }), { en: "in the Canary Islands", es: "de Canarias" });
});

test("Madrid and the rest of Spain read Spain", () => {
    // Spanish mobile networks often place a phone in Madrid wherever it is
    assert.deepEqual(placeFor({ country: "ES", regionCode: "MD", city: "Madrid" }), SPAIN);
    assert.deepEqual(placeFor({ country: "ES", regionCode: "CL", city: "Valladolid" }), SPAIN);
});

test("the headline carries the place in both languages", () => {
    const h = headline(COSTA_BLANCA);
    assert.equal(h.title.en, "Sonco – The real estate platform for agencies on the Costa Blanca");
    assert.equal(h.title.es, "Sonco – La plataforma inmobiliaria para agencias de la Costa Blanca");
    assert.equal(h.h1.en, "<em>The</em> real estate platform for agencies on the Costa Blanca");
    assert.equal(h.h1.es, "<em>La</em> plataforma inmobiliaria para agencias de la Costa Blanca");
    assert.match(h.description.en, /for estate agencies on the Costa Blanca\./);
    assert.match(h.description.es, /para agencias inmobiliarias de la Costa Blanca\./);
});

// What a visitor with no location gets, and what a search engine indexes, is
// the markup itself: it must be the Spain headline, or the two drift apart
test("index.html ships the Spain headline", () => {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    const text = (s) => s.replaceAll("&amp;", "&").replaceAll("&ndash;", "–").replace(/\s+/g, " ").trim();
    const h = headline(SPAIN);

    const title = html.match(/<title\s+data-es="([^"]*)">([^<]*)<\/title>/);
    assert.equal(text(title[2]), h.title.en);
    assert.equal(text(text(title[1])), h.title.es);

    const meta = html.match(/<meta\s+name="description"\s+content="([^"]*)"\s+data-es-content="([^"]*)">/);
    assert.equal(text(meta[1]), h.description.en);
    assert.equal(text(meta[2]), h.description.es);

    const h1 = html.match(/<h1[^>]*?data-es="([^"]*)"[^>]*>(.*?)<\/h1>/s);
    assert.equal(text(h1[2]), h.h1.en);
    assert.equal(text(h1[1]), h.h1.es);
});
