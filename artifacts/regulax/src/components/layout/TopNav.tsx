import { Bell, Search, Menu } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  useListNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useDeleteNotification,
  useGenerateNotifications,
  getListNotificationsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock, AlertTriangle, ShieldAlert, Zap, CheckCheck,
  X, AlertCircle
} from "lucide-react";

const TYPE_CONFIG = {
  deadline_approaching: {
    icon: <Clock className="h-4 w-4" />,
    color: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    dot: "bg-amber-400",
  },
  branch_critical: {
    icon: <ShieldAlert className="h-4 w-4" />,
    color: "text-red-400",
    bg: "bg-red-500/10 border-red-500/20",
    dot: "bg-red-400",
  },
  task_escalated: {
    icon: <AlertTriangle className="h-4 w-4" />,
    color: "text-orange-400",
    bg: "bg-orange-500/10 border-orange-500/20",
    dot: "bg-orange-400",
  },
  system: {
    icon: <Zap className="h-4 w-4" />,
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    dot: "bg-blue-400",
  },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

interface TopNavProps {
  onMenuClick?: () => void;
}

export function TopNav({ onMenuClick }: TopNavProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: notifications } = useListNotifications({
    query: { queryKey: getListNotificationsQueryKey(), refetchInterval: 30000 },
  });
  const generateNotifs = useGenerateNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const markOneRead = useMarkNotificationRead();
  const deleteNotif = useDeleteNotification();

  const unread = notifications?.filter((n) => !n.read).length ?? 0;

  useEffect(() => {
    generateNotifs.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
    });
  };

  const handleMarkRead = (id: number) => {
    markOneRead.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
    });
  };

  const handleDelete = (id: number) => {
    deleteNotif.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
    });
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card/50 px-3 sm:px-6 backdrop-blur-xl border-white/5 gap-3">
      {/* Left: hamburger (mobile) + search */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {/* Hamburger — only on mobile */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden shrink-0 hover:bg-white/5"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5 text-muted-foreground" />
        </Button>

        {/* Search — hidden on xs, visible sm+ */}
        <div className="relative hidden sm:block w-full max-w-xs lg:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="w-full bg-background/50 pl-9 border-white/10 focus-visible:ring-blue-500/50"
            placeholder="Search regulations, tasks, or branches..."
          />
        </div>
      </div>

      {/* Right: bell + user */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Notification Bell */}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative hover:bg-white/5"
              data-testid="button-notifications"
            >
              <Bell className="h-5 w-5 text-muted-foreground" />
              <AnimatePresence>
                {unread > 0 && (
                  <motion.span
                    key="badge"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-[0_0_8px_rgba(239,68,68,0.6)]"
                  >
                    {unread > 9 ? "9+" : unread}
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
          </PopoverTrigger>

          <PopoverContent
            align="end"
            className="w-[calc(100vw-2rem)] max-w-[400px] p-0 bg-slate-900 border-white/10 shadow-2xl shadow-black/40"
            sideOffset={8}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold text-white">Notifications</span>
                {unread > 0 && (
                  <Badge className="bg-red-500/15 border border-red-500/25 text-red-400 text-[10px] px-1.5 py-0">
                    {unread} new
                  </Badge>
                )}
              </div>
              {unread > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-muted-foreground hover:text-white hover:bg-white/5 gap-1 px-2"
                  onClick={handleMarkAllRead}
                  data-testid="button-mark-all-read"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mark all read</span>
                </Button>
              )}
            </div>

            {/* List */}
            <ScrollArea className="max-h-[60vh] sm:max-h-[420px]">
              {!notifications || notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="p-3 rounded-full bg-white/5 border border-white/8">
                    <AlertCircle className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No notifications</p>
                </div>
              ) : (
                <div className="divide-y divide-white/5">
                  <AnimatePresence initial={false}>
                    {notifications.map((notif) => {
                      const cfg = TYPE_CONFIG[notif.type as keyof typeof TYPE_CONFIG] ?? TYPE_CONFIG.system;
                      return (
                        <motion.div
                          key={notif.id}
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 20, transition: { duration: 0.15 } }}
                          className={`group relative flex gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.03] cursor-default ${
                            !notif.read ? "bg-white/[0.02]" : ""
                          }`}
                          onClick={() => !notif.read && handleMarkRead(notif.id)}
                          data-testid={`notification-${notif.id}`}
                        >
                          {/* Unread dot */}
                          {!notif.read && (
                            <span className={`absolute left-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                          )}

                          {/* Icon */}
                          <div className={`mt-0.5 shrink-0 p-1.5 rounded-lg border ${cfg.bg} ${cfg.color}`}>
                            {cfg.icon}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium leading-tight truncate ${notif.read ? "text-slate-400" : "text-white"}`}>
                              {notif.title}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed line-clamp-2">
                              {notif.message}
                            </p>
                            <p className="text-[10px] text-slate-500 mt-1.5">{timeAgo(notif.created_at)}</p>
                          </div>

                          {/* Dismiss */}
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDelete(notif.id); }}
                            className="shrink-0 mt-0.5 h-6 w-6 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/10 text-muted-foreground hover:text-white"
                            data-testid={`button-dismiss-notif-${notif.id}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </ScrollArea>

            {/* Footer */}
            {notifications && notifications.length > 0 && (
              <div className="px-4 py-2.5 border-t border-white/5 flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">
                  {notifications.length} total · {unread} unread
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-[11px] text-muted-foreground hover:text-red-400 hover:bg-red-500/10 px-2"
                  onClick={() => notifications.forEach((n) => handleDelete(n.id))}
                >
                  Clear all
                </Button>
              </div>
            )}
          </PopoverContent>
        </Popover>

        {/* Divider — hidden on mobile */}
        <div className="hidden sm:block h-8 w-px bg-border" />

        {/* User — avatar always shown, name hidden on xs */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-medium leading-none">Ravi Sharma</span>
            <span className="text-xs text-muted-foreground">Chief Compliance Officer</span>
          </div>
          <Avatar className="h-8 w-8 sm:h-9 sm:w-9 border border-white/10 shrink-0">
            <AvatarImage src="https://i.pravatar.cc/150?u=ravi" />
            <AvatarFallback>RS</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}
