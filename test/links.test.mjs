import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

const PAGES = ["index.html", "404.html", "privacy-policy.html", "terms-of-use.html", "data-processing-agreement.html", "brand/index.html"];
const read = (page) => readFileSync(new URL(`../${page}`, import.meta.url), "utf8");
const root = new URL("../", import.meta.url);

// What `npm run dist` names, which is all that reaches the live site
const shipped = JSON.parse(read("package.json")).scripts.dist.match(/cp -R (.*) dist\//)[1].split(" ");

// "/brand/" → "brand/index.html", "/" → "index.html"
function fileFor(path) {
    const file = path.slice(1);
    return file === "" || file.endsWith("/") ? `${file}index.html` : file;
}

for (const page of PAGES) {
    test(`every local link on ${page} leads to a file that ships`, () => {
        const links = [...read(page).matchAll(/\s(?:href|src)="(\/[^"]*)"/g)].map((match) => match[1]);
        assert.notEqual(links.length, 0);
        for (const link of links) {
            const [path, anchor] = link.replace(/\?[^#]*/, "").split("#");
            const file = fileFor(path);
            assert.ok(existsSync(new URL(file, root)) && statSync(new URL(file, root)).isFile(), `${link} is not a file`);
            assert.ok(shipped.includes(file.split("/")[0]), `${link} is not in npm run dist`);
            if (anchor) assert.ok(read(file).includes(`id="${anchor}"`), `${link} has no such section`);
        }
    });
}

test("every page with a footer links the brand page from it", () => {
    for (const page of PAGES) {
        const footer = read(page).split("<footer")[1];
        if (footer) assert.ok(footer.includes('href="/brand/"'), page);
    }
});

test("a question sent without a script comes back to the form, where its answer is", () => {
    const sections = [...read("worker.mjs").matchAll(/answer\(\d+, .*, "([^"]+)"\)/g)].map((match) => match[1]);
    assert.ok(sections.includes("/#sent"));
    for (const section of sections) {
        assert.match(section, /^\/#/);
        assert.ok(read("index.html").includes(`id="${section.slice(2)}"`), `${section} is not on the homepage`);
    }
});

test("every path the Worker answers reaches it before the assets do", () => {
    const first = JSON.parse(read("wrangler.jsonc").match(/"run_worker_first": (\[[^\]]*\])/)[1]);
    const answered = [...read("worker.mjs").matchAll(/url\.pathname [!=]== "([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(first.toSorted(), answered.toSorted());
});
