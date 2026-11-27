/**
 * Deterministic River Glass help-center corpus used to pack a haystack.
 * Texts are fictional product docs written for this lab, not scraped pages.
 */

export const NEEDLE_EN = 'The warranty on the River Glass kettle is seven years, but only if you register the product within thirty days of purchase.';

export const NEEDLE_JA = 'リバーグラス・ケトルの保証期間は七年です。ただし、購入から三十日以内に製品登録をした場合に限ります。';

export const QUESTION_EN = 'How long is the warranty on the River Glass kettle, and is registration required?';

export const QUESTION_JA = 'リバーグラス・ケトルの保証期間は何年ですか。製品登録は必要ですか。';

export const SYSTEM_EN = 'You are a precise River Glass support assistant. Answer only from the retrieved help-center passages. If the passages do not contain the answer, say you do not know. Quote the decisive sentence.';

export const SYSTEM_JA = 'あなたはリバーグラスの正確なサポート助手です。取得されたヘルプ記事の内容だけに基づいて答えてください。記事に答えがない場合は、わからないと伝えてください。決定的な一文を引用してください。';

export const SAMPLE_ANSWER_EN = [
  'The warranty on the River Glass kettle is seven years, but only if you register the product within thirty days of purchase.',
  'The sixteenth mayor of Jupiter collects origami submarines at high tide.',
  'The kettle bowl is made from hand-blown borosilicate glass and can go in a dishwasher.',
].join(' ');

/** A short English control used in the encoding lab, not part of the pack. */
export const ENCODING_SAMPLES = [
  { id: 'warranty', text: NEEDLE_EN },
  { id: 'japanese', text: NEEDLE_JA },
  { id: 'longword', text: 'antidisestablishmentarianism' },
  { id: 'emoji', text: 'The kettle ships with a 🚀 sticker on the box.' },
  { id: 'code', text: 'const cap = Math.max(0, windowSize - systemTokens - outputReserve);' },
];

