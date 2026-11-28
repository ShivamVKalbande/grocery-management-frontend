/**
 * Ready-made expense categories in English, Hindi and Marathi. The English is what's saved, so reports read the same
 * for everyone; screens show all three. "Other" lets the shop write its own.
 */
export interface ExpenseCategory {
  en: string;
  hi: string;
  mr: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { en: 'Electricity bill', hi: 'बिजली बिल', mr: 'वीज बिल' },
  { en: 'Rent', hi: 'किराया', mr: 'भाडे' },
  { en: 'Internet / WiFi', hi: 'इंटरनेट / वाईफ़ाई', mr: 'इंटरनेट / वायफाय' },
  { en: 'Mobile recharge', hi: 'मोबाइल रिचार्ज', mr: 'मोबाईल रिचार्ज' },
  { en: 'Water', hi: 'पानी', mr: 'पाणी' },
  { en: 'Transport for stock', hi: 'माल ढुलाई', mr: 'माल वाहतूक' },
  { en: 'Bags and packing', hi: 'थैली और पैकिंग', mr: 'पिशव्या आणि पॅकिंग' },
  { en: 'Repairs', hi: 'मरम्मत', mr: 'दुरुस्ती' },
  { en: 'Cleaning', hi: 'सफ़ाई', mr: 'साफसफाई' },
  { en: 'Tea and snacks', hi: 'चाय-नाश्ता', mr: 'चहा-नाश्ता' },
  { en: 'Shop supplies', hi: 'दुकान का सामान', mr: 'दुकानाचे साहित्य' },
  { en: 'Licence and taxes', hi: 'लाइसेंस और टैक्स', mr: 'परवाना आणि कर' },
  { en: 'Bank / UPI charges', hi: 'बैंक / यूपीआई शुल्क', mr: 'बँक / यूपीआय शुल्क' },
];

export const OTHER_CATEGORY = { en: 'Other — write your own', hi: 'अन्य — खुद लिखें', mr: 'इतर — स्वतः लिहा' };

/** Hindi and Marathi for a saved category, if it's a ready-made one. */
export function translatedCategory(saved: string): string | null {
  const c = EXPENSE_CATEGORIES.find((x) => x.en.toLowerCase() === saved.trim().toLowerCase());
  return c ? `${c.hi} · ${c.mr}` : null;
}
