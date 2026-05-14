import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend,
} from 'recharts';
import Card from '../components/Card';
import api from '../lib/api';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      await loadDashboard();
    })();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/dashboard');
      setData(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-sub">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose/10 border border-rose/30 rounded-lg p-6 text-rose">
        <h2 className="font-display font-bold mb-2">⚠️ Access Error</h2>
        <p>{error}</p>
      </div>
    );
  }

  const { stats, role_distribution, hospital_distribution,
          recent_users, recent_assessments, pending_staff,
          registration_trend, admin } = data;

  return (
    <>
      {/* HEADER */}
      <div className="mb-6 flex justify-between items-start flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-sm text-sub mt-1">
            Welcome back, <span className="text-mint">{admin.name}</span> · {admin.role}
          </p>
        </div>
        <button
          onClick={loadDashboard}
          className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm hover:border-mint hover:text-white transition"
        >
          🔄 Refresh
        </button>
      </div>

      {/* PRIMARY STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          icon="👥"
          label="Total Users"
          value={stats.users.total}
          subtitle={`${stats.users.patients} patients`}
          color="#7dd3fc"
        />
        <StatCard
          icon="👨‍⚕️"
          label="Healthcare Staff"
          value={stats.users.staff.verified}
          subtitle={`${stats.users.staff.total} total`}
          color="#10d996"
        />
        <StatCard
          icon="⏳"
          label="Pending Approval"
          value={stats.users.staff.pending}
          subtitle="Click to review →"
          color="#ffb938"
          onClick={() => navigate('/admin/staff')}
          highlight={stats.users.staff.pending > 0}
        />
        <StatCard
          icon="🏥"
          label="Active Hospitals"
          value={stats.hospitals.active}
          subtitle={`${stats.hospitals.total} total`}
          color="#a78bfa"
        />
      </div>

      {/* SECONDARY STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          icon="📊"
          label="Total Assessments"
          value={stats.assessments.total}
          subtitle={`${stats.assessments.last_7_days} this week`}
          color="#4ade80"
          small
        />
        <StatCard
          icon="🔴"
          label="High-Risk Cases"
          value={stats.assessments.high_risk}
          subtitle="Risk ≥ 70%"
          color="#ff4f7b"
          small
        />
        <StatCard
          icon="💬"
          label="Chat Sessions"
          value={stats.chats.total_sessions}
          subtitle={`${stats.chats.total_messages} messages`}
          color="#7dd3fc"
          small
        />
        <StatCard
          icon="❌"
          label="Rejected Staff"
          value={stats.users.staff.rejected}
          subtitle="Applications denied"
          color="#92a39e"
          small
        />
      </div>

      {/* ROLE PIE + REGISTRATION TREND */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card title="User Role Distribution">
          {role_distribution.length === 0 ? (
            <div className="text-center py-12 text-sub">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={role_distribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={45}
                  paddingAngle={3}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                >
                  {role_distribution.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#0c1612',
                    border: '1px solid rgba(16,217,150,0.2)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Registration Trend (Last 7 Days)">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={registration_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#92a39e" style={{ fontSize: '11px' }} />
              <YAxis stroke="#92a39e" style={{ fontSize: '11px' }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: '#0c1612',
                  border: '1px solid rgba(16,217,150,0.2)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                name="New users"
                stroke="#10d996"
                strokeWidth={3}
                dot={{ fill: '#10d996', r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* PENDING STAFF + HOSPITAL DISTRIBUTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold flex items-center gap-2">
              ⏳ Pending Staff Approvals
              {pending_staff.length > 0 && (
                <span className="bg-amber/20 text-amber text-xs px-2 py-0.5 rounded-full">
                  {pending_staff.length}
                </span>
              )}
            </h3>
            <Link
              to="/admin/staff"
              className="text-xs text-mint hover:underline"
            >
              View All →
            </Link>
          </div>
          {pending_staff.length === 0 ? (
            <div className="text-center py-10 text-sub">
              <div className="text-4xl mb-2 opacity-50">✅</div>
              <p className="text-sm">No pending applications</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pending_staff.map((u) => (
                <div
                  key={u.id}
                  className="bg-ink-3 border border-mint-dim rounded-lg p-3 hover:border-mint transition flex items-center justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">
                      {u.first_name} {u.last_name}
                    </div>
                    <div className="text-xs text-muted truncate">
                      {u.role_display} · {u.hospital_name || 'No hospital'}
                    </div>
                  </div>
                  <Link
                    to="/admin/staff"
                    className="text-xs bg-mint-dim border border-mint text-mint px-2.5 py-1 rounded hover:bg-mint/20 whitespace-nowrap"
                  >
                    Review →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Staff per Hospital">
          {hospital_distribution.length === 0 ? (
            <div className="text-center py-10 text-sub text-sm">
              No hospitals registered yet
            </div>
          ) : (
            <div className="space-y-3">
              {hospital_distribution.slice(0, 6).map((h) => {
                const max = Math.max(...hospital_distribution.map((x) => x.staff_count), 1);
                const pct = (h.staff_count / max) * 100;
                return (
                  <div key={h.id}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs text-sub truncate flex-1 mr-2">
                        {h.name}
                      </span>
                      <span className="text-xs font-bold text-mint shrink-0">
                        {h.staff_count}
                      </span>
                    </div>
                    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-mint to-sky transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* RECENT USERS */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold">Recent Registrations</h3>
          <span className="text-xs text-muted">Latest 10</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-muted border-b border-mint-dim">
                <th className="pb-3 text-left font-bold">Name</th>
                <th className="pb-3 text-left font-bold">Email</th>
                <th className="pb-3 text-left font-bold">Role</th>
                <th className="pb-3 text-left font-bold">Status</th>
                <th className="pb-3 text-left font-bold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {recent_users.map((u) => (
                <tr key={u.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                  <td className="py-3 font-medium text-white">
                    {u.first_name} {u.last_name}
                  </td>
                  <td className="py-3 text-sub truncate max-w-[200px]">{u.email}</td>
                  <td className="py-3">{u.role_display}</td>
                  <td className="py-3">
                    <StatusBadge status={u.verification_status} />
                  </td>
                  <td className="py-3 text-muted">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* RECENT ASSESSMENTS */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold">Recent Health Assessments</h3>
          <span className="text-xs text-muted">Latest 10</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-muted border-b border-mint-dim">
                <th className="pb-3 text-left font-bold">User</th>
                <th className="pb-3 text-left font-bold">Diabetes</th>
                <th className="pb-3 text-left font-bold">Heart</th>
                <th className="pb-3 text-left font-bold">Kidney</th>
                <th className="pb-3 text-left font-bold">Overall</th>
                <th className="pb-3 text-left font-bold">Date</th>
              </tr>
            </thead>
            <tbody>
              {recent_assessments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sub">
                    No assessments yet
                  </td>
                </tr>
              ) : (
                recent_assessments.map((a) => (
                  <tr key={a.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="py-3">
                      <div className="font-medium text-white">{a.user_name}</div>
                      <div className="text-[10px] text-muted">{a.user_email}</div>
                    </td>
                    <td className="py-3"><RiskCell value={a.diabetes_risk} /></td>
                    <td className="py-3"><RiskCell value={a.heart_risk} /></td>
                    <td className="py-3"><RiskCell value={a.kidney_risk} /></td>
                    <td className="py-3"><RiskCell value={a.overall_risk} bold /></td>
                    <td className="py-3 text-muted">
                      {a.created_at ? new Date(a.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

// ============================================================
// HELPER COMPONENTS
// ============================================================

function StatCard({ icon, label, value, subtitle, color, onClick, highlight, small }) {
  const isClickable = !!onClick;
  return (
    <div
      onClick={onClick}
      className={`bg-ink-3 border rounded-xl ${small ? 'p-3' : 'p-4'} transition ${
        highlight
          ? 'border-amber/50 ring-2 ring-amber/20'
          : 'border-mint-dim hover:border-mint'
      } ${isClickable ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="text-[10px] text-muted uppercase tracking-wider">{label}</div>
        <div className={small ? 'text-base' : 'text-xl'}>{icon}</div>
      </div>
      <div
        className={`font-display font-bold ${small ? 'text-2xl' : 'text-3xl'}`}
        style={{ color }}
      >
        {value}
      </div>
      <div className="text-[10px] text-sub mt-1">{subtitle}</div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    verified: 'bg-mint/10 text-mint border-mint/30',
    pending: 'bg-amber/10 text-amber border-amber/30',
    rejected: 'bg-rose/10 text-rose border-rose/30',
    suspended: 'bg-violet/10 text-violet border-violet/30',
  };
  const labels = {
    verified: '✓ Verified',
    pending: '⏳ Pending',
    rejected: '✕ Rejected',
    suspended: '⊘ Suspended',
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
        styles[status] || styles.verified
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

function RiskCell({ value, bold }) {
  const v = Math.round(value || 0);
  const color = v < 30 ? '#4ade80' : v < 70 ? '#ffb938' : '#ff4f7b';
  return (
    <span
      className={bold ? 'font-bold' : 'font-medium'}
      style={{ color }}
    >
      {v}%
    </span>
  );
}