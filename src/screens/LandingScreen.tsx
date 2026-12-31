import { useState } from 'react';
import {
  ArrowRight,
  Camera,
  Eye,
  FileSpreadsheet,
  FileText,
  Languages,
  MapPin,
  MessageCircle,
  Smartphone,
} from 'lucide-react';
import heroWorksiteImg from '../assets/images/hero_worksite_banner_1798698167662.jpg';
import siteProofImg from '../assets/images/site_proof_showcase_1798698169639.jpg';
import cleanBillDeskImg from '../assets/images/clean_bill_desk_1798698168735.jpg';
import { BrandMark } from '../components/BrandMark';
import { LanguageToggle } from '../components/LanguageToggle';
import { useApp } from '../store';

type ShowcaseStepId = 'scan' | 'gps' | 'export';

const COPY = {
  en: {
    signIn: 'Sign in',
    kicker: 'For JCB, Excavator, Tractor & Lorry Owners',
    heroTitle: 'Turn handwritten work notebooks into clear bills.',
    heroSub:
      'Snap your site notebook, attach optional GPS proof photos, check the numbers cleanly, and share crisp A4 PDF bills or Excel sheets in seconds.',
    ctaStart: 'Start free account',
    ctaDemo: 'Try clickable demo',
    howTitle: 'See how it works',
    howSub: 'Choose a step below to preview each stage of your billing flow.',
    step1Title: '01. Scan notebook photo',
    step1Desc:
      'Take a photo of your handwritten page or upload it directly. Unclear digits are marked for your quick check before anything enters a bill.',
    step1Caption: 'Handwritten site notebook page turned into editable rows',
    step2Title: '02. Site photo & GPS proof',
    step2Desc:
      'Optionally attach work photos with latitude, longitude, altitude, and auto-detected village or site name — shown only inside the A4 PDF bill.',
    step2Caption: 'Optional proof photo with coordinates and Google Maps link',
    step3Title: '03. Clean A4 PDF & Excel',
    step3Desc:
      'Download branded A4 PDF invoices with custom fields and payment history, print summary sheets, or export to Excel (.xlsx) anytime.',
    step3Caption: 'Print-ready A4 PDF bills and organized Excel exports',
    openDemo: 'Open live demo',
    featTitle: 'Built for everyday field & shop work',
    feat1: 'Works on 360 px Android phones',
    feat2: 'Share bills on WhatsApp',
    feat3: 'English & தமிழ் interface',
    feat4: 'A4 PDF bills & Excel (.xlsx)',
    readyTitle: 'Ready to simplify your daily billing?',
    readySub: 'Start free with your email OTP or Google account, or explore the demo right now.',
  },
  ta: {
    signIn: 'உள்நுழைக',
    kicker: 'JCB, எக்ஸ்கவேட்டர், டிராக்டர் & லாரி உரிமையாளர்களுக்கு',
    heroTitle: 'கையெழுத்து வேலை நோட்டுகளை தெளிவான பில்களாக மாற்றுங்கள்.',
    heroSub:
      'உங்கள் வேலை நோட்டைப் படம் எடுக்கவும், விருப்பத்திற்கு ஏற்ப GPS ஆதாரப் படங்களை இணைக்கவும், எண்களைச் சரிபார்த்து தெளிவான A4 PDF பில் அல்லது எக்செல் பெறவும்.',
    ctaStart: 'இலவச கணக்கைத் தொடங்கவும்',
    ctaDemo: 'டெமோ பார்க்கவும்',
    howTitle: 'செயல்படும் விதம்',
    howSub: 'ஒவ்வொரு நிலையையும் பார்க்க கீழே உள்ள விருப்பத்தைத் தேர்வு செய்யுங்கள்.',
    step1Title: '01. நோட்டுப் படம் ஸ்கேன்',
    step1Desc:
      'கையெழுத்துப் பக்கத்தைப் படம் எடுக்கவும். தெளிவற்ற எண்கள் குறிக்கப்படும்; நீங்கள் உறுதிப்படுத்தும் வரை பில்லில் சேராது.',
    step1Caption: 'கையெழுத்து வேலை நோட்டு வரிகள் உடனே பில்லில் மாறும்',
    step2Title: '02. வேலைப் படம் & GPS ஆதாரம்',
    step2Desc:
      'விருப்பத்திற்கு ஏற்ப அட்சரேகை, தீர்க்கரேகை, உயரம் மற்றும் கிராமப் பெயருடன் படத்தை இணைக்கலாம் — A4 PDF பில்லில் மட்டுமே காட்டும்.',
    step2Caption: 'இருப்பிட விவரம் மற்றும் Google Maps இணைப்புடன் கூடிய ஆதாரம்',
    step3Title: '03. தெளிவான A4 PDF & எக்செல்',
    step3Desc:
      'உங்கள் நிறுவனப் பெயர் மற்றும் லோகோவுடன் A4 PDF பில், சுருக்க அறிக்கை மற்றும் எக்செல் (.xlsx) எப்போது வேண்டுமானாலும் பதிவிறக்கலாம்.',
    step3Caption: 'அச்சிடத் தயாரான A4 PDF பில்கள் மற்றும் எக்செல் கோப்புகள்',
    openDemo: 'டெமோ திறக்கவும்',
    featTitle: 'தினசரி வேலை மற்றும் கடை பயன்பாட்டிற்கு ஏற்றது',
    feat1: 'சிறிய ஆண்ட்ராய்டு போன்களிலும் இயங்கும்',
    feat2: 'வாட்ஸ்அப் வழியாகப் பகிரலாம்',
    feat3: 'ஆங்கிலம் & தமிழ் இடைமுகம்',
    feat4: 'A4 PDF பில் & எக்செல் (.xlsx)',
    readyTitle: 'உங்கள் தினசரி பில்லிங்கை எளிதாக்க தயாரா?',
    readySub: 'மின்னஞ்சல் OTP அல்லது Google கணக்கில் இலவசமாகத் தொடங்கவும்.',
  },
};

