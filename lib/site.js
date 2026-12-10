// One place for brand copy, policy numbers, categories and SEO keywords.
// Change a number here and it updates the site, the policy pages, the FAQ, checkout and the API.
export const SITE = {
  name: 'Itraveda',
  tagline: 'Tradition in Every Drop',
  taglineHi: 'हर बूँद में परंपरा',
  // These four are only the starting values. Admin -> Settings -> "Delivery & online payment" overrides them (see applyStore in lib/settings.js).
  freeShipOver: 499,
  shipFee: 99,
  processingDays: '1–2', // confirm these four with your courier / policy
  deliveryDays: '3–7',
  returnWindow: '48 hours',
  refundDays: '5–7',
  legalUpdated: 'December 2026',
  disclaimer: 'Sankalp products are faith-based; no benefit or cure is claimed.',
  // Discount for paying online (UPI/card). Use a flat rupee amount, or set pct (e.g. 3) to use a percentage instead. Set both to 0 to switch it off.
  // pct = % off, flat = fixed rupees (used only when pct is 0), max = most rupees off.
  prepaid: { flat: 0, pct: 5, max: 500 },
  giftSlug: 'gift-wrap-addon', // the gift box & pouch add-on product (price is set in Admin)
  // Optional public coupon to advertise in the top bar, on product pages, in the cart and at checkout: { code: 'CODE', off: 100 } (rupees off).
  // Off now. NEW10 is offered to new customers at checkout automatically.
  coupon: null,
  keywords: [
    'attar online India', 'buy attar online', 'buy perfume online India', 'Indian attar', 'traditional attar',
    'natural attar', 'Lucknow attar', 'oud perfume', 'oudh perfume', 'bela attar', 'chameli attar', 'khus attar',
    'sandalwood attar', 'shrikhand attar', 'kamal attar', 'mitti attar', 'gulab attar', 'kesar attar', 'attar 3 ml', 'attar 6 ml', 'attar 12 ml',
    'perfume 50 ml', 'perfume 100 ml', 'gulab jal', 'camphor', 'car fragrance', 'long lasting perfume', 'luxury perfume India',
    'consecrated attar', 'sankalp attar', 'Itraveda'
  ]
};

// Coupon codes that were removed for good. They are refused at checkout and deleted from the database automatically (see couponCheck in the API).
export const RETIRED_COUPONS = ['ITRA100'];

export const CATS = {
  sankalp: {
    name: 'Sankalp Collection', hi: 'संकल्प कलेक्शन', h1: 'The Sankalp Collection',
    title: 'Sankalp Collection | Consecrated Attar Online',
    noun: 'attar', sizes: '6 ml and 12 ml',
    blurb: 'Ved Mantra consecrated (abhimantrit) attars from the Pitambara temple in Datia, made to be worn before an auspicious task with an intention of prosperity, enthusiasm, purity, love or calm. In 6 ml and 12 ml, plus a 3-bottle gift set.',
    keywords: ['sankalp attar', 'consecrated attar', 'abhimantrit attar', 'pooja attar', 'auspicious attar', 'Datia Pitambara attar']
  },
  traditional: {
    name: 'Traditional Attar', hi: 'पारंपरिक इत्र', h1: 'Traditional Attar',
    title: 'Traditional Attar Online | Bela, Chameli, Khus, Sandalwood',
    noun: 'attar', sizes: '3 ml, 6 ml and 12 ml',
    blurb: 'Natural attars in 3 ml, 6 ml and 12 ml: Bela, Khas, Shrikhand (chandan), Vasundhara (mitti), Jalaj (kamal), Chameli, Pramodvan, Taruni (gulab) and Kumkum (kesar).',
    keywords: ['bela attar', 'chameli attar', 'khas attar', 'sandalwood attar', 'shrikhand attar', 'kamal attar', 'mitti attar', 'gulab attar', 'kesar attar', 'traditional Indian attar', 'floral attar']
  },
  perfume: {
    name: 'Perfumes', hi: 'परफ्यूम', h1: 'Perfumes',
    title: 'Perfumes for Men & Women | Oud, Fresh & Bold Fragrances',
    noun: 'perfume', sizes: '50 ml and 100 ml',
    blurb: 'Fresh, oud-rich, bold and soft perfumes in 50 ml and 100 ml bottles for every day, every occasion and every season.',
    keywords: ['oud perfume', 'perfume for men', 'long lasting perfume', 'eau de parfum India', 'luxury perfume', 'black oudh perfume']
  },
  gift: {
    name: 'Pooja & Home', hi: 'पूजा और घर', h1: 'Pooja & Home',
    title: 'Gulab Jal, Camphor, Diffuser & Car Fragrance | Pooja & Home',
    noun: 'product', sizes: '',
    blurb: 'Gulab jal, camphor, diffusers and car fragrance cones for pooja, home and car.',
    keywords: ['gulab jal', 'rose water', 'camphor', 'kapoor', 'fragrance diffuser', 'car fragrance cone', 'pooja essentials']
  }
};
// Groups whose options are designs, not sizes: the picker says "Variety" instead of "Size".
export const VARIETY = new Set(['diffuser']);
export const vLabel = grp => VARIETY.has(grp) ? 'Variety' : 'Size';
export const catOk = k => Object.hasOwn(CATS, String(k));
export const catBySlug = s => catOk(s) ? CATS[s] : undefined;
// 'attar' / 'perfume' / 'product', used in page titles, alt texts and labels so a perfume is never called an attar.
export const nounOf = category => Object.values(CATS).find(c => c.name === category)?.noun || 'product';
export const pctOff = (mrp, price) => mrp > price && price > 0 ? Math.round((mrp - price) * 100 / mrp) : 0;
// Old single-size addresses (before the size-wise price list) now redirect to the new ones. A value starting with / is a full path.
export const LEGACY = {
  'bela-traditional-itr': 'bela-6ml-attar', 'bela-12ml-traditional-itr': 'bela-12ml-attar', 'chameli-traditional-itr': 'chameli-6ml-attar',
  'khus-traditional-itr': 'khas-6ml-attar', 'shrikhand-traditional-itr': 'shrikhand-6ml-attar', 'taruni-traditional-itr': 'taruni-6ml-attar',
  'makrand-sankalp-itr': 'makarand-6ml-sankalp-attar', 'chirantan-sankalp-itr': 'chirantan-6ml-sankalp-attar', 'suvaas-sankalp-itr': 'suvaas-6ml-sankalp-attar',
  'saurabhya-sankalp-itr': 'saurabhya-6ml-sankalp-attar', 'gandharaja-sankalp-itr': 'gandharaja-6ml-sankalp-attar',
  'coastal-reign-perfume-50ml': '/collection/perfume', 'bhimseni-kapoor-gift': 'camphor', 'khushboo-lamp-gift': '/collection/gift',
  'khushboo-pouch-gift': '/collection/gift', 'itr-gift-box-gift': '/collection/gift'
};
export const catSlug = name => Object.keys(CATS).find(k => CATS[k].name === name) || '';

