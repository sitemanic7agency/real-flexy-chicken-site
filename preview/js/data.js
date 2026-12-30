// Everything the owner can change lives in this file: prices, hours, fees and the WhatsApp number.
export const SHOP = {
  // THE TWO SWITCHES. false = shown on the page but not for sale yet, with "opens in February" where the button was.
  // Set to true, run "node build/build.mjs", and the buttons, the basket and the order form come back by themselves.
  dailyOrders: false,      // meals, sides and drinks for home delivery
  sauceOrders: false,      // the bottled sauce (made in batches, not shipping yet)
  opens: 'February',       // the month the page promises while a switch is off

  whatsapp: '',            // new ordering number goes here, e.g. '27721234567'. Empty = customer picks the chat.
  open: 8, close: 24,      // 8 AM to midnight, every day, South African time
  lastOrder: 23,           // the last order comes in at 11 PM, an hour before closing
  delivery: 30, radiusKm: 5, maxMinutes: 45,
  eventPerHead: 75, eventMin: 20, eventMax: 500
};
// Ways to pay in the order form. "on: true" shows it. EFT is ready but off; PayFast still has to be connected first.
export const PAY = [
  { id: 'eft', label: 'EFT', value: 'EFT', on: false, reference: true },
  { id: 'cash', label: 'Cash', value: 'Cash on delivery', on: true },
  { id: 'payfast', label: 'PayFast', value: 'PayFast (online)', on: false }
];
// what can be ordered right now
export const canOrder = (id) => (id === 'sa' ? SHOP.sauceOrders : SHOP.dailyOrders);

// tbc: the price or what comes with it still has to be confirmed by the owner.
// Order: the chicken on its own first, then chicken with chips, then the rest. "on" lists what lands on the tray.
// Every dish has its own field: the menu's own red, orange, black, bone and ember. "word" is the big name, always a strong contrast with the field, and "fade" is what its letters fade into.
const RED = { field: '#C0280F', ink: '#FFF6E8', word: '#FFF6E8', fade: '#FFBE8C' }, FLAME = { field: '#FF7A00', ink: '#000000', word: '#000000', fade: '#5A1200' }, BLACK = { field: '#000000', ink: '#FFF6E8', word: '#FFA63D', fade: '#FF6A00' }, BONE = { field: '#FFF6E8', ink: '#000000', word: '#C0280F', fade: '#7C1006' }, EMBER = { field: '#8E160C', ink: '#FFF6E8', word: '#FFF6E8', fade: '#FFB27A' };
export const MEALS = [
  { id: 'fu', name: 'Full chicken', big: ['Full', 'chicken'], price: 169, img: 'd-chicken', on: ['full'], note: 'The whole bird, straight off the flame.', tbc: true, ...RED },
  { id: 'ha', name: 'Half chicken', big: ['Half', 'chicken'], price: 79, img: 'd-half1', on: ['half'], note: 'Half a bird. Just the chicken, nothing in the way.', tbc: true, ...FLAME },
  { id: 'qu', name: 'Quarter chicken', big: ['Quarter', 'chicken'], price: 45, img: 'd-quarter1', on: ['quarter'], note: 'Leg and thigh, on its own.', tbc: true, ...BLACK },
  { id: 'fc', name: 'Full chicken + chips', tab: 'Full + chips', big: ['Full', '+ chips'], price: 190, img: 'd-full', on: ['full', 'chips'], note: 'The whole bird with chips. Bring people.', ...BONE },
  { id: 'hc', name: 'Half chicken + chips', tab: 'Half + chips', big: ['Half', '+ chips'], price: 100, img: 'd-half', on: ['half', 'chips'], note: 'Half a bird and a proper pile of chips. Lunch, sorted.', ...EMBER },
  { id: 'qc', name: 'Quarter + chips', big: ['Quarter', '+ chips'], price: 60, img: 'd-quarter', on: ['quarter', 'chips'], note: 'Leg and thigh off the grill, chips on the side.', ...FLAME },
  { id: 'bu', name: 'Chicken burger', big: ['Flexy', 'burger'], price: 60, img: 'd-burger', on: ['burger'], note: 'Chicken, crunch and a soft bun. Two hands needed.', tbc: true, ...BLACK },
  { id: 'sl', name: 'Coleslaw + salsa', big: ['Coleslaw', '+ salsa'], price: 40, img: 'd-slaw', on: ['slaw', 'salsa'], note: 'One of each. The cool side of the plate.', ...EMBER }
];

export const EXTRAS = [
  { id: 'sa', name: 'Flexy sauce, 125 ml', price: 35, img: 'sauce', on: ['sauce'], tall: true, note: 'The house sauce, bottled' },
  { id: 'ch', name: 'Large chips', price: 40, img: 'chips', on: ['chips'], note: 'Enough to share, in theory' },
  { id: 'pa', name: 'Pap', price: 30, img: 'pap', on: ['pap'], note: 'Stiff, white and warm' },
  { id: 'sl', name: 'Coleslaw + salsa', price: 40, img: 'slaw', img2: 'salsa', on: ['slaw', 'salsa'], note: 'One of each' },
  { id: 'ro', name: 'Six rolls', price: 36, img: 'rolls', on: ['rolls'], note: 'Soft, for the sauce' },
  { id: 'ck', name: 'Coke, 2 L', price: 35, img: 'coke', on: ['coke'], tall: true, note: 'Cold' },
  { id: 'wa', name: 'Flexy Water', price: 20, img: 'water', on: ['water'], tall: true, note: 'Our own label' }
];

