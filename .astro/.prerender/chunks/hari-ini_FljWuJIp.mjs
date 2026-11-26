import { $ as __exportAll, E as isPast, O as jakartaShows, h as fetchEvents } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate } from "./server_n06Rq9rH.mjs";
import { r as createComponent } from "./BaseLayout_DVpqHp5B.mjs";
import { a as fmtShort, i as fmtLong, n as dayRange, r as eventsInRange, t as bucketWaktu } from "./dates_B4a3xl8_.mjs";
import { t as $$DateHub } from "./DateHub_EMQmMr4p.mjs";
//#region src/pages/jakarta/hari-ini.astro
var hari_ini_exports = /* @__PURE__ */ __exportAll({
	default: () => $$HariIni,
	file: () => $$file,
	url: () => $$url
});
var $$HariIni = createComponent(async ($$result, $$props, $$slots) => {
	const events = jakartaShows(await fetchEvents());
	const { start, end } = dayRange(0);
	const hari = eventsInRange(events, start, end).filter((e) => !isPast(e));
	const tanggal = fmtLong(start);
	const perJam = {
		pagi: 0,
		siang: 0,
		malam: 0
	};
	let sudahJalan = 0;
	for (const e of hari) {
		if (new Date(e.start_datetime).getTime() < start) sudahJalan += 1;
		for (const b of bucketWaktu(e.start_datetime, start)) perJam[b] += 1;
	}
	const rincianJam = `Pagi ${perJam.pagi}, siang ${perJam.siang}, malam ${perJam.malam}.`;
	const gratis = hari.filter((e) => e.is_free === true).length;
	const angka = gratis > 0 ? `${hari.length} Event, ${gratis} Gratis` : `${hari.length} Event`;
	const kandidatJudul = [
		`Acara Jakarta Hari Ini ${fmtShort(start)}: ${angka} | AdaAcara`,
		`Acara Jakarta Hari Ini: ${angka} | AdaAcara`,
		`Jakarta Hari Ini: ${angka} | AdaAcara`
	];
	const judul = kandidatJudul.find((j) => j.length <= 60) || kandidatJudul[kandidatJudul.length - 1];
	const diperbarui = (/* @__PURE__ */ new Date()).toLocaleString("id-ID", {
		timeZone: "Asia/Jakarta",
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		hour12: false
	}) + " WIB";
	const capData = hari.map((e) => new Date(e.updated_at).getTime()).filter((t) => Number.isFinite(t));
	const modified = new Date(Math.max(start, ...capData));
	return renderTemplate`${renderComponent($$result, "DateHub", $$DateHub, {
		"h1": "Acara Hari Ini di Jakarta",
		"title": judul,
		"description": `Acara di Jakarta hari ini, ${tanggal}: ${hari.length} acara${gratis > 0 ? `, ${gratis} gratis` : ""}. Saring pagi, siang, atau malam: jadwal, venue, harga tiket.`,
		"diperbarui": diperbarui,
		"modified": modified,
		"intro": `Yang bisa lu datangi hari ini, ${tanggal}. Total ${hari.length} acara. ${rincianJam}`,
		"events": hari,
		"canonical": "/jakarta/hari-ini/",
		"breadcrumbName": "Hari Ini",
		"minItems": 2,
		"waktuFilter": true,
		"mulaiHari": start,
		"kosong": "Nggak ada acara terjadwal hari ini. Cek besok atau akhir pekan."
	})}`;
}, "/root/adaacara/src/pages/jakarta/hari-ini.astro", void 0);
var $$file = "/root/adaacara/src/pages/jakarta/hari-ini.astro";
var $$url = "/jakarta/hari-ini.html";
//#endregion
//#region \0virtual:astro:page:src/pages/jakarta/hari-ini@_@astro
var page = () => hari_ini_exports;
//#endregion
export { page };