// Online-payment discount, worked out on the amount after any coupon. Never more than that amount.
export const prepaidOff = (base, method) => method === 'cod' ? 0 : Math.max(0, Math.min(base, SITE.prepaid.max || Infinity, SITE.prepaid.pct ? Math.floor(base * SITE.prepaid.pct / 100) : SITE.prepaid.flat));
// "1–2" -> [1, 2], "3–7" -> [3, 7] (used for delivery estimates and the shipping markup)
export const range = s => { const n = (String(s).match(/\d+/g) || []).map(Number); return [n[0] || 1, n[1] ?? n[0] ?? 1]; };
export const orderNo = id => 'ITR-' + String(id).padStart(5, '0');
export const siteOrigin = (env, req) => (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');

// Business details come from Pages variables, so no code edits are needed.
export const biz = env => ({
  name: env.BIZ_NAME || 'Itraveda',
  legal: env.BIZ_LEGAL || 'Vindhya Enterprises',            // legal name on invoices and the stamp (the proprietorship that sells under the Itraveda name)
  city: env.BIZ_CITY || String(env.BIZ_ADDR || 'Lucknow').split(',')[0].trim(),
  addr: env.BIZ_ADDR || 'Lucknow, Uttar Pradesh, India',
  email: env.SUPPORT_EMAIL || env.ADMIN_EMAIL || '',
  phone: env.SUPPORT_PHONE || '',
  gstin: env.GSTIN || '',
  wa: String(env.WHATSAPP || '').replace(/\D/g, ''),
  hours: env.SUPPORT_HOURS || ''
});

export const FAQ = [
  ['How long does delivery take?', `Orders are packed within ${SITE.processingDays} working days and usually arrive in ${SITE.deliveryDays} working days anywhere in India, depending on your city and the courier.`],
  ['Is shipping free?', `Shipping is free on orders above ₹${SITE.freeShipOver}. Below that, a flat ₹${SITE.shipFee} shipping fee applies.`],
  ['Do you offer Cash on Delivery?', 'Yes. You can pay by Cash on Delivery, or online by UPI, debit/credit card and net banking.'],
  ['What is the difference between attar and perfume?', 'Attar is a traditional, oil-based fragrance that is applied in small amounts on pulse points and develops slowly on the skin. Perfume is typically an alcohol-based spray with a lighter, quicker opening.'],
  ['How do I apply attar?', 'Dab a small amount on clean wrists, behind the ears or on the neckline. Do not rub; let it warm and settle on your skin. A little goes a long way.'],
  ['Can I return a bottle?', `Fragrances are personal-use items, so opened or used bottles cannot be returned. If your parcel arrives damaged, leaking or incorrect, tell us within ${SITE.returnWindow} of delivery with an unboxing photo or video.`],
  ['Which sizes are available?', 'Natural attars come in 3 ml, 6 ml and 12 ml. Sankalp (Ved Mantra consecrated) attars come in 6 ml and 12 ml. Perfumes come in 50 ml and 100 ml. Gulab jal, camphor and car fragrance cones are sold as single items. The diffuser lamp comes in several designs: pick one from the Variety menu on its page.'],
  ...(SITE.coupon ? [[`How do I use the ₹${SITE.coupon.off} coupon?`, `Enter the code ${SITE.coupon.code} in the coupon box at checkout to get ₹${SITE.coupon.off} off your order. It can be used together with the online-payment discount.`]] : []),
  ['What is Itraveda Wallet?', 'A new account gets a welcome bonus in Itraveda Wallet. You can also earn wallet money by referring friends: share your code from My Account and you both get credit. Each order can use up to half of your wallet balance (never more than the order itself), and wallet money has an expiry date, shown in My Account. A coupon and wallet money together can take off at most ₹500 per order.'],
  ['How do I use the NEW10 coupon?', 'Sign in with your new account and enter NEW10 at checkout for 10% off your first order (up to ₹500). It works together with your wallet money.'],
  ['What is the Sankalp Collection?', 'Sankalp is our range of consecrated attars, each made around an intention such as prosperity, enthusiasm, purity, love or calm. It is a faith-based product and we do not claim any benefit or cure.']
];

// Used on the home page only until Admin has any product marked Hero (Admin -> Products -> Look). First one is the centre of the arc.
export const DEFAULT_HEROES = ['kashmiri-oudh', 'makarand', 'bela', 'black-oudh'];
