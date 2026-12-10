import { $ as __exportAll, J as slugifyCity, L as pageEvents, T as isJakartaCity, Y as sortByDate, h as fetchEvents, u as citiesOf } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
//#region src/pages/404.astro
var _404_exports = /* @__PURE__ */ __exportAll({
	default: () => $$404,
	file: () => $$file,
	url: () => $$url
});
var $$404 = createComponent(async ($$result, $$props, $$slots) => {
	const semua = await fetchEvents();
	const mendatang = sortByDate(pageEvents(semua));
	const jakartaMendatang = mendatang.filter((e) => isJakartaCity(e.city));
	const terdekat = (jakartaMendatang.length ? jakartaMendatang : mendatang).slice(0, 4);
	const kota = citiesOf(semua, 5).map((c) => ({
		nama: c.nama,
		slug: slugifyCity(c.nama)
	})).filter((c) => c.slug !== "jakarta").slice(0, 4);
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": "Halaman tidak ditemukan | AdaAcara",
		"description": "Alamat ini tidak ada. Cari acara lewat kolom pencarian, atau mulai dari daftar acara Jakarta, Bali, dan Bandung yang sedang berlangsung.",
		"canonical": "/404/",
		"noindex": true,
		"data-astro-cid-ibpinaeu": true
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner notfound" data-astro-cid-ibpinaeu> <p class="kode" data-astro-cid-ibpinaeu>404</p> <h1 data-astro-cid-ibpinaeu>Alamat ini tidak ada</h1> <p class="ket" data-astro-cid-ibpinaeu>
Mungkin tautannya salah ketik, atau acaranya sudah selesai dan halamannya
      kami tutup. Nggak perlu mundur, mulai dari sini saja.
</p> <form class="cari-404" action="/cari/" method="get" role="search" data-astro-cid-ibpinaeu> <input type="search" name="q" placeholder="Nama acara, tempat, atau kategori" aria-label="Cari acara" data-astro-cid-ibpinaeu> <button type="submit" data-astro-cid-ibpinaeu>Cari</button> </form> <div class="pintasan" data-astro-cid-ibpinaeu> <a href="/jakarta/" data-astro-cid-ibpinaeu>Semua acara Jakarta</a> <a href="/jakarta/hari-ini/" data-astro-cid-ibpinaeu>Hari ini</a> <a href="/jakarta/akhir-pekan/" data-astro-cid-ibpinaeu>Akhir pekan ini</a> <a href="/jakarta/gratis/" data-astro-cid-ibpinaeu>Gratis</a> ${kota.map((c) => renderTemplate`<a${addAttribute(`/${c.slug}/`, "href")} data-astro-cid-ibpinaeu>${c.nama}</a>`)} </div> ${terdekat.length > 0 && renderTemplate`<section class="terdekat" data-astro-cid-ibpinaeu> <h2 data-astro-cid-ibpinaeu>Acara terdekat</h2> <div class="daftar" data-astro-cid-ibpinaeu> ${terdekat.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, {
		"event": e,
		"data-astro-cid-ibpinaeu": true
	})}`)} </div> </section>`} </div> ` })}`;
}, "/root/adaacara/src/pages/404.astro", void 0);
var $$file = "/root/adaacara/src/pages/404.astro";
var $$url = "/404.html";
//#endregion
//#region \0virtual:astro:page:src/pages/404@_@astro
var page = () => _404_exports;
//#endregion
export { page };
