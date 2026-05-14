import { useState, useEffect } from 'react';
import Card from './Card';
import api from '../lib/api';

export default function PatientSelector({ onPatientChange }) {
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // 'select' | 'add' | 'edit'
  const [mode, setMode] = useState('select');

  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '',
    phone: '', dob: '', gender: 'Male',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Debounced search — ALL setState calls inside setTimeout (avoids cascading renders)
  useEffect(() => {
    let mounted = true;

    const timer = setTimeout(async () => {
      if (!mounted) return;

      // Empty search → clear results
      if (!searchQuery.trim() || mode !== 'select') {
        setSearchResults([]);
        setShowResults(false);
        return;
      }

      setIsSearching(true);
      try {
        const res = await api.get('/admin/staff/patients', {
          params: { search: searchQuery.trim() },
        });
        if (mounted) {
          setSearchResults(res.data.patients || []);
          setShowResults(true);
        }
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        if (mounted) setIsSearching(false);
      }
    }, searchQuery.trim() ? 300 : 0);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [searchQuery, mode]);

  // Notify parent when selected patient changes
  useEffect(() => {
    onPatientChange?.(selectedPatient);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatient]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (!e.target.closest('[data-search-area]')) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const selectPatient = (p) => {
    setSelectedPatient(p);
    setSearchQuery('');
    setShowResults(false);
    setMode('select');
  };

  const clearSelection = () => {
    setSelectedPatient(null);
    setSearchQuery('');
    setMode('select');
  };

  const startAddNew = () => {
    setMode('add');
    setForm({
      first_name: '', last_name: '', email: '',
      phone: '', dob: '', gender: 'Male',
    });
    setError('');
  };

  const startEdit = () => {
    if (!selectedPatient) return;
    const [firstName, ...lastParts] = (selectedPatient.name || '').split(' ');
    setMode('edit');
    setForm({
      first_name: selectedPatient.first_name || firstName || '',
      last_name: selectedPatient.last_name || lastParts.join(' ') || '',
      email: selectedPatient.email || '',
      phone: selectedPatient.phone || '',
      dob: selectedPatient.dob || '',
      gender: selectedPatient.gender || 'Male',
    });
    setError('');
  };

  const cancelForm = () => {
    setMode('select');
    setError('');
  };

  const savePatient = async () => {
    setError('');

    if (!form.first_name.trim() || !form.last_name.trim()) {
      setError('First and last name are required');
      return;
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      setError('Valid email is required');
      return;
    }

    setSaving(true);
    try {
      let res;
      if (mode === 'add') {
        res = await api.post('/admin/staff/patients', form);
        const p = res.data.patient;
        setSelectedPatient({
          id: p.id,
          name: p.name,
          email: p.email,
          phone: p.phone,
          dob: p.dob,
          gender: p.gender,
          age: form.dob ? calculateAge(form.dob) : null,
        });
      } else {
        // Edit existing
        res = await api.put(`/admin/staff/patients/${selectedPatient.id}`, form);
        const p = res.data.patient;
        setSelectedPatient({
          ...selectedPatient,
          name: p.name,
          email: p.email,
          phone: p.phone,
          dob: p.dob,
          gender: p.gender,
          age: p.age,
        });
      }
      setMode('select');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save patient');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="mb-6 border-mint/30 ring-2 ring-mint/10">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="text-2xl">👨‍⚕️</span>
        <h3 className="font-display font-bold text-lg">Clinical Assessment</h3>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-mint/20 text-mint">
          STAFF MODE
        </span>
      </div>
      <p className="text-xs text-sub mb-4">
        Select an existing patient or add a new one. The prediction will be saved under their record.
      </p>

      {/* MODE: SELECT (no patient yet) */}
      {mode === 'select' && !selectedPatient && (
        <div className="space-y-3">
          <div className="relative" data-search-area>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchResults.length > 0 && setShowResults(true)}
              placeholder="🔍 Search patient by name or email..."
              className="w-full px-4 py-2.5 bg-ink-3 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/10 transition"
            />
            {isSearching && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-sub">
                ⏳
              </span>
            )}

            {showResults && (
              <div className="absolute top-full left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-ink-2 border border-mint-dim rounded-lg shadow-2xl z-20">
                {searchResults.length === 0 ? (
                  <div className="px-3 py-3 text-center text-sub text-xs">
                    No patients found. Try a different search or add a new patient below.
                  </div>
                ) : (
                  searchResults.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => selectPatient(p)}
                      className="w-full text-left px-3 py-2.5 hover:bg-ink-3 border-b border-mint-dim/30 last:border-0 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-mint to-sky text-ink text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {getInitials(p.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {p.name || 'Unknown'}
                          </div>
                          <div className="text-[10px] text-muted truncate">
                            #{p.id} · {p.email}
                            {p.age ? ` · ${p.age} years` : ''}
                          </div>
                        </div>
                        <span className="text-mint text-xs flex-shrink-0">Select →</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs my-2">
            <div className="flex-1 h-px bg-mint-dim" />
            <span className="text-muted">or</span>
            <div className="flex-1 h-px bg-mint-dim" />
          </div>

          <button
            onClick={startAddNew}
            className="w-full border-2 border-dashed border-mint-dim text-mint py-2.5 rounded-lg text-sm font-bold hover:bg-mint-dim transition"
          >
            ➕ Add New Patient
          </button>
        </div>
      )}

      {/* MODE: SELECT (patient chosen) */}
      {mode === 'select' && selectedPatient && (
        <div className="bg-ink-3 border border-mint rounded-lg p-3">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-mint to-sky text-ink text-base font-bold flex items-center justify-center flex-shrink-0">
              {getInitials(selectedPatient.name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-bold text-base">{selectedPatient.name}</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-mint/20 text-mint">
                  ✓ SELECTED
                </span>
              </div>
              <div className="text-xs text-sub mt-1">
                ID #{selectedPatient.id} · {selectedPatient.email}
              </div>
              <div className="text-xs text-muted mt-1 flex flex-wrap gap-3">
                {(selectedPatient.age !== null && selectedPatient.age !== undefined) && (
                  <span>🎂 {selectedPatient.age} years</span>
                )}
                {selectedPatient.gender && <span>⚧ {selectedPatient.gender}</span>}
                {selectedPatient.phone && <span>📞 {selectedPatient.phone}</span>}
                {selectedPatient.dob && <span>📅 {selectedPatient.dob}</span>}
              </div>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={startEdit}
                className="text-xs border border-mint-dim text-sub px-2.5 py-1.5 rounded hover:border-mint hover:text-white transition"
              >
                ✏️ Edit
              </button>
              <button
                onClick={clearSelection}
                className="text-xs border border-mint-dim text-rose px-2.5 py-1.5 rounded hover:bg-rose/10 transition"
              >
                ✕ Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE: ADD or EDIT */}
      {(mode === 'add' || mode === 'edit') && (
        <div className="bg-ink-3 border border-mint rounded-lg p-4 space-y-3">
          <h4 className="font-bold text-sm">
            {mode === 'add' ? '➕ Add New Patient' : `✏️ Edit Patient #${selectedPatient?.id}`}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <PatientField
              label="First Name *"
              value={form.first_name}
              onChange={(v) => setForm({ ...form, first_name: v })}
              placeholder="John"
            />
            <PatientField
              label="Last Name *"
              value={form.last_name}
              onChange={(v) => setForm({ ...form, last_name: v })}
              placeholder="Doe"
            />
            <PatientField
              label="Email *"
              type="email"
              value={form.email}
              onChange={(v) => setForm({ ...form, email: v })}
              placeholder="john@example.com"
            />
            <PatientField
              label="Phone"
              value={form.phone}
              onChange={(v) => setForm({ ...form, phone: v })}
              placeholder="+94 71 234 5678"
            />
            <PatientField
              label="Date of Birth"
              type="date"
              value={form.dob}
              onChange={(v) => setForm({ ...form, dob: v })}
            />
            <div>
              <label className="text-[11px] text-muted uppercase tracking-wider">
                Gender
              </label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="mt-1 w-full px-3 py-2 bg-ink-2 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/10 transition"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="text-rose text-xs bg-rose/10 border border-rose/30 rounded px-3 py-2">
              ⚠️ {error}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              onClick={savePatient}
              disabled={saving}
              className="bg-mint text-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-mint/90 transition disabled:opacity-50"
            >
              {saving ? '⏳ Saving...' : (mode === 'add' ? '💾 Save Patient' : '💾 Update Patient')}
            </button>
            <button
              onClick={cancelForm}
              className="border border-mint-dim text-sub px-4 py-2 rounded-lg text-sm font-medium hover:border-mint hover:text-white transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

// ============================================================
// HELPERS
// ============================================================

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

function calculateAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  const ageMs = Date.now() - birth.getTime();
  return Math.floor(ageMs / (1000 * 60 * 60 * 24 * 365.25));
}

function PatientField({ label, value, onChange, type = 'text', placeholder }) {
  return (
    <div>
      <label className="text-[11px] text-muted uppercase tracking-wider">
        {label}
      </label>
      <input
        type={type}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full px-3 py-2 bg-ink-2 border border-mint-dim rounded-lg text-white text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/10 transition"
      />
    </div>
  );
}