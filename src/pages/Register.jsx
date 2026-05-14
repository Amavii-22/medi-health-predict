import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';

const ROLE_TABS = [
  { key: 'patient', label: '👤 Patient', desc: 'Personal health assessments' },
  { key: 'staff', label: '👨‍⚕️ Healthcare Staff', desc: 'Doctor, nurse, or lab technician' },
];

const STAFF_ROLES = [
  { value: 'doctor', label: '👨‍⚕️ Doctor' },
  { value: 'nurse', label: '👩‍⚕️ Nurse' },
  { value: 'lab_technician', label: '🔬 Lab Technician' },
  { value: 'hospital_admin', label: '🏥 Hospital Admin' },
];

export default function Register() {
  const [accountType, setAccountType] = useState('patient');
  const [hospitals, setHospitals] = useState([]);
  const [form, setForm] = useState({
    first: '',
    last: '',
    email: '',
    password: '',
    dob: '',
    gender: '',
    country: 'Sri Lanka',
    phone: '',
    // Staff-only fields
    staffRole: 'doctor',
    licenseNumber: '',
    specialization: '',
    department: '',
    yearsOfExperience: '',
    hospitalId: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Load hospitals when staff tab is selected
  useEffect(() => {
    if (accountType === 'staff' && hospitals.length === 0) {
      api.get('/hospitals')
        .then((res) => setHospitals(res.data.hospitals || []))
        .catch((err) => console.error('Failed to load hospitals:', err));
    }
  }, [accountType, hospitals.length]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Basic validation
    if (!form.first || !form.last || !form.email || !form.password) {
      setError('Please fill in all required fields');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    // Staff-specific validation
    if (accountType === 'staff') {
      if (!form.licenseNumber) {
        setError('License number is required for healthcare staff');
        return;
      }
      if (!form.hospitalId) {
        setError('Please select your hospital');
        return;
      }
    }

    setLoading(true);

    try {
      const payload = {
        email: form.email,
        password: form.password,
        first_name: form.first,
        last_name: form.last,
        dob: form.dob,
        gender: form.gender,
        country: form.country,
        phone: form.phone,
      };

      if (accountType === 'staff') {
        payload.role = form.staffRole;
        payload.license_number = form.licenseNumber;
        payload.specialization = form.specialization;
        payload.department = form.department;
        payload.years_of_experience = form.yearsOfExperience
          ? parseInt(form.yearsOfExperience, 10)
          : null;
        payload.hospital_id = parseInt(form.hospitalId, 10);
      } else {
        payload.role = 'patient';
      }

      const { data } = await api.post('/auth/register', payload);

      // Patient: auto-login (token returned)
      if (data.token) {
        localStorage.setItem('jwt', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        navigate('/dashboard');
      } else {
        // Staff: pending verification
        setSuccess(
          data.message ||
            'Registration successful! Your account is pending verification by a hospital admin. You will be notified by email once approved.'
        );
        setTimeout(() => navigate('/login'), 4000);
      }
    } catch (err) {
      setError(
        err.response?.data?.error || 'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  // Password strength
  const pwd = form.password;
  const strength =
    pwd.length === 0
      ? null
      : pwd.length < 4
      ? 'weak'
      : pwd.length < 8
      ? 'moderate'
      : 'strong';

  const strengthData = {
    weak: { color: '#ff4f7b', width: '25%', label: 'Weak' },
    moderate: { color: '#ffb938', width: '60%', label: 'Moderate' },
    strong: { color: '#4ade80', width: '95%', label: 'Strong ✓' },
  };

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
            Join the<br />
            <span className="text-mint">healthcare network</span><br />
            of Sri Lanka.
          </h1>

          <p className="text-sub leading-relaxed max-w-sm mb-8">
            Whether you're a patient seeking insights or a healthcare professional
            providing care — get started in under 3 minutes.
          </p>

          <div className="space-y-4">
            <FeatureItem icon="🎯" text="Multi-disease AI predictions" />
            <FeatureItem icon="🏥" text="Connected to 7+ Sri Lankan hospitals" />
            <FeatureItem icon="👨‍⚕️" text="Verified healthcare professionals" />
            <FeatureItem icon="🔒" text="HIPAA-compliant data security" />
          </div>
        </div>
      </div>

      {/* RIGHT — REGISTRATION FORM */}
      <div className="flex items-center justify-center p-8 bg-ink-2 overflow-y-auto">
        <form onSubmit={handleSubmit} className="w-full max-w-md">
          <h2 className="font-display font-bold text-3xl mb-2 text-center">
            Create your account
          </h2>
          <p className="text-sm text-sub mb-6 text-center">
            Already have one?{' '}
            <Link to="/login" className="text-mint font-semibold hover:underline">
              Sign in →
            </Link>
          </p>

          {/* ROLE TABS */}
          <div className="grid grid-cols-2 gap-2 mb-6 p-1 bg-ink-3 rounded-xl border border-mint-dim">
            {ROLE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setAccountType(tab.key)}
                className={`px-3 py-2.5 rounded-lg text-sm font-bold transition ${
                  accountType === tab.key
                    ? 'bg-mint text-ink shadow-lg shadow-mint/20'
                    : 'text-sub hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Error / Success messages */}
          {error && (
            <div className="mb-4 px-4 py-3 bg-rose/10 border border-rose/30 rounded-lg text-rose text-sm flex items-start gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mb-4 px-4 py-3 bg-mint/10 border border-mint/30 rounded-lg text-mint text-sm flex items-start gap-2">
              <span>✅</span>
              <span>{success}</span>
            </div>
          )}

          {/* COMMON FIELDS */}
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="First Name"
              type="text"
              value={form.first}
              onChange={(v) => setForm({ ...form, first: v })}
              placeholder="Ashan"
            />
            <Field
              label="Last Name"
              type="text"
              value={form.last}
              onChange={(v) => setForm({ ...form, last: v })}
              placeholder="Perera"
            />
          </div>

          <Field
            label="Email Address"
            type="email"
            value={form.email}
            onChange={(v) => setForm({ ...form, email: v })}
            placeholder="you@example.com"
          />

          {/* PASSWORD WITH STRENGTH METER */}
          <div className="mb-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-2">
              Password
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min. 8 characters"
              className="w-full px-3.5 py-3 bg-ink-3 border border-mint-dim rounded-lg text-white focus:border-mint focus:ring-2 focus:ring-mint/10 outline-none transition"
            />
            {strength && (
              <>
                <div className="h-1 bg-ink-3 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: strengthData[strength].width,
                      background: strengthData[strength].color,
                    }}
                  />
                </div>
                <div
                  className="text-[11px] mt-1.5 font-medium"
                  style={{ color: strengthData[strength].color }}
                >
                  Strength: {strengthData[strength].label}
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Date of Birth"
              type="date"
              value={form.dob}
              onChange={(v) => setForm({ ...form, dob: v })}
            />
            <SelectField
              label="Gender"
              value={form.gender}
              onChange={(v) => setForm({ ...form, gender: v })}
              options={['', 'Male', 'Female', 'Prefer not to say']}
              placeholder="Select"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Country"
              value={form.country}
              onChange={(v) => setForm({ ...form, country: v })}
              options={['Sri Lanka', 'India', 'Pakistan', 'Bangladesh', 'Other']}
            />
            <Field
              label="Phone (optional)"
              type="tel"
              value={form.phone}
              onChange={(v) => setForm({ ...form, phone: v })}
              placeholder="+94 77 000 0000"
            />
          </div>

          {/* STAFF-ONLY FIELDS */}
          {accountType === 'staff' && (
            <>
              <div className="my-5 pt-5 border-t border-mint-dim">
                <div className="text-[10px] uppercase tracking-widest text-mint mb-3">
                  Professional Information
                </div>
              </div>

              <SelectField
                label="Your Role"
                value={form.staffRole}
                onChange={(v) => setForm({ ...form, staffRole: v })}
                options={STAFF_ROLES.map((r) => r.value)}
                optionLabels={STAFF_ROLES.map((r) => r.label)}
              />

              <SelectField
                label="Hospital"
                value={form.hospitalId}
                onChange={(v) => setForm({ ...form, hospitalId: v })}
                options={['', ...hospitals.map((h) => String(h.id))]}
                optionLabels={[
                  'Select your hospital',
                  ...hospitals.map((h) => `${h.name} — ${h.city}`),
                ]}
              />

              <Field
                label="Medical License Number"
                type="text"
                value={form.licenseNumber}
                onChange={(v) => setForm({ ...form, licenseNumber: v })}
                placeholder="e.g. SLMC-12345"
              />

              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Specialization"
                  type="text"
                  value={form.specialization}
                  onChange={(v) => setForm({ ...form, specialization: v })}
                  placeholder="Cardiology"
                />
                <Field
                  label="Department"
                  type="text"
                  value={form.department}
                  onChange={(v) => setForm({ ...form, department: v })}
                  placeholder="OPD / ICU / ER"
                />
              </div>

              <Field
                label="Years of Experience"
                type="number"
                value={form.yearsOfExperience}
                onChange={(v) => setForm({ ...form, yearsOfExperience: v })}
                placeholder="5"
              />

              <div className="px-4 py-3 bg-amber/10 border border-amber/30 rounded-lg text-amber text-xs">
                ⏳ Staff accounts require verification by a hospital admin before
                you can log in. You'll be notified by email once approved.
              </div>
            </>
          )}

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-mint text-ink font-bold py-3 rounded-xl hover:bg-mint/90 transition mt-5 shadow-lg shadow-mint/20 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading
              ? 'Creating account...'
              : accountType === 'staff'
              ? 'Submit for Verification →'
              : 'Create Account & Start →'}
          </button>

          <p className="text-[11px] text-muted text-center mt-4 leading-relaxed">
            By creating an account, you agree to our{' '}
            <a className="text-mint cursor-pointer hover:underline">Terms</a> and{' '}
            <a className="text-mint cursor-pointer hover:underline">Privacy Policy</a>.
            Your health data is encrypted and never sold.
          </p>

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

function Field({ label, type, value, onChange, placeholder }) {
  return (
    <div className="mb-4">
      <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-2">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-3 bg-ink-3 border border-mint-dim rounded-lg text-white focus:border-mint focus:ring-2 focus:ring-mint/10 outline-none transition"
      />
    </div>
  );
}

function SelectField({ label, value, onChange, options, optionLabels, placeholder }) {
  return (
    <div className="mb-4">
      <label className="block text-[11px] font-bold uppercase tracking-wider text-sub mb-2">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3.5 py-3 bg-ink-3 border border-mint-dim rounded-lg text-white outline-none focus:border-mint transition"
      >
        {options.map((opt, i) => (
          <option key={opt + i} value={opt}>
            {optionLabels
              ? optionLabels[i]
              : opt === ''
              ? placeholder || 'Select'
              : opt}
          </option>
        ))}
      </select>
    </div>
  );
}