import { F as monthSplitCities, J as slugifyCity, O as jakartaShows, P as monthLabel, V as priceSplitCities, d as cityHubs, h as fetchEvents, s as categoriesOf } from "./events_B30rLtFc.mjs";
import { P as InvalidComponentArgs, S as unescapeHTML, Z as AstroError, f as renderTemplate, g as createRenderInstruction, h as addAttribute, l as renderSlot, m as renderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { createHash } from "node:crypto";
import fs, { readFileSync } from "node:fs";
//#region node_modules/astro/dist/runtime/server/astro-component.js
function validateArgs(args) {
	if (args.length !== 3) return false;
	if (!args[0] || typeof args[0] !== "object") return false;
	return true;
}
function baseCreateComponent(cb, moduleId, propagation) {
	const name = moduleId?.split("/").pop()?.replace(".astro", "") ?? "";
	const fn = (...args) => {
		if (!validateArgs(args)) throw new AstroError({
			...InvalidComponentArgs,
			message: InvalidComponentArgs.message(name)
		});
		return cb(...args);
	};
	Object.defineProperty(fn, "name", {
		value: name,
		writable: false
	});
	fn.isAstroComponentFactory = true;
	fn.moduleId = moduleId;
	fn.propagation = propagation;
	return fn;
}
function createComponentWithOptions(opts) {
	return baseCreateComponent(opts.factory, opts.moduleId, opts.propagation);
}
function createComponent(arg1, moduleId, propagation) {
	if (typeof arg1 === "function") return baseCreateComponent(arg1, moduleId, propagation);
	else return createComponentWithOptions(arg1);
}
//#endregion
//#region node_modules/astro/dist/runtime/server/render/script.js
async function renderScript(result, id) {
	const inlined = result.inlinedScripts.get(id);
	let content = "";
	if (inlined != null) {
		if (inlined) content = `<script type="module">${inlined}<\/script>`;
	} else {
		const resolved = await result.resolve(id);
		content = `<script type="module" src="${result.userAssetsBase ? (result.base === "/" ? "" : result.base) + result.userAssetsBase : ""}${resolved}"><\/script>`;
	}
	return createRenderInstruction({
		type: "script",
		id,
		content
	});
}
//#endregion
//#region src/lib/nav.ts
var petaCache = null;
function petaNav() {
	if (!petaCache) petaCache = (async () => {
		const all = await fetchEvents();
		const hubs = /* @__PURE__ */ new Map();
		for (const c of cityHubs(all)) hubs.set(c.slug, {
			nama: c.nama,
			count: c.count
		});
		const jakartaKategori = categoriesOf(jakartaShows(all)).map((c) => ({
			href: `/jakarta/${c.slug}/`,
			label: c.label
		}));
		const split = /* @__PURE__ */ new Map();
		for (const c of priceSplitCities(all)) split.set(c.slug, { layak: c.layak });
		const bulan = /* @__PURE__ */ new Map();
		for (const m of monthSplitCities(all)) {
			if (!m.layak || m.jumlah < 3) continue;
			const arr = bulan.get(m.slug) || [];
			arr.push({
				href: `/${m.slug}/${m.bulan}/`,
				label: monthLabel(m.bulan)
			});
			bulan.set(m.slug, arr);
		}
		return {
			hubs,
			jakartaKategori,
			split,
			bulan
		};
	})();
	return petaCache;
}
/** Rute statis yang kebetulan bisa bentrok dengan slug kota. */
var BUKAN_KOTA = /* @__PURE__ */ new Set([
	"e",
	"cari",
	"kirim",
	"kota",
	"jakarta",
	"jabodetabek",
	"404"
]);
async function konteksNav(pathname, kotaProp) {
	const { hubs, jakartaKategori, split, bulan } = await petaNav();
	const seg = ((pathname || "/").split("/").filter(Boolean)[0] || "").replace(/\.html?$/i, "").toLowerCase();
	const slugProp = kotaProp ? slugifyCity(kotaProp) : "";
	const slug = slugProp && hubs.has(slugProp) ? slugProp : BUKAN_KOTA.has(seg) ? null : hubs.has(seg) ? seg : null;
	if (!slug) return {
		kotaSlug: null,
		kotaNama: null,
		semuaHref: "/jakarta/",
		semuaLabel: "Semua Acara",
		hariIniHref: "/jakarta/hari-ini/",
		kategori: jakartaKategori,
		pintasan: []
	};
	const nama = hubs.get(slug).nama;
	const pintasan = [];
	if (split.get(slug)?.layak) {
		pintasan.push({
			href: `/${slug}/gratis/`,
			label: "Gratis"
		});
		pintasan.push({
			href: `/${slug}/berbayar/`,
			label: "Berbayar"
		});
	}
	for (const b of (bulan.get(slug) || []).slice(0, 3)) pintasan.push(b);
	return {
		kotaSlug: slug,
		kotaNama: nama,
		semuaHref: `/${slug}/`,
		semuaLabel: `Acara ${nama}`,
		hariIniHref: slug === "jakarta" ? "/jakarta/hari-ini/" : null,
		kategori: [],
		pintasan
	};
}
//#endregion
//#region src/layouts/BaseLayout.astro
createAstro("https://adaacara.id");
var $$BaseLayout = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$BaseLayout;
	let cssVer = "1";
	try {
		cssVer = createHash("sha1").update(readFileSync(process.cwd() + "/public/styles/global.css")).digest("hex").slice(0, 10);
	} catch {
		cssVer = "1";
	}
	const { title, description, canonical, image, noindex, kota, eventJsonLd, itemListJsonLd, breadcrumb, modified } = Astro.props;
	const site = "https://adaacara.id";
	const defaultImage = "/images/og-default.png";
	const nav = await konteksNav(Astro.url.pathname, kota);
	const pubExists = (p) => {
		try {
			return !!p && fs.existsSync(process.cwd() + "/public" + p);
		} catch {
			return false;
		}
	};
	const isAbsolute = (p) => !!p && /^https?:\/\//i.test(p);
	let ogVer = "";
	try {
		ogVer = createHash("sha1").update(readFileSync(process.cwd() + "/public/images/og-default.png")).digest("hex").slice(0, 8);
	} catch {
		ogVer = "";
	}
	const ogImagePath = isAbsolute(image) ? image : pubExists(image) ? image : pubExists(defaultImage) ? `${defaultImage}${ogVer ? `?v=${ogVer}` : ""}` : void 0;
	const ogImageUrl = ogImagePath && (isAbsolute(ogImagePath) ? ogImagePath : `${site}${ogImagePath}`);
	const url = !canonical ? site : /^https?:\/\//i.test(canonical) ? canonical.replace(/^https?:\/\/[^/]+(?=https?:\/\/)/i, "") : `${site}${canonical.startsWith("/") ? "" : "/"}${canonical}`;
	const modifiedIso = (() => {
		if (!modified) return void 0;
		const d = new Date(modified);
		return isNaN(d.getTime()) ? void 0 : d.toISOString();
	})();
	return renderTemplate`<html lang="id"> <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="description"${addAttribute(description, "content")}><meta name="theme-color" content="#e8501a"><link rel="alternate" type="text/calendar" title="Kalender acara Indonesia (AdaAcara)" href="/kalender.ics">${noindex && renderTemplate`<meta name="robots" content="noindex, follow">`}<!-- Open Graph --><meta property="og:title"${addAttribute(title, "content")}><meta property="og:description"${addAttribute(description, "content")}><meta property="og:url"${addAttribute(url, "content")}>${ogImageUrl && renderTemplate`<meta property="og:image"${addAttribute(ogImageUrl, "content")}>`}<meta property="og:type" content="website"><meta property="og:locale" content="id_ID"><meta name="twitter:card" content="summary_large_image"><!-- Canonical --><link rel="canonical"${addAttribute(url, "href")}>${modifiedIso && renderTemplate`<meta property="article:modified_time"${addAttribute(modifiedIso, "content")}>`}<!-- JSON-LD -->${eventJsonLd && renderTemplate`<script type="application/ld+json">${unescapeHTML(JSON.stringify(eventJsonLd))}<\/script>`}${itemListJsonLd && renderTemplate`<script type="application/ld+json">${unescapeHTML(JSON.stringify(itemListJsonLd))}<\/script>`}${breadcrumb && breadcrumb.length > 1 && renderTemplate`<script type="application/ld+json">${unescapeHTML(JSON.stringify({
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: breadcrumb.map((b, i) => ({
			"@type": "ListItem",
			position: i + 1,
			name: b.name,
			...b.url ? { item: `${site}${b.url}` } : {}
		}))
	}))}<\/script>`}<script type="application/ld+json">${unescapeHTML(JSON.stringify({
		"@context": "https://schema.org",
		"@type": "WebSite",
		name: "AdaAcara",
		url: site,
		inLanguage: "id-ID",
		description: "Ada acara apa minggu ini? Konser, pameran, workshop, dan komunitas dari Jakarta, Bali, Bandung, dan kota lain di Indonesia.",
		potentialAction: {
			"@type": "SearchAction",
			target: `${site}/cari/?q={search_term_string}`,
			"query-input": "required name=search_term_string"
		}
	}))}<\/script><title>${title}</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet"${addAttribute(`/styles/global.css?v=${cssVer}`, "href")}>${renderHead($$result)}</head> <body> <header class="site-header"> <div class="inner"> <a href="/" class="logo">🎉 Ada<span>Acara</span></a> <nav> <a href="/">Beranda</a> ${nav.hariIniHref && renderTemplate`<a${addAttribute(nav.hariIniHref, "href")}>Hari Ini</a>`} <a${addAttribute(nav.semuaHref, "href")}>${nav.semuaLabel}</a> <a href="/kota/">Kota</a> ${nav.pintasan.length > 0 ? nav.pintasan.slice(0, 3).map((p) => renderTemplate`<a${addAttribute(p.href, "href")}>${p.label}</a>`) : nav.kategori.slice(0, 3).map((c) => renderTemplate`<a${addAttribute(c.href, "href")}>${c.label}</a>`)} </nav> <div class="header-right"> <a href="/cari/" class="cta-link">Cari Acara</a> <button class="menu-btn" id="menuBtn" aria-label="Menu"> <span class="menu-bar"></span><span class="menu-bar"></span><span class="menu-bar"></span> </button> </div> </div> </header> <main> ${renderSlot($$result, $$slots["default"])} </main> <footer class="site-footer"> <div class="footer-inner"> <div class="footer-brand"> <span class="footer-logo">🎉 Ada<span>Acara</span></span> <p>Ada acara apa minggu ini? Konser, pameran, workshop, dan komunitas dari banyak kota di Indonesia, dikumpulin jadi satu.</p> </div> <div class="footer-links"> <a${addAttribute(nav.semuaHref, "href")}>${nav.semuaLabel}</a> <a href="/semua/">Indeks semua acara</a> <a href="/kota/">Semua kota</a> ${nav.pintasan.length > 0 ? nav.pintasan.map((p) => renderTemplate`<a${addAttribute(p.href, "href")}>${p.label}</a>`) : nav.kategori.slice(0, 5).map((c) => renderTemplate`<a${addAttribute(c.href, "href")}>${c.label}</a>`)} <a href="/kirim/">Kirim acara</a> </div> <div class="footer-note"> <p>Data event dikumpulkan otomatis dari sumber publik. Cek info resmi penyelenggara sebelum datang.</p> <p>&copy; ${(/* @__PURE__ */ new Date()).getFullYear()} AdaAcara.id</p> </div> </div> </footer>${renderScript($$result, "/root/adaacara/src/layouts/BaseLayout.astro?astro&type=script&index=0&lang.ts")}</body> </html>`;
}, "/root/adaacara/src/layouts/BaseLayout.astro", void 0);
//#endregion
export { renderScript as n, createComponent as r, $$BaseLayout as t };
