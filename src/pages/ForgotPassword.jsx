import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function ForgotPassword() {
  // Step tracker: 1=email, 2=code, 3=new password, 4=success
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const navigate = useNavigate();

  // Countdown timer for resend code
  useEffect(() => {
    if (resendTimer > 0) {
      const t = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendTimer]);

  // ─── STEP 1: Email submit ───
  function handleSendEmail(e) {
    e.preventDefault();
    setError('');

    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      setStep(2);
      setResendTimer(60);
    }, 1000);
  }

  // ─── STEP 2: Code input handlers ───
  function handleCodeChange(index, value) {
    if (!/^\d*$/.test(value)) return; // numbers only
    const newCode = [...code];
    newCode[index] = value.slice(-1); // last char only
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      const next = document.getElementById(`code-${index + 1}`);
      if (next) next.focus();
    }
  }

  function handleCodeKeyDown(index, e) {
    // Backspace goes to previous
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      const prev = document.getElementById(`code-${index - 1}`);
      if (prev) prev.focus();
    }
  }

  function handleCodePaste(e) {
    e.preventDefault();
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newCode = paste.split('').concat(Array(6).fill('')).slice(0, 6);
    setCode(newCode);
    if (paste.length === 6) {
      document.getElementById('code-5')?.focus();
    }
  }

  function handleVerifyCode(e) {
    e.preventDefault();
    setError('');
    const codeStr = code.join('');

    if (codeStr.length !== 6) {
      setError('Please enter the full 6-digit code');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      // For demo: any 6-digit code works. Real backend would validate.
      setStep(3);
    }, 800);
  }

  function handleResendCode() {
    if (resendTimer > 0) return;
    setResendTimer(60);
    setCode(['', '', '', '', '', '']);
    setError('');
    // Simulate API call to resend
  }

  // ─── STEP 3: New password ───
  const passwordStrength = (() => {
    if (newPassword.length === 0) return null;
    if (newPassword.length < 6) return 'weak';
    if (newPassword.length < 10) return 'moderate';
    return 'strong';
  })();

  const strengthData = {
    weak: { color: '#ff4f7b', width: '30%', label: 'Weak' },
    moderate: { color: '#ffb938', width: '65%', label: 'Moderate' },
    strong: { color: '#4ade80', width: '100%', label: 'Strong ✓' },
  };

  function handleResetPassword(e) {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep(4);
    }, 1000);
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* LEFT — BRANDING */}
      <div className="hidden lg:flex flex-col justify-center p-14 bg-gradient-to-br from-ink via-ink-2 to-ink-3 border-r border-mint-dim relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-mint-dim via-transparent to-sky/5 pointer-events-none" />
        <div className="relative">
          <div className="font-display font-bold text-xl text-mint flex items-center gap-2 mb-12">
            <span className="w-2 h-2 rounded-full bg-mint animate-pulse" />
            MediHealth Predict
          </div>

          <h1 className="font-display font-bold text-5xl leading-tight mb-5">
            <span className="text-mint">Reset</span> your<br />
            password<br />
            securely.
          </h1>

          <p className="text-sub leading-relaxed max-w-sm mb-8">
            We'll send a 6-digit verification code to your email to confirm it's you.
            Then you can set a new password and get back to your dashboard.
          </p>

          {/* PROGRESS STEPS */}
          <div className="space-y-3">
            <ProgressStep num="1" label="Enter your email" active={step >= 1} done={step > 1} />
            <ProgressStep num="2" label="Verify with code" active={step >= 2} done={step > 2} />
            <ProgressStep num="3" label="Create new password" active={step >= 3} done={step > 3} />
            <ProgressStep num="4" label="All done — sign in" active={step === 4} done={false} />
          </div>
        </div>
      </div>

      {/* RIGHT — FORM */}
      <div className="flex items-center justify-center p-8 bg-ink-2 overflow-y-auto">
        <div className="w-full max-w-md">
          {/* TOP STEP INDICATOR */}
          <div className="flex items-center gap-2 mb-8 max-w-xs mx-auto">
            <StepDot number="1" active={step >= 1} done={step > 1} />
            <StepLine done={step > 1} />
            <StepDot number="2" active={step >= 2} done={step > 2} />
            <StepLine done={step > 2} />
            <StepDot number="3" active={step >= 3} done={step > 3} />
          </div>

          {/* STEP 1 — EMAIL */}
          {step === 1 && (
            <form onSubmit={handleSendEmail}>
              <div className="text-center mb-7">
                <div className="text-5xl mb-4">📧</div>
                <h2 className="font-display font-bold text-3xl mb-2">
                  Forgot password?
                </h2>
                <p className="text-sm text-sub">
                  No worries — enter your email and we'll send you a verification code.
                </p>
              </div>

              {error && <ErrorBanner message={error} />}

              <div className="mb-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoFocus
                    className="w-full pl-11 pr-3.5 py-3 bg-ink-3 border border-mint-dim rounded-lg text-white focus:border-mint focus:ring-2 focus:ring-mint/10 outline-none transition"
                  />
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sub pointer-events-none">
                    ✉️
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-mint text-ink font-bold py-3 rounded-xl hover:bg-mint/90 transition shadow-lg shadow-mint/20 disabled:opacity-60"
              >
                {loading ? 'Sending code...' : 'Send Verification Code →'}
              </button>

              <BackToLogin />
            </form>
          )}

          {/* STEP 2 — CODE VERIFICATION */}
          {step === 2 && (
            <form onSubmit={handleVerifyCode}>
              <div className="text-center mb-7">
                <div className="text-5xl mb-4">🔐</div>
                <h2 className="font-display font-bold text-3xl mb-2">
                  Check your email
                </h2>
                <p className="text-sm text-sub">
                  We sent a 6-digit code to<br />
                  <span className="text-mint font-semibold">{email}</span>
                </p>
              </div>

              {error && <ErrorBanner message={error} />}

              <div className="mb-3">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-3 text-center">
                  Enter Verification Code
                </label>
                <div className="flex justify-center gap-2">
                  {code.map((digit, i) => (
                    <input
                      key={i}
                      id={`code-${i}`}
                      type="text"
                      inputMode="numeric"
                      maxLength="1"
                      value={digit}
                      onChange={(e) => handleCodeChange(i, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(i, e)}
                      onPaste={i === 0 ? handleCodePaste : undefined}
                      autoFocus={i === 0}
                      className="w-12 h-14 text-center text-2xl font-bold bg-ink-3 border border-mint-dim rounded-lg text-white focus:border-mint focus:ring-2 focus:ring-mint/10 outline-none transition"
                    />
                  ))}
                </div>
                <p className="text-xs text-muted text-center mt-3">
                  Tip: You can paste the entire code at once
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-mint text-ink font-bold py-3 rounded-xl hover:bg-mint/90 transition shadow-lg shadow-mint/20 disabled:opacity-60 mt-4"
              >
                {loading ? 'Verifying...' : 'Verify Code →'}
              </button>

              {/* Resend */}
              <div className="text-center mt-5">
                <p className="text-xs text-sub mb-2">Didn't receive the code?</p>
                {resendTimer > 0 ? (
                  <p className="text-xs text-muted">
                    Resend in <span className="text-mint font-bold">{resendTimer}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className="text-xs text-mint font-semibold hover:underline"
                  >
                    Resend code
                  </button>
                )}
              </div>

              {/* Back to email */}
              <button
                type="button"
                onClick={() => { setStep(1); setError(''); setCode(['', '', '', '', '', '']); }}
                className="w-full text-center text-xs text-sub hover:text-mint transition mt-4"
              >
                ← Use a different email
              </button>
            </form>
          )}

          {/* STEP 3 — NEW PASSWORD */}
          {step === 3 && (
            <form onSubmit={handleResetPassword}>
              <div className="text-center mb-7">
                <div className="text-5xl mb-4">🔑</div>
                <h2 className="font-display font-bold text-3xl mb-2">
                  Create new password
                </h2>
                <p className="text-sm text-sub">
                  Make it strong! Use at least 8 characters with letters and numbers.
                </p>
              </div>

              {error && <ErrorBanner message={error} />}

              {/* New password */}
              <div className="mb-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-2">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    autoFocus
                    className="w-full pl-11 pr-11 py-3 bg-ink-3 border border-mint-dim rounded-lg text-white focus:border-mint focus:ring-2 focus:ring-mint/10 outline-none transition"
                  />
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sub pointer-events-none">
                    🔒
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-sub hover:text-mint"
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
                {passwordStrength && (
                  <>
                    <div className="h-1 bg-ink-3 rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: strengthData[passwordStrength].width,
                          background: strengthData[passwordStrength].color,
                        }}
                      />
                    </div>
                    <div
                      className="text-[11px] mt-1.5 font-medium"
                      style={{ color: strengthData[passwordStrength].color }}
                    >
                      Strength: {strengthData[passwordStrength].label}
                    </div>
                  </>
                )}
              </div>

              {/* Confirm password */}
              <div className="mb-5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-2">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`w-full pl-11 pr-3.5 py-3 bg-ink-3 border rounded-lg text-white focus:ring-2 outline-none transition ${
                      confirmPassword && confirmPassword !== newPassword
                        ? 'border-rose focus:ring-rose/10 focus:border-rose'
                        : confirmPassword && confirmPassword === newPassword
                        ? 'border-sage focus:ring-sage/10 focus:border-sage'
                        : 'border-mint-dim focus:ring-mint/10 focus:border-mint'
                    }`}
                  />
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sub pointer-events-none">
                    🔒
                  </span>
                </div>
                {confirmPassword && confirmPassword !== newPassword && (
                  <p className="text-[11px] text-rose mt-1.5">
                    ⚠️ Passwords don't match
                  </p>
                )}
                {confirmPassword && confirmPassword === newPassword && (
                  <p className="text-[11px] text-sage mt-1.5">
                    ✓ Passwords match
                  </p>
                )}
              </div>

              {/* Password rules */}
              <div className="bg-ink-3 border border-mint-dim rounded-lg p-3 mb-5 space-y-1">
                <p className="text-[11px] text-sub font-bold uppercase tracking-wider mb-2">
                  Password should have:
                </p>
                <Rule met={newPassword.length >= 8} text="At least 8 characters" />
                <Rule met={/[A-Z]/.test(newPassword)} text="One uppercase letter" />
                <Rule met={/[0-9]/.test(newPassword)} text="One number" />
                <Rule met={/[^A-Za-z0-9]/.test(newPassword)} text="One special character" />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-mint text-ink font-bold py-3 rounded-xl hover:bg-mint/90 transition shadow-lg shadow-mint/20 disabled:opacity-60"
              >
                {loading ? 'Resetting...' : 'Reset Password →'}
              </button>
            </form>
          )}

          {/* STEP 4 — SUCCESS */}
          {step === 4 && (
            <div className="text-center">
              <div className="w-24 h-24 mx-auto mb-5 rounded-full bg-mint-dim border-2 border-mint flex items-center justify-center text-5xl animate-pulse">
                ✓
              </div>
              <h2 className="font-display font-bold text-3xl mb-2">
                Password reset!
              </h2>
              <p className="text-sm text-sub mb-7 max-w-xs mx-auto">
                Your password has been successfully reset. You can now sign in with your new password.
              </p>

              <button
                onClick={() => navigate('/login')}
                className="w-full bg-mint text-ink font-bold py-3 rounded-xl hover:bg-mint/90 transition shadow-lg shadow-mint/20"
              >
                Continue to Sign In →
              </button>

              <Link
                to="/"
                className="inline-block mt-5 text-xs text-sub hover:text-mint transition"
              >
                ← Back to Home
              </Link>
            </div>
          )}

          {/* BACK TO LOGIN — show on steps 1 & 2 */}
          {(step === 1 || step === 2) && step !== 1 && (
            <div className="text-center mt-6 pt-5 border-t border-mint-dim">
              <Link
                to="/login"
                className="text-xs text-sub hover:text-mint transition"
              >
                ← Back to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// HELPER COMPONENTS
// ============================================================

function StepDot({ number, active, done }) {
  if (done) {
    return (
      <div className="w-8 h-8 rounded-full bg-mint-dim border-2 border-mint flex items-center justify-center text-xs font-bold text-mint shrink-0">
        ✓
      </div>
    );
  }
  return (
    <div
      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition ${
        active
          ? 'bg-mint text-ink'
          : 'bg-ink-3 border border-mint-dim text-muted'
      }`}
    >
      {number}
    </div>
  );
}

function StepLine({ done }) {
  return (
    <div
      className={`flex-1 h-px transition ${done ? 'bg-mint' : 'bg-mint-dim'}`}
    />
  );
}

function ProgressStep({ num, label, active, done }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition ${
          done
            ? 'bg-mint-dim border-2 border-mint text-mint'
            : active
            ? 'bg-mint text-ink'
            : 'bg-ink-3 border border-mint-dim text-muted'
        }`}
      >
        {done ? '✓' : num}
      </div>
      <span
        className={`text-sm transition ${
          active || done ? 'text-white font-medium' : 'text-muted'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function ErrorBanner({ message }) {
  return (
    <div className="mb-4 px-4 py-3 bg-rose/10 border border-rose/30 rounded-lg text-rose text-sm flex items-center gap-2">
      ⚠️ {message}
    </div>
  );
}

function Rule({ met, text }) {
  return (
    <div className={`text-[11px] flex items-center gap-2 ${met ? 'text-sage' : 'text-muted'}`}>
      <span>{met ? '✓' : '○'}</span>
      {text}
    </div>
  );
}

function BackToLogin() {
  return (
    <div className="text-center mt-6 pt-5 border-t border-mint-dim">
      <Link to="/login" className="text-xs text-sub hover:text-mint transition">
        ← Back to Sign In
      </Link>
    </div>
  );
}