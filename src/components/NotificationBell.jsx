
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, MessageCircle, X } from "lucide-react";

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", {
        cache: "no-store",
      });

      const data = await response.json();

      if (data.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Notification loading error:", error);
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    const interval = setInterval(loadNotifications, 5000);

    return () => clearInterval(interval);
  }, [loadNotifications]);

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      try {
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            notificationId: notification._id,
          }),
        });
      } catch (error) {
        console.error("Notification update error:", error);
      }
    }

    window.location.href = `/messages/${notification.conversationId}`;
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition text-gray-300"
        aria-label="Notifications"
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-pink-600 text-white text-[10px] flex items-center justify-center">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-14 z-50 w-[340px] max-w-[90vw] bg-[#151515] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <div>
              <h3 className="font-semibold text-white">Notifications</h3>
              <p className="text-xs text-gray-500">
                {unreadCount} unread messages
              </p>
            </div>

            <button
              onClick={() => setOpen(false)}
              className="text-gray-400 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>

          <div className="max-h-[380px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-10 text-center text-gray-500">
                <Bell size={25} className="mx-auto mb-2" />
                <p className="text-sm">No notifications yet.</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification._id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`w-full text-left px-4 py-4 flex gap-3 border-b border-white/5 hover:bg-white/5 transition ${
                    !notification.isRead ? "bg-pink-500/5" : ""
                  }`}
                >
                  <div className="w-9 h-9 shrink-0 rounded-full bg-pink-500/15 text-pink-400 flex items-center justify-center">
                    <MessageCircle size={17} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium">
                      {notification.senderName}
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                      {notification.message}
                    </p>

                    <p className="text-[10px] text-gray-600 mt-2">
                      {new Date(notification.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {!notification.isRead && (
                    <span className="w-2 h-2 mt-2 rounded-full bg-pink-500 shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
