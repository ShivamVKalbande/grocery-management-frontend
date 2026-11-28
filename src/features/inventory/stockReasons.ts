/**
 * Ready-made reasons for changing stock, in English, Hindi and Marathi. The English text is what is saved, so the
 * stock history and reports read the same for everyone (and for data analysis); screens show all three languages.
 * "Other" lets people write their own, saved as typed.
 */
export interface StockReason {
  en: string;
  hi: string;
  mr: string;
  /** Which way stock moves for this reason: shown only where it makes sense. */
  dir: 'add' | 'remove' | 'both';
}

export const STOCK_REASONS: StockReason[] = [
  { en: 'Regular stock count', hi: 'नियमित माल की गिनती', mr: 'नियमित माल मोजणी', dir: 'both' },
  { en: 'Weighing difference', hi: 'तौल में फ़र्क', mr: 'वजनातील फरक', dir: 'both' },
  { en: 'Entry mistake corrected', hi: 'एंट्री की गलती सुधारी', mr: 'नोंदीतील चूक दुरुस्त केली', dir: 'both' },
  { en: 'Damaged', hi: 'ख़राब / टूट-फूट', mr: 'खराब / तुटफूट', dir: 'remove' },
  { en: 'Expired', hi: 'एक्सपायर हो गया', mr: 'मुदत संपली', dir: 'remove' },
  { en: 'Spilled or leaked', hi: 'गिर गया या रिस गया', mr: 'सांडले किंवा गळले', dir: 'remove' },
  { en: 'Rats or insects', hi: 'चूहे या कीड़े लगे', mr: 'उंदीर किंवा कीड लागली', dir: 'remove' },
  { en: 'Used in the shop', hi: 'दुकान में इस्तेमाल हुआ', mr: 'दुकानात वापरले', dir: 'remove' },
  { en: 'Given free or as a sample', hi: 'मुफ़्त या सैंपल दिया', mr: 'मोफत किंवा नमुना म्हणून दिले', dir: 'remove' },
  { en: 'Missing or stolen', hi: 'गुम या चोरी', mr: 'हरवले किंवा चोरी', dir: 'remove' },
  { en: 'Returned to supplier', hi: 'सप्लायर को वापस किया', mr: 'पुरवठादाराला परत केले', dir: 'remove' },
  { en: 'Found extra stock', hi: 'ज़्यादा माल मिला', mr: 'जास्त माल सापडला', dir: 'add' },
  { en: 'Customer returned it', hi: 'ग्राहक ने लौटाया', mr: 'ग्राहकाने परत केले', dir: 'add' },
];

export const OTHER_REASON = { en: 'Other — write your own', hi: 'अन्य — खुद लिखें', mr: 'इतर — स्वतः लिहा' };

/** "Damaged · ख़राब / टूट-फूट · खराब / तुटफूट" */
export const threeLanguages = (r: { en: string; hi: string; mr: string }) => `${r.en} · ${r.hi} · ${r.mr}`;

/** A saved reason as shown in the stock history: the ready-made ones in all three languages, others as typed. */
export function reasonLabel(saved: string | null | undefined): string | null {
  if (!saved) return null;
  const r = STOCK_REASONS.find((x) => x.en.toLowerCase() === saved.trim().toLowerCase());
  return r ? threeLanguages(r) : saved;
}

export const reasonsFor = (dir: 'add' | 'remove' | 'both') => STOCK_REASONS.filter((r) => dir === 'both' || r.dir === 'both' || r.dir === dir);

/** For the history table: the ready-made reason's English, plus its Hindi and Marathi to show underneath. */
export function reasonParts(saved: string | null | undefined): { main: string; translated: string | null } | null {
  if (!saved) return null;
  const r = STOCK_REASONS.find((x) => x.en.toLowerCase() === saved.trim().toLowerCase());
  return r ? { main: r.en, translated: `${r.hi} · ${r.mr}` } : { main: saved, translated: null };
}
