import { f as renderTemplate, p as maybeRenderHead } from "./server_n06Rq9rH.mjs";
import { r as createComponent } from "./BaseLayout_DVpqHp5B.mjs";
//#region src/components/QuickNav.astro
var $$QuickNav = createComponent(($$result, $$props, $$slots) => {
	return renderTemplate`${maybeRenderHead($$result)}<nav class="quick-nav" aria-label="Pintasan acara Jakarta"> <span class="quick-nav-label">Pintasan</span> <a href="/jakarta/hari-ini/">Hari ini</a> <a href="/jakarta/besok/">Besok</a> <a href="/jakarta/akhir-pekan/">Akhir pekan</a> <a href="/jakarta/minggu-ini/">Minggu ini</a> <a href="/jakarta/gratis/">Gratis</a> <a href="/jakarta/berbayar/">Berbayar</a> </nav>`;
}, "/root/adaacara/src/components/QuickNav.astro", void 0);
//#endregion
export { $$QuickNav as t };
