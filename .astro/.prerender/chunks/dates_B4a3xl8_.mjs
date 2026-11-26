import "./events_B30rLtFc.mjs";
//#region src/lib/dates.ts
var JKT_OFFSET_MS = 252e5;
var DAY_MS = 864e5;
function jakartaToday(now = /* @__PURE__ */ new Date()) {
	const shifted = new Date(now.getTime() + JKT_OFFSET_MS);
	const y = shifted.getUTCFullYear();
	const m = shifted.getUTCMonth();
	const d = shifted.getUTCDate();
	return {
		y,
		m,
		d,
		dow: shifted.getUTCDay(),
		midnightMs: Date.UTC(y, m, d) - JKT_OFFSET_MS
	};
}
/** Rentang satu hari Jakarta, digeser `offsetDays` dari hari ini. */
function dayRange(offsetDays = 0, now = /* @__PURE__ */ new Date()) {
	const start = jakartaToday(now).midnightMs + offsetDays * DAY_MS;
	return {
		start,
		end: start + DAY_MS
	};
}
/**
* Tujuh hari ke depan: hari ini 00:00 sampai 7 hari kemudian (jam Jakarta).
* Dipakai beranda ("Minggu Ini") dan /jakarta/minggu-ini/ supaya angka di beranda
* sama dengan jumlah kartu di halaman yang ditautkannya.
*/
function weekRange(now = /* @__PURE__ */ new Date()) {
	const t = jakartaToday(now);
	return {
		start: t.midnightMs,
		end: t.midnightMs + 7 * DAY_MS
	};
}
/** Akhir pekan terdekat: Sabtu 00:00 sampai Senin 00:00 waktu Jakarta. */
function weekendRange(now = /* @__PURE__ */ new Date()) {
	const t = jakartaToday(now);
	let start;
	if (t.dow === 0) start = t.midnightMs - DAY_MS;
	else if (t.dow === 6) start = t.midnightMs;
	else start = t.midnightMs + (6 - t.dow) * DAY_MS;
	return {
		start,
		end: start + 2 * DAY_MS
	};
}
function fmtShort(ms) {
	const s = new Date(ms + JKT_OFFSET_MS);
	return `${s.getUTCDate()} ${[
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"Mei",
		"Jun",
		"Jul",
		"Agu",
		"Sep",
		"Okt",
		"Nov",
		"Des"
	][s.getUTCMonth()]}`;
}
function fmtLong(ms) {
	const s = new Date(ms + JKT_OFFSET_MS);
	return `${[
		"Minggu",
		"Senin",
		"Selasa",
		"Rabu",
		"Kamis",
		"Jumat",
		"Sabtu"
	][s.getUTCDay()]}, ${s.getUTCDate()} ${[
		"Januari",
		"Februari",
		"Maret",
		"April",
		"Mei",
		"Juni",
		"Juli",
		"Agustus",
		"September",
		"Oktober",
		"November",
		"Desember"
	][s.getUTCMonth()]} ${s.getUTCFullYear()}`;
}
/**
* Jam mulai acara untuk chip Pagi/Siang/Malam di hub "hari ini".
* Ambangnya sama dengan ?waktu= di API Atlas: pagi sebelum 12.00, siang 12.00 sampai
* 16.59, malam 17.00 ke atas (jam WIB). Acara yang sudah mulai sebelum hari ini
* (pameran, festival, pass multi-hari) tidak punya jam mulai hari ini, jadi dianggap
* bisa didatangi kapan saja dan masuk ketiga pilihan.
*/
function bucketWaktu(iso, mulaiHariMs) {
	const t = new Date(iso).getTime();
	if (!Number.isFinite(t)) return [];
	if (t < mulaiHariMs) return [
		"pagi",
		"siang",
		"malam"
	];
	const jam = new Date(t + JKT_OFFSET_MS).getUTCHours();
	return [jam < 12 ? "pagi" : jam < 17 ? "siang" : "malam"];
}
/**
* Event yang beririsan dengan rentang waktu. Event multi-hari yang mulai sebelum
* rentang tetap ikut selama belum selesai (misal pameran 3 hari).
*/
function eventsInRange(events, start, end) {
	return events.filter((e) => {
		const s = new Date(e.start_datetime).getTime();
		if (isNaN(s)) return false;
		const eEnd = new Date(e.end_datetime || e.start_datetime).getTime();
		return s < end && (isNaN(eEnd) ? s : eEnd) >= start;
	}).sort((a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime());
}
//#endregion
export { fmtShort as a, fmtLong as i, dayRange as n, weekRange as o, eventsInRange as r, weekendRange as s, bucketWaktu as t };
