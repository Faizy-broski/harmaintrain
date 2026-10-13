// Plain data (no "use client"), so both client components and Server Components can import it
// directly. Was previously only exported from components/BookingWidget.tsx, which re-exports it
// below so existing `import { STATIONS } from "./BookingWidget"` call sites keep working unchanged.
export const STATIONS = [
  { id: "MAK", nameEn: "Makkah (مكة المكرمة)", nameAr: "مكة المكرمة", code: "MAK" },
  { id: "MAD", nameEn: "Madinah (المدينة المنورة)", nameAr: "المدينة المنورة", code: "MAD" },
  { id: "JED", nameEn: "Jeddah - Al-Sulaimaniyah (جدة)", nameAr: "جدة - السليمانية", code: "JED" },
  { id: "KAIA", nameEn: "King Abdulaziz Int'l Airport (مطار جدة)", nameAr: "مطار الملك عبد العزيز الدولي", code: "KAIA" },
  { id: "KAEC", nameEn: "King Abdullah Economic City (مدينة الملك عبدالله)", nameAr: "مدينة الملك عبد الله الاقتصادية", code: "KAEC" },
];
