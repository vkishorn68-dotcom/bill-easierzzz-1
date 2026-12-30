import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  FileText,
  HardHat,
  Languages,
  MessageCircle,
  Smartphone,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { LanguageToggle } from '../components/LanguageToggle';
import { HERO_IMAGE_URL } from '../data/seed';
import { useApp } from '../store';

const COPY = {
  en: {
    signIn: 'Sign in',
    badge: 'For JCB, Excavator, Tractor & Lorry Owners',
    heroTitle: 'Turn handwritten work notebooks into clear bills.',
    heroSub:
      'Take a photo of your site notebook or send it on WhatsApp. Check the numbers beside your photo, then download a clean PDF bill or Excel sheet.',
    ctaStart: 'Start free account',
    ctaDemo: 'Try clickable demo',
    sampleLabel: 'Example calculation',
    checked: 'Checked',
    customer: 'Customer',
    vehicle: 'Vehicle',
    total: 'Total',
    advance: 'Advance',
    balance: 'Balance due',
    howTitle: 'How it works',
    step1Title: '1. Photo or type',
    step1Desc: 'Snap your notebook page on your phone, send it on WhatsApp, or type rows directly.',
    step2Title: '2. Check beside photo',
    step2Desc: 'Doubtful numbers are marked clearly. Nothing counts in your bill until you confirm it.',
    step3Title: '3. Bill, PDF & Excel',
    step3Desc: 'App calculates hours, rates, and advances. Share A4 PDF bills or download Excel anytime.',
    photoCaption: 'Handwritten site notebook page',
    previewTitle: 'Check every doubtful number beside your photo',
    previewDesc:
      'AI marks anything unclear as "Please check" and shows what was written in the notebook. Nothing is added to your bill until you confirm it.',
    feat1: 'Works on 360 px Android phones',
    feat2: 'Send photos via WhatsApp',
    feat3: 'English & தமிழ் interface',
    feat4: 'A4 PDF bills & Excel (.xlsx)',
  },
  ta: {
    signIn: 'உள்நுழைக',
    badge: 'JCB, எக்ஸ்கவேட்டர், டிராக்டர் & லாரி உரிமையாளர்களுக்கு',
    heroTitle: 'கையெழுத்து வேலை நோட்டுகளை தெளிவான பில்களாக மாற்றுங்கள்.',
    heroSub:
      'உங்கள் வேலை நோட்டைப் படம் எடுக்கவும் அல்லது வாட்ஸ்அப்பில் அனுப்பவும். படத்தின் அருகே எண்களைச் சரிபார்த்து, PDF பில் அல்லது எக்செல் பதிவிறக்கவும்.',
    ctaStart: 'இலவச கணக்கைத் தொடங்கவும்',
    ctaDemo: 'டெமோ பார்க்கவும்',
    sampleLabel: 'மாதிரி கணக்கீடு',
    checked: 'சரிபார்க்கப்பட்டது',
    customer: 'வாடிக்கையாளர்',
    vehicle: 'வாகனம்',
    total: 'மொத்தம்',
    advance: 'முன்பணம்',
    balance: 'மீதித் தொகை',
    howTitle: 'செயல்படும் விதம்',
    step1Title: '1. படம் அல்லது தட்டச்சு',
    step1Desc: 'நோட்டுப் பக்கத்தைப் படம் எடுக்கவும், வாட்ஸ்அப்பில் அனுப்பவும் அல்லது நேரடியாகத் தட்டச்சு செய்யவும்.',
    step2Title: '2. படத்தின் அருகே சரிபார்க்கவும்',
    step2Desc: 'சந்தேகமான எண்கள் குறிக்கப்படும். நீங்கள் உறுதிப்படுத்தும் வரை பில்லில் சேராது.',
    step3Title: '3. பில், PDF & எக்செல்',
    step3Desc: 'மணிநேரம், கட்டணம் மற்றும் முன்பணத்தைக் கணக்கிட்டு A4 PDF பில் அல்லது எக்செல் தருகிறது.',
    photoCaption: 'கையெழுத்து வேலை நோட்டுப் பக்கம்',
    previewTitle: 'சந்தேகமான எண்களைப் படத்தின் அருகே சரிபார்க்கவும்',
    previewDesc:
      'தெளிவற்ற எண்களை AI "சரிபார்க்கவும்" எனக் குறிக்கும். நீங்கள் உறுதிப்படுத்தும் வரை பில்லில் சேராது.',
    feat1: 'சிறிய ஆண்ட்ராய்டு போன்களிலும் இயங்கும்',
    feat2: 'வாட்ஸ்அப் வழியாகப் படம் அனுப்பலாம்',
    feat3: 'ஆங்கிலம் & தமிழ் இடைமுகம்',
    feat4: 'A4 PDF பில் & எக்செல் (.xlsx)',
  },
};

