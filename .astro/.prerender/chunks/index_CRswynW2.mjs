import { $ as __exportAll, F as monthSplitCities, H as rentangAcara, J as slugifyCity, L as pageEvents, P as monthLabel, Q as zonaKota, V as priceSplitCities, W as sedangBerlangsung, X as sortBySesi, Y as sortByDate, b as formatFullDate, d as cityHubs, g as formatDate, h as fetchEvents, z as pisahBerlakuTerus } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
import { n as provinsiKota, t as idProvinsi } from "./wilayah_BNcAK9A3.mjs";
//#region src/pages/[kota]/index.astro
var _kota__exports = /* @__PURE__ */ __exportAll({
	default: () => $$Index,
	file: () => $$file,
	getStaticPaths: () => getStaticPaths,
	url: () => $$url
});
createAstro("https://adaacara.id");
async function getStaticPaths() {
	return cityHubs(await fetchEvents()).map((c) => ({
		params: { kota: c.slug },
		props: { nama: c.nama }
	}));
}
var $$Index = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Index;
	const { nama } = Astro.props;
	const semua = await fetchEvents();
	const dibangun = pageEvents(semua);
	const kotaSlug = slugifyCity(nama);
	const events = sortByDate(dibangun.filter((e) => slugifyCity(e.city) === kotaSlug));
	const asal = events[0]?.city || nama;
	const { jadwal, berlakuTerus } = pisahBerlakuTerus(events);
	const urutanTampil = [...jadwal, ...berlakuTerus];
	const hide = events.length < 3;
	const KINI = /* @__PURE__ */ new Date();
	const prov = provinsiKota(kotaSlug);
	const kandidatLuar = dibangun.filter((e) => slugifyCity(e.city) !== kotaSlug);
	const KOTA_BESAR = new Set(cityHubs(semua).filter((c) => c.count >= 5).map((c) => c.slug));
	function batasiKota(list, maks, perKota) {
		const hitung = /* @__PURE__ */ new Map();
		const hasil = [];
		for (const e of list) {
			if (hasil.length >= maks) break;
			const k = slugifyCity(e.city);
			const n = hitung.get(k) || 0;
			if (n >= perKota) continue;
			hitung.set(k, n + 1);
			hasil.push(e);
		}
		return hasil;
	}
	const seProvinsi = prov ? sortBySesi(kandidatLuar.filter((e) => idProvinsi(slugifyCity(e.city)) === prov.id), KINI) : [];
	const tetangga = seProvinsi.length > 0 ? batasiKota(seProvinsi, 6, 2) : batasiKota(sortBySesi(kandidatLuar.filter((e) => KOTA_BESAR.has(slugifyCity(e.city))), KINI), 5, 2);
	const judulTetangga = seProvinsi.length > 0 ? `Acara lain di ${prov ? prov.nama : ""}` : "Acara lain di kota lain";
	const catatanTetangga = seProvinsi.length > 0 ? `Baru ada ${events.length} acara di ${asal}. Ini ${tetangga.length} acara mendatang di ${prov ? prov.nama : ""} yang masih bisa dijangkau dari sana, cek dulu jaraknya sebelum berangkat.` : `Baru ada ${events.length} acara di ${asal}. Ini pilihan dari kota lain, cek dulu jaraknya sebelum berangkat.`;
	const kapanLain = (e) => {
		const z = zonaKota(e.city);
		if (!sedangBerlangsung(e, KINI)) return formatFullDate(e.start_datetime, z.tz);
		const r = rentangAcara(e.start_datetime, e.end_datetime);
		if (r.jendela && r.berlakuSampai) return `Sedang berlangsung · berlaku sampai ${formatDate(r.berlakuSampai, z.tz)}`;
		return `Sedang berlangsung · s.d. ${formatDate(e.end_datetime || e.start_datetime, z.tz)}`;
	};
	const split = priceSplitCities(semua).find((c) => c.slug === slugifyCity(nama) && c.layak);
	const bulanKota = monthSplitCities(semua).filter((m) => m.slug === slugifyCity(nama) && m.layak);
	const itemList = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		name: `Acara di ${nama}`,
		numberOfItems: events.length,
		itemListElement: urutanTampil.map((e, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `https://adaacara.id/e/${e.slug}/`,
			name: e.title
		}))
	};
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": `Acara ${nama}: ${events.length} Acara Mendatang`,
		"description": `${events.length} acara mendatang di ${nama}: konser, festival, pameran, workshop, dan komunitas. Jadwal, lokasi, dan harga tiket, diperbarui tiap hari.`,
		"canonical": `/${slugifyCity(nama)}/`,
		"noindex": hide,
		"kota": nama,
		"itemListJsonLd": itemList,
		"breadcrumb": [{
			name: "Beranda",
			url: "/"
		}, { name: `Acara ${nama}` }]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <div class="breadcrumb"><a href="/">Home</a> / ${nama}</div> <h1>Acara di ${nama}</h1> <p> ${events.length} acara di ${asal} yang masih bisa didatangi. Jadwal, lokasi, dan harga sudah dicek.
        Yang sudah lewat nggak kami tampilkan.
