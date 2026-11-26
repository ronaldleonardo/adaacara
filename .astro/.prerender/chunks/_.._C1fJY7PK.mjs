import { $ as __exportAll, E as isPast, L as pageEvents, X as sortBySesi, h as fetchEvents } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
import { t as $$EventCard } from "./EventCard_DrtofpUc.mjs";
import { t as $$QuickNav } from "./QuickNav_SvPYTvsh.mjs";
//#region src/pages/semua/[...hal].astro
var ____hal__exports = /* @__PURE__ */ __exportAll({
	default: () => $$Component,
	file: () => $$file,
	getStaticPaths: () => getStaticPaths,
	url: () => $$url
});
createAstro("https://adaacara.id");
async function getStaticPaths() {
	const ev = sortBySesi(pageEvents(await fetchEvents()).filter((e) => !isPast(e)));
	const total = Math.max(1, Math.ceil(ev.length / 48));
	return Array.from({ length: total }, (_, i) => ({ params: { hal: i === 0 ? void 0 : String(i + 1) } }));
}
var $$Component = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Component;
	const PER_HAL = 48;
	const semua = sortBySesi(pageEvents(await fetchEvents()).filter((e) => !isPast(e)));
	const jumlahHal = Math.max(1, Math.ceil(semua.length / PER_HAL));
	const { hal } = Astro.params;
	const nomor = Math.max(1, parseInt(hal || "1", 10) || 1);
	const mulai = (nomor - 1) * PER_HAL;
	const potong = semua.slice(mulai, mulai + PER_HAL);
	const judul = nomor === 1 ? `Semua Acara Mendatang (${semua.length}) | AdaAcara` : `Semua Acara Mendatang, Halaman ${nomor} | AdaAcara`;
	const deskripsi = `Daftar ${semua.length} acara mendatang di Jakarta dan kota lain: konser, festival, pameran, teater, workshop, dan olahraga. Halaman ${nomor} dari ${jumlahHal}.`;
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": judul,
		"description": deskripsi,
		"canonical": nomor === 1 ? "/semua/" : `/semua/${nomor}/`,
		"breadcrumb": [{
			name: "Beranda",
			url: "/"
		}, {
			name: "Semua Acara",
			url: "/semua/"
		}],
		"data-astro-cid-4c3vsfum": true
	}, { "default": ($$result) => renderTemplate` ${renderComponent($$result, "QuickNav", $$QuickNav, { "data-astro-cid-4c3vsfum": true })} ${maybeRenderHead($$result)}<main class="wrap" data-astro-cid-4c3vsfum> <h1 data-astro-cid-4c3vsfum>Semua Acara Mendatang</h1> <p class="lede" data-astro-cid-4c3vsfum> ${semua.length} acara dari semua kota, diurutkan dari yang paling dekat.
      Halaman ${nomor} dari ${jumlahHal}.
</p> <div class="event-grid" data-astro-cid-4c3vsfum> ${potong.map((e) => renderTemplate`${renderComponent($$result, "EventCard", $$EventCard, {
		"event": e,
		"data-astro-cid-4c3vsfum": true
	})}`)} </div> <nav class="pager" aria-label="Halaman daftar acara" data-astro-cid-4c3vsfum> ${nomor > 1 && renderTemplate`<a${addAttribute(nomor === 2 ? "/semua/" : `/semua/${nomor - 1}/`, "href")} data-astro-cid-4c3vsfum>← Sebelumnya</a>`} <span data-astro-cid-4c3vsfum>Halaman ${nomor} / ${jumlahHal}</span> ${nomor < jumlahHal && renderTemplate`<a${addAttribute(`/semua/${nomor + 1}/`, "href")} data-astro-cid-4c3vsfum>Berikutnya →</a>`} </nav> </main> ` })}`;
}, "/root/adaacara/src/pages/semua/[...hal].astro", void 0);
var $$file = "/root/adaacara/src/pages/semua/[...hal].astro";
var $$url = "/semua/[...hal].html";
//#endregion
//#region \0virtual:astro:page:src/pages/semua/[...hal]@_@astro
var page = () => ____hal__exports;
//#endregion
export { page };