export function LandingScreen() {
  const { state, navigate } = useApp();
  const t = COPY[state.lang];

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Top Navigation */}
      <header className="bg-surface border-b border-outline sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2 rounded whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandMark size="lg" />
            <span className="font-headline text-title-lg font-bold text-primary tracking-tight">
              Bill Easierzz
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[48px] px-4 sm:px-5 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-surface border-b border-outline">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div className="inline-flex items-center gap-2 self-start text-label-md font-semibold text-primary">
                <HardHat className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.badge}</span>
              </div>

              <h1 className="font-headline text-display-lg-mobile sm:text-display-lg font-bold text-on-surface [text-wrap:balance]">
                {t.heroTitle}
              </h1>

              <p className="text-body-lg text-muted max-w-prose">
                {t.heroSub}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('auth')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  <span>{t.ctaStart}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded bg-amber text-on-amber font-label text-label-lg font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Eye className="w-5 h-5" aria-hidden="true" />
                  <span>{t.ctaDemo}</span>
                </button>
              </div>
            </div>

            {/* Clean Bill Format Preview (No pre-filled demo data) */}
            <div className="lg:col-span-5 bg-surface-container-low border border-outline rounded-md p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-outline pb-3 gap-2">
                <div>
                  <p className="font-label text-label-md font-semibold text-muted">{t.sampleLabel}</p>
                  <p className="font-title text-title-lg font-semibold text-on-surface">
                    {state.lang === 'ta' ? 'உங்கள் நிறுவனத்தின் பெயர்' : 'Your business name'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-label-md font-semibold text-on-success-container bg-success-container px-3 py-1 rounded-full shrink-0">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.checked}</span>
                </span>
              </div>

              <div className="flex flex-col gap-2 text-body-md">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">{t.customer}</span>
                  <span className="text-muted text-right">—</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">{t.vehicle}</span>
                  <span className="text-muted text-right">—</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">DD-MM-YYYY</span>
                  <span className="text-muted text-right">Hours × Rate</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">DD-MM-YYYY</span>
                  <span className="text-muted text-right">Trips / Days × Rate</span>
                </div>
              </div>

              <div className="bg-surface border border-outline rounded p-4 flex flex-col gap-1.5">
                <div className="flex justify-between text-body-md">
                  <span className="text-muted">{t.total}</span>
                  <span className="font-title text-title-md font-semibold text-muted tabular-nums">
                    ₹0
                  </span>
                </div>
                <div className="flex justify-between text-body-md">
                  <span className="text-muted">{t.advance}</span>
                  <span className="text-muted tabular-nums">- ₹0</span>
                </div>
                <div className="flex justify-between border-t border-outline pt-2 mt-1">
                  <span className="font-title text-title-lg font-semibold text-primary">
                    {t.balance}
                  </span>
                  <span className="font-headline text-headline-md font-bold text-primary tabular-nums">
                    ₹0
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <h2 className="font-headline text-headline-md font-bold text-on-surface mb-6">
            {t.howTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-3">
              <div className="w-12 h-12 rounded bg-amber-container text-on-amber-container flex items-center justify-center shrink-0">
                <Camera className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-lg font-semibold text-on-surface">
                {t.step1Title}
              </h3>
              <p className="text-body-md text-muted">{t.step1Desc}</p>
            </article>

            <article className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-3">
              <div className="w-12 h-12 rounded bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
                <Eye className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-lg font-semibold text-on-surface">
                {t.step2Title}
              </h3>
              <p className="text-body-md text-muted">{t.step2Desc}</p>
            </article>

            <article className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-3">
              <div className="w-12 h-12 rounded bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-lg font-semibold text-on-surface">
                {t.step3Title}
              </h3>
              <p className="text-body-md text-muted">{t.step3Desc}</p>
            </article>
          </div>
        </section>

        {/* Visual Notebook-to-Bill Preview */}
        <section className="bg-surface border-t border-outline">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <div className="bg-surface-container-low border border-outline rounded-md p-3">
                <img
                  src={HERO_IMAGE_URL}
                  alt="Site supervisor photographing a handwritten work notebook beside a JCB excavator"
                  referrerPolicy="no-referrer"
                  className="w-full h-72 object-cover rounded border border-outline bg-surface-container"
                />
                <p className="font-label text-label-md font-semibold text-muted mt-2">
                  {t.photoCaption}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md font-bold text-on-surface">
                {t.previewTitle}
              </h2>
              <p className="text-body-md text-muted max-w-prose">{t.previewDesc}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-surface-container-low border border-outline rounded p-3 flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    {t.feat1}
                  </span>
                </div>
                <div className="bg-surface-container-low border border-outline rounded p-3 flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    {t.feat2}
                  </span>
                </div>
                <div className="bg-surface-container-low border border-outline rounded p-3 flex items-center gap-3">
                  <Languages className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    {t.feat3}
                  </span>
                </div>
                <div className="bg-surface-container-low border border-outline rounded p-3 flex items-center gap-3">
                  <FileText className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    {t.feat4}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-surface border-t border-outline py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-body-md text-muted">
          <div className="flex items-center gap-2">
            <BrandMark size="sm" />
            <span>Bill Easierzz • English &amp; தமிழ்</span>
          </div>
          <span>DD-MM-YYYY • ₹ Indian Rupees • India Time (IST)</span>
        </div>
      </footer>
    </div>
  );
}
