import { $ as __exportAll, h as fetchEvents, u as citiesOf } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, o as Fragment, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
//#region src/pages/kirim/terima-kasih.astro
var terima_kasih_exports = /* @__PURE__ */ __exportAll({
	default: () => $$TerimaKasih,
	file: () => $$file,
	url: () => $$url
});
var $$TerimaKasih = createComponent(async ($$result, $$props, $$slots) => {
	const kota = citiesOf(await fetchEvents(), 5).slice(0, 6);
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": "Kiriman Diterima | AdaAcara",
		"description": "Kiriman acara kamu sudah masuk antrean tinjauan AdaAcara. Biasanya selesai dalam 1x24 jam.",
		"canonical": "/kirim/terima-kasih/",
		"noindex": true
	}, { "default": ($$result) => renderTemplate` ${maybeRenderHead($$result)}<div class="inner kirim-wrap"> <div class="kirim-selesai"> <div class="kirim-selesai-ikon" aria-hidden="true">✅</div> <h1>Kiriman kamu sudah masuk</h1> <p>
Terima kasih. Acaranya masuk antrean tinjauan, bukan langsung tayang. Kami cek
        tanggal, tempat, dan link tiketnya dulu, biasanya dalam 1x24 jam.
</p> <p>
Kalau lolos, acaranya muncul di halaman kota dan ikut masuk feed kalender.
        Kalau ada yang perlu diperbaiki, kami nggak bisa membalas lewat email, jadi
        kirim ulang saja lewat formulir dengan judul yang sama.
</p> <p class="kirim-selesai-aksi"> <a class="fk-submit" href="/jakarta/">Lihat acara Jakarta</a> <a class="kirim-link" href="/kirim/">Kirim acara lain</a> </p> ${kota.length > 0 && renderTemplate`<p class="kirim-kecil">
Acara di kota lain:
${kota.map((k, i) => renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate` ${i > 0 && " · "} <a${addAttribute(`/${k.slug}/`, "href")}>${k.nama}</a> ` })}`)} </p>`} </div> </div> ` })}`;
}, "/root/adaacara/src/pages/kirim/terima-kasih.astro", void 0);
var $$file = "/root/adaacara/src/pages/kirim/terima-kasih.astro";
var $$url = "/kirim/terima-kasih.html";
//#endregion
//#region \0virtual:astro:page:src/pages/kirim/terima-kasih@_@astro
var page = () => terima_kasih_exports;
//#endregion
export { page };
