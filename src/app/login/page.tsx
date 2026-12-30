'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { HERO_FRAMES } from '@/data/heroFrames';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { signupSchema, extractZodFieldErrors } from '@/lib/validation/storefront-schemas';
import {
  clearAuthNextCookie,
  readAuthNextCookie,
  sanitizeAuthRedirect,
  setAuthNextCookie,
} from '@/lib/auth-redirect';
import './login-editorial.css';

function LoginForm() {
  // The film only plays beside the form on wide screens; phones never fetch it.
  const [showFilm, setShowFilm] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 961px) and (prefers-reduced-motion: no-preference)');
    const update = () => setShowFilm(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loginWithEmail, signUpWithEmail, logout, signInWithGoogle } = useApp();

  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const rawRedirect = (searchParams.get('redirect') || searchParams.get('next') || '').trim();
  const redirectUrl = rawRedirect
    ? sanitizeAuthRedirect(rawRedirect, '/account')
    : sanitizeAuthRedirect(readAuthNextCookie(), '/account');
  const isDealerLogin = redirectUrl.startsWith('/wholesale') || redirectUrl.startsWith('/b2b');

  // Persist explicit ?redirect=... intent across refreshes / OAuth round-trips
  useEffect(() => {
    if (rawRedirect) {
      setAuthNextCookie(sanitizeAuthRedirect(rawRedirect, '/account'));
    }
  }, [rawRedirect]);

  useEffect(() => {
    const errorParam = searchParams.get('error');
    if (errorParam) {
      const errorMap: Record<string, string> = {
        auth_failed: 'Authentication could not be completed. Please try again.',
        unverified_email: 'Your Google email is not verified. Please verify your Google account before signing in.',
        no_code: 'No authorization code returned from Google. Please try again.',
      };
      setErrorMessage(errorMap[errorParam] || decodeURIComponent(errorParam));
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      clearAuthNextCookie();
      router.replace(redirectUrl);
    }
  }, [user, redirectUrl, router]);

  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setIsGoogleLoading(true);

    try {
      const res = await signInWithGoogle(redirectUrl);
      if (res?.error) {
        setErrorMessage(res.error);
        setIsGoogleLoading(false);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to initialize Google sign-in.');
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setFieldErrors({});

    const trimmedEmail = email.trim();

    if (mode === 'up') {
      const parsed = signupSchema.safeParse({
        fullName,
        email: trimmedEmail,
        password,
        confirmPassword,
      });
      if (!parsed.success) {
        const errs = extractZodFieldErrors(parsed);
        setFieldErrors(errs);
        setErrorMessage(Object.values(errs)[0] || 'Please check the highlighted fields.');
        return;
      }

      setLoading(true);
      const res = await signUpWithEmail(trimmedEmail, password, fullName.trim());
      setLoading(false);

      if (res.error) {
        setErrorMessage(res.error);
      } else if (res.requiresEmailConfirmation) {
        setInfoMessage('Verification email sent! Check your inbox to confirm your account.');
      } else {
        clearAuthNextCookie();
        router.replace(redirectUrl);
      }
    } else {
      setLoading(true);
      const res = await loginWithEmail(trimmedEmail, password);
      setLoading(false);

      if (res.error) {
        setErrorMessage(res.error);
      } else {
        clearAuthNextCookie();
        router.replace(redirectUrl);
      }
    }
  };

  return (
    <div className="sv-auth-shell" id="v-login" role="main">
      {/* LEFT: Sculpted Obsidian Video Panel */}
      <div className="sv-auth-visual">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HERO_FRAMES[0]}
          alt=""
          aria-hidden="true"
          className="sv-auth-video"
        />
        {showFilm && (
          <video
            className="sv-auth-video"
            src="/hero-desktop.mp4"
            poster={HERO_FRAMES[0]}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload noplaybackrate noremoteplayback"
            onContextMenu={(e) => e.preventDefault()}
            aria-hidden="true"
          />
        )}
        <div className="sv-auth-shade" />

        <div className="sv-auth-vis-top">
          <Link href="/" className="sv-auth-logo" aria-label="CARXEN Homepage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.webp" alt="CARXEN" />
          </Link>
        </div>

        <div className="sv-auth-vis-foot">
          <span className="sv-auth-kicker">
            <i />
            <span>Precision Automotive Craft</span>
          </span>
          <h2 className="sv-auth-vis-h2">
            Parts that fit your car<span style={{ color: 'var(--cx-text-brand)' }}>.</span>
          </h2>
          <p className="sv-auth-vis-sub">
            Save your vehicle in My Garage, track factory-direct orders, and get guaranteed OEM fitment across 100+ models.
          </p>
          <div className="sv-auth-trust-pills">
            <span className="sv-auth-trust-pill">Free shipping over ₹1,499</span>
            <span className="sv-auth-trust-pill">2-Year Warranty</span>
            <span className="sv-auth-trust-pill">Precision Custom Fit</span>
          </div>
        </div>
      </div>

      {/* RIGHT: Sculpted White Editorial Auth Card */}
      <div className="sv-auth-panel">
        <button
          type="button"
          className="sv-auth-close"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              router.back();
            } else {
              router.push('/');
            }
          }}
          aria-label="Close"
        >
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div className="sv-auth-form-wrap">
          <div className="sv-auth-mobile-logo">
            <Link href="/" aria-label="CARXEN Homepage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.webp" alt="CARXEN" />
            </Link>
          </div>

          {user ? (
            <div
              style={{
                background: 'var(--cx-ink-50)',
                border: '1px solid rgba(14, 15, 18, 0.08)',
                borderRadius: 'var(--cx-radius-xl)',
                padding: '28px 24px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: 'var(--cx-ink-950)',
                  color: 'var(--cx-on-dark)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  fontWeight: 700,
                  margin: '0 auto 16px',
                }}
              >
                {(user.name[0] || 'D').toUpperCase()}
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '6px', letterSpacing: '-0.02em' }}>
                Already signed in
              </h3>
              <p style={{ fontSize: '14px', color: 'rgba(14, 15, 18,0.6)', marginBottom: '4px' }}>
                Signed in as <strong>{user.name}</strong>
              </p>
              {user.email && (
                <p style={{ fontSize: '13px', color: 'rgba(14, 15, 18,0.5)', marginBottom: '20px' }}>
                  {user.email}
                </p>
              )}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="sv-auth-submit"
                  onClick={() => router.push(redirectUrl)}
                  style={{ marginTop: 0, flex: 1 }}
                >
                  Continue to {redirectUrl.includes('checkout') ? 'Checkout' : 'Account'}
                </button>
                <button
                  type="button"
                  className="sv-auth-google"
                  onClick={() => logout()}
                  style={{ flex: 1 }}
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {isDealerLogin && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '5px 12px',
                    background: 'var(--cx-ink-950)',
                    color: 'var(--cx-on-dark)',
                    borderRadius: 'var(--cx-radius-pill)',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '12px',
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--cx-red-500)' }} />
                  <span>Authorized Dealer Portal Sign In</span>
                </div>
              )}
              {redirectUrl.includes('checkout') && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 12px',
                    background: 'rgba(226, 35, 26, 0.1)',
                    color: 'var(--cx-text-brand)',
                    borderRadius: 'var(--cx-radius-pill)',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '12px',
                  }}
                >
                  <span>Sign in required to place order</span>
                </div>
              )}
              {redirectUrl.includes('ppRv') && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 12px',
                    background: 'var(--cx-amber-100)',
                    color: 'var(--cx-text-warning)',
                    borderRadius: 'var(--cx-radius-pill)',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '12px',
                  }}
                >
                  <span>Sign in required to write a review</span>
                </div>
              )}

              <h1 className="sv-auth-title">
                {mode === 'up' ? 'Create account.' : 'Welcome back.'}
              </h1>
              <p className="sv-auth-subtitle">
                {mode === 'up'
                  ? 'Join CarXen for saved garage fitment and faster checkout.'
                  : 'Sign in to access your orders, saved cars, and wishlist.'}
              </p>

              <div className="sv-auth-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'in'}
                  className={`sv-auth-tab ${mode === 'in' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('in');
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'up'}
                  className={`sv-auth-tab ${mode === 'up' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('up');
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                >
                  Sign up
                </button>
              </div>

              {errorMessage && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--cx-radius-lg)',
                    background: 'var(--cx-red-50)',
                    border: '1px solid var(--cx-red-200)',
                    color: 'var(--cx-text-brand)',
                    fontSize: '13px',
                    lineHeight: '1.45',
                    marginBottom: '14px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ flexShrink: 0, marginTop: '2px' }}
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{errorMessage}</span>
                </div>
              )}

              {infoMessage && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--cx-radius-lg)',
                    background: 'var(--cx-green-50)',
                    border: '1px solid var(--cx-green-200)',
                    color: 'var(--cx-green-700)',
                    fontSize: '13px',
                    lineHeight: '1.45',
                    marginBottom: '14px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ flexShrink: 0, marginTop: '2px' }}
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <span>{infoMessage}</span>
                </div>
              )}

              <div className="sv-auth-fields">
                {mode === 'up' && (
                  <input
                    className="sv-auth-input"
                    type="text"
                    placeholder="Full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoComplete="name"
                    required
                  />
                )}

                <input
                  className="sv-auth-input"
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />

                <PasswordInput
                  id="login-password"
                  inputClassName="sv-auth-input"
                  placeholder={mode === 'up' ? 'Password (min. 6 characters)' : 'Password'}
                  value={password}
                  showStrength={mode === 'up'}
                  error={fieldErrors.password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                  }}
                  autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
                  required
                />

                {mode === 'up' && (
                  <PasswordInput
                    id="login-confirm-password"
                    inputClassName="sv-auth-input"
                    placeholder="Confirm password"
                    value={confirmPassword}
                    error={fieldErrors.confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                    }}
                    autoComplete="new-password"
                  />
                )}
              </div>

              <button
                className="sv-auth-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span
                      style={{
                        width: '16px',
                        height: '16px',
                        border: '2px solid rgba(255, 255, 255,0.3)',
                        borderTopColor: 'var(--cx-white)',
                        borderRadius: '50%',
                        display: 'inline-block',
                        animation: 'spin 0.8s linear infinite',
                      }}
                    />
                    <span>{mode === 'up' ? 'Creating account...' : 'Logging in...'}</span>
                  </>
                ) : mode === 'up' ? (
                  'Create account'
                ) : (
                  'Log in'
                )}
              </button>

              <div className="sv-auth-divider">or</div>

              <button
                className="sv-auth-google"
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading || isGoogleLoading}
              >
                {isGoogleLoading ? (
                  <span
                    style={{
                      width: '18px',
                      height: '18px',
                      border: '2px solid rgba(0, 0, 0,0.15)',
                      borderTopColor: 'var(--cx-red-500)',
                      borderRadius: '50%',
                      display: 'inline-block',
                      animation: 'spin 0.8s linear infinite',
                    }}
                  />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.6a4.8 4.8 0 0 1-2 3.1v2.6h3.3c2-1.8 3.1-4.4 3.1-7.5z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 22c2.7 0 5-.9 6.6-2.4l-3.3-2.6c-.9.6-2 1-3.3 1-2.6 0-4.7-1.7-5.5-4.1H3.1v2.6A10 10 0 0 0 12 22z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M6.5 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.5 14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.5 10c.8-2.4 2.9-4.1 5.5-4.1z"
                    />
                  </svg>
                )}
                <span>
                  {isGoogleLoading
                    ? 'Connecting to Google...'
                    : mode === 'up'
                    ? 'Sign up with Google'
                    : 'Continue with Google'}
                </span>
              </button>

              <p className="sv-auth-legal">
                By continuing, you agree to CarXen&apos;s{' '}
                <Link href="/terms">Terms of Service</Link> and acknowledge our{' '}
                <Link href="/privacy">Privacy Policy</Link>.
              </p>

              <p className="sv-auth-browse">
                Want to explore first?{' '}
                <Link href="/shop">Browse catalog without signing in</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'grid',
            placeItems: 'center',
            height: '100vh',
            background: 'var(--cx-ink-50)',
            color: 'var(--cx-text)',
          }}
        >
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
