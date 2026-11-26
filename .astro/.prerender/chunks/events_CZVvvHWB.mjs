import { $ as __exportAll, H as rentangAcara, L as pageEvents, h as fetchEvents, z as pisahBerlakuTerus } from "./events_B30rLtFc.mjs";
//#region src/pages/data/events.json.ts
var events_json_exports = /* @__PURE__ */ __exportAll({ GET: () => GET });
async function GET() {
	const now = /* @__PURE__ */ new Date();
	const { jadwal, berlakuTerus } = pisahBerlakuTerus(pageEvents(await fetchEvents()), now);
	const ringkas = (e, pass) => {
		const r = rentangAcara(e.start_datetime, e.end_datetime);
		return {
			s: e.slug,
			t: e.title,
			v: e.venue?.name || "",
			c: e.city,
			k: e.category.join(","),
			d: e.start_datetime,
			e: r.jendela ? r.berlakuSampai : r.selesai || e.start_datetime,
			p: e.price?.label || "",
			f: e.is_free ? 1 : 0,
			...pass ? { r: 1 } : {}
		};
	};
	const rows = [...jadwal.map((e) => ringkas(e, false)), ...berlakuTerus.map((e) => ringkas(e, true))];
	return new Response(JSON.stringify(rows), { headers: {
		"content-type": "application/json; charset=utf-8",
		"cache-control": "public, max-age=3600"
	} });
}
//#endregion
//#region \0virtual:astro:page:src/pages/data/events.json@_@ts
var page = () => events_json_exports;
//#endregion
export { page };
