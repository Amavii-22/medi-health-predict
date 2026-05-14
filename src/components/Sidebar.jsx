import { NavLink, useNavigate } from 'react-router-dom';

// Read user once (refreshes on page reload after login/logout)
const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    return {};
  }
};

// ============================================================
// NAVIGATION ITEMS BY SECTION
// ============================================================

const mainItems = [
  { to: '/dashboard', label: 'Dashboard', icon: '🏠' },
  { to: '/predict', label: 'New Prediction', icon: '🧬' },
  { to: '/chatbot', label: 'AI Chatbot', icon: '💬', badge: 'Live' },
  { to: '/analytics', label: 'Analytics', icon: '📊' },
];

// 🆕 Staff items (visible to staff + admins)
const staffItems = [
  { to: '/staff', label: 'Staff Dashboard', icon: '🏥' },
  { to: '/staff/patients', label: 'All Patients', icon: '👥' },
];

// Admin items (visible to admins only)
const adminItems = [
  { to: '/admin', label: 'Admin Dashboard', icon: '🛡️' },
  { to: '/admin/staff', label: 'Staff Verification', icon: '✓' },
];

const accountItems = [
  { to: '/profile', label: 'My Profile', icon: '👤' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

// ============================================================
// ROLE CONSTANTS
// ============================================================

const STAFF_ROLES = ['doctor', 'nurse', 'lab_technician'];
const ADMIN_ROLES = ['super_admin', 'hospital_admin'];

// ============================================================
// SIDEBAR COMPONENT
// ============================================================

export default function Sidebar() {
  const navigate = useNavigate();
  const user = getUser();
  const isStaff = STAFF_ROLES.includes(user.role);
  const isAdmin = ADMIN_ROLES.includes(user.role);
  const canSeeStaff = isStaff || isAdmin;  // Admins can also see staff features

  const handleSignOut = () => {
    localStorage.removeItem('jwt');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Role-specific badge label for Staff section
  const staffBadge = () => {
    if (isAdmin) return 'STAFF';
    const labels = {
      doctor: 'DOCTOR',
      nurse: 'NURSE',
      lab_technician: 'LAB TECH',
    };
    return labels[user.role] || 'STAFF';
  };

  return (
    <aside className="fixed top-14 left-0 bottom-0 w-56 bg-ink-2 border-r border-mint-dim p-3 overflow-y-auto flex flex-col">
      <div className="flex-1">
        {/* MAIN SECTION — everyone sees this */}
        <SectionLabel>Main</SectionLabel>
        {mainItems.map((item) => (
          <NavItem key={item.to} item={item} />
        ))}

        {/* 🆕 STAFF SECTION — for staff + admins */}
        {canSeeStaff && (
          <>
            <SectionLabel mt>
              <span className="flex items-center gap-1.5">
                Staff
                <span className="bg-mint/20 text-mint text-[8px] px-1.5 py-0.5 rounded-full normal-case tracking-normal">
                  {staffBadge()}
                </span>
              </span>
            </SectionLabel>
            {staffItems.map((item) => (
              <NavItem key={item.to} item={item} />
            ))}
          </>
        )}

        {/* ADMIN SECTION — only for admins */}
        {isAdmin && (
          <>
            <SectionLabel mt>
              <span className="flex items-center gap-1.5">
                Admin
                <span className="bg-rose/20 text-rose text-[8px] px-1.5 py-0.5 rounded-full normal-case tracking-normal">
                  {user.role === 'super_admin' ? 'SUPER' : 'HOSPITAL'}
                </span>
              </span>
            </SectionLabel>
            {adminItems.map((item) => (
              <NavItem key={item.to} item={item} />
            ))}
          </>
        )}

        {/* ACCOUNT SECTION — everyone sees this */}
        <SectionLabel mt>Account</SectionLabel>
        {accountItems.map((item) => (
          <NavItem key={item.to} item={item} />
        ))}
      </div>

      {/* SIGN OUT */}
      <button
        onClick={handleSignOut}
        className="flex items-center gap-3 px-3 py-2 mx-1 rounded-lg text-sm font-medium text-rose hover:bg-rose/10 transition"
      >
        <span></span> Sign Out
      </button>
    </aside>
  );
}

// ============================================================
// SUB-COMPONENTS
// ============================================================

function SectionLabel({ children, mt }) {
  return (
    <div
      className={`text-[10px] font-bold tracking-widest text-muted uppercase px-3 py-2 ${
        mt ? 'mt-3' : ''
      }`}
    >
      {children}
    </div>
  );
}

function NavItem({ item }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/admin'}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2 mx-1 rounded-lg text-sm font-medium transition ${
          isActive
            ? 'bg-mint-dim text-mint border border-mint'
            : 'text-sub hover:text-white hover:bg-mint-dim'
        }`
      }
    >
      <span>{item.icon}</span>
      <span className="flex-1">{item.label}</span>
      {item.badge && (
        <span className="bg-mint text-ink px-2 py-0.5 rounded-full text-[10px] font-bold">
          {item.badge}
        </span>
      )}
    </NavLink>
  );
}