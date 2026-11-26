import fs from "node:fs";
//#region \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
//#endregion
//#region src/lib/events.ts
var IMG_MAP = {};
try {
	IMG_MAP = JSON.parse(fs.readFileSync(process.cwd() + "/public/data/img-map.json", "utf8"));
} catch {
	IMG_MAP = {};
}
var IMG_BURUK = /* @__PURE__ */ new Set();
try {
	const state = JSON.parse(fs.readFileSync(process.cwd() + "/public/data/img-state.json", "utf8"));
	IMG_BURUK = new Set(Object.entries(state?.gagal || {}).filter(([, n]) => Number(n) >= 2).map(([url]) => url));
} catch {
	IMG_BURUK = /* @__PURE__ */ new Set();
}
var API_BASE = ((typeof process !== "undefined" ? process.env : {}).ADAACARA_API_BASE || "http://192.168.18.4:8100").replace(/\/+$/, "");
var API_URL = `${API_BASE}/v1/events`;
function cleanBlock(value) {
	if (typeof value !== "string") return "";
	return value.replace(/\r/g, "").replace(/[\u00a0]/g, " ").replace(/\s*[\u2014\u2013]\s*/g, " - ").split("\n").map((b) => b.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
var ENTITAS = {
	amp: "&",
	"#38": "&",
	quot: "\"",
	apos: "'",
	"#39": "'",
	nbsp: " "
};
function decodeEntitas(value) {
	return value.replace(/&(amp|quot|apos|nbsp|#38|#39);/g, (m, k) => ENTITAS[k] ?? m);
}
function cleanText(value) {
	if (typeof value !== "string") return "";
	return decodeEntitas(value).replace(/\s*[\u2014\u2013]\s*/g, " - ").replace(/\s+/g, " ").trim();
}
function toIso(value) {
	const s = typeof value === "string" ? value.trim() : "";
	if (!s) return "";
	const d = new Date(s);
	return isNaN(d.getTime()) ? "" : s;
}
function cleanTitle(judul) {
	let t = judul;
	t = t.replace(/[\[(]([^\])]*)[\])]/g, (m, isi) => /(\d|\bshow\b|\bday\b|\bpm\b|\bam\b|\bwib\b)/i.test(isi) ? " " : m);
	t = t.replace(/\s*[-–—|]\s*show\s*\d+.*$/i, "");
	t = t.replace(/\s*[-–—|]\s*(hari|day)\s*\d+.*$/i, "");
	t = t.replace(/\s+/g, " ").trim();
	t = t.replace(/[\s,;:.\-–—|]+$/, "");
	return t.length >= 3 ? t : judul.trim();
}
function akhirWajar(startIso, endIso) {
	if (!endIso) return startIso;
	const a = new Date(startIso).getTime();
	const b = new Date(endIso).getTime();
	if (isNaN(a) || isNaN(b) || b <= a) return startIso;
	if (b - a > 316224e5) return startIso;
	return endIso;
}
function normalise(raw) {
	const slug = cleanText(raw?.slug).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "");
	const start = toIso(raw?.start_datetime);
	if (!slug || !start) return null;
	if (!raw?.title || !raw?.venue?.name) return null;
	return {
		id: cleanText(raw?.id) || slug,
		slug,
		title: cleanTitle(cleanText(raw?.title) || slug),
		description: cleanBlock(raw?.description),
		url: typeof raw?.url === "string" ? raw.url.trim() : "",
		image: (() => {
			const asli = typeof raw?.image === "string" ? raw.image.trim() : "";
			if (IMG_BURUK.has(asli)) return "";
			const peta = IMG_MAP[asli];
			if (peta) return (typeof peta === "string" ? peta : peta.thumb) || "";
			return /^https?:\/\//i.test(asli) ? asli : "";
		})(),
		imageLarge: (() => {
			const asli = typeof raw?.image === "string" ? raw.image.trim() : "";
			if (IMG_BURUK.has(asli)) return "";
			const peta = IMG_MAP[asli];
			if (typeof peta === "string") return peta;
			if (peta) return peta.large || peta.thumb;
			return /^https?:\/\//i.test(asli) ? asli : "";
		})(),
		start_datetime: start,
		end_datetime: akhirWajar(start, toIso(raw?.end_datetime)),
		city: cleanText(raw?.city) || "Jakarta",
		venue: {
			name: cleanText(raw?.venue?.name) || "Lokasi belum diumumkan",
			address: cleanText(raw?.venue?.address),
			lat: typeof raw?.venue?.lat === "number" ? raw.venue.lat : null,
			lng: typeof raw?.venue?.lng === "number" ? raw.venue.lng : null
		},
		category: (() => {
			const dasar = Array.isArray(raw?.category) ? raw.category.map(cleanText).filter(Boolean) : [];
			const judul = cleanText(raw?.title);
			if (/\b(musical|teater|theatre|drama|opera|wayang|sendratari)\b/i.test(judul) && dasar.includes("konser") && !dasar.includes("teater")) return dasar.map((c) => c === "konser" ? "teater" : c);
			return dasar;
		})(),
		tags: Array.isArray(raw?.tags) ? raw.tags.map(cleanText).filter(Boolean) : [],
		organizer: cleanText(raw?.organizer),
		price: {
			min: typeof raw?.price?.min === "number" ? raw.price.min : null,
			max: typeof raw?.price?.max === "number" ? raw.price.max : null,
			currency: cleanText(raw?.price?.currency) || "IDR"
		},
		source: cleanText(raw?.source),
		updated_at: cleanText(raw?.updated_at),
		area: cleanText(raw?.area),
		status: cleanText(raw?.status),
		is_free: typeof raw?.is_free === "boolean" ? raw.is_free : null,
		price_note: cleanText(raw?.price_note),
		quality_score: typeof raw?.quality_score === "number" ? raw.quality_score : null,
		series_key: cleanText(raw?.series_key),
		first_seen_at: toIso(raw?.first_seen_at),
		last_seen_at: toIso(raw?.last_seen_at),
		dedupe_key: cleanText(raw?.dedupe_key)
	};
}
var pending = null;
function unikSlug(events) {
	const terakhir = /* @__PURE__ */ new Map();
	for (const e of events) terakhir.set(e.slug, e);
	const dipakai = new Set(events.map((e) => e.slug));
	const hitung = /* @__PURE__ */ new Map();
	return events.map((e) => {
		const juara = terakhir.get(e.slug);
		if (juara === e || juara && showKey(juara) === showKey(e)) return e;
		let n = (hitung.get(e.slug) || 1) + 1;
		let calon = `${e.slug}-${n}`;
		while (dipakai.has(calon)) calon = `${e.slug}-${++n}`;
		hitung.set(e.slug, n);
		dipakai.add(calon);
		console.log(`[events] slug kembar, acara beda: ${e.title} -> /e/${calon}/`);
		return {
			...e,
			slug: calon
		};
	});
}
function kalimatPembuka(e) {
	const zona = zonaKota(e.city);
	const mulai = e.start_datetime;
	const rentang = rentangAcara(e.start_datetime, e.end_datetime);
	const jam = formatTime(mulai, zona.tz);
	const hari = rentang.jendela || mulai.slice(0, 10) === rentang.selesai.slice(0, 10) || !rentang.selesai ? `${formatFullDate(mulai, zona.tz)}${jam ? `, pukul ${jam} ${zona.label}` : ""}` : dateRangeLabel(mulai, rentang.selesai, zona.tz);
	const tempat = [e.venue?.name, e.city].filter(Boolean).join(", ");
	return `${(e.title || "").replace(/[\s.]+$/, "")} berlangsung ${hari}${tempat ? ` di ${tempat}` : ""}.`;
}
function beriPembeda(events) {
	const kunci = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
	const JENDELA = 140;
	const grup = /* @__PURE__ */ new Map();
	for (const e of events) {
		const d = (e.description || "").trim();
		if (d.length < 40) continue;
		const k = kunci(d).slice(0, JENDELA);
		const arr = grup.get(k);
		if (arr) arr.push(e);
		else grup.set(k, [e]);
	}
	const pembeda = /* @__PURE__ */ new Map();
	for (const arr of grup.values()) {
		const halaman = new Set(arr.map((e) => e.slug));
		if (halaman.size < 2) continue;
		const perHalaman = /* @__PURE__ */ new Map();
		for (const e of arr) perHalaman.set(e.id, kalimatPembuka(e));
		if (new Set(perHalaman.values()).size !== halaman.size) {
			console.log(`[events] deskripsi kembar, pembeda belum cukup: ${[...halaman].join(", ")}`);
			continue;
		}
		for (const [id, s] of perHalaman) pembeda.set(id, s);
	}
	if (!pembeda.size) return events;
	console.log(`[events] ${pembeda.size} acara diberi kalimat pembeda (deskripsi sumber kembar)`);
	return events.map((e) => {
		const s = pembeda.get(e.id);
		return s ? {
			...e,
			description: `${s}\n${e.description}`
		} : e;
	});
}
function kunciAcara(e) {
	return `${(e.title || "").toLowerCase().replace(/[^a-z0-9]/g, "")}|${e.start_datetime.slice(0, 10)}`;
}
var POLA_UJI = /\b(testing|dummy|contoh|coba)\b|demo ekskul/i;
function acaraUjiCoba(e) {
	return POLA_UJI.test(e.title || "");
}
function pageEvents(events) {
	const map = /* @__PURE__ */ new Map();
	const kunciJudul = /* @__PURE__ */ new Set();
	for (const e of events) {
		if (isPast(e)) continue;
		if (acaraUjiCoba(e)) continue;
		const kj = kunciAcara(e);
		if (map.has(e.slug) || kunciJudul.has(kj)) continue;
		kunciJudul.add(kj);
		map.set(e.slug, e);
	}
	return [...map.values()];
}
function baruLewat(event, now = /* @__PURE__ */ new Date()) {
	const end = new Date(event.end_datetime || event.start_datetime);
	if (isNaN(end.getTime())) return false;
	const ms = now.getTime() - end.getTime();
	return ms >= 0 && ms <= 6048e5;
}
function pageEventsLewat(events) {
	const aktif = pageEvents(events);
	const slugTerpakai = new Set(aktif.map((e) => e.slug));
	const kunciTerpakai = new Set(aktif.map((e) => kunciAcara(e)));
	const hasil = [];
	for (const e of events) {
		if (!baruLewat(e)) continue;
		if (e.status === "cancelled") continue;
		const qs = typeof e.quality_score === "number" ? e.quality_score : null;
		if (qs !== null && qs < 60) continue;
		const kj = kunciAcara(e);
		if (slugTerpakai.has(e.slug) || kunciTerpakai.has(kj)) continue;
		slugTerpakai.add(e.slug);
		kunciTerpakai.add(kj);
		hasil.push(e);
	}
	return hasil;
}
function bacaArsipFeed() {
	try {
		const d = JSON.parse(fs.readFileSync(process.cwd() + "/.feed-archive.json", "utf8"));
		return Object.values(d?.entries || {});
	} catch {
		return [];
	}
}
function arsipHilang(events, sudahDibangun = /* @__PURE__ */ new Set()) {
	const terpakai = /* @__PURE__ */ new Set([...events.map((e) => e.slug), ...sudahDibangun]);
	const kunciTerpakai = new Set(events.map((e) => kunciAcara(e)));
	const hasil = [];
	for (const ent of bacaArsipFeed()) {
		const page = typeof ent?.page === "string" ? ent.page : "";
		if (!page || terpakai.has(page)) continue;
		const e = ent?.event;
		if (!e || typeof e !== "object" || !e.slug || !e.title) continue;
		if (e.slug !== page || /[^a-z0-9-]/.test(page)) continue;
		if (e.status === "cancelled") continue;
		const qs = typeof e.quality_score === "number" ? e.quality_score : null;
		if (qs !== null && qs < 60) continue;
		const kj = kunciAcara(e);
		if (kunciTerpakai.has(kj)) continue;
		if (!((Date.now() - new Date(ent.last || 0).getTime()) / 864e5 <= 14)) continue;
		terpakai.add(e.slug);
		kunciTerpakai.add(kj);
		hasil.push(e);
	}
	return hasil;
}
function satuPerAcara(events) {
	const kunciJudul = /* @__PURE__ */ new Set();
	const hasil = [];
	for (const e of events) {
		const kj = kunciAcara(e);
		if (kunciJudul.has(kj)) {
			console.log(`[events] judul+tanggal kembar dibuang: ${e.title} (/e/${e.slug}/)`);
			continue;
		}
		kunciJudul.add(kj);
		hasil.push(e);
	}
	return hasil;
}
async function ambilJson(url) {
	const res = await fetch(url, {
		headers: { accept: "application/json" },
		signal: AbortSignal.timeout(2e4)
	});
	if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
	return res.json();
}
function denganParam(params) {
	const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
	return q ? `${API_URL}?${q}` : API_URL;
}
async function load() {
	try {
		const semua = /* @__PURE__ */ new Map();
		const tambah = (arr) => {
			for (const e of arr) if (e && typeof e.id === "string" && !semua.has(e.id)) semua.set(e.id, e);
		};
		const pertama = await ambilJson(denganParam({ limit: "200" }));
		const halamanPertama = (pertama?.data || []).length;
		tambah(pertama?.data || []);
		let cursor = pertama?.next_cursor;
		for (let i = 0; pertama?.has_more && cursor && i < 20; i += 1) {
			const lanjut = await ambilJson(denganParam({
				limit: "200",
				cursor
			}));
			const sebelum = semua.size;
			tambah(lanjut?.data || []);
			if (semua.size === sebelum) break;
			cursor = lanjut?.next_cursor;
			if (!lanjut?.has_more) break;
		}
		if (pertama?.has_more && semua.size <= halamanPertama) {
			const facets = await ambilJson(`${API_BASE}/v1/facets`);
			const kota = facets?.cities || {};
			const kategori = Object.keys(facets?.categories || {});
			const bulan = Object.keys(facets?.months || {});
			for (const [namaKota, jumlah] of Object.entries(kota)) {
				if (Number(jumlah) < 5) continue;
				if (Number(jumlah) <= 50) {
					tambah((await ambilJson(denganParam({ city: namaKota })))?.data || []);
					continue;
				}
				for (const kat of kategori) {
					const body = await ambilJson(denganParam({
						city: namaKota,
						category: kat
					}));
					if (body?.has_more) for (const bln of bulan) tambah((await ambilJson(denganParam({
						city: namaKota,
						category: kat,
						month: bln
					})))?.data || []);
					else tambah(body?.data || []);
				}
			}
		}
		const mentah = [...semua.values()];
		const dariApi = mentah.map(normalise).filter((e) => e !== null);
		const tambahan = (() => {
			try {
				const isi = fs.readFileSync(process.cwd() + "/public/data/extra-events.json", "utf8");
				const arr = JSON.parse(isi);
				if (!Array.isArray(arr)) return [];
				return arr.map((r) => normalise(r)).filter((e) => e !== null);
			} catch {
				return [];
			}
		})();
		const kunci = (e) => e.title.toLowerCase().replace(/[^a-z0-9]/g, "") + "|" + e.start_datetime.slice(0, 10);
		const sudahAda = new Set(dariApi.map(kunci));
		const tambahanBaru = tambahan.filter((e) => !sudahAda.has(kunci(e)));
		if (tambahanBaru.length) console.log(`[events] ${tambahanBaru.length} acara tambahan dari sumber resmi`);
		const events = [...dariApi, ...tambahanBaru];
		let SAMPAUL = {};
		try {
			SAMPAUL = JSON.parse(fs.readFileSync(process.cwd() + "/public/data/gen-covers.json", "utf8"));
		} catch {
			SAMPAUL = {};
		}
		for (const e of events) if (!e.image && SAMPAUL[e.slug]) {
			e.image = SAMPAUL[e.slug];
			e.imageLarge = SAMPAUL[e.slug];
		}
		const SAMPAH = /\b(bootcamp|ielts|toefl|mcu|medical check|training|assessment|webinar|online course)\b/i;
		const layak = (e) => {
			const desk = (e.description || "").trim().length;
			const adaLink = !!e.url;
			if (SAMPAH.test(e.title) && (e.quality_score ?? 0) < 60) return false;
			return desk >= 60 && adaLink;
		};
		const bersih = events.filter((e) => {
			if (acaraUjiCoba(e)) return false;
			const q = e.quality_score;
			if (q !== null && q >= 40) return true;
			return layak(e);
		});
		const dibuang = events.length - bersih.length;
		const unik = beriPembeda(satuPerAcara(unikSlug(bersih)));
		const ditandai = bersih.length - unik.length;
		console.log(`[events] ${unik.length} event dipakai (${mentah.length} mentah, ${dibuang} dibuang karena skor/kelengkapan, ${ditandai} kembar/bentrok slug)`);
		try {
			fs.writeFileSync(process.cwd() + "/.feed-live.json", JSON.stringify(unik));
		} catch (err) {
			console.warn(`[events] gagal menulis .feed-live.json: ${err.message}`);
		}
		return unik;
	} catch (err) {
		console.warn(`[events] GAGAL ambil data dari ${API_URL}: ${err.message}. Build lanjut dengan daftar kosong.`);
		return [];
	}
}
function fetchEvents() {
	if (!pending) pending = load();
	return pending;
}
function sebutKota(nama, kota) {
	const n = (nama || "").toLowerCase();
	const k = (kota || "").replace(/\s+/g, " ").trim().toLowerCase();
	if (!k) return false;
	const polaKota = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
	return new RegExp(`(?<![\\p{L}\\p{N}])${polaKota}(?![\\p{L}\\p{N}])`, "u").test(n);
}
function serpTitle(nama, kota, tanggal, tanggalPendek) {
	const bersih = cleanText(nama).replace(/\s+/g, " ").trim();
	const kotaBersih = cleanText(kota || "").replace(/\s+/g, " ").trim();
	const dasar = kotaBersih && !sebutKota(bersih, kotaBersih) ? `${bersih} di ${kotaBersih}` : bersih;
	const tgl = (tanggal || "").trim();
	const tglRingkas = (tanggalPendek || "").trim();
	const kandidat = [
		tgl ? `${dasar} · ${tgl}` : "",
		tglRingkas ? `${dasar} · ${tglRingkas}` : "",
		`${dasar} | AdaAcara`
	].filter(Boolean);
	for (const k of kandidat) if (k.length <= 60) return k;
	const rapikan = (s) => s.replace(/[\s,;:\-–—|·]+$/, "").replace(/\s+(di|in|at|on|for|the|of|and|&|x|ke|dan)$/i, "").replace(/[\s,;:\-–—|·&]+$/, "");
	if (tglRingkas) {
		const akhiran = ` · ${tglRingkas}`;
		if ((dasar + akhiran).length <= 60) return `${dasar}${akhiran}`;
		const sisa = 60 - akhiran.length;
		const potong = rapikan(dasar.slice(0, sisa).replace(/\s+\S*$/, ""));
		if (potong.length >= 10) return `${potong}${akhiran}`;
	}
	if (dasar.length <= 60) return dasar;
	return `${rapikan(dasar.slice(0, 57).replace(/\s+\S*$/, ""))}...`;
}
function judulArsip(nama, kota, batas = 60) {
	const depan = "Arsip: ";
	const belakang = " | AdaAcara";
	const bersih = cleanText(nama || "").replace(/\s+/g, " ").trim() || "Acara";
	const kotaBersih = cleanText(kota || "").replace(/\s+/g, " ").trim();
	const dasar = kotaBersih && !bersih.toLowerCase().includes(kotaBersih.toLowerCase()) ? `${bersih} di ${kotaBersih}` : bersih;
	const sisa = batas - 7 - 11;
	const rapikan = (s) => s.replace(/[\s,;:\-–—|·]+$/, "").replace(/\s+(di|ke|dari|untuk|dengan|pada|dan|atau|the|with|at|of|and|for|in|on|by|to|x|vs|&|\+)$/i, "").replace(/[\s,;:\-–—|·&+]+$/, "");
	if (dasar.length <= sisa) return `${depan}${dasar}${belakang}`;
	let inti = rapikan(dasar.slice(0, sisa).replace(/\s+\S*$/, ""));
	while (inti && inti.length > sisa - 1) inti = rapikan(inti.replace(/\s+\S*$/, ""));
	if (!inti) inti = rapikan(dasar.slice(0, sisa - 1));
	return `${depan}${inti}…${belakang}`;
}
function sortByDate(events) {
	return [...events].sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
}
function sedangBerlangsung(event, now = /* @__PURE__ */ new Date()) {
	const mulai = new Date(event.start_datetime).getTime();
	const akhir = new Date(event.end_datetime || event.start_datetime).getTime();
	if (isNaN(mulai) || isNaN(akhir)) return false;
	return mulai <= now.getTime() && akhir >= now.getTime();
}
function sortBySesi(events, now = /* @__PURE__ */ new Date()) {
	const ms = (iso) => {
		const t = iso ? new Date(iso).getTime() : NaN;
		return isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
	};
	const kini = now.getTime();
	return [...events].sort((a, b) => {
		const mulaiA = ms(a.start_datetime);
		const mulaiB = ms(b.start_datetime);
		const jalanA = mulaiA <= kini;
		if (jalanA !== mulaiB <= kini) return jalanA ? -1 : 1;
		if (jalanA) {
			const bedaAkhir = ms(a.end_datetime || a.start_datetime) - ms(b.end_datetime || b.start_datetime);
			if (bedaAkhir) return bedaAkhir;
		}
		if (mulaiA !== mulaiB) return mulaiA - mulaiB;
		return a.slug.localeCompare(b.slug);
	});
}
function pisahBerlakuTerus(events, now = /* @__PURE__ */ new Date()) {
	const jadwal = [];
	const berlakuTerus = [];
	for (const e of events) if (rentangAcara(e.start_datetime, e.end_datetime).jendela && sedangBerlangsung(e, now)) berlakuTerus.push(e);
	else jadwal.push(e);
	return {
		jadwal: sortBySesi(jadwal, now),
		berlakuTerus: sortBySesi(berlakuTerus, now)
	};
}
var judulCache = null;
function judulHalaman(events) {
	if (judulCache && judulCache.sumber === events) return judulCache.hasil;
	const halaman = pageEvents(events);
	const tanggalPanjang = (e) => new Date(e.start_datetime).toLocaleString("id-ID", {
		day: "numeric",
		month: "short",
		hour: "2-digit",
		minute: "2-digit",
		timeZone: zonaKota(e.city).tz
	});
	const dasar = /* @__PURE__ */ new Map();
	for (const e of halaman) dasar.set(e.slug, serpTitle(e.title, e.city, tanggalPanjang(e)));
	const grup = /* @__PURE__ */ new Map();
	for (const e of halaman) {
		const k = dasar.get(e.slug);
		const isi = grup.get(k);
		if (isi) isi.push(e);
		else grup.set(k, [e]);
	}
	const hasil = new Map(dasar);
	const terpakai = /* @__PURE__ */ new Set();
	for (const [t, isi] of grup) if (isi.length === 1) terpakai.add(t);
	const tanggalPendek = (e) => new Date(e.start_datetime).toLocaleDateString("id-ID", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: zonaKota(e.city).tz
	});
	for (const [t, isi] of grup) {
		if (isi.length < 2) continue;
		const bedaHari = new Set(isi.map((e) => e.start_datetime.slice(0, 10))).size > 1;
		const urut = [...isi].sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
		for (let i = 0; i < urut.length; i++) {
			const e = urut[i];
			const jam = formatTime(e.start_datetime, zonaKota(e.city).tz);
			const tanggal = tanggalPendek(e);
			const kandidat = (bedaHari ? [
				tanggal,
				[tanggal, jam].filter(Boolean).join(" "),
				jam
			] : [
				jam,
				[tanggal, jam].filter(Boolean).join(" "),
				tanggal
			]).filter(Boolean);
			let judul = "";
			for (const pembeda of kandidat) {
				const coba = serpTitle(e.title, e.city, void 0, pembeda);
				if (!terpakai.has(coba)) {
					judul = coba;
					break;
				}
			}
			if (!judul) {
				const ujung = e.slug.split("-").slice(-1)[0];
				judul = serpTitle(e.title, e.city, void 0, `${kandidat[0] || ""} ${ujung}`.trim());
			}
			hasil.set(e.slug, judul);
			terpakai.add(judul);
		}
	}
	const dup = halaman.length - new Set(hasil.values()).size;
	if (dup > 0) console.warn(`[events] masih ada ${dup} title tab dobel setelah pembeda`);
	judulCache = {
		sumber: events,
		hasil
	};
	return hasil;
}
function showKey(e) {
	if (e.series_key) return `series:${e.series_key}`;
	return `${(e.title || "").toLowerCase()}|${(e.venue?.name || "").toLowerCase()}`;
}
function collapseShows(events) {
	const pilih = /* @__PURE__ */ new Map();
	const jumlah = /* @__PURE__ */ new Map();
	for (const e of events) {
		const k = showKey(e);
		jumlah.set(k, (jumlah.get(k) || 0) + 1);
		const ada = pilih.get(k);
		if (!ada || e.start_datetime < ada.start_datetime) pilih.set(k, e);
	}
	return [...pilih.values()].map((e) => ({
		...e,
		show_count: jumlah.get(showKey(e)) || 1
	}));
}
function sameVenue(events, event) {
	const rapikan = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
	const kunci = rapikan(event.venue?.name);
	if (kunci.length < 6) return [];
	if (/^(jakarta|indonesia|online|zoom|tba|unknown|jakarta pusat|jakarta selatan|jakarta barat|jakarta timur|jakarta utara)$/.test(kunci)) return [];
	if (kunci.startsWith("online")) return [];
	const kunciAcara = showKey(event);
	return events.filter((e) => e.slug !== event.slug && showKey(e) !== kunciAcara && rapikan(e.venue?.name) === kunci && !isPast(e));
}
function siblingShows(events, event) {
	const k = showKey(event);
	return events.filter((e) => e.id !== event.id && showKey(e) === k).sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
}
function isJakartaCity(city) {
	return /^jakarta\b/i.test((city || "").trim());
}
function jakartaEvents(events) {
	return events.filter((e) => isJakartaCity(e.city));
}
function jakartaShows(events) {
	return collapseShows(jakartaEvents(events));
}
function slugifyCity(nama) {
	return (nama || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
/**
* Kota yang layak dapat halaman: minimal `min` acara mendatang.
* Dihitung dari event yang sudah lolos quality gate, bukan dari facets backend,
* supaya angka yang tampil sama dengan isi halamannya.
*/
function citiesOf(events, min = 5) {
	const peta = /* @__PURE__ */ new Map();
	for (const e of events) {
		if (isPast(e)) continue;
		const nama = (e.city || "").trim();
		if (!nama) continue;
		peta.set(nama, (peta.get(nama) || 0) + 1);
	}
	return [...peta.entries()].filter(([, n]) => n >= min).map(([nama, count]) => ({
		nama,
		slug: slugifyCity(nama),
		count
	})).sort((a, b) => b.count - a.count);
}
/**
* Semua kota yang punya hub (P44), selain Jakarta (punya /jakarta/ sendiri).
*
* Dulu rute [kota] cuma membangun kota dengan >= 5 acara, jadi /tangerang/ HILANG 404
* begitu acaranya turun ke 4 padahal URL itu sudah live dan kemungkinan terindeks.
* Sekarang hub dibangun untuk kota dengan >= 1 acara dan gerbang kualitasnya pindah ke
* noindex (< MIN_ACARA_KOTA), pola yang sama dengan [kota]/[harga] dan [kota]/[bulan].
* Sumber angka = event mendatang yang lolos quality gate (citiesOf), bukan facets backend.
*/
function cityHubs(events) {
	return citiesOf(events, 1).filter((c) => !isJakartaCity(c.nama));
}
/**
* Pecahan gratis/berbayar untuk kota yang punya hub (P38), seperti /jakarta/gratis/.
*
* Halaman dibangun untuk SEMUA kota ber-hub (non-Jakarta) dan tiap sisi, tapi
* hanya diindeks kalau kedua sisi >= 3 acara DAN total kota >= 10. Dua lapis itu
* perlu: (1) sisi tipis / salinan hub kota (Bogor 0 gratis, 7 berbayar) tidak
* layak jadi halaman indeks, (2) kalau halaman cuma dibangun saat syaratnya
* terpenuhi, satu acara lewat bikin URL yang sudah live hilang 404. Dengan cara
* ini URL-nya stabil, yang tipis cukup di-noindex dan keluar dari sitemap.
* Jakarta dilewati: /jakarta/gratis/ dan /jakarta/berbayar/ sudah ada.
* Hitungan diambil dari pageEvents(), sumber yang sama dengan kartu di halaman
* kota, supaya angka di judul tidak pernah beda dengan isi halamannya.
*/
function priceSplitCities(events, min = 3) {
	const berhub = new Set(citiesOf(events, 5).filter((c) => !isJakartaCity(c.nama)).map((c) => c.slug));
	const peta = /* @__PURE__ */ new Map();
	for (const e of pageEvents(events)) {
		const nama = (e.city || "").trim();
		if (!nama || isJakartaCity(nama)) continue;
		const slug = slugifyCity(nama);
		if (!slug || !berhub.has(slug)) continue;
		const entri = peta.get(slug) || {
			nama,
			slug,
			gratis: 0,
			berbayar: 0,
			layak: false
		};
		if (isFree(e)) entri.gratis += 1;
		else if ((e.price?.min ?? null) !== null) entri.berbayar += 1;
		peta.set(slug, entri);
	}
	return [...peta.values()].map((c) => ({
		...c,
		layak: c.gratis >= min && c.berbayar >= min && c.gratis + c.berbayar >= 10
	})).sort((a, b) => b.gratis + b.berbayar - (a.gratis + a.berbayar));
}
/** Isi halaman pecahan harga satu kota: predikatnya harus sama dengan priceSplitCities. */
function hargaShows(events, kotaSlug, harga) {
	return pageEvents(events).filter((e) => slugifyCity(e.city) === kotaSlug).filter((e) => harga === "gratis" ? isFree(e) : !isFree(e) && (e.price?.min ?? null) !== null);
}
/**
* Hub bulan untuk kota besar selain Jakarta (Jakarta sudah punya
* /jakarta/[bulan]/). Bali punya ~640 acara mendatang dalam satu halaman 760 KB
* tanpa satu pun pintu masuk per bulan, jadi pengunjung nggak punya cara melihat
* "yang Desember saja".
*
* Halaman dibangun untuk SEMUA bulan yang masih punya acara (bukan cuma yang
* >= 3) supaya URL yang sudah live nggak mendadak 404 waktu satu bulan menipis,
* persis pola P38. Yang tipis (< MIN_ACARA_PER_BULAN) cukup noindex dan keluar
* dari sitemap lewat sitemap_prune.py.
* Hitungan dari pageEvents(), sumber yang sama dengan kartu di halamannya.
*/
function monthSplitCities(events, min = 3) {
	const berhub = new Set(citiesOf(events, 5).filter((c) => !isJakartaCity(c.nama)).map((c) => c.slug));
	const nowKey = monthKey(new Date(Date.now() + 252e5).toISOString());
	const peta = /* @__PURE__ */ new Map();
	for (const e of pageEvents(events)) {
		const nama = (e.city || "").trim();
		if (!nama || isJakartaCity(nama)) continue;
		const slug = slugifyCity(nama);
		if (!slug || !berhub.has(slug)) continue;
		const bulan = monthKey(e.start_datetime);
		if (!bulan) continue;
		const key = `${slug}|${bulan}`;
		const entri = peta.get(key) || {
			nama,
			slug,
			bulan,
			jumlah: 0,
			layak: false
		};
		entri.jumlah += 1;
		peta.set(key, entri);
	}
	return [...peta.values()].map((m) => ({
		...m,
		layak: m.jumlah >= min && m.bulan >= nowKey
	})).sort((a, b) => a.slug.localeCompare(b.slug) || a.bulan.localeCompare(b.bulan));
}
/** Isi satu hub bulan kota: predikatnya harus sama dengan monthSplitCities. */
function bulanShows(events, kotaSlug, bulan) {
	return pageEvents(events).filter((e) => !isJakartaCity(e.city) && slugifyCity(e.city) === kotaSlug && monthKey(e.start_datetime) === bulan);
}
function monthKey(iso) {
	return (iso || "").slice(0, 7);
}
function eventsInMonth(events, key) {
	return events.filter((e) => monthKey(e.start_datetime) === key);
}
function slugifyCategory(text) {
	return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
var CANON_CATEGORIES = [
	{
		slug: "konser",
		label: "Konser",
		emoji: "🎵",
		count: 0
	},
	{
		slug: "festival",
		label: "Festival",
		emoji: "🎪",
		count: 0
	},
	{
		slug: "pameran",
		label: "Pameran",
		emoji: "🖼️",
		count: 0
	},
	{
		slug: "teater",
		label: "Teater",
		emoji: "🎭",
		count: 0
	},
	{
		slug: "workshop",
		label: "Workshop",
		emoji: "🛠️",
		count: 0
	},
	{
		slug: "komunitas",
		label: "Komunitas",
		emoji: "🤝",
		count: 0
	},
	{
		slug: "kuliner",
		label: "Kuliner",
		emoji: "🍜",
		count: 0
	},
	{
		slug: "olahraga",
		label: "Olahraga",
		emoji: "🏃",
		count: 0
	},
	{
		slug: "keluarga",
		label: "Keluarga",
		emoji: "👨‍👩‍👧",
		count: 0
	},
	{
		slug: "belanja",
		label: "Belanja",
		emoji: "🛍️",
		count: 0
	}
];
var CATEGORY_ALIAS = {
	musik: "konser",
	kreatif: "workshop",
	pendidikan: "workshop",
	teknologi: "workshop",
	kesehatan: "komunitas"
};
var CANON_BY_SLUG = new Map(CANON_CATEGORIES.map((c) => [c.slug, c]));
function isCanonCategory(slug) {
	return CANON_BY_SLUG.has(slug);
}
function canonicalCategory(raw) {
	const slug = slugifyCategory(raw || "");
	if (!slug) return null;
	if (CANON_BY_SLUG.has(slug)) return slug;
	return CATEGORY_ALIAS[slug] ?? null;
}
function eventsInCategory(events, slug) {
	const target = canonicalCategory(slug) || slug;
	return events.filter((e) => e.category.some((c) => canonicalCategory(c) === target));
}
function categoryEmoji(slug) {
	const canon = canonicalCategory(slug);
	return canon ? CANON_BY_SLUG.get(canon).emoji : "🎪";
}
function rawCategoryLabel(raw) {
	return (raw || "").trim().split(/\s+/).map((w) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(" ");
}
function categoryLabel(raw) {
	const canon = canonicalCategory(raw);
	if (canon) return CANON_BY_SLUG.get(canon).label;
	return rawCategoryLabel(raw);
}
function categoriesOf(events) {
	const counts = /* @__PURE__ */ new Map();
	for (const e of events) {
		const unik = /* @__PURE__ */ new Set();
		for (const raw of e.category) {
			const canon = canonicalCategory(raw);
			if (canon) unik.add(canon);
		}
		for (const canon of unik) counts.set(canon, (counts.get(canon) || 0) + 1);
	}
	return CANON_CATEGORIES.filter((c) => (counts.get(c.slug) || 0) > 0).map((c) => ({
		...c,
		count: counts.get(c.slug) || 0
	}));
}
function unmappedCategoriesOf(events) {
	const map = /* @__PURE__ */ new Map();
	for (const e of events) for (const raw of e.category) {
		const slug = slugifyCategory(raw);
		if (!slug || isCanonCategory(slug)) continue;
		const found = map.get(slug);
		if (found) found.count += 1;
		else map.set(slug, {
			slug,
			label: rawCategoryLabel(raw),
			emoji: categoryEmoji(slug),
			count: 1,
			target: CATEGORY_ALIAS[slug] ?? null
		});
	}
	return [...map.values()].sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}
function monthsOf(events) {
	return [...new Set(events.map((e) => monthKey(e.start_datetime)))].filter(Boolean).sort();
}
function monthLabel(key) {
	const [year, month] = key.split("-");
	return `${new Date(Date.UTC(Number(year), Number(month) - 1, 1)).toLocaleDateString("id-ID", {
		month: "long",
		timeZone: "UTC"
	})} ${year}`;
}
var idr = (n) => new Intl.NumberFormat("id-ID", {
	style: "currency",
	currency: "IDR",
	maximumFractionDigits: 0
}).format(n);
function priceInfo(event) {
	const min = event.price?.min ?? null;
	const max = event.price?.max ?? null;
	if (min === null && max === null) {
		if (event.is_free === true) return {
			kind: "free",
			label: "Gratis",
			note: event.price_note || "Tiket tidak dipungut biaya"
		};
		return {
			kind: "unknown",
			label: "Cek harga",
			note: event.price_note || "Harga diumumkan penyelenggara"
		};
	}
	if (min === 0 && (max === null || max === 0)) return {
		kind: "free",
		label: "Gratis",
		note: "Tiket tidak dipungut biaya"
	};
	if (min === 0 && max !== null && max > 0) return {
		kind: "free",
		label: `Gratis - ${idr(max)}`,
		note: "Masuk gratis, sebagian acara berbayar"
	};
	if (min !== null && (max === null || max === min)) return {
		kind: "paid",
		label: idr(min),
		note: `Harga ${idr(min)}`
	};
	if (min !== null && max !== null) return {
		kind: "paid",
		label: `${idr(min)} - ${idr(max)}`,
		note: `Harga mulai ${idr(min)}`
	};
	return {
		kind: "paid",
		label: idr(max ?? min),
		note: "Cek link resmi penyelenggara"
	};
}
function isFree(event) {
	return priceInfo(event).kind === "free";
}
var BATAS_DESC = 155;
function potongKata(teks, batas = BATAS_DESC) {
	const rapi = teks.replace(/\s+/g, " ").trim();
	if (rapi.length <= batas) return rapi;
	const potong = rapi.slice(0, batas);
	const spasi = potong.lastIndexOf(" ");
	let hasil = (spasi > batas * .6 ? potong.slice(0, spasi) : potong).replace(/[\s,;:.\-\u2014\u2013]+$/, "");
	if (!/[.!?]$/.test(hasil)) hasil += ".";
	return hasil;
}
function metaDescription(event) {
	const deskripsi = (event.description || "").trim();
	const kapan = formatFullDate(event.start_datetime);
	const lokasi = event.venue?.name ? `${event.venue.name}, ${event.city}` : event.city;
	const harga = priceInfo(event).label;
	if (deskripsi.length >= 70) {
		const dasar = potongKata(deskripsi);
		if (dasar.length >= 120) return dasar;
		return potongKata(`${deskripsi} ${kapan}, ${lokasi}. ${harga}.`);
	}
	const kotaLabel = isJakartaCity(event.city) ? "Jakarta" : event.city;
	const dibikin = `${event.title} di ${lokasi}. ${kapan}. ${harga}. Jadwal, lokasi, dan info tiket acara ini di ${kotaLabel}.`;
	return potongKata(deskripsi ? `${deskripsi} ${dibikin}` : dibikin);
}
function metaDescriptionArsip(event, hilang = false) {
	return potongKata(`${isPast(event) || !hilang ? "Acara ini sudah lewat." : "Acara ini sudah tidak ada di katalog kami."} ${metaDescription(event)}`);
}
function isPast(event, now = /* @__PURE__ */ new Date()) {
	const end = new Date(event.end_datetime || event.start_datetime);
	return !isNaN(end.getTime()) && end.getTime() < now.getTime();
}
var TZ = "Asia/Jakarta";
var KOTA_WIT = /* @__PURE__ */ new Set([
	"ternate",
	"ambon",
	"jayapura",
	"sorong",
	"manokwari",
	"timika",
	"merauke",
	"tual",
	"sofifi",
	"labuha"
]);
var KOTA_WITA = /* @__PURE__ */ new Set([
	"bali",
	"denpasar",
	"badung",
	"ubud",
	"seminyak",
	"canggu",
	"kuta",
	"jimbaran",
	"sanur",
	"nusa dua",
	"gianyar",
	"tabanan",
	"mataram",
	"lombok",
	"kupang",
	"makassar",
	"manado",
	"palu",
	"kendari",
	"gorontalo",
	"mamuju",
	"samarinda",
	"balikpapan",
	"banjarmasin",
	"berau",
	"tarakan",
	"bontang",
	"palopo",
	"parepare",
	"bitung",
	"tomohon"
]);
function zonaKota(city) {
	const c = String(city || "").trim().toLowerCase();
	if (KOTA_WIT.has(c)) return {
		tz: "Asia/Jayapura",
		label: "WIT"
	};
	if (KOTA_WITA.has(c)) return {
		tz: "Asia/Makassar",
		label: "WITA"
	};
	return {
		tz: TZ,
		label: "WIB"
	};
}
function isoTimestamp(nilai) {
	const teks = String(nilai || "").trim();
	if (!teks) return "";
	const iso = teks.replace(" ", "T");
	if (/[zZ]$/.test(iso) || /[+-]\d{2}:?\d{2}$/.test(iso)) return iso;
	return `${iso}Z`;
}
function formatDayNum(iso, tz = TZ) {
	return new Date(iso).toLocaleString("id-ID", {
		day: "2-digit",
		timeZone: tz
	});
}
function formatMonthShort(iso, tz = TZ) {
	return new Date(iso).toLocaleString("id-ID", {
		month: "short",
		timeZone: tz
	}).replace(".", "");
}
function formatDayName(iso, tz = TZ) {
	return new Date(iso).toLocaleString("id-ID", {
		weekday: "long",
		timeZone: tz
	});
}
function formatDate(iso, tz = TZ) {
	return new Date(iso).toLocaleDateString("id-ID", {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: tz
	});
}
function formatFullDate(iso, tz = TZ) {
	return new Date(iso).toLocaleDateString("id-ID", {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: tz
	});
}
function formatTime(iso, tz = TZ) {
	const d = new Date(iso);
	if (new Intl.DateTimeFormat("en-GB", {
		hour: "2-digit",
		minute: "2-digit",
		hour12: false,
		timeZone: tz
	}).format(d) === "10:59") return "";
	return d.toLocaleTimeString("id-ID", {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: tz
	});
}
function rentangAcara(startIso, endIso) {
	const a = new Date(startIso).getTime();
	const b = endIso ? new Date(endIso).getTime() : NaN;
	if (isNaN(a) || isNaN(b) || b <= a) return {
		jendela: false,
		selesai: "",
		berlakuSampai: ""
	};
	if ((b - a) / 36e5 > 168) return {
		jendela: true,
		selesai: new Date(a + 108e5).toISOString(),
		berlakuSampai: new Date(b).toISOString()
	};
	return {
		jendela: false,
		selesai: new Date(b).toISOString(),
		berlakuSampai: ""
	};
}
function akhirSesi(startIso, endIso) {
	const a = new Date(startIso).getTime();
	const b = endIso ? new Date(endIso).getTime() : NaN;
	if (isNaN(a)) return startIso;
	if (!isNaN(b) && b > a) return new Date(b).toISOString();
	return new Date(a + 108e5).toISOString();
}
function berlakuLabel(r, tz = TZ) {
	return r.jendela && r.berlakuSampai ? `Berlaku sampai ${formatDate(r.berlakuSampai, tz)}` : "";
}
function formatDateShort(iso, tz = TZ) {
	return new Date(iso).toLocaleDateString("id-ID", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: tz
	});
}
function dateRangeLabel(startIso, endIso, tz = TZ) {
	const s = new Date(startIso);
	const e = new Date(endIso || startIso);
	if (isNaN(e.getTime())) return formatFullDate(startIso, tz);
	const parts = (d) => ({
		day: d.toLocaleString("id-ID", {
			day: "numeric",
			timeZone: tz
		}),
		month: d.toLocaleString("id-ID", {
			month: "long",
			timeZone: tz
		}),
		year: d.toLocaleString("id-ID", {
			year: "numeric",
			timeZone: tz
		}),
		full: d.toLocaleDateString("id-ID", { timeZone: tz })
	});
	const a = parts(s);
	const b = parts(e);
	if (a.full === b.full) return formatFullDate(startIso, tz);
	if (a.month === b.month && a.year === b.year) return `${a.day} - ${b.day} ${b.month} ${b.year}`;
	if (a.year === b.year) return `${a.day} ${a.month} - ${b.day} ${b.month} ${b.year}`;
	return `${a.day} ${a.month} ${a.year} - ${b.day} ${b.month} ${b.year}`;
}
//#endregion
export { __exportAll as $, judulHalaman as A, priceInfo as B, hargaShows as C, isoTimestamp as D, isPast as E, monthSplitCities as F, serpTitle as G, rentangAcara as H, monthsOf as I, slugifyCity as J, siblingShows as K, pageEvents as L, metaDescriptionArsip as M, monthKey as N, jakartaShows as O, monthLabel as P, zonaKota as Q, pageEventsLewat as R, formatTime as S, isJakartaCity as T, sameVenue as U, priceSplitCities as V, sedangBerlangsung as W, sortBySesi as X, sortByDate as Y, unmappedCategoriesOf as Z, formatDateShort as _, bulanShows as a, formatFullDate as b, categoryEmoji as c, cityHubs as d, dateRangeLabel as f, formatDate as g, fetchEvents as h, berlakuLabel as i, metaDescription as j, judulArsip as k, categoryLabel as l, eventsInMonth as m, akhirSesi as n, canonicalCategory as o, eventsInCategory as p, slugifyCategory as q, arsipHilang as r, categoriesOf as s, CANON_CATEGORIES as t, citiesOf as u, formatDayName as v, isFree as w, formatMonthShort as x, formatDayNum as y, pisahBerlakuTerus as z };
