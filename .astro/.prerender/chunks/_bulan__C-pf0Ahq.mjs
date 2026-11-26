import { $ as __exportAll, E as isPast, I as monthsOf, O as jakartaShows, P as monthLabel, Y as sortByDate, h as fetchEvents, m as eventsInMonth } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
//#region src/pages/jakarta/[bulan].astro
var _bulan__exports = /* @__PURE__ */ __exportAll({
	default: () => $$Bulan,
	file: () => $$file,
	getStaticPaths: () => getStaticPaths,
	url: () => $$url
});
createAstro("https://adaacara.id");
async function getStaticPaths() {
	return monthsOf(jakartaShows(await fetchEvents())).map((m) => ({ params: { bulan: m } }));
}
var $$Bulan = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Bulan;
	const { bulan } = Astro.params;
	const all = jakartaShows(await fetchEvents());
	const events = sortByDate(eventsInMonth(all, bulan));
	const label = monthLabel(bulan);
	const thin = events.filter((e) => !isPast(e)).length < 3;
	const itemList = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		name: `Acara di Jakarta ${label}`,
		numberOfItems: events.length,
		itemListElement: events.map((e, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `https://adaacara.id/e/${e.slug}/`,
			name: e.title
		}))
	};
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": `Acara Jakarta ${label}: ${events.length} Acara`,
		"description": `Jadwal acara di Jakarta ${label}: konser, festival, pameran, dan komunitas. Ada ${events.length} acara terdaftar bulan ini.`,
		"canonical": `/jakarta/${bulan}/`,
		"noindex": thin,
		"itemListJsonLd": thin ? void 0 : itemList,
		"breadcrumb": [
			{
				name: "Beranda",
				url: "/"
			},
			{
				name: "Semua Acara",
				url: "/jakarta/"
			},
			{ name: `Acara ${label}` }
		]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <div class="breadcrumb"><a href="/">Home</a> / <a href="/jakarta/">Jakarta</a> / ${label}</div> <h1>Acara di Jakarta: ${label}</h1> <p>Ada ${events.length} acara di bulan ${label}. Daftar lengkap dengan jadwal, lokasi, dan harga.</p> <div class="date-quick-nav" style="justify-content:flex-start"> ${monthsOf(all).map((m) => renderTemplate`<a${addAttribute(`/jakarta/${m}/`, "href")}${addAttribute([{ active: m === bulan }], "class:list")}>${monthLabel(m)}</a>`)} </div> </div> ${events.length > 0 ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Jadwal Lengkap <span class="chip">${events.length} acara</span></h2> <div class="event-grid"> ${events.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ` })}` : renderTemplate`<div class="empty"> <div class="big">🗓️</div> <p>Belum ada acara terdaftar bulan ini.</p> </div>`} </div> ` })}`;
}, "/root/adaacara/src/pages/jakarta/[bulan].astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/[bulan].astro";
var $$url = "/jakarta/[bulan].html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/[bulan]@_@astro
var page = () => _bulan__exports;
//#endregion
export { page };