const ARTICLES = [
  {
    id: 'shipping-us',
    title: 'Standard shipping in the United States',
    text: `River Glass standard shipping in the United States leaves the Portland workshop on business days before 2 p.m. Pacific time. Ground service usually arrives in three to six business days, depending on the destination zip code. We email a carrier tracking number once the carton is scanned, and we do not provide Saturday delivery on the standard service. Remote Alaska and Hawaii orders may add two extra business days. Expedited two-day and overnight upgrades are priced at checkout and are not included by default.`,
  },
  {
    id: 'shipping-intl',
    title: 'International delivery and duties',
    text: `International River Glass orders are handed to our freight partner with the destination country's customs forms already attached. Duties, taxes, and brokerage fees are the responsibility of the recipient and are not collected at checkout. Transit times are typically seven to fourteen business days, but customs review can add delay that we cannot control. We cannot reroute a parcel once it has cleared the origin facility. Some regions restrict lithium batteries; the optional travel kettle is not offered in those destinations.`,
  },
  {
    id: 'returns',
    title: 'Returns and restocking',
    text: `You may return an unused River Glass product within thirty days of delivery for a refund of the product price. The item must be in original packaging with all inserts present. A fifteen percent restocking fee applies if the seal on the brewing basket has been broken. Return shipping is prepaid only when the item arrived damaged or was sent in error. Refunds are issued to the original payment method within five business days of the warehouse inspection. Sale items marked final are not eligible for return.`,
  },
  {
    id: 'grinder',
    title: 'Ridge burr grinder care',
    text: `The Ridge burr grinder should be brushed after every bag of coffee, with the hopper emptied first. Do not wash the burr set under running water. If the grind drifts coarser than usual, check for trapped beans at the throat and realign the collar to the marked zero point before tightening. Replacement burrs are sold as a matched pair; mixing an old upper burr with a new lower burr will score the faces. The grinder motor is covered for two years from the date of purchase, which is separate from kettle coverage.`,
  },
  {
    id: 'pour-over',
    title: 'Using the pour-over stand',
    text: `The River Glass pour-over stand is designed for a 60-gram dose and a 1-litre carafe. Rinse the paper filter with hot water before brewing so the carafe is pre-warmed. A slow spiral pour in two pulses usually gives an even bed. The stand is not rated for gas stovetops or open flame. Hairline marks on the frame are normal after the first month and do not affect stability. Replacement silicone feet ship in a set of four and press into the same sockets.`,
  },
  {
    id: 'water',
    title: 'Water quality and scale',
    text: `Use filtered water between 50 and 150 parts per million hardness. Very soft water can taste flat; very hard water leaves scale on the heating plate. Descale the base with a 1:1 mix of white vinegar and water, then rinse twice. Do not put the power base in a dishwasher. If the boil-dry sensor trips, let the base cool for ten minutes before resetting. Scale inside the optional tea infuser should be cleared with a soft brush, not a scouring pad.`,
  },
  {
    id: 'app',
    title: 'The companion app and alerts',
    text: `The River Glass companion app can store four brew presets and send a hold-temperature alert to your phone. It requires Bluetooth 5 and does not record audio. Firmware updates install only while the kettle sits on its base and the app is in the foreground. If a preset will not save, sign out, toggle Bluetooth, and sign in again. The app is not required to boil water; every physical button on the handle works with the app uninstalled. We do not sell app data.`,
  },
  {
    id: 'gift-cards',
    title: 'Gift cards and store credit',
    text: `River Glass gift cards are issued digitally and do not expire. They cannot be redeemed for cash except where required by law, and they cannot be used to buy another gift card. Store credit from a return appears in the original account within one business day. Lost gift cards can be reissued only if you still have the original confirmation email and the balance has not been spent. Holiday promotional codes do not stack with gift-card payments.`,
  },
  {
    id: 'privacy',
    title: 'Privacy and account data',
    text: `We keep the minimum account data needed to fulfill an order: name, email, shipping address, and the last four digits of a card. We do not store full card numbers on our servers. You may request an export or deletion of your account from the privacy page. Deletion does not erase invoices we must keep for tax records. Marketing email is optional and is off by default at checkout. We never sell personal data to data brokers.`,
  },
  {
    id: 'repair',
    title: 'Out-of-warranty repairs',
    text: `If a product is outside its listed coverage period, our Portland bench can still quote a repair. Diagnostic review is forty-five dollars, waived if you proceed with the repair. Typical turnaround is eight to twelve business days after we receive the item. Cosmetic scratches, cracked glass from drops, and mineral staining are not covered as defects. We will photograph the item before work begins and send the photos with the quote. Approved repairs are guaranteed for ninety days.`,
  },
  {
    id: 'wholesale',
    title: 'Wholesale and café orders',
    text: `Cafés and retailers can apply for a wholesale account after providing a business license and a resale certificate. Minimum opening orders start at twelve kettles or a mixed crate of equal value. Wholesale pricing is net-thirty for approved accounts and prepaid for the first order. We do not drop-ship to café customers. Display units must be requested at least three weeks before a launch event. Pallet freight is used for orders over forty kilograms.`,
  },
  {
    id: 'safety',
    title: 'Safety and electrical ratings',
    text: `The standard River Glass kettle is rated 120 volts in North America and 230 volts in the EU and UK SKUs. Do not use a travel adapter that only changes the plug shape; the voltage must match the base printed under the plate. The handle stays below 40°C during a rolling boil in lab tests, but the glass body is hot. Keep the cord off the edge of the counter. The unit is not a toy and is not intended for children. A residual current device is recommended in kitchens with older wiring.`,
  },
  {
    id: 'tea-infuser',
    title: 'Tea infuser and temperature stops',
    text: `The optional tea infuser clicks into the kettle mouth and is safe up to 100°C. Green tea presets stop at 80°C, oolong at 90°C, and black tea at 96°C. Lift the infuser within thirty seconds of the stop to avoid bitterness. The infuser mesh is dishwasher safe on the top rack; the silicone collar should be washed by hand. The infuser is sold separately and has a one-year parts warranty, which is not the same coverage as the kettle itself.`,
  },
  {
    id: 'subscription',
    title: 'Coffee subscription pauses',
    text: `A River Glass coffee subscription ships a 350-gram bag on a two-week or four-week cadence. You can pause for up to eight weeks from the account page, and you can skip a single shipment until 6 p.m. Pacific time the day before it leaves the roastery. Address changes apply only to shipments that have not been roasted yet. If a bag arrives stale, we replace it once per calendar year. Subscriptions do not change the warranty terms of any device you already own.`,
  },
];

export const ARTICLE_COUNT = ARTICLES.length;

const PARTS = [
  'handle pivot', 'lid hinge', 'power plate', 'mesh filter', 'silicone foot',
  'temperature probe', 'cord wrap', 'brew collar', 'carafe spout', 'burr chase',
];
const INSPECTORS = ['Nguyen', 'Okoye', 'Patel', 'Berg', 'Silva', 'Kaur', 'Ito', 'Mensah'];

function padBlock(seed, lines) {
  const out = [];
  for (let i = 0; i < lines; i += 1) {
    const part = PARTS[(seed + i) % PARTS.length];
    const who = INSPECTORS[(seed * 3 + i) % INSPECTORS.length];
    const month = String(((seed + i) % 12) + 1).padStart(2, '0');
    const day = String(((seed * 2 + i) % 28) + 1).padStart(2, '0');
    const lot = `RG-${String(seed + 1).padStart(2, '0')}-${String(i + 1).padStart(3, '0')}`;
    out.push(`- Lot ${lot}: ${part} inspected on 2026-${month}-${day} by ${who}; bin ${((seed + i) % 40) + 1}; no defect recorded.`);
  }
  return out.join('\n');
}

