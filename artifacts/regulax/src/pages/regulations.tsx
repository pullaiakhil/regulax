import { AppLayout } from "@/components/layout/AppLayout";
import { useListRegulations, useGetRegulationSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Search, Plus, FileText, AlertTriangle, ShieldCheck, Clock } from "lucide-react";

export default function Regulations() {
  const { data: summary, isLoading: isSummaryLoading } = useGetRegulationSummary();
  const { data: regulations, isLoading: isRegulationsLoading } = useListRegulations();

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Regulations</h1>
            <p className="text-muted-foreground mt-1">Manage RBI, SEBI, and internal compliance mandates.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9 w-64 bg-card/50 border-white/10" placeholder="Search circulars..." />
            </div>
            <Button className="bg-emerald-600 hover:bg-emerald-500 text-white border-0 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <Plus className="h-4 w-4 mr-2" />
              Add Regulation
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-card/50 backdrop-blur-sm border-white/5">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Active</p>
                {isSummaryLoading ? <Skeleton className="h-8 w-16 mt-1 bg-white/10" /> : <p className="text-3xl font-bold mt-1">{summary?.by_status.active || 0}</p>}
              </div>
              <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400">
                <FileText className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-white/5">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Critical Risk</p>
                {isSummaryLoading ? <Skeleton className="h-8 w-16 mt-1 bg-white/10" /> : <p className="text-3xl font-bold mt-1 text-red-400">{summary?.by_risk.critical || 0}</p>}
              </div>
              <div className="p-3 rounded-xl bg-red-500/10 text-red-400">
                <AlertTriangle className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-white/5">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending Review</p>
                {isSummaryLoading ? <Skeleton className="h-8 w-16 mt-1 bg-white/10" /> : <p className="text-3xl font-bold mt-1 text-yellow-400">{summary?.by_status.pending || 0}</p>}
              </div>
              <div className="p-3 rounded-xl bg-yellow-500/10 text-yellow-400">
                <Clock className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-white/5">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Low Risk</p>
                {isSummaryLoading ? <Skeleton className="h-8 w-16 mt-1 bg-white/10" /> : <p className="text-3xl font-bold mt-1 text-emerald-400">{summary?.by_risk.low || 0}</p>}
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Regulations List */}
        <Card className="bg-card/50 backdrop-blur-sm border-white/5">
          <CardHeader>
            <CardTitle className="text-lg">Recent Circulars & Regulations</CardTitle>
          </CardHeader>
          <CardContent>
            {isRegulationsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20 w-full bg-white/5 rounded-xl" />)}
              </div>
            ) : (
              <div className="space-y-4">
                {regulations?.map((reg, i) => (
                  <motion.div
                    key={reg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all group"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-semibold text-white truncate">{reg.title}</span>
                        <Badge variant="outline" className="bg-white/5 border-white/10 shrink-0">
                          {reg.circular_number}
                        </Badge>
                        <Badge className={`shrink-0 ${
                          reg.risk_level === 'critical' ? 'bg-red-500/20 text-red-400 border-0 shadow-[0_0_10px_rgba(248,113,113,0.3)]' :
                          reg.risk_level === 'high' ? 'bg-orange-500/20 text-orange-400 border-0' :
                          reg.risk_level === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border-0' :
                          'bg-emerald-500/20 text-emerald-400 border-0'
                        }`}>
                          {reg.risk_level.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-400 line-clamp-1">{reg.summary}</p>
                    </div>
                    
                    <div className="flex items-center gap-6 mt-4 sm:mt-0 sm:ml-6">
                      <div className="flex flex-col items-start sm:items-end">
                        <span className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Source</span>
                        <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                          {reg.source}
                        </Badge>
                      </div>
                      <div className="flex flex-col items-start sm:items-end">
                        <span className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Deadline</span>
                        <span className="text-sm font-medium text-slate-300">
                          {reg.deadline ? new Date(reg.deadline).toLocaleDateString() : 'None'}
                        </span>
                      </div>
                      <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                        View
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
