import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import api from '../lib/api';

const STAFF_ROLES = ['doctor', 'nurse', 'lab_technician'];
const ADMIN_ROLES = ['hospital_admin', 'super_admin'];

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [hospitalName, setHospitalName] = useState(null);
  const [stats, setStats] = useState({});
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit mode
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '', country: '',
  });

  // Password change
  const [showPwd, setShowPwd] = useState(false);
  const [pwdForm, setPwdForm] = useState({
    current_password: '', new_password: '', confirm_password: '',
  });
  const [pwdChanging, setPwdChanging] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdError, setPwdError] = useState('');

  const isPatient = user?.role === 'patient';
  const isStaff = STAFF_ROLES.includes(user?.role);
  const isAdmin = ADMIN_ROLES.includes(user?.role);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const meRes = await api.get('/auth/me');
        if (!mounted) return;
        const u = meRes.data.user;
        setUser(u);
        setHospitalName(meRes.data.hospital_name);
        setStats(meRes.data.stats || {});
        setForm({
          first_name: u.first_name || '',
          last_name: u.last_name || '',
          email: u.email || '',
          phone: u.phone || '',
          country: u.country || '',
        });

        // Patients also load assessment history
        if (u.role === 'patient') {
          try {
            const histRes = await api.get('/history');
            if (mounted) setHistory(histRes.data.history || histRes.data || []);
          } catch (err) {
            console.error('History error:', err);
          }
        }
      } catch (err) {
        console.error('Profile error:', err);
        if (mounted) setError(err.response?.data?.error || 'Failed to load profile');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const saveProfile = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await api.put('/auth/me', form);
      const updated = res.data.user;
      setUser(updated);

      // Update localStorage
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      const newStored = {
        ...stored,
        ...updated,
        name: `${updated.first_name || ''} ${updated.last_name || ''}`.trim(),
      };
      localStorage.setItem('user', JSON.stringify(newStored));

      setEditing(false);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    setPwdError('');
    setPwdMsg('');
    if (pwdForm.new_password !== pwdForm.confirm_password) {
      setPwdError('New passwords do not match');
      return;
    }
    if (pwdForm.new_password.length < 8) {
      setPwdError('New password must be at least 8 characters');
      return;
    }
    setPwdChanging(true);
    try {
      await api.post('/auth/change-password', {
        current_password: pwdForm.current_password,
        new_password: pwdForm.new_password,
      });
      setPwdMsg('✅ Password changed successfully');
      setPwdForm({ current_password: '', new_password: '', confirm_password: '' });
      setTimeout(() => setShowPwd(false), 1500);
    } catch (err) {
      setPwdError(err.response?.data?.error || 'Failed to change password');
    } finally {
      setPwdChanging(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-pulse">👤</div>
          <p className="text-sub text-sm">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <Card>
        <div className="text-center py-12">
          <div className="text-5xl mb-3">⚠️</div>
          <p className="text-rose text-sm">{error}</p>
        </div>
      </Card>
    );
  }

  const roleConfig = getRoleConfig(user.role);

  return (
    <>
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold">My Profile</h1>
        <p className="text-sm text-sub mt-1">
          Manage your account information and settings
        </p>
      </div>

      {/* AVATAR CARD */}
      <Card className="mb-6">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-mint to-sky text-ink text-2xl font-bold flex items-center justify-center flex-shrink-0">
            {getInitials(user.first_name, user.last_name)}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-2xl font-bold truncate">
              {user.first_name} {user.last_name}
            </h2>
            <p className="text-sm text-sub truncate">{user.email}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${roleConfig.color}`}>
                {roleConfig.icon} {roleConfig.label}
              </span>
              {user.verification_status === 'verified' && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sage/20 text-sage">
                  ✓ VERIFIED
                </span>
              )}
              {user.verification_status === 'pending' && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber/20 text-amber">
                  ⏳ PENDING
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* ROLE-SPECIFIC STATS */}
      {isPatient && <PatientStats stats={stats} />}
      {isStaff && <StaffStats stats={stats} />}
      {isAdmin && <AdminStats stats={stats} />}

      {/* ACCOUNT INFO + ROLE-SPECIFIC INFO */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card title="📋 Account Information">
          <div className="space-y-3 text-sm">
            <InfoRow label="User ID" value={`#${user.id}`} />
            <InfoRow label="Member Since" value={formatDate(user.created_at)} />
            {hospitalName && <InfoRow label="Hospital" value={hospitalName} />}
            <InfoRow label="Phone" value={user.phone} />
            <InfoRow label="Country" value={user.country} />
            <InfoRow
              label="Status"
              value={user.is_active ? '🟢 Active' : '🔴 Inactive'}
            />
            {user.last_login && (
              <InfoRow label="Last Login" value={formatDateTime(user.last_login)} />
            )}
          </div>
        </Card>

        {isStaff && <ProfessionalInfoCard user={user} />}
        {isAdmin && <AdminInfoCard user={user} hospitalName={hospitalName} />}
        {isPatient && (
          <Card title="👤 Patient Profile">
            <div className="space-y-3 text-sm">
              <InfoRow label="Gender" value={user.gender} />
              <InfoRow label="Date of Birth" value={user.dob} />
              {user.dob && (
                <InfoRow label="Age" value={`${calculateAge(user.dob)} years`} />
              )}
            </div>
          </Card>
        )}
      </div>

      {/* EDITABLE PERSONAL INFO */}
      <Card title="✏️ Personal Information" className="mb-6">
        {!editing ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <ReadonlyField label="First Name" value={user.first_name} />
              <ReadonlyField label="Last Name" value={user.last_name} />
              <ReadonlyField label="Email" value={user.email} />
              <ReadonlyField label="Phone" value={user.phone || '—'} />
              <ReadonlyField label="Country" value={user.country || '—'} />
            </div>
            <button
              onClick={() => setEditing(true)}
              className="mt-4 bg-mint text-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-mint/90 transition"
            >
              ✏️ Edit
            </button>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="First Name" value={form.first_name}
                onChange={(v) => setForm({ ...form, first_name: v })} />
              <Field label="Last Name" value={form.last_name}
                onChange={(v) => setForm({ ...form, last_name: v })} />
              <Field label="Email" type="email" value={form.email}
                onChange={(v) => setForm({ ...form, email: v })} />
              <Field label="Phone" value={form.phone} placeholder="+94 71 234 5678"
                onChange={(v) => setForm({ ...form, phone: v })} />
              <Field label="Country" value={form.country}
                onChange={(v) => setForm({ ...form, country: v })} />
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={saveProfile}
                disabled={saving}
                className="bg-mint text-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-mint/90 transition disabled:opacity-50"
              >
                {saving ? '⏳ Saving...' : '💾 Save Changes'}
              </button>
              <button
                onClick={() => {
                  setEditing(false);
                  setForm({
                    first_name: user.first_name || '',
                    last_name: user.last_name || '',
                    email: user.email || '',
                    phone: user.phone || '',
                    country: user.country || '',
                  });
                }}
                className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm font-medium hover:border-mint hover:text-white transition"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </Card>

      {/* CHANGE PASSWORD */}
      <Card title="🔒 Security" className="mb-6">
        {!showPwd ? (
          <button
            onClick={() => setShowPwd(true)}
            className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm font-medium hover:border-mint hover:text-white transition"
          >
            🔑 Change Password
          </button>
        ) : (
          <div className="space-y-3 max-w-md">
            <Field label="Current Password" type="password"
              value={pwdForm.current_password}
              onChange={(v) => setPwdForm({ ...pwdForm, current_password: v })} />
            <Field label="New Password" type="password"
              value={pwdForm.new_password} hint="Min 8 characters"
              onChange={(v) => setPwdForm({ ...pwdForm, new_password: v })} />
            <Field label="Confirm New Password" type="password"
              value={pwdForm.confirm_password}
              onChange={(v) => setPwdForm({ ...pwdForm, confirm_password: v })} />
            {pwdError && <div className="text-rose text-xs">⚠️ {pwdError}</div>}
            {pwdMsg && <div className="text-sage text-xs">{pwdMsg}</div>}
            <div className="flex gap-2 pt-2">
              <button
                onClick={changePassword}
                disabled={pwdChanging}
                className="bg-mint text-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-mint/90 transition disabled:opacity-50"
              >
                {pwdChanging ? '⏳ Changing...' : '🔑 Change Password'}
              </button>
              <button
                onClick={() => {
                  setShowPwd(false);
                  setPwdForm({ current_password: '', new_password: '', confirm_password: '' });
                  setPwdError('');
                  setPwdMsg('');
                }}
                className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm font-medium hover:border-mint hover:text-white transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* ASSESSMENT HISTORY (PATIENT ONLY) */}
      {isPatient && history.length > 0 && (
        <Card title={`📋 Recent Assessments (${history.length})`} className="mb-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-mint-dim">
                  <th className="pb-3 font-medium">#</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium text-right">Overall Risk</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 10).map((a) => (
                  <tr
                    key={a.id}
                    className="border-b border-mint-dim/30 hover:bg-ink-3 transition cursor-pointer"
                    onClick={() => navigate('/analytics')}
                  >
                    <td className="py-3 text-muted">#{a.id}</td>
                    <td className="py-3">{formatDate(a.created_at)}</td>
                    <td className="py-3 text-right">
                      <span className="font-bold" style={{ color: getRiskColor(a.overall_risk || 0) }}>
                        {Math.round(a.overall_risk || 0)}%
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <span className="text-mint text-xs hover:underline">View →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* DASHBOARD LINK (STAFF/ADMIN) */}
      {!isPatient && (
        <Card>
          <div className="text-center py-2">
            <p className="text-sm text-sub mb-3">
              Manage {isAdmin ? 'your hospital and users' : 'patients and assessments'} from your dashboard
            </p>
            <button
              onClick={() => navigate(isAdmin ? '/admin' : '/staff')}
              className="bg-mint text-ink px-6 py-2.5 rounded-lg text-sm font-bold hover:bg-mint/90 transition"
            >
              {isAdmin ? '🏥 Go to Admin Dashboard' : '👨‍⚕️ Go to Staff Dashboard'} →
            </button>
          </div>
        </Card>
      )}
    </>
  );
}

// ============================================================
// ROLE-SPECIFIC STATS COMPONENTS
// ============================================================

function PatientStats({ stats }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      <StatCard icon="📊" label="Total Assessments" value={stats.total_assessments || 0} color="#10d996" />
      <StatCard
        icon="📈"
        label="Average Risk"
        value={`${stats.average_risk || 0}%`}
        color={getRiskColor(stats.average_risk || 0)}
      />
      <StatCard
        icon="🎯"
        label="Latest Risk"
        value={stats.latest_risk !== null && stats.latest_risk !== undefined ? `${stats.latest_risk}%` : '—'}
        color={getRiskColor(stats.latest_risk || 0)}
      />
    </div>
  );
}

function StaffStats({ stats }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      <StatCard icon="👥" label="Patients Assessed" value={stats.patients_assessed || 0} color="#10d996" />
      <StatCard icon="📋" label="Assessments Performed" value={stats.assessments_performed || 0} color="#7dd3fc" />
      <StatCard icon="📝" label="Notes Written" value={stats.notes_written || 0} color="#ffb938" />
    </div>
  );
}

function AdminStats({ stats }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <StatCard icon="👥" label="Users Managed" value={stats.users_managed || 0} color="#10d996" />
      <StatCard icon="👤" label="Total Patients" value={stats.total_patients || 0} color="#7dd3fc" />
      <StatCard
        icon="⏳"
        label="Pending Reviews"
        value={stats.pending_reviews || 0}
        color="#ffb938"
        alert={stats.pending_reviews > 0}
      />
      <StatCard
        icon="📊"
        label="Total Assessments"
        value={(stats.total_assessments || 0).toLocaleString()}
        color="#a78bfa"
      />
    </div>
  );
}

