import { $ as __exportAll, E as isPast, I as monthsOf, L as pageEvents, O as jakartaShows, P as monthLabel, T as isJakartaCity, X as sortBySesi, Y as sortByDate, c as categoryEmoji, h as fetchEvents, s as categoriesOf, u as citiesOf } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
import { t as $$PriceFilter } from "./PriceFilter_BsInbU4X.mjs";
import { t as $$QuickNav } from "./QuickNav_SvPYTvsh.mjs";
import { a as fmtShort, n as dayRange, o as weekRange, r as eventsInRange } from "./dates_B4a3xl8_.mjs";
//#region src/pages/index.astro
var pages_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Index,
	file: () => $$file,
	url: () => ""
});
var $$Index = createComponent(async ($$result, $$props, $$slots) => {
	const semua = await fetchEvents();
	const events = sortByDate(jakartaShows(semua));
	const kotaLain = citiesOf(semua, 5).filter((c) => !isJakartaCity(c.nama));
	const upcoming = events.filter((e) => !isPast(e));
	const JABO = /* @__PURE__ */ new Set([
		"tangerang",
		"tangerang selatan",
		"bekasi",
		"kota bekasi",
		"depok",
		"kota depok",
		"bogor",
		"kota bogor"
	]);
	const sekitar = sortByDate(pageEvents(semua)).filter((e) => JABO.has(e.city.trim().toLowerCase()));
	events.filter((e) => isPast(e)).reverse();
	const { start: mingguMulai, end: mingguAkhir } = weekRange();
	const mingguIni = sortBySesi(eventsInRange(upcoming, mingguMulai, mingguAkhir));
	const kunciMinggu = new Set(mingguIni.map((e) => e.slug));
	const setelahnya = sortBySesi(upcoming.filter((e) => !kunciMinggu.has(e.slug)));
	const categories = categoriesOf(events);
	const { start: hariMulai, end: hariAkhir } = dayRange(0);
	const acaraHariIni = eventsInRange(upcoming, hariMulai, hariAkhir);
	const gratisHariIni = acaraHariIni.filter((e) => e.is_free).length;
	const BOBOT = {
		konser: 0,
		festival: 1,
		teater: 2,
		olahraga: 3,
		komunitas: 4,
		workshop: 5,
		pameran: 6
	};
	const hariIniUrut = [...acaraHariIni].sort((a, b) => {
		const ba = BOBOT[(a.category || "").toLowerCase()] ?? 5;
		const bb = BOBOT[(b.category || "").toLowerCase()] ?? 5;
		if (ba !== bb) return ba - bb;
		return a.start_datetime.localeCompare(b.start_datetime);
	});
	const judulHome = "Jadwal Acara Jakarta: Konser, Pameran, Festival | AdaAcara";
	const deskripsiHome = `Jadwal acara di Jakarta dan sekitarnya: ${upcoming.length} acara mendatang, dari konser, pameran, festival, sampai komunitas. Tanggal, venue, dan harga tiket, dicek dari sumber resmi.`;
	const months = monthsOf(events);
	const monthKeyNow = (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }).slice(0, 7);
	const monthLabelFor = (key) => key === monthKeyNow ? `Bulan Ini (${monthLabel(key)})` : monthLabel(key);
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": judulHome,
		"description": deskripsiHome,
		"canonical": "/",
		"image": mingguIni[0]?.image || upcoming[0]?.image,
		"data-astro-cid-lcdefpme": true
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<section class="hero" data-astro-cid-lcdefpme> <div class="inner" data-astro-cid-lcdefpme> <h1 data-astro-cid-lcdefpme>Ada acara apa di <span class="accent" data-astro-cid-lcdefpme>Jakarta</span>?</h1> <p class="sub" data-astro-cid-lcdefpme>Konser, pameran, festival, dan komunitas. Dikumpulin dari mana-mana, jadi satu tempat.</p> <a class="hero-today" href="/jakarta/hari-ini/" data-astro-cid-lcdefpme> <strong data-astro-cid-lcdefpme>Acara hari ini di Jakarta</strong> <span data-astro-cid-lcdefpme>${acaraHariIni.length > 0 ? `${acaraHariIni.length} acara${gratisHariIni > 0 ? `, ${gratisHariIni} gratis` : ""} hari ini` : "Belum ada yang terjadwal hari ini"} &middot; jadwal lengkap &rarr;</span> </a> ${months.length > 0 && renderTemplate`<div class="date-quick-nav" data-astro-cid-lcdefpme> <a href="/jakarta/"${addAttribute(["active"], "class:list")} data-astro-cid-lcdefpme>Semua</a> ${months.map((m) => renderTemplate`<a${addAttribute(`/jakarta/${m}/`, "href")} data-astro-cid-lcdefpme>${monthLabelFor(m)}</a>`)} </div>`} ${categories.length > 0 && renderTemplate`<div class="cat-pills" data-astro-cid-lcdefpme> ${categories.map((c) => renderTemplate`<a${addAttribute(`/jakarta/${c.slug}/`, "href")} data-astro-cid-lcdefpme>${c.emoji} ${c.label}</a>`)} </div>`} </div> </section> <div class="inner" data-astro-cid-lcdefpme> ${events.length === 0 ? renderTemplate`<div class="empty" data-astro-cid-lcdefpme> <div class="big" data-astro-cid-lcdefpme>🎪</div> <p data-astro-cid-lcdefpme>Daftar acara lagi kosong. Coba cek lagi sebentar lagi.</p> </div>` : renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` ${renderComponent($$result, "QuickNav", $$QuickNav, { "data-astro-cid-lcdefpme": true })} ${renderComponent($$result, "PriceFilter", $$PriceFilter, {
		"events": upcoming,
		"data-astro-cid-lcdefpme": true
	})}  ${acaraHariIni.length > 0 && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title" data-astro-cid-lcdefpme>Hari Ini, ${fmtShort(hariMulai)} <span class="chip" data-astro-cid-lcdefpme>${acaraHariIni.length} acara</span></h2> <p class="section-sub" data-astro-cid-lcdefpme>Yang jalan hari ini, termasuk acara beberapa hari yang masih berlangsung. <a href="/jakarta/hari-ini/" data-astro-cid-lcdefpme>Halaman hari ini &rarr;</a></p> <div class="event-grid" data-astro-cid-lcdefpme> ${hariIniUrut.slice(0, 6).map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, {
		"event": e,
		"data-astro-cid-lcdefpme": true
	})}`)} </div> ` })}`} <h2 class="section-title" data-astro-cid-lcdefpme>Minggu Ini <span class="chip" data-astro-cid-lcdefpme>${mingguIni.length} acara</span></h2> <p class="section-sub" data-astro-cid-lcdefpme>Tujuh hari ke depan. Kalau mau yang lebih sempit lagi, lihat <a href="/jakarta/akhir-pekan/" data-astro-cid-lcdefpme>akhir pekan ini</a>.</p> ${mingguIni.length > 0 ? renderTemplate`<div class="event-grid" data-astro-cid-lcdefpme> ${mingguIni.slice(0, 12).map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, {
		"event": e,
		"data-astro-cid-lcdefpme": true
	})}`)} </div>` : renderTemplate`<div class="empty" data-astro-cid-lcdefpme> <div class="big" data-astro-cid-lcdefpme>🗓️</div> <p data-astro-cid-lcdefpme>Tujuh hari ke depan belum ada acara. Yang sudah terdaftar ada di bawah.</p> </div>`} ${mingguIni.length > 12 && renderTemplate`<p class="more-link" data-astro-cid-lcdefpme> <a href="/jakarta/minggu-ini/" data-astro-cid-lcdefpme>Lihat semua ${mingguIni.length} acara minggu ini &rarr;</a> </p>`} ${setelahnya.length > 0 && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title" data-astro-cid-lcdefpme>Setelahnya <span class="chip" data-astro-cid-lcdefpme>${setelahnya.length} acara</span></h2> <div class="event-grid" data-astro-cid-lcdefpme> ${setelahnya.slice(0, 12).map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, {
		"event": e,
		"data-astro-cid-lcdefpme": true
	})}`)} </div> ${setelahnya.length > 12 && renderTemplate`<p class="more-link" data-astro-cid-lcdefpme> <a href="/jakarta/" data-astro-cid-lcdefpme>Lihat semua ${setelahnya.length} acara setelahnya &rarr;</a> </p>`} ` })}`}  <div class="cal-banner" data-astro-cid-lcdefpme> <div class="cal-banner-text" data-astro-cid-lcdefpme> <strong data-astro-cid-lcdefpme>Biar nggak ketinggalan</strong> <p data-astro-cid-lcdefpme>Semua acara di halaman ini bisa masuk ke Google Calendar atau Apple Calendar. Sekali klik, nggak perlu buka situs lagi.</p> </div> <div class="cal-banner-actions" data-astro-cid-lcdefpme> <a class="cal-btn-primary" href="https://calendar.google.com/calendar/render?cid=webcal%3A%2F%2Fadaacara.id%2Fkalender.ics" target="_blank" rel="noopener" data-astro-cid-lcdefpme>Langganan Google Calendar</a> <a class="cal-btn-ghost" href="/kalender.ics" data-astro-cid-lcdefpme>Download .ics</a> </div> </div> ${sekitar.length > 0 && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title" data-astro-cid-lcdefpme>Sekitar Jakarta <span class="chip" data-astro-cid-lcdefpme>${sekitar.length} acara</span></h2> <p class="section-sub" data-astro-cid-lcdefpme>Bekasi, Depok, Tangerang, Bogor. Masih terjangkau, sering lebih sepi.</p> <div class="event-grid" data-astro-cid-lcdefpme> ${sekitar.slice(0, 9).map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, {
		"event": e,
		"data-astro-cid-lcdefpme": true
	})}`)} </div> ${sekitar.length > 9 && renderTemplate`<p class="more-link" data-astro-cid-lcdefpme><a href="/jabodetabek/" data-astro-cid-lcdefpme>Lihat semua ${sekitar.length} acara sekitar Jakarta &rarr;</a></p>`} ` })}`} ${categories.length > 0 && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title" data-astro-cid-lcdefpme>Browse per Kategori</h2> <div class="cat-pills" style="justify-content:flex-start" data-astro-cid-lcdefpme> ${categories.map((c) => renderTemplate`<a${addAttribute(`/jakarta/${c.slug}/`, "href")} data-astro-cid-lcdefpme>${categoryEmoji(c.slug)} ${c.label} (${c.count})</a>`)} </div> ` })}`} ${kotaLain.length > 0 && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title" data-astro-cid-lcdefpme>Acara di Kota Lain</h2> <div class="cat-pills" style="justify-content:flex-start" data-astro-cid-lcdefpme> ${kotaLain.map((c) => renderTemplate`<a${addAttribute(`/${c.slug}/`, "href")} data-astro-cid-lcdefpme>${c.nama} (${c.count})</a>`)} </div> ` })}`} ` })}`} </div> ` })}<!-- P75: tautan hero ke /jakarta/hari-ini/. Anchor-nya menyebut "acara hari ini di
     Jakarta" supaya kueri itu punya satu sasaran jelas, bukan beranda. -->`;
}, "/root/adaacara/src/pages/index.astro", void 0);
var $$file = "/root/adaacara/src/pages/index.astro";
//#endregion
//#region \0virtual:astro:page:src/pages/index@_@astro
var page = () => pages_exports;
//#endregion
export { page };
