/* ARABIC PAGE-LEVEL SEO: title, description and social copy per translated page, keyed by the ENGLISH base path. Same role as src/i18n/es/seo.js.
   ONE Arabic website serves the UAE and Saudi Arabia (hreflang "ar", never ar-AE / ar-SA; no country pages). Prices come from the business data, never retyped.

   Keyword → page decisions (docs/multilingual-arabic.md; research: owner's UAE + Saudi Arabic Keyword Planner exports). Volumes are rounded, directional Google estimates, never summed:
     /ar/                       umbrella: إنتاج فيديوهات إعلانية، محتوى للسوشيال ميديا، فيديوهات Spokesperson، إعلانات فيديو للعلامات التجارية
     /ar/ugc-video-agency       وكالة UGC · إنتاج فيديوهات UGC · تصوير فيديوهات UGC · صناعة محتوى UGC · إعلانات UGC
     /ar/pricing                أسعار فيديوهات UGC · حقوق الاستخدام
   The Saudi "تصميم اعلانات سناب شات" query (500, ambiguous intent: design / video / media buying) is NOT a target: CONVRT does not manage ad accounts.

   Titles ~60 characters, descriptions ~150: natural Gulf-friendly Modern Standard Arabic, no performance guarantee, no office claim. */

import { SPRINT, USAGE_RIGHTS } from '../../seo/businessKnowledge.js'
import { priceOf, formatPrice } from '../pricing.js'

/* Arabic share image. The default OG image (public/og/convrt-og.png) has ENGLISH text burned into it; Arabic pages reuse it until public/og/convrt-og-ar.png (1200x630 PNG) exists.
   Set AR_OG_IMAGE_READY to true then: every Arabic page switches by itself (tests/i18n.test.mjs checks the file). */
export const AR_OG_IMAGE_READY = false
export const AR_OG_IMAGE_PATH = '/og/convrt-og-ar.png'

export const AR_OG_IMAGE_ALT = 'CONVRT Studio: فيديوهات إعلانية مصمّمة لجذب الانتباه. إعلانات UGC وفيديوهات Spokesperson ومحتوى للسوشيال ميديا وفيديوهات شرح المنتجات.'

