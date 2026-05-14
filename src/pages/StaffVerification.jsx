import { useState, useEffect } from 'react';
import Card from '../components/Card';
import api from '../lib/api';

export default function StaffVerification() {
  const [pending, setPending] = useState([]);
  const [stats, setStats] = useState({ pending: 0, verified: 0, rejected: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [pendingRes, statsRes] = await Promise.all([
        api.get('/admin/pending-staff'),
        api.get('/admin/staff-stats'),
      ]);
      setPending(pendingRes.data.staff || []);
      setStats(statsRes.data || stats);
    } catch (err) {
      console.error('Failed to load:', err);
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  }

  async function approve(userId, name) {
    if (!window.confirm(`Approve ${name}?`)) return;
    setActionLoading(userId);
    try {
      await api.post(`/admin/verify-staff/${userId}`);
      setMessage({ type: 'success', text: `✅ ${name} approved successfully` });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Approval failed' });
    } finally {
      setActionLoading(null);
    }
  }

  async function reject() {
    if (!rejectReason.trim()) {
      alert('Please provide a reason');
      return;
    }
    const userId = rejectModal.id;
    const name = `${rejectModal.first_name} ${rejectModal.last_name}`;
    setActionLoading(userId);
    try {
      await api.post(`/admin/reject-staff/${userId}`, { reason: rejectReason });
      setMessage({ type: 'success', text: `✅ ${name} rejected` });
      setRejectModal(null);
      setRejectReason('');
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Rejection failed' });
    } finally {
      setActionLoading(null);
    }
  }

  const roleLabels = {
    doctor: '👨‍⚕️ Doctor',
    nurse: '👩‍⚕️ Nurse',
    lab_technician: '🔬 Lab Technician',
    hospital_admin: '🏥 Hospital Admin',
  };

  return (
    <>
      {/* HEADER */}
      <div className="mb-6 flex justify-between items-start flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Staff Verification</h1>
          <p className="text-sm text-sub mt-1">
            Approve or reject healthcare staff registration applications
          </p>
        </div>
        <button
          onClick={loadData}
          className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm hover:border-mint hover:text-white transition"
        >
          🔄 Refresh
        </button>
      </div>

      {/* MESSAGE */}
      {message && (
        <div
          className={`mb-4 px-4 py-3 rounded-lg text-sm flex items-start gap-2 ${
            message.type === 'success'
              ? 'bg-mint/10 border border-mint/30 text-mint'
              : 'bg-rose/10 border border-rose/30 text-rose'
          }`}
        >
          <span>{message.text}</span>
          <button
            onClick={() => setMessage(null)}
            className="ml-auto text-xs opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Pending" value={stats.pending} color="#ffb938" icon="⏳" />
        <StatCard label="Verified" value={stats.verified} color="#10d996" icon="✅" />
        <StatCard label="Rejected" value={stats.rejected} color="#ff4f7b" icon="❌" />
        <StatCard label="Total Staff" value={stats.total} color="#7dd3fc" icon="👥" />
      </div>

      {/* PENDING LIST */}
      <Card title={`Pending Applications — ${pending.length}`}>
        {loading ? (
          <div className="text-center py-12 text-sub">Loading...</div>
        ) : pending.length === 0 ? (
          <div className="text-center py-16 text-sub">
            <div className="text-5xl mb-3 opacity-50">✅</div>
            <h3 className="font-display font-bold text-lg mb-1">All caught up!</h3>
            <p className="text-sm">No pending staff verifications at this time.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pending.map((u) => (
              <div
                key={u.id}
                className="bg-ink-3 border border-mint-dim rounded-xl p-4 hover:border-mint transition"
              >
                <div className="flex justify-between items-start gap-3 flex-wrap">
                  <div className="flex-1 min-w-[280px]">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <h3 className="font-display font-bold text-lg">
                        {u.first_name} {u.last_name}
                      </h3>
                      <span className="text-xs bg-mint-dim border border-mint text-mint px-2 py-0.5 rounded-full">
                        {roleLabels[u.role] || u.role}
                      </span>
                      <span className="text-xs bg-amber/20 text-amber px-2 py-0.5 rounded-full">
                        ⏳ Pending
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-sub">
                      <InfoRow icon="📧" label="Email" value={u.email} />
                      <InfoRow icon="🪪" label="License" value={u.license_number || '—'} />
                      <InfoRow icon="🏥" label="Hospital" value={u.hospital_name || '—'} />
                      <InfoRow icon="💼" label="Specialization" value={u.specialization || '—'} />
                      <InfoRow icon="🏢" label="Department" value={u.department || '—'} />
                      <InfoRow
                        icon="🕐"
                        label="Experience"
                        value={u.years_of_experience ? `${u.years_of_experience} years` : '—'}
                      />
                      <InfoRow icon="📞" label="Phone" value={u.phone || '—'} />
                      <InfoRow
                        icon="📅"
                        label="Applied"
                        value={u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => approve(u.id, `${u.first_name} ${u.last_name}`)}
                      disabled={actionLoading === u.id}
                      className="bg-mint text-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-mint/90 transition disabled:opacity-50"
                    >
                      {actionLoading === u.id ? '...' : '✅ Approve'}
                    </button>
                    <button
                      onClick={() => setRejectModal(u)}
                      disabled={actionLoading === u.id}
                      className="bg-rose/20 border border-rose text-rose px-4 py-2 rounded-lg text-sm font-bold hover:bg-rose/30 transition disabled:opacity-50"
                    >
                      ❌ Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* REJECT MODAL */}
      {rejectModal && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          onClick={() => setRejectModal(null)}
        >
          <div
            className="bg-ink-2 border border-mint-dim rounded-2xl p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-bold text-xl mb-2">
              Reject Application
            </h3>
            <p className="text-sm text-sub mb-4">
              Provide a reason for rejecting <strong>{rejectModal.first_name} {rejectModal.last_name}</strong>'s application. They will be notified.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., License number could not be verified with SLMC..."
              rows={4}
              className="w-full px-3 py-2 bg-ink-3 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint"
            />
            <div className="flex gap-2 mt-4 justify-end">
              <button
                onClick={() => {
                  setRejectModal(null);
                  setRejectReason('');
                }}
                className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm hover:border-mint hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={reject}
                disabled={actionLoading === rejectModal.id}
                className="bg-rose text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-rose/90 transition disabled:opacity-50"
              >
                {actionLoading === rejectModal.id ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ============================================================
// HELPER COMPONENTS
// ============================================================

function StatCard({ label, value, color, icon }) {
  return (
    <div className="bg-ink-3 border border-mint-dim rounded-xl p-4 hover:border-mint transition">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs text-muted uppercase tracking-wider">{label}</div>
        <div className="text-xl">{icon}</div>
      </div>
      <div className="font-display text-3xl font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center gap-1.5">
      <span>{icon}</span>
      <span className="text-muted">{label}:</span>
      <span className="text-white truncate">{value}</span>
    </div>
  );
}