// ============================================================
// ROLE-SPECIFIC INFO CARDS
// ============================================================

function ProfessionalInfoCard({ user }) {
  return (
    <Card title="👨‍⚕️ Professional Information">
      <div className="space-y-3 text-sm">
        <InfoRow label="License Number" value={user.license_number} />
        <InfoRow label="Specialization" value={user.specialization} />
        <InfoRow label="Department" value={user.department} />
        <InfoRow
          label="Years of Experience"
          value={user.years_of_experience ? `${user.years_of_experience} years` : '—'}
        />
        <InfoRow
          label="Verification"
          value={user.verification_status === 'verified' ? '✓ Verified' : '⏳ Pending'}
        />
      </div>
      <p className="text-[10px] text-muted mt-3 italic">
        💡 Contact your hospital admin to update professional information
      </p>
    </Card>
  );
}

function AdminInfoCard({ user, hospitalName }) {
  return (
    <Card title="🏥 Admin Information">
      <div className="space-y-3 text-sm">
        <InfoRow
          label="Admin Level"
          value={user.role === 'super_admin' ? '🔴 Super Admin' : '🏥 Hospital Admin'}
        />
        {hospitalName && <InfoRow label="Hospital" value={hospitalName} />}
        {user.verified_at && (
          <InfoRow label="Verified On" value={formatDate(user.verified_at)} />
        )}
        <InfoRow label="Department" value={user.department} />
        <InfoRow label="License" value={user.license_number} />
      </div>
    </Card>
  );
}

