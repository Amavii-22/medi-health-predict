import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import api from '../lib/api';

export default function PatientList() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Debounced fetch (refetch when search or filter changes)
  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(async () => {
      if (mounted) setLoading(true);
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (riskFilter !== 'ALL') params.risk = riskFilter;

        const response = await api.get('/admin/staff/patients', { params });
        if (mounted) {
          setPatients(response.data.patients || []);
          setError('');
        }
      } catch (err) {
        console.error('Patient list error:', err);
        if (mounted) {
          setError(err.response?.data?.error || 'Could not load patients');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }, 300); // 300ms debounce

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [search, riskFilter]);

  return (
    <>
      <div className="mb-6 flex justify-between items-start flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">All Patients</h1>
          <p className="text-sm text-sub mt-1">
            {loading ? 'Loading...' : `${patients.length} patient${patients.length === 1 ? '' : 's'} shown`}
          </p>
        </div>
        <button
          onClick={() => navigate('/staff')}
          className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm font-medium hover:border-mint hover:text-white transition"
        >
          ← Back to Dashboard
        </button>
      </div>

      {error && (
        <Card className="mb-4">
          <div className="text-rose text-center py-4 text-sm">
            ⚠️ {error}
          </div>
        </Card>
      )}

      <Card className="mb-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3">
          <input
            type="text"
            placeholder="🔍 Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2.5 bg-ink-3 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/10 transition"
          />
          <div className="flex gap-2 flex-wrap">
            <FilterBtn label="All" active={riskFilter === 'ALL'} onClick={() => setRiskFilter('ALL')} />
            <FilterBtn label="🔴 High" active={riskFilter === 'HIGH'} onClick={() => setRiskFilter('HIGH')} color="rose" />
            <FilterBtn label="🟡 Moderate" active={riskFilter === 'MODERATE'} onClick={() => setRiskFilter('MODERATE')} color="amber" />
            <FilterBtn label="🟢 Low" active={riskFilter === 'LOW'} onClick={() => setRiskFilter('LOW')} color="sage" />
          </div>
        </div>
      </Card>

      <Card>
        {loading && patients.length === 0 ? (
          <div className="text-center py-12 text-sub">
            <div className="text-4xl mb-3 animate-pulse">⚕️</div>
            <p>Loading patients...</p>
          </div>
        ) : patients.length === 0 ? (
          <div className="text-center py-12 text-sub">
            <div className="text-4xl mb-3">🔍</div>
            <p>No patients found</p>
            {search && (
              <button
                onClick={() => setSearch('')}
                className="mt-3 text-mint text-sm hover:underline"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-mint-dim">
                  <th className="pb-3 font-medium">Patient</th>
                  <th className="pb-3 font-medium">Age</th>
                  <th className="pb-3 font-medium text-center">Assessments</th>
                  <th className="pb-3 font-medium text-right">Latest Risk</th>
                  <th className="pb-3 font-medium">Last Assessed</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-mint-dim/30 hover:bg-ink-3 transition cursor-pointer"
                    onClick={() => navigate(`/staff/patients/${p.id}`)}
                  >
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-mint to-sky text-ink text-xs font-bold flex items-center justify-center">
                          {getInitials(p.name)}
                        </div>
                        <div>
                          <div className="font-medium">{p.name || 'Unknown'}</div>
                          <div className="text-[10px] text-muted">{p.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-sub">{p.age || '—'}</td>
                    <td className="py-3 text-center text-sub">{p.assessmentCount}</td>
                    <td className="py-3 text-right">
                      {p.latestRisk !== null ? (
                        <RiskBadge value={p.latestRisk} category={p.riskCategory} />
                      ) : (
                        <span className="text-muted text-xs">No data</span>
                      )}
                    </td>
                    <td className="py-3 text-sub text-xs">{p.lastAssessed}</td>
                    <td className="py-3 text-right">
                      <span className="text-mint text-xs hover:underline">View →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

function FilterBtn({ label, active, onClick, color = 'mint' }) {
  const colors = {
    mint: 'border-mint text-mint bg-mint-dim',
    rose: 'border-rose text-rose bg-rose/10',
    amber: 'border-amber text-amber bg-amber/10',
    sage: 'border-sage text-sage bg-sage/10',
  };
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 rounded-lg text-xs font-bold border transition whitespace-nowrap ${
        active ? colors[color] : 'border-mint-dim/50 text-sub hover:border-mint-dim'
      }`}
    >
      {label}
    </button>
  );
}

function RiskBadge({ value, category }) {
  const config = {
    HIGH: { color: 'text-rose' },
    MODERATE: { color: 'text-amber' },
    LOW: { color: 'text-sage' },
  }[category] || { color: 'text-muted' };
  return <span className={`font-bold text-lg ${config.color}`}>{value}%</span>;
}