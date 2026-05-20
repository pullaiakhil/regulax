import { AppLayout } from "@/components/layout/AppLayout";
import { useGetKanbanBoard } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Plus, Clock, AlertCircle } from "lucide-react";
import type { Task, KanbanBoard } from "@workspace/api-client-react";

export default function Tasks() {
  const { data: board, isLoading } = useGetKanbanBoard();

  const columns: { id: keyof KanbanBoard, title: string, color: string }[] = [
    { id: 'pending', title: 'Pending', color: 'bg-slate-500/20 text-slate-400 border-slate-500/20' },
    { id: 'in_progress', title: 'In Progress', color: 'bg-blue-500/20 text-blue-400 border-blue-500/20' },
    { id: 'waiting_proof', title: 'Waiting Proof', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20' },
    { id: 'completed', title: 'Completed', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20' },
    { id: 'escalated', title: 'Escalated', color: 'bg-red-500/20 text-red-400 border-red-500/20 shadow-[0_0_15px_rgba(248,113,113,0.1)]' },
  ];

  return (
    <AppLayout>
      <div className="h-full flex flex-col space-y-6">
        <div className="flex justify-between items-center shrink-0">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Compliance Tasks</h1>
            <p className="text-muted-foreground mt-1">Track implementation and audit workflows.</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-500 text-white border-0 shadow-[0_0_15px_rgba(37,99,235,0.3)]">
            <Plus className="h-4 w-4 mr-2" />
            New Task
          </Button>
        </div>

        <div className="flex-1 overflow-x-auto overflow-y-hidden pb-4">
          <div className="flex h-full gap-4 min-w-max">
            {columns.map((col) => (
              <div key={col.id} className="w-80 flex flex-col bg-card/30 rounded-2xl border border-white/5 backdrop-blur-sm overflow-hidden">
                <div className="p-4 border-b border-white/5 flex items-center justify-between shrink-0 bg-white/5">
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${col.color.split(' ')[0].replace('/20', '')}`} />
                    <h3 className="font-medium text-sm text-slate-200">{col.title}</h3>
                  </div>
                  <Badge variant="secondary" className="bg-white/10">
                    {isLoading ? "-" : board?.[col.id as keyof typeof board]?.length || 0}
                  </Badge>
                </div>
                
                <div className="p-3 flex-1 overflow-y-auto space-y-3 scrollbar-thin">
                  {isLoading ? (
                    <>
                      {[1, 2].map((i) => <Skeleton key={i} className="h-32 w-full rounded-xl bg-white/5" />)}
                    </>
                  ) : (
                    board?.[col.id as keyof typeof board]?.map((task: Task) => (
                      <TaskCard key={task.id} task={task} />
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function TaskCard({ task }: { task: Task }) {
  return (
    <motion.div
      layoutId={`task-${task.id}`}
      className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 hover:border-white/20 transition-all cursor-grab active:cursor-grabbing"
    >
      <div className="flex justify-between items-start mb-2 gap-2">
        <Badge className={`text-[10px] uppercase px-2 py-0.5 h-auto ${
          task.priority === 'critical' ? 'bg-red-500/20 text-red-400 border-red-500/30 shadow-[0_0_10px_rgba(248,113,113,0.3)]' :
          task.priority === 'high' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' :
          task.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
          'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
        }`}>
          {task.priority}
        </Badge>
        {task.due_date && (
          <div className="flex items-center text-xs text-slate-400">
            <Clock className="h-3 w-3 mr-1" />
            {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </div>
        )}
      </div>
      
      <h4 className="text-sm font-medium text-white mb-2 leading-tight">
        {task.title}
      </h4>
      
      {task.branch_name && (
        <div className="mb-3 text-xs text-slate-400 flex items-center gap-1.5">
          <AlertCircle className="h-3 w-3" />
          {task.branch_name}
        </div>
      )}
      
      <div className="flex items-center justify-between mt-4">
        {task.assignee ? (
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
              {task.assignee.split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
            </div>
            <span className="text-xs text-slate-300">{task.assignee}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-500 italic">Unassigned</span>
        )}
      </div>
    </motion.div>
  );
}
