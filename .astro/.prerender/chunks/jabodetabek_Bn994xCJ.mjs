import { $ as __exportAll, L as pageEvents, Y as sortByDate, h as fetchEvents } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, o as Fragment, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
//#region src/pages/jabodetabek.astro
var jabodetabek_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Jabodetabek,
	file: () => $$file,
	url: () => $$url
});
var $$Jabodetabek = createComponent(async ($$result, $$props, $$slots) => {
	const JABO = /* @__PURE__ */ new Set([
		"tangerang",
		"tangerang selatan",
		"bekasi",
		"kota bekasi",
		"depok",
		"kota depok",
		"bogor",
		"kota bogor"
	]);
	const sekitar = sortByDate(pageEvents(await fetchEvents())).filter((e) => JABO.has(e.city.trim().toLowerCase()));
	const hide = sekitar.length < 5;
	const desc = `${sekitar.length} acara mendatang di sekitar Jakarta yang masih terjangkau: Bekasi, Depok, Tangerang, dan Bogor.`;
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": "Acara Sekitar Jakarta: Bekasi, Depok, Tangerang, Bogor",
		"description": desc,
		"canonical": "/jabodetabek/",
		"noindex": hide
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <h1 class="page-title">Acara di Sekitar Jakarta</h1> <p class="lede"> ${sekitar.length} acara mendatang di Bekasi, Depok, Tangerang, dan Bogor. Buat yang mau keluar
      Jakarta tapi nggak mau jauh-jauh. <a href="/jakarta/">Lihat yang di Jakarta saja &rarr;</a> </p> ${sekitar.length === 0 ? renderTemplate`<div class="empty"><div class="big">🚗</div><p>Belum ada acara di sekitar Jakarta.</p></div>` : renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Jadwal Lengkap <span class="chip">${sekitar.length} acara</span></h2> <div class="event-grid"> ${sekitar.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ` })}`} <p class="more-link"><a href="/jakarta/">Semua acara Jakarta &rarr;</a></p> </div> ` })}`;
}, "/root/adaacara/src/pages/jabodetabek.astro", void 0);
var $$file = "/root/adaacara/src/pages/jabodetabek.astro";
var $$url = "/jabodetabek.html";
//#endregion
//#region \0virtual:astro:page:src/pages/jabodetabek@_@astro
var page = () => jabodetabek_exports;
//#endregion
export { page };
