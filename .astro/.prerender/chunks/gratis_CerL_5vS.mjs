import { $ as __exportAll, E as isPast, O as jakartaShows, Y as sortByDate, h as fetchEvents, w as isFree } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, o as Fragment, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
import { t as $$QuickNav } from "./QuickNav_SvPYTvsh.mjs";
//#region src/pages/jakarta/gratis.astro
var gratis_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Gratis,
	file: () => $$file,
	url: () => $$url
});
var $$Gratis = createComponent(async ($$result, $$props, $$slots) => {
	const events = sortByDate(jakartaShows(await fetchEvents()).filter((e) => !isPast(e))).filter((e) => isFree(e));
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
		"title": `Acara Gratis Jakarta (Tanpa Tiket): ${events.length} Acara`,
		"description": `${events.length} acara gratis di Jakarta yang masih bisa didatangi: konser, pameran, workshop, dan komunitas tanpa tiket. Diperbarui tiap jam.`,
		"canonical": "/jakarta/gratis/",
		"noindex": hide,
		"itemListJsonLd": hide ? void 0 : itemList,
		"breadcrumb": [{
			name: "Jakarta",
			url: "/jakarta/"
		}, { name: "Gratis" }]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <h1>Acara Gratis di Jakarta</h1> <p>
Yang nggak perlu bayar tiket: ${events.length} acara. Tetap cek kanal resmi
        penyelenggara. Sebagian acara gratis butuh daftar dulu walau nggak dipungut biaya.
</p> </div> ${renderComponent($$result, "QuickNav", $$QuickNav, {})} ${events.length > 0 ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Jadwal Lengkap <span class="chip">${events.length} acara</span></h2> <div class="event-grid"> ${events.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ` })}` : renderTemplate`<div class="empty"> <div class="big">🎟️</div> <p>Belum ada acara gratis yang terdaftar. <a href="/jakarta/">Lihat semua acara Jakarta</a>.</p> </div>`} </div> ` })}`;
}, "/root/adaacara/src/pages/jakarta/gratis.astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/gratis.astro";
var $$url = "/jakarta/gratis.html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/gratis@_@astro
var page = () => gratis_exports;
//#endregion
export { page };
