import { a as renderComponent, f as renderTemplate, o as Fragment, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { n as renderScript, r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
import { t as bucketWaktu } from "./dates_B4a3xl8_.mjs";
//#region src/components/WaktuFilter.astro
createAstro("https://adaacara.id");
var $$WaktuFilter = createComponent(($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$WaktuFilter;
	const { events, mulaiHari } = Astro.props;
	const jumlah = {
		pagi: 0,
		siang: 0,
		malam: 0
	};
	let sudahJalan = 0;
	for (const e of events) {
		const mulai = new Date(e.start_datetime).getTime();
		if (Number.isFinite(mulai) && mulai < mulaiHari) sudahJalan += 1;
		for (const b of bucketWaktu(e.start_datetime, mulaiHari)) jumlah[b] += 1;
	}
	return renderTemplate`${maybeRenderHead($$result)}<div class="waktu-filter" role="group" aria-label="Filter acara menurut jam mulai" data-astro-cid-jjjpdwpy> <span class="wf-label" data-astro-cid-jjjpdwpy>Jam mulai:</span> <button type="button" class="wf-btn active" data-waktu="all" aria-pressed="true" data-astro-cid-jjjpdwpy>Semua <em data-astro-cid-jjjpdwpy>${events.length}</em></button> <button type="button" class="wf-btn" data-waktu="pagi" aria-pressed="false" data-astro-cid-jjjpdwpy>Pagi <em data-astro-cid-jjjpdwpy>${jumlah.pagi}</em></button> <button type="button" class="wf-btn" data-waktu="siang" aria-pressed="false" data-astro-cid-jjjpdwpy>Siang <em data-astro-cid-jjjpdwpy>${jumlah.siang}</em></button> <button type="button" class="wf-btn" data-waktu="malam" aria-pressed="false" data-astro-cid-jjjpdwpy>Malam <em data-astro-cid-jjjpdwpy>${jumlah.malam}</em></button> <span class="wf-note" hidden data-astro-cid-jjjpdwpy>Nggak ada acara di jam ini. Coba Semua.</span> </div> ${sudahJalan > 0 && renderTemplate`<p class="wf-hint" data-astro-cid-jjjpdwpy> ${sudahJalan} acara multi-hari yang sudah jalan tetap tampil di semua pilihan jam.
</p>`}${renderScript($$result, "/root/adaacara/src/components/WaktuFilter.astro?astro&type=script&index=0&lang.ts")}`;
}, "/root/adaacara/src/components/WaktuFilter.astro", void 0);
//#endregion
//#region src/components/DateHub.astro
createAstro("https://adaacara.id");
var $$DateHub = createComponent(($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$DateHub;
	const { h1, title, description, intro, events, canonical, breadcrumbName, diperbarui, modified, minItems = 3, kosong, waktuFilter = false, mulaiHari } = Astro.props;
	const itemList = {
		"@context": "https://schema.org",
		"@type": "ItemList",
		name: h1,
		numberOfItems: events.length,
		itemListElement: events.slice(0, 25).map((e, i) => ({
			"@type": "ListItem",
			position: i + 1,
			url: `https://adaacara.id/e/${e.slug}/`,
			name: e.title
		}))
	};
	const thin = events.length < minItems;
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": title,
		"description": description,
		"canonical": canonical,
		"noindex": thin,
		"modified": modified instanceof Date ? modified.toISOString() : modified,
		"itemListJsonLd": thin ? void 0 : itemList,
		"breadcrumb": [
			{
				name: "Beranda",
				url: "/"
			},
			{
				name: "Semua Acara",
				url: "/jakarta/"
			},
			{ name: breadcrumbName }
		]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <div class="breadcrumb"><a href="/">Home</a> / <a href="/jakarta/">Jakarta</a> / ${breadcrumbName}</div> <h1>${h1}</h1> <p>${intro}</p> ${diperbarui && renderTemplate`<p class="update-note">Diperbarui ${diperbarui}</p>`} </div> ${events.length > 0 ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` ${waktuFilter && mulaiHari !== void 0 && renderTemplate`${renderComponent($$result, "WaktuFilter", $$WaktuFilter, {
		"events": events,
		"mulaiHari": mulaiHari
	})}`} <h2 class="section-title">Jadwal Lengkap <span class="chip">${events.length} acara</span></h2> <div class="event-grid"> ${events.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, {
		"event": e,
		"waktu": waktuFilter && mulaiHari !== void 0 ? bucketWaktu(e.start_datetime, mulaiHari).join(" ") : void 0
	})}`)} </div> ` })}` : renderTemplate`<div class="empty"> <div class="big">🗓️</div> <p>${kosong}</p> </div>`} <div style="margin-top:34px;padding-top:20px;border-top:1px solid #eee;font-size:.92rem;color:#5a5a5a"> <p style="margin:0 0 10px">Lihat juga:
<a href="/jakarta/hari-ini/">hari ini</a> ·
<a href="/jakarta/besok/">besok</a> ·
<a href="/jakarta/akhir-pekan/">akhir pekan ini</a> ·
<a href="/jakarta/minggu-ini/">tujuh hari ke depan</a> ·
<a href="/jakarta/gratis/">acara gratis</a> ·
<a href="/jakarta/berbayar/">acara berbayar</a> ·
<a href="/jakarta/">semua acara Jakarta</a> </p> <p style="margin:0">Nggak mau bolak-balik cek situs? <a href="/kalender.ics">Langganan kalender</a>. Acara baru otomatis masuk ke Google/Apple Calendar lu.</p> </div> </div> ` })}`;
}, "/root/adaacara/src/components/DateHub.astro", void 0);
//#endregion
export { $$DateHub as t };
