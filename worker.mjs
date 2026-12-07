/* POST /contact becomes an email; the homepage names where the visitor is;
   everything else is a static asset. */

import { EmailMessage } from "cloudflare:email";
import { FROM, buildMessage, validate } from "./contact.mjs";
import { headline, placeFor } from "./place.mjs";

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname === "/") return homepage(request, env);
        if (url.pathname !== "/contact") return env.ASSETS.fetch(request);
        if (request.method !== "POST") {
            return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
        }
        return handleContact(request, env, url.origin);
    },
};

// The markup ships the Spain headline; a visitor somewhere more particular
// gets that place instead, in both languages so the switcher keeps it
async function homepage(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (!response.ok || !response.body) return response;

    const h = headline(placeFor(request.cf));
    const rewritten = new HTMLRewriter()
        .on("title", {
            element(el) {
                el.setInnerContent(h.title.en);
                el.setAttribute("data-es", h.title.es);
            },
        })
        .on('meta[name="description"]', {
            element(el) {
                el.setAttribute("content", h.description.en);
                el.setAttribute("data-es-content", h.description.es);
            },
        })
        .on("h1", {
            element(el) {
                el.setInnerContent(h.h1.en, { html: true });
                el.setAttribute("data-es", h.h1.es);
            },
        })
        .transform(response);

    // The page now differs by visitor: no shared cache may keep one person's
    // version for the next, and the file's ETag no longer describes it
    const headers = new Headers(rewritten.headers);
    headers.set("Cache-Control", "private, no-cache");
    headers.delete("ETag");
    return new Response(rewritten.body, { status: rewritten.status, headers });
}

async function handleContact(request, env, origin) {
    // The page's script gets JSON; a no-script post gets a redirect
    const json = (request.headers.get("Accept") || "").includes("application/json");
    const answer = (status, body, path) => {
        if (json) {
            return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
        }
        return status < 400
            ? Response.redirect(new URL(path, origin).toString(), 303)
            : new Response("Please go back and check the form.", { status, headers: { "Content-Type": "text/plain" } });
    };

    let data = {};
    try {
        data = Object.fromEntries(await request.formData());
    } catch {
        // Not a form: validation refuses it
    }

    const result = validate(data);
    if (!result.ok) return answer(400, { ok: false, errors: result.errors }, "/#contact");
    if (result.spam) return answer(200, { ok: true }, "/thanks.html");

    if (!env.CONTACT_TO) {
        console.error("CONTACT_TO is not set — see README, Deploy");
        return answer(500, { ok: false }, "/#contact");
    }

    const raw = buildMessage({ from: FROM, to: env.CONTACT_TO, values: result.values, now: new Date(), id: crypto.randomUUID() });
    try {
        await env.CONTACT.send(new EmailMessage(FROM, env.CONTACT_TO, raw));
    } catch (error) {
        console.error("question not sent:", error.message);
        return answer(502, { ok: false }, "/#contact");
    }

    // The site's only analytics: one log line per request
    console.log(JSON.stringify({ event: "question", agents: result.values.agents, lang: result.values.lang }));
    return answer(200, { ok: true }, "/thanks.html");
}