// ============================================================
// HELPERS
// ============================================================

function getInitials(first, last) {
  const f = (first?.[0] || '').toUpperCase();
  const l = (last?.[0] || '').toUpperCase();
  return (f + l) || '?';
}

function getRoleConfig(role) {
  return {
    patient: { label: 'PATIENT', icon: '👤', color: 'bg-sky/20 text-sky' },
    nurse: { label: 'NURSE', icon: '👩‍⚕️', color: 'bg-mint/20 text-mint' },
    doctor: { label: 'DOCTOR', icon: '👨‍⚕️', color: 'bg-mint/20 text-mint' },
    lab_technician: { label: 'LAB TECH', icon: '🔬', color: 'bg-violet/20 text-violet' },
    hospital_admin: { label: 'HOSPITAL ADMIN', icon: '🏥', color: 'bg-amber/20 text-amber' },
    super_admin: { label: 'SUPER ADMIN', icon: '🔴', color: 'bg-rose/20 text-rose' },
  }[role] || { label: role?.toUpperCase() || 'USER', icon: '👤', color: 'bg-mint/20 text-mint' };
}

function getRiskColor(score) {
  if (score < 30) return '#4ade80';
  if (score < 70) return '#ffb938';
  return '#ff4f7b';
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('default', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('default', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function calculateAge(dob) {
  if (!dob) return '—';
  const birth = new Date(dob);
  const ageMs = Date.now() - birth.getTime();
  return Math.floor(ageMs / (1000 * 60 * 60 * 24 * 365.25));
}

// ============================================================
// SHARED COMPONENTS
// ============================================================

function StatCard({ icon, label, value, color, alert }) {
  return (
    <div className={`bg-ink-2 border rounded-xl p-4 hover:border-mint transition ${
      alert ? 'border-amber/40' : 'border-mint-dim'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        {alert && (
          <span className="text-[10px] font-bold text-amber bg-amber/10 px-2 py-0.5 rounded-full animate-pulse">
            !
          </span>
        )}
      </div>
      <div className="font-display text-2xl font-bold leading-none" style={{ color }}>
        {value}
      </div>
      <div className="text-[11px] text-muted uppercase tracking-wider mt-2">
        {label}
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between items-start text-sm gap-3">
      <span className="text-muted flex-shrink-0">{label}</span>
      <span className="font-medium text-white text-right break-words">{value || '—'}</span>
    </div>
  );
}

function ReadonlyField({ label, value }) {
  return (
    <div>
      <label className="text-[11px] text-muted uppercase tracking-wider">{label}</label>
      <div className="font-medium mt-1">{value || '—'}</div>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', placeholder, hint }) {
  return (
    <div>
      <label className="text-[11px] text-muted uppercase tracking-wider">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full px-3 py-2 bg-ink-3 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/10 transition"
      />
      {hint && <p className="text-[10px] text-muted mt-1">{hint}</p>}
    </div>
  );
}