import { AppLayout } from "@/components/layout/AppLayout";
import { useListBranches, useGetBranchRiskBreakdown } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { MapPin, AlertOctagon, ShieldCheck, Clock, Building2 } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";

export default function Branches() {
  const { data: branches, isLoading: isBranchesLoading } = useListBranches();
  const { data: breakdown, isLoading: isBreakdownLoading } = useGetBranchRiskBreakdown();

  const pieData = breakdown ? [
    { name: 'Safe', value: breakdown.safe, color: '#10b981' },
    { name: 'Pending', value: breakdown.pending, color: '#eab308' },
    { name: 'Critical', value: breakdown.critical, color: '#ef4444' },
  ] : [];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Branch Risk Map</h1>
            <p className="text-muted-foreground mt-1">Monitor compliance posture across all regional branches.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Risk Breakdown Panel */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="bg-card/50 backdrop-blur-sm border-white/5">
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4 text-lg">Risk Distribution</h3>
                {isBreakdownLoading ? (
                  <Skeleton className="h-[200px] w-full rounded-full bg-white/5" />
                ) : (
                  <div className="h-[200px] w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                          ))}
                        </Pie>
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                          itemStyle={{ color: '#fff' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none flex-col">
                      <span className="text-3xl font-bold">{branches?.length || 0}</span>
                      <span className="text-xs text-muted-foreground">Total Branches</span>
                    </div>
                  </div>
                )}
                
                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-emerald-400">
                      <ShieldCheck className="h-4 w-4" /> <span>Safe</span>
                    </div>
                    <span className="font-medium">{breakdown?.safe || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-yellow-400">
                      <Clock className="h-4 w-4" /> <span>Pending Actions</span>
                    </div>
                    <span className="font-medium">{breakdown?.pending || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-red-400">
                      <AlertOctagon className="h-4 w-4" /> <span>Critical Risk</span>
                    </div>
                    <span className="font-medium">{breakdown?.critical || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Branch Grid */}
          <div className="lg:col-span-3">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {isBranchesLoading ? (
                Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl bg-white/5" />)
              ) : (
                branches?.map((branch, i) => (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    key={branch.id}
                  >
                    <Card className={`h-full bg-card/50 backdrop-blur-sm border transition-all hover:-translate-y-1 ${
                      branch.risk_level === 'critical' ? 'border-red-500/30 shadow-[0_0_20px_rgba(248,113,113,0.1)]' :
                      branch.risk_level === 'pending' ? 'border-yellow-500/20' :
                      'border-white/5'
                    }`}>
                      <CardContent className="p-5 relative overflow-hidden h-full flex flex-col">
                        <div className="flex justify-between items-start mb-4 relative z-10">
                          <div className="flex items-center gap-2 text-muted-foreground text-sm">
                            <MapPin className="h-4 w-4" />
                            {branch.city}, {branch.state}
                          </div>
                          <Badge className={
                            branch.risk_level === 'critical' ? 'bg-red-500 text-white' :
                            branch.risk_level === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-emerald-500/20 text-emerald-400'
                          }>
                            {branch.risk_level.toUpperCase()}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-3 mb-6 relative z-10">
                          <div className="p-2.5 rounded-lg bg-white/5 text-slate-300 border border-white/10">
                            <Building2 className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg text-white leading-tight">{branch.name}</h3>
                            <p className="text-xs text-slate-400">Mgr: {branch.manager}</p>
                          </div>
                        </div>

                        <div className="mt-auto grid grid-cols-2 gap-4 relative z-10">
                          <div>
                            <p className="text-xs text-slate-400 mb-1">Compliance Score</p>
                            <p className={`text-xl font-bold ${
                              branch.compliance_score < 70 ? 'text-red-400' :
                              branch.compliance_score < 90 ? 'text-yellow-400' :
                              'text-emerald-400'
                            }`}>
                              {branch.compliance_score}%
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 mb-1">Pending Tasks</p>
                            <p className="text-xl font-bold text-white">{branch.pending_tasks}</p>
                          </div>
                        </div>

                        {/* Background glow based on risk */}
                        <div className={`absolute -bottom-10 -right-10 w-32 h-32 blur-[50px] rounded-full z-0 opacity-20 pointer-events-none ${
                          branch.risk_level === 'critical' ? 'bg-red-500' :
                          branch.risk_level === 'pending' ? 'bg-yellow-500' :
                          'bg-emerald-500'
                        }`} />
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
