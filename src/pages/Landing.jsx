import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="min-h-screen bg-ink">
      {/* NAV */}
      <nav className="sticky top-0 z-50 h-16 bg-ink/80 backdrop-blur-xl border-b border-mint-dim flex items-center justify-between px-16">
        <div className="flex items-center gap-2 font-display font-bold text-lg text-mint">
          <span className="w-2 h-2 rounded-full bg-mint animate-pulse" />
          MediHealth Predict
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sub hover:text-mint text-sm px-4 py-2">
            Sign In
          </Link>
          <Link to="/register" className="bg-mint text-ink px-5 py-2 rounded-lg text-sm font-bold hover:bg-mint/90">
            Get Started →
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <div className="max-w-6xl mx-auto px-8 pt-20 pb-16 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 bg-mint-dim border border-mint rounded-full px-3 py-1 mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-mint animate-pulse" />
            <span className="text-[11px] font-bold text-mint uppercase tracking-wider">
            Medicare
            </span>
          </div>
          <h1 className="font-display text-5xl lg:text-6xl font-bold leading-tight tracking-tight mb-4">
            Detect Disease Risk<br />Before <span className="text-mint">Symptoms</span><br />Appear
          </h1>
          <p className="text-sub text-lg leading-relaxed mb-7 max-w-lg">
            MediHealth Predict uses machine learning to simultaneously assess your risk for diabetes, heart disease, and kidney disease — from simple health parameters.
          </p>
          <div className="flex gap-3 flex-wrap">
            <Link to="/register" className="bg-mint text-ink px-7 py-3 rounded-xl font-bold hover:bg-mint/90">
              Start Free Assessment →
            </Link>
            <Link to="/dashboard" className="border border-mint-dim text-sub px-7 py-3 rounded-xl font-bold hover:border-mint hover:text-white">
              Live Demo
            </Link>
          </div>
        </div>

        <div className="bg-ink-2 border border-mint rounded-3xl p-6 shadow-2xl">
          <div className="flex justify-between mb-4">
            <span className="font-display font-bold text-sm">Health Risk Report</span>
            <span className="bg-sage/20 text-sage px-2 py-0.5 rounded text-xs font-bold">
              ✓ COMPLETE
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <GaugeBox label="Diabetes" value="65%" color="#ffb938" dash={46} />
            <GaugeBox label="Heart" value="20%" color="#4ade80" dash={106} />
            <GaugeBox label="Kidney" value="14%" color="#4ade80" dash={113} />
          </div>
        </div>
      </div>

      {/* FEATURES */}
      <section className="bg-ink-2 border-y border-mint-dim py-14 px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center text-[11px] font-bold tracking-widest text-mint uppercase mb-2">
            Why MediHealth Predict
          </div>
          <h2 className="text-center font-display font-bold text-3xl mb-10">
            Everything you need for preventive healthcare
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Feat
              icon="🧬"
              iconBg="rgba(16,217,150,.1)"
              title="Multi-Disease Analysis"
              text="Simultaneously predicts risk for diabetes, heart disease, kidney disease and liver conditions from one single input session."
            />
            <Feat
              icon="🔍"
              iconBg="rgba(56,182,255,.1)"
              title="Explainable AI"
              text="Every prediction comes with SHAP/LIME breakdowns showing which health factors are driving your risk score — total transparency."
            />
            <Feat
              icon="💬"
              iconBg="rgba(155,126,255,.1)"
              title="AI Health Chatbot"
              text="VitaBot answers your health questions, explains every result, and gives personalised lifestyle advice available 24/7."
            />
            <Feat
              icon="📊"
              iconBg="rgba(255,185,56,.1)"
              title="Analytics Dashboard"
              text="Track health risk trends over time, compare ML model performance, and visualise disease correlation matrices."
            />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-6xl mx-auto px-8 py-16">
        <div className="text-center text-[11px] font-bold tracking-widest text-mint uppercase mb-2">
          Process
        </div>
        <h2 className="text-center font-display font-bold text-3xl mb-10">
          How MediHealth Predict works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Step
            num="1"
            title="Create Account"
            text="Register free in under 60 seconds. No medical background needed."
          />
          <Step
            num="2"
            title="Enter Parameters"
            text="Input basic health metrics — glucose, BMI, cholesterol, blood pressure."
          />
          <Step
            num="3"
            title="Get Risk Scores"
            text="XGBoost model returns colour-coded risk scores for each disease in <5 seconds."
          />
          <Step
            num="4"
            title="Act on Advice"
            text="VitaBot gives personalised lifestyle recommendations and tracks your progress."
          />
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-8 pb-16">
        <div className="bg-gradient-to-r from-mint-dim to-mint-dim border border-mint rounded-2xl p-10 flex items-center justify-between flex-wrap gap-6">
          <div>
            <h2 className="font-display font-bold text-2xl mb-2">
              Ready to take control of your health?
            </h2>
            <p className="text-sub text-sm">
              Join users using MediHealth Predict for early disease detection.
            </p>
          </div>
          <Link
            to="/register"
            className="bg-mint text-ink px-7 py-3 rounded-xl font-bold hover:bg-mint/90"
          >
            Create Free Account →
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-mint-dim px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
          <p>© 2026 MediHealth Predict</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-mint">Privacy</a>
            <a href="#" className="hover:text-mint">Terms</a>
            <a href="#" className="hover:text-mint">Contact</a>
            <a href="#" className="hover:text-mint">Research</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ============================================================
// HELPER COMPONENTS — defined BELOW the main component
// ============================================================

function GaugeBox({ label, value, color, dash }) {
  return (
    <div className="bg-ink-3 border border-mint-dim rounded-xl p-3 text-center">
      <div className="text-[10px] uppercase tracking-wider text-muted mb-2">{label}</div>
      <svg width="54" height="54" viewBox="0 0 54 54" className="mx-auto mb-1">
        <circle
          cx="27" cy="27" r="21" fill="none"
          stroke="rgba(255,255,255,.05)" strokeWidth="5"
        />
        <circle
          cx="27" cy="27" r="21" fill="none"
          stroke={color} strokeWidth="5"
          strokeDasharray="132" strokeDashoffset={dash}
          strokeLinecap="round" transform="rotate(-90 27 27)"
        />
      </svg>
      <div className="font-display text-sm font-bold" style={{ color }}>{value}</div>
    </div>
  );
}

function Feat({ icon, iconBg, title, text }) {
  return (
    <div className="bg-ink-3 border border-mint-dim rounded-xl p-5 hover:border-mint hover:-translate-y-1 transition">
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center text-lg mb-3"
        style={{ background: iconBg || 'rgba(16,217,150,.1)' }}
      >
        {icon}
      </div>
      <div className="font-display font-bold mb-1">{title}</div>
      <div className="text-sm text-sub font-light leading-relaxed">{text}</div>
    </div>
  );
}

function Step({ num, title, text }) {
  return (
    <div className="text-center">
      <div className="w-14 h-14 rounded-full bg-mint-dim border-2 border-mint flex items-center justify-center mx-auto mb-4 font-display font-bold text-lg text-mint">
        {num}
      </div>
      <div className="font-display font-bold mb-2">{title}</div>
      <div className="text-sm text-sub leading-relaxed">{text}</div>
    </div>
  );
}