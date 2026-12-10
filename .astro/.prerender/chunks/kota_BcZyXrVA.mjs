import { $ as __exportAll, J as slugifyCity, L as pageEvents, Y as sortByDate, d as cityHubs, h as fetchEvents } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
//#region src/pages/kota.astro
var kota_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Kota,
	file: () => $$file,
	url: () => $$url
});
var $$Kota = createComponent(async ($$result, $$props, $$slots) => {
	const semua = await fetchEvents();
	const hidup = pageEvents(semua);
	const hubSlugs = new Set(cityHubs(semua).map((c) => c.slug));
	hubSlugs.add("jakarta");
	const perKota = /* @__PURE__ */ new Map();
	for (const e of hidup) {
		const nama = String(e.city || "").trim();
		if (!nama) continue;
		const slug = slugifyCity(nama);
		if (!perKota.has(slug)) perKota.set(slug, {
			nama,
			slug,
			acara: []
		});
		perKota.get(slug).acara.push(e);
	}
	const daftarKota = [...perKota.values()].map((k) => ({
		...k,
		acara: sortByDate(k.acara)
	}));
	const bertaut = daftarKota.filter((k) => hubSlugs.has(k.slug));
	const berhub = bertaut.filter((k) => k.acara.length >= 3).sort((a, b) => b.acara.length - a.acara.length);
	const kecil = bertaut.filter((k) => k.acara.length < 3).sort((a, b) => b.acara.length - a.acara.length);
	const hubHref = (slug) => slug === "jakarta" ? "/jakarta/" : `/${slug}/`;
	const kecilTotal = kecil.reduce((n, k) => n + k.acara.length, 0);
	const modified = hidup.map((e) => e.updated_at).filter((v) => typeof v === "string" && v.trim()).sort().pop();
	const judul = `Acara di ${daftarKota.length} Kota di Indonesia | AdaAcara`;
	const contohKota = berhub.slice(0, 2).map((k) => k.nama).join(" dan ");
	const deskripsi = `${hidup.length} acara mendatang di ${daftarKota.length} kota Indonesia, dari ${contohKota} sampai kota yang acaranya masih sedikit. Pilih kota, lihat jadwal dan harganya.`;
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": judul,
		"description": deskripsi,
		"canonical": "/kota/",
		"modified": modified,
		"breadcrumb": [{
			name: "Beranda",
			url: "/"
		}, { name: "Semua kota" }]
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner"> <div class="page-head"> <div class="breadcrumb"><a href="/">Home</a> / Semua kota</div> <h1>Acara per Kota</h1> <p> ${hidup.length} acara mendatang tersebar di ${daftarKota.length} kota. Tiap kota punya
        halamannya sendiri - pilih yang kamu cari.
</p> </div> ${berhub.length > 0 && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">Kota besar <span class="chip">${berhub.length} kota</span></h2> <nav class="date-quick-nav" aria-label="Daftar kota"> ${berhub.map((k) => renderTemplate`<a${addAttribute(hubHref(k.slug), "href")}>${k.nama} (${k.acara.length})</a>`)} </nav> ` })}`} ${kecil.length > 0 && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` <h2 class="section-title">
Kota lain <span class="chip">${kecilTotal} acara</span> </h2> <p class="section-sub">
Kota dengan ${2} acara atau kurang. Halamannya tetap ada dan bisa
          dibuka, cuma belum kami minta diindeks mesin pencari.
</p> <nav class="date-quick-nav" aria-label="Kota dengan acara sedikit"> ${kecil.map((k) => renderTemplate`<a${addAttribute(hubHref(k.slug), "href")}>${k.nama} (${k.acara.length})</a>`)} </nav> ` })}`} <div style="margin-top:34px;padding-top:20px;border-top:1px solid #eee;font-size:.92rem;color:#5a5a5a"> <p style="margin:0 0 10px">
Lagi di Jakarta? <a href="/jakarta/">Semua acara Jakarta</a>, lengkap dengan kategori,
        bulan, dan pilihan hari ini. Untuk kota penyangga, lihat <a href="/jabodetabek/">Jabodetabek</a>.
</p> <p style="margin:0">
Mau otomatis masuk kalender? <a href="/kalender.ics">Langganan feed AdaAcara</a>.
</p> </div> </div> ` })}`;
}, "/root/adaacara/src/pages/kota.astro", void 0);
var $$file = "/root/adaacara/src/pages/kota.astro";
var $$url = "/kota.html";
//#endregion
//#region \0virtual:astro:page:src/pages/kota@_@astro
var page = () => kota_exports;
//#endregion
export { page };
