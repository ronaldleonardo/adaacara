//#region src/lib/wilayah.ts
var KOTA_PROVINSI = {
	jakarta: "dki-jakarta",
	bandung: "jawa-barat",
	bogor: "jawa-barat",
	bekasi: "jawa-barat",
	depok: "jawa-barat",
	sukabumi: "jawa-barat",
	karawang: "jawa-barat",
	cimahi: "jawa-barat",
	tasikmalaya: "jawa-barat",
	tangerang: "banten",
	"tangerang-selatan": "banten",
	serang: "banten",
	cilegon: "banten",
	semarang: "jawa-tengah",
	blora: "jawa-tengah",
	cilacap: "jawa-tengah",
	grobogan: "jawa-tengah",
	surakarta: "jawa-tengah",
	solo: "jawa-tengah",
	magelang: "jawa-tengah",
	purwokerto: "jawa-tengah",
	yogyakarta: "di-yogyakarta",
	sleman: "di-yogyakarta",
	bantul: "di-yogyakarta",
	surabaya: "jawa-timur",
	malang: "jawa-timur",
	sidoarjo: "jawa-timur",
	mojokerto: "jawa-timur",
	probolinggo: "jawa-timur",
	bangkalan: "jawa-timur",
	kediri: "jawa-timur",
	jember: "jawa-timur",
	batu: "jawa-timur",
	bali: "bali",
	denpasar: "bali",
	badung: "bali",
	ubud: "bali",
	medan: "sumatera-utara",
	padang: "sumatera-barat",
	pekanbaru: "riau",
	batam: "kepulauan-riau",
	"bandar-lampung": "lampung",
	metro: "lampung",
	banyuasin: "sumatera-selatan",
	palembang: "sumatera-selatan",
	berau: "kalimantan-timur",
	samarinda: "kalimantan-timur",
	balikpapan: "kalimantan-timur",
	banjarmasin: "kalimantan-selatan",
	pontianak: "kalimantan-barat",
	ternate: "maluku-utara",
	ambon: "maluku",
	makassar: "sulawesi-selatan",
	manado: "sulawesi-utara",
	lombok: "nusa-tenggara-barat",
	mataram: "nusa-tenggara-barat"
};
var NAMA_PROVINSI = {
	"dki-jakarta": "DKI Jakarta",
	"jawa-barat": "Jawa Barat",
	banten: "Banten",
	"jawa-tengah": "Jawa Tengah",
	"di-yogyakarta": "DI Yogyakarta",
	"jawa-timur": "Jawa Timur",
	bali: "Bali",
	"sumatera-utara": "Sumatera Utara",
	"sumatera-barat": "Sumatera Barat",
	riau: "Riau",
	"kepulauan-riau": "Kepulauan Riau",
	lampung: "Lampung",
	"sumatera-selatan": "Sumatera Selatan",
	"kalimantan-timur": "Kalimantan Timur",
	"kalimantan-selatan": "Kalimantan Selatan",
	"kalimantan-barat": "Kalimantan Barat",
	"maluku-utara": "Maluku Utara",
	maluku: "Maluku",
	"sulawesi-selatan": "Sulawesi Selatan",
	"sulawesi-utara": "Sulawesi Utara",
	"nusa-tenggara-barat": "Nusa Tenggara Barat"
};
/** Provinsi sebuah kota, dari slug kota. Null kalau kota tidak ada di tabel. */
function provinsiKota(kotaSlug) {
	const id = KOTA_PROVINSI[kotaSlug];
	if (!id) return null;
	const nama = NAMA_PROVINSI[id];
	return nama ? {
		id,
		nama
	} : null;
}
function idProvinsi(kotaSlug) {
	return KOTA_PROVINSI[kotaSlug] || null;
}
//#endregion
export { provinsiKota as n, idProvinsi as t };
