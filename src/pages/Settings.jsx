import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import api from '../lib/api';

const STAFF_ROLES = ['doctor', 'nurse', 'lab_technician'];
const ADMIN_ROLES = ['hospital_admin', 'super_admin'];

export default function Settings() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({
    notify_email: true,
    notify_monthly: true,
    notify_chatbot_tips: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isPatient = user?.role === 'patient';
  const isStaff = STAFF_ROLES.includes(user?.role);
  const isAdmin = ADMIN_ROLES.includes(user?.role);
  const canExportAll = isStaff || isAdmin;

  // Load user + settings
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [meRes, setRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/auth/settings'),
        ]);
        if (!mounted) return;
        setUser(meRes.data.user);
        setSettings(setRes.data.settings);
      } catch (err) {
        console.error('Settings load error:', err);
        setError('Failed to load settings');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Toggle a setting (auto-save)
  const toggle = async (key) => {
    const newSettings = { ...settings, [key]: !settings[key] };
    setSettings(newSettings);
    setSaving(true);
    setMsg('');
    try {
      await api.put('/auth/settings', { [key]: newSettings[key] });
      setMsg('Saved');
      setTimeout(() => setMsg(''), 1500);
    } catch {
      setError('Failed to save setting');
      setSettings(settings); // revert
    } finally {
      setSaving(false);
    }
  };

  // Download PDF (works for both patient and staff)
  const downloadPdf = async (endpoint, filename) => {
    setExportingPdf(true);
    setMsg('');
    setError('');
    try {
      const res = await api.get(endpoint, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setMsg('PDF downloaded');
      setTimeout(() => setMsg(''), 2000);
    } catch (err) {
      console.error('PDF download error:', err);
      setError(err.response?.data?.error || 'Failed to download PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  // Download JSON data (GDPR-style)
  const downloadData = async () => {
    try {
      const res = await api.get('/auth/download-data');
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `medihealth_data_${user.id}_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setMsg('Data downloaded');
      setTimeout(() => setMsg(''), 2000);
    } catch {
      setError('Failed to download data');
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    try {
      await api.delete('/auth/me');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    } catch {
      setError('Failed to delete account');
      setShowDeleteConfirm(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-5xl mb-3 animate-pulse">⚙️</div>
          <p className="text-sub text-sm">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold">Settings</h1>
            <p className="text-sm text-sub mt-1">Manage your preferences and account</p>
          </div>
          {(msg || saving || error) && (
            <div className="text-xs">
              {saving && <span className="text-sub">⏳ Saving...</span>}
              {msg && !saving && <span className="text-sage">✓ {msg}</span>}
              {error && <span className="text-rose">⚠️ {error}</span>}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* NOTIFICATIONS */}
        <Card title="🔔 Notifications">
          <Toggle
            label="Email Notifications"
            desc="Alerts when risk changes significantly"
            on={settings.notify_email}
            onChange={() => toggle('notify_email')}
          />
          <Toggle
            label="Monthly Report"
            desc="Auto-generate monthly PDF summary"
            on={settings.notify_monthly}
            onChange={() => toggle('notify_monthly')}
          />
          <Toggle
            label="VitaBot Tips"
            desc="AI-powered proactive health suggestions"
            on={settings.notify_chatbot_tips}
            onChange={() => toggle('notify_chatbot_tips')}
          />
          <p className="text-[10px] text-muted mt-2 italic">
            💡 Notifications are saved to your account preferences
          </p>
        </Card>

        {/* PDF EXPORTS */}
        <Card title={canExportAll ? '📄 Clinical Reports' : '📄 Health Reports'}>
          {isPatient && (
            <>
              <ExportButton
                icon="📋"
                label="Download My Health Report"
                desc="Complete PDF report with all your assessments"
                onClick={() => downloadPdf(
                  '/auth/export-my-report',
                  `my_health_report_${Date.now()}.pdf`
                )}
                loading={exportingPdf}
              />
              <p className="text-[10px] text-muted mt-2 italic">
                💡 Includes profile, vitals, risk scores, and full history
              </p>
            </>
          )}

          {canExportAll && (
            <>
              <ExportButton
                icon="📊"
                label="All Patients Summary PDF"
                desc="Complete overview of all patients"
                onClick={() => downloadPdf(
                  '/admin/staff/patients/export-all-pdf',
                  `all_patients_summary_${Date.now()}.pdf`
                )}
                loading={exportingPdf}
              />
              <div className="bg-sky/5 border border-sky/20 rounded-lg p-3 mt-3">
                <div className="text-xs text-sky font-semibold mb-1">
                  📍 Individual Patient Reports
                </div>
                <div className="text-[11px] text-sub mb-2">
                  Open any patient&apos;s page to download their individual PDF
                </div>
                <button
                  onClick={() => navigate(isAdmin ? '/admin' : '/staff/patients')}
                  className="text-xs text-mint hover:underline font-medium"
                >
                  Go to Patient List →
                </button>
              </div>
            </>
          )}
        </Card>

        {/* PRIVACY & SECURITY */}
        <Card title="🔒 Privacy & Security">
          <button
            onClick={() => navigate('/profile')}
            className="w-full border border-mint-dim text-sub py-2 rounded-lg text-sm hover:border-mint hover:text-white mb-2 text-left px-3 transition"
          >
            <div className="font-semibold">🔑 Change Password</div>
            <div className="text-[11px] text-muted">Update your account password</div>
          </button>

          <button
            onClick={downloadData}
            className="w-full border border-mint-dim text-sub py-2 rounded-lg text-sm hover:border-mint hover:text-white mb-2 text-left px-3 transition"
          >
            <div className="font-semibold">📥 Download My Data (JSON)</div>
            <div className="text-[11px] text-muted">GDPR-style complete data export</div>
          </button>

          <div className="bg-sage/5 border border-sage/20 rounded-lg p-3 mt-3">
            <div className="text-xs text-sage font-semibold mb-1">✓ Your Data is Safe</div>
            <ul className="text-[11px] text-sub space-y-1">
              <li>• Passwords encrypted with bcrypt</li>
              <li>• HTTPS encryption in transit</li>
              <li>• Role-based access control</li>
              <li>• Full audit log of all actions</li>
            </ul>
          </div>
        </Card>

        {/* DANGER ZONE */}
        <Card title="⚠️ Danger Zone">
          <p className="text-xs text-sub mb-3">
            Sign out from this device or permanently deactivate your account.
          </p>
          <button
            onClick={handleSignOut}
            className="w-full bg-rose/10 text-rose border border-rose/20 py-2 rounded-lg text-sm font-bold hover:bg-rose/20 mb-2 transition"
          >
            🚪 Sign Out
          </button>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full border border-rose/20 text-rose py-2 rounded-lg text-sm hover:bg-rose/10 transition"
          >
            🗑️ Delete Account
          </button>
        </Card>
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-ink-2 border border-rose/40 rounded-2xl p-6 max-w-md w-full">
            <div className="text-4xl mb-3 text-center">⚠️</div>
            <h3 className="font-display text-xl font-bold text-rose text-center mb-2">
              Delete Account?
            </h3>
            <p className="text-sm text-sub text-center mb-4">
              Your account will be deactivated. Your medical records will be retained
              per healthcare data regulations. This action cannot be easily undone.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 border border-mint-dim text-sub py-2 rounded-lg text-sm font-medium hover:border-mint hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                className="flex-1 bg-rose text-white py-2 rounded-lg text-sm font-bold hover:bg-rose/90 transition"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Toggle({ label, desc, on, onChange }) {
  return (
    <div className="flex justify-between items-center p-3 bg-ink-3 border border-mint-dim rounded-lg mb-2">
      <div className="flex-1 mr-3">
        <div className="text-sm font-semibold">{label}</div>
        <div className="text-xs text-sub">{desc}</div>
      </div>
      <button
        onClick={onChange}
        className={`w-10 h-5 rounded-full relative transition flex-shrink-0 ${on ? 'bg-mint' : 'bg-muted'}`}
      >
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition ${on ? 'right-0.5' : 'left-0.5'}`} />
      </button>
    </div>
  );
}

function ExportButton({ icon, label, desc, onClick, loading }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="w-full border border-mint-dim text-sub py-3 px-3 rounded-lg text-sm hover:border-mint hover:text-white mb-2 text-left transition disabled:opacity-50 flex items-center gap-3"
    >
      <span className="text-2xl flex-shrink-0">{loading ? '⏳' : icon}</span>
      <div className="flex-1">
        <div className="font-semibold">{label}</div>
        <div className="text-[11px] text-muted">{desc}</div>
      </div>
    </button>
  );
}