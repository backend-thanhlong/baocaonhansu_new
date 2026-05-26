"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2, RefreshCw } from "lucide-react";
import {
  getRecentNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type NotificationClientItem,
} from "@/actions/notifications";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const POLL_INTERVAL_MS = 45_000;

function getSeverityDotClass(severity: string) {
  if (severity === "SUCCESS") return "bg-emerald-500";
  if (severity === "WARNING") return "bg-amber-500";
  return "bg-brand";
}

function formatNotificationTime(value: string) {
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60_000));

  if (diffMinutes < 1) return "Vừa xong";
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function NotificationBell() {
  const router = useRouter();
  const mountedRef = useRef(true);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationClientItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isPending, startTransition] = useTransition();

  const loadNotifications = useCallback(async () => {
    try {
      const [count, items] = await Promise.all([
        getUnreadNotificationCount(),
        getRecentNotifications(10),
      ]);

      if (!mountedRef.current) return;
      setUnreadCount(count);
      setNotifications(items);
      setError(null);
    } catch {
      if (!mountedRef.current) return;
      setError("Không tải được thông báo");
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void loadNotifications();

    const intervalId = window.setInterval(() => {
      void loadNotifications();
    }, POLL_INTERVAL_MS);

    return () => {
      mountedRef.current = false;
      window.clearInterval(intervalId);
    };
  }, [loadNotifications]);

  const handleNotificationClick = (notification: NotificationClientItem) => {
    const wasUnread = !notification.readAt;
    const readAt = new Date().toISOString();

    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id ? { ...item, readAt } : item
      )
    );
    if (wasUnread) setUnreadCount((current) => Math.max(0, current - 1));

    startTransition(async () => {
      try {
        await markNotificationAsRead(notification.id);
        if (notification.href) {
          setIsOpen(false);
          router.push(notification.href);
        }
      } catch {
        await loadNotifications();
      }
    });
  };

  const handleMarkAllAsRead = () => {
    const readAt = new Date().toISOString();

    setNotifications((current) =>
      current.map((item) => ({ ...item, readAt: item.readAt ?? readAt }))
    );
    setUnreadCount(0);

    startTransition(async () => {
      try {
        await markAllNotificationsAsRead();
      } catch {
        await loadNotifications();
      }
    });
  };

  const unreadLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        type="button"
        aria-label="Thông báo"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold leading-5 text-destructive-foreground shadow-sm">
            {unreadLabel}
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-[min(calc(100vw-32px),380px)] gap-0 overflow-hidden rounded-2xl p-0"
      >
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-foreground">Thông báo</h2>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0
                ? `${unreadCount} thông báo chưa đọc`
                : "Không có thông báo chưa đọc"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0 || isPending}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            title="Đánh dấu tất cả đã đọc"
          >
            <CheckCheck className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tải thông báo...
            </div>
          ) : error ? (
            <div className="space-y-3 px-4 py-8 text-center">
              <p className="text-sm text-muted-foreground">{error}</p>
              <button
                type="button"
                onClick={() => void loadNotifications()}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Tải lại
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-muted-foreground">
              Chưa có thông báo nào
            </div>
          ) : (
            <div className="space-y-1">
              {notifications.map((notification) => {
                const isUnread = !notification.readAt;

                return (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => handleNotificationClick(notification)}
                    className={cn(
                      "flex w-full gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/70",
                      isUnread ? "bg-brand/5" : "bg-transparent"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full",
                        isUnread
                          ? getSeverityDotClass(notification.severity)
                          : "bg-muted-foreground/30"
                      )}
                    />
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="flex items-start justify-between gap-2">
                        <span
                          className={cn(
                            "line-clamp-2 text-sm font-semibold leading-snug",
                            isUnread ? "text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {notification.title}
                        </span>
                        <span className="flex-shrink-0 text-[11px] text-muted-foreground">
                          {formatNotificationTime(notification.createdAt)}
                        </span>
                      </span>
                      <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {notification.message}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
