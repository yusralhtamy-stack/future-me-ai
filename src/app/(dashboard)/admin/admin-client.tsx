"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { UserButton } from "@clerk/nextjs";
import { Sparkles, Users, Image, Download, TrendingUp, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatNumber } from "@/lib/utils";
import type { User } from "@/types";

interface AdminStats {
  totalUsers: number;
  totalImages: number;
  totalDownloads: number;
  topCareers: Array<{ id: string; nameEn: string; nameAr: string; icon: string; color: string; slug: string; count: number }>;
  dailyStats: Array<[string, number]>;
}

interface AdminClientProps {
  stats: AdminStats;
  users: User[];
}

export function AdminClient({ stats, users: initialUsers }: AdminClientProps) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");

  const filteredUsers = users.filter(u =>
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.name ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const handleDeleteUser = async (id: string) => {
    if (!confirm("Delete this user and all their data?")) return;
    await fetch("/api/images", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: id }) });
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  const statCards = [
    { title: "Total Users", value: formatNumber(stats.totalUsers), icon: Users, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/30" },
    { title: "Images Generated", value: formatNumber(stats.totalImages), icon: Image, color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-950/30" },
    { title: "Total Downloads", value: formatNumber(stats.totalDownloads), icon: Download, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-950/30" },
    { title: "Today", value: formatNumber(stats.dailyStats[stats.dailyStats.length - 1]?.[1] ?? 0), icon: TrendingUp, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/30" },
  ];

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Header */}
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-[var(--border)]">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="font-black gradient-text">Future Me AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Badge variant="destructive">Admin</Badge>
            {!!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && <UserButton />}
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <h1 className="text-3xl font-black mb-8">Admin Dashboard</h1>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map((card, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className={card.bg}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-[var(--muted-foreground)]">{card.title}</span>
                    <card.icon className={`h-5 w-5 ${card.color}`} />
                  </div>
                  <div className="text-3xl font-black">{card.value}</div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview">
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="careers">Top Careers</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Daily chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Daily Images (Last 14 Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end gap-1 h-32">
                    {stats.dailyStats.map(([date, count], i) => {
                      const max = Math.max(...stats.dailyStats.map(([, c]) => c), 1);
                      const height = (count / max) * 100;
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                          <span className="text-xs text-[var(--muted-foreground)] opacity-0 group-hover:opacity-100">{count}</span>
                          <div
                            className="w-full rounded-t-sm bg-gradient-to-t from-violet-500 to-pink-500 transition-all duration-300"
                            style={{ height: `${height}%`, minHeight: "2px" }}
                          />
                          <span className="text-[9px] text-[var(--muted-foreground)] rotate-45 origin-left translate-y-2">{date.slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Top careers */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Careers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.topCareers.slice(0, 5).map((career, i) => {
                      const max = stats.topCareers[0]?.count ?? 1;
                      return (
                        <div key={i} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1">
                              <span>{career.icon}</span>
                              <span className="font-medium">{career.nameEn}</span>
                            </span>
                            <span className="text-[var(--muted-foreground)]">{career.count}</span>
                          </div>
                          <div className="h-2 bg-[var(--muted)] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-violet-500 to-pink-500 rounded-full"
                              style={{ width: `${(career.count / max) * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Users ({users.length})</CardTitle>
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted-foreground)]" />
                    <Input
                      placeholder="Search users..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {filteredUsers.map((user) => (
                    <div key={user.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-[var(--muted)] transition-colors">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-400 to-pink-400 flex items-center justify-center text-white font-bold flex-shrink-0">
                        {(user.name ?? user.email)[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">{user.name ?? "—"}</div>
                        <div className="text-sm text-[var(--muted-foreground)] truncate">{user.email}</div>
                        <div className="text-xs text-[var(--muted-foreground)]">Joined: {formatDate(user.createdAt)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        {user.role === "admin" && <Badge variant="destructive">Admin</Badge>}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteUser(user.id)}
                          className="text-red-500 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Careers */}
          <TabsContent value="careers">
            <Card>
              <CardHeader><CardTitle>Career Popularity</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.topCareers.map((career, i) => (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-xl border border-[var(--border)]">
                      <div className="text-3xl">{career.icon}</div>
                      <div className="flex-1">
                        <div className="font-bold">{career.nameEn}</div>
                        <div className="h-2 bg-[var(--muted)] rounded-full mt-1 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(career.count / (stats.topCareers[0]?.count ?? 1)) * 100}%`,
                              background: career.color,
                            }}
                          />
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-lg">{career.count}</div>
                        <div className="text-xs text-[var(--muted-foreground)]">generations</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
