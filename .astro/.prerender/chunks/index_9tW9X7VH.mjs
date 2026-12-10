import { $ as __exportAll, I as monthsOf, O as jakartaShows, P as monthLabel, Y as sortByDate, c as categoryEmoji, h as fetchEvents, s as categoriesOf } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
import { t as $$PriceFilter } from "./PriceFilter_BsInbU4X.mjs";
import { t as $$QuickNav } from "./QuickNav_SvPYTvsh.mjs";
//#region src/pages/jakarta/index.astro
var jakarta_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Index,
	file: () => $$file,
	url: () => $$url
});
var $$Index = createComponent(async ($$result, $$props, $$slots) => {
	const events = sortByDate(jakartaShows(await fetchEvents()));
	const categories = categoriesOf(events);
	const months = monthsOf(events);
	const itemList = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		name: "Semua Acara di Jakarta",
		numberOfItems: events.length,
		itemListElement: events.map((e, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `https://adaacara.id/e/${e.slug}/`,
			name: e.title
		}))
	};
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": `Semua Acara di Jakarta (${events.length}) | AdaAcara`,
		"description": `Jadwal lengkap acara di Jakarta: konser, festival, pameran, kuliner, dan komunitas. ${events.length} acara terdaftar, diupdate setiap hari.`,
		"canonical": "/jakarta/",
		"itemListJsonLd": itemList
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <h1>Semua Acara di Jakarta</h1> <p>${events.length} acara terdaftar. Browse per kategori atau per bulan.</p> ${categories.length > 0 && renderTemplate`<div class="cat-pills" style="justify-content:flex-start"> ${categories.map((c) => renderTemplate`<a${addAttribute(`/jakarta/${c.slug}/`, "href")}>${categoryEmoji(c.slug)} ${c.label} (${c.count})</a>`)} </div>`} ${months.length > 0 && renderTemplate`<div class="date-quick-nav" style="justify-content:flex-start"> ${months.map((m) => renderTemplate`<a${addAttribute(`/jakarta/${m}/`, "href")}>${monthLabel(m)}</a>`)} </div>`} </div> ${renderComponent($$result, "QuickNav", $$QuickNav, {})} ${events.length > 0 ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Jadwal Lengkap <span class="chip">${events.length} acara</span></h2> ${renderComponent($$result, "PriceFilter", $$PriceFilter, { "events": events })} <div class="event-grid"> ${events.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ` })}` : renderTemplate`<div class="empty"> <div class="big">🎪</div> <p>Belum ada acara terdaftar. Coba cek lagi sebentar lagi.</p> <p>Punya acara sendiri? <a href="/kirim/">Kirim acara ke AdaAcara</a>, kami tinjau manual.</p> </div>`} </div> ` })}`;
}, "/root/adaacara/src/pages/jakarta/index.astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/index.astro";
var $$url = "/jakarta.html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/index@_@astro
var page = () => jakarta_exports;
//#endregion
export { page };