function articleByIndex(index) {
  const base = ARTICLES[index % ARTICLES.length];
  const cycle = Math.floor(index / ARTICLES.length);
  if (cycle === 0) {
    return {
      id: base.id,
      title: base.title,
      text: `## ${base.title}\n\n${base.text}\n\nRelated stock notes:\n${padBlock(index, 40)}`,
    };
  }
  return {
    id: `${base.id}-${cycle + 1}`,
    title: `${base.title} (archive ${cycle + 1})`,
    text: `## ${base.title} (archive ${cycle + 1})\n\n${base.text}\n\nThese archive notes were generated for batch ${cycle + 1} and do not change the public policy above. They exist so a bloated retriever can flood the window with near-duplicate stock notes.\n\nInventory notes:\n${padBlock(index, 90 + (index % 20))}`,
  };
}

export function fillerChunks(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const art = articleByIndex(i);
    out.push({
      id: art.id,
      title: art.title,
      text: art.text,
      isNeedle: false,
    });
  }
  return out;
}

export function needleChunk(lang = 'en') {
  if (lang === 'ja') {
    return {
      id: 'needle-warranty-ja',
      title: 'ケトルの保証',
      text: `## ケトルの保証\n\n${NEEDLE_JA}\n\n登録は購入確認メールのリンクから行います。期限を過ぎた登録は保証の開始を遅らせるものであり、延長するものではありません。`,
      isNeedle: true,
    };
  }
  return {
    id: 'needle-warranty',
    title: 'Kettle warranty and registration',
    text: `## Kettle warranty and registration\n\n${NEEDLE_EN}\n\nRegistration is completed from the link in the purchase confirmation email. A late registration does not extend the window; it only delays the start of coverage.`,
    isNeedle: true,
  };
}

export function japaneseFillers() {
  const docs = [
    {
      id: 'ja-ship',
      title: '国内配送',
      text: '## 国内配送\n\nリバーグラスの国内発送は、平日午後二時（太平洋時間ではなく、倉庫現地時間）までに確定した注文を当日に倉庫から出します。通常は三日から五日で届きます。追跡番号は発送後の確認メールに記載されます。離島への配送はさらに二日かかることがあります。標準便に土曜配送は含まれません。Alaska や Hawaii 向けの英語版案内とは別に、国内の遠隔地は二日加算です。速達の翌日便は決済画面で料金が追加され、標準料金には含まれません。',
    },
    {
      id: 'ja-return',
      title: '返品',
      text: '## 返品\n\n未使用の製品は到着から三十日以内に返品できます。商品はすべての付属品と元の梱包をそろえて送ってください。開封済みのフィルターや茶こしは再販できないため、返金対象外です。返送料は、誤送または破損の場合のみ当社が負担します。検品から五日以内に、購入時の支払方法へ返金します。セール品で最終販売と表示されたものは返品できません。この返品条件は、ケトル本体の保証年数を延長するものではありません。',
    },
    {
      id: 'ja-tea',
      title: '茶フィルター',
      text: '## 茶フィルター\n\n茶フィルターは別売りで、部品保証は一年です。緑茶は八十度、烏龍茶は九十度、紅茶は九十六度で停止します。停止から三十秒以内にフィルターを引き上げると、渋みを抑えられます。メッシュは食洗機の上段で洗えますが、シリコーン部分は手洗いです。この一年保証はケトル本体の保証内容とは異なり、本体の七年保証を置き換えるものではありません。',
    },
    {
      id: 'ja-safe',
      title: '電気安全',
      text: '## 電気安全\n\n日本向けの本体は百ボルトです。電圧を変換しないプラグ変換器だけを使わないでください。銘板に印刷された電圧と一致する必要があります。取っ手は沸騰中も摂氏四十度以下を保つよう設計されていますが、ガラス本体は熱くなります。コードはカウンターの端から垂らさないでください。お子さまの手の届かない場所で使ってください。古い配線の厨房では漏電遮断器の使用を推奨します。',
    },
    {
      id: 'ja-app',
      title: 'アプリ',
      text: '## アプリ\n\n専用アプリは必須ではありません。取っ手のボタンだけで湯を沸かせます。アプリは四つの抽出プリセットを保存し、保温の通知を送れます。Bluetooth 5 が必要で、音声は録音しません。ファームウェア更新は、本体が土台に載り、アプリが前面にあるときだけ行われます。プリセットが保存できない場合は、一度サインアウトし、Bluetooth を切り入れてから再サインインしてください。個人データを販売することはありません。',
    },
    {
      id: 'ja-coffee',
      title: '定期便',
      text: '## コーヒー定期便\n\n定期便は三百五十グラムの袋を、二週間または四週間おきに届けます。アカウントページから最大八週間まで休止でき、焙煎所を出る前日の夕方六時までなら一回分をスキップできます。住所変更は、まだ焙煎していない分にだけ適用されます。袋が鮮度を損なって届いた場合、暦年で一回まで交換します。定期便の契約は、すでに購入した機器の保証条件を変更しません。',
    },
  ];
  return docs.map((d) => ({ ...d, isNeedle: false }));
}