export function LandingScreen() {
  const { state, navigate } = useApp();
  const t = COPY[state.lang];

  const [activeStep, setActiveStep] = useState<ShowcaseStepId>('scan');

  const steps: {
    id: ShowcaseStepId;
    title: string;
    desc: string;
    caption: string;
    image: string;
    alt: string;
    icon: typeof Camera;
  }[] = [
    {
      id: 'scan',
      title: t.step1Title,
      desc: t.step1Desc,
      caption: t.step1Caption,
      image: cleanBillDeskImg,
      alt: 'Open contractor work notebook beside calculator and clean A4 bill',
      icon: Camera,
    },
    {
      id: 'gps',
      title: t.step2Title,
      desc: t.step2Desc,
      caption: t.step2Caption,
      image: siteProofImg,
      alt: 'Contractor capturing a worksite progress photo on a smartphone',
      icon: MapPin,
    },
    {
      id: 'export',
      title: t.step3Title,
      desc: t.step3Desc,
      caption: t.step3Caption,
      image: heroWorksiteImg,
      alt: 'Yellow JCB excavator working at a sunlit South Indian construction site',
      icon: FileSpreadsheet,
    },
  ];

  const currentStep = steps.find((s) => s.id === activeStep) ?? steps[0];

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Top Navigation */}
      <header className="bg-surface/95 backdrop-blur-sm border-b border-outline sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2.5 rounded whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandMark size="lg" />
            <span className="font-headline text-title-lg font-bold text-primary tracking-tight">
              Bill Easierzz
            </span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[46px] px-4 sm:px-5 rounded-md bg-primary text-on-primary font-label text-label-md font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section with Bespoke Golden-Hour Photography */}
        <section className="relative overflow-hidden bg-primary text-white border-b border-outline">
          <img
            src={heroWorksiteImg}
            alt="Yellow JCB excavator working at a sunlit South Indian worksite"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d2847]/95 via-[#12355B]/75 to-[#12355B]/25" />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-22 lg:py-28">
            <div className="max-w-2xl flex flex-col gap-5 fade-up">
              <p className="text-label-md font-semibold text-amber tracking-wide">
                {t.kicker}
              </p>

              <h1 className="font-headline text-display-lg-mobile sm:text-[2.75rem] sm:leading-[1.12] font-bold text-white [text-wrap:balance]">
                {t.heroTitle}
              </h1>

              <p className="text-body-lg text-white/85 max-w-prose">
                {t.heroSub}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('auth')}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 rounded-md bg-amber text-on-amber font-label text-label-lg font-semibold hover:brightness-105 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <span>{t.ctaStart}</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 rounded-md bg-white/15 border border-white/30 text-white font-label text-label-lg font-semibold hover:bg-white/25 whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-xs"
                >
                  <Eye className="w-5 h-5" aria-hidden="true" />
                  <span>{t.ctaDemo}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive 3-Step Workflow Explorer */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="flex flex-col gap-2 mb-8">
            <h2 className="font-headline text-headline-lg font-bold text-on-surface [text-wrap:balance]">
              {t.howTitle}
            </h2>
            <p className="text-body-md text-muted max-w-prose">{t.howSub}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Step Selector List */}
            <div className="lg:col-span-5 flex flex-col divide-y divide-outline border-y border-outline">
              {steps.map((step) => {
                const Icon = step.icon;
                const active = step.id === activeStep;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveStep(step.id)}
                    className={`text-left py-5 px-4 transition-colors cursor-pointer flex items-start gap-4 ${
                      active
                        ? 'bg-primary-container/60'
                        : 'bg-transparent hover:bg-surface-container-low'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        active
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container text-primary'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex flex-col gap-1">
                      <h3
                        className={`font-title text-title-lg font-semibold ${
                          active ? 'text-primary' : 'text-on-surface'
                        }`}
                      >
                        {step.title}
                      </h3>
                      <p className="text-body-md text-muted">{step.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Step Visual Preview */}
            <div className="lg:col-span-7">
              <div
                key={currentStep.id}
                className="fade-up bg-surface border border-outline rounded-lg overflow-hidden shadow-sm"
              >
                <div className="aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-surface-container">
                  <img
                    src={currentStep.image}
                    alt={currentStep.alt}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-outline">
                  <div className="min-w-0">
                    <p className="font-title text-title-md font-semibold text-on-surface">
                      {currentStep.title}
                    </p>
                    <p className="text-body-md text-muted">{currentStep.caption}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-md bg-primary text-on-primary font-label text-label-md font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.openDemo}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clean Feature Grid & Final CTA */}
        <section className="bg-surface border-t border-outline">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-14 flex flex-col gap-10">
            <div>
              <h2 className="font-headline text-headline-md font-bold text-on-surface mb-6">
                {t.featTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { icon: Smartphone, label: t.feat1 },
                  { icon: MessageCircle, label: t.feat2 },
                  { icon: Languages, label: t.feat3 },
                  { icon: FileText, label: t.feat4 },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="card-lift bg-surface-container-low border border-outline rounded-md p-4 flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-md bg-surface border border-outline flex items-center justify-center text-primary shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-label text-label-md font-semibold text-on-surface">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-outline pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-lg font-bold text-on-surface">
                  {t.readyTitle}
                </h3>
                <p className="text-body-md text-muted">{t.readySub}</p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('auth')}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-md bg-primary text-on-primary font-label text-label-md font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer"
                >
                  <span>{t.ctaStart}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-background border-t border-outline py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-label-md text-muted">
          <div className="flex items-center gap-2">
            <BrandMark size="sm" />
            <span>Bill Easierzz · English &amp; தமிழ்</span>
          </div>
          <span>DD-MM-YYYY · ₹ Indian Rupees · India Time (IST)</span>
        </div>
      </footer>
    </div>
  );
}
