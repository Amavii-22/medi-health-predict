import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const titles = {
  '/dashboard': 'Dashboard',
  '/predict': 'New Prediction',
  '/chatbot': 'VitaBot AI Chatbot',
  '/analytics': 'Analytics & Recommendations',
  '/profile': 'My Profile',
  '/settings': 'Settings',
  '/admin': 'Admin Dashboard',
  '/admin/staff': 'Staff Verification',
};

export default function AppLayout() {
  const location = useLocation();
  const title = titles[location.pathname] || 'Dashboard';

  return (
    <div className="min-h-screen bg-ink text-white">
      <Topbar title={title} />
      <Sidebar />
      <main className="ml-56 pt-14 min-h-screen">
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}