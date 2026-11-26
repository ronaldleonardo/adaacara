import { $ as __exportAll, h as fetchEvents, t as CANON_CATEGORIES, u as citiesOf } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { n as renderScript, r as createComponent, t as $$BaseLayout } from "./BaseLayout_DVpqHp5B.mjs";
//#region src/pages/kirim/index.astro
var kirim_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Index,
	file: () => $$file,
	url: () => $$url
});
var $$Index = createComponent(async ($$result, $$props, $$slots) => {
	const endpoint = "/api/events/submissions";
	const kota = citiesOf(await fetchEvents(), 1).map((c) => c.nama);
	return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, {
		"title": "Kirim Acara | AdaAcara",
		"description": "Punya acara di Jakarta atau kota lain? Kirim judul, tanggal, kota, dan link tiketnya. Setiap kiriman ditinjau manual, biasanya 1x24 jam.",
		"canonical": "/kirim/",
		"breadcrumb": [{
			name: "Beranda",
			url: "/"
		}, { name: "Kirim acara" }]
	}, { "default": ($$result2) => renderTemplate` ${maybeRenderHead($$result2)}<div class="inner kirim-wrap"> <div class="page-head"> <div class="breadcrumb"><a href="/">Home</a> / Kirim acara</div> <h1>Kirim acara ke AdaAcara</h1> <p>
Punya acara yang belum ada di daftar? Isi formulir ini. Kami baca satu per satu,
        bukan dipublikasikan otomatis, jadi acara yang masuk benar-benar acara.
</p> </div> <div class="kirim-grid"> <form class="form-kirim" id="form-kirim"${addAttribute(endpoint, "data-endpoint")} novalidate> <div class="fk-field"> <label class="fk-label" for="title">Nama acara <span class="fk-wajib">wajib</span></label> <input id="title" name="title" type="text" maxlength="160" required autocomplete="off"> <p class="fk-help">Tulis nama resminya, tanpa tanggal dan jam. Contoh: Jazz di Taman 2026.</p> </div> <div class="fk-row"> <div class="fk-field"> <label class="fk-label" for="tanggal">Tanggal <span class="fk-wajib">wajib</span></label> <input id="tanggal" name="tanggal" type="date" required> </div> <div class="fk-field"> <label class="fk-label" for="jam">Jam mulai <span class="fk-wajib">wajib</span></label> <input id="jam" name="jam" type="time" required> </div> </div> <div class="fk-row"> <div class="fk-field"> <label class="fk-label" for="city">Kota <span class="fk-wajib">wajib</span></label> <input id="city" name="city" type="text" list="daftar-kota" maxlength="80" required autocomplete="off"> <datalist id="daftar-kota"> ${kota.map((k) => renderTemplate`<option${addAttribute(k, "value")}></option>`)} </datalist> </div> <div class="fk-field"> <label class="fk-label" for="venue_name">Nama tempat <span class="fk-wajib">wajib</span></label> <input id="venue_name" name="venue_name" type="text" maxlength="120" required autocomplete="off"> <p class="fk-help">Gedung, kafe, atau taman. Kalau belum pasti, tulis "belum diumumkan".</p> </div> </div> <div class="fk-field"> <label class="fk-label" for="url">Link tiket atau info acara <span class="fk-wajib">wajib</span></label> <input id="url" name="url" type="url" inputmode="url" maxlength="400" required placeholder="https://" autocomplete="off"> <p class="fk-help">Halaman resmi atau halaman tiket. Tanpa link, pengunjung nggak bisa berbuat apa-apa, jadi acara tanpa link nggak kami tampilkan.</p> </div> <div class="fk-row"> <div class="fk-field"> <label class="fk-label" for="category">Kategori</label> <select id="category" name="category"> <option value="">Pilih kalau yakin</option> ${CANON_CATEGORIES.map((c) => renderTemplate`<option${addAttribute(c.slug, "value")}>${c.emoji} ${c.label}</option>`)} </select> </div> <div class="fk-field"> <label class="fk-label" for="price_min">Harga tiket (Rp)</label> <input id="price_min" name="price_min" type="number" min="0" step="1000" inputmode="numeric" placeholder="150000"> <label class="fk-check" for="is_free"> <input id="is_free" name="is_free" type="checkbox">
Acara ini gratis
</label> </div> </div> <div class="fk-field"> <label class="fk-label" for="description">Deskripsi</label> <textarea id="description" name="description" rows="5" maxlength="2000"></textarea> <p class="fk-help">Line-up, tema, atau siapa yang cocok datang. Dua sampai tiga kalimat sudah cukup.</p> </div> <div class="fk-field"> <label class="fk-label" for="organizer">Penyelenggara</label> <input id="organizer" name="organizer" type="text" maxlength="120" autocomplete="off"> </div> <div class="fk-field"> <label class="fk-label" for="image">Link poster</label> <input id="image" name="image" type="url" inputmode="url" maxlength="400" placeholder="https://" autocomplete="off"> <p class="fk-help">Poster atau foto acara. Boleh dikosongkan.</p> </div> <!-- Jebakan bot. Manusia nggak lihat ini, karena disembunyikan lewat CSS. --> <div class="fk-hp" aria-hidden="true"> <label for="website">Website</label> <input id="website" name="website" type="text" tabindex="-1" autocomplete="off"> </div> <div class="fk-aksi"> <button type="submit" class="fk-submit" id="kirim-btn">Kirim acara</button> <p class="fk-status" id="status" role="status" aria-live="polite"></p> </div> <div class="fk-gagal" id="gagal" hidden> <p id="gagal-teks"></p> <button type="button" class="fk-salin" id="salin">Salin detail acara</button> </div> </form> <aside class="kirim-info"> <h2>Setelah dikirim</h2> <ol> <li>Kiriman masuk antrean tinjauan, bukan langsung tayang.</li> <li>Kami cek tanggal, tempat, dan link tiketnya. Biasanya selesai dalam 1x24 jam.</li> <li>Kalau lolos, acaranya muncul di halaman kota dan ikut masuk feed kalender.</li> </ol> <h2>Yang kami tolak</h2> <ul> <li>Acara internal: training, webinar, atau kursus yang pesertanya cuma satu perusahaan.</li> <li>Acara tanpa link resmi atau tanpa tanggal yang jelas.</li> <li>Promosi jasa, bukan acara.</li> </ul> <p class="kirim-kecil">
Data acara yang sudah tayang juga kami kumpulkan otomatis dari sumber publik.
          Kalau ada yang salah, kirim ulang lewat formulir ini dengan judul yang sama dan
          tulis di deskripsi apa yang perlu diperbaiki.
</p> </aside> </div> </div> ` })}${renderScript($$result, "/root/adaacara/src/pages/kirim/index.astro?astro&type=script&index=0&lang.ts")}`;
}, "/root/adaacara/src/pages/kirim/index.astro", void 0);
var $$file = "/root/adaacara/src/pages/kirim/index.astro";
var $$url = "/kirim.html";
//#endregion
//#region \0virtual:astro:page:src/pages/kirim/index@_@astro
var page = () => kirim_exports;
//#endregion
export { page };
