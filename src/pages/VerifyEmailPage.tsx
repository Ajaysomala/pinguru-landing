import React, { useState, useRef, useEffect } from 'react';
import PinGuruMark from '../components/PinGuruMark';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle, RefreshCw, ArrowRight, Check, Lock, Eye, EyeOff } from 'lucide-react';
import { verifyEmailOtp, resendEmailOtp, getMe } from '../lib/api';
import { useAuth } from '../App';
import '../styles/auth.css';
import '../styles/connect.css';
import { storage } from '../lib/storage';
import {
  getPendingRegistrationPassword,
  clearPendingRegistrationPassword,
} from '../lib/pendingRegistration';

const VerifyEmailPage: React.FC = () => {
  const navigate      = useNavigate();
  const { refresh }   = useAuth();
  const [params]      = useSearchParams();
  const email         = params.get('email') || storage.get('pg_verify_email') || '';

  const OTP_TTL = 4 * 60 + 32; // 4 min 32 sec — match your backend OTP expiry
  const [otp, setOtp]           = useState(['', '', '', '', '', '']);
  const [loading, setLoading]   = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(OTP_TTL);

  // The backend saves the account password at verification, so the
  // verify request must carry it. Coming straight from registration it
  // is in memory; after a refresh (or arriving here from sign-in) it is
  // gone on purpose — we never store it in the browser — and the user
  // enters it again below.
  const [pendingPassword] = useState(() => getPendingRegistrationPassword(email));
  const [enteredPassword, setEnteredPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const needsPasswordEntry = !pendingPassword;
  const effectivePassword = pendingPassword || enteredPassword;
  const passwordReady = effectivePassword.length >= 8;

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => { inputRefs.current[0]?.focus(); }, []);

  // OTP expiry countdown
  useEffect(() => {
    if (otpSecondsLeft <= 0) return;
    const t = setTimeout(() => setOtpSecondsLeft(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [otpSecondsLeft]);

  const otpExpired = otpSecondsLeft <= 0;
  const otpDisplay = otpExpired
    ? 'Code expired'
    : `${Math.floor(otpSecondsLeft / 60)}:${String(otpSecondsLeft % 60).padStart(2, '0')}`;

  useEffect(() => {
    if (resendCooldown > 0) {
      const t = setTimeout(() => setResendCooldown(v => v - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendCooldown]);

  const handleChange = (i: number, val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[i] = cleaned;
    setOtp(next);
    if (cleaned && i < 5) inputRefs.current[i + 1]?.focus();
    if (next.every(d => d)) handleVerify(next.join(''));
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) {
      inputRefs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6).split('');
    if (digits.length === 6) {
      setOtp(digits);
      setTimeout(() => handleVerify(digits.join('')), 50);
    }
  };

  const handleVerify = async (code: string) => {
    if (code.length !== 6 || loading) return;
    if (!passwordReady) {
      // Keep the code they typed; only the password is missing.
      setError('Please enter the password you want to use for this account (at least 8 characters), then tap Verify email.');
      passwordRef.current?.focus();
      return;
    }
    setLoading(true); setError('');
    try {
      await verifyEmailOtp(email, code, effectivePassword);
      clearPendingRegistrationPassword();
      setSuccess('Email verified! Setting up your workspace...');
      storage.remove('pg_verify_email');

      const status = await refresh();
      if (status === 'ok') {
        const profile = await getMe().catch(() => null);
        navigate(profile && profile.onboarding_complete !== false ? '/dashboard' : '/onboarding');
        return;
      }

      storage.set('pg_verified_email', email);
      setSuccess('Email verified! Redirecting to sign in...');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid or expired OTP');
      setOtp(['', '', '', '', '', '']);
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true); setError('');
    try {
      await resendEmailOtp(email);
      setSuccess('New OTP sent! Check your inbox.');
      setResendCooldown(60);
      setOtpSecondsLeft(OTP_TTL); // reset expiry countdown
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to resend OTP');
    } finally { setResending(false); }
  };

  const progress = Math.min(100, Math.max(0, (otp.filter(Boolean).length / 6) * 100));

  return (
    <div className="pgc-auth-centered pgc-page clear-auth">
      <div className="pgc-otp-card glass">
        <Link to="/" className="pgc-brand" style={{ justifyContent: 'center', marginBottom: 20 }}>
          <PinGuruMark size={40} />
          <span>PinGuru</span>
        </Link>

        <ol className="pgc-steps" aria-label="Account setup progress">
          <li className="pgc-step done">
            <span className="pgc-step-dot"><Check size={15} aria-hidden="true" /></span>
            <span className="pgc-step-label">Create account</span>
          </li>
          <li className="pgc-step current" aria-current="step">
            <span className="pgc-step-dot">2</span>
            <span className="pgc-step-label">Verify email</span>
          </li>
          <li className="pgc-step">
            <span className="pgc-step-dot">3</span>
            <span className="pgc-step-label">Set up</span>
          </li>
        </ol>

        <div className="pgc-otp-icon" aria-hidden="true"><Mail size={26} /></div>

        <h1 className="pgc-auth-heading">Check your email</h1>
        <p className="pgc-auth-sub" style={{ marginBottom: 8 }}>
          We sent a 6-digit code to
        </p>
        <p className="pgc-otp-email">{email}</p>
        <p className="help-text" style={{ marginTop: -12, marginBottom: 20 }}>
          {needsPasswordEntry
            ? 'Type the code below and enter your password, then tap Verify email.'
            : 'Type the code below — it verifies itself when all 6 digits are in.'}
          {' '}Can't find it? Check your spam or promotions folder.
        </p>

        {error && (
          <div className="pgc-alert pgc-alert-error" role="alert" style={{ textAlign: 'left' }}>
            <AlertCircle size={17} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="pgc-alert pgc-alert-success" role="status" style={{ textAlign: 'left' }}>
            <CheckCircle size={17} aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <div className="pgc-otp" onPaste={handlePaste} role="group" aria-label="6-digit verification code">
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={el => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={`Digit ${i + 1} of 6`}
              maxLength={1}
              className={digit ? 'filled' : ''}
              value={digit}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
              disabled={loading}
            />
          ))}
        </div>

        <div className="pgc-otp-progress">
          <div className="track" aria-hidden="true">
            <div className="fill" style={{ width: `${progress}%` }} />
          </div>
          <p className={otpExpired ? 'expired' : ''} aria-live="off">
            {otpExpired ? (
              <>This code has expired. Tap “Resend code” for a new one.</>
            ) : (
              <>Code expires in <strong>{otpDisplay}</strong></>
            )}
          </p>
        </div>

        {needsPasswordEntry ? (
          <div style={{ textAlign: 'left', marginBottom: 16 }}>
            <label htmlFor="verify-password" className="label-text">Your password</label>
            <div className="pgc-field">
              <span className="pgc-field-icon" aria-hidden="true"><Lock size={17} /></span>
              <input
                ref={passwordRef}
                type={showPassword ? 'text' : 'password'}
                id="verify-password"
                autoComplete="new-password"
                value={enteredPassword}
                onChange={(e) => setEnteredPassword(e.target.value)}
                placeholder="At least 8 characters"
                aria-describedby="verify-password-help"
                className="input-glass pgc-has-icon pgc-has-toggle"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="pgc-icon-btn"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            <p id="verify-password-help" className="help-text">
              For your security we don't save your password in this browser while
              you verify. Enter the password you want to use for this account —
              the one you chose when you signed up, if you already picked one.
              It is set on your account when you verify.
            </p>
          </div>
        ) : (
          <p className="help-text" style={{ marginBottom: 16 }}>
            The password you just chose will be set on your account when you
            verify. It isn't saved in this browser, so if you refresh this
            page we'll ask you to enter it again.
          </p>
        )}

        <button
          type="button"
          onClick={() => handleVerify(otp.join(''))}
          disabled={loading || otp.some(d => !d) || !passwordReady}
          className="neon-btn pgc-submit"
        >
          {loading ? (
            <>
              <span className="pgc-spinner" aria-hidden="true" />
              <span>Verifying…</span>
            </>
          ) : (
            <>
              <span>Verify email</span>
              <ArrowRight size={18} aria-hidden="true" />
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={resendCooldown > 0 || resending}
          className="ghost-btn pgc-resend"
        >
          <RefreshCw size={16} aria-hidden="true" className={resending ? 'animate-spin' : ''} />
          {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}
        </button>

        <p className="pgc-footer-note">
          Wrong email? <Link to="/register" className="pgc-link">Go back and fix it</Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyEmailPage;
