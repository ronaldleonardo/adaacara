import { $ as __exportAll, C as hargaShows, J as slugifyCity, V as priceSplitCities, Y as sortByDate, h as fetchEvents, z as pisahBerlakuTerus } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
//#region src/pages/[kota]/[harga].astro
var _harga__exports = /* @__PURE__ */ __exportAll({
	default: () => $$Harga,
	file: () => $$file,
	getStaticPaths: () => getStaticPaths,
	url: () => $$url
});
createAstro("https://adaacara.id");
async function getStaticPaths() {
	const events = await fetchEvents();
	return priceSplitCities(events, 0).flatMap((c) => ["gratis", "berbayar"].map((harga) => ({
		params: {
			kota: c.slug,
			harga
		},
		props: {
			nama: c.nama,
			harga,
			layak: c.layak
		}
	})));
}
var $$Harga = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Harga;
	const { nama, harga, layak } = Astro.props;
	const kotaSlug = slugifyCity(nama);
	const events = sortByDate(hargaShows(await fetchEvents(), kotaSlug, harga));
	const { jadwal, berlakuTerus } = pisahBerlakuTerus(events);
	const urutanTampil = [...jadwal, ...berlakuTerus];
	const gratis = harga === "gratis";
	const label = gratis ? "Gratis" : "Berbayar";
	const judul = gratis ? `Acara Gratis di ${nama}` : `Acara Berbayar di ${nama}`;
	const judulTag = gratis ? `${judul} (Tanpa Tiket) | AdaAcara` : `${judul} (Harga Tiket) | AdaAcara`;
	const lawan = gratis ? "berbayar" : "gratis";
	const hide = !layak || events.length < 3;
	const itemList = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		name: judul,
		numberOfItems: events.length,
		itemListElement: urutanTampil.slice(0, 20).map((e, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `https://adaacara.id/e/${e.slug}/`,
			name: e.title
		}))
	};
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": judulTag,
		"description": gratis ? `${events.length} acara gratis di ${nama} yang masih bisa didatangi: konser, festival, pameran, workshop, dan komunitas tanpa tiket. Diperbarui tiap jam.` : `${events.length} acara ${nama} dengan harga tiket tertera: konser, festival, teater, dan workshop. Bandingkan harga sebelum beli.`,
		"canonical": `/${kotaSlug}/${harga}/`,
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
				url: `/${kotaSlug}/`
			},
			{ name: label }
		]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <h1>${judul}</h1> <p> ${gratis ? `Yang nggak perlu bayar tiket: ${events.length} acara di ${nama}. Tetap cek kanal resmi penyelenggara. Sebagian acara gratis butuh daftar dulu walau nggak dipungut biaya.` : `${events.length} acara di ${nama} dengan harga tiket yang sudah tertera. Harga diambil dari halaman resmi penjual, bisa berubah, cek lagi sebelum bayar.`} </p> </div> <nav class="quick-nav"${addAttribute(`Pintasan acara ${nama}`, "aria-label")}> <span class="quick-nav-label">Pintasan</span> <a${addAttribute(`/${kotaSlug}/`, "href")}>Semua acara ${nama}</a> <a${addAttribute(`/${kotaSlug}/${lawan}/`, "href")}>${lawan === "gratis" ? "Gratis" : "Berbayar"}</a> </nav> ${events.length > 0 ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Jadwal Lengkap <span class="chip">${jadwal.length} acara</span></h2> <div class="event-grid"> ${jadwal.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ${berlakuTerus.length > 0 && renderTemplate`<section class="berlaku-terus"> <h2 class="section-title">
Tiket &amp; pass yang berlaku terus <span class="chip">${berlakuTerus.length} acara</span> </h2> <p class="berlaku-note">
Ini bukan acara satu tanggal. Tiket atau pass-nya dipakai kapan saja selama masa
              berlaku, jadi tanggal mulainya sudah lewat. Tanggal berakhirnya tertulis di tiap kartu.
</p> <div class="event-grid"> ${berlakuTerus.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> </section>`} ` })}` : renderTemplate`<div class="empty"> <div class="big">${gratis ? "🎟️" : "🎫"}</div> <p>Belum ada acara ${label.toLowerCase()} yang terdaftar. <a${addAttribute(`/${kotaSlug}/`, "href")}>Lihat semua acara ${nama}</a>.</p> </div>`} </div> ` })}`;
}, "/root/adaacara/src/pages/[kota]/[harga].astro", void 0);
var $$file = "/root/adaacara/src/pages/[kota]/[harga].astro";
var $$url = "/[kota]/[harga].html";
//#endregion
//#region \0virtual:astro:page:src/pages/[kota]/[harga]@_@astro
var page = () => _harga__exports;
//#endregion
export { page };
