import React, { useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '../../auth/apiClient';
import { useCooking } from '../../context/CookingContext';

export const NotificationsPage: React.FC = () => {
  const { notifications, unreadNotifications, refreshNotifications, showToast } = useCooking();

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  const markRead = async (notificationId?: number) => {
    const res = await apiFetch('/api/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notificationId ? { notificationId } : {}),
    });
    if (res.ok) {
      await refreshNotifications();
      if (!notificationId) showToast('All notifications marked read');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34d399]">
            <Bell className="w-4 h-4" />
            Inbox
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef4f0] mt-1">
            Notifications
          </h1>
          <p className="text-sm text-[#8ba396] mt-1 tabular-nums">
            {unreadNotifications} unread update{unreadNotifications === 1 ? '' : 's'}
          </p>
        </div>

        {unreadNotifications > 0 && (
          <button
            type="button"
            onClick={() => void markRead()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#15251d] hover:bg-[#1e3529] border border-[#233b2e] text-xs font-semibold text-[#6ee7b7] cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl bg-[#111f18] border border-dashed border-[#233b2e] p-10 text-center space-y-2">
          <Bell className="w-8 h-8 text-[#34d399] mx-auto" />
          <h2 className="font-display text-lg font-semibold text-[#eef4f0]">All caught up</h2>
          <p className="text-sm text-[#8ba396]">
            Meal plan updates, personalization alerts, and household activity will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <button
              key={n.notificationId}
              type="button"
              onClick={() => !n.isRead && void markRead(n.notificationId)}
              className={`w-full text-left rounded-2xl border p-4 transition-colors flex items-start gap-3 ${
                n.isRead
                  ? 'bg-[#0e1a14] border-[#1b2c23] text-[#8ba396]'
                  : 'bg-[#111f18] border-[#10b981]/50 text-[#eef4f0] cursor-pointer hover:bg-[#15281f]'
              }`}
            >
              <span
                className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                  n.isRead ? 'bg-[#2c4437]' : 'bg-[#10b981]'
                }`}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold truncate">{n.title}</h3>
                  <span className="text-[11px] text-[#6f8679] tabular-nums shrink-0">
                    {new Date(n.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <p className="text-xs text-[#a5bbb0] mt-1">{n.message}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
