import { $ as __exportAll } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { n as renderScript, r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
//#region src/pages/cari.astro
var cari_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Cari,
	file: () => $$file,
	url: () => $$url
});
var $$Cari = createComponent(($$result, $$props, $$slots) => {
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": "Cari Acara di Indonesia | AdaAcara",
		"description": "Cari acara di seluruh Indonesia berdasarkan nama acara, tempat, atau kategori: konser, festival, pameran, teater, workshop.",
		"canonical": "/cari/",
		"noindex": true
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner search-wrap"> <h1 class="search-h1">Mau cari apa?</h1> <p class="search-sub">Nama acara, nama tempat, atau kategori. Contoh: jazz, Kemang, pameran.</p> <input id="q" type="search" class="search-input" placeholder="Ketik di sini…" autocomplete="off" autofocus aria-label="Cari acara"> <p class="search-count" id="count" aria-live="polite"></p> <ul class="search-results" id="hasil"></ul> <button id="more" class="search-more" type="button" hidden>Muat lebih banyak</button> <noscript><p class="search-sub">Pencarian butuh JavaScript. Semua acara tetap bisa dilihat di <a href="/jakarta/">/jakarta/</a>.</p></noscript> </div> ` })}${renderScript($$result, "/root/adaacara/src/pages/cari.astro?astro&type=script&index=0&lang.ts")}`;
}, "/root/adaacara/src/pages/cari.astro", void 0);
var $$file = "/root/adaacara/src/pages/cari.astro";
var $$url = "/cari.html";
//#endregion
//#region \0virtual:astro:page:src/pages/cari@_@astro
var page = () => cari_exports;
//#endregion
export { page };
