import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { LanguageToggle } from '../components/LanguageToggle';
import { useApp } from '../store';
import { sendEmailOtpSupabase } from '../supabase';
import type { BillLangPref, RateUnit } from '../types';

type OnboardingTab = 'signin' | 'step1' | 'step2' | 'step3';

const COPY = {
  en: {
    tabSignIn: 'Sign in',
    tabStep1: '1. Business',
    tabStep2: '2. Vehicle',
    tabStep3: '3. Customer',
    signInTitle: 'Sign in to your business',
    signInSub: 'One login per business. Powered by Supabase Auth.',
    googleBtn: 'Continue with Google',
    googleBusy: 'Redirecting to Google...',
    or: 'or',
    emailLabel: 'Email address',
    emailPlaceholder: 'Enter your email address',
    sendCode: 'Send 6-digit email code',
    sendingCode: 'Sending code...',
    otpSentTitle: 'Enter 6-digit code',
    otpSentTo: 'We sent a code to',
    changeEmail: 'Change',
    otpInputLabel: '6-digit email code',
    otpHint: 'Check your inbox (and spam folder) for the 6-digit code.',
    verifyCode: 'Verify & continue',
    verifyingCode: 'Verifying...',
    resendCode: 'Resend code',
    resendIn: 'Resend in',
    resent: 'New code sent',
    supabaseNotReadyTitle: 'Supabase setup needed',
    supabaseNotReadyBody:
      'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Settings → Secrets to turn on Google Sign-In, 6-digit email codes, and database sync.',
    signedInAs: 'Signed in as',
    signOut: 'Sign out',
    signInTrust: 'Your records and bills are isolated to your account with Supabase Row Level Security.',
    step1Of3: 'Step 1 of 3',
    step1Tag: 'Business',
    bizTitle: 'Your business details',
    bizSub: 'Printed at the top of your A4 bills and WhatsApp summaries.',
    bizNameLabel: 'Business name (shown on bills)',
    phoneLabel: 'Phone number',
    langPrefLabel: 'App & bill language',
    nextVehicle: 'Next: Add first vehicle',
    step2Of3: 'Step 2 of 3',
    step2Tag: 'Vehicle & rate',
    vehTitle: 'Add your first vehicle',
    vehSub: 'Used to calculate bills automatically. You can add more later.',
    vehNameLabel: 'Vehicle name & number',
    rateLabel: 'Default rate (₹)',
    unitLabel: 'Rate type',
    back: 'Back',
    nextCustomer: 'Next: Add customer',
    step3Of3: 'Step 3 of 3',
    step3Tag: 'Customer & site',
    custTitle: 'Add your first customer & site',
    custSub: 'Group work records and bills by customer and site.',
    custNameLabel: 'Customer name',
    projNameLabel: 'Project / site name',
    finish: 'Finish setup',
  },
  ta: {
    tabSignIn: 'உள்நுழைக',
    tabStep1: '1. நிறுவனம்',
    tabStep2: '2. வாகனம்',
    tabStep3: '3. வாடிக்கையாளர்',
    signInTitle: 'உங்கள் நிறுவனத்தில் உள்நுழைக',
    signInSub: 'ஒரு நிறுவனத்திற்கு ஒரு உள்நுழைவு. Supabase Auth மூலம்.',
    googleBtn: 'Google மூலம் தொடரவும்',
    googleBusy: 'Google-க்கு செல்கிறது...',
    or: 'அல்லது',
    emailLabel: 'மின்னஞ்சல் முகவரி',
    emailPlaceholder: 'உங்கள் மின்னஞ்சல் முகவரியை உள்ளிடவும்',
    sendCode: '6-இலக்க குறியீட்டை அனுப்பவும்',
    sendingCode: 'அனுப்பப்படுகிறது...',
    otpSentTitle: '6-இலக்க குறியீட்டை உள்ளிடவும்',
    otpSentTo: 'குறியீடு அனுப்பப்பட்ட முகவரி:',
    changeEmail: 'மாற்றுக',
    otpInputLabel: '6-இலக்க மின்னஞ்சல் குறியீடு',
    otpHint: 'உங்கள் மின்னஞ்சல் (மற்றும் Spam கோப்புறை) பார்க்கவும்.',
    verifyCode: 'சரிபார்த்து தொடரவும்',
    verifyingCode: 'சரிபார்க்கப்படுகிறது...',
    resendCode: 'மீண்டும் அனுப்புக',
    resendIn: 'மீண்டும் அனுப்ப',
    resent: 'புதிய குறியீடு அனுப்பப்பட்டது',
    supabaseNotReadyTitle: 'Supabase அமைப்பு தேவை',
    supabaseNotReadyBody:
      'Google உள்நுழைவு, மின்னஞ்சல் குறியீடு மற்றும் தரவுத்தளத்திற்கு Settings → Secrets-இல் VITE_SUPABASE_URL மற்றும் VITE_SUPABASE_ANON_KEY சேர்க்கவும்.',
    signedInAs: 'உள்நுழைந்துள்ளீர்கள்:',
    signOut: 'வெளியேறு',
    signInTrust: 'உங்கள் பதிவுகள் மற்றும் பில்கள் Supabase பாதுகாப்பில் இருக்கும்.',
    step1Of3: 'படி 1 / 3',
    step1Tag: 'நிறுவனம்',
    bizTitle: 'நிறுவன விவரங்கள்',
    bizSub: 'உங்கள் A4 பில்கள் மற்றும் WhatsApp சுருக்கங்களின் மேலே அச்சிடப்படும்.',
    bizNameLabel: 'நிறுவனத்தின் பெயர் (பில்லில் தோன்றும்)',
    phoneLabel: 'தொலைபேசி எண்',
    langPrefLabel: 'செயலி & பில் மொழி',
    nextVehicle: 'அடுத்து: வாகனம் சேர்க்கவும்',
    step2Of3: 'படி 2 / 3',
    step2Tag: 'வாகனம் & கட்டணம்',
    vehTitle: 'முதல் வாகனத்தைச் சேர்க்கவும்',
    vehSub: 'பில்களைத் தானாகக் கணக்கிடப் பயன்படும். பிறகு மேலும் சேர்க்கலாம்.',
    vehNameLabel: 'வாகனத்தின் பெயர் & எண்',
    rateLabel: 'இயல்புநிலை கட்டணம் (₹)',
    unitLabel: 'கட்டண வகை',
    back: 'பின்',
    nextCustomer: 'அடுத்து: வாடிக்கையாளர்',
    step3Of3: 'படி 3 / 3',
    step3Tag: 'வாடிக்கையாளர் & இடம்',
    custTitle: 'முதல் வாடிக்கையாளர் & இடம்',
    custSub: 'வேலைப் பதிவுகள் மற்றும் பில்களை வாடிக்கையாளர் மற்றும் இடத்தின்படி தொகுக்கவும்.',
    custNameLabel: 'வாடிக்கையாளர் பெயர்',
    projNameLabel: 'வேலை இடம் / திட்டம்',
    finish: 'அமைப்பை முடிக்கவும்',
  },
};

