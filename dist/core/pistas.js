/**
 * Heuristicas locais de pistas (OCR/idioma/placas/TLD/telefone/moeda).
 *
 * Modulo puro e browser-safe: recebe o texto lido por OCR (ou qualquer texto
 * visivel) e devolve candidatos de pais com peso, motivos, idiomas e centroide.
 * Nao usa rede, nao depende de DOM e nao conhece Node. As listas sao estaticas
 * e conservadoras: cada pista sozinha nunca "fecha" um pais, apenas soma.
 */
export const PISTAS_TEXTO_MAX = 2000;
const PAISES_BASE = [
    ["BR", "Brasil", -14.235, -51.925],
    ["AR", "Argentina", -38.416, -63.616],
    ["CL", "Chile", -35.675, -71.543],
    ["UY", "Uruguai", -32.522, -55.765],
    ["PY", "Paraguai", -23.442, -58.443],
    ["BO", "Bolivia", -16.29, -63.589],
    ["PE", "Peru", -9.19, -75.015],
    ["EC", "Equador", -1.831, -78.183],
    ["CO", "Colombia", 4.571, -74.297],
    ["VE", "Venezuela", 6.424, -66.59],
    ["GY", "Guiana", 4.86, -58.93],
    ["SR", "Suriname", 3.919, -56.027],
    ["MX", "Mexico", 23.635, -102.553],
    ["US", "Estados Unidos", 37.09, -95.712],
    ["CA", "Canada", 56.13, -106.347],
    ["GT", "Guatemala", 15.783, -90.23],
    ["CR", "Costa Rica", 9.748, -83.754],
    ["PA", "Panama", 8.538, -80.783],
    ["CU", "Cuba", 21.522, -77.781],
    ["DO", "Republica Dominicana", 18.736, -70.163],
    ["PR", "Porto Rico", 18.22, -66.59],
    ["JM", "Jamaica", 18.11, -77.3],
    ["HT", "Haiti", 18.97, -72.29],
    ["HN", "Honduras", 15.2, -86.24],
    ["NI", "Nicaragua", 12.87, -85.21],
    ["SV", "El Salvador", 13.79, -88.9],
    ["BZ", "Belize", 17.19, -88.5],
    ["GB", "Reino Unido", 55.38, -3.44],
    ["IE", "Irlanda", 53.41, -8.24],
    ["FR", "Franca", 46.228, 2.214],
    ["DE", "Alemanha", 51.166, 10.452],
    ["IT", "Italia", 41.87, 12.57],
    ["ES", "Espanha", 40.46, -3.75],
    ["PT", "Portugal", 39.4, -8.22],
    ["NL", "Paises Baixos", 52.13, 5.29],
    ["BE", "Belgica", 50.5, 4.47],
    ["LU", "Luxemburgo", 49.82, 6.13],
    ["CH", "Suica", 46.82, 8.23],
    ["AT", "Austria", 47.52, 14.55],
    ["PL", "Polonia", 51.92, 19.15],
    ["CZ", "Republica Tcheca", 49.82, 15.47],
    ["SK", "Eslovaquia", 48.67, 19.7],
    ["HU", "Hungria", 47.16, 19.5],
    ["RO", "Romenia", 45.94, 24.97],
    ["BG", "Bulgaria", 42.73, 25.49],
    ["GR", "Grecia", 39.07, 21.82],
    ["HR", "Croacia", 45.1, 15.2],
    ["SI", "Eslovenia", 46.15, 14.99],
    ["RS", "Servia", 44.02, 21.01],
    ["BA", "Bosnia", 43.92, 17.68],
    ["ME", "Montenegro", 42.71, 19.37],
    ["MK", "Macedonia do Norte", 41.61, 21.75],
    ["AL", "Albania", 41.15, 20.17],
    ["TR", "Turquia", 38.96, 35.24],
    ["RU", "Russia", 61.52, 105.32],
    ["UA", "Ucrania", 48.38, 31.17],
    ["BY", "Belarus", 53.71, 27.95],
    ["MD", "Moldavia", 47.41, 28.37],
    ["LT", "Lituania", 55.17, 23.88],
    ["LV", "Letonia", 56.88, 24.6],
    ["EE", "Estonia", 58.6, 25.01],
    ["FI", "Finlandia", 61.92, 25.75],
    ["SE", "Suecia", 60.13, 18.64],
    ["NO", "Noruega", 60.47, 8.47],
    ["DK", "Dinamarca", 56.26, 9.5],
    ["IS", "Islandia", 64.96, -19.02],
    ["GE", "Georgia", 42.32, 43.36],
    ["AM", "Armenia", 40.07, 45.04],
    ["AZ", "Azerbaijao", 40.14, 47.58],
    ["KZ", "Cazaquistao", 48.02, 66.92],
    ["UZ", "Uzbequistao", 41.38, 64.59],
    ["MN", "Mongolia", 46.86, 103.85],
    ["JP", "Japao", 36.2, 138.25],
    ["KR", "Coreia do Sul", 35.91, 127.77],
    ["CN", "China", 35.86, 104.2],
    ["TW", "Taiwan", 23.7, 120.96],
    ["HK", "Hong Kong", 22.32, 114.17],
    ["TH", "Tailandia", 15.87, 100.99],
    ["VN", "Vietna", 14.06, 108.28],
    ["LA", "Laos", 19.86, 102.5],
    ["KH", "Camboja", 12.57, 104.99],
    ["MM", "Mianmar", 21.91, 95.96],
    ["MY", "Malasia", 4.21, 101.98],
    ["SG", "Singapura", 1.35, 103.82],
    ["ID", "Indonesia", -0.79, 113.92],
    ["PH", "Filipinas", 12.88, 121.77],
    ["IN", "India", 20.59, 78.96],
    ["PK", "Paquistao", 30.38, 69.35],
    ["BD", "Bangladesh", 23.68, 90.36],
    ["LK", "Sri Lanka", 7.87, 80.77],
    ["NP", "Nepal", 28.39, 84.12],
    ["AU", "Australia", -25.27, 133.78],
    ["NZ", "Nova Zelandia", -40.9, 174.89],
    ["ZA", "Africa do Sul", -30.56, 22.94],
    ["EG", "Egito", 26.82, 30.8],
    ["MA", "Marrocos", 31.79, -7.09],
    ["DZ", "Argelia", 28.03, 1.66],
    ["TN", "Tunisia", 33.89, 9.54],
    ["NG", "Nigeria", 9.08, 8.68],
    ["KE", "Quenia", -0.02, 37.91],
    ["GH", "Gana", 7.95, -1.02],
    ["SN", "Senegal", 14.5, -14.45],
    ["ET", "Etiopia", 9.15, 40.49],
    ["TZ", "Tanzania", -6.37, 34.89],
    ["UG", "Uganda", 1.37, 32.29],
    ["IL", "Israel", 31.05, 34.85],
    ["JO", "Jordania", 30.59, 36.24],
    ["LB", "Libano", 33.85, 35.86],
    ["SA", "Arabia Saudita", 23.89, 45.08],
    ["AE", "Emirados Arabes Unidos", 23.42, 53.85],
    ["QA", "Catar", 25.35, 51.18],
    ["KW", "Kuwait", 29.31, 47.48],
    ["OM", "Oma", 21.51, 55.92],
    ["IQ", "Iraque", 33.22, 43.68],
    ["IR", "Ira", 32.43, 53.69],
    ["CY", "Chipre", 35.13, 33.43],
    ["MT", "Malta", 35.94, 14.38],
];
const MAPA_PAISES = new Map(PAISES_BASE.map(([id, nome, lat, lng]) => [id, { id, nome, lat, lng }]));
export function centroidePais(pais) {
    const p = MAPA_PAISES.get(pais.trim().toUpperCase());
    return p ? { lat: p.lat, lng: p.lng } : null;
}
export function nomePaisPista(pais) {
    return MAPA_PAISES.get(pais.trim().toUpperCase())?.nome ?? null;
}
export function paisesPista() {
    return [...MAPA_PAISES.keys()];
}
/** Pais cujo centroide fica mais perto de uma coordenada (Haversine). */
export function paisMaisProximo(lat, lng) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
        return null;
    const rad = Math.PI / 180;
    const lat1 = lat * rad;
    let melhor = null;
    let menor = Number.POSITIVE_INFINITY;
    for (const [id, p] of MAPA_PAISES) {
        const lat2 = p.lat * rad;
        const dLat = lat2 - lat1;
        const dLng = (p.lng - lng) * rad;
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
        const d = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
        if (d < menor) {
            menor = d;
            melhor = id;
        }
    }
    return melhor;
}
/** Normaliza para comparacao: minusculas, sem acentos, espacos colapsados. */
export function normalizarPistas(texto) {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9+./@:_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
const IDIOMAS = [
    {
        idioma: "pt",
        palavras: [
            "rua", "avenida", "estrada", "rodovia", "praca", "travessa", "bairro", "municipio",
            "cidade", "saude", "farmacia", "padaria", "acougue", "mercado", "supermercado",
            "escola", "igreja", "posto", "hospital", "delegacia", "prefeitura", "correios",
            "entrada", "saida", "proibido", "estacionamento", "atencao", "cuidado", "perigo",
            "trabalho", "servico", "endereco", "telefone", "obrigado", "bom dia", "nao",
            "rua da", "rua dos", "avenida brasil", "praca da",
        ],
        paises: [["BR", 1], ["PT", 0.55]],
    },
    {
        idioma: "es",
        palavras: [
            "calle", "avenida", "carretera", "plaza", "barrio", "ciudad", "salud", "farmacia",
            "panaderia", "carniceria", "mercado", "supermercado", "escuela", "iglesia",
            "hospital", "policia", "municipalidad", "correo", "entrada", "salida", "prohibido",
            "estacionamiento", "atencion", "cuidado", "peligro", "trabajo", "servicio",
            "direccion", "telefono", "gracias", "buenos dias", "no", "calle de", "avenida de",
        ],
        paises: [["ES", 1], ["AR", 0.75], ["MX", 0.75], ["CO", 0.7], ["CL", 0.7], ["PE", 0.65], ["UY", 0.65], ["PY", 0.6], ["BO", 0.55], ["EC", 0.55], ["VE", 0.55], ["GT", 0.5], ["CR", 0.5], ["PA", 0.5], ["CU", 0.5], ["DO", 0.5], ["HN", 0.45], ["NI", 0.45], ["SV", 0.45]],
    },
    {
        idioma: "fr",
        palavras: [
            "rue", "avenue", "boulevard", "route", "place", "quartier", "ville", "sante",
            "pharmacie", "boulangerie", "boucherie", "marche", "supermarche", "ecole", "eglise",
            "hopital", "police", "mairie", "poste", "entree", "sortie", "interdit",
            "stationnement", "attention", "danger", "travail", "service", "adresse",
            "telephone", "merci", "bonjour", "fromagerie", "brasserie", "coiffeur", "tabac",
            "impasse", "chemin", "rond point",
        ],
        paises: [["FR", 1], ["BE", 0.4], ["CH", 0.35], ["CA", 0.3], ["LU", 0.25]],
    },
    {
        idioma: "de",
        palavras: [
            "strasse", "strassen", "platz", "weg", "gasse", "stadt", "dorf", "apotheke",
            "backerei", "metzgerei", "markt", "supermarkt", "schule", "kirche", "krankenhaus",
            "polizei", "rathaus", "post", "eingang", "ausgang", "verboten", "parken",
            "achtung", "gefahr", "arbeit", "dienst", "adresse", "telefon", "danke", "guten tag",
            "bahnhof", "hauptstrasse", "bahnstrasse", "gartenstrasse", "bergstrasse",
        ],
        paises: [["DE", 1], ["AT", 0.85], ["CH", 0.6]],
    },
    {
        idioma: "it",
        palavras: [
            "via", "viale", "piazza", "corso", "strada", "borgo", "citta", "farmacia",
            "panetteria", "macelleria", "mercato", "supermercato", "scuola", "chiesa",
            "ospedale", "polizia", "comune", "posta", "entrata", "uscita", "vietato",
            "parcheggio", "attenzione", "pericolo", "lavoro", "servizio", "indirizzo",
            "telefono", "grazie", "buongiorno", "trattoria", "gelateria", "tabaccheria",
        ],
        paises: [["IT", 1], ["CH", 0.35], ["MT", 0.15]],
    },
    {
        idioma: "nl",
        palavras: [
            "straat", "laan", "weg", "plein", "gracht", "stad", "dorp", "apotheek", "bakkerij",
            "slagerij", "markt", "supermarkt", "school", "kerk", "ziekenhuis", "politie",
            "gemeente", "postkantoor", "ingang", "uitgang", "verboden", "parkeren", "let op",
            "gevaar", "werk", "dienst", "adres", "telefoon", "bedankt", "goedemorgen",
        ],
        paises: [["NL", 1], ["BE", 0.7]],
    },
    {
        idioma: "pl",
        palavras: [
            "ulica", "aleja", "plac", "rynek", "miasto", "apteka", "piekarnia", "sklep",
            "szkola", "kosciol", "szpital", "policja", "poczta", "wejscie", "wyjscie",
            "zakaz", "parking", "uwaga", "niebezpieczenstwo", "praca", "usluga", "adres",
            "telefon", "dziekuje", "dzien dobry",
        ],
        paises: [["PL", 1]],
    },
    {
        idioma: "cs",
        palavras: [
            "ulice", "namesti", "trida", "mesto", "lekarna", "pekarna", "obchod", "skola",
            "kostel", "nemocnice", "policie", "posta", "vstup", "vychod", "zakaz",
            "parkovani", "pozor", "nebezpeci", "prace", "sluzba", "adresa", "telefon",
            "dekuji", "dobry den",
        ],
        paises: [["CZ", 1], ["SK", 0.6]],
    },
    {
        idioma: "sk",
        palavras: [
            "ulica", "namestie", "trieda", "mesto", "lekaren", "pekaren", "obchod", "skola",
            "kostol", "nemocnica", "policia", "posta", "vstup", "vychod", "zakaz",
            "parkovanie", "pozor", "nebezpecenstvo", "praca", "sluzba", "adresa", "telefon",
            "dakujem", "dobry den",
        ],
        paises: [["SK", 1], ["CZ", 0.6]],
    },
    {
        idioma: "hu",
        palavras: [
            "utca", "ut", "ter", "korut", "varos", "gyogyszertar", "pekarie", "bolt", "piac",
            "iskola", "templom", "korhaz", "rendorseg", "posta", "bejarat", "kijarat", "tilos",
            "parkolo", "figyelem", "veszely", "munka", "szolgaltatas", "cim", "telefon",
            "koszonom", "jo napot",
        ],
        paises: [["HU", 1]],
    },
    {
        idioma: "ro",
        palavras: [
            "strada", "bulevardul", "piata", "oras", "farmacie", "brutarie", "piata",
            "supermarket", "scoala", "biserica", "spital", "politie", "primarie", "posta",
            "intrare", "iesire", "interzis", "parcare", "atentie", "pericol", "munca",
            "serviciu", "adresa", "telefon", "multumesc", "buna ziua",
        ],
        paises: [["RO", 1], ["MD", 0.6]],
    },
    {
        idioma: "tr",
        palavras: [
            "sokak", "cadde", "cadde", "bulvar", "meydan", "sehir", "eczane", "firin", "market",
            "okul", "cami", "hastane", "polis", "belediye", "postane", "giris", "cikis",
            "yasak", "park", "dikkat", "tehlike", "is", "hizmet", "adres", "telefon",
            "tesekkurler", "merhaba", "mahalle",
        ],
        paises: [["TR", 1], ["CY", 0.2]],
    },
    {
        idioma: "sv",
        palavras: [
            "gata", "vagen", "torg", "stad", "apotek", "bageri", "marknad", "skola", "kyrka",
            "sjukhus", "polis", "kommun", "post", "ingang", "utgang", "forbjudet", "parkering",
            "varning", "fara", "arbete", "tjanst", "adress", "telefon", "tack", "god dag",
        ],
        paises: [["SE", 1], ["FI", 0.3]],
    },
    {
        idioma: "no",
        palavras: [
            "gate", "veien", "plass", "by", "apotek", "bakeri", "marked", "skole", "kirke",
            "sykehus", "politi", "kommune", "post", "inngang", "utgang", "forbudt", "parkering",
            "advarsel", "fare", "arbeid", "tjeneste", "adresse", "telefon", "takk", "god dag",
        ],
        paises: [["NO", 1]],
    },
    {
        idioma: "da",
        palavras: [
            "gade", "vej", "plads", "by", "apotek", "bageri", "marked", "skole", "kirke",
            "hospital", "politi", "kommune", "post", "indgang", "udgang", "forbudt", "parkering",
            "advarsel", "fare", "arbejde", "tjeneste", "adresse", "telefon", "tak", "god dag",
        ],
        paises: [["DK", 1]],
    },
    {
        idioma: "fi",
        palavras: [
            "katu", "tie", "tori", "kaupunki", "apteekki", "leipomo", "kauppa", "koulu",
            "kirkko", "sairaala", "poliisi", "kunta", "posti", "sisaan", "ulos", "kielletty",
            "pysakointi", "varoitus", "vaara", "tyo", "palvelu", "osoite", "puhelin", "kiitos",
            "hyvaa paivaa",
        ],
        paises: [["FI", 1]],
    },
    {
        idioma: "id",
        palavras: [
            "jalan", "gang", "lapangan", "kota", "apotek", "toko", "pasar", "sekolah",
            "gereja", "masjid", "rumah sakit", "polisi", "kantor", "kantor pos", "masuk",
            "keluar", "dilarang", "parkir", "hati hati", "bahaya", "kerja", "layanan", "alamat",
            "telepon", "terima kasih", "selamat pagi",
        ],
        paises: [["ID", 1], ["MY", 0.35]],
    },
    {
        idioma: "vi",
        palavras: [
            "duong", "pho", "quang truong", "thanh pho", "nha thuoc", "cho", "truong hoc",
            "chua", "benh vien", "cong an", "buu dien", "loi vao", "loi ra", "cam",
            "dau xe", "chu y", "nguy hiem", "cong viec", "dich vu", "dia chi", "dien thoai",
            "cam on", "xin chao",
        ],
        paises: [["VN", 1]],
    },
    {
        idioma: "en",
        palavras: [
            "street", "road", "avenue", "lane", "highway", "square", "city", "pharmacy",
            "bakery", "market", "supermarket", "school", "church", "hospital", "police",
            "town hall", "post office", "entrance", "exit", "no entry", "parking", "warning",
            "danger", "work", "service", "address", "phone", "thank you", "hello",
        ],
        paises: [["GB", 0.6], ["US", 0.55], ["AU", 0.5], ["CA", 0.45], ["NZ", 0.4], ["IE", 0.35], ["ZA", 0.3]],
    },
];
const TLD_PAIS = {
    br: "BR", ar: "AR", cl: "CL", uy: "UY", py: "PY", bo: "BO", pe: "PE", ec: "EC", co: "CO",
    ve: "VE", mx: "MX", us: "US", ca: "CA", gt: "GT", cr: "CR", pa: "PA", cu: "CU", do: "DO",
    pr: "PR", uk: "GB", gb: "GB", ie: "IE", fr: "FR", de: "DE", it: "IT", es: "ES", pt: "PT",
    nl: "NL", be: "BE", lu: "LU", ch: "CH", at: "AT", pl: "PL", cz: "CZ", sk: "SK", hu: "HU",
    ro: "RO", bg: "BG", gr: "GR", hr: "HR", si: "SI", rs: "RS", ba: "BA", me: "ME", mk: "MK",
    al: "AL", tr: "TR", ru: "RU", ua: "UA", by: "BY", md: "MD", lt: "LT", lv: "LV", ee: "EE",
    fi: "FI", se: "SE", no: "NO", dk: "DK", is: "IS", ge: "GE", am: "AM", az: "AZ", kz: "KZ",
    uz: "UZ", mn: "MN", jp: "JP", kr: "KR", cn: "CN", tw: "TW", hk: "HK", th: "TH", vn: "VN",
    la: "LA", kh: "KH", mm: "MM", my: "MY", sg: "SG", id: "ID", ph: "PH", in: "IN", pk: "PK",
    bd: "BD", lk: "LK", np: "NP", au: "AU", nz: "NZ", za: "ZA", eg: "EG", ma: "MA", dz: "DZ",
    tn: "TN", ng: "NG", ke: "KE", gh: "GH", sn: "SN", et: "ET", tz: "TZ", ug: "UG", il: "IL",
    jo: "JO", lb: "LB", sa: "SA", ae: "AE", qa: "QA", kw: "KW", om: "OM", iq: "IQ", ir: "IR",
    cy: "CY", mt: "MT",
};
const TELEFONE_PAIS = {
    "55": "BR", "54": "AR", "56": "CL", "598": "UY", "595": "PY", "591": "BO", "51": "PE",
    "593": "EC", "57": "CO", "58": "VE", "592": "GY", "597": "SR", "52": "MX", "1": "US",
    "353": "IE", "44": "GB", "33": "FR", "49": "DE", "39": "IT", "34": "ES", "351": "PT",
    "31": "NL", "32": "BE", "352": "LU", "41": "CH", "43": "AT", "48": "PL", "420": "CZ",
    "421": "SK", "36": "HU", "40": "RO", "359": "BG", "30": "GR", "385": "HR", "386": "SI",
    "381": "RS", "387": "BA", "382": "ME", "389": "MK", "355": "AL", "90": "TR", "7": "RU",
    "380": "UA", "375": "BY", "373": "MD", "370": "LT", "371": "LV", "372": "EE", "358": "FI",
    "46": "SE", "47": "NO", "45": "DK", "354": "IS", "995": "GE", "374": "AM", "994": "AZ",
    "998": "UZ", "976": "MN", "81": "JP", "82": "KR", "86": "CN", "886": "TW", "852": "HK",
    "66": "TH", "84": "VN", "856": "LA", "855": "KH", "95": "MM", "60": "MY", "65": "SG",
    "62": "ID", "63": "PH", "91": "IN", "92": "PK", "880": "BD", "94": "LK", "977": "NP",
    "61": "AU", "64": "NZ", "27": "ZA", "20": "EG", "212": "MA", "213": "DZ", "216": "TN",
    "234": "NG", "254": "KE", "233": "GH", "221": "SN", "251": "ET", "255": "TZ", "256": "UG",
    "972": "IL", "962": "JO", "961": "LB", "966": "SA", "971": "AE", "974": "QA", "965": "KW",
    "968": "OM", "964": "IQ", "98": "IR", "357": "CY", "356": "MT",
};
const CODIGOS_TELEFONE = Object.keys(TELEFONE_PAIS).sort((a, b) => b.length - a.length);
const MOEDA_PAIS = [
    [/r\$\s*\d/i, "BR", "R$"],
    [/\bbrl\b/i, "BR", "BRL"],
    [/[₽]|\brub\b/i, "RU", "₽/RUB"],
    [/₴|\buah\b/i, "UA", "₴/UAH"],
    [/₺|\btry\b/i, "TR", "₺/TRY"],
    [/₹|\binr\b/i, "IN", "₹/INR"],
    [/₩|\bkrw\b/i, "KR", "₩/KRW"],
    [/\b(?:zl|pln)\b/i, "PL", "zł/PLN"],
    [/kč|\bczk\b/i, "CZ", "Kč/CZK"],
    [/\bchf\b/i, "CH", "CHF"],
    [/\b(?:ars|clp|cop|pen|uyu|gs)\b/i, "AR", "ARS"],
];
const PLACAS = [
    // Mercosul Brasil: ABC1D23
    { re: /\b[A-Z]{3}[0-9][A-Z][0-9]{2}\b/, pais: "BR", rotulo: "placa Mercosul BR", peso: 2.2 },
    // Brasil antigo: ABC1234
    { re: /\b[A-Z]{3}[ -]?[0-9]{4}\b/, pais: "BR", rotulo: "placa antiga BR", peso: 0.8 },
    // Franca: AB-123-CD
    { re: /\b[A-Z]{2}-[0-9]{3}-[A-Z]{2}\b/, pais: "FR", rotulo: "placa FR", peso: 2.0 },
    // Italia: AB 123 CD
    { re: /\b[A-Z]{2} [0-9]{3} [A-Z]{2}\b/, pais: "IT", rotulo: "placa IT", peso: 1.8 },
    // Reino Unido: AB12 CDE
    { re: /\b[A-Z]{2}[0-9]{2} [A-Z]{3}\b/, pais: "GB", rotulo: "placa GB", peso: 1.8 },
];
const LUGARES = [
    ["brasil", "BR", 3.5], ["brazil", "BR", 3.5], ["rio de janeiro", "BR", 2.8], ["sao paulo", "BR", 2.8],
    ["brasilia", "BR", 2.8], ["belo horizonte", "BR", 2.4], ["curitiba", "BR", 2.4], ["salvador", "BR", 2.0],
    ["recife", "BR", 2.0], ["fortaleza", "BR", 2.0], ["manaus", "BR", 2.4], ["porto alegre", "BR", 2.4],
    ["florianopolis", "BR", 2.2], ["campinas", "BR", 2.0], ["goiania", "BR", 2.0], ["belem", "BR", 2.0],
    ["argentina", "AR", 3.5], ["buenos aires", "AR", 2.8], ["cordoba", "AR", 1.8], ["rosario", "AR", 1.8],
    ["mendoza", "AR", 2.0], ["bariloche", "AR", 2.2],
    ["chile", "CL", 3.5], ["santiago", "CL", 2.2], ["valparaiso", "CL", 2.2], ["concepcion", "CL", 1.8],
    ["uruguai", "UY", 3.5], ["uruguay", "UY", 3.5], ["montevideu", "UY", 2.8], ["montevideo", "UY", 2.8],
    ["paraguai", "PY", 3.5], ["paraguay", "PY", 3.5], ["assuncao", "PY", 2.6], ["asuncion", "PY", 2.6],
    ["bolivia", "BO", 3.5], ["la paz", "BO", 2.4], ["sucre", "BO", 2.2], ["santa cruz", "BO", 1.6],
    ["peru", "PE", 3.5], ["lima", "PE", 2.0], ["cusco", "PE", 2.6], ["arequipa", "PE", 2.0],
    ["equador", "EC", 3.5], ["ecuador", "EC", 3.5], ["quito", "EC", 2.8], ["guayaquil", "EC", 2.2],
    ["colombia", "CO", 3.5], ["bogota", "CO", 2.8], ["medellin", "CO", 2.6], ["cali", "CO", 2.0],
    ["venezuela", "VE", 3.5], ["caracas", "VE", 2.6],
    ["mexico", "MX", 3.2], ["cidade do mexico", "MX", 2.6], ["guadalajara", "MX", 2.2], ["monterrey", "MX", 2.2],
    ["canada", "CA", 3.2], ["toronto", "CA", 2.4], ["vancouver", "CA", 2.4], ["montreal", "CA", 2.4],
    ["estados unidos", "US", 3.2], ["united states", "US", 3.2], ["new york", "US", 2.4], ["los angeles", "US", 2.2],
    ["chicago", "US", 2.0], ["miami", "US", 2.0], ["seattle", "US", 2.0], ["houston", "US", 1.8],
    ["portugal", "PT", 3.5], ["lisboa", "PT", 2.8], ["lisbon", "PT", 2.8], ["porto", "PT", 2.0], ["algarve", "PT", 2.2],
    ["espanha", "ES", 3.5], ["spain", "ES", 3.5], ["madrid", "ES", 2.4], ["barcelona", "ES", 2.4], ["sevilla", "ES", 2.2],
    ["valencia", "ES", 1.8], ["bilbao", "ES", 2.0], ["malaga", "ES", 2.0],
    ["franca", "FR", 3.5], ["france", "FR", 3.5], ["paris", "FR", 2.6], ["lyon", "FR", 2.2], ["marseille", "FR", 2.2],
    ["toulouse", "FR", 2.0], ["nice", "FR", 1.6], ["bordeaux", "FR", 2.0], ["lille", "FR", 1.8],
    ["alemanha", "DE", 3.5], ["germany", "DE", 3.5], ["berlin", "DE", 2.4], ["munich", "DE", 2.2], ["munchen", "DE", 2.2],
    ["hamburg", "DE", 2.2], ["frankfurt", "DE", 2.0], ["koln", "DE", 2.0], ["cologne", "DE", 2.0], ["stuttgart", "DE", 2.0],
    ["italia", "IT", 3.5], ["italy", "IT", 3.5], ["roma", "IT", 2.2], ["rome", "IT", 2.2], ["milao", "IT", 2.2],
    ["milano", "IT", 2.2], ["milan", "IT", 2.2], ["napoli", "IT", 2.0], ["naples", "IT", 2.0], ["venezia", "IT", 2.2],
    ["venice", "IT", 2.2], ["firenze", "IT", 2.2], ["florence", "IT", 2.2], ["torino", "IT", 2.0],
    ["holanda", "NL", 3.5], ["netherlands", "NL", 3.5], ["paises baixos", "NL", 3.2], ["amsterda", "NL", 2.6],
    ["amsterdam", "NL", 2.6], ["rotterdam", "NL", 2.2], ["utrecht", "NL", 2.0],
    ["belgica", "BE", 3.5], ["belgium", "BE", 3.5], ["bruxelas", "BE", 2.6], ["brussels", "BE", 2.6],
    ["antuerpia", "BE", 2.2], ["antwerpen", "BE", 2.2], ["gent", "BE", 1.8],
    ["suica", "CH", 3.5], ["switzerland", "CH", 3.5], ["zurique", "CH", 2.4], ["zurich", "CH", 2.4],
    ["genebra", "CH", 2.4], ["geneva", "CH", 2.4], ["basileia", "CH", 2.2], ["basel", "CH", 2.2], ["berna", "CH", 2.0],
    ["austria", "AT", 3.5], ["viena", "AT", 2.4], ["vienna", "AT", 2.4], ["salzburg", "AT", 2.2], ["innsbruck", "AT", 2.2],
    ["polonia", "PL", 3.5], ["poland", "PL", 3.5], ["varsovia", "PL", 2.4], ["warsaw", "PL", 2.4], ["warszawa", "PL", 2.4],
    ["cracovia", "PL", 2.4], ["krakow", "PL", 2.4],
    ["republica tcheca", "CZ", 3.5], ["czechia", "CZ", 3.5], ["tchequia", "CZ", 3.2], ["praga", "CZ", 2.4], ["prague", "CZ", 2.4], ["praha", "CZ", 2.4],
    ["eslovaquia", "SK", 3.5], ["slovakia", "SK", 3.5], ["bratislava", "SK", 2.6],
    ["hungria", "HU", 3.5], ["hungary", "HU", 3.5], ["budapeste", "HU", 2.6], ["budapest", "HU", 2.6],
    ["romenia", "RO", 3.5], ["romania", "RO", 3.5], ["bucareste", "RO", 2.6], ["bucharest", "RO", 2.6],
    ["bulgaria", "BG", 3.5], ["sofia", "BG", 2.0], ["grecia", "GR", 3.5], ["greece", "GR", 3.5], ["atenas", "GR", 2.4], ["athens", "GR", 2.4],
    ["croacia", "HR", 3.5], ["croatia", "HR", 3.5], ["zagreb", "HR", 2.4], ["split", "HR", 1.8], ["dubrovnik", "HR", 2.2],
    ["eslovenia", "SI", 3.5], ["slovenia", "SI", 3.5], ["liubliana", "SI", 2.4], ["ljubljana", "SI", 2.4],
    ["servia", "RS", 3.5], ["serbia", "RS", 3.5], ["belgrado", "RS", 2.4], ["belgrade", "RS", 2.4],
    ["turquia", "TR", 3.5], ["turkey", "TR", 3.5], ["turkiye", "TR", 3.5], ["istambul", "TR", 2.4], ["istanbul", "TR", 2.4], ["ancara", "TR", 2.4], ["ankara", "TR", 2.4],
    ["russia", "RU", 3.5], ["moscou", "RU", 2.4], ["moscow", "RU", 2.4], ["moscovo", "RU", 2.4], ["sao petersburgo", "RU", 2.4],
    ["ucrania", "UA", 3.5], ["ukraine", "UA", 3.5], ["kyiv", "UA", 2.4], ["kiev", "UA", 2.4], ["lviv", "UA", 2.2],
    ["belarus", "BY", 3.5], ["minsk", "BY", 2.4], ["moldavia", "MD", 3.5], ["moldova", "MD", 3.5],
    ["lituania", "LT", 3.5], ["lithuania", "LT", 3.5], ["vilnius", "LT", 2.4], ["letonia", "LV", 3.5], ["latvia", "LV", 3.5], ["riga", "LV", 2.2],
    ["estonia", "EE", 3.5], ["tallinn", "EE", 2.2], ["finlandia", "FI", 3.5], ["finland", "FI", 3.5], ["helsinque", "FI", 2.4], ["helsinki", "FI", 2.4],
    ["suecia", "SE", 3.5], ["sweden", "SE", 3.5], ["estocolmo", "SE", 2.4], ["stockholm", "SE", 2.4], ["gotemburgo", "SE", 2.0], ["gothenburg", "SE", 2.0],
    ["noruega", "NO", 3.5], ["norway", "NO", 3.5], ["oslo", "NO", 2.2], ["bergen", "NO", 2.2],
    ["dinamarca", "DK", 3.5], ["denmark", "DK", 3.5], ["copenhague", "DK", 2.4], ["copenhagen", "DK", 2.4],
    ["islandia", "IS", 3.5], ["iceland", "IS", 3.5], ["reykjavik", "IS", 2.4],
    ["japao", "JP", 3.5], ["japan", "JP", 3.5], ["toquio", "JP", 2.4], ["tokyo", "JP", 2.4], ["osaka", "JP", 2.2], ["kyoto", "JP", 2.2],
    ["coreia do sul", "KR", 3.5], ["south korea", "KR", 3.5], ["seul", "KR", 2.4], ["seoul", "KR", 2.4], ["busan", "KR", 2.0],
    ["china", "CN", 3.0], ["pequim", "CN", 2.2], ["beijing", "CN", 2.2], ["xangai", "CN", 2.2], ["shanghai", "CN", 2.2],
    ["taiwan", "TW", 3.5], ["taipei", "TW", 2.2], ["hong kong", "HK", 3.2],
    ["tailandia", "TH", 3.5], ["thailand", "TH", 3.5], ["bangkok", "TH", 2.4], ["vietna", "VN", 3.5], ["vietnam", "VN", 3.5], ["hanoi", "VN", 2.2],
    ["indonesia", "ID", 3.5], ["jacarta", "ID", 2.4], ["jakarta", "ID", 2.4], ["bali", "ID", 2.4],
    ["malasia", "MY", 3.5], ["malaysia", "MY", 3.5], ["kuala lumpur", "MY", 2.4], ["singapura", "SG", 3.5], ["singapore", "SG", 3.5],
    ["filipinas", "PH", 3.5], ["philippines", "PH", 3.5], ["manila", "PH", 2.2],
    ["india", "IN", 3.2], ["mumbai", "IN", 2.2], ["nova deli", "IN", 2.4], ["new delhi", "IN", 2.4], ["bangalore", "IN", 2.2],
    ["paquistao", "PK", 3.5], ["pakistan", "PK", 3.5], ["bangladesh", "BD", 3.5], ["nepal", "NP", 3.5], ["sri lanka", "LK", 3.5],
    ["australia", "AU", 3.5], ["sydney", "AU", 2.4], ["melbourne", "AU", 2.4], ["brisbane", "AU", 2.2], ["perth", "AU", 2.0],
    ["nova zelandia", "NZ", 3.5], ["new zealand", "NZ", 3.5], ["auckland", "NZ", 2.4], ["wellington", "NZ", 2.2],
    ["africa do sul", "ZA", 3.5], ["south africa", "ZA", 3.5], ["cidade do cabo", "ZA", 2.4], ["cape town", "ZA", 2.4], ["joanesburgo", "ZA", 2.2], ["johannesburg", "ZA", 2.2],
    ["egito", "EG", 3.5], ["egypt", "EG", 3.5], ["cairo", "EG", 2.4], ["marrocos", "MA", 3.5], ["morocco", "MA", 3.5], ["marrakech", "MA", 2.2], ["casablanca", "MA", 2.2],
    ["tunisia", "TN", 3.5], ["tunis", "TN", 2.0], ["nigeria", "NG", 3.5], ["lagos", "NG", 2.0], ["quenia", "KE", 3.5], ["kenya", "KE", 3.5], ["nairobi", "KE", 2.2],
    ["israel", "IL", 3.5], ["jerusalem", "IL", 2.2], ["tel aviv", "IL", 2.4], ["jordania", "JO", 3.5], ["jordan", "JO", 3.5], ["libano", "LB", 3.5], ["lebanon", "LB", 3.5],
    ["arabia saudita", "SA", 3.5], ["saudi arabia", "SA", 3.5], ["emirados arabes", "AE", 3.5], ["dubai", "AE", 2.4], ["abu dhabi", "AE", 2.4],
    ["catar", "QA", 3.0], ["kuwait", "KW", 3.2], ["iraque", "IQ", 3.5], ["iraq", "IQ", 3.5], ["ira", "IR", 2.8],
    ["georgia", "GE", 2.4], ["armenia", "AM", 3.5], ["azerbaijao", "AZ", 3.5], ["cazaquistao", "KZ", 3.5], ["kazakhstan", "KZ", 3.5],
    ["uzbequistao", "UZ", 3.5], ["mongolia", "MN", 3.5], ["chipre", "CY", 3.2], ["malta", "MT", 3.2],
];
const SCRIPT_PAISES = [
    {
        nome: "cirilico",
        re: /[\u0400-\u04FF]/g,
        minimo: 4,
        paises: [["RU", 0.55], ["UA", 0.35], ["BY", 0.25], ["BG", 0.25], ["RS", 0.25], ["KZ", 0.25], ["MK", 0.2], ["MN", 0.2]],
    },
    {
        nome: "japones",
        re: /[\u3040-\u30FF\u4E00-\u9FFF]/g,
        minimo: 2,
        paises: [["JP", 1]],
    },
    {
        nome: "coreano",
        re: /[\uAC00-\uD7AF\u1100-\u11FF]/g,
        minimo: 2,
        paises: [["KR", 1]],
    },
    { nome: "tailandes", re: /[\u0E00-\u0E7F]/g, minimo: 3, paises: [["TH", 1]] },
    { nome: "grego", re: /[\u0370-\u03FF]/g, minimo: 3, paises: [["GR", 0.85], ["CY", 0.35]] },
    { nome: "hebraico", re: /[\u0590-\u05FF]/g, minimo: 3, paises: [["IL", 1]] },
    {
        nome: "arabe",
        re: /[\u0600-\u06FF]/g,
        minimo: 3,
        paises: [["SA", 0.4], ["AE", 0.35], ["EG", 0.35], ["JO", 0.3], ["MA", 0.3], ["DZ", 0.3], ["TN", 0.3], ["IQ", 0.3], ["LB", 0.25]],
    },
    { nome: "devanagari", re: /[\u0900-\u097F]/g, minimo: 3, paises: [["IN", 0.7], ["NP", 0.45]] },
    { nome: "georgiano", re: /[\u10A0-\u10FF]/g, minimo: 2, paises: [["GE", 1]] },
    { nome: "armeno", re: /[\u0530-\u058F]/g, minimo: 2, paises: [["AM", 1]] },
    { nome: "bengali", re: /[\u0980-\u09FF]/g, minimo: 3, paises: [["BD", 0.8], ["IN", 0.35]] },
];
function contemPalavra(textoNorm, palavra) {
    if (palavra.includes(" "))
        return textoNorm.includes(palavra);
    const alvo = palavra.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const i = textoNorm.indexOf(alvo);
    if (i < 0)
        return false;
    const antes = i === 0 ? "" : textoNorm[i - 1] ?? "";
    const depois = textoNorm[i + alvo.length] ?? "";
    const alfa = (c) => c !== "" && /[a-z0-9]/.test(c);
    return !alfa(antes) && !alfa(depois);
}
function normalizarLugar(s) {
    return s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}
const LUGARES_NORM = LUGARES.map(([n, p, w]) => [
    normalizarLugar(n),
    p,
    w,
]);
function sanitizarTextoPistas(texto) {
    if (typeof texto !== "string")
        return "";
    return texto
        .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, " ")
        .replace(/[\uE000-\uF8FF]/g, " ")
        .replace(/[\u{F0000}-\u{FFFFD}]/gu, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, PISTAS_TEXTO_MAX);
}
/**
 * Analisa pistas textuais e devolve candidatos de pais ranqueados.
 * Nunca lanca: entrada invalida vira resultado vazio.
 */
export function analisarPistas(entrada) {
    const texto = sanitizarTextoPistas(entrada);
    const vazio = {
        texto,
        candidatos: [],
        idiomas: [],
        tlds: [],
        telefones: [],
        placas: [],
        evidencias: [],
        lat: null,
        lng: null,
    };
    if (texto.length < 2)
        return vazio;
    // Texto so com escrita nao latina (cirilico, japones, etc.) normaliza para
    // vazio; os detectores de script continuam rodando sobre o texto original.
    const norm = normalizarPistas(texto);
    const acumulado = new Map();
    const evidencias = [];
    const somar = (pais, peso, tipo, motivo, trecho) => {
        if (!MAPA_PAISES.has(pais) || !(peso > 0))
            return;
        let acc = acumulado.get(pais);
        if (!acc) {
            acc = { peso: 0, motivos: new Set() };
            acumulado.set(pais, acc);
        }
        acc.peso += peso;
        acc.motivos.add(motivo);
        if (evidencias.length < 60)
            evidencias.push({ tipo, pais, peso: Math.round(peso * 100) / 100, motivo, trecho });
    };
    // 1. Idiomas (palavras distintas por idioma).
    const idiomas = [];
    for (const lex of IDIOMAS) {
        const achadas = [];
        for (const p of lex.palavras) {
            if (achadas.includes(p))
                continue;
            if (contemPalavra(norm, p))
                achadas.push(p);
        }
        if (achadas.length === 0)
            continue;
        const pontos = Math.round((0.7 + 0.45 * (achadas.length - 1)) * 10) / 10;
        const fator = Math.min(2.6, pontos);
        idiomas.push({ idioma: lex.idioma, pontos: Math.round(fator * 10) / 10 });
        for (const [pais, rel] of lex.paises) {
            somar(pais, fator * rel, "idioma", `idioma ${lex.idioma}: ${achadas.slice(0, 3).join(", ")}`, achadas[0] ?? "");
        }
    }
    idiomas.sort((a, b) => b.pontos - a.pontos);
    // 2. Scripts nao latinos.
    for (const sp of SCRIPT_PAISES) {
        const chars = texto.match(sp.re);
        if (chars === null || chars.length < sp.minimo)
            continue;
        const fator = Math.min(1.8, 0.55 + 0.06 * chars.length);
        for (const [pais, rel] of sp.paises) {
            somar(pais, fator * rel, "script", `escrita ${sp.nome} (${chars.length} caracteres)`, sp.nome);
        }
    }
    // 3. TLDs (dominios com ponto no texto).
    const tlds = [];
    const reTld = /\b(?:www\.)?[a-z0-9][a-z0-9-]{0,30}\.([a-z]{2})\b/g;
    let mt;
    while ((mt = reTld.exec(norm)) !== null) {
        const tld = mt[1] ?? "";
        const pais = TLD_PAIS[tld];
        if (pais === undefined)
            continue;
        const trecho = mt[0];
        // `.co` e ccTLD da Colombia, mas e usado como dominio generico
        // (startups, encurtadores). So pontua quando e `.com.co`.
        if (tld === "co" && !/com\.co$/i.test(trecho))
            continue;
        if (!tlds.includes(tld))
            tlds.push(tld);
        // Dominios baratos/comuns (.io, .me, .tv) nao entram porque nao estao no mapa.
        somar(pais, 3.0, "tld", `dominio .${tld}`, trecho);
    }
    // 4. Telefones internacionais.
    const telefones = [];
    const reTel = /(?:\+|00)\s?([0-9]{1,3})(?![0-9])/g;
    while ((mt = reTel.exec(texto)) !== null) {
        const digitos = mt[1] ?? "";
        let codigo = "";
        for (const c of CODIGOS_TELEFONE) {
            if (digitos === c || digitos.startsWith(c)) {
                codigo = c;
                break;
            }
        }
        if (codigo === "")
            continue;
        const pais = TELEFONE_PAIS[codigo];
        if (pais === undefined)
            continue;
        // +1 e +7 sao compartilhados: peso menor.
        const peso = codigo === "1" || codigo === "7" ? 2.0 : 2.8;
        const trecho = mt[0];
        if (!telefones.includes(`+${codigo}`))
            telefones.push(`+${codigo}`);
        if ((pais === "US" || pais === "RU") && (codigo === "1" || codigo === "7")) {
            // +1: EUA ou Canada; +7: Russia ou Cazaquistao
            const alternativo = codigo === "1" ? "CA" : "KZ";
            somar(pais, peso * 0.7, "telefone", `codigo +${codigo}`, trecho);
            somar(alternativo, peso * 0.3, "telefone", `codigo +${codigo}`, trecho);
        }
        else {
            somar(pais, peso, "telefone", `codigo +${codigo}`, trecho);
        }
    }
    // 5. Moedas.
    for (const [re, pais, rotulo] of MOEDA_PAIS) {
        const m = texto.match(re);
        if (m === null)
            continue;
        // ARS/CLP/COP/PEN/UYU/GS sao ambiguos: peso baixo.
        const peso = rotulo === "ARS" ? 1.4 : 2.2;
        somar(pais, peso, "moeda", `moeda ${rotulo}`, m[0]);
        if (rotulo === "ARS") {
            for (const alt of ["CL", "CO", "PE", "UY"])
                somar(alt, 0.6, "moeda", `moeda ${rotulo}`, m[0]);
        }
    }
    // 6. Placas (texto em maiusculas preservado no original).
    const placas = [];
    const originalMaiusulo = texto.slice(0, PISTAS_TEXTO_MAX);
    for (const pp of PLACAS) {
        const m = originalMaiusulo.match(pp.re);
        if (m === null)
            continue;
        const trecho = m[0];
        if (!placas.includes(trecho))
            placas.push(trecho);
        somar(pp.pais, pp.peso, "placa", pp.rotulo, trecho);
    }
    // 7. Nomes de paises/cidades.
    for (const [lugar, pais, peso] of LUGARES_NORM) {
        if (!contemPalavra(norm, lugar))
            continue;
        somar(pais, peso, "nome", `nome "${lugar}"`, lugar);
    }
    // Agregacao e confianca.
    const ordenados = [...acumulado.entries()].sort((a, b) => b[1].peso - a[1].peso || a[0].localeCompare(b[0]));
    const topPeso = ordenados[0]?.[1].peso ?? 0;
    const candidatos = [];
    for (const [pais, acc] of ordenados.slice(0, 5)) {
        const info = MAPA_PAISES.get(pais);
        if (!info)
            continue;
        const confianca = Math.round(Math.min(0.95, acc.peso / (acc.peso + 2.6)) * 100) / 100;
        candidatos.push({
            pais,
            nome: info.nome,
            peso: Math.round(acc.peso * 100) / 100,
            confianca,
            motivos: [...acc.motivos].slice(0, 8),
            lat: info.lat,
            lng: info.lng,
        });
    }
    const top = candidatos[0];
    return {
        texto,
        candidatos,
        idiomas,
        tlds,
        telefones,
        placas,
        evidencias,
        lat: top ? top.lat : null,
        lng: top ? top.lng : null,
    };
}
/** Resumo curto (uma linha) dos candidatos para HUD/log. */
export function resumoPistas(r) {
    if (r.candidatos.length === 0)
        return "";
    return r.candidatos
        .slice(0, 3)
        .map((c) => `${c.pais} ${Math.round(c.confianca * 100)}%`)
        .join(" · ");
}
/** Sanitiza um resultado vindo de fora (host/API) para o estado do Core. */
export function sanitizarResultadoPistas(bruto) {
    if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto))
        return null;
    const o = bruto;
    if (typeof o.texto !== "string")
        return null;
    return analisarPistas(o.texto);
}
