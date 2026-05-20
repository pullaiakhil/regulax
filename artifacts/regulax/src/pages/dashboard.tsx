import { AppLayout } from "@/components/layout/AppLayout";
import { 
  useGetDashboardMetrics, 
  useGetComplianceTrend, 
  useGetRecentActivity,
  useGetAiSuggestions
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Area, AreaChart 
} from "recharts";
import { AlertCircle, ArrowUpRight, CheckCircle2, FileText, ShieldAlert, Sparkles, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: metrics, isLoading: isMetricsLoading } = useGetDashboardMetrics();
  const { data: trend, isLoading: isTrendLoading } = useGetComplianceTrend();
  const { data: activity, isLoading: isActivityLoading } = useGetRecentActivity();
  const { data: suggestions, isLoading: isSuggestionsLoading } = useGetAiSuggestions();

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Command Center</h1>
          <p className="text-muted-foreground mt-1">Real-time overview of your compliance posture.</p>
        </div>

        {/* Top Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Compliance Score"
            value={metrics?.compliance_score ? `${metrics.compliance_score}%` : "-"}
            isLoading={isMetricsLoading}
            icon={<TrendingUp className="h-4 w-4 text-emerald-400" />}
            trend="+2.4% from last month"
            trendUp={true}
            gradient="from-emerald-500/10 to-transparent border-emerald-500/20"
          />
          <MetricCard
            title="Pending Tasks"
            value={metrics?.pending_tasks?.toString() || "-"}
            isLoading={isMetricsLoading}
            icon={<CheckCircle2 className="h-4 w-4 text-blue-400" />}
            trend="12 due this week"
            gradient="from-blue-500/10 to-transparent border-blue-500/20"
          />
          <MetricCard
            title="Active Regulations"
            value={metrics?.active_regulations?.toString() || "-"}
            isLoading={isMetricsLoading}
            icon={<FileText className="h-4 w-4 text-violet-400" />}
            trend="3 new from RBI"
            gradient="from-violet-500/10 to-transparent border-violet-500/20"
          />
          <MetricCard
            title="High Risk Branches"
            value={metrics?.high_risk_branches?.toString() || "-"}
            isLoading={isMetricsLoading}
            icon={<ShieldAlert className="h-4 w-4 text-red-400" />}
            trend="-2 from last week"
            trendUp={true}
            gradient="from-red-500/10 to-transparent border-red-500/20"
            glow="shadow-[0_0_15px_rgba(248,113,113,0.15)]"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Chart */}
          <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm border-white/5">
            <CardHeader>
              <CardTitle className="text-lg">Compliance Trend</CardTitle>
            </CardHeader>
            <CardContent>
              {isTrendLoading ? (
                <Skeleton className="h-[300px] w-full rounded-xl bg-white/5" />
              ) : (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                      <XAxis dataKey="month" stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} domain={['auto', 100]} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Area type="monotone" dataKey="score" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Suggestions */}
          <Card className="bg-card/50 backdrop-blur-sm border-blue-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Sparkles className="w-24 h-24 text-blue-400" />
            </div>
            <CardHeader className="relative z-10 border-b border-white/5 pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-400" />
                AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="relative z-10 pt-4 space-y-4">
              {isSuggestionsLoading ? (
                Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg bg-white/5" />)
              ) : suggestions?.slice(0, 3).map((suggestion, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={suggestion.id} 
                  className="p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/5 cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-sm font-medium text-white">{suggestion.title}</span>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-blue-400 transition-colors" />
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2">{suggestion.description}</p>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Activity Feed */}
        <Card className="bg-card/50 backdrop-blur-sm border-white/5">
          <CardHeader>
            <CardTitle className="text-lg">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {isActivityLoading ? (
              <div className="space-y-4">
                {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full bg-white/5" />)}
              </div>
            ) : (
              <div className="space-y-4">
                {activity?.slice(0, 5).map((item, i) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={item.id} 
                    className="flex items-start gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className={`mt-0.5 rounded-full p-1.5 ${
                      item.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                      item.severity === 'warning' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-blue-500/20 text-blue-400'
                    }`}>
                      {item.severity === 'critical' ? <AlertCircle className="h-4 w-4" /> :
                       <TrendingUp className="h-4 w-4" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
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

function MetricCard({ 
  title, 
  value, 
  icon, 
  trend, 
  isLoading, 
  trendUp, 
  gradient,
  glow = ""
}: { 
  title: string; 
  value: string; 
  icon: React.ReactNode; 
  trend?: string; 
  isLoading: boolean;
  trendUp?: boolean;
  gradient?: string;
  glow?: string;
}) {
  return (
    <Card className={`bg-card/50 backdrop-blur-sm overflow-hidden relative ${glow}`}>
      <div className={`absolute inset-0 bg-gradient-to-br opacity-50 ${gradient}`} />
      <CardContent className="p-6 relative z-10">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            {isLoading ? (
              <Skeleton className="h-8 w-24 bg-white/10" />
            ) : (
              <p className="text-3xl font-bold tracking-tight text-white">{value}</p>
            )}
          </div>
          <div className="p-2 rounded-lg bg-white/5 backdrop-blur-md">
            {icon}
          </div>
        </div>
        {trend && !isLoading && (
          <div className="mt-4 flex items-center text-xs">
            <span className={`${trendUp ? 'text-emerald-400' : 'text-muted-foreground'}`}>
              {trend}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
