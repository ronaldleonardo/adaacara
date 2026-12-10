import { $ as __exportAll, E as isPast, O as jakartaShows, Y as sortByDate, Z as unmappedCategoriesOf, c as categoryEmoji, h as fetchEvents, p as eventsInCategory, q as slugifyCategory, s as categoriesOf } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
//#region src/pages/jakarta/[kategori].astro
var _kategori__exports = /* @__PURE__ */ __exportAll({
	default: () => $$Kategori,
	file: () => $$file,
	getStaticPaths: () => getStaticPaths,
	url: () => $$url
});
createAstro("https://adaacara.id");
async function getStaticPaths() {
	const events = jakartaShows(await fetchEvents());
	const canon = categoriesOf(events).map((c) => ({
		params: { kategori: c.slug },
		props: { kategori: {
			...c,
			target: null
		} }
	}));
	const lain = unmappedCategoriesOf(events).map((c) => ({
		params: { kategori: c.slug },
		props: { kategori: c }
	}));
	return [...canon, ...lain];
}
var $$Kategori = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Kategori;
	const { kategori } = Astro.props;
	const all = jakartaShows(await fetchEvents());
	const events = sortByDate(kategori.target ? all.filter((e) => e.category.some((c) => slugifyCategory(c) === kategori.slug)) : eventsInCategory(all, kategori.slug));
	const allCategories = categoriesOf(all);
	const isAlias = Boolean(kategori.target);
	const canonicalPath = isAlias ? `/jakarta/${kategori.target}/` : `/jakarta/${kategori.slug}/`;
	const kanonLabel = isAlias ? allCategories.find((c) => c.slug === kategori.target)?.label || kategori.label : kategori.label;
	const upcomingCount = events.filter((e) => !isPast(e)).length;
	const hide = isAlias || !isAlias && upcomingCount < 3;
	const itemList = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		name: `Acara ${kategori.label} di Jakarta`,
		numberOfItems: events.length,
		itemListElement: events.map((e, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `https://adaacara.id/e/${e.slug}/`,
			name: e.title
		}))
	};
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": `${kategori.label} di Jakarta: ${events.length} Acara`,
		"description": `Daftar acara ${kategori.label.toLowerCase()} di Jakarta: jadwal, lokasi, dan harga. ${kategori.label} terbaru di Jakarta, diupdate setiap hari.`,
		"canonical": canonicalPath,
		"noindex": hide,
		"itemListJsonLd": hide ? void 0 : itemList,
		"breadcrumb": [
			{
				name: "Beranda",
				url: "/"
			},
			{
				name: "Semua Acara",
				url: "/jakarta/"
			},
			{ name: `Acara ${kategori.label}` }
		]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <div class="breadcrumb"><a href="/">Home</a> / <a href="/jakarta/">Jakarta</a> / ${kategori.label}</div> <h1>${kategori.emoji} Acara ${kategori.label} di Jakarta</h1> ${isAlias ? renderTemplate`<p> ${events.length} acara yang dilabeli ${kategori.label.toLowerCase()} oleh sumbernya. Semua acara ini
          sekarang masuk kategori <a${addAttribute(canonicalPath, "href")}>${kanonLabel}</a> di AdaAcara.
</p>` : renderTemplate`<p>Ada ${events.length} acara ${kategori.label.toLowerCase()} terdaftar. Cek jadwal, lokasi, dan harga sebelum datang.</p>`} <div class="cat-pills" style="justify-content:flex-start"> ${allCategories.map((c) => renderTemplate`<a${addAttribute(`/jakarta/${c.slug}/`, "href")}${addAttribute([{ active: c.slug === kategori.slug || c.slug === kategori.target }], "class:list")}> ${categoryEmoji(c.slug)} ${c.label} (${c.count})
</a>`)} </div> </div> ${events.length > 0 ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Jadwal Lengkap <span class="chip">${events.length} acara</span></h2> <div class="event-grid"> ${events.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ` })}` : renderTemplate`<div class="empty"> <div class="big">🤷</div> <p>Belum ada acara ${kategori.label.toLowerCase()} terdaftar. Coba kategori lain.</p> </div>`} ${isAlias && renderTemplate`<p style="color:var(--ink-soft);font-size:0.9rem;margin-top:16px">
Halaman ini dipertahankan supaya tautan lama tetap jalan. Daftar lengkapnya ada di${" "} <a${addAttribute(canonicalPath, "href")}>Acara ${kanonLabel} di Jakarta</a>.
</p>`} </div> ` })}`;
}, "/root/adaacara/src/pages/jakarta/[kategori].astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/[kategori].astro";
var $$url = "/jakarta/[kategori].html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/[kategori]@_@astro
var page = () => _kategori__exports;
//#endregion
export { page };
