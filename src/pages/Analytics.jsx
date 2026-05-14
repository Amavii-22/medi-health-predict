import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';
import Card from '../components/Card';
import api from '../lib/api';

// ============================================================
// SAMPLE DATA (fallback when no real data exists)
// ============================================================

const SAMPLE_TREND = [
  { month: 'Oct', diabetes: 78, heart: 30, kidney: 22 },
  { month: 'Nov', diabetes: 82, heart: 32, kidney: 21 },
  { month: 'Dec', diabetes: 78, heart: 30, kidney: 22 },
  { month: 'Jan', diabetes: 84, heart: 35, kidney: 20 },
  { month: 'Feb', diabetes: 76, heart: 31, kidney: 21 },
  { month: 'Mar', diabetes: 71, heart: 25, kidney: 18 },
  { month: 'Apr', diabetes: 68, heart: 23, kidney: 17 },
  { month: 'May', diabetes: 65, heart: 20, kidney: 14 },
];

const FALLBACK_SHAP = {
  diabetes: [
    { name: 'Glucose', value: 42, color: '#ffb938' },
    { name: 'BMI', value: 31, color: '#4ade80' },
    { name: 'Age', value: 18, color: '#a78bfa' },
    { name: 'Insulin', value: 12, color: '#10d996' },
  ],
  heart: [
    { name: 'Blood Pressure', value: 38, color: '#ff4f7b' },
    { name: 'Cholesterol', value: 32, color: '#ffb938' },
    { name: 'Age', value: 22, color: '#a78bfa' },
    { name: 'Smoking', value: 14, color: '#10d996' },
  ],
  kidney: [
    { name: 'Creatinine', value: 45, color: '#7dd3fc' },
    { name: 'Haemoglobin', value: 28, color: '#10d996' },
    { name: 'Blood Pressure', value: 19, color: '#ff4f7b' },
    { name: 'Age', value: 11, color: '#a78bfa' },
  ],
};

const SAMPLE_ASSESSMENT = {
  diabetes_risk: 65,
  heart_risk: 20,
  kidney_risk: 14,
  overall_risk: 58,
  glucose: 148,
  blood_pressure: 132,
  creatinine: 1.1,
  bmi: 26.4,
  created_at: new Date().toISOString(),
  shap_values: JSON.stringify(FALLBACK_SHAP),
  recommendations: null,
};

