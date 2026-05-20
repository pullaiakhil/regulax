import { AppLayout } from "@/components/layout/AppLayout";
import {
  useListProofs,
  useCreateProof,
  useDeleteProof,
  useAnalyzeProof,
  getListProofsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Upload, FileText, Image, Table2, File,
  Trash2, Sparkles, CheckCircle, AlertCircle,
  Loader2, Eye, Shield, Plus, X, Clock
} from "lucide-react";
import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const FILE_TYPE_MAP: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  pdf:         { icon: <FileText className="h-4 w-4" />,  label: "PDF",         color: "text-red-400" },
  document:    { icon: <FileText className="h-4 w-4" />,  label: "Document",    color: "text-blue-400" },
  spreadsheet: { icon: <Table2 className="h-4 w-4" />,    label: "Spreadsheet", color: "text-emerald-400" },
  screenshot:  { icon: <Image className="h-4 w-4" />,     label: "Screenshot",  color: "text-violet-400" },
  other:       { icon: <File className="h-4 w-4" />,      label: "Other",       color: "text-slate-400" },
};

function guessFileType(name: string): "pdf" | "document" | "spreadsheet" | "screenshot" | "other" {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return "pdf";
  if (["doc", "docx", "txt", "rtf"].includes(ext)) return "document";
  if (["xls", "xlsx", "csv"].includes(ext)) return "spreadsheet";
  if (["png", "jpg", "jpeg", "gif", "webp", "bmp"].includes(ext)) return "screenshot";
  return "other";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Proofs() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: proofs, isLoading } = useListProofs();
  const createProof = useCreateProof();
  const deleteProof = useDeleteProof();
  const analyzeProof = useAnalyzeProof();

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [analysisModal, setAnalysisModal] = useState<{ proofId: number; name: string; content: string } | null>(null);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);

  const base = import.meta.env.BASE_URL.replace(/\/$/, "");

  const uploadAndRegister = useCallback(async (file: File) => {
    setUploading(true);
    setUploadProgress(10);

    try {
      // Step 1: Request presigned URL
      const urlRes = await fetch(`${base}/api/storage/uploads/request-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (!urlRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await urlRes.json();

      setUploadProgress(30);

      // Step 2: Upload directly to GCS
      const putRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) throw new Error("Failed to upload file");

      setUploadProgress(80);

      // Step 3: Register proof in DB
      const fileType = guessFileType(file.name);
      createProof.mutate({
        data: {
          file_name: file.name,
          file_type: fileType,
          file_path: objectPath,
          file_size: file.size,
          uploaded_by: "Ravi Sharma",
          description: undefined,
        },
      }, {
        onSuccess: () => {
          setUploadProgress(100);
          queryClient.invalidateQueries({ queryKey: getListProofsQueryKey() });
          toast({ title: "Uploaded", description: `${file.name} has been added to the Proof Center.` });
          setTimeout(() => {
            setUploading(false);
            setUploadProgress(0);
          }, 800);
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to register proof.", variant: "destructive" });
          setUploading(false);
          setUploadProgress(0);
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast({ title: "Upload Failed", description: message, variant: "destructive" });
      setUploading(false);
      setUploadProgress(0);
    }
  }, [base, createProof, queryClient, toast]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadAndRegister(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadAndRegister(file);
  };

  const handleAnalyze = async (proofId: number, fileName: string) => {
    setAnalyzingId(proofId);
    analyzeProof.mutate({ id: proofId }, {
      onSuccess: (data) => {
        setAnalyzingId(null);
        setAnalysisModal({ proofId, name: fileName, content: data.analysis });
        queryClient.invalidateQueries({ queryKey: getListProofsQueryKey() });
      },
      onError: () => {
        setAnalyzingId(null);
        toast({ title: "Analysis Failed", description: "Gemini could not analyze this proof.", variant: "destructive" });
      },
    });
  };

  const handleDelete = (id: number) => {
    deleteProof.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProofsQueryKey() });
        toast({ title: "Deleted", description: "Proof removed from the center." });
      },
    });
  };

  // Stats
  const totalProofs = proofs?.length ?? 0;
  const analyzedProofs = proofs?.filter(p => p.gemini_analysis).length ?? 0;
  const withFiles = proofs?.filter(p => p.file_path).length ?? 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Proof Center</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Upload compliance evidence and get AI-powered document analysis</p>
          </div>
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="bg-gradient-to-r from-blue-600 to-emerald-600 border-0 text-white shadow-[0_0_12px_rgba(16,185,129,0.2)] hover:shadow-[0_0_16px_rgba(16,185,129,0.35)] transition-all"
          >
            {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
            Upload Evidence
          </Button>
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect}
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.txt,.rtf" />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Total Evidence", value: totalProofs, icon: <Shield className="h-5 w-5 text-blue-400" />, color: "from-blue-500/10 to-blue-600/5 border-blue-500/15" },
            { label: "Files Uploaded", value: withFiles, icon: <Upload className="h-5 w-5 text-emerald-400" />, color: "from-emerald-500/10 to-emerald-600/5 border-emerald-500/15" },
            { label: "AI Analyzed", value: analyzedProofs, icon: <Sparkles className="h-5 w-5 text-violet-400" />, color: "from-violet-500/10 to-violet-600/5 border-violet-500/15" },
          ].map(stat => (
            <Card key={stat.label} className={`bg-gradient-to-br border ${stat.color}`}>
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-white mt-0.5">{stat.value}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5">{stat.icon}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Drop Zone */}
        <div
          onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
            isDragOver
              ? "border-blue-400 bg-blue-500/10"
              : uploading
              ? "border-emerald-400/40 bg-emerald-500/5 cursor-default"
              : "border-white/10 hover:border-white/25 hover:bg-white/2"
          }`}
        >
          {uploading ? (
            <div className="space-y-3">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
              </div>
              <p className="text-sm font-medium text-white">Uploading to secure storage...</p>
              <div className="w-48 mx-auto h-1.5 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full"
                  initial={{ width: "0%" }}
                  animate={{ width: `${uploadProgress}%` }}
                  transition={{ duration: 0.4 }}
                />
              </div>
              <p className="text-xs text-muted-foreground">{uploadProgress}%</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <Upload className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-white">Drop files here or click to browse</p>
              <p className="text-xs text-muted-foreground">PDF, Word, Excel, CSV, PNG, JPG — max 50 MB</p>
            </div>
          )}
        </div>

        {/* Proof List */}
        <Card className="border-white/5 bg-card/50">
          <CardHeader className="pb-3 border-b border-white/5">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Shield className="h-4 w-4 text-blue-400" />
              Evidence Library
              <Badge variant="outline" className="ml-auto border-white/10 text-muted-foreground text-xs">
                {totalProofs} records
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : proofs?.length === 0 ? (
              <div className="p-12 text-center">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-white/5 border border-white/8 flex items-center justify-center mb-3">
                  <FileText className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-white">No evidence uploaded yet</p>
                <p className="text-xs text-muted-foreground mt-1">Upload compliance documents to get started</p>
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                <AnimatePresence>
                  {proofs?.map((proof, idx) => {
                    const ft = FILE_TYPE_MAP[proof.file_type] ?? FILE_TYPE_MAP.other;
                    const isAnalyzing = analyzingId === proof.id;
                    return (
                      <motion.div
                        key={proof.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: idx * 0.03 }}
                        className="flex items-center gap-4 px-5 py-4 hover:bg-white/2 transition-colors group"
                      >
                        {/* Icon */}
                        <div className={`p-2.5 rounded-xl bg-white/5 border border-white/8 ${ft.color} shrink-0`}>
                          {ft.icon}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-medium text-white truncate max-w-[280px]">{proof.file_name}</p>
                            <Badge variant="outline" className="text-[10px] border-white/10 text-muted-foreground shrink-0">
                              {ft.label}
                            </Badge>
                            {proof.gemini_analysis && (
                              <Badge className="text-[10px] bg-violet-500/15 border border-violet-500/25 text-violet-300 shrink-0">
                                <Sparkles className="h-2.5 w-2.5 mr-1" /> AI Analyzed
                              </Badge>
                            )}
                            {proof.file_path && (
                              <Badge className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                                <CheckCircle className="h-2.5 w-2.5 mr-1" /> Stored
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="text-xs text-muted-foreground">{proof.uploaded_by}</span>
                            {proof.file_size && (
                              <span className="text-xs text-muted-foreground">{formatBytes(proof.file_size)}</span>
                            )}
                            {proof.task_title && (
                              <span className="text-xs text-muted-foreground truncate max-w-[200px]">→ {proof.task_title}</span>
                            )}
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {new Date(proof.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          {proof.gemini_analysis ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs border-violet-500/30 text-violet-300 hover:bg-violet-500/10"
                              onClick={() => setAnalysisModal({ proofId: proof.id, name: proof.file_name, content: proof.gemini_analysis! })}
                            >
                              <Eye className="h-3 w-3 mr-1.5" /> View Analysis
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs border-blue-500/30 text-blue-300 hover:bg-blue-500/10"
                              onClick={() => handleAnalyze(proof.id, proof.file_name)}
                              disabled={isAnalyzing}
                            >
                              {isAnalyzing ? (
                                <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
                              ) : (
                                <Sparkles className="h-3 w-3 mr-1.5" />
                              )}
                              {isAnalyzing ? "Analyzing..." : "AI Analyze"}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-red-400 hover:bg-red-500/10"
                            onClick={() => handleDelete(proof.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Analysis Modal */}
      <Dialog open={!!analysisModal} onOpenChange={() => setAnalysisModal(null)}>
        <DialogContent className="max-w-2xl bg-slate-900 border-white/10 max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center gap-2.5 text-white">
              <div className="p-1.5 rounded-lg bg-violet-500/15 border border-violet-500/20">
                <Sparkles className="h-4 w-4 text-violet-400" />
              </div>
              Gemini AI Analysis
            </DialogTitle>
            {analysisModal && (
              <p className="text-xs text-muted-foreground font-normal mt-1 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                {analysisModal.name}
              </p>
            )}
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            {analysisModal && (
              <div className="prose prose-invert prose-sm max-w-none px-1">
                <div className="rounded-xl bg-white/3 border border-white/8 p-4">
                  <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans leading-relaxed">
                    {analysisModal.content}
                  </pre>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="shrink-0 border-t border-white/5 pt-4">
            <Button
              variant="outline"
              size="sm"
              className="border-white/10 text-muted-foreground"
              onClick={() => setAnalysisModal(null)}
            >
              <X className="h-3.5 w-3.5 mr-1.5" /> Close
            </Button>
            <Button
              size="sm"
              className="bg-violet-600 hover:bg-violet-500 border-0 text-white"
              onClick={() => {
                if (analysisModal) handleAnalyze(analysisModal.proofId, analysisModal.name);
                setAnalysisModal(null);
              }}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Re-analyze
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
