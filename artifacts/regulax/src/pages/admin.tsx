import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Users, Shield, Bell, GitBranch, Plug, Activity,
  ChevronRight, Plus, Pencil, Trash2, Check, X,
  LayoutDashboard, LogOut, Settings, Key, Database,
  AlertTriangle, CheckCircle2, Clock
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";

const MOCK_USERS = [
  { id: 1, name: "Ravi Sharma", email: "ravi.sharma@hdfc.com", role: "Chief Compliance Officer", status: "active", lastLogin: "2 minutes ago", branches: 12 },
  { id: 2, name: "Priya Menon", email: "priya.menon@hdfc.com", role: "Deputy CCO", status: "active", lastLogin: "1 hour ago", branches: 6 },
  { id: 3, name: "Ajay Patel", email: "ajay.patel@hdfc.com", role: "Compliance Analyst", status: "active", lastLogin: "3 hours ago", branches: 3 },
  { id: 4, name: "Sunita Rao", email: "sunita.rao@hdfc.com", role: "Branch Compliance Head", status: "inactive", lastLogin: "2 days ago", branches: 4 },
  { id: 5, name: "Kiran Das", email: "kiran.das@hdfc.com", role: "AML Specialist", status: "active", lastLogin: "30 minutes ago", branches: 8 },
  { id: 6, name: "Meera Nair", email: "meera.nair@hdfc.com", role: "Audit Coordinator", status: "active", lastLogin: "5 hours ago", branches: 5 },
];

const ROLES = [
  { name: "Chief Compliance Officer", permissions: ["all"], users: 1, color: "violet" },
  { name: "Deputy CCO", permissions: ["read", "write", "escalate"], users: 2, color: "blue" },
  { name: "Compliance Analyst", permissions: ["read", "write"], users: 8, color: "emerald" },
  { name: "Branch Compliance Head", permissions: ["read", "write", "branch_only"], users: 12, color: "amber" },
  { name: "AML Specialist", permissions: ["read", "aml_write"], users: 4, color: "rose" },
  { name: "Audit Coordinator", permissions: ["read", "audit_write"], users: 3, color: "cyan" },
];

const ESCALATION_TREE = [
  { level: 1, role: "Compliance Analyst", sla: "24 hours", notify: "Email" },
  { level: 2, role: "Branch Compliance Head", sla: "12 hours", notify: "Email + SMS" },
  { level: 3, role: "Deputy CCO", sla: "6 hours", notify: "Email + SMS + Call" },
  { level: 4, role: "Chief Compliance Officer", sla: "2 hours", notify: "All Channels" },
];

const INTEGRATIONS = [
  { name: "RBI Portal", status: "connected", lastSync: "5 min ago", icon: Shield },
  { name: "FIU-IND (AML)", status: "connected", lastSync: "1 hour ago", icon: AlertTriangle },
  { name: "CERSAI Database", status: "connected", lastSync: "6 hours ago", icon: Database },
  { name: "Gemini AI", status: "disconnected", lastSync: "Never", icon: Activity },
  { name: "Email Gateway", status: "connected", lastSync: "2 min ago", icon: Bell },
  { name: "SFTP (Audit)", status: "error", lastSync: "2 days ago", icon: GitBranch },
];

const AUDIT_LOG = [
  { action: "User login", user: "ravi.sharma@hdfc.com", time: "2 min ago", severity: "info" },
  { action: "Task escalated", user: "ajay.patel@hdfc.com", time: "18 min ago", severity: "warning" },
  { action: "New regulation added", user: "priya.menon@hdfc.com", time: "1 hour ago", severity: "info" },
  { action: "Failed login attempt", user: "unknown@external.com", time: "2 hours ago", severity: "critical" },
  { action: "Report generated", user: "kiran.das@hdfc.com", time: "3 hours ago", severity: "info" },
  { action: "Branch risk level changed", user: "sunita.rao@hdfc.com", time: "5 hours ago", severity: "warning" },
];

