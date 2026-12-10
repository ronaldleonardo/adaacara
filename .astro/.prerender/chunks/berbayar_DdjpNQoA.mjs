import { $ as __exportAll, E as isPast, O as jakartaShows, Y as sortByDate, h as fetchEvents, w as isFree } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, o as Fragment, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
import { t as $$QuickNav } from "./QuickNav_SvPYTvsh.mjs";
//#region src/pages/jakarta/berbayar.astro
var berbayar_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Berbayar,
	file: () => $$file,
	url: () => $$url
});
var $$Berbayar = createComponent(async ($$result, $$props, $$slots) => {
	const events = sortByDate(jakartaShows(await fetchEvents()).filter((e) => !isPast(e))).filter((e) => !isFree(e) && (e.price?.min ?? null) !== null);
	const hide = events.length < 3;
	const itemList = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		numberOfItems: events.length,
		itemListElement: events.slice(0, 20).map((e, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `https://adaacara.id/e/${e.slug}/`,
			name: e.title
		}))
	};
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": `Acara Berbayar Jakarta (Harga Tiket): ${events.length} Acara`,
		"description": `${events.length} acara Jakarta dengan harga tiket tertera: konser, festival, teater, dan workshop. Bandingkan harga sebelum beli.`,
		"canonical": "/jakarta/berbayar/",
		"noindex": hide,
		"itemListJsonLd": hide ? void 0 : itemList,
		"breadcrumb": [{
			name: "Jakarta",
			url: "/jakarta/"
		}, { name: "Berbayar" }]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <h1>Acara Berbayar di Jakarta</h1> <p> ${events.length} acara dengan harga tiket yang sudah tertera. Harga diambil dari
        halaman resmi penjual. Bisa berubah, cek lagi sebelum bayar.
</p> </div> ${renderComponent($$result, "QuickNav", $$QuickNav, {})} ${events.length > 0 ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Jadwal Lengkap <span class="chip">${events.length} acara</span></h2> <div class="event-grid"> ${events.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ` })}` : renderTemplate`<div class="empty"> <div class="big">🎫</div> <p>Belum ada acara berbayar yang terdaftar. <a href="/jakarta/">Lihat semua acara Jakarta</a>.</p> </div>`} </div> ` })}`;
}, "/root/adaacara/src/pages/jakarta/berbayar.astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/berbayar.astro";
var $$url = "/jakarta/berbayar.html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/berbayar@_@astro
var page = () => berbayar_exports;
//#endregion
export { page };
