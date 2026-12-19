import { PublicFooter, PublicHeader } from '@/components/layout/public-chrome';

const FAQS = [
  {
    q: 'Are AI camera meal scans 100% exact?',
    a: 'No photograph can guarantee exact calories because hidden cooking oil, ghee, butter, and bowl depth vary. FITVERSE always shows an estimated calorie range, confidence level, portion assumptions, and lets you edit every ingredient before saving.',
  },
  {
    q: 'What nutrition databases power FITVERSE?',
    a: 'FITVERSE combines curated Indian staples (Roti, Dal, Paneer, Poha, Idli, Dosa, Chicken Curry) with live Open Food Facts barcode/label lookup and USDA FoodData Central search—clearly distinguishing Verified Label entries from Estimated Standard entries.',
  },
  {
    q: 'Are my progress photos public?',
    a: 'Never. Progress photos are stored in a private Supabase Storage bucket with Row Level Security and accessed only through short-lived authenticated signed URLs.',
  },
  {
    q: 'Can an iOS IPA be freely installed on any iPhone?',
    a: 'No. Apple requires apps outside the App Store to be signed with an Apple Developer provisioning profile, distributed via TestFlight (up to 10,000 testers), App Store, or Enterprise/Ad-Hoc device UDID registration. On iOS, you can also install FITVERSE as a PWA via Safari "Add to Home Screen".',
  },
  {
    q: 'Does FITVERSE claim Apple Health or Health Connect sync without permission?',
    a: 'No. FITVERSE never fabricates wearable sync data. Manual activity logging works everywhere, and native Apple HealthKit / Android Health Connect bridges require explicit device OS permissions.',
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <PublicHeader />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Frequently Asked Questions</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Transparency on AI accuracy, data privacy, Indian food tracking, and mobile distribution.
          </p>
        </div>
        <div className="space-y-4">
          {FAQS.map((f) => (
            <div
              key={f.q}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2"
            >
              <h2 className="font-semibold text-base">{f.q}</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
