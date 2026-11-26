import { $ as __exportAll, B as priceInfo, H as rentangAcara, L as pageEvents, Q as zonaKota, h as fetchEvents, i as berlakuLabel } from "./events_B30rLtFc.mjs";
//#region src/pages/kalender.ics.ts
var kalender_ics_exports = /* @__PURE__ */ __exportAll({ GET: () => GET });
var SITE = "adaacara.id";
var BATAS_DESKRIPSI = 400;
function esc(s) {
	return String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
function fold(line) {
	const LIMIT = 75;
	const out = [];
	let cur = "";
	let bytes = 0;
	for (const ch of line) {
		const b = Buffer.byteLength(ch, "utf8");
		const limit = out.length === 0 ? LIMIT : 74;
		if (bytes + b > limit) {
			out.push(cur);
			cur = "";
			bytes = 0;
		}
		cur += ch;
		bytes += b;
	}
	if (cur) out.push(cur);
	if (!out.length) return "";
	return out[0] + out.slice(1).map((s) => "\r\n " + s).join("");
}
function toUtc(d) {
	if (isNaN(d.getTime())) return "";
	return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
function potongTeks(teks, batas) {
	const t = (teks || "").trim();
	if (t.length <= batas) return t;
	const potong = t.slice(0, batas);
	const spasi = potong.lastIndexOf(" ");
	return (spasi > batas * .6 ? potong.slice(0, spasi) : potong).replace(/[\s,;:.]+$/, "") + "...";
}
var GET = async () => {
	const all = await fetchEvents();
	const upcoming = pageEvents(all).sort((a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime());
	const now = /* @__PURE__ */ new Date();
	const nowUtc = toUtc(now);
	const lines = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//AdaAcara//Acara Mendatang Indonesia//ID",
		"CALSCALE:GREGORIAN",
		"METHOD:PUBLISH",
		fold("X-WR-CALNAME:Acara Mendatang di Indonesia - AdaAcara"),
		fold("X-WR-CALDESC:Acara mendatang dari semua kota di adaacara.id, diperbarui otomatis tiap jam"),
		"X-WR-TIMEZONE:Asia/Jakarta",
		"REFRESH-INTERVAL;VALUE=DURATION:PT12H",
		"X-PUBLISHED-TTL:PT12H"
	];
	let jumlah = 0;
	for (const e of upcoming) {
		const mulai = new Date(e.start_datetime);
		if (isNaN(mulai.getTime())) continue;
		const rentang = rentangAcara(e.start_datetime, e.end_datetime);
		const selesaiSumber = rentang.selesai ? new Date(rentang.selesai) : mulai;
		const selesai = isNaN(selesaiSumber.getTime()) || selesaiSumber.getTime() < mulai.getTime() ? mulai : selesaiSumber;
		const jendelaBerlaku = rentang.jendela;
		const belumMulai = mulai.getTime() >= now.getTime() - 18e5;
		const belumSelesai = selesai.getTime() >= now.getTime();
		if (jendelaBerlaku ? !belumMulai : !belumSelesai) continue;
		const start = toUtc(mulai);
		if (!start) continue;
		const akhir = jendelaBerlaku ? new Date(mulai.getTime() + 108e5) : selesai;
		const end = toUtc(akhir <= mulai ? new Date(mulai.getTime() + 108e5) : akhir);
		const price = priceInfo(e);
		const tempat = [e.venue?.name, e.city].filter(Boolean).join(", ");
		const desc = [
			potongTeks(e.description || "", BATAS_DESKRIPSI),
			berlakuLabel(rentang, zonaKota(e.city).tz),
			`Harga: ${price.label}`,
			e.url ? `Info/tiket: ${e.url}` : "",
			`Sumber: https://${SITE}/e/${e.slug}/`
		].filter(Boolean).join("\n");
		lines.push("BEGIN:VEVENT", fold(`UID:${e.slug}@${SITE}`), `DTSTAMP:${nowUtc}`, `DTSTART:${start}`, `DTEND:${end}`, fold(`SUMMARY:${esc(e.title)}`), fold(`LOCATION:${esc(tempat)}`), fold(`DESCRIPTION:${esc(desc)}`), fold(`URL:https://${SITE}/e/${e.slug}/`), fold(`CATEGORIES:${(e.category || []).map((c) => String(c).replace(/[\\;,]/g, " ")).join(",")}`), "STATUS:CONFIRMED", "TRANSP:OPAQUE", "END:VEVENT");
		jumlah += 1;
	}
	lines.push("END:VCALENDAR");
	return new Response(lines.join("\r\n") + "\r\n", { headers: {
		"Content-Type": "text/calendar; charset=utf-8",
		"Content-Disposition": "inline; filename=\"adaacara.ics\"",
		"Cache-Control": "public, max-age=1800",
		"X-Event-Count": String(jumlah)
	} });
};
//#endregion
//#region \0virtual:astro:page:src/pages/kalender.ics@_@ts
var page = () => kalender_ics_exports;
//#endregion
export { page };
