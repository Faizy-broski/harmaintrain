"use client";

import React from "react";
import { Luggage, Sparkles, Check, AlertCircle, ShieldCheck, Scale } from "lucide-react";

interface BaggageGuideProps {
  lang: "en" | "ar";
}

export default function BaggageGuide({ lang }: BaggageGuideProps) {
  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-[var(--ht-primary)] text-xs font-bold uppercase tracking-widest mb-3 border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-[var(--ht-primary)]" />
            <span>{lang === "en" ? "Luggage Regulations & Guidelines" : "تعليمات وإرشادات الأمتعة"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--ht-dark)] tracking-tight">
            {lang === "en" ? "Baggage Policy & Allowances" : "سياسة أوزان الأمتعة ومواصفاتها"}
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            {lang === "en"
              ? "Pack with ease. Learn about our standard allowances for Business and Economy classes."
              : "سافر بكل راحة وتعرف على أوزان الأمتعة المسموحة لدرجة الأعمال والدرجة الاقتصادية."}
          </p>
        </div>

        {/* 3 Columns Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1: Business Class */}
          <div className="relative rounded-3xl border-2 border-[var(--ht-primary)] bg-gradient-to-b from-emerald-50/50 to-white p-7 shadow-lg flex flex-col justify-between">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[var(--ht-primary)] via-[var(--ht-primary-hover)] to-[var(--ht-gold-soft)] text-white text-[11px] font-bold px-4 py-1 rounded-full uppercase tracking-wider shadow">
              {lang === "en" ? "Business Class Allowance" : "أمتعة درجة الأعمال"}
            </div>

            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-[var(--ht-primary)] flex items-center justify-center mb-4">
                <Luggage className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-gray-900">
                {lang === "en" ? "Business Class" : "درجة الأعمال"}
              </h3>
              <div className="text-3xl font-black text-[var(--ht-primary)] mt-2 mb-1">
                32 <span className="text-base font-semibold text-gray-600">KG Main Bag</span>
              </div>
              <p className="text-xs text-gray-500 mb-6">
                {lang === "en"
                  ? "Generous 32 kg main checked luggage plus hand cabin bag included."
                  : "حقيبة رئيسية كبيرة حتى 32 كجم بالإضافة إلى حقيبة يد مشمولة مع التذكرة."}
              </p>

              <ul className="space-y-3 text-xs text-gray-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[var(--ht-primary)] flex-shrink-0" />
                  <span>{lang === "en" ? "1 Main Large Suitcase (Up to 32 kg)" : "حقيبة رئيسية كبيرة (حتى 32 كجم)"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[var(--ht-primary)] flex-shrink-0" />
                  <span>{lang === "en" ? "1 Hand Luggage / Laptop Bag" : "حقيبة يد إضافية أو حقيبة لابتوب"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[var(--ht-primary)] flex-shrink-0" />
                  <span>{lang === "en" ? "1 Official 5L Zamzam Water" : "عبوة ماء زمزم رسمية سعة 5 لتر"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[var(--ht-primary)] flex-shrink-0" />
                  <span>{lang === "en" ? "Priority luggage storage" : "أولوية حفظ الأمتعة داخل العربة"}</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-emerald-100 text-[11px] text-[var(--ht-primary)] font-bold text-center">
              {lang === "en" ? "Standard Business Class Benefits" : "مزايا درجة الأعمال الأساسية"}
            </div>
          </div>

          {/* Card 2: Economy Class */}
          <div className="rounded-3xl border border-gray-200 bg-white p-7 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[var(--ht-primary)] flex items-center justify-center mb-4">
                <Scale className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-gray-900">
                {lang === "en" ? "Economy Class" : "الدرجة الاقتصادية"}
              </h3>
              <div className="text-3xl font-black text-[var(--ht-primary)] mt-2 mb-1">
                25 <span className="text-base font-semibold text-gray-600">KG Total</span>
              </div>
              <p className="text-xs text-gray-500 mb-6">
                {lang === "en"
                  ? "Sufficient space for all your journey essentials and personal belongings."
                  : "مساحة رحبة تتسع لكافة متطلبات سفرك وأغراضك الشخصية."}
              </p>

              <ul className="space-y-3 text-xs text-gray-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{lang === "en" ? "1 Checked Suitcase (Up to 25 kg)" : "حقيبة سفر واحدة (حتى 25 كجم)"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{lang === "en" ? "1 Hand Bag (Under 7 kg)" : "حقيبة يد صغيرة (أقل من 7 كجم)"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{lang === "en" ? "1 Official 5L Zamzam Water" : "عبوة ماء زمزم رسمية سعة 5 لتر"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{lang === "en" ? "Overhead luggage racks" : "أرفف علوية للأمتعة بجوار المقعد"}</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-gray-100 text-[11px] text-gray-400 text-center">
              {lang === "en" ? "Max dimensions: 65 × 55 × 35 cm" : "أقصى أبعاد: 65 × 55 × 35 سم"}
            </div>
          </div>

          {/* Card 3: Free Allowed Items & Guidelines */}
          <div className="rounded-3xl border border-gray-200 bg-gray-50/70 p-7 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-gray-900">
                {lang === "en" ? "Free Special Items" : "أغراض مجانية معتمدة"}
              </h3>
              <div className="text-3xl font-black text-purple-700 mt-2 mb-1">
                FREE <span className="text-base font-semibold text-gray-600">Allowance</span>
              </div>
              <p className="text-xs text-gray-500 mb-6">
                {lang === "en"
                  ? "Items accepted without extra charges across both travel classes."
                  : "مستلزمات مقبولة مجاناً بدون أي رسوم إضافية لجميع الدرجات."}
              </p>

              <ul className="space-y-3 text-xs text-gray-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 flex-shrink-0" />
                  <span>{lang === "en" ? "Foldable Baby Strollers" : "عربات الأطفال القابلة للطي"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 flex-shrink-0" />
                  <span>{lang === "en" ? "Personal Wheelchairs & Crutches" : "الكراسي المتحركة وأدوات المشي"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 flex-shrink-0" />
                  <span>{lang === "en" ? "Small Handbags & Laptop Cases" : "حقائب اليد واللابتوب الصغيرة"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 flex-shrink-0" />
                  <span>{lang === "en" ? "Umrah Ihram Garments" : "ملابس الإحرام والأغراض الشخصية"}</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-gray-200 text-[11px] text-gray-500 text-center">
              {lang === "en" ? "Luggage lockers available at stations" : "صناديق أمانات متوفرة في المحطات"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