</p> </div> ${split && renderTemplate`<nav class="quick-nav"${addAttribute(`Pintasan acara ${nama}`, "aria-label")}> <span class="quick-nav-label">Pintasan</span> <a${addAttribute(`/${split.slug}/gratis/`, "href")}>Gratis (${split.gratis})</a> <a${addAttribute(`/${split.slug}/berbayar/`, "href")}>Berbayar (${split.berbayar})</a> </nav>`} ${bulanKota.length > 0 && renderTemplate`<nav class="quick-nav"${addAttribute(`Acara ${nama} per bulan`, "aria-label")}> <span class="quick-nav-label">Per bulan</span> ${bulanKota.map((m) => renderTemplate`<a${addAttribute(`/${m.slug}/${m.bulan}/`, "href")}>${monthLabel(m.bulan)} (${m.jumlah})</a>`)} </nav>`} <h2 class="section-title">Jadwal Lengkap <span class="chip">${jadwal.length} acara</span></h2> <div class="event-grid"> ${jadwal.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> ${berlakuTerus.length > 0 && renderTemplate`<section class="berlaku-terus"> <h2 class="section-title">
Tiket &amp; pass yang berlaku terus <span class="chip">${berlakuTerus.length} acara</span> </h2> <p class="berlaku-note">
Ini bukan acara satu tanggal. Tiket atau pass-nya dipakai kapan saja selama masa
          berlaku, jadi tanggal mulainya sudah lewat. Tanggal berakhirnya tertulis di tiap kartu.
</p> <div class="event-grid"> ${berlakuTerus.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, { "event": e })}`)} </div> </section>`} ${hide && tetangga.length > 0 && renderTemplate`<section class="related"> <h2>${judulTetangga}</h2> <p class="related-note"> ${catatanTetangga} ${" "}<a href="/kota/">Lihat semua kota</a>.
</p> <ul class="related-list"> ${tetangga.map((e) => renderTemplate`<li> <a${addAttribute(`/e/${e.slug}/`, "href")}>${e.title}</a> <span> <strong class="related-kota">${e.city}</strong> · ${kapanLain(e)} / ${e.venue.name} </span> </li>`)} </ul> </section>`} <div style="margin-top:34px;padding-top:20px;border-top:1px solid #eee;font-size:.92rem;color:#5a5a5a"> <p style="margin:0 0 10px">
Lagi di Jakarta? <a href="/jakarta/">Lihat semua acara Jakarta</a>. Di sana ada
        per kategori, per bulan, dan pilihan hari ini.
</p> <p style="margin:0">
Mau otomatis masuk kalender? <a href="/kalender.ics">Langganan feed AdaAcara</a>.
</p> </div> </div> ` })}`;
}, "/root/adaacara/src/pages/[kota]/index.astro", void 0);
var $$file = "/root/adaacara/src/pages/[kota]/index.astro";
var $$url = "/[kota].html";
//#endregion
//#region \0virtual:astro:page:src/pages/[kota]/index@_@astro
var page = () => _kota__exports;
//#endregion
export { page };
