import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import PatientSelector from '../components/PatientSelector';
import api from '../lib/api';

const STAFF_AND_ADMIN_ROLES = [
  'doctor', 'nurse', 'lab_technician',
  'hospital_admin', 'super_admin',
];

export default function Predict() {
  const navigate = useNavigate();

  // Detect user role from localStorage
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isStaffOrAdmin = STAFF_AND_ADMIN_ROLES.includes(user.role);

  // Patient selection (for staff/admin only)
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [params, setParams] = useState({
    age: 45,
    gender: 'Male',
    bmi: 26.4,
    glucose: 148,
    bp: 132,
    cholesterol: 215,
    insulin: 140,
    haemoglobin: 13.5,
    creatinine: 1.1,
    blood_urea: 30,
    albumin_urine: 0,
    smoking: 'Never Smoked',
    activity: 'Moderately Active',
    pregnancies: 2,
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (key, value) => setParams({ ...params, [key]: value });

  async function analyze() {
    // Validation: staff/admin must select a patient
    if (isStaffOrAdmin && !selectedPatient) {
      setError('Please select or add a patient before running the assessment.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const requestBody = {
        age: params.age,
        gender: params.gender,
        bmi: params.bmi,
        glucose: params.glucose,
        blood_pressure: params.bp,
        cholesterol: params.cholesterol,
        insulin: params.insulin,
        haemoglobin: params.haemoglobin,
        creatinine: params.creatinine,
        blood_urea: params.blood_urea,
        albumin_urine: params.albumin_urine,
        smoking: params.smoking,
        activity: params.activity,
        pregnancies: params.pregnancies,
      };

      // Add patient_id if staff is assessing a patient
      if (isStaffOrAdmin && selectedPatient) {
        requestBody.patient_id = selectedPatient.id;
      }

      const { data } = await api.post('/predict', requestBody);
      setResult(data);
    } catch (err) {
      console.error('Prediction error:', err);
      setError(
        err.response?.data?.error ||
        'Prediction failed. Please make sure you are logged in and try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  const showPregnancies = params.gender === 'Female';

  return (
    <>
      {/* HEADER */}
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            {isStaffOrAdmin ? 'Clinical Assessment 🩺' : 'New Health Assessment'}
          </h1>
          <p className="text-sm text-sub mt-1">
            {isStaffOrAdmin
              ? 'Run multi-disease risk analysis for your patients'
              : 'Enter your parameters for multi-disease AI analysis'}
          </p>
        </div>
        <span className="bg-mint-dim border border-mint text-mint px-3 py-1.5 rounded-full text-xs font-bold">
          ⚡ Powered by XGBoost + LightGBM
        </span>
      </div>

      {/* PATIENT SELECTOR (staff/admin only) */}
      {isStaffOrAdmin && (
        <PatientSelector onPatientChange={setSelectedPatient} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4">
        {/* LEFT — FORM */}
        <Card title="Health Parameters">
          {/* PERSONAL INFORMATION */}
          <SectionLabel>PERSONAL INFORMATION</SectionLabel>
          <NumberField
            label="Age" value={params.age} min={18} max={120}
            suffix="yrs" normalRange="18-90"
            onChange={(v) => update('age', v)}
          />
          <SelectField
            label="Gender" value={params.gender}
            onChange={(v) => update('gender', v)}
            options={['Male', 'Female']}
          />
          <NumberField
            label="BMI" value={params.bmi} min={10} max={60} step={0.1}
            normalRange="18.5-24.9"
            onChange={(v) => update('bmi', v)}
          />

          {/* VITAL SIGNS */}
          <SectionLabel>VITAL SIGNS</SectionLabel>
          <NumberField
            label="Blood Glucose" value={params.glucose} min={50} max={400}
            suffix="mg/dL" normalRange="70-100 (fasting)"
            onChange={(v) => update('glucose', v)}
          />
          <NumberField
            label="Blood Pressure" value={params.bp} min={60} max={250}
            suffix="mmHg" normalRange="< 120 (systolic)"
            onChange={(v) => update('bp', v)}
          />
          <NumberField
            label="Cholesterol" value={params.cholesterol} min={50} max={500}
            suffix="mg/dL" normalRange="< 200"
            onChange={(v) => update('cholesterol', v)}
          />

          {/* BLOOD WORK */}
          <SectionLabel>BLOOD WORK</SectionLabel>
          <NumberField
            label="Insulin" value={params.insulin} min={0} max={500}
            suffix="μU/mL" normalRange="2-25"
            onChange={(v) => update('insulin', v)}
          />
          <NumberField
            label="Haemoglobin" value={params.haemoglobin} min={3} max={25} step={0.1}
            suffix="g/dL" normalRange="13.5-17.5 (M) / 12-15.5 (F)"
            onChange={(v) => update('haemoglobin', v)}
          />

          {/* KIDNEY MARKERS */}
          <SectionLabel>🫘 KIDNEY MARKERS</SectionLabel>
          <NumberField
            label="Serum Creatinine" value={params.creatinine} min={0.1} max={15} step={0.1}
            suffix="mg/dL" normalRange="0.6-1.2"
            onChange={(v) => update('creatinine', v)}
          />
          <NumberField
            label="Blood Urea (BUN)" value={params.blood_urea} min={1} max={200}
            suffix="mg/dL" normalRange="7-20"
            onChange={(v) => update('blood_urea', v)}
          />
          <NumberField
            label="Albumin in Urine" value={params.albumin_urine} min={0} max={5} step={1}
            suffix="(0-4)" normalRange="0 (none) / 4 (severe)"
            onChange={(v) => update('albumin_urine', v)}
          />

          {/* LIFESTYLE */}
          <SectionLabel>LIFESTYLE</SectionLabel>
          <SelectField
            label="🚬 Smoking Status" value={params.smoking}
            onChange={(v) => update('smoking', v)}
            options={['Never Smoked', 'Former Smoker', 'Current Smoker', 'Occasional']}
          />
          <SelectField
            label="🏃 Physical Activity" value={params.activity}
            onChange={(v) => update('activity', v)}
            options={['Sedentary', 'Lightly Active', 'Moderately Active', 'Very Active', 'Extra Active']}
          />

          {showPregnancies && (
            <NumberField
              label="🤰 Pregnancies" value={params.pregnancies} min={0} max={20}
              suffix="count" normalRange="0+"
              onChange={(v) => update('pregnancies', v)}
            />
          )}

          {!showPregnancies && (
            <div className="bg-ink-3 border border-mint-dim rounded-lg p-3 mb-3 text-xs text-muted text-center">
              💡 Pregnancies field appears for Female users
            </div>
          )}

          {/* Warning if staff hasn't selected patient */}
          {isStaffOrAdmin && !selectedPatient && (
            <div className="bg-amber/10 border border-amber/30 text-amber text-xs rounded-lg px-3 py-2 mb-2 mt-4">
              ⚠️ Select a patient at the top before running the assessment
            </div>
          )}

          <button
            onClick={analyze}
            disabled={loading || (isStaffOrAdmin && !selectedPatient)}
            className="w-full mt-2 bg-mint text-ink font-bold py-3 rounded-xl hover:bg-mint/90 transition shadow-lg shadow-mint/20 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading
              ? '🔬 Analysing...'
              : isStaffOrAdmin
                ? '🩺 Run Clinical Assessment'
                : '🔍 Analyse My Health Risk'
            }
          </button>
        </Card>

        {/* RIGHT — RESULTS */}
        <div className="space-y-4">
          {error && (
            <Card>
              <div className="text-rose flex items-start gap-3">
                <span className="text-2xl">⚠️</span>
                <div>
                  <div className="font-bold mb-1">Prediction Error</div>
                  <div className="text-sm text-sub">{error}</div>
                  <button
                    onClick={() => navigate('/login')}
                    className="mt-3 text-xs text-mint hover:underline"
                  >
                    → Try logging in again
                  </button>
                </div>
              </div>
            </Card>
          )}

          {loading && !result && (
            <Card>
              <div className="text-center py-20">
                <div className="text-6xl mb-4 animate-pulse">🔬</div>
                <h3 className="font-display font-bold text-lg mb-2">
                  AI is analysing your health profile...
                </h3>
                <p className="text-sm text-sub mb-4">
                  Running XGBoost + LightGBM models with SHAP explanations
                </p>
                <div className="flex justify-center gap-2">
                  <div className="w-2 h-2 bg-mint rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                  <div className="w-2 h-2 bg-mint rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-mint rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            </Card>
          )}

          {!result && !loading && !error && (
            <Card>
              <div className="text-center py-32 text-sub">
                <div className="text-6xl mb-4 opacity-50">🩺</div>
                <h3 className="font-display font-bold text-lg mb-2">
                  {isStaffOrAdmin && !selectedPatient
                    ? '👆 Select a patient to start'
                    : 'Ready for analysis'}
                </h3>
                <p className="text-sm max-w-xs mx-auto">
                  {isStaffOrAdmin && !selectedPatient
                    ? 'Choose an existing patient or add a new one above, then fill in their health parameters.'
                    : 'Enter your health parameters on the left and click Analyse to get AI predictions for diabetes, heart, and kidney risk.'}
                </p>
                <div className="mt-6 grid grid-cols-3 gap-3 max-w-md mx-auto">
                  <PresetButton
                    label="🟢 Low Risk"
                    onClick={() => setParams({
                      ...params,
                      age: 28, bmi: 22, glucose: 90, bp: 115,
                      cholesterol: 170, creatinine: 0.8, blood_urea: 15,
                      albumin_urine: 0, haemoglobin: 14.5,
                      smoking: 'Never Smoked', activity: 'Very Active',
                    })}
                  />
                  <PresetButton
                    label="🟡 Moderate"
                    onClick={() => setParams({
                      ...params,
                      age: 50, bmi: 27, glucose: 130, bp: 135,
                      cholesterol: 220, creatinine: 1.3, blood_urea: 35,
                      albumin_urine: 1, haemoglobin: 13,
                      smoking: 'Former Smoker', activity: 'Lightly Active',
                    })}
                  />
                  <PresetButton
                    label="🔴 High Risk"
                    onClick={() => setParams({
                      ...params,
                      age: 65, bmi: 32, glucose: 220, bp: 170,
                      cholesterol: 280, creatinine: 4.0, blood_urea: 80,
                      albumin_urine: 4, haemoglobin: 8.5,
                      smoking: 'Current Smoker', activity: 'Sedentary',
                    })}
                  />
                </div>
                <p className="text-[10px] text-muted mt-3">
                  💡 Quick presets to test the system
                </p>
              </div>
            </Card>
          )}

          {result && (
            <>
              {/* CLINICAL ASSESSMENT BANNER (when staff did the assessment) */}
              {selectedPatient && (
                <Card className="bg-mint-dim/30 border-mint">
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-mint to-sky text-ink text-base font-bold flex items-center justify-center flex-shrink-0">
                      {getInitials(selectedPatient.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] uppercase tracking-widest text-mint font-bold mb-1">
                        🩺 Clinical Assessment Saved For
                      </div>
                      <div className="font-bold text-base">
                        {selectedPatient.name}
                      </div>
                      <div className="text-xs text-sub">
                        Patient ID #{selectedPatient.id} · {selectedPatient.email}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-mint/20 text-mint">
                      ✓ CLINICAL
                    </span>
                  </div>
                </Card>
              )}

              <Card>
                <div className="flex justify-between items-start flex-wrap gap-3">
                  <div>
                    <h3 className="font-display font-bold text-xl mb-1">
                      Analysis Complete ✅
                    </h3>
                    <p className="text-xs text-sub">
                      Multi-disease ML model · SHAP explained · Saved to {selectedPatient ? 'patient' : 'your'} history
                    </p>
                    {result.assessment_id && (
                      <p className="text-[10px] text-muted mt-1">
                        Assessment ID: #{result.assessment_id}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <div
                      className="font-display text-5xl font-bold leading-none"
                      style={{ color: getRiskColor(result.overall) }}
                    >
                      {Math.round(result.overall)}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-muted mt-1">
                      OVERALL RISK /100
                    </div>
                    <div
                      className="text-xs font-bold mt-1"
                      style={{ color: getRiskColor(result.overall) }}
                    >
                      {result.overall_status}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap mt-4 pt-4 border-t border-mint-dim">
                  <Chip icon="🚬" label={params.smoking} />
                  <Chip icon="🏃" label={params.activity} />
                  {showPregnancies && (
                    <Chip icon="🤰" label={`${params.pregnancies} pregnancies`} />
                  )}
                  <Chip icon="📊" label={`BMI ${params.bmi}`} />
                  <Chip icon="🫘" label={`Creatinine ${params.creatinine}`} />
                </div>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <DiseaseCard icon="🍭" name="Diabetes" data={result.diabetes} />
                <DiseaseCard icon="❤️" name="Heart" data={result.heart} />
                <DiseaseCard icon="🫘" name="Kidney" data={result.kidney} />
              </div>

              <Card>
                <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                  <h3 className="font-display font-bold flex items-center gap-2">
                    🤖 AI Lifestyle Recommendations
                    {result.recommendations && (
                      <span className="text-[10px] font-normal text-mint bg-mint-dim px-2 py-0.5 rounded-full">
                        Powered by GPT-4o
                      </span>
                    )}
                  </h3>
                  <button
                    onClick={() => {
                      if (selectedPatient) {
                        navigate(`/staff/patients/${selectedPatient.id}`);
                      } else {
                        navigate('/analytics');
                      }
                    }}
                    className="border border-mint text-mint px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-mint-dim transition"
                  >
                    {selectedPatient ? 'View Patient Profile →' : 'View Full Analytics →'}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {result.recommendations ? (
                    <>
                      <AIRecCard icon="🥗" category="DIETARY" data={result.recommendations.dietary} />
                      <AIRecCard icon="💪" category="ACTIVITY" data={result.recommendations.activity} />
                      <AIRecCard icon="🩺" category="MEDICAL" data={result.recommendations.medical} />
                    </>
                  ) : (
                    generateRecommendations(result, params).map((rec, i) => (
                      <RecCard key={i} icon={rec.icon} title={rec.title} text={rec.text} />
                    ))
                  )}
                </div>
                {!isStaffOrAdmin && (
                  <button
                    onClick={() => navigate('/chatbot')}
                    className="mt-4 border border-mint text-mint px-4 py-2 rounded-lg text-sm font-medium hover:bg-mint-dim transition"
                  >
                    💬 Ask VitaBot about these results →
                  </button>
                )}
              </Card>

              <Card>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-display font-bold mb-1">
                      {isStaffOrAdmin ? 'Assess another patient?' : 'Want a new analysis?'}
                    </h3>
                    <p className="text-xs text-sub">
                      {isStaffOrAdmin
                        ? 'Clear results and select a different patient to run another assessment.'
                        : 'Adjust your parameters and run again to track your progress over time.'}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setResult(null);
                      setError('');
                    }}
                    className="border border-mint text-mint px-4 py-2 rounded-lg text-sm font-medium hover:bg-mint-dim transition whitespace-nowrap"
                  >
                    🔄 New Analysis
                  </button>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  );
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

function getRiskColor(score) {
  if (score < 30) return '#4ade80';
  if (score < 70) return '#ffb938';
  return '#ff4f7b';
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

function generateRecommendations(result, params) {
  const recs = [];
  if (result.kidney && result.kidney.score > 50) {
    recs.push({
      icon: '🫘',
      title: 'Kidney Health Alert',
      text: `Creatinine ${params.creatinine} mg/dL and BUN ${params.blood_urea} mg/dL suggest kidney function needs medical attention. See nephrologist.`
    });
  }
  if (result.diabetes && result.diabetes.score > 50) {
    recs.push({
      icon: '🥗',
      title: 'Reduce Sugar Intake',
      text: `Glucose at ${params.glucose} mg/dL is above normal. Switch to low-GI foods.`
    });
  }
  if (result.heart && result.heart.score > 50) {
    recs.push({
      icon: '🩺',
      title: 'Cardiovascular Check-up',
      text: `Heart risk ${Math.round(result.heart.score)}% — consult cardiologist for ECG and lipid profile.`
    });
  }
  if (recs.length === 0) {
    recs.push({
      icon: '✅',
      title: "You're Doing Great!",
      text: 'Your health metrics are in good ranges. Continue your healthy lifestyle.'
    });
  }
  recs.push({
    icon: '💧',
    title: 'Stay Hydrated',
    text: 'Drink 2-3 liters of water daily. Supports kidney function and metabolism.'
  });
  return recs.slice(0, 3);
}

// ============================================================
// COMPONENTS
// ============================================================

function SectionLabel({ children }) {
  return (
    <div className="text-[10px] font-bold uppercase tracking-widest text-mint mt-4 mb-3 pt-3 border-t border-mint-dim first:mt-0 first:pt-0 first:border-0">
      {children}
    </div>
  );
}

function NumberField({ label, value, min, max, step = 1, suffix, normalRange, onChange }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between items-baseline mb-1.5">
        <span className="text-xs text-sub font-medium">{label}</span>
        {normalRange && (
          <span className="text-[10px] text-muted">
            Normal: <span className="text-mint">{normalRange}</span>
          </span>
        )}
      </div>
      <div className="relative">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const v = e.target.value;
            onChange(v === '' ? 0 : parseFloat(v));
          }}
          className="w-full px-3 py-2.5 bg-ink-3 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/10 transition pr-16 font-medium"
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-mint bg-mint-dim px-2 py-0.5 rounded font-bold pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <div className="mb-3">
      <label className="block text-xs text-sub font-medium mb-1.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2.5 bg-ink-3 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

function PresetButton({ label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="bg-ink-3 border border-mint-dim rounded-lg px-3 py-2 text-xs font-medium hover:border-mint hover:bg-mint-dim transition"
    >
      {label}
    </button>
  );
}

function Chip({ icon, label }) {
  return (
    <span className="inline-flex items-center gap-1 bg-ink-3 border border-mint-dim text-sub px-2.5 py-1 rounded-full text-xs">
      {icon} {label}
    </span>
  );
}

function DiseaseCard({ icon, name, data }) {
  if (!data) return null;
  const status = data.status || (data.score < 30 ? 'LOW' : data.score < 70 ? 'MODERATE' : 'HIGH');
  const statusBg = {
    LOW: 'bg-sage/10 text-sage border-sage/20',
    MODERATE: 'bg-amber/10 text-amber border-amber/20',
    HIGH: 'bg-rose/10 text-rose border-rose/20',
  }[status] || 'bg-amber/10 text-amber border-amber/20';
  const score = data.score || 0;
  const color = data.color || getRiskColor(score);
  const circumference = 2 * Math.PI * 50;
  const offset = circumference - (score / 100) * circumference;

  return (
    <Card>
      <div className="flex justify-between items-center mb-3">
        <span className="font-display font-bold text-sm flex items-center gap-1">
          {icon} {name}
        </span>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBg}`}>
          {status}
        </span>
      </div>
      <div className="flex items-center gap-3 mb-4">
        <div className="relative w-24 h-24 shrink-0">
          <svg width="96" height="96" viewBox="0 0 120 120" className="-rotate-90">
            <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
            <circle cx="60" cy="60" r="50" fill="none" stroke={color} strokeWidth="10"
              strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
              className="transition-all duration-700" />
          </svg>
        </div>
        <div>
          <div className="font-display text-3xl font-bold leading-none" style={{ color }}>
            {Math.round(score)}%
          </div>
          {data.confidence && (
            <div className="text-[11px] text-muted mt-1">
              Confidence: {Math.round(data.confidence)}%
            </div>
          )}
        </div>
      </div>
      {data.shap && data.shap.length > 0 && (
        <div className="space-y-2">
          <div className="text-[10px] uppercase tracking-wider text-muted mb-1">
            🔍 Top Contributing Factors
          </div>
          {data.shap.map((s, i) => (
            <ShapBar key={i} name={s.name} value={s.value} color={s.color || color} />
          ))}
        </div>
      )}
    </Card>
  );
}

function ShapBar({ name, value, color }) {
  return (
    <div>
      <div className="flex justify-between text-[11px] text-muted mb-1">
        <span className="truncate max-w-[140px]">{name}</span>
        <span>{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.min(value, 100)}%`, background: color }} />
      </div>
    </div>
  );
}

function RecCard({ icon, title, text }) {
  return (
    <div className="bg-ink-3 border border-mint-dim rounded-xl p-4 hover:border-mint transition">
      <div className="text-2xl mb-2">{icon}</div>
      <div className="font-display font-bold text-sm mb-2">{title}</div>
      <div className="text-xs text-sub leading-relaxed">{text}</div>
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
      <div className="text-[10px] uppercase tracking-widest text-muted mb-1">{category}</div>
      <h4 className="font-display font-bold text-sm mb-2">{data.title}</h4>
      <p className="text-xs text-sub leading-relaxed">{data.advice}</p>
    </div>
  );
}