const DISEASE_META = {
  diabetes: { icon: '🍭', label: 'Diabetes', color: '#ffb938' },
  heart: { icon: '❤️', label: 'Heart', color: '#10d996' },
  kidney: { icon: '🫘', label: 'Kidney', color: '#7dd3fc' },
};

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function Analytics() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [latestAssessment, setLatestAssessment] = useState(SAMPLE_ASSESSMENT);
  const [loading, setLoading] = useState(true);
  const [shapDisease, setShapDisease] = useState('diabetes');

  useEffect(() => {
    let mounted = true;

    async function fetchHistory() {
      try {
        const response = await api.get('/history');
        if (!mounted) return;

        const data = response.data;
        if (data.assessments && data.assessments.length > 0) {
          setHistory(data.assessments);
          setLatestAssessment(data.assessments[0]);
        }
      } catch (err) {
        console.warn('History endpoint not available, using sample data', err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchHistory();
    return () => { mounted = false; };
  }, []);

  // ============================================================
  // PARSE SHAP & RECOMMENDATIONS (could be JSON string from DB)
  // ============================================================

  const shapData = parseJSON(latestAssessment?.shap_values, FALLBACK_SHAP);
  const recommendations = parseJSON(latestAssessment?.recommendations, null);

  // ============================================================
  // COMPUTED VALUES
  // ============================================================

  const trendData =
    history.length > 0
      ? history
          .slice()
          .reverse()
          .map((a, i) => ({
            month: getMonthLabel(a.created_at, i),
            fullDate: formatFullDateTime(a.created_at),
            assessmentNum: i + 1,
            diabetes: Math.round(a.diabetes_risk || 0),
            heart: Math.round(a.heart_risk || 0),
            kidney: Math.round(a.kidney_risk || 0),
          }))
      : SAMPLE_TREND;

  const overallRisk = latestAssessment?.overall_risk || 58;
  const overallStatus =
    overallRisk < 30 ? 'LOW' : overallRisk < 70 ? 'MODERATE' : 'HIGH';
  const overallColor =
    overallRisk < 30 ? '#4ade80' : overallRisk < 70 ? '#ffb938' : '#ff4f7b';

  const diabetesRisk = Math.round(latestAssessment?.diabetes_risk || 0);
  const heartRisk = Math.round(latestAssessment?.heart_risk || 0);
  const kidneyRisk = Math.round(latestAssessment?.kidney_risk || 0);

  // Find highest risk disease
  const risks = [
    { key: 'diabetes', name: 'Diabetes', score: diabetesRisk },
    { key: 'heart', name: 'Heart', score: heartRisk },
    { key: 'kidney', name: 'Kidney', score: kidneyRisk },
  ];
  const highestRisk = risks.reduce(
    (max, r) => (r.score > max.score ? r : max),
    risks[0]
  );

  // Get the relevant driver metric for the highest risk disease
  const driverMessage = getDriverMessage(highestRisk.key, latestAssessment);

  // SHAP for currently selected disease
  const currentShap = shapData[shapDisease] || FALLBACK_SHAP[shapDisease];

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <>
      {/* HEADER */}
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Analytics & Recommendations
          </h1>
          <p className="text-sm text-sub mt-1">
            High risk insights, SHAP explanations, and AI lifestyle guidance
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm font-medium hover:border-mint hover:text-white transition flex items-center gap-2"
        >
          📄 Export PDF
        </button>
      </div>

      {/* HIGH RISK ALERT — dynamic for any disease */}
      {highestRisk.score > 50 && (
        <div className="bg-amber/10 border border-amber/30 rounded-2xl p-5 mb-6">
          <div className="flex justify-between items-start gap-4 flex-wrap">
            <div className="flex items-start gap-3 flex-1">
              <span className="text-3xl">{DISEASE_META[highestRisk.key].icon}</span>
              <div>
                <h3 className="font-display font-bold text-amber text-lg mb-1">
                  High Risk Alert — {highestRisk.name} Disease
                </h3>
                <p className="text-sm text-sub leading-relaxed">
                  Your {highestRisk.name.toLowerCase()} risk score of{' '}
                  <strong className="text-amber">{highestRisk.score}%</strong> requires immediate
                  lifestyle attention. {driverMessage} See SHAP analysis and personalised
                  recommendations below.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => navigate('/predict')}
                className="bg-rose/20 border border-rose text-rose px-4 py-2 rounded-lg text-xs font-bold hover:bg-rose/30 transition whitespace-nowrap"
              >
                🔄 Re-assess
              </button>
              <button
                onClick={() => navigate('/chatbot')}
                className="bg-mint text-ink px-4 py-2 rounded-lg text-xs font-bold hover:bg-mint/90 transition whitespace-nowrap"
              >
                💬 Ask VitaBot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TREND CHART — uses real history data */}
      <Card
        title={`Health Risk Trend — ${trendData.length} Assessment${trendData.length !== 1 ? 's' : ''}`}
        className="mb-4"
      >
        <div className="flex justify-end gap-3 text-xs text-muted mb-3 flex-wrap">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber inline-block" /> Diabetes
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-mint inline-block" /> Heart
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sky inline-block" /> Kidney
          </span>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="month" stroke="#92a39e" style={{ fontSize: '12px' }} />
            <YAxis domain={[0, 100]} stroke="#92a39e" style={{ fontSize: '12px' }} />
            <Tooltip
              contentStyle={{
                background: '#0c1612',
                border: '1px solid rgba(16,217,150,0.2)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            <Line type="monotone" dataKey="diabetes" stroke="#ffb938" strokeWidth={3}
              dot={{ fill: '#ffb938', r: 4 }} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="heart" stroke="#10d996" strokeWidth={3}
              dot={{ fill: '#10d996', r: 4 }} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="kidney" stroke="#7dd3fc" strokeWidth={2}
              strokeDasharray="5 5" dot={{ fill: '#7dd3fc', r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* OVERALL RISK + SHAP (with disease selector) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Card title="Overall Risk Profile">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs text-sub">Multi-disease combined score</span>
            <span
              className="px-3 py-1 rounded-full text-xs font-bold border"
              style={{
                background: `${overallColor}10`,
                borderColor: `${overallColor}40`,
                color: overallColor,
              }}
            >
              {overallStatus}
            </span>
          </div>

          <div className="flex justify-center mb-6">
            <CircularGauge value={overallRisk} color={overallColor} size={180} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <RiskBreakdown label="Diabetes" value={diabetesRisk} color="#ffb938" />
            <RiskBreakdown label="Heart" value={heartRisk} color="#10d996" />
            <RiskBreakdown label="Kidney" value={kidneyRisk} color="#7dd3fc" />
          </div>
        </Card>

        <Card title="Feature Importance (SHAP)">
          {/* Disease selector tabs */}
          <div className="flex gap-2 mb-4 flex-wrap">
            {Object.entries(DISEASE_META).map(([key, meta]) => (
              <button
                key={key}
                onClick={() => setShapDisease(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  shapDisease === key
                    ? 'bg-mint-dim border border-mint text-mint'
                    : 'border border-mint-dim/50 text-sub hover:border-mint-dim'
                }`}
              >
                <span>{meta.icon}</span>
                {meta.label}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {currentShap.map((feature, i) => (
              <ShapBar
                key={feature.name + i}
                name={feature.name}
                value={feature.value}
                color={
                  feature.color ||
                  ['#ffb938', '#4ade80', '#a78bfa', '#10d996'][i % 4]
                }
              />
            ))}
          </div>

          <p className="text-xs text-muted mt-6 leading-relaxed">
            💡 SHAP shows how much each feature contributes to your <strong>
            {DISEASE_META[shapDisease].label.toLowerCase()}</strong> risk score.
            Higher values = stronger influence.
          </p>
        </Card>
      </div>

      {/* AI RECOMMENDATIONS (from GPT, with rule-based fallback) */}
      <Card>
        <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
          <h3 className="font-display font-bold flex items-center gap-2">
            🤖 Personalised Lifestyle Recommendations
            {recommendations && (
              <span className="text-[10px] font-normal text-mint bg-mint-dim px-2 py-0.5 rounded-full">
                Powered by GPT-4o
              </span>
            )}
          </h3>
          <span className="text-xs text-muted">
            Based on your latest assessment
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendations ? (
            <>
              <AIRecCard
                icon="🥗"
                category="Dietary"
                data={recommendations.dietary}
              />
              <AIRecCard
                icon="💪"
                category="Activity"
                data={recommendations.activity}
              />
              <AIRecCard
                icon="🩺"
                category="Medical"
                data={recommendations.medical}
              />
            </>
          ) : (
            <>
              <RecommendationCard
                icon="🥗"
                title="Dietary Changes"
                items={[
                  'Reduce refined sugar intake',
                  'Increase fiber: vegetables, oats, whole grains',
                  'Switch to low-GI foods (brown rice, quinoa)',
                  'Limit processed foods and sugary drinks',
                ]}
                priority={diabetesRisk > 60 ? 'High' : 'Medium'}
              />
              <RecommendationCard
                icon="🏃"
                title="Physical Activity"
                items={[
                  '30 minutes brisk walking daily',
                  'Strength training 2-3x per week',
                  'Reduce sedentary time',
                  'Try yoga or stretching exercises',
                ]}
                priority={overallRisk > 60 ? 'High' : 'Medium'}
              />
              <RecommendationCard
                icon="🩺"
                title="Medical Consultation"
                items={[
                  'HbA1c blood test within 30 days',
                  'Fasting glucose test',
                  'Annual cholesterol panel',
                  'Discuss family history with doctor',
                ]}
                priority={heartRisk > 60 ? 'High' : 'Medium'}
              />
            </>
          )}
        </div>

        <button
          onClick={() => navigate('/chatbot')}
          className="mt-4 border border-mint text-mint px-4 py-2 rounded-lg text-sm font-medium hover:bg-mint-dim transition"
        >
          💬 Ask VitaBot for more advice →
        </button>
      </Card>

      {loading && (
        <div className="fixed bottom-4 right-4 bg-ink-3 border border-mint-dim rounded-lg px-4 py-2 text-xs text-sub">
          Loading your data...
        </div>
      )}
    </>
  );
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

function parseJSON(value, fallback) {
  if (!value) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function getMonthLabel(dateStr, fallbackIndex) {
  if (!dateStr) {
    const months = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];
    return months[fallbackIndex % months.length];
  }
  const date = new Date(dateStr);
  const day = date.getDate();
  const month = date.toLocaleString('default', { month: 'short' });
  return `${day} ${month}`;  // "10 May"
}

function formatFullDateTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleString('default', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function getDriverMessage(diseaseKey, assessment) {
  if (!assessment) return '';

  const messages = {
    diabetes: assessment.glucose
      ? `Your glucose level (${assessment.glucose} mg/dL) is the primary driver.`
      : 'Glucose levels are a key factor.',
    heart: assessment.blood_pressure
      ? `Your blood pressure (${assessment.blood_pressure} mmHg) is a key driver.`
      : 'Blood pressure is a major factor.',
    kidney: assessment.creatinine
      ? `Your creatinine level (${assessment.creatinine} mg/dL) suggests kidney function needs attention.`
      : 'Kidney function metrics need attention.',
  };

  return messages[diseaseKey] || '';
}

// ============================================================
// SUB-COMPONENTS
// ============================================================

function CircularGauge({ value, color, size = 180 }) {
  const strokeWidth = size / 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={color} strokeWidth={strokeWidth}
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="font-display text-5xl font-bold" style={{ color }}>
          {Math.round(value)}
        </div>
        <div className="text-[10px] uppercase tracking-wider text-muted mt-1">
          /100 RISK
        </div>
      </div>
    </div>
  );
}

function RiskBreakdown({ label, value, color }) {
  return (
    <div className="bg-ink-3 border border-mint-dim rounded-xl p-3 text-center hover:border-mint transition">
      <div className="font-display text-2xl font-bold" style={{ color }}>
        {value}%
      </div>
      <div className="text-xs text-muted mt-1">{label}</div>
    </div>
  );
}

function TrendTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0].payload;

  const labels = {
    diabetes: '🍭 Diabetes',
    heart: '❤️ Heart',
    kidney: '🫘 Kidney',
  };

  return (
    <div className="bg-ink-2 border border-mint rounded-lg p-3 text-xs shadow-xl">
      <div className="flex items-center justify-between gap-4 mb-2 pb-2 border-b border-mint-dim">
        <span className="font-bold text-mint">
          Assessment #{data.assessmentNum || '?'}
        </span>
      </div>
      {data.fullDate && (
        <div className="text-muted mb-2 text-[10px]">📅 {data.fullDate}</div>
      )}
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex justify-between items-center gap-4">
            <span style={{ color: entry.color }}>
              {labels[entry.dataKey] || entry.name}
            </span>
            <span className="font-bold text-white">{entry.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ShapBar({ name, value, color }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-xs text-sub">{name}</span>
        <span className="text-xs font-bold" style={{ color }}>
          {(value / 100).toFixed(2)}
        </span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.min(value, 100)}%`, background: color }} />
      </div>
    </div>
  );
}

function AIRecCard({ icon, category, data }) {
  if (!data) return null;

  const priority = data.priority || 'MEDIUM';
  const priorityStyles = {
    HIGH: 'bg-rose/10 text-rose border-rose/30',
    MEDIUM: 'bg-amber/10 text-amber border-amber/30',
    LOW: 'bg-sage/10 text-sage border-sage/30',
  };

  return (
    <div className="bg-ink-3 border border-mint-dim rounded-xl p-4 hover:border-mint transition flex flex-col">
      <div className="flex justify-between items-start mb-3">
        <div className="text-3xl">{icon}</div>
        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${priorityStyles[priority]}`}>
          {priority}
        </span>
      </div>
      <div className="text-[10px] uppercase tracking-widest text-muted mb-1">
        {category}
      </div>
      <h4 className="font-display font-bold text-sm mb-2">{data.title}</h4>
      <p className="text-xs text-sub leading-relaxed">{data.advice}</p>
    </div>
  );
}

function RecommendationCard({ icon, title, items, priority }) {
  const priorityColor =
    priority === 'High'
      ? 'bg-rose/10 text-rose border-rose/30'
      : priority === 'Medium'
      ? 'bg-amber/10 text-amber border-amber/30'
      : 'bg-sage/10 text-sage border-sage/30';

  return (
    <div className="bg-ink-3 border border-mint-dim rounded-xl p-4 hover:border-mint transition">
      <div className="flex justify-between items-start mb-3">
        <div className="text-3xl">{icon}</div>
        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${priorityColor}`}>
          {priority}
        </span>
      </div>
      <h4 className="font-display font-bold text-sm mb-3">{title}</h4>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="text-xs text-sub flex items-start gap-2">
            <span className="text-mint shrink-0 mt-0.5">✓</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}