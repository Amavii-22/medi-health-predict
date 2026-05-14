import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';

export default function Login() {
  const [form, setForm] = useState({
    email: '',
    password: '',
    remember: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Only check that fields are filled — NO password length check
    if (!form.email || !form.password) {
      setError('Please fill in all fields');
      return;
    }

    if (!form.email.includes('@')) {
      setError('Please enter a valid email');
      return;
    }

    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', {
        email: form.email,
        password: form.password,
      });

      // Save token and user info
      localStorage.setItem('jwt', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Auto-redirect based on user role
      const role = data.user?.role;
      if (['super_admin', 'hospital_admin'].includes(role)) {
        navigate('/admin');
      } else if (['doctor', 'nurse', 'lab_technician'].includes(role)) {
        navigate('/staff');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      // Backend returns "Invalid email or password" for any failure
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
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
            Your personal<br />
            <span className="text-mint">health intelligence</span><br />
            starts here.
          </h1>

          <p className="text-sub leading-relaxed max-w-sm mb-8">
            Sign in to access your multi-disease risk reports, AI chatbot, trend analytics, and personalised lifestyle recommendations.
          </p>

          <div className="space-y-4">
            <FeatureItem icon="🧬" text="Multi-disease risk prediction in seconds" />
            <FeatureItem icon="💬" text="VitaBot AI explains every result" />
            <FeatureItem icon="📈" text="Health risk trends tracked over time" />
            <FeatureItem icon="🔒" text="Your data encrypted & private" />
          </div>
        </div>
      </div>

      {/* RIGHT — LOGIN FORM */}
      <div className="flex items-center justify-center p-8 bg-ink-2 overflow-y-auto">
        <form onSubmit={handleSubmit} className="w-full max-w-md">
          <h2 className="font-display font-bold text-3xl mb-2 text-center">
            Welcome back
          </h2>
          <p className="text-sm text-sub mb-7 text-center">
            No account?{' '}
            <Link to="/register" className="text-mint font-semibold hover:underline">
              Create one free →
            </Link>
          </p>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mb-4 px-4 py-3 bg-rose/10 border border-rose/30 rounded-lg text-rose text-sm flex items-center gap-2">
              ⚠️ {error}
            </div>
          )}

          {/* EMAIL */}
          <div className="mb-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-2">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full pl-11 pr-3.5 py-3 bg-ink-3 border border-mint-dim rounded-lg text-white focus:border-mint focus:ring-2 focus:ring-mint/10 outline-none transition"
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sub pointer-events-none">
                ✉️
              </span>
            </div>
          </div>

          {/* PASSWORD */}
          <div className="mb-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
                className="w-full pl-11 pr-11 py-3 bg-ink-3 border border-mint-dim rounded-lg text-white focus:border-mint focus:ring-2 focus:ring-mint/10 outline-none transition"
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sub pointer-events-none">
                🔒
              </span>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-sub hover:text-mint transition"
              >
                {showPassword ? '🙈 Hide' : '👁️ Show'}
              </button>
            </div>
          </div>

          {/* REMEMBER + FORGOT */}
          <div className="flex justify-between items-center mb-5 -mt-1">
            <label className="flex items-center gap-2 text-xs text-sub cursor-pointer hover:text-white transition">
              <input
                type="checkbox"
                checked={form.remember}
                onChange={(e) => setForm({ ...form, remember: e.target.checked })}
                className="w-4 h-4 accent-mint cursor-pointer"
              />
              Remember me for 30 days
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-mint font-semibold hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-mint text-ink font-bold py-3 rounded-xl hover:bg-mint/90 transition shadow-lg shadow-mint/20 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in...' : 'Sign In to MediHealth Predict'}
          </button>

          {/* DIVIDER */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-mint-dim" />
            <span className="text-xs text-muted uppercase tracking-wider">
              or continue with
            </span>
            <div className="flex-1 h-px bg-mint-dim" />
          </div>

          {/* SOCIAL BUTTONS */}
          <div className="grid grid-cols-2 gap-3">
            <SocialButton icon="🔵" label="Google" />
            <SocialButton icon="⬛" label="GitHub" />
          </div>

          {/* TERMS */}
          <p className="text-[11px] text-muted text-center mt-6 leading-relaxed">
            By signing in, you agree to our{' '}
            <a className="text-mint cursor-pointer hover:underline">Terms of Service</a>
            {' '}and{' '}
            <a className="text-mint cursor-pointer hover:underline">Privacy Policy</a>.
          </p>

          {/* BACK */}
          <div className="text-center mt-6 pt-5 border-t border-mint-dim">
            <Link
              to="/"
              className="text-xs text-sub hover:text-mint transition inline-flex items-center gap-1"
            >
              ← Back to Home
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// HELPER COMPONENTS
// ============================================================

function FeatureItem({ icon, text }) {
  return (
    <div className="flex items-center gap-3 text-sm text-sub">
      <div className="w-9 h-9 rounded-lg bg-mint-dim border border-mint flex items-center justify-center text-base shrink-0">
        {icon}
      </div>
      {text}
    </div>
  );
}

function SocialButton({ icon, label }) {
  return (
    <button
      type="button"
      className="flex items-center justify-center gap-2 py-2.5 bg-ink-3 border border-mint-dim rounded-lg text-sm text-sub font-medium hover:border-mint hover:text-white transition"
    >
      <span>{icon}</span>
      {label}
    </button>
  );
}