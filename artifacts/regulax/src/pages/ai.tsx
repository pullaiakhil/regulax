import { AppLayout } from "@/components/layout/AppLayout";
import {
  useListGeminiConversations,
  useCreateGeminiConversation,
  useGetGeminiConversation,
  useDeleteGeminiConversation,
  getListGeminiConversationsQueryKey,
  getGetGeminiConversationQueryKey,
  useGetAiSuggestions,
} from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Send, Bot, Sparkles, Loader2, Plus, Trash2,
  MessageSquare, ChevronRight, Zap
} from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface StreamMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}

const SUGGESTED_QUERIES = [
  "Explain the key requirements of the RBI KYC Master Direction",
  "Which branches are at critical compliance risk and why?",
  "What are the consequences if we delay AML reporting by 10 days?",
  "Draft an audit observation response for KYC non-compliance",
  "What is required for PMLA suspicious transaction reporting?",
  "How should I prioritize this week's escalated tasks?",
];

export default function AI() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: conversations, isLoading: convsLoading } = useListGeminiConversations();
  const { data: aiSuggestions } = useGetAiSuggestions();

  const createConv = useCreateGeminiConversation();
  const deleteConv = useDeleteGeminiConversation();

  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<StreamMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const msgIdRef = useRef(1000);

  const { data: convDetail } = useGetGeminiConversation(
    activeConvId!,
    { query: { enabled: !!activeConvId, queryKey: getGetGeminiConversationQueryKey(activeConvId!) } }
  );

  useEffect(() => {
    if (convDetail) {
      setMessages(convDetail.messages.map(m => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
      })));
    }
  }, [convDetail]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  const handleNewConversation = useCallback(async () => {
    const title = `Compliance Query — ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`;
    createConv.mutate({ data: { title } }, {
      onSuccess: (conv) => {
        setActiveConvId(conv.id);
        setMessages([{
          id: msgIdRef.current++,
          role: "assistant",
          content: "Hello. I am RegulaX AI, your compliance intelligence assistant powered by Gemini. I have deep knowledge of RBI circulars, AML/KYC regulations, FEMA, SEBI norms, and your branch compliance posture. How can I help you today?",
        }]);
        queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
      },
    });
  }, [createConv, queryClient]);

  // Auto-create a conversation on first load
  useEffect(() => {
    if (!convsLoading && conversations !== undefined && conversations.length === 0 && !activeConvId) {
      handleNewConversation();
    } else if (!convsLoading && conversations && conversations.length > 0 && !activeConvId) {
      const latest = conversations[conversations.length - 1];
      setActiveConvId(latest.id);
    }
  }, [convsLoading, conversations, activeConvId, handleNewConversation]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isStreaming || !activeConvId) return;

    const userMsgId = msgIdRef.current++;
    setMessages(prev => [...prev, { id: userMsgId, role: "user", content: text }]);
    setInput("");
    setIsStreaming(true);
    setStreamingContent("");

    const assistantMsgId = msgIdRef.current++;

    try {
      abortRef.current = new AbortController();

      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const response = await fetch(`${base}/api/gemini/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
        signal: abortRef.current.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error("Stream failed");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.done) {
              setMessages(prev => [...prev, {
                id: assistantMsgId,
                role: "assistant",
                content: accumulated,
              }]);
              setStreamingContent("");
              queryClient.invalidateQueries({ queryKey: getGetGeminiConversationQueryKey(activeConvId) });
            } else if (parsed.content) {
              accumulated += parsed.content;
              setStreamingContent(accumulated);
            }
          } catch {
            // ignore malformed
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        toast({ title: "Error", description: "Failed to get AI response. Please try again.", variant: "destructive" });
        setMessages(prev => prev.filter(m => m.id !== userMsgId));
      }
      setStreamingContent("");
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, [isStreaming, activeConvId, queryClient, toast]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    sendMessage(input);
  };

  const handleDeleteConv = (id: number) => {
    deleteConv.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
        if (activeConvId === id) {
          setActiveConvId(null);
          setMessages([]);
        }
      },
    });
  };

  const displayMessages = isStreaming && streamingContent
    ? [...messages, { id: -1, role: "assistant" as const, content: streamingContent, streaming: true }]
    : messages;

  return (
    <AppLayout>
      <div className="h-[calc(100vh-8rem)] flex gap-4">

        {/* Left: Conversation history panel */}
        <div className="w-56 shrink-0 flex flex-col gap-2">
          <Button
            size="sm"
            className="w-full bg-gradient-to-r from-blue-600 to-emerald-600 border-0 text-white shadow-[0_0_12px_rgba(16,185,129,0.2)] hover:shadow-[0_0_16px_rgba(16,185,129,0.35)] transition-all"
            onClick={handleNewConversation}
            disabled={createConv.isPending}
            data-testid="button-new-conversation"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            New Chat
          </Button>

          <Card className="flex-1 border-white/10 bg-slate-900/60 overflow-hidden">
            <CardHeader className="py-3 px-3 border-b border-white/5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" /> History
              </p>
            </CardHeader>
            <ScrollArea className="h-full">
              <div className="p-2 space-y-1">
                {convsLoading ? (
                  <div className="space-y-2 p-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-8 rounded-md bg-white/5 animate-pulse" />
                    ))}
                  </div>
                ) : conversations?.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-2 text-center">No conversations yet</p>
                ) : (
                  conversations?.map(conv => (
                    <div
                      key={conv.id}
                      className={`group flex items-center gap-1 rounded-lg px-2 py-2 cursor-pointer transition-all text-xs ${
                        activeConvId === conv.id
                          ? "bg-blue-500/15 border border-blue-500/25 text-white"
                          : "text-muted-foreground hover:bg-white/5 hover:text-white"
                      }`}
                      onClick={() => setActiveConvId(conv.id)}
                      data-testid={`conv-item-${conv.id}`}
                    >
                      <span className="flex-1 truncate font-medium">{conv.title}</span>
                      <button
                        onClick={e => { e.stopPropagation(); handleDeleteConv(conv.id); }}
                        className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all shrink-0"
                        data-testid={`button-delete-conv-${conv.id}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </Card>
        </div>

        {/* Center: Chat */}
        <Card className="flex-1 flex flex-col bg-card/50 backdrop-blur-sm border-white/5 overflow-hidden min-w-0">
          <CardHeader className="border-b border-white/5 bg-white/2 py-3 px-4 shrink-0">
            <CardTitle className="flex items-center gap-2.5 text-base">
              <div className="p-1.5 rounded-lg bg-gradient-to-br from-blue-500/20 to-emerald-500/20 border border-blue-500/20">
                <Bot className="h-5 w-5 text-blue-400" />
              </div>
              RegulaX Intelligence
              <Badge variant="outline" className="ml-auto border-emerald-500/30 text-emerald-400 text-[10px] flex items-center gap-1">
                <Zap className="h-2.5 w-2.5" /> Gemini AI
              </Badge>
            </CardTitle>
          </CardHeader>

          <CardContent className="flex-1 p-0 overflow-hidden flex flex-col">
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4"
            >
              <div className="space-y-5 max-w-3xl mx-auto pb-2">
                {/* Welcome state */}
                {displayMessages.length === 0 && !isStreaming && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center py-12 space-y-4"
                  >
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-emerald-500/20 border border-blue-500/20 flex items-center justify-center">
                      <Bot className="h-8 w-8 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">RegulaX AI Ready</h3>
                      <p className="text-sm text-muted-foreground mt-1">Powered by Gemini — ask anything about banking compliance</p>
                    </div>
                  </motion.div>
                )}

                <AnimatePresence initial={false}>
                  {displayMessages.map((msg, idx) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                    >
                      {/* Avatar */}
                      <div className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                        msg.role === "assistant"
                          ? "bg-gradient-to-br from-blue-500/20 to-emerald-500/20 border border-blue-500/30 text-blue-400"
                          : "bg-gradient-to-br from-slate-600 to-slate-700 border border-white/10 text-white"
                      }`}>
                        {msg.role === "assistant" ? <Bot className="h-4 w-4" /> : "RS"}
                      </div>

                      <div className={`flex flex-col gap-1 max-w-[78%] ${msg.role === "user" ? "items-end" : "items-start"}`}>
                        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-tr-sm"
                            : "bg-white/5 border border-white/8 text-slate-200 rounded-tl-sm"
                        }`}>
                          {msg.content}
                          {msg.streaming && (
                            <span className="inline-block ml-1 h-4 w-0.5 bg-blue-400 animate-pulse rounded" />
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 px-1">
                          {msg.streaming ? "Thinking..." : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </motion.div>
                  ))}

                  {/* Typing indicator — shown when streaming starts but no content yet */}
                  {isStreaming && !streamingContent && (
                    <motion.div
                      key="typing"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex gap-3"
                    >
                      <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-blue-500/20 to-emerald-500/20 border border-blue-500/30 flex items-center justify-center">
                        <Bot className="h-4 w-4 text-blue-400" />
                      </div>
                      <div className="px-4 py-4 rounded-2xl rounded-tl-sm bg-white/5 border border-white/8 flex items-center gap-1.5">
                        <div className="h-1.5 w-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="h-1.5 w-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="h-1.5 w-1.5 bg-blue-400 rounded-full animate-bounce" />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </CardContent>

          <CardFooter className="p-4 border-t border-white/5 bg-black/10 shrink-0">
            <form onSubmit={handleSubmit} className="flex w-full gap-2">
              <Input
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask about RBI circulars, branch risk, AML rules, or audit tasks..."
                className="bg-white/5 border-white/10 focus-visible:ring-blue-500 h-12 text-sm"
                disabled={isStreaming || !activeConvId}
                data-testid="input-chat-message"
              />
              <Button
                type="submit"
                size="icon"
                className="h-12 w-12 bg-gradient-to-br from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white shrink-0 shadow-[0_0_15px_rgba(37,99,235,0.25)] border-0"
                disabled={!input.trim() || isStreaming || !activeConvId}
                data-testid="button-send-message"
              >
                {isStreaming ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </Button>
            </form>
          </CardFooter>
        </Card>

        {/* Right: Suggestions */}
        <div className="w-64 shrink-0 flex flex-col gap-3">
          <Card className="border-white/10 bg-slate-900/60 overflow-hidden">
            <CardHeader className="pb-2 border-b border-white/5">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" /> Quick Queries
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2 space-y-1">
              {SUGGESTED_QUERIES.map((q, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(q)}
                  disabled={isStreaming || !activeConvId}
                  data-testid={`suggested-query-${i}`}
                  className="w-full text-left px-3 py-2.5 rounded-lg bg-white/3 hover:bg-white/8 border border-white/5 hover:border-blue-500/20 transition-all text-xs text-slate-300 hover:text-white group disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <div className="flex items-start gap-1.5">
                    <ChevronRight className="h-3 w-3 mt-0.5 shrink-0 text-muted-foreground group-hover:text-blue-400 transition-colors" />
                    <span className="line-clamp-2 leading-relaxed">{q}</span>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-slate-900/60 overflow-hidden">
            <CardHeader className="pb-2 border-b border-white/5">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5 text-violet-400" /> AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2 space-y-1.5">
              {aiSuggestions?.slice(0, 3).map(s => (
                <button
                  key={s.id}
                  onClick={() => sendMessage(s.title)}
                  disabled={isStreaming || !activeConvId}
                  className="w-full text-left px-3 py-2 rounded-lg bg-white/3 hover:bg-white/8 border border-white/5 hover:border-violet-500/20 transition-all group disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <p className="text-xs font-medium text-white group-hover:text-violet-300 transition-colors line-clamp-1">{s.title}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">{s.description}</p>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

      </div>
    </AppLayout>
  );
}
