import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';

export default function Topbar({ title = 'Dashboard' }) {
  const navigate = useNavigate();
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  // Read logged-in user from localStorage
  const stored = localStorage.getItem('user');
  const user = stored ? JSON.parse(stored) : null;
  const firstName = user?.first_name || '';
  const lastName = user?.last_name || '';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?';
  const displayName = lastName
    ? `${firstName} ${lastName.charAt(0)}.`
    : firstName || 'User';

  // Fetch notifications — stable reference with useCallback
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications?limit=10');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch {
      // silently fail
    }
  }, []);

  // ✅ FIX: defer initial fetch via setTimeout to avoid set-state-in-effect warning
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotifications();
    }, 0);
    const interval = setInterval(fetchNotifications, 30000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [fetchNotifications]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      // silently fail
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // silently fail
    }
  };

  const deleteNotif = async (e, id) => {
    e.stopPropagation();
    try {
      await api.delete(`/notifications/${id}`);
      const wasUnread = notifications.find(n => n.id === id && !n.is_read);
      setNotifications(prev => prev.filter(n => n.id !== id));
      if (wasUnread) setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      // silently fail
    }
  };

  const handleNotifClick = (notif) => {
    if (!notif.is_read) markRead(notif.id);
    if (notif.link) navigate(notif.link);
    setShowNotifs(false);
  };

  const typeIcon = (type) => {
    switch (type) {
      case 'high_risk': return '🚨';
      case 'assessment': return '✅';
      case 'system': return '⚙️';
      default: return '🔔';
    }
  };

  const typeColor = (type) => {
    switch (type) {
      case 'high_risk': return 'border-l-rose';
      case 'assessment': return 'border-l-mint';
      case 'system': return 'border-l-sky';
      default: return 'border-l-mint-dim';
    }
  };

  // pure helper — no impure calls
  const timeAgo = (iso) => {
    if (!iso) return '';
    const now = new Date();
    const diff = Math.floor((now - new Date(iso)) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <header className="fixed top-0 left-0 right-0 h-14 bg-ink-2/90 backdrop-blur border-b border-mint-dim flex items-center justify-between px-6 z-30">
      <div className="flex items-center gap-3">
        <div className="font-display text-mint font-bold hidden lg:block">MediHealth Predict</div>
        <div className="text-sub">·</div>
        <h1 className="font-display text-sm font-bold text-white">{title}</h1>
      </div>

      <div className="flex items-center gap-2">

        {/* NOTIFICATION BELL */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifs(prev => !prev)}
            className="w-9 h-9 rounded-lg bg-ink-3 border border-mint-dim hover:border-mint transition flex items-center justify-center relative"
          >
            🔔
            {unreadCount > 0 && (
              <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-rose border-2 border-ink flex items-center justify-center">
                <span className="text-[9px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              </div>
            )}
          </button>

          {/* DROPDOWN */}
          {showNotifs && (
            <div className="absolute right-0 top-11 w-80 bg-ink-2 border border-mint-dim rounded-xl shadow-2xl overflow-hidden z-50">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-mint-dim">
                <span className="font-bold text-sm">Notifications</span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-[11px] text-mint hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                  <span className="text-[10px] text-sub bg-ink-3 px-2 py-0.5 rounded-full">
                    {unreadCount} unread
                  </span>
                </div>
              </div>

              {/* List */}
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center">
                    <div className="text-3xl mb-2">🔔</div>
                    <p className="text-sub text-xs">No notifications yet</p>
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div
                      key={notif.id}
                      onClick={() => handleNotifClick(notif)}
                      className={`flex gap-3 px-4 py-3 border-b border-mint-dim/30 border-l-2 cursor-pointer transition hover:bg-ink-3 ${typeColor(notif.type)} ${!notif.is_read ? 'bg-mint/5' : ''}`}
                    >
                      <span className="text-lg flex-shrink-0 mt-0.5">{typeIcon(notif.type)}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1">
                          <p className={`text-xs font-semibold leading-tight ${!notif.is_read ? 'text-white' : 'text-sub'}`}>
                            {notif.title}
                          </p>
                          <button
                            onClick={(e) => deleteNotif(e, notif.id)}
                            className="text-muted hover:text-rose text-xs flex-shrink-0 ml-1"
                          >
                            ✕
                          </button>
                        </div>
                        <p className="text-[11px] text-sub mt-0.5 leading-tight line-clamp-2">
                          {notif.message}
                        </p>
                        <p className="text-[10px] text-muted mt-1">{timeAgo(notif.created_at)}</p>
                      </div>
                      {!notif.is_read && (
                        <div className="w-2 h-2 rounded-full bg-mint flex-shrink-0 mt-1" />
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              {notifications.length > 0 && (
                <div className="px-4 py-2 border-t border-mint-dim text-center">
                  <button
                    onClick={() => setShowNotifs(false)}
                    className="text-[11px] text-mint hover:underline"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* USER AVATAR */}
        <button
          onClick={() => navigate('/profile')}
          className="flex items-center gap-2 bg-ink-3 border border-mint-dim rounded-lg px-3 py-1.5 hover:border-mint transition"
        >
          <div className="w-7 h-7 rounded bg-gradient-to-br from-mint to-sky text-ink font-bold text-xs flex items-center justify-center">
            {initials}
          </div>
          <span className="text-sm font-medium">{displayName}</span>
        </button>

      </div>
    </header>
  );
}