function StatCard({ icon: Icon, label, value, sub, color }: { icon: React.ElementType; label: string; value: string | number; sub: string; color: string }) {
  return (
    <Card className="border-white/10 bg-slate-900/60 backdrop-blur-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            <p className="text-xs text-muted-foreground mt-1">{sub}</p>
          </div>
          <div className={`rounded-xl p-2.5 bg-${color}-500/10 border border-${color}-500/20`}>
            <Icon className={`h-5 w-5 text-${color}-400`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Admin() {
  const { logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("users");
  const [search, setSearch] = useState("");

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  const filtered = MOCK_USERS.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#020817] text-foreground">
      {/* Admin Sidebar */}
      <div className="flex h-full w-64 flex-col border-r border-white/10 bg-slate-950/80 backdrop-blur-xl shrink-0">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-blue-500 shadow-lg shadow-violet-500/20">
            <Shield className="h-4 w-4 text-white" />
          </div>
          <div>
            <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-sm font-bold text-transparent block">
              RegulaX Admin
            </span>
            <span className="text-[10px] text-muted-foreground">Control Panel</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 flex flex-col gap-1">
          {[
            { label: "Overview", icon: LayoutDashboard, tab: "overview" },
            { label: "User Management", icon: Users, tab: "users" },
            { label: "Roles & Permissions", icon: Key, tab: "roles" },
            { label: "Escalation Tree", icon: GitBranch, tab: "escalation" },
            { label: "Integrations", icon: Plug, tab: "integrations" },
            { label: "Audit Log", icon: Activity, tab: "audit" },
            { label: "System Settings", icon: Settings, tab: "system" },
          ].map(({ label, icon: Icon, tab }) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              data-testid={`admin-nav-${tab}`}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all text-left w-full ${
                activeTab === tab
                  ? "bg-violet-500/20 border border-violet-500/30 text-white"
                  : "text-muted-foreground hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className={`h-4 w-4 ${activeTab === tab ? "text-violet-400" : ""}`} />
              {label}
            </button>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2">
          <button
            onClick={() => setLocation("/dashboard")}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-white/5 hover:text-blue-400 transition-colors"
            data-testid="go-to-dashboard"
          >
            <LayoutDashboard className="h-4 w-4" />
            Back to Dashboard
          </button>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-white/5 hover:text-red-400 transition-colors"
            data-testid="admin-logout"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-white/10 bg-slate-950/80 backdrop-blur-xl px-6">
          <div>
            <h1 className="text-lg font-bold">
              {activeTab === "users" && "User Management"}
              {activeTab === "roles" && "Roles & Permissions"}
              {activeTab === "escalation" && "Escalation Tree"}
              {activeTab === "integrations" && "Integrations"}
              {activeTab === "audit" && "Audit Log"}
              {activeTab === "system" && "System Settings"}
              {activeTab === "overview" && "Admin Overview"}
            </h1>
            <p className="text-xs text-muted-foreground">RegulaX AI Platform Administrator</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-muted-foreground">All systems operational</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-sm font-bold text-white">
              SA
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={Users} label="Total Users" value={30} sub="6 active now" color="blue" />
                <StatCard icon={Shield} label="Roles Defined" value={6} sub="RBAC enabled" color="violet" />
                <StatCard icon={Plug} label="Integrations" value="5/6" sub="1 error" color="emerald" />
                <StatCard icon={Activity} label="Audit Events" value={847} sub="Last 30 days" color="amber" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="border-white/10 bg-slate-900/60">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">Recent Audit Events</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {AUDIT_LOG.slice(0, 4).map((log, i) => (
                      <div key={i} className="flex items-center gap-3 text-sm">
                        <div className={`h-2 w-2 rounded-full shrink-0 ${log.severity === "critical" ? "bg-red-400" : log.severity === "warning" ? "bg-yellow-400" : "bg-blue-400"}`} />
                        <div className="flex-1 min-w-0">
                          <p className="truncate font-medium text-xs">{log.action}</p>
                          <p className="text-xs text-muted-foreground truncate">{log.user}</p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{log.time}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-white/10 bg-slate-900/60">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">Integration Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {INTEGRATIONS.map((int, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <int.icon className="h-4 w-4 text-muted-foreground" />
                          <span className="text-xs font-medium">{int.name}</span>
                        </div>
                        <Badge variant="outline" className={`text-[10px] ${
                          int.status === "connected" ? "border-emerald-500/40 text-emerald-400" :
                          int.status === "error" ? "border-red-500/40 text-red-400" :
                          "border-slate-500/40 text-slate-400"
                        }`}>
                          {int.status}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}

          {/* Users Tab */}
          {activeTab === "users" && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="flex items-center justify-between">
                <Input
                  placeholder="Search users..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-72 bg-slate-900/50 border-white/10"
                  data-testid="input-user-search"
                />
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-blue-600 to-violet-600 border-0 text-white"
                  onClick={() => toast({ title: "Invite sent", description: "User invitation email dispatched." })}
                  data-testid="button-invite-user"
                >
                  <Plus className="h-4 w-4 mr-1.5" />
                  Invite User
                </Button>
              </div>

              <Card className="border-white/10 bg-slate-900/60">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Role</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Last Login</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Branches</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filtered.map(user => (
                        <tr key={user.id} className="hover:bg-white/2 transition-colors" data-testid={`row-user-${user.id}`}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500/30 to-violet-500/30 border border-white/10 text-xs font-bold">
                                {user.name.split(" ").map(n => n[0]).join("")}
                              </div>
                              <div>
                                <p className="font-medium text-xs">{user.name}</p>
                                <p className="text-xs text-muted-foreground">{user.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{user.role}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`text-[10px] ${user.status === "active" ? "border-emerald-500/40 text-emerald-400" : "border-slate-500/40 text-slate-400"}`}>
                              {user.status === "active" ? <Check className="h-2.5 w-2.5 mr-1" /> : <Clock className="h-2.5 w-2.5 mr-1" />}
                              {user.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{user.lastLogin}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{user.branches}</td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1">
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0 hover:text-blue-400" data-testid={`button-edit-user-${user.id}`}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0 hover:text-red-400" data-testid={`button-delete-user-${user.id}`}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}

          {/* Roles Tab */}
          {activeTab === "roles" && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="flex justify-end">
                <Button size="sm" className="bg-gradient-to-r from-blue-600 to-violet-600 border-0 text-white" data-testid="button-create-role">
                  <Plus className="h-4 w-4 mr-1.5" /> Create Role
                </Button>
              </div>
              <div className="grid gap-4">
                {ROLES.map((role, i) => (
                  <Card key={i} className="border-white/10 bg-slate-900/60">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`rounded-lg p-2 bg-${role.color}-500/10 border border-${role.color}-500/20`}>
                            <Key className={`h-5 w-5 text-${role.color}-400`} />
                          </div>
                          <div>
                            <p className="font-semibold text-sm">{role.name}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{role.users} user{role.users !== 1 ? "s" : ""} assigned</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex flex-wrap gap-1.5">
                            {role.permissions.map(perm => (
                              <Badge key={perm} variant="outline" className="text-[10px] border-white/10 text-muted-foreground">
                                {perm}
                              </Badge>
                            ))}
                          </div>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:text-blue-400" data-testid={`button-edit-role-${i}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {/* Escalation Tree Tab */}
          {activeTab === "escalation" && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="border-white/10 bg-slate-900/60">
                <CardHeader>
                  <CardTitle className="text-sm">Escalation Matrix</CardTitle>
                  <p className="text-xs text-muted-foreground">Automatic escalation path when compliance tasks are overdue</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {ESCALATION_TREE.map((level, i) => (
                    <div key={i} className="relative">
                      {i < ESCALATION_TREE.length - 1 && (
                        <div className="absolute left-6 top-12 bottom-0 w-px bg-gradient-to-b from-white/20 to-transparent" />
                      )}
                      <div className="flex items-start gap-4">
                        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                          i === 0 ? "border-blue-500/60 bg-blue-500/10 text-blue-400" :
                          i === 1 ? "border-yellow-500/60 bg-yellow-500/10 text-yellow-400" :
                          i === 2 ? "border-orange-500/60 bg-orange-500/10 text-orange-400" :
                          "border-red-500/60 bg-red-500/10 text-red-400"
                        }`}>
                          L{level.level}
                        </div>
                        <Card className="flex-1 border-white/10 bg-slate-800/40">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-semibold text-sm">{level.role}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">SLA: {level.sla} · Notify via: {level.notify}</p>
                              </div>
                              <Button variant="ghost" size="sm" className="h-7 text-xs hover:text-blue-400" data-testid={`button-edit-escalation-${i}`}>
                                <Pencil className="h-3 w-3 mr-1" /> Edit
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="border-white/10 bg-slate-900/60">
                <CardHeader>
                  <CardTitle className="text-sm">Reminder Settings</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { label: "First reminder before deadline", value: "7 days" },
                    { label: "Second reminder before deadline", value: "3 days" },
                    { label: "Final reminder before deadline", value: "1 day" },
                    { label: "Overdue escalation trigger", value: "24 hours" },
                  ].map(({ label, value }, i) => (
                    <div key={i} className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">{label}</Label>
                      <Input defaultValue={value} className="bg-slate-800/50 border-white/10 h-9 text-sm" data-testid={`input-reminder-${i}`} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Integrations Tab */}
          {activeTab === "integrations" && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4">
              {INTEGRATIONS.map((int, i) => (
                <Card key={i} className="border-white/10 bg-slate-900/60">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`rounded-xl p-3 border ${
                          int.status === "connected" ? "bg-emerald-500/10 border-emerald-500/20" :
                          int.status === "error" ? "bg-red-500/10 border-red-500/20" :
                          "bg-slate-500/10 border-slate-500/20"
                        }`}>
                          <int.icon className={`h-5 w-5 ${
                            int.status === "connected" ? "text-emerald-400" :
                            int.status === "error" ? "text-red-400" :
                            "text-slate-400"
                          }`} />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{int.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">Last sync: {int.lastSync}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className={`${
                          int.status === "connected" ? "border-emerald-500/40 text-emerald-400" :
                          int.status === "error" ? "border-red-500/40 text-red-400" :
                          "border-slate-500/40 text-slate-400"
                        }`}>
                          {int.status === "connected" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                          {int.status === "error" && <AlertTriangle className="h-3 w-3 mr-1" />}
                          {int.status === "disconnected" && <X className="h-3 w-3 mr-1" />}
                          {int.status}
                        </Badge>
                        <Button variant="outline" size="sm" className="border-white/10 text-xs h-8"
                          onClick={() => toast({ title: int.status === "connected" ? "Sync triggered" : "Connecting...", description: `${int.name} integration updated.` })}
                          data-testid={`button-sync-${int.name.replace(/\s+/g, "-").toLowerCase()}`}
                        >
                          {int.status === "disconnected" ? "Connect" : int.status === "error" ? "Retry" : "Sync Now"}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </motion.div>
          )}

          {/* Audit Log Tab */}
          {activeTab === "audit" && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-white/10 bg-slate-900/60">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">System Audit Log</CardTitle>
                  <p className="text-xs text-muted-foreground">All user actions and system events</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {[...AUDIT_LOG, ...AUDIT_LOG].map((log, i) => (
                      <div key={i} className="flex items-center gap-4 rounded-lg px-3 py-2.5 hover:bg-white/3 transition-colors" data-testid={`row-audit-${i}`}>
                        <div className={`h-2 w-2 rounded-full shrink-0 ${
                          log.severity === "critical" ? "bg-red-400" :
                          log.severity === "warning" ? "bg-yellow-400" :
                          "bg-blue-400"
                        }`} />
                        <div className="flex-1 grid grid-cols-3 gap-4 text-xs">
                          <span className="font-medium">{log.action}</span>
                          <span className="text-muted-foreground">{log.user}</span>
                          <span className="text-muted-foreground text-right">{log.time}</span>
                        </div>
                        <Badge variant="outline" className={`text-[10px] ${
                          log.severity === "critical" ? "border-red-500/40 text-red-400" :
                          log.severity === "warning" ? "border-yellow-500/40 text-yellow-400" :
                          "border-blue-500/40 text-blue-400"
                        }`}>
                          {log.severity}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* System Settings Tab */}
          {activeTab === "system" && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="border-white/10 bg-slate-900/60">
                <CardHeader>
                  <CardTitle className="text-sm">Platform Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { label: "Bank Name", value: "HDFC Bank Ltd." },
                    { label: "RBI License Number", value: "RBI/2023/HDFC/001234" },
                    { label: "Primary Compliance Email", value: "compliance@hdfc.com" },
                    { label: "Alert Webhook URL", value: "https://hooks.bank.internal/regulax" },
                  ].map(({ label, value }, i) => (
                    <div key={i} className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">{label}</Label>
                      <Input defaultValue={value} className="bg-slate-800/50 border-white/10 h-9 text-sm" data-testid={`input-system-${i}`} />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="border-red-500/20 bg-red-500/5">
                <CardHeader>
                  <CardTitle className="text-sm text-red-400">Danger Zone</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { label: "Reset All Compliance Scores", desc: "Recalculate scores from raw data" },
                    { label: "Flush Session Cache", desc: "Force all users to re-authenticate" },
                  ].map(({ label, desc }, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/5 p-4">
                      <div>
                        <p className="text-sm font-medium">{label}</p>
                        <p className="text-xs text-muted-foreground">{desc}</p>
                      </div>
                      <Button variant="outline" size="sm" className="border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs h-8"
                        onClick={() => toast({ title: "Confirmation required", description: "Please contact your system administrator." })}
                        data-testid={`button-danger-${i}`}
                      >
                        Execute
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <div className="flex justify-end">
                <Button
                  className="bg-gradient-to-r from-blue-600 to-violet-600 border-0 text-white"
                  onClick={() => toast({ title: "Settings saved", description: "Platform configuration updated successfully." })}
                  data-testid="button-save-settings"
                >
                  <Check className="h-4 w-4 mr-2" /> Save Changes
                </Button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
