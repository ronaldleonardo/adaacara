import { w as isFree } from "./events_B30rLtFc.mjs";
import { f as renderTemplate, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { n as renderScript, r as createComponent } from "./BaseLayout_DVpqHp5B.mjs";
//#region src/components/PriceFilter.astro
createAstro("https://adaacara.id");
var $$PriceFilter = createComponent(($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$PriceFilter;
	const { events } = Astro.props;
	const free = events.filter((e) => isFree(e)).length;
	const paid = events.filter((e) => !isFree(e) && (e.price?.min ?? null) !== null).length;
	return renderTemplate`${maybeRenderHead($$result)}<div class="price-filter" role="group" aria-label="Filter acara berdasarkan harga"> <span class="pf-label">Filter harga:</span> <button type="button" class="pf-btn active" data-kind="all">Semua <em>${events.length}</em></button> <button type="button" class="pf-btn" data-kind="free">Gratis <em>${free}</em></button> <button type="button" class="pf-btn" data-kind="paid">Berbayar <em>${paid}</em></button> <span class="pf-note" hidden>Gak ada acara yang cocok dengan filter ini.</span> </div>${renderScript($$result, "/root/adaacara/src/components/PriceFilter.astro?astro&type=script&index=0&lang.ts")}`;
}, "/root/adaacara/src/components/PriceFilter.astro", void 0);
//#endregion
export { $$PriceFilter as t };
