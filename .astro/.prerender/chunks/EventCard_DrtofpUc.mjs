import { B as priceInfo, E as isPast, H as rentangAcara, Q as zonaKota, S as formatTime, W as sedangBerlangsung, _ as formatDateShort, c as categoryEmoji, f as dateRangeLabel, l as categoryLabel, v as formatDayName, x as formatMonthShort, y as formatDayNum } from "./events_B30rLtFc.mjs";
import { a as renderComponent, f as renderTemplate, h as addAttribute, p as maybeRenderHead, w as createAstro } from "./server_n06Rq9rH.mjs";
import { r as createComponent } from "./BaseLayout_DVpqHp5B.mjs";
//#region src/components/EventCard.astro
createAstro("https://adaacara.id");
var $$EventCard = createComponent(($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$EventCard;
	const { event, waktu } = Astro.props;
	const zona = zonaKota(event.city);
	const day = formatDayNum(event.start_datetime, zona.tz);
	const month = formatMonthShort(event.start_datetime, zona.tz);
	const dow = formatDayName(event.start_datetime, zona.tz);
	const time = formatTime(event.start_datetime, zona.tz);
	const price = priceInfo(event);
	const past = isPast(event);
	const emoji = categoryEmoji(event.category?.[0] || "");
	const rentang = rentangAcara(event.start_datetime, event.end_datetime);
	const multiDay = !rentang.jendela && (event.end_datetime || event.start_datetime).slice(0, 10) !== event.start_datetime.slice(0, 10);
	const berjalan = rentang.jendela && sedangBerlangsung(event);
	const badgeDay = berjalan ? formatDayNum(rentang.berlakuSampai, zona.tz) : day;
	const badgeMonth = berjalan ? formatMonthShort(rentang.berlakuSampai, zona.tz) : month;
	const badgeDow = berjalan ? "berlaku" : dow;
	return renderTemplate`${renderComponent($$result, "Kartu", past ? "div" : "a", {
		"class:list": ["event-card", {
			past,
			"tanpa-tautan": past
		}],
		"data-kind": price.kind,
		"data-waktu": waktu,
		"href": past ? void 0 : `/e/${event.slug}/`,
		"aria-label": past ? void 0 : event.title
	}, { "default": ($$result) => renderTemplate`${event.image ? renderTemplate`${maybeRenderHead($$result)}<div class="event-thumb"> <img${addAttribute(event.image, "src")} alt="" loading="lazy" decoding="async" width="640" height="360"> </div>` : renderTemplate`<div class="event-thumb empty-thumb" aria-hidden="true">${emoji}</div>`}<div class="event-card-inner"> <div class="date-badge"> <span class="day">${badgeDay}</span> <span class="month">${badgeMonth}</span> <span class="dow">${badgeDow}</span> </div> <div class="event-info"> <div class="event-cats"> ${event.category.map((c) => renderTemplate`<span class="cat-tag">${categoryLabel(c)}</span>`)} ${past && renderTemplate`<span class="cat-tag past">Sudah lewat</span>`} </div> <h3 class="event-title">${event.title}</h3> <div class="event-meta"> <span class="venue">📍 ${event.venue.name}</span> ${multiDay ? renderTemplate`<span>🗓️ ${dateRangeLabel(event.start_datetime, event.end_datetime, zona.tz)}</span>` : time ? renderTemplate`<span>⏰ ${time} ${zona.label}</span>` : null} ${rentang.jendela && rentang.berlakuSampai && renderTemplate`<span class="berlaku">${berjalan ? "Berlaku terus · s.d. " : "s.d. "}${formatDateShort(rentang.berlakuSampai, zona.tz)}</span>`} </div> </div> </div> <div class="event-price"> <span${addAttribute(price.kind === "free" ? "free" : "", "class")}>${price.label}</span> <span class="when">${badgeMonth} ${badgeDay}</span> </div> ` })}`;
}, "/root/adaacara/src/components/EventCard.astro", void 0);
//#endregion
export { $$EventCard as t };
