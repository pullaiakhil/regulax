import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, ShieldCheck, Lock, ArrowRight, Shield, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth, type UserRole } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [activeRole, setActiveRole] = useState<UserRole>("officer");
  const [error, setError] = useState("");

  const [officerEmail, setOfficerEmail] = useState("ravi.sharma@hdfc.com");
  const [officerPassword, setOfficerPassword] = useState("officer123");
  const [adminEmail, setAdminEmail] = useState("admin@regulax.ai");
  const [adminPassword, setAdminPassword] = useState("admin@123");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    const email = activeRole === "officer" ? officerEmail : adminEmail;
    const password = activeRole === "officer" ? officerPassword : adminPassword;

    setTimeout(() => {
      const success = login(email, password, activeRole);
      if (success) {
        setLocation(activeRole === "admin" ? "/admin" : "/dashboard");
      } else {
        setError("Invalid credentials. Please check your email and password.");
        setIsLoading(false);
      }
    }, 800);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#020817] flex items-center justify-center">
      {/* Animated Background Mesh */}
      <div className="absolute inset-0 z-0">
        <motion.div
          className="absolute top-[20%] left-[20%] h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[120px] mix-blend-screen"
          animate={{ scale: [1, 1.1, 1], opacity: [0.2, 0.3, 0.2] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-[20%] right-[20%] h-[600px] w-[600px] rounded-full bg-emerald-600/20 blur-[150px] mix-blend-screen"
          animate={{ scale: [1.1, 1, 1.1], opacity: [0.2, 0.3, 0.2] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className={`absolute top-[40%] left-[50%] h-[400px] w-[400px] rounded-full blur-[100px] mix-blend-screen transition-colors duration-700 ${
            activeRole === "admin" ? "bg-violet-600/25" : "bg-violet-600/20"
          }`}
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="relative z-10 w-full max-w-[1200px] grid grid-cols-1 lg:grid-cols-2 gap-12 items-center px-6">
        {/* Left Side - Branding */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="hidden lg:flex flex-col justify-center space-y-8"
        >
          <div className="flex items-center gap-3">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl shadow-xl transition-all duration-500 ${
              activeRole === "admin"
                ? "bg-gradient-to-br from-violet-500 to-blue-600 shadow-violet-500/20"
                : "bg-gradient-to-br from-blue-500 to-emerald-500 shadow-blue-500/20"
            }`}>
              <Activity className="h-7 w-7 text-white" />
            </div>
            <span className="text-3xl font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
              RegulaX AI
            </span>
          </div>

          <div className="space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeRole}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
              >
                {activeRole === "officer" ? (
                  <>
                    <h1 className="text-5xl font-bold leading-tight text-white">
                      Autonomous Compliance{" "}
                      <span className="bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent block mt-1">
                        Command Center
                      </span>
                    </h1>
                    <p className="text-lg text-slate-400 max-w-md leading-relaxed mt-4">
                      The premier intelligence layer for Indian banking compliance. Manage RBI circulars, mitigate branch risk, and automate reporting in real-time.
                    </p>
                  </>
                ) : (
                  <>
                    <h1 className="text-5xl font-bold leading-tight text-white">
                      Platform Administration{" "}
                      <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent block mt-1">
                        Control Panel
                      </span>
                    </h1>
                    <p className="text-lg text-slate-400 max-w-md leading-relaxed mt-4">
                      Manage users, roles, escalation trees, integrations, and system-wide configuration from a single secure admin interface.
                    </p>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-4">
            <div className="flex items-start gap-4">
              <div className="rounded-lg bg-blue-500/10 p-2 border border-blue-500/20">
                <ShieldCheck className="h-6 w-6 text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Zero-Day Readiness</h3>
                <p className="text-sm text-slate-400 mt-1">Instant RBI parsing</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="rounded-lg bg-emerald-500/10 p-2 border border-emerald-500/20">
                <Lock className="h-6 w-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Bank-Grade Security</h3>
                <p className="text-sm text-slate-400 mt-1">End-to-end encryption</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Side - Login Form */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="w-full max-w-[440px] mx-auto"
        >
          <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-8 backdrop-blur-xl shadow-2xl relative overflow-hidden">
            {/* Top gradient bar — changes by role */}
            <div className={`absolute top-0 left-0 right-0 h-1 transition-all duration-500 ${
              activeRole === "admin"
                ? "bg-gradient-to-r from-violet-500 via-blue-500 to-violet-500"
                : "bg-gradient-to-r from-blue-500 via-emerald-500 to-violet-500"
            }`} />

            {/* Role Switcher */}
            <div className="mb-6 flex rounded-xl border border-white/10 bg-slate-950/50 p-1">
              <button
                type="button"
                onClick={() => { setActiveRole("officer"); setError(""); }}
                data-testid="tab-officer-login"
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-all duration-200 ${
                  activeRole === "officer"
                    ? "bg-gradient-to-r from-blue-600/30 to-emerald-600/30 border border-white/10 text-white shadow-lg"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Officer Login
              </button>
              <button
                type="button"
                onClick={() => { setActiveRole("admin"); setError(""); }}
                data-testid="tab-admin-login"
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-all duration-200 ${
                  activeRole === "admin"
                    ? "bg-gradient-to-r from-violet-600/30 to-blue-600/30 border border-white/10 text-white shadow-lg"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                <Shield className="h-4 w-4" />
                Admin Login
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeRole}
                initial={{ opacity: 0, x: activeRole === "admin" ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: activeRole === "admin" ? -20 : 20 }}
                transition={{ duration: 0.25 }}
              >
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-white">
                    {activeRole === "officer" ? "Sign In" : "Admin Access"}
                  </h2>
                  <p className="text-slate-400 mt-1 text-sm">
                    {activeRole === "officer"
                      ? "Access your compliance dashboard"
                      : "Platform administration portal"}
                  </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-5">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor={`${activeRole}-email`} className="text-slate-300">
                        {activeRole === "officer" ? "Corporate Email" : "Admin Email"}
                      </Label>
                      <Input
                        id={`${activeRole}-email`}
                        type="email"
                        placeholder={activeRole === "officer" ? "officer@bank.com" : "admin@regulax.ai"}
                        className="bg-slate-950/50 border-slate-800 text-white placeholder:text-slate-600 h-11 focus-visible:ring-blue-500"
                        required
                        value={activeRole === "officer" ? officerEmail : adminEmail}
                        onChange={e => activeRole === "officer" ? setOfficerEmail(e.target.value) : setAdminEmail(e.target.value)}
                        data-testid="input-email"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor={`${activeRole}-password`} className="text-slate-300">Password</Label>
                        <a href="#" className="text-xs text-blue-400 hover:text-blue-300 transition-colors">Forgot password?</a>
                      </div>
                      <Input
                        id={`${activeRole}-password`}
                        type="password"
                        className="bg-slate-950/50 border-slate-800 text-white h-11 focus-visible:ring-blue-500"
                        required
                        value={activeRole === "officer" ? officerPassword : adminPassword}
                        onChange={e => activeRole === "officer" ? setOfficerPassword(e.target.value) : setAdminPassword(e.target.value)}
                        data-testid="input-password"
                      />
                    </div>
                  </div>

                  {/* Error message */}
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5"
                      >
                        <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                        <p className="text-xs text-red-400">{error}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Credential hint */}
                  <div className="rounded-lg border border-white/5 bg-white/2 px-3 py-2.5">
                    <p className="text-[11px] text-muted-foreground">
                      <span className="font-medium text-slate-400">Demo: </span>
                      {activeRole === "officer"
                        ? "ravi.sharma@hdfc.com / officer123"
                        : "admin@regulax.ai / admin@123"}
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className={`w-full h-11 border-0 text-white transition-all ${
                      activeRole === "admin"
                        ? "bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(139,92,246,0.5)]"
                        : "bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)]"
                    }`}
                    disabled={isLoading}
                    data-testid="button-login"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                        <span>Authenticating...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <span>{activeRole === "admin" ? "Enter Admin Panel" : "Access Command Center"}</span>
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    )}
                  </Button>
                </form>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
