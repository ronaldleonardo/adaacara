import { $ as __exportAll, A as judulHalaman, B as priceInfo, D as isoTimestamp, E as isPast, F as monthSplitCities, G as serpTitle, H as rentangAcara, I as monthsOf, J as slugifyCity, K as siblingShows, L as pageEvents, M as metaDescriptionArsip, N as monthKey, O as jakartaShows, Q as zonaKota, R as pageEventsLewat, S as formatTime, T as isJakartaCity, U as sameVenue, W as sedangBerlangsung, X as sortBySesi, b as formatFullDate, c as categoryEmoji, d as cityHubs, f as dateRangeLabel, g as formatDate, h as fetchEvents, i as berlakuLabel, j as metaDescription, k as judulArsip, l as categoryLabel, n as akhirSesi, o as canonicalCategory, r as arsipHilang, s as categoriesOf, v as formatDayName } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { n as renderScript, r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { n as provinsiKota } from "./wilayah_BNcAK9A3.mjs";
import fs from "node:fs";
import path from "node:path";
//#region src/lib/imgdims.ts
var cache = /* @__PURE__ */ new Map();
function parseWebp(buf) {
	if (buf.length < 30) return null;
	if (buf.toString("latin1", 0, 4) !== "RIFF" || buf.toString("latin1", 8, 12) !== "WEBP") return null;
	const fmt = buf.toString("latin1", 12, 16);
	if (fmt === "VP8X") return {
		w: 1 + buf.readUIntLE(24, 3),
		h: 1 + buf.readUIntLE(27, 3)
	};
	if (fmt === "VP8 ") {
		const i = buf.indexOf(Buffer.from([
			157,
			1,
			42
		]), 20);
		if (i < 0) return null;
		return {
			w: buf.readUInt16LE(i + 3) & 16383,
			h: buf.readUInt16LE(i + 5) & 16383
		};
	}
	if (fmt === "VP8L") {
		const bits = buf.readUIntLE(21, 4);
		return {
			w: (bits & 16383) + 1,
			h: (bits >>> 14 & 16383) + 1
		};
	}
	return null;
}
/** Dimensi poster lokal ("/img/ev/xxx.webp"); null kalau bukan aset lokal atau tak terbaca. */
function dimensiGambar(src) {
	if (!src || !src.startsWith("/img/")) return null;
	const key = src.split("?")[0];
	if (cache.has(key)) return cache.get(key);
	let hasil = null;
	try {
		const buf = fs.readFileSync(path.join(process.cwd(), "public", key));
		hasil = key.endsWith(".webp") ? parseWebp(buf) : null;
	} catch {
		hasil = null;
	}
	const akhir = hasil && hasil.w > 0 && hasil.h > 0 && hasil.w < 2e4 && hasil.h < 2e4 ? hasil : null;
	cache.set(key, akhir);
	return akhir;
}
//#endregion
//#region src/lib/prose.ts
var BULLET = /^(?:[-•*·▪◦]|\d{1,2}[.)])\s+/;
var LABEL = /^(tanggal|waktu|jam|hari|lokasi|tempat|venue|alamat|harga|tiket|price|date|time|location|tickets?|dress ?code)\s*[:：-]\s*/i;
var TAG_ONLY = /^(?:#\w+\s*)+$/;
function blokProsa(mentah) {
	const teks = String(mentah || "").replace(/\r/g, "").trim();
	if (!teks) return [];
	const baris = teks.split("\n").map((b) => b.trim()).filter((b) => b.length > 0);
	const pendekInfo = (b) => b.length <= 60 && !/[.!?]$/.test(b) && !BULLET.test(b) && !LABEL.test(b) && !/^[-–—_=]{2,}/.test(b);
	const hasil = [];
	for (let i = 0; i < baris.length; i++) {
		const b = baris[i];
		const berikut = baris[i + 1] || "";
		if (pendekInfo(b) && pendekInfo(berikut)) {
			const kumpulan = [b];
			let j = i + 1;
			while (j < baris.length && pendekInfo(baris[j])) {
				kumpulan.push(baris[j]);
				j += 1;
			}
			if (kumpulan.length <= 4) {
				hasil.push({
					tipe: "info",
					teks: kumpulan.join("\n")
				});
				i = j - 1;
				continue;
			}
		}
		const pemisah = b.match(/^[-–—_=]{2,}\s*(.*)$/);
		if (pemisah) {
			const sisa = pemisah[1].trim();
			if (!sisa) hasil.push({
				tipe: "hr",
				teks: ""
			});
			else hasil.push({
				tipe: "h",
				teks: sisa.replace(/:$/, "")
			});
			continue;
		}
		if (TAG_ONLY.test(b)) {
			hasil.push({
				tipe: "tag",
				teks: b
			});
			continue;
		}
		const label = b.match(LABEL);
		if (label) {
			hasil.push({
				tipe: "li",
				teks: `${label[1]}: ${b.slice(label[0].length).trim()}`
			});
			continue;
		}
		if (BULLET.test(b)) {
			hasil.push({
				tipe: "li",
				teks: b.replace(BULLET, "").trim()
			});
			continue;
		}
		const pendek = b.length <= 70;
		const tanpaTitik = !/[.!?]$/.test(b);
		const berikutKalimat = /[.!?]$/.test(berikut);
		const hurufBesar = b === b.toUpperCase() && /[A-Z]{3,}/.test(b);
		const akhiranTitikDua = b.endsWith(":");
		if (pendek && tanpaTitik && berikutKalimat || hurufBesar || akhiranTitikDua) {
			hasil.push({
				tipe: "h",
				teks: b.replace(/:$/, "")
			});
			continue;
		}
		hasil.push({
			tipe: "p",
			teks: b
		});
	}
	while (hasil.length && hasil[0].tipe === "hr") hasil.shift();
	while (hasil.length && hasil[hasil.length - 1].tipe === "hr") hasil.pop();
	return hasil;
}
//#endregion
//#region src/pages/e/[slug].astro
var _slug__exports = /* @__PURE__ */ __exportAll({
	default: () => $$Slug,
	file: () => $$file,
	getStaticPaths: () => getStaticPaths,
	url: () => $$url
});
createAstro("https://adaacara.id");
async function getStaticPaths() {
	const events = await fetchEvents();
	const aktif = pageEvents(events);
	const lewat = pageEventsLewat(events);
	const hilang = arsipHilang(events, new Set([...aktif, ...lewat].map((e) => e.slug)));
	return [
		...aktif.map((e) => ({
			params: { slug: e.slug },
			props: {
				event: e,
				arsip: false,
				hilang: false
			}
		})),
		...lewat.map((e) => ({
			params: { slug: e.slug },
			props: {
				event: e,
				arsip: true,
				hilang: false
			}
		})),
		...hilang.map((e) => ({
			params: { slug: e.slug },
			props: {
				event: e,
				arsip: true,
				hilang: true
			}
		}))
	];
}
var $$Slug = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Slug;
	const { event, arsip = false, hilang = false } = Astro.props;
	if (!event) Astro.response.status = 404;
	const zona = zonaKota(event.city);
	const rentang = rentangAcara(event.start_datetime, event.end_datetime);
	const berlakuTeks = berlakuLabel(rentang, zona.tz);
	const multiDay = !rentang.jendela && (event.end_datetime || event.start_datetime).slice(0, 10) !== event.start_datetime.slice(0, 10);
	const KINI = /* @__PURE__ */ new Date();
	const berjalanTerus = rentang.jendela && sedangBerlangsung(event, KINI);
	const mulaiRingkas = formatDate(event.start_datetime, zona.tz);
	const selesaiRingkas = rentang.berlakuSampai ? formatDate(rentang.berlakuSampai, zona.tz) : "";
	const price = priceInfo(event);
	const jamMulai = multiDay ? "" : formatTime(event.start_datetime, zona.tz);
	const jamAkhirSumber = !multiDay && !rentang.jendela && event.end_datetime ? formatTime(event.end_datetime, zona.tz) : "";
	const jamTeks = [jamMulai, jamAkhirSumber && jamAkhirSumber !== jamMulai ? jamAkhirSumber : ""].filter(Boolean).join(" - ");
	const catRaw = event.category.find((c) => canonicalCategory(c)) || event.category[0] || "";
	const catCanon = canonicalCategory(catRaw);
	const catSlug = catCanon || "semua";
	const catLabel = catRaw ? categoryLabel(catRaw) : "Semua Acara";
	const semuaEvents = await fetchEvents();
	const jakartaAll = jakartaShows(semuaEvents);
	const judulDasar = judulHalaman(semuaEvents).get(event.slug) ?? serpTitle(event.title, event.city);
	const judul = arsip ? judulArsip(event.title, event.city) : judulDasar;
	const kategoriJakarta = new Set(categoriesOf(jakartaAll).map((c) => c.slug));
	const bulanJakarta = new Set(monthsOf(jakartaAll));
	const catHref = isJakartaCity(event.city) && catCanon && kategoriJakarta.has(catCanon) ? `/jakarta/${catCanon}/` : null;
	const bulanKey = monthKey(event.start_datetime);
	const kotaSlug = slugifyCity(event.city);
	const bulanKotaSendiri = isJakartaCity(event.city) ? null : monthSplitCities(semuaEvents).find((m) => m.slug === kotaSlug && m.bulan === bulanKey && m.layak) || null;
	const hubKota = isJakartaCity(event.city) ? null : cityHubs(semuaEvents).find((c) => c.slug === kotaSlug) || null;
	const tautanBulan = bulanKotaSendiri ? {
		href: `/${kotaSlug}/${bulanKey}/`,
		label: `Acara lain bulan ini di ${bulanKotaSendiri.nama}`
	} : hubKota ? {
		href: `/${kotaSlug}/`,
		label: `Semua acara ${hubKota.nama}`
	} : bulanJakarta.has(bulanKey) ? {
		href: `/jakarta/${bulanKey}/`,
		label: isJakartaCity(event.city) ? "Acara lain bulan ini" : "Acara Jakarta bulan ini"
	} : null;
	const past = isPast(event);
	const keGcal = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
	const namaVenue = event.venue?.name || "";
	const venueBerguna = !!namaVenue && !/^(jakarta|dki jakarta|indonesia|online|tba|unknown)$/i.test(namaVenue.trim()) && !/^online\b/i.test(namaVenue.trim());
	const lokasiTeks = [namaVenue, event.venue?.address].filter(Boolean).join(", ");
	const gcalUrl = (() => {
		const mulai = keGcal(event.start_datetime);
		const selesai = keGcal(rentang.selesai || new Date(new Date(event.start_datetime).getTime() + 72e5).toISOString());
		return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${mulai}/${selesai}&location=${encodeURIComponent(lokasiTeks || event.city)}&ctz=${zona.tz}`;
	})();
	const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([
		namaVenue,
		event.venue?.address,
		event.city
	].filter(Boolean).join(" "))}`;
	const jamShare = multiDay ? "" : formatTime(event.start_datetime, zona.tz);
	const shareText = berjalanTerus ? `${event.title} - tiket berlaku sampai ${selesaiRingkas}${venueBerguna ? ` di ${namaVenue}` : ""}. https://adaacara.id/e/${event.slug}/` : `${event.title} - ${formatFullDate(event.start_datetime, zona.tz)}${jamShare ? `, ${jamShare} ${zona.label}` : ""}${venueBerguna ? ` di ${namaVenue}` : ""}.${berlakuTeks ? ` ${berlakuTeks}.` : ""} ${`https://adaacara.id/e/${event.slug}/`}`;
	const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
	const kotaBerhalaman = new Set(cityHubs(semuaEvents).map((c) => c.slug));
	const citySlug = slugifyCity(event.city);
	const cityHref = isJakartaCity(event.city) ? "/jakarta/" : kotaBerhalaman.has(citySlug) ? `/${citySlug}/` : null;
	const kotaCrumbLabel = isJakartaCity(event.city) ? "Jakarta" : event.city;
	const kotaCrumbHref = isJakartaCity(event.city) ? "/jakarta/" : cityHref;
	(() => {
		let teks = (event.description || "").replace(/\s+/g, " ").trim();
		if (!teks) return [];
		teks = teks.replace(/\s+(?=(Showtime Schedule|About the Show|Show Duration|Important|Ticketing Notice|Refund Policy|Synopsis|Line ?up)\b)/gi, "\n");
		teks = teks.replace(/\s+(?=-\s*Show\s*\d+)/gi, "\n");
		const blok = teks.split("\n").map((s) => s.trim()).filter(Boolean);
		const hasil = [];
		for (const b of blok) {
			const kalimat = b.match(/[^.!?]+[.!?]+["')\]]?|\S[^.!?]*$/g) || [b];
			for (let i = 0; i < kalimat.length; i += 3) hasil.push(kalimat.slice(i, i + 3).join(" ").trim());
		}
		return hasil;
	})();
	const dibangun = new Set(pageEvents(semuaEvents).map((e) => e.slug));
	const siblings = siblingShows(semuaEvents, event).filter((e) => dibangun.has(e.slug));
	const venueLain = sameVenue(semuaEvents, event).filter((e) => dibangun.has(e.slug));
	const site = "https://adaacara.id";
	const kapanAcara = (e) => {
		const z = zonaKota(e.city);
		const t = formatTime(e.start_datetime, z.tz);
		return `${formatDayName(e.start_datetime, z.tz)}, ${formatDate(e.start_datetime, z.tz)}${t ? ` · ${t} ${z.label}` : ""}`;
	};
	const kapanLain = (e) => {
		const z = zonaKota(e.city);
		if (!sedangBerlangsung(e, KINI)) return formatFullDate(e.start_datetime, z.tz);
		const r = rentangAcara(e.start_datetime, e.end_datetime);
		if (r.jendela && r.berlakuSampai) return `Sedang berlangsung · berlaku sampai ${formatDate(r.berlakuSampai, z.tz)}`;
		return `Sedang berlangsung · s.d. ${formatDate(e.end_datetime || e.start_datetime, z.tz)}`;
	};
	const hasImage = Boolean(event.image);
	const dimHero = dimensiGambar(event.imageLarge);
	const qs = typeof event.quality_score === "number" ? event.quality_score : null;
	const evStatus = typeof event.status === "string" ? event.status : null;
	const endMs = new Date(event.end_datetime || event.start_datetime).getTime();
	const daysPast = isNaN(endMs) ? 0 : (Date.now() - endMs) / 864e5;
	const noindex = arsip || evStatus === "cancelled" || qs !== null && qs < 60 || past && daysPast > 30;
	const kandidatLain = semuaEvents.filter((e) => dibangun.has(e.slug) && e.slug !== event.slug);
	const sekotaLain = kandidatLain.filter((e) => e.city === event.city);
	const venueSama = (e) => Boolean(event.venue.name) && e.venue.name === event.venue.name;
	const kategoriSama = (e) => event.category.length > 0 && e.category.some((c) => event.category.includes(c));
	const bulanSama = (e) => monthKey(e.start_datetime) === monthKey(event.start_datetime);
	const urutanLain = [
		...sortBySesi(kandidatLain.filter(venueSama), KINI),
		...sortBySesi(sekotaLain.filter((e) => kategoriSama(e) && bulanSama(e)), KINI),
		...sortBySesi(sekotaLain.filter(kategoriSama), KINI),
		...sortBySesi(sekotaLain.filter(bulanSama), KINI),
		...sortBySesi(sekotaLain, KINI),
		...sortBySesi(kandidatLain.filter(kategoriSama), KINI),
		...sortBySesi(kandidatLain.filter(bulanSama), KINI)
	];
	const acaraLain = [...new Map(urutanLain.map((e) => [e.slug, e])).values()].slice(0, 5);
	const adaSekotaDiLain = acaraLain.some((e) => e.city === event.city);
	const kapan = berjalanTerus ? `sejak ${mulaiRingkas} (tiket berlaku sampai ${selesaiRingkas})` : multiDay ? dateRangeLabel(event.start_datetime, event.end_datetime, zona.tz) : formatFullDate(event.start_datetime, zona.tz);
	const deskripsiMeta = arsip ? metaDescriptionArsip(event, hilang) : metaDescription(event);
	const validFrom = (() => {
		const vf = isoTimestamp(event.updated_at || event.start_datetime);
		if (!vf) return "";
		const t = Date.parse(vf);
		const mulai = Date.parse(event.start_datetime);
		return Number.isFinite(t) && Number.isFinite(mulai) && t <= mulai ? vf : "";
	})();
	const provinsiVenue = provinsiKota(slugifyCity(event.city));
	const eventJsonLd = {
		"@context": "https://schema.org",
		"@type": "Event",
		name: event.title,
		description: deskripsiMeta,
		startDate: event.start_datetime,
		endDate: rentang.selesai || akhirSesi(event.start_datetime, event.end_datetime),
		eventStatus: evStatus === "cancelled" ? "https://schema.org/EventCancelled" : evStatus === "postponed" ? "https://schema.org/EventPostponed" : "https://schema.org/EventScheduled",
		eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
		location: {
			"@type": "Place",
			name: event.venue.name,
			address: {
				"@type": "PostalAddress",
				streetAddress: event.venue.address,
				addressLocality: event.city,
				...provinsiVenue ? { addressRegion: provinsiVenue.nama } : {},
				addressCountry: "ID"
			}
		},
		...event.organizer ? { organizer: {
			"@type": "Organization",
			name: event.organizer
		} } : {},
		...hasImage ? { image: event.image.startsWith("http") ? event.image : `${site}${event.image}` } : {},
		url: `${site}/e/${event.slug}/`,
		...price.kind === "free" ? {
			isAccessibleForFree: true,
			offers: {
				"@type": "Offer",
				price: 0,
				priceCurrency: event.price?.currency || "IDR",
				availability: evStatus === "sold_out" || past ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
				...validFrom ? { validFrom } : {},
				url: event.url || `${site}/e/${event.slug}/`
			}
		} : price.kind === "paid" ? { offers: {
			"@type": "Offer",
			price: event.price.min,
			priceCurrency: event.price.currency,
			availability: evStatus === "sold_out" || past ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
			...validFrom ? { validFrom } : {},
			url: event.url || `${site}/e/${event.slug}/`
		} } : {}
	};
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": judul,
		"description": deskripsiMeta,
		"canonical": `/e/${event.slug}/`,
		"image": hasImage ? event.image : void 0,
		"noindex": noindex,
		"modified": event.updated_at,
		"kota": event.city,
		"eventJsonLd": noindex ? void 0 : eventJsonLd,
		"breadcrumb": [
			{
				name: "Beranda",
				url: "/"
			},
			...kotaCrumbHref ? [{
				name: kotaCrumbLabel,
				url: kotaCrumbHref
			}] : [{ name: kotaCrumbLabel }],
			...catHref ? [{
				name: catLabel,
				url: catHref
			}] : [],
			{ name: event.title }
		]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="event-page"> <div class="breadcrumb"> <a href="/">Home</a> /${" "} ${kotaCrumbHref ? renderTemplate`<a${addAttribute(kotaCrumbHref, "href")}>${kotaCrumbLabel}</a>` : renderTemplate`<span>${kotaCrumbLabel}</span>`} ${catHref && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` / <a${addAttribute(catHref, "href")}>${catLabel}</a>` })}`} / ${event.title} </div> ${hasImage ? renderTemplate`<a class="event-image-btn"${addAttribute(event.imageLarge, "href")} target="_blank" rel="noopener"${addAttribute(`Perbesar gambar: ${event.title}`, "aria-label")} data-lightbox> <img class="event-image"${addAttribute(event.imageLarge, "src")}${addAttribute(event.title, "alt")}${addAttribute(dimHero ? dimHero.w : void 0, "width")}${addAttribute(dimHero ? dimHero.h : void 0, "height")} loading="eager" decoding="async"> <span class="zoom-hint">Klik untuk perbesar</span> </a>` : renderTemplate`<div class="event-placeholder" aria-hidden="true"> <span>${categoryEmoji(catSlug)}</span> </div>`} <h1>${event.title}</h1> <div class="event-hero-badge"> <span class="b">
📅 ${berjalanTerus ? `Sedang berlangsung sejak ${mulaiRingkas}` : multiDay ? dateRangeLabel(event.start_datetime, event.end_datetime, zona.tz) : formatFullDate(event.start_datetime, zona.tz)} </span> ${jamTeks && renderTemplate`<span class="b">
⏰ ${jamTeks} ${zona.label} </span>`} ${berlakuTeks && renderTemplate`<span class="b berlaku">${berlakuTeks}</span>`} <span${addAttribute(["b", { free: price.kind === "free" }], "class:list")}>${price.label}</span> ${past && renderTemplate`<span class="b">Sudah lewat</span>`} </div> ${arsip && renderTemplate`<p class="arsip-note"> <strong>${past ? "Acara ini sudah lewat." : "Acara ini sudah tidak ada di katalog kami."}</strong>${" "}
Halaman ini disimpan sementara supaya tautan lama
        tidak berakhir di halaman kosong. Lihat <a href="/">acara mendatang terbaru</a> ${" atau "} <a${addAttribute(isJakartaCity(event.city) ? "/jakarta/" : cityHref || "/", "href")}>${`acara mendatang di ${kotaCrumbLabel}`}</a>.
</p>`} ${venueBerguna && renderTemplate`<p class="loc-line">
📍 <a${addAttribute(mapsUrl, "href")} target="_blank" rel="noopener">${namaVenue}</a> ${event.venue?.address ? renderTemplate`<span class="loc-addr"> · ${event.venue.address}</span>` : null} </p>`} ${event.url && !past && !hilang && renderTemplate`<div class="ticket-cta"> <a class="btn-ticket"${addAttribute(event.url, "href")} rel="nofollow noopener" target="_blank"> ${price.kind === "free" ? "Info & pendaftaran resmi" : `Beli tiket · ${price.label}`} →
</a> <span class="cta-note">Tiket diproses di kanal resmi penyelenggara. Kami nggak jual tiket.</span> </div>`} ${!past && renderTemplate`<div class="event-actions">  ${!berjalanTerus && renderTemplate`<a class="act-btn"${addAttribute(gcalUrl, "href")} target="_blank" rel="noopener">🗓 Simpan ke kalender</a>`} <a class="act-btn"${addAttribute(waUrl, "href")} target="_blank" rel="noopener">💬 Bagikan ke WhatsApp</a> </div>`} <div class="event-detail-grid"> <div class="event-desc"> ${blokProsa(event.description).length > 0 ? blokProsa(event.description).map((b) => b.tipe === "h" ? renderTemplate`<h2 class="desc-h">${b.teks}</h2>` : b.tipe === "li" ? renderTemplate`<p class="butir">• ${b.teks}</p>` : b.tipe === "hr" ? renderTemplate`<hr class="desc-hr">` : b.tipe === "tag" ? renderTemplate`<p class="tag-baris">${b.teks}</p>` : b.tipe === "info" ? renderTemplate`<p class="info-baris">${b.teks.split("\n").map((baris, i) => renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`${i > 0 && renderTemplate`<br>`}${baris}` })}`)}</p>` : renderTemplate`<p>${b.teks}</p>`) : renderTemplate`<p class="thin-note">
Sumber data acara ini belum menyertakan deskripsi. Yang tercatat dari sumber publik:
<strong>${event.title}</strong> berlangsung ${kapan} di ${event.venue.name}, ${cityHref ? renderTemplate`<a${addAttribute(cityHref, "href")}>${event.city}</a>` : event.city}.
              Status harga: ${price.label.toLowerCase()}.
${event.url ? " Detail resminya ada di kanal penyelenggara yang kami tautkan di bawah." : " Cek kanal resmi penyelenggara sebelum datang."} </p>`} ${event.organizer && renderTemplate`<p>Diselenggarakan oleh <strong>${event.organizer}</strong>.</p>`} <p style="color:var(--ink-soft);font-size:0.9rem">
Info ini dikumpulkan otomatis dari sumber publik. Cek akun resmi penyelenggara sebelum datang.
</p> </div> <aside class="side-card"> <h2>Detail Acara</h2> <div class="row"> <span class="ic">📍</span> <div> <strong>${event.venue.name}</strong> <span>${[event.area, event.venue.address || event.city].filter(Boolean).join(", ")}</span> </div> </div> <div class="row"> <span class="ic">🕑</span> <div> <strong>${berjalanTerus ? "Sedang berlangsung" : formatDayName(event.start_datetime, zona.tz)}</strong> <span> ${berjalanTerus ? `Sejak ${mulaiRingkas}${formatTime(event.start_datetime, zona.tz) ? `, ${formatTime(event.start_datetime, zona.tz)} ${zona.label}` : ""}` : multiDay ? dateRangeLabel(event.start_datetime, event.end_datetime, zona.tz) : `${formatDate(event.start_datetime, zona.tz)}${formatTime(event.start_datetime, zona.tz) ? `, ${formatTime(event.start_datetime, zona.tz)} ${zona.label}` : ""}`} </span> ${berlakuTeks && renderTemplate`<span>${berlakuTeks}</span>`} </div> </div> <div class="row"> <span class="ic">🎟️</span> <div> <strong>${price.label}</strong> <span>${price.note}</span> </div> </div> ${event.category.length > 0 && renderTemplate`<div class="row"> <span class="ic">🏷️</span> <div> <strong>${event.category.map((c) => categoryLabel(c)).join(" / ")}</strong>  ${event.tags.length > 0 && renderTemplate`<span>${event.tags.join(" · ")}</span>`} </div> </div>`} <div class="row"> <span class="ic">🔗</span> <div> ${tautanBulan ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <strong><a${addAttribute(tautanBulan.href, "href")}>${tautanBulan.label}</a></strong> ${catHref && renderTemplate`<span><a${addAttribute(catHref, "href")}>Semua acara ${catLabel}</a></span>`} ` })}` : renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <strong><a${addAttribute(isJakartaCity(event.city) ? "/jakarta/" : `/${kotaSlug}/`, "href")}>
Semua acara ${isJakartaCity(event.city) ? "Jakarta" : event.city} </a></strong> ${catHref && renderTemplate`<span><a${addAttribute(catHref, "href")}>Semua acara ${catLabel}</a></span>`} ` })}`} </div> </div> ${siblings.length > 0 && renderTemplate`<div class="row"> <span class="ic">🗓️</span> <div> <strong>Jadwal lain</strong> ${siblings.map((s) => renderTemplate`<span>  ${s.slug === event.slug ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`${kapanAcara(s)}` })}` : renderTemplate`<a${addAttribute(`/e/${s.slug}/`, "href")}>${kapanAcara(s)}</a>`} </span>`)} </div> </div>`} ${venueLain.length > 0 && renderTemplate`<div class="row"> <span class="ic">📍</span> <div> <strong>Acara lain di tempat ini</strong> ${venueLain.slice(0, 4).map((v) => renderTemplate`<span> <a${addAttribute(`/e/${v.slug}/`, "href")}>${v.title}</a> · ${formatFullDate(v.start_datetime, zonaKota(v.city).tz)} </span>`)} </div> </div>`} </aside> </div> ${acaraLain.length > 0 && renderTemplate`<section class="related"> <h2>${adaSekotaDiLain ? "Acara lain yang mirip" : "Acara lain di kota lain"}</h2> ${!adaSekotaDiLain && renderTemplate`<p class="related-note">
Belum ada acara lain di ${event.city} yang cocok. Ini pilihan dari kota lain, cek dulu jaraknya
${cityHref && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` atau lihat <a${addAttribute(cityHref, "href")}>semua acara ${event.city}</a>` })}`}.
</p>`} <ul class="related-list"> ${acaraLain.map((e) => renderTemplate`<li> <a${addAttribute(`/e/${e.slug}/`, "href")}>${e.title}</a> <span> ${e.city !== event.city && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<strong class="related-kota">${e.city}</strong> · ` })}`} ${kapanLain(e)} / ${e.venue.name} </span> </li>`)} </ul> </section>`} </div>${renderScript($$result, "/root/adaacara/src/pages/e/[slug].astro?astro&type=script&index=0&lang.ts")}` })}`;
}, "/root/adaacara/src/pages/e/[slug].astro", void 0);
var $$file = "/root/adaacara/src/pages/e/[slug].astro";
var $$url = "/e/[slug].html";
//#endregion
//#region \0virtual:astro:page:src/pages/e/[slug]@_@astro
var page = () => _slug__exports;
//#endregion
export { page };