export const ITEMS = Object.fromEntries([...EXTRAS, ...MEALS].map((i) => [i.id, i]));

const D = SHOP.dailyOrders, S = SHOP.sauceOrders;
export const FAQ = [
  ['Do you cater for events?', 'Yes. Birthdays, private parties and corporate lunches from R75 per person, for 20 to 500 guests. Send us your date on WhatsApp and we reply with a quote.'],
  D ? ['Where does Flexy Chicken deliver?', 'Umhlanga and Mount Edgecombe, KwaZulu-Natal. Delivery is R30 within 5 km. If you are further out, send the order anyway and we confirm the fee on WhatsApp before we start cooking. It takes up to 45 minutes, any day. Order from 8 AM, last order at 11 PM. We close at midnight.']
    : ['When can I order a meal for myself?', `Day-to-day orders open in ${SHOP.opens}. We will deliver in Umhlanga and Mount Edgecombe, for R30 within 5 km. Until then we cook for events of 20 people or more.`],
  ['Is the chicken Halal?', 'Yes. Our chicken comes from a Halal-certified supplier.'],
  ...(D ? [['How do I pay?', PAY.filter((p) => p.on).map((p) => p.value).join(' or ') + '.']] : []),
  S ? ['Can I get the Flexy sauce without a meal?', 'Yes. A 125 ml bottle is R35. We deliver it locally, ship it with PostNet, and Zulzi carries it in Johannesburg.']
    : ['Can I buy the Flexy sauce?', `Soon. We make it in batches, and 125 ml bottles go on sale in ${SHOP.opens} for R35.`]
];

// The dishes on the Lazy Susan, in the order they come round: picture, name, size (1 = the standard box), how far left it sits on a wide screen, size on a wide screen.
export const DISHES = [['full', 'Full chicken', 1.02, .28, 1.02], ['chips', 'Chips', 1.06, .27, 1.03], ['leg', 'Quarter chicken', 1, .18, .96], ['sauce', 'Flexy sauce', 1.02, .25, 1], ['slaw', 'Coleslaw + salsa', 1, .26, 1], ['half', 'Half chicken', 1.08, .29, 1.36], ['pap', 'Pap', .92, .25, .95]];

// The event planner. "name" is the button.
export const EVENTS = [
  { name: 'Birthday' },
  { name: 'Office lunch' },
  { name: 'Private party' }
];
// What people can tick for their quote. No prices: what R75 a head covers is confirmed in the quote.
export const WISHES = ['Chicken', 'Chips', 'Pap', 'Coleslaw', 'Salsa', 'Rolls', 'Cold drinks'];

// Real reviews from the current Flexy site (one is shortened). Never add one a customer did not write.
// One card each: [words, name, who they are].
export const REVIEWS = [
  ['My kids literally cheer when I pull up outside Flexy. And I love that the place is always spotless.', 'Sibongile N.', 'Construction supervisor'],
  ['We took the pap and coleslaw combo, we really enjoyed our meal. A big thank you to Flexy Chicken.', 'Amanda G.', 'Local teacher'],
  ['Impeccable hospitality. Honestly, it tastes better than most big franchises.', 'Kagiso D.', 'Uber driver'],
  ['The pap and chakalaka combo hits like Sunday lunch at home. Real comfort food.', 'Themba K.', 'First-time visitor'],
  ['Always delicious, can’t get enough of it.', 'Lindokuhle M.', 'Nurse'],
  ['My love thank you so much! It’s still the same great taste.', 'Zanele S.', 'Loyal patron']
];
// MADE UP, for display only: invented names and invented words, so all 13 cards are filled while we test.
// They carry a small "Sample" mark on the page. Delete them or swap in real reviews before the site goes live.
export const SAMPLES = [];

// What the page answers to each sticker, from Nope (1) to Unreal (5)
export const RATE = ['Ouch. Fair enough. What went wrong?', 'Just meh? Tell us what was missing.', 'Solid. We will take it, and aim higher.', 'So good. That makes our day.', 'Unreal! Thank you. Tell everyone.'];
// [name, logo file in img/partners, how tall the logo stands next to the others]
export const PARTNERS = [['Huntswood', 'huntswood.webp', 1.42], ['KZN COGTA', 'kzn-cogta.webp', 1.08], ['East Coast Radio', 'east-coast-radio.svg', 1.62], ['Zulzi', 'zulzi.webp', 1.28]];
export const SOCIAL = [['Instagram', '@flexychicken', 'https://www.instagram.com/flexychicken'], ['Facebook', 'flexy_chicken', 'https://www.facebook.com/flexy_chicken']];

// "How many are eating?" fills the tray with this. A suggestion people can change, built only from confirmed prices.
export const FEEDS = [
  { n: '1', label: 'Just me', bag: { qc: 1 } },
  { n: '2', label: 'Two of us', bag: { hc: 1, pa: 1 } },
  { n: '4', label: 'Four of us', bag: { fc: 1, sl: 1, ro: 1, ck: 1 } },
  { n: '6', label: 'Six of us', bag: { fc: 1, hc: 1, pa: 1, sl: 1, ro: 1, ck: 1 } }
];