export const AR_SEO = {
  '/press': {
    title: 'معلومات الشركة والصحافة | CONVRT Studio',
    description:
      'الاسم الرسمي والموقع والخدمات واللغات والمؤسس والحسابات الموثّقة لـ CONVRT Studio، استوديو إبداعي لإنتاج الفيديو يديره مؤسسه.',
  },
  '/about': {
    title: 'عن CONVRT Studio | استوديو إبداعي لإنتاج الفيديوهات',
    description:
      'CONVRT Studio استوديو إبداعي يجمع بين الاستراتيجية وصناع المحتوى والإنتاج الاحترافي لصناعة فيديوهات تجذب الانتباه وتخدم نتائج العلامات التجارية.',
  },
  '/contact': {
    title: 'تواصل معنا | لنتحدث عن مشروعك | CONVRT Studio',
    description:
      'أخبرنا عن مشروعك: فيديوهات UGC وSpokesperson أو المحتوى العضوي أو شراكة إبداعية على المدى الطويل. أرسل طلبك أو راسلنا عبر البريد الإلكتروني.',
  },
  '/privacy': {
    title: 'سياسة الخصوصية | CONVRT Studio',
    description:
      'كيف تجمع CONVRT Studio البيانات الشخصية على convrt.studio وتستخدمها وتحميها، وكيف يمكنك التحكم في ملفات تعريف الارتباط وبياناتك.',
  },
  '/terms': {
    title: 'الشروط والأحكام | CONVRT Studio',
    description:
      'شروط استخدام موقع CONVRT Studio وعروضه المجانية، وكيفية الاتفاق على الخدمات المدفوعة. للشركات.',
  },
  '/legal-notice': {
    title: 'الإشعار القانوني | CONVRT Studio',
    description:
      'من يشغّل موقع convrt.studio: الجهة المشغّلة ورقم التعريف الضريبي والعنوان البريدي وبيانات الاتصال التي يتطلبها القانون الإسباني، وكيفية استخدام الموقع.',
  },
  '/': {
    title: 'إنتاج إعلانات فيديو وUGC للعلامات التجارية | CONVRT Studio',
    description:
      'نحن في CONVRT Studio ننتج فيديوهات إعلانية ومحتوى UGC وفيديوهات للتطبيقات والسوشيال ميديا، باستراتيجية إبداعية تساعد العلامات التجارية على النمو.',
    ogTitle: 'CONVRT Studio: فيديوهات إعلانية مصمّمة لجذب الانتباه',
    ogDescription: 'إعلانات UGC، وفيديوهات Spokesperson، ومحتوى للسوشيال ميديا، واستراتيجية إبداعية لعلامتك التجارية.',
  },
  '/ugc-video-agency': {
    title: 'وكالة UGC | إنتاج فيديوهات UGC للإعلانات | CONVRT Studio',
    description: `إنتاج فيديوهات UGC للإعلانات مع صناع محتوى حقيقيين، من الفكرة حتى التسليم. باقات تبدأ من ${formatPrice('ar', priceOf('ar', SPRINT.monthly))} شهريًا (USD)، مع ${USAGE_RIGHTS.includedMonths} أشهر من حقوق الاستخدام عالميًا.`,
    ogTitle: 'CONVRT Studio: إنتاج فيديوهات UGC لإعلانات علامتك التجارية',
    ogDescription: 'إعلانات UGC بمشاركة صناع محتوى حقيقيين، مع أسعار وحقوق استخدام واضحة.',
  },
  '/spokesperson-video-production': {
    title: 'إنتاج فيديوهات إعلانية بمقدّم يتحدث العربية | CONVRT Studio',
    description: 'فيديوهات Spokesperson بمقدّمين حقيقيين للإعلانات والعروض التوضيحية ورسائل العلامة، من النص حتى التسليم، مع نماذج بالعربية وحقوق استخدام واضحة.',
    ogTitle: 'CONVRT Studio: فيديوهات Spokesperson لعلامتك التجارية',
    ogDescription: 'فيديو إعلاني بمقدّم حقيقي يشرح عرضك ويبني الثقة، من الفكرة حتى التسليم.',
  },
  '/social-media-video-production': {
    title: 'إنتاج فيديوهات قصيرة للسوشيال ميديا | CONVRT Studio',
    description: 'إنتاج فيديوهات للسوشيال ميديا ومحتوى عضوي قصير بانتظام: تخطيط وتصوير ومونتاج وتسليم. نماذج حقيقية من عملنا مع Graspo، وباقتا Organic Light وOrganic Growth.',
    ogTitle: 'CONVRT Studio: فيديوهات للسوشيال ميديا تجذب الانتباه',
    ogDescription: 'محتوى عضوي قصير يُخطَّط ويُنتَج ويُسلَّم بانتظام، مع أمثلة حقيقية من عمل CONVRT Studio.',
  },
  '/saas-video-production': {
    title: 'إنتاج فيديوهات تعريفية للتطبيقات وبرامج SaaS | CONVRT Studio',
    description: 'إنتاج فيديوهات شرح وعروض توضيحية لبرامج SaaS والتطبيقات: فيديوهات الشرح المتحرك وعروض المنتج وجولات داخل التطبيق وإعلانات فيديو، بنطاق مخصص لكل مشروع.',
    ogTitle: 'CONVRT Studio: فيديوهات برامج SaaS أو التطبيقات',
    ogDescription: 'فيديوهات توضيحية وعروض منتج تجعل برنامجك أو تطبيقك أسهل فهمًا، من الموجز حتى التسليم.',
  },
  '/case-studies/graspo': {
    title: 'دراسة حالة Graspo: محتوى عضوي بالعربية | CONVRT Studio',
    description: 'كيف بنت CONVRT Studio حضورًا عضويًا عربيًا لشركة Graspo للطباعة على السوشيال ميديا: 10.7 مليون مشاهدة عضوية على فيسبوك وإنستغرام من يناير إلى يونيو 2026.',
    ogTitle: 'Graspo × CONVRT Studio: من خبرة الطباعة إلى 10.7 مليون مشاهدة عضوية',
    ogDescription: 'دراسة حالة عن إنتاج المحتوى العضوي لشركة Graspo، مع أمثلة الفيديو وأرقام المشاهدات الموثّقة.',
  },
  '/case-studies/elyon': {
    title: 'دراسة حالة إيليون دبي: إعلانات عطور فاخرة | CONVRT Studio',
    description: 'كيف طورت CONVRT Studio نظامًا مستمرًا لإنتاج إعلانات إيليون دبي: أكثر من 160 فيديو ونسخة إعلانية، وإعلان واحد بعائد 5.28x على الإنفاق وفق العميل.',
    ogTitle: 'إيليون دبي × CONVRT Studio: من إطلاق علامة عطور فاخرة إلى إعلانات تحقق مبيعات',
    ogDescription: 'فيديوهات صناع المحتوى ومقابلات في الشارع وكونسيبتات إعلانية تركز على الأداء، مع التصوير في مواقع ومدن مختلفة.',
  },
  '/pricing': {
    title: 'أسعار فيديوهات UGC وباقات الإنتاج الإعلاني | CONVRT Studio',
    description:
      'باقات CONVRT Studio لإنتاج فيديوهات UGC والمحتوى الإعلاني والسوشيال ميديا: أسعار واضحة بالدولار الأمريكي، وما تشمله كل باقة، وحقوق الاستخدام، وسياسة المراجعات.',
  },
  '/creator-showcase': {
    title: 'فيديوهات UGC وSpokesperson وسوشيال ميديا | CONVRT Studio',
    description:
      'تصفّح نماذج فيديوهات UGC من صناع محتوى مستقلين تتحدث بالعربية، لتتعرّف على أساليب الأداء والأفكار الإبداعية. أعمال مستقلة وليست كلها من إنتاج CONVRT Studio.',
    ogTitle: 'مكتبة فيديوهات CONVRT Studio: UGC وSpokesperson ومحتوى السوشيال ميديا',
    ogDescription: 'فيديوهات حقيقية من صناع محتوى مستقلين، تعرض أساليب مختلفة في تقديم المنتجات والخدمات.',
  },
  '/project-application': {
    title: 'طلب مشروع | CONVRT Studio',
    description: 'قدّم طلبًا للحصول على إحدى باقات الإنتاج لدى CONVRT Studio. أخبرنا عن علامتك التجارية ومشروعك، وسنراجع طلبك ونتواصل معك لتحديد الخطوات التالية.',
  },
  '/creative-growth-roadmap': {
    title: 'خطة نمو إبداعية مجانية | 5 أفكار إعلانية مخصصة | CONVRT Studio',
    description:
      'احصل على 5 أفكار إعلانية مجانًا لعلامتك التجارية: زوايا إبداعية وهوكات وتوصيات للاختبار من CONVRT Studio، تُعرض في جلسة استراتيجية مجانية.',
  },
  '/referrals': {
    title: 'برنامج شركاء الإحالة | اربح مكافآت على كل تعريف | CONVRT Studio',
    description:
      'عرّف CONVRT Studio على علامات SaaS والتجارة الإلكترونية، واحصل على مكافأة عن كل إحالة ناجحة، ومنح عملائك ترقية إبداعية حصرية.',
  },
  '/risk-free-trial': {
    title: 'فيديو مجاني واحد: جرّب إنتاج CONVRT Studio',
    description:
      'قدّم طلبًا للحصول على فيديو تجريبي مجاني تنتجه CONVRT Studio مع نسختين بهوكين مختلفين للاختبار. تُراجَع كل طلبات التقديم، والعرض خاضع للموافقة وشروط البرنامج.',
  },
}
