import { $ as __exportAll, E as isPast, O as jakartaShows, h as fetchEvents } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate } from "./server_n06Rq9rH.mjs";
import { r as createComponent } from "./BaseLayout_DVpqHp5B.mjs";
import { a as fmtShort, i as fmtLong, n as dayRange, r as eventsInRange } from "./dates_B4a3xl8_.mjs";
import { t as $$DateHub } from "./DateHub_EMQmMr4p.mjs";
//#region src/pages/jakarta/besok.astro
var besok_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Besok,
	file: () => $$file,
	url: () => $$url
});
var $$Besok = createComponent(async ($$result, $$props, $$slots) => {
	const events = jakartaShows(await fetchEvents());
	const { start, end } = dayRange(1);
	const besok = eventsInRange(events, start, end).filter((e) => !isPast(e));
	const tanggal = fmtLong(start);
	return renderTemplate`${renderComponent($$result, "DateHub", $$DateHub, {
		"h1": "Acara Besok di Jakarta",
		"title": `Acara Besok di Jakarta ${fmtShort(start)}: ${besok.length} Acara`,
		"description": `Acara yang berlangsung besok, ${tanggal}, di Jakarta. ${besok.length} acara: jadwal, lokasi, dan harga tiket.`,
		"intro": `Rencana buat besok, ${tanggal}. ${besok.length} acara yang belum mulai atau masih berjalan.`,
		"events": besok,
		"canonical": "/jakarta/besok/",
		"breadcrumbName": "Besok",
		"minItems": 2,
		"kosong": "Belum ada acara terjadwal besok. Cek akhir pekan atau semua acara Jakarta."
	})}`;
}, "/root/adaacara/src/pages/jakarta/besok.astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/besok.astro";
var $$url = "/jakarta/besok.html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/besok@_@astro
var page = () => besok_exports;
//#endregion
export { page };
