import { $ as __exportAll, F as monthSplitCities, P as monthLabel, V as priceSplitCities, Y as sortByDate, a as bulanShows, h as fetchEvents } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
//#region src/pages/[kota]/[bulan].astro
var _bulan__exports = /* @__PURE__ */ __exportAll({
	default: () => $$Bulan,
	file: () => $$file,
	getStaticPaths: () => getStaticPaths,
	url: () => $$url
});
createAstro("https://adaacara.id");
async function getStaticPaths() {
	const events = await fetchEvents();
	return monthSplitCities(events).map((m) => ({
		params: {
			kota: m.slug,
			bulan: m.bulan
		},
		props: {
			nama: m.nama,
			layak: m.layak
		}
	}));
}
var $$Bulan = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Bulan;
	const { nama, layak } = Astro.props;
	const { kota, bulan } = Astro.params;
	const semua = await fetchEvents();
	const events = sortByDate(bulanShows(semua, kota, bulan));
	const label = monthLabel(bulan);
	const hide = !layak || events.length < 3;
	const split = priceSplitCities(semua).find((c) => c.slug === kota && c.layak);
	const bulanKota = monthSplitCities(semua).filter((m) => m.slug === kota && m.layak);
	const itemList = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		name: `Acara di ${nama} ${label}`,
		numberOfItems: events.length,
		itemListElement: events.slice(0, 20).map((e, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `https://adaacara.id/e/${e.slug}/`,
			name: e.title
		}))
	};
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": `Acara di ${nama} ${label} (${events.length}) | AdaAcara`,
		"description": `Jadwal ${events.length} acara di ${nama} bulan ${label}: konser, festival, pameran, dan komunitas. Tanggal, lokasi, dan harga tiket, diperbarui tiap hari.`,
		"canonical": `/${kota}/${bulan}/`,
		"noindex": hide,
		"kota": nama,
		"itemListJsonLd": hide ? void 0 : itemList,
		"breadcrumb": [
			{
				name: "Beranda",
				url: "/"
			},
			{
				name: `Acara ${nama}`,
				url: `/${kota}/`
			},
			{ name: label }
		]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <div class="breadcrumb"> <a href="/">Home</a> / <a${addAttribute(`/${kota}/`, "href")}>${nama}</a> / ${label} </div> <h1>Acara di ${nama}: ${label}</h1> <p>
Ada ${events.length} acara di ${nama} pada ${label}. Daftar lengkap dengan jadwal, lokasi,
        dan harga.
</p> <div class="date-quick-nav" style="justify-content:flex-start"> ${bulanKota.map((m) => renderTemplate`<a${addAttribute(`/${kota}/${m.bulan}/`, "href")}${addAttribute([{ active: m.bulan === bulan }], "class:list")}> ${monthLabel(m.bulan)} (${m.jumlah})
</a>`)} </div> </div> <nav class="quick-nav"${addAttribute(`Pintasan acara ${nama}`, "aria-label")}> <span class="quick-nav-label">Pintasan</span> <a${addAttribute(`/${kota}/`, "href")}>Semua acara ${nama}</a> ${split && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <a${addAttribute(`/${kota}/gratis/`, "href")}>Gratis (${split.gratis})</a> <a${addAttribute(`/${kota}/berbayar/`, "href")}>Berbayar (${split.berbayar})</a> ` })}`} </nav> ${events.length > 0 ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Jadwal Lengkap <span class="chip">${events.length} acara</span></h2> <div class="event-grid"> ${events.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ` })}` : renderTemplate`<div class="empty"> <div class="big">🗓️</div> <p>
Belum ada acara terdaftar di ${nama} pada ${label}. <a${addAttribute(`/${kota}/`, "href")}>Lihat semua
          acara ${nama}</a>.
</p> </div>`} </div> ` })}`;
}, "/root/adaacara/src/pages/[kota]/[bulan].astro", void 0);
var $$file = "/root/adaacara/src/pages/[kota]/[bulan].astro";
var $$url = "/[kota]/[bulan].html";
//#endregion
//#region \0virtual:astro:page:src/pages/[kota]/[bulan]@_@astro
var page = () => _bulan__exports;
//#endregion
export { page };
