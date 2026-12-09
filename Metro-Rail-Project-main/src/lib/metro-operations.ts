export const stations = [
  ["Uttara North", "উত্তরা উত্তর"], ["Uttara Center", "উত্তরা সেন্টার"], ["Uttara South", "উত্তরা দক্ষিণ"],
  ["Pallabi", "পল্লবী"], ["Mirpur 11", "মিরপুর ১১"], ["Mirpur 10", "মিরপুর ১০"],
  ["Kazipara", "কাজীপাড়া"], ["Shewrapara", "শেওড়াপাড়া"], ["Agargaon", "আগারগাঁও"],
  ["Bijoy Sarani", "বিজয় সরণি"], ["Farmgate", "ফার্মগেট"], ["Karwan Bazar", "কারওয়ান বাজার"],
  ["Shahbagh", "শাহবাগ"], ["Dhaka University", "ঢাকা বিশ্ববিদ্যালয়"],
  ["Bangladesh Secretariat", "বাংলাদেশ সচিবালয়"], ["Motijheel", "মতিঝিল"],
] as const;

export const itemCategories = [
  ["electronics", "Electronics", "ইলেকট্রনিকস"],
  ["bags", "Bags and wallets", "ব্যাগ ও মানিব্যাগ"],
  ["clothing", "Clothing and accessories", "পোশাক ও আনুষঙ্গিক জিনিস"],
  ["documents", "Documents and books", "নথি ও বই"],
  ["other", "Other", "অন্যান্য"],
] as const;
export type SavedRoute = { id: number; origin: string; destination: string };
export const alertKinds = { closure: "Closure", delay: "Delay", holiday: "Holiday schedule" } as const;
export type ServiceAlert = {
  id: number; title: string; message: string; kind: keyof typeof alertKinds;
  stations: string[]; starts_at: string; ends_at: string; enabled: boolean;
};
