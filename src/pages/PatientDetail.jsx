import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';
import Card from '../components/Card';
import api from '../lib/api';

export default function PatientDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const response = await api.get(`/admin/staff/patients/${id}`);
        if (mounted) setData(response.data);
      } catch (err) {
        console.error('Patient detail error:', err);
        if (mounted) {
          setError(err.response?.data?.error || 'Could not load patient');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id]);

  const addNote = async () => {
    if (!newNote.trim() || addingNote) return;
    setAddingNote(true);
    try {
      const response = await api.post(
        `/admin/staff/patients/${id}/notes`,
        { note_text: newNote.trim() }
      );
      setData({
        ...data,
        notes: [response.data.note, ...(data.notes || [])],
      });
      setNewNote('');
    } catch (err) {
      console.error('Add note error:', err);
      alert(err.response?.data?.error || 'Failed to add note');
    } finally {
      setAddingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-pulse">👤</div>
          <p className="text-sub text-sm">Loading patient details...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <div className="text-center py-12">
          <div className="text-5xl mb-3">⚠️</div>
          <h3 className="font-display font-bold text-lg mb-2 text-rose">
            Patient Not Found
          </h3>
          <p className="text-sm text-sub mb-4">{error || 'Could not load this patient'}</p>
          <button
            onClick={() => navigate('/staff/patients')}
            className="bg-mint text-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-mint/90 transition"
          >
            ← Back to Patients
          </button>
        </div>
      </Card>
    );
  }

  const { patient, assessments, notes } = data;
  const latest = assessments[0];
  const trendData = [...assessments].reverse();

  return (
    <>
      <div className="mb-6 flex justify-between items-start flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">{patient.name || 'Unknown'}</h1>
          <p className="text-sm text-sub mt-1">
            Patient #{patient.id} · {patient.email}
          </p>
        </div>
        <button
          onClick={() => navigate('/staff/patients')}
          className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm font-medium hover:border-mint hover:text-white transition"
        >
          ← Back to Patients
        </button>
      </div>

      {/* PATIENT INFO + LATEST RISK */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 mb-6">
        <Card title="Patient Info">
          <div className="space-y-3 text-sm">
            <InfoRow label="🆔 ID" value={`#${patient.id}`} />
            <InfoRow label="👤 Name" value={patient.name || '—'} />
            <InfoRow label="📧 Email" value={patient.email} />
            <InfoRow label="📞 Phone" value={patient.phone} />
            <InfoRow label="🎂 Age" value={patient.age ? `${patient.age} years` : '—'} />
            <InfoRow label="⚧ Gender" value={patient.gender} />
            <InfoRow label="📅 Joined" value={patient.joined} />
            <InfoRow label="📋 Total Assessments" value={patient.total_assessments} />
          </div>
        </Card>

        {latest ? (
          <Card title="Latest Assessment Summary">
            <div className="mb-4 text-xs text-muted">{latest.date}</div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <RiskCard label="Overall" value={latest.overall} icon="📊" big />
              <RiskCard label="Diabetes" value={latest.diabetes} icon="🍭" />
              <RiskCard label="Heart" value={latest.heart} icon="❤️" />
              <RiskCard label="Kidney" value={latest.kidney} icon="🫘" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
              <ParamChip label="BMI" value={latest.bmi || '—'} />
              <ParamChip label="Glucose" value={latest.glucose ? `${latest.glucose} mg/dL` : '—'} />
              <ParamChip label="BP" value={latest.bp ? `${latest.bp} mmHg` : '—'} />
              <ParamChip label="Creatinine" value={latest.creatinine ? `${latest.creatinine} mg/dL` : '—'} />
            </div>
          </Card>
        ) : (
          <Card title="Latest Assessment">
            <div className="text-center py-12 text-sub text-sm">
              <div className="text-4xl mb-2">📋</div>
              No assessments yet
            </div>
          </Card>
        )}
      </div>

      {/* RISK TREND CHART */}
      {assessments.length >= 2 && (
        <Card title={`Risk Trend Over Time (${assessments.length} assessments)`} className="mb-6">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#92a39e" style={{ fontSize: '11px' }} />
              <YAxis domain={[0, 100]} stroke="#92a39e" style={{ fontSize: '11px' }} />
              <Tooltip
                contentStyle={{
                  background: '#0c2217',
                  border: '1px solid rgba(16,217,150,0.3)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                labelStyle={{ color: '#10d996' }}
              />
              <Line type="monotone" dataKey="overall" stroke="#10d996" strokeWidth={3}
                dot={{ fill: '#10d996', r: 5 }} name="Overall" />
              <Line type="monotone" dataKey="diabetes" stroke="#ffb938" strokeWidth={2}
                dot={{ fill: '#ffb938', r: 3 }} name="Diabetes" />
              <Line type="monotone" dataKey="heart" stroke="#ff4f7b" strokeWidth={2}
                dot={{ fill: '#ff4f7b', r: 3 }} name="Heart" />
              <Line type="monotone" dataKey="kidney" stroke="#7dd3fc" strokeWidth={2}
                dot={{ fill: '#7dd3fc', r: 3 }} name="Kidney" />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* ASSESSMENT HISTORY TABLE */}
      {assessments.length > 0 && (
        <Card title="Assessment History" className="mb-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-mint-dim">
                  <th className="pb-3 font-medium">#</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium text-right">🍭 Diabetes</th>
                  <th className="pb-3 font-medium text-right">❤️ Heart</th>
                  <th className="pb-3 font-medium text-right">🫘 Kidney</th>
                  <th className="pb-3 font-medium text-right">Overall</th>
                </tr>
              </thead>
              <tbody>
                {assessments.map((a) => (
                  <tr key={a.id} className="border-b border-mint-dim/30 hover:bg-ink-3 transition">
                    <td className="py-3 text-muted">#{a.id}</td>
                    <td className="py-3">{a.date}</td>
                    <td className="py-3 text-right text-sub">{a.diabetes}%</td>
                    <td className="py-3 text-right text-sub">{a.heart}%</td>
                    <td className="py-3 text-right text-sub">{a.kidney}%</td>
                    <td className="py-3 text-right">
                      <span className="font-bold" style={{ color: getRiskColor(a.overall) }}>
                        {a.overall}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* CLINICAL NOTES */}
      <Card title="📝 Clinical Notes">
        <div className="mb-4">
          <textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Add a clinical note about this patient..."
            className="w-full px-3 py-2.5 bg-ink-3 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/10 transition resize-none"
            rows={3}
            disabled={addingNote}
          />
          <button
            onClick={addNote}
            disabled={!newNote.trim() || addingNote}
            className="mt-2 bg-mint text-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-mint/90 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {addingNote ? '⏳ Saving...' : '📝 Add Note'}
          </button>
        </div>

        {notes.length === 0 ? (
          <div className="text-center py-6 text-sub text-sm">
            No clinical notes yet. Add the first one above.
          </div>
        ) : (
          <div className="space-y-3">
            {notes.map((n) => (
              <div key={n.id} className="bg-ink-3 border border-mint-dim rounded-lg p-3">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-mint text-sm">{n.author_name}</span>
                  <span className="text-[10px] text-muted">{formatNoteDate(n.created_at)}</span>
                </div>
                <p className="text-sm text-sub whitespace-pre-wrap">{n.note_text}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}

function getRiskColor(score) {
  if (score < 30) return '#4ade80';
  if (score < 70) return '#ffb938';
  return '#ff4f7b';
}

function formatNoteDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleString('default', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-white">{value || '—'}</span>
    </div>
  );
}

function RiskCard({ label, value, icon, big }) {
  const color = getRiskColor(value || 0);
  return (
    <div className={`bg-ink-3 border border-mint-dim rounded-lg p-3 text-center ${big ? 'ring-2 ring-mint/20' : ''}`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className={`font-display font-bold ${big ? 'text-3xl' : 'text-2xl'}`} style={{ color }}>
        {Math.round(value || 0)}%
      </div>
      <div className="text-[10px] text-muted uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

function ParamChip({ label, value }) {
  return (
    <div className="bg-ink-3 border border-mint-dim rounded-lg p-2 text-center">
      <div className="text-[10px] text-muted uppercase tracking-wider">{label}</div>
      <div className="font-bold text-sm">{value}</div>
    </div>
  );
}