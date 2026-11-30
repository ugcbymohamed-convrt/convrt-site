/* ONE TITLE PER CLIP, in four languages, for the Graspo videos (the case-study gallery, the /scale previews and the Arabic portfolio entries of the same clips).

   WHY A SEPARATE FILE. The same Stream clip appears in several places (the Graspo gallery, the Arabic Organic page, the Arabic homepage panel, the /scale previews). Before 30 Nov 2026 each place named it
   differently ("Millions of views, 1/4", "فيديو عضوي لشركة Graspo (4)", "Play Graspo 2 creative preview"). Here a clip has one title, keyed by its Stream id, and every place reads it.

   HOW A TITLE IS WRITTEN (owner brief, 30 Nov 2026: "name the printing process, book detail, interview topic or activity when you can verify it"). Each title was written after watching frames of the
   clip and reading its on-screen Arabic headlines, and states only what is on screen: the process shown, the object, or the topic the headline raises. NEVER a guest's name (a few clips show one in a caption: it is
   not repeated), never a result or a number that is not on screen, never a typed currency amount. A title is a short noun phrase a visitor can use to pick a clip: it is the play button's accessible name
   ("Play video: <title>") and the player's label; it is not shown as visible text, so the cards keep their layout.
   Verification limits: the Arabic captions were read from video frames (not from a transcript), so the owner may want a native reader to confirm the ones listed in docs/image-alt-text.md under "Owner review".

   To add a clip: add its Stream id with all four languages (tests/media-titles.test.mjs fails if one is missing). To title a duplicate upload of the same clip (the /scale MP4s are separate uploads of
   gallery clips), add it to MEDIA_TITLE_ALIASES. */

import { currentLocale } from '../i18n/locale.js'

const NB = ' ' // French: a non-breaking space before : ? !

export const MEDIA_TITLES = {
  // ── Graspo gallery: Millions of views ──
  c1379ace38f2fa19ef2a45de1bb5d4b1: { // million-1 (hand-held printed book, red circle on a detail; headline: "a big company making a blunder like this?")
    en: 'Spotting a Mistake in a Printed Book',
    es: 'Un error señalado en un libro impreso',
    fr: 'Une erreur repérée dans un livre imprimé',
    ar: 'رصد خطأ في كتاب مطبوع',
  },
  eb83d57a116122332c6f537096a5d602: { // million-2 (presenter in front of a digital press: "the machine behind me", printing and folding, water-based eco-friendly ink)
    en: 'Tour of the Digital Press: Printing, Folding and Water-Based Ink',
    es: 'Recorrido por la máquina digital: impresión, plegado y tinta al agua',
    fr: `Visite de la machine numérique${NB}: impression, pliage et encre à l’eau`,
    ar: 'جولة على الماكينة الرقمية: الطباعة والطي والحبر المائي',
  },
  '3616606e3ca6d1a85c8a57d7cc2f656f': { // million-3 (poster headline "an important part" over a black machine part; the clip goes on to an animation of an ink droplet landing on paper)
    en: 'A Key Part of the Digital Press and Its Ink Droplets',
    es: 'Una pieza clave de la máquina digital y sus gotas de tinta',
    fr: 'Une pièce clé de la machine numérique et ses gouttes d’encre',
    ar: 'قطعة مهمة في الماكينة الرقمية وقطرات الحبر',
  },
  f01e72af6f9f858081e9fbbb0bb48c95: { // million-4 (print floor, then a printed book opened; headline: "all books are the same, there is no difference")
    en: 'Are All Books the Same? A Closer Look at a Printed Book',
    es: '¿Todos los libros son iguales? Un vistazo a un libro impreso',
    fr: `Tous les livres se ressemblent${NB}? Un regard sur un livre imprimé`,
    ar: 'هل كل الكتب متشابهة؟ نظرة على كتاب مطبوع',
  },

  // ── Graspo gallery: Print quality & expertise ──
  '59bb32c64f11bd2390bf5630c0deeab6': { // quality-1 (poster headline "20+ binding types"; press operator, then the spine of a bound book)
    en: 'More Than 20 Types of Book Binding',
    es: 'Más de 20 tipos de encuadernación de libros',
    fr: 'Plus de 20 types de reliure de livres',
    ar: 'أكثر من 20 نوعًا من تجليد الكتب',
  },
  '126b9975b450540f6d1371e360e96559': { // quality-2 (blue ink on the press rollers, then a presenter holding a black hardcover among stacks of them)
    en: 'Blue Ink on the Press Rollers and Black Hardcover Books',
    es: 'Tinta azul en los rodillos de la máquina y libros de tapa dura negros',
    fr: 'Encre bleue sur les rouleaux de la machine et livres cartonnés noirs',
    ar: 'حبر أزرق على أسطوانات الطباعة وكتب بغلاف أسود',
  },
  '093e5bb1871d8d21542d585cdbcc7e26': { // quality-3 (worker with a sheet at the press, then book pages; headline: "99% of people could not notice this mistake")
    en: 'A Printing Mistake 99% of People Would Not Notice',
    es: 'Un error de impresión que el 99 % de la gente no nota',
    fr: `Une erreur d’impression que 99${NB}% des gens ne remarquent pas`,
    ar: 'خطأ طباعي لا يلاحظه 99% من الناس',
  },
  '7d230b42c094e22b89bb14a8fe73cec1': { // quality-4 (presenter in front of the press; headline: "you print a million pages a day? Are you crazy?")
    en: 'A Million Pages a Day? Inside the Press',
    es: '¿Un millón de páginas al día? Dentro de la máquina de impresión',
    fr: `Un million de pages par jour${NB}? Dans la machine d’impression`,
    ar: 'مليون صفحة في اليوم؟ داخل ماكينة الطباعة',
  },

  // ── Graspo gallery: Meet the team ──
  '8e83acc62f6fc87c416aa9b040cffdad': { // team-1 (poster headline "is it worth it?"; walking through the print floor with a man in a green hoodie; headlines: "investment?", "cleaning")
    en: 'Is It Worth It? Investment and Cleaning on the Print Floor',
    es: '¿Merece la pena? Inversión y limpieza en la planta de impresión',
    fr: `Ça vaut le coup${NB}? Investissement et nettoyage dans l’atelier d’impression`,
    ar: 'هل يستحق؟ الاستثمار والتنظيف في قاعة الطباعة',
  },
  b840cec099c34fdbe4f9adb1e8c89a3b: { // team-2 (poster headline "printing is dead"; two men outside the plant)
    en: '“Printing Is Dead”? A Conversation Outside the Plant',
    es: '«¿La impresión ha muerto?» Una conversación a las puertas de la planta',
    fr: `« L’imprimerie est morte${NB}» ? Une conversation devant l’usine`,
    ar: '«الطباعة ماتت»؟ حديث خارج المصنع',
  },
  '6b8d2b115ddf32eb4431e601bdf74755': { // team-3 (same two men; headlines: "countries", container-port footage)
    en: 'Conversation on Shipping to Other Countries',
    es: 'Conversación sobre envíos a otros países',
    fr: 'Conversation sur les expéditions vers d’autres pays',
    ar: 'حديث عن الشحن إلى دول أخرى',
  },
  '058a9e8009f438b52fb066323b81b39e': { // team-4 (opens on a book-fair banner, then two men outside the plant; headlines about quality). The word "Sharjah" is kept out of this title on purpose: this clip is an Arabic portfolio entry (ar-organic-3) and tests/arabic.test.mjs keeps the portfolio free of place names.
    en: 'Book Quality, From the Print Plant to a Book Fair',
    es: 'La calidad de los libros, de la planta de impresión a una feria del libro',
    fr: 'La qualité des livres, de l’usine d’impression à un salon du livre',
    ar: 'جودة الكتب من المطبعة إلى معرض للكتاب',
  },
  e9445b307226d79d626b2eb295811262: { // team-5 (poster headline "three words"; interview at an office table; headlines: "can you describe…", "a hard question")
    en: 'Office Interview: Describe It in Three Words',
    es: 'Entrevista en la oficina: descríbelo en tres palabras',
    fr: `Entretien au bureau${NB}: le décrire en trois mots`,
    ar: 'مقابلة في المكتب: صِف بثلاث كلمات',
  },
  '194ffba432188b73f1fa1ed8029e1e48': { // team-6 (same interview, "CEO" label; headlines: "excellent quality", "across Europe")
    en: 'Interview With the CEO: Quality and Reach Across Europe',
    es: 'Entrevista con el director ejecutivo: calidad y presencia en toda Europa',
    fr: `Entretien avec le directeur général${NB}: qualité et présence dans toute l’Europe`,
    ar: 'مقابلة مع المدير التنفيذي: الجودة والانتشار في أنحاء أوروبا',
  },

  // ── Graspo gallery: Sharjah Book Fair interviews ──
  d25bb9473811d606336ca112cf98102f: { // sharjah-1 (a man in a white kandura at a book stand; a red novel is shown; headline: "paper quality")
    en: 'Sharjah Book Fair: A Novel and Paper Quality',
    es: 'Feria del Libro de Sharjah: una novela y la calidad del papel',
    fr: `Salon du livre de Sharjah${NB}: un roman et la qualité du papier`,
    ar: 'معرض الشارقة للكتاب: رواية وجودة الورق',
  },
  e621f50bdc320bb4cf9d06b9e414b338: { // sharjah-2 (a woman captioned "Emirati writer"; headline: "psychological horror literature")
    en: 'Sharjah Book Fair: An Emirati Writer on Psychological Horror',
    es: 'Feria del Libro de Sharjah: una escritora emiratí habla del terror psicológico',
    fr: `Salon du livre de Sharjah${NB}: une autrice émiratie parle d’horreur psychologique`,
    ar: 'معرض الشارقة للكتاب: كاتبة إماراتية عن أدب الرعب النفسي',
  },
  bd12dc3a39a4a109f609552da5c358e5: { // sharjah-3 (a man in a white kandura; headline: "what most distinguishes the book?", "this is our printing house")
    en: 'Sharjah Book Fair: What Makes a Book Stand Out?',
    es: 'Feria del Libro de Sharjah: ¿qué hace destacar a un libro?',
    fr: `Salon du livre de Sharjah${NB}: qu’est-ce qui distingue un livre${NB}?`,
    ar: 'معرض الشارقة للكتاب: ما الذي يميز الكتاب؟',
  },
  c65373f14d151cfabf72e13fa220cb89: { // sharjah-4 (a woman shows large illustrated books; headlines: "from the content", "the book is well made")
    en: 'Sharjah Book Fair: A Visitor on a Book’s Content and Build',
    es: 'Feria del Libro de Sharjah: una visitante habla del contenido y la hechura de un libro',
    fr: `Salon du livre de Sharjah${NB}: une visiteuse parle du contenu et de la fabrication d’un livre`,
    ar: 'معرض الشارقة للكتاب: زائرة تتحدث عن مضمون الكتاب وصناعته',
  },

  // ── Not in the gallery: the CTP clip (the Arabic homepage panel and the /scale preview) ──
  '15dd5505109f6821ccdcb13fc3cdc1fd': { // on-screen title card "CTP Computer to Plate" over a plate-setter, then ink on press rollers
    en: 'CTP (Computer to Plate), Explained at the Press',
    es: 'CTP (Computer to Plate), explicado junto a la máquina',
    fr: 'CTP (Computer to Plate), expliqué devant la machine',
    ar: 'تقنية CTP (من الحاسوب إلى اللوح) في المطبعة',
  },
}

/* Separate uploads of a clip already titled above (the /scale previews are web-sized MP4 uploads of the same footage; matched on the first frame and the on-screen text). */
export const MEDIA_TITLE_ALIASES = {
  c51fc81e13f188ae8497ab2b3f4723ec: '15dd5505109f6821ccdcb13fc3cdc1fd', // /scale "graspo-1" = the CTP clip
  dd1434e663a4b2e53a5510e161f23d8e: '3616606e3ca6d1a85c8a57d7cc2f656f', // /scale "graspo-2" = gallery million-3 (digital press, ink droplet)
  e5bf6b68ff43007124e8dfc817c4c985: 'c1379ace38f2fa19ef2a45de1bb5d4b1', // /scale "graspo-3" = gallery million-1 (mistake in a printed book)
}

/* The title of a Stream clip in a language (default: the page's language); the English title when a language has none; '' for an unknown clip. */
export function mediaTitle(streamId, locale = currentLocale()) {
  const t = MEDIA_TITLES[MEDIA_TITLE_ALIASES[streamId] ?? streamId]
  return t ? (t[locale] ?? t.en) : ''
}