export function SignInOnboardingScreen() {
  const {
    state,
    authenticatedEmail,
    supabaseConfigured,
    signInWithGoogle,
    verifyEmailOtp,
    signOutUser,
    navigate,
    completeOnboarding,
  } = useApp();
  const t = COPY[state.lang];

  const isSignedIn = Boolean(authenticatedEmail);

  const [tab, setTab] = useState<OnboardingTab>(isSignedIn ? 'step1' : 'signin');
  const [email, setEmail] = useState('');
  const [otpVisible, setOtpVisible] = useState(false);
  const [otp, setOtp] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [resentMsg, setResentMsg] = useState(false);

  const [bizName, setBizName] = useState(state.business.name);
  const [phone, setPhone] = useState(state.business.phone);
  const [langPref, setLangPref] = useState<BillLangPref>(state.business.languagePref);

  const [vehName, setVehName] = useState(state.vehicles[0]?.name || '');
  const [vehRate, setVehRate] = useState(state.vehicles[0]?.rate ? String(state.vehicles[0].rate) : '');
  const [vehUnit, setVehUnit] = useState<RateUnit>(state.vehicles[0]?.unit || 'Per hour');

  const [custName, setCustName] = useState(state.customers[0]?.name || '');
  const [projName, setProjName] = useState(state.projects[0]?.name || '');

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  useEffect(() => {
    if (!isSignedIn && tab !== 'signin') {
      setTab('signin');
    } else if (isSignedIn && tab === 'signin') {
      setTab('step1');
    }
  }, [isSignedIn, tab]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In failed. Check your Supabase Google provider settings.'
      );
      setGoogleLoading(false);
    }
  };

  const requestEmailCode = async (isResend = false) => {
    setAuthError(null);
    setResentMsg(false);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    setSendingCode(true);
    try {
      await sendEmailOtpSupabase(cleanEmail);
      setOtp('');
      setOtpVisible(true);
      setCooldownSec(60);
      if (isResend) {
        setResentMsg(true);
        window.setTimeout(() => setResentMsg(false), 3000);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not send sign-in code. Check your Supabase email settings.'
      );
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyCode = async () => {
    setAuthError(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = otp.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setAuthError('Please enter the 6-digit code from your email.');
      return;
    }

    setVerifyingCode(true);
    try {
      const { onboardingCompleted } = await verifyEmailOtp(cleanEmail, cleanCode);
      setOtp('');
      setOtpVisible(false);
      if (onboardingCompleted) {
        navigate('home');
      } else {
        setTab('step1');
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Incorrect or expired code. Please try again.'
      );
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleFinish = () => {
    completeOnboarding(
      {
        name: bizName,
        phone,
        email: authenticatedEmail || email.trim(),
        languagePref: langPref,
      },
      { name: vehName, rate: Number(vehRate) || 0, unit: vehUnit },
      custName,
      projName
    );
  };

  const unitShort =
    vehUnit === 'Per trip' ? 'trip' : vehUnit === 'Per day' ? 'day' : vehUnit === 'Fixed' ? 'fixed' : 'hr';

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline sticky top-0 z-10">
        <div className="max-w-xl mx-auto px-4 min-h-[64px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2 min-h-[48px] rounded cursor-pointer"
          >
            <BrandMark size="sm" />
            <span className="font-headline text-title-lg font-bold text-primary whitespace-nowrap">
              Bill Easierzz
            </span>
          </button>
          <LanguageToggle />
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-6 flex flex-col gap-5">
        <nav
          aria-label="Setup steps"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-surface-container p-1 rounded-md border border-outline"
        >
          {(
            [
              ['signin', t.tabSignIn],
              ['step1', t.tabStep1],
              ['step2', t.tabStep2],
              ['step3', t.tabStep3],
            ] as [OnboardingTab, string][]
          ).map(([id, label]) => {
            const locked = id !== 'signin' && !isSignedIn;
            return (
              <button
                key={id}
                type="button"
                disabled={locked}
                onClick={() => setTab(id)}
                className={`min-h-[44px] px-2 rounded font-label text-label-md font-semibold whitespace-nowrap ${
                  tab === id
                    ? 'bg-surface text-primary border border-outline cursor-pointer'
                    : locked
                      ? 'text-muted/50 cursor-not-allowed'
                      : 'text-muted hover:text-on-surface cursor-pointer'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {isSignedIn && tab !== 'signin' && (
          <div className="bg-success-container border border-success/30 rounded-md px-3.5 py-2.5 flex items-center justify-between gap-2 text-on-success-container">
            <span className="text-label-md font-semibold truncate">
              {t.signedInAs} {authenticatedEmail}
            </span>
            <button
              type="button"
              onClick={() => {
                void signOutUser();
                setTab('signin');
              }}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded border border-success/40 bg-surface text-on-surface text-label-sm font-semibold shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.signOut}</span>
            </button>
          </div>
        )}

        {tab === 'signin' && (
          <section className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-4">
            <div>
              <h1 className="font-headline text-headline-md font-bold text-on-surface">
                {t.signInTitle}
              </h1>
              <p className="text-body-md text-muted mt-1">{t.signInSub}</p>
            </div>

            {!supabaseConfigured && (
              <div className="bg-warning-container border border-warning/40 rounded-md p-3 text-on-warning-container text-label-md flex flex-col gap-1">
                <p className="font-semibold">{t.supabaseNotReadyTitle}</p>
                <p>{t.supabaseNotReadyBody}</p>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="bg-error-container border border-error rounded-md p-3 flex items-start gap-2 text-on-error-container text-body-md"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={googleLoading || !supabaseConfigured}
              onClick={() => void handleGoogleSignIn()}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-lg font-semibold hover:bg-surface-container-low disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
            >
              {googleLoading ? (
                <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
              )}
              <span>{googleLoading ? t.googleBusy : t.googleBtn}</span>
            </button>

            <div className="flex items-center gap-3 text-label-md text-muted">
              <span className="flex-1 h-px bg-outline" />
              <span>{t.or}</span>
              <span className="flex-1 h-px bg-outline" />
            </div>

            {!otpVisible ? (
              <form
                className="flex flex-col gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void requestEmailCode(false);
                }}
              >
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    {t.emailLabel}
                  </span>
                  <input
                    type="email"
                    name="signin-email"
                    autoComplete="email"
                    value={email}
                    placeholder={t.emailPlaceholder}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setAuthError(null);
                    }}
                    className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                  />
                </label>

                <button
                  type="submit"
                  disabled={sendingCode || !supabaseConfigured}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
                >
                  {sendingCode ? (
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Mail className="w-5 h-5" aria-hidden="true" />
                  )}
                  <span>{sendingCode ? t.sendingCode : t.sendCode}</span>
                </button>
              </form>
            ) : (
              <form
                className="bg-surface-container-low border border-outline rounded-md p-4 flex flex-col gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleVerifyCode();
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-label text-label-lg font-semibold text-on-surface">
                      {t.otpSentTitle}
                    </p>
                    <p className="text-body-md text-muted mt-0.5">
                      {t.otpSentTo}{' '}
                      <span className="font-semibold text-on-surface break-all">{email}</span>
                    </p>
                    <p className="text-label-sm text-muted mt-1">{t.otpHint}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpVisible(false);
                      setOtp('');
                      setAuthError(null);
                    }}
                    className="min-h-[44px] px-2 text-label-md font-semibold text-primary underline shrink-0 cursor-pointer"
                  >
                    {t.changeEmail}
                  </button>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    {t.otpInputLabel}
                  </span>
                  <input
                    type="text"
                    name="email-otp-code"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="------"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setAuthError(null);
                    }}
                    className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-headline-md font-headline font-bold tracking-widest text-center tabular-nums"
                  />
                </label>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={verifyingCode || otp.length !== 6}
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {verifyingCode ? (
                      <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="w-5 h-5" aria-hidden="true" />
                    )}
                    <span>{verifyingCode ? t.verifyingCode : t.verifyCode}</span>
                  </button>
                  <button
                    type="button"
                    disabled={sendingCode || cooldownSec > 0}
                    onClick={() => void requestEmailCode(true)}
                    className="min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {resentMsg
                      ? t.resent
                      : cooldownSec > 0
                        ? `${t.resendIn} ${cooldownSec}s`
                        : t.resendCode}
                  </button>
                </div>
              </form>
            )}

            <div className="flex items-start gap-2 pt-3 border-t border-outline text-label-md text-muted">
              <ShieldCheck className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.signInTrust}</span>
            </div>
          </section>
        )}

        {tab === 'step1' && (
          <section className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md font-semibold text-primary">
                  {t.step1Of3}
                </span>
                <span className="text-label-md text-muted">{t.step1Tag}</span>
              </div>
              <div className="grid grid-cols-3 gap-1" aria-hidden="true">
                <div className="h-1.5 rounded-full bg-primary" />
                <div className="h-1.5 rounded-full bg-surface-container-high" />
                <div className="h-1.5 rounded-full bg-surface-container-high" />
              </div>
            </div>

            <div>
              <h1 className="font-headline text-headline-md font-bold text-on-surface">
                {t.bizTitle}
              </h1>
              <p className="text-body-md text-muted mt-1">{t.bizSub}</p>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.bizNameLabel}
              </span>
              <input
                type="text"
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.phoneLabel}
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.langPrefLabel}
              </span>
              <select
                value={langPref}
                onChange={(e) => setLangPref(e.target.value as BillLangPref)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="both">English + தமிழ்</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => setTab('step2')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
            >
              <span>{t.nextVehicle}</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </section>
        )}

        {tab === 'step2' && (
          <section className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md font-semibold text-primary">
                  {t.step2Of3}
                </span>
                <span className="text-label-md text-muted">{t.step2Tag}</span>
              </div>
              <div className="grid grid-cols-3 gap-1" aria-hidden="true">
                <div className="h-1.5 rounded-full bg-primary" />
                <div className="h-1.5 rounded-full bg-primary" />
                <div className="h-1.5 rounded-full bg-surface-container-high" />
              </div>
            </div>

            <div>
              <h1 className="font-headline text-headline-md font-bold text-on-surface">
                {t.vehTitle}
              </h1>
              <p className="text-body-md text-muted mt-1">{t.vehSub}</p>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.vehNameLabel}
              </span>
              <input
                type="text"
                value={vehName}
                onChange={(e) => setVehName(e.target.value)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  {t.rateLabel}
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={vehRate}
                  onChange={(e) => setVehRate(e.target.value)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  {t.unitLabel}
                </span>
                <select
                  value={vehUnit}
                  onChange={(e) => setVehUnit(e.target.value as RateUnit)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                >
                  <option value="Per hour">Per hour</option>
                  <option value="Per day">Per day</option>
                  <option value="Per trip">Per trip</option>
                  <option value="Fixed">Fixed</option>
                </select>
              </label>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setTab('step1')}
                className="min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
              >
                {t.back}
              </button>
              <button
                type="button"
                onClick={() => setTab('step3')}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
              >
                <span>{t.nextCustomer}</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {tab === 'step3' && (
          <section className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md font-semibold text-primary">
                  {t.step3Of3}
                </span>
                <span className="text-label-md text-muted">{t.step3Tag}</span>
              </div>
              <div className="grid grid-cols-3 gap-1" aria-hidden="true">
                <div className="h-1.5 rounded-full bg-primary" />
                <div className="h-1.5 rounded-full bg-primary" />
                <div className="h-1.5 rounded-full bg-primary" />
              </div>
            </div>

            <div>
              <h1 className="font-headline text-headline-md font-bold text-on-surface">
                {t.custTitle}
              </h1>
              <p className="text-body-md text-muted mt-1">{t.custSub}</p>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.custNameLabel}
              </span>
              <input
                type="text"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.projNameLabel}
              </span>
              <input
                type="text"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>

            <div className="bg-primary-container rounded px-3 py-2.5 flex items-center gap-2 text-label-md font-semibold text-on-primary-container">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {state.lang === 'ta' ? 'தயார்' : 'Ready'}: {bizName || '—'} • {vehName || '—'}
                {vehRate ? ` (₹${Number(vehRate).toLocaleString('en-IN')}/${unitShort})` : ''}
              </span>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setTab('step2')}
                className="min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
              >
                {t.back}
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
              >
                <Check className="w-5 h-5" aria-hidden="true" />
                <span>{t.finish}</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
