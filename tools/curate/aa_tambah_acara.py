import json

P = '/root/adaacara/public/data/extra-events.json'
d = json.load(open(P, encoding='utf-8'))

baru = [
    {
        'slug': 'international-circus-guardian-of-the-sun-dufan-2026',
        'title': 'International Circus: Guardian of the Sun di Dufan',
        'start_datetime': '2026-12-19T10:00:00+07:00',
        'end_datetime': '2027-01-03T21:00:00+07:00',
        'city': 'Jakarta',
        'area': 'Jakarta Utara',
        'venue': {'name': 'Dufan, Taman Impian Jaya Ancol', 'address': 'Jl. Lodan Timur No.7, Ancol, Jakarta Utara'},
        'category': ['teater', 'keluarga'],
        'description': ('Pertunjukan sirkus internasional bertajuk Guardians of the Sun digelar di Hysteria Stage, '
                        'Dufan Ancol, sepanjang liburan akhir tahun. Masa event 19 Desember 2026 sampai 3 Januari 2027, '
                        'termasuk dalam kunjungan Dufan. Jam mengikuti jam operasional Dufan, cek jadwal pertunjukan di '
                        'situs resmi Ancol sebelum berangkat.'),
        'organizer': 'PT Taman Impian Jaya Ancol',
        'url': 'https://www.ancol.com/acara/international-circus-guardian-of-the-sun-petualangan-spektakuler-menanti-di-dufan--409',
        'image': 'https://www.ancol.com/shared/file-manager/CIRCUS%20DUFAN%20HIGH%20SEASON.jpg',
        'source': 'resmi',
        'updated_at': '2026-12-09T00:00:00+07:00',
    },
    {
        'slug': 'ancol-christmas-market-2026',
        'title': 'Ancol Christmas Market 2026',
        'start_datetime': '2026-12-05T10:00:00+07:00',
        'end_datetime': '2027-01-03T22:00:00+07:00',
        'city': 'Jakarta',
        'area': 'Jakarta Utara',
        'venue': {'name': 'Pasar Seni Ancol', 'address': 'Kawasan Taman Impian Jaya Ancol, Jakarta Utara'},
        'category': ['belanja', 'festival', 'keluarga'],
        'description': ('Market akhir tahun di Pasar Seni Ancol dengan tenant makanan, kerajinan, dan produk lokal. '
                        'Ada ice skating, workshop seni, pertunjukan musik, dan hiburan bertema Natal. '
                        'Berlangsung 5 Desember 2026 sampai 3 Januari 2027, masuk dengan tiket Ancol.'),
        'organizer': 'PT Taman Impian Jaya Ancol',
        'url': 'https://www.ancol.com/acara/ancol-christmas-market-meriahkan-liburan-akhir-tahun-di-ancol--414',
        'image': 'https://www.ancol.com/shared/file-manager/ancol%20christmas%20market.jpg',
        'source': 'resmi',
        'updated_at': '2026-12-09T00:00:00+07:00',
    },
    {
        'slug': 'aula-simfonia-christmas-concert-2026',
        'title': 'Christmas Concert 2026 - Aula Simfonia Jakarta',
        'start_datetime': '2026-12-13T17:00:00+07:00',
        'end_datetime': '2026-12-13T19:00:00+07:00',
        'city': 'Jakarta',
        'area': 'Jakarta Pusat',
        'venue': {'name': 'Aula Simfonia Jakarta', 'address': 'Kompleks GKI Kemayoran, Jl. Industri Raya, Jakarta Pusat'},
        'category': ['konser'],
        'description': ('Konser Natal orkestra dan paduan suara di Aula Simfonia Jakarta, dipimpin Rebecca Tong. '
                        'Tiket Rp 150.000 sampai Rp 1.500.000. Ada dua jadwal, 12 Desember (sudah habis) dan '
                        '13 Desember 2026 pukul 17.00 WIB.'),
        'organizer': 'Aula Simfonia Jakarta',
        'url': 'https://aulasimfoniajakarta.com/en/events/christmas-concert-2026-1',
        'image': 'https://api.aulasimfoniajakarta.com/api/assets/1794239573304Thumbnail_1.jpg',
        'source': 'resmi',
        'updated_at': '2026-12-09T00:00:00+07:00',
    },
    {
        'slug': 'aula-simfonia-new-years-concert-2027',
        'title': "New Year's Concert 2027 - Aula Simfonia Jakarta",
        'start_datetime': '2027-01-16T17:00:00+07:00',
        'end_datetime': '2027-01-16T19:00:00+07:00',
        'city': 'Jakarta',
        'area': 'Jakarta Pusat',
        'venue': {'name': 'Aula Simfonia Jakarta', 'address': 'Kompleks GKI Kemayoran, Jl. Industri Raya, Jakarta Pusat'},
        'category': ['konser'],
        'description': ("Konser tahun baru orkestra Aula Simfonia Jakarta bersama Stephen Tong dan Calvin Abdiel. "
                        "Sabtu 16 Januari 2027 pukul 17.00 WIB. Tiket Rp 150.000 sampai Rp 1.500.000, dijual di "
                        "situs resmi Aula Simfonia."),
        'organizer': 'Aula Simfonia Jakarta',
        'url': 'https://aulasimfoniajakarta.com/en/events/new-years-concert',
        'image': 'https://api.aulasimfoniajakarta.com/api/assets/1796463358599NYC27.jpg',
        'source': 'resmi',
        'updated_at': '2026-12-09T00:00:00+07:00',
    },
]

ada = {x['slug'] for x in d}
tambah = [x for x in baru if x['slug'] not in ada]
d.extend(tambah)
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('total', len(d), '| ditambah', len(tambah))
for x in tambah:
    print(' +', x['slug'])
