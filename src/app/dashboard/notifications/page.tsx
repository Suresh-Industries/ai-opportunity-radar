"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Clock, Loader2, Mail } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatRelativeTime } from "@/lib/utils";

interface NotificationItem {
  id: string;
  opportunity_id: string | null;
  type: string;
  title: string;
  message: string;
  action_url: string | null;
  is_read: number;
  email_sent: number;
  created_at: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [schedule, setSchedule] = useState<{
    lastCollectedAt: string | null;
    nextScheduledAt: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/notifications");
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setItems(data.items || []);
          setUnreadCount(data.unreadCount || 0);
          setEmailConfigured(Boolean(data.emailConfigured));
          setSchedule(data.collectionSchedule || null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    }
  }

  async function toggleRead(id: string, currentlyRead: boolean) {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isRead: !currentlyRead }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: currentlyRead ? 0 : 1 } : n))
      );
      setUnreadCount((c) => (currentlyRead ? c + 1 : Math.max(0, c - 1)));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Notifications &amp; Alerts
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {unreadCount} unread alert(s) triggered by scheduled discovery scans and deadline checks.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={markAllRead}
          disabled={unreadCount === 0}
        >
          <CheckCheck className="h-4 w-4" />
          Mark All Read
        </Button>
      </div>

      {/* Delivery & Schedule Status Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4 bg-[#111115] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-cyan-400" />
            <div>
              <div className="text-xs font-medium text-white">Email Delivery</div>
              <div className="text-[11px] text-zinc-400">
                {emailConfigured
                  ? "Resend email delivery is active."
                  : "RESEND_API_KEY not configured — alerts delivered in-app."}
              </div>
            </div>
          </div>
          <Badge variant={emailConfigured ? "success" : "warning"}>
            {emailConfigured ? "Configured" : "In-App Only"}
          </Badge>
        </Card>

        <Card className="p-4 bg-[#111115] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Clock className="h-4 w-4 text-indigo-400" />
            <div>
              <div className="text-xs font-medium text-white">Scheduled Collection Cadence</div>
              <div className="text-[11px] text-zinc-400">
                Last run:{" "}
                {schedule?.lastCollectedAt
                  ? formatRelativeTime(schedule.lastCollectedAt)
                  : "Not run yet"}
                {schedule?.nextScheduledAt
                  ? ` • Next: ${formatDate(schedule.nextScheduledAt)}`
                  : ""}
              </div>
            </div>
          </div>
          <Badge variant="accent">Scheduled</Badge>
        </Card>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-zinc-400 gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
          Loading notification history...
        </div>
      ) : items.length === 0 ? (
        <Card className="p-12 text-center space-y-2 bg-[#111115]">
          <Bell className="h-8 w-8 text-indigo-400 mx-auto" />
          <p className="text-base font-medium text-white">No notifications yet</p>
          <p className="text-xs text-zinc-400">
            Configure your alert preferences in Settings to receive updates on new opportunities.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((n) => {
            const isRead = n.is_read === 1;
            return (
              <Card
                key={n.id}
                className={`p-4 sm:p-5 transition-colors ${
                  isRead
                    ? "bg-[#111115]/80 border-white/[0.06]"
                    : "bg-[#18181B] border-indigo-500/30"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {!isRead && <span className="h-2 w-2 rounded-full bg-[#6366F1]" />}
                      <Badge variant="outline">{n.type.replace(/_/g, " ")}</Badge>
                      <span className="text-[11px] text-zinc-500">
                        {formatRelativeTime(n.created_at)}
                      </span>
                    </div>
                    <h2 className="text-sm font-semibold text-white">{n.title}</h2>
                    <p className="text-xs text-zinc-400">{n.message}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {n.action_url && (
                      <Link href={n.action_url}>
                        <Button size="sm" variant="secondary">
                          Open
                        </Button>
                      </Link>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleRead(n.id, isRead)}
                    >
                      {isRead ? "Mark Unread" : "Mark Read"}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
