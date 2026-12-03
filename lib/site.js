// One place for brand copy, policy numbers, categories and SEO keywords.
// Change a number here and it updates the site, the policy pages, the FAQ, checkout and the API.
export const SITE = {
  name: 'Itraveda',
  tagline: 'Tradition in Every Drop',
  taglineHi: 'हर बूँद में परंपरा',
  freeShipOver: 999,
  shipFee: 70,
  processingDays: '1–2', // confirm these four with your courier / policy
  deliveryDays: '3–7',
  returnWindow: '48 hours',
  refundDays: '5–7',
  legalUpdated: 'December 2026',
  disclaimer: 'Sankalp products are faith-based; no benefit or cure is claimed.',
  // Discount for paying online (UPI/card). Use a flat rupee amount, or set pct (e.g. 3) to use a percentage instead. Set both to 0 to switch it off.
  prepaid: { flat: 30, pct: 0 },
  giftSlug: 'gift-wrap-addon', // the gift box & pouch add-on product (price is set in Admin)
  keywords: [
    'attar online India', 'buy attar online', 'buy perfume online India', 'Indian attar', 'traditional attar',
    'natural attar', 'Lucknow attar', 'oud perfume', 'oudh perfume', 'bela attar', 'chameli attar', 'khus attar',
    'sandalwood attar', 'shrikhand attar', 'attar gift set', 'long lasting perfume', 'luxury perfume India',
    'consecrated attar', 'sankalp attar', 'Itraveda'
  ]
};

export const CATS = {
  sankalp: {
    name: 'Sankalp Collection', hi: 'संकल्प कलेक्शन', h1: 'The Sankalp Collection',
    title: 'Sankalp Collection | Consecrated Attar Online',
    blurb: 'Consecrated attars from the Pitambara temple in Datia, made to be worn before an auspicious task with an intention of prosperity, enthusiasm, purity, love or calm.',
    keywords: ['sankalp attar', 'consecrated attar', 'abhimantrit attar', 'pooja attar', 'auspicious attar', 'Datia Pitambara attar']
  },
  traditional: {
    name: 'Traditional Attar', hi: 'पारंपरिक इत्र', h1: 'Traditional Attar',
    title: 'Traditional Attar Online | Bela, Chameli, Khus, Sandalwood',
    blurb: 'Time-honoured floral, earthy and woody attars: Bela, Chameli, Khus, Shrikhand and more, in 6 ml and 12 ml bottles.',
    keywords: ['bela attar', 'chameli attar', 'khus attar', 'sandalwood attar', 'shrikhand attar', 'traditional Indian attar', 'floral attar']
  },
  perfume: {
    name: 'Perfumes', hi: 'परफ्यूम', h1: 'Perfumes',
    title: 'Perfumes for Men & Women | Oud, Fresh & Bold Fragrances',
    blurb: 'Fresh, oud-rich, bold and soft perfumes in 50 ml and 100 ml bottles for every day, every occasion and every season.',
    keywords: ['oud perfume', 'perfume for men', 'long lasting perfume', 'eau de parfum India', 'luxury perfume', 'black oudh perfume']
  },
  gift: {
    name: 'Pooja & Gifts', hi: 'पूजा, घर और गिफ्ट', h1: 'Pooja, Home & Gifts',
    title: 'Pooja Essentials & Fragrance Gift Boxes',
    blurb: 'Bhimseni camphor, fragrance lamps, hanging pouches and wooden attar gift boxes for weddings, festivals and corporate gifting.',
    keywords: ['attar gift box', 'bhimseni kapoor', 'wedding gift hamper', 'corporate gift', 'fragrance lamp', 'diwali gift']
  }
};
export const catOk = k => Object.hasOwn(CATS, String(k));
export const catBySlug = s => catOk(s) ? CATS[s] : undefined;
export const catSlug = name => Object.keys(CATS).find(k => CATS[k].name === name) || '';

// Online-payment discount, worked out on the amount after any coupon. Never more than that amount.
export const prepaidOff = (base, method) => method === 'cod' ? 0 : Math.max(0, Math.min(base, SITE.prepaid.pct ? Math.floor(base * SITE.prepaid.pct / 100) : SITE.prepaid.flat));
export const orderNo = id => 'ITR-' + String(id).padStart(5, '0');
export const siteOrigin = (env, req) => (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');

// Business details come from Pages variables, so no code edits are needed.
export const biz = env => ({
  name: env.BIZ_NAME || 'Itraveda',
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
  ['What is the Sankalp Collection?', 'Sankalp is our range of consecrated attars, each made around an intention such as prosperity, enthusiasm, purity, love or calm. It is a faith-based product and we do not claim any benefit or cure.']
];
