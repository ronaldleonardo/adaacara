import { $ as __exportAll, E as isPast, O as jakartaShows, h as fetchEvents } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate } from "./server_n06Rq9rH.mjs";
import { r as createComponent } from "./BaseLayout_DVpqHp5B.mjs";
import { a as fmtShort, r as eventsInRange, s as weekendRange } from "./dates_B4a3xl8_.mjs";
import { t as $$DateHub } from "./DateHub_EMQmMr4p.mjs";
//#region src/pages/jakarta/akhir-pekan.astro
var akhir_pekan_exports = /* @__PURE__ */ __exportAll({
	default: () => $$AkhirPekan,
	file: () => $$file,
	url: () => $$url
});
var $$AkhirPekan = createComponent(async ($$result, $$props, $$slots) => {
	const events = jakartaShows(await fetchEvents());
	const { start, end } = weekendRange();
	const pekan = eventsInRange(events, start, end).filter((e) => !isPast(e));
	const sabtu = fmtShort(start);
	const minggu = fmtShort(start + 864e5);
	return renderTemplate`${renderComponent($$result, "DateHub", $$DateHub, {
		"h1": "Acara Akhir Pekan Ini di Jakarta",
		"title": `Acara Akhir Pekan Jakarta (${sabtu}-${minggu}): ${pekan.length} Acara`,
		"description": `${pekan.length} acara akhir pekan di Jakarta, ${sabtu} sampai ${minggu}. Konser, pameran, festival, dan bazaar: jadwal, lokasi, harga.`,
		"intro": `Rencana Sabtu-Minggu, ${sabtu} sampai ${minggu}. ${pekan.length} acara yang masih bisa lu datangi.`,
		"events": pekan,
		"canonical": "/jakarta/akhir-pekan/",
		"breadcrumbName": "Akhir Pekan",
		"minItems": 3,
		"kosong": "Belum ada acara akhir pekan yang terdaftar. Cek semua acara Jakarta untuk yang lebih jauh."
	})}`;
}, "/root/adaacara/src/pages/jakarta/akhir-pekan.astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/akhir-pekan.astro";
var $$url = "/jakarta/akhir-pekan.html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/akhir-pekan@_@astro
var page = () => akhir_pekan_exports;
//#endregion
export { page };
