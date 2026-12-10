import { $ as __exportAll, E as isPast, O as jakartaShows, X as sortBySesi, h as fetchEvents } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate } from "./server_n06Rq9rH.mjs";
import { r as createComponent } from "./BaseLayout_DVpqHp5B.mjs";
import { a as fmtShort, o as weekRange, r as eventsInRange } from "./dates_B4a3xl8_.mjs";
import { t as $$DateHub } from "./DateHub_EMQmMr4p.mjs";
//#region src/pages/jakarta/minggu-ini.astro
var minggu_ini_exports = /* @__PURE__ */ __exportAll({
	default: () => $$MingguIni,
	file: () => $$file,
	url: () => $$url
});
var $$MingguIni = createComponent(async ($$result, $$props, $$slots) => {
	const events = jakartaShows(await fetchEvents());
	const { start, end } = weekRange();
	const pekan = sortBySesi(eventsInRange(events, start, end).filter((e) => !isPast(e)));
	const dari = fmtShort(start);
	const sampai = fmtShort(end - 1);
	return renderTemplate`${renderComponent($$result, "DateHub", $$DateHub, {
		"h1": "Acara Minggu Ini di Jakarta",
		"title": `Acara Minggu Ini di Jakarta (${dari}-${sampai}): ${pekan.length} Acara`,
		"description": `${pekan.length} acara di Jakarta untuk tujuh hari ke depan, ${dari} sampai ${sampai}. Jadwal, lokasi, dan harga tiket, diperbarui tiap jam.`,
		"intro": `Yang bisa lu datangi tujuh hari ke depan, ${dari} sampai ${sampai}. ${pekan.length} acara, termasuk yang sudah jalan dan masih berlangsung minggu ini.`,
		"events": pekan,
		"canonical": "/jakarta/minggu-ini/",
		"breadcrumbName": "Minggu Ini",
		"minItems": 3,
		"kosong": "Belum ada acara Jakarta untuk tujuh hari ke depan. Cek semua acara Jakarta untuk yang lebih jauh."
	})}`;
}, "/root/adaacara/src/pages/jakarta/minggu-ini.astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/minggu-ini.astro";
var $$url = "/jakarta/minggu-ini.html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/minggu-ini@_@astro
var page = () => minggu_ini_exports;
//#endregion
export { page };
