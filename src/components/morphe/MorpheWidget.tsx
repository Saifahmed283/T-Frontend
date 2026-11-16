/**
 * MorpheWidget v5 - TerraMorph's AI chatbot (polished UI + full features)
 *
 * Features:
 * - Clean, professional UI with TerraMorph brand styling
 * - True streaming typewriter effect from /api/v1/morphe/chat
 * - Framer Motion spring animations (panel, messages, launcher)
 * - AvatarOrb brand seal with eye-tracking
 * - Animated welcome screen with prompt categories
 * - Copy message, download conversation, stop response
 * - Clear confirmation animation
 * - **Voice input** (Web Speech API) - click mic to dictate
 * - **Knowledge toggle** (Sparkles) - enables/disables Teramorph knowledge base search
 * - Bilingual EN/AR with RTL support
 * - Proper link rendering with TerraMorph routes
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

// Web Speech API type declarations
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface Window {
  webkitSpeechRecognition: new () => SpeechRecognition;
}

import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Square,
  X,
  Lightbulb,
  MoveUpRight,
  Compass,
  Network,
  Link as LinkIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { AvatarOrb } from "./AvatarOrb";
import type { Lang } from "@/pages/site/types";

type ChatMessage = {
  id: string;
  role: "morphe" | "user";
  content: string;
  links?: Array<{ id: string; url: string; label: string }>;
  timestamp?: string;
  searchUsed?: boolean;
};

type Phase = "idle" | "thinking" | "streaming";

const SESSION_KEY = "morphe_v5_session_id";
const MAX_MESSAGE = 2000;

const promptCategories = [
  {
    category: "strategy",
    label: { en: "Strategy", ar: "الاستراتيجية" },
    description: { en: "Shape your idea into a fundable case", ar: "حوّل فكرتك إلى حالة قابلة للتمويل" },
    prompt: { en: "Help me shape my idea into a structured, fundable case", ar: "ساعدني في تشكيل فكرتي إلى حالة منظمة وقابلة للتمويل" },
  },
  {
    category: "partnerships",
    label: { en: "Partnerships", ar: "الشراكات" },
    description: { en: "Explore how to work with TerraMorph", ar: "استكشف كيف تعمل مع تيرامورف" },
    prompt: { en: "What partnership models does TerraMorph offer?", ar: "ما نماذج الشراكة التي تقدمها تيرامورف؟" },
  },
  {
    category: "approach",
    label: { en: "Approach", ar: "المنهجية" },
    description: { en: "Understand the LDIA delivery architecture", ar: "افهم هندسة LDIA للتسليم" },
    prompt: { en: "Explain the LDIA architecture — Locate, Design, Implement, Assure", ar: "اشرح هندسة LDIA — تحديد، تصميم، تنفيذ، تأكيد" },
  },
  {
    category: "network",
    label: { en: "Network", ar: "الشبكة" },
    description: { en: "Connect with experts and associates", ar: "تواصل مع الخبراء والشركاء" },
    prompt: { en: "How does the expert network work?", ar: "كيف تعمل شبكة الخبراء؟" },
  },
];

const promptIcons = { strategy: Lightbulb, partnerships: MoveUpRight, approach: Compass, network: Network };

export default function MorpheWidget({ lang = "en" }: { lang?: Lang }) {
  const ar = lang !== "en";
  const dir = ar ? "rtl" : "ltr";
  const t = (en: string, arText: string) => (ar ? arText : en);
  const formatTime = useCallback(
    (iso?: string) => {
      if (!iso) return "";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "";
      return new Intl.DateTimeFormat(ar ? "ar" : "en", {
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
    },
    [ar]
  );

  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [greeted, setGreeted] = useState(false);
  const [useKnowledge, setUseKnowledge] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Floating launcher states
  const [launcherExpanded, setLauncherExpanded] = useState(false);
  const [launcherVisible, setLauncherVisible] = useState(true);
  const [launcherHiding, setLauncherHiding] = useState(false);
  const [currentBubble, setCurrentBubble] = useState(0);
  const [showBubbles, setShowBubbles] = useState(true);
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const bubbleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const mouseNearRef = useRef(false);

  const endRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLDivElement>(null);
  const launcherWrapperRef = useRef<HTMLDivElement>(null);
  const launcherButtonRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typewriterRef = useRef<{ cancel: (() => void) | null }>({ cancel: null });
  const promptsScrollRef = useRef<HTMLDivElement>(null);
  const [promptsAtStart, setPromptsAtStart] = useState(true);
  const [promptsAtEnd, setPromptsAtEnd] = useState(false);

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== "undefined" && "webkitSpeechRecognition" in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = ar ? "ar-SA" : "en-US";

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(transcript);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setSpeechSupported(true);
    } else {
      setSpeechSupported(false);
    }
  }, [ar]);

  // Responsive
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    onResize();
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Reveal launcher
  useEffect(() => {
    const id = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Restore session
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      if (stored) setSessionId(stored);
    } catch { /* noop */ }
  }, []);

  // Persist session
  useEffect(() => {
    if (sessionId) {
      try { sessionStorage.setItem(SESSION_KEY, sessionId); } catch { /* noop */ }
    }
  }, [sessionId]);

  // Auto-scroll
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, phase]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    // Reset height to auto to get correct scrollHeight
    textarea.style.height = "auto";
    const scrollHeight = textarea.scrollHeight;
    const maxHeight = 160;
    const newHeight = Math.min(scrollHeight, maxHeight);
    textarea.style.height = newHeight + "px";
    // Show scrollbar only when content exceeds max height
    textarea.style.overflowY = scrollHeight > maxHeight ? "auto" : "hidden";
  }, [input, phase]);

  const updatePromptEdges = useCallback(() => {
    const el = promptsScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const atStart = el.scrollLeft <= 2;
    const atEnd = maxScroll <= 2 || el.scrollLeft >= maxScroll - 2;
    setPromptsAtStart(atStart);
    setPromptsAtEnd(atEnd);
  }, []);

  useEffect(() => {
    if (messages.length) return;
    const el = promptsScrollRef.current;
    if (!el) return;
    updatePromptEdges();
    const onScroll = () => updatePromptEdges();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updatePromptEdges);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updatePromptEdges);
    };
  }, [messages.length, updatePromptEdges, lang, open]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      typewriterRef.current.cancel?.();
      recognitionRef.current?.abort();
      hideTimerRef.current && clearTimeout(hideTimerRef.current);
      bubbleTimerRef.current && clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  // Launcher idle animations & bubble rotation
  useEffect(() => {
    if (!launcherVisible || open || launcherHiding) return;

    const pill = launcherButtonRef.current;
    if (pill) {
      pill.classList.add("idle-float", "idle-pulse");
    }

    const rotateBubble = () => {
      if (!launcherVisible || open || launcherHiding) return;
      setCurrentBubble((prev) => (prev + 1) % 4);
      bubbleTimerRef.current = setTimeout(rotateBubble, 4000);
    };

    bubbleTimerRef.current = setTimeout(rotateBubble, 2500);

    return () => {
      if (pill) {
        pill.classList.remove("idle-float", "idle-pulse");
      }
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    };
  }, [launcherVisible, open, launcherHiding]);

  // Auto-hide launcher after inactivity (only before first conversation)
  useEffect(() => {
    if (!launcherVisible || open || messages.length > 0 || launcherExpanded) {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      return;
    }

    hideTimerRef.current = setTimeout(() => {
      setLauncherHiding(true);
      setTimeout(() => {
        setLauncherVisible(false);
        setLauncherHiding(false);
      }, 450);
    }, 12000);

    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [launcherVisible, open, messages.length, launcherExpanded]);

  // Mouse proximity detection - show launcher when mouse nears bottom-right
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (open) return;

      const target = launcherVisible ? launcherWrapperRef.current : launcherRef.current;
      if (!target) return;

      const rect = target.getBoundingClientRect();
      const launcherCenterX = rect.left + rect.width / 2;
      const launcherCenterY = rect.top + rect.height / 2;
      const distance = Math.hypot(e.clientX - launcherCenterX, e.clientY - launcherCenterY);

      const wasNear = mouseNearRef.current;
      const isNear = distance < 220;

      if (!launcherVisible && isNear && !wasNear) {
        mouseNearRef.current = true;
        setLauncherVisible(true);
        setLauncherHiding(false);
      } else if (!isNear && wasNear && distance > 260) {
        mouseNearRef.current = false;
      } else if (launcherVisible && isNear) {
        // Keep it awake while user is near
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [launcherVisible, open]);

  // When chat closes, bring launcher back
  useEffect(() => {
    if (!open) {
      setLauncherVisible(true);
      setLauncherHiding(false);
      setLauncherExpanded(false);
      setShowBubbles(true);
    } else {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    }
  }, [open]);

  const typewriter = useCallback(
    (
      text: string,
      onChar: (ch: string) => void,
      onDone: () => void
    ): (() => void) => {
      let i = 0;
      let cancelled = false;
      const step = () => {
        if (cancelled || i >= text.length) {
          if (!cancelled) onDone();
          return;
        }
        onChar(text[i]);
        i += 1;
        setTimeout(step, 12);
      };
      step();
      return () => {
        cancelled = true;
      };
    },
    []
  );

  const cancelStream = useCallback(() => {
    typewriterRef.current.cancel?.();
    typewriterRef.current.cancel = null;
    setPhase("idle");
  }, []);

  const toggleListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setError(t("Voice input not supported in this browser.", "الإدخال الصوتي غير مدعوم في هذا المتصفح."));
      return;
    }

    if (isListening) {
      recognition.abort();
      setIsListening(false);
    } else {
      try {
        recognition.start();
        setIsListening(true);
        setError("");
      } catch {
        setIsListening(false);
        setError(t("Could not start voice input. Please try again.", "تعذر بدء الإدخال الصوتي. يرجى المحاولة مرة أخرى."));
      }
    }
  }, [isListening, t]);

  const startOver = useCallback(() => {
    cancelStream();
    setMessages([]);
    setSessionId(null);
    setError("");
    setLastFailedInput(null);
    setInput("");
    setPhase("idle");
    setConfirmClear(false);
    setUseKnowledge(true);
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* noop */ }
    textareaRef.current?.focus();
  }, [cancelStream]);

  const handleSend = useCallback(async (value?: string) => {
    const text = (value ?? input).trim();
    if (!text || phase !== "idle") return;
    if (text.length > MAX_MESSAGE) return;

    // Stop listening if active
    if (isListening) {
      recognitionRef.current?.abort();
      setIsListening(false);
    }

    setInput("");
    setError("");
    setLastFailedInput(null);
    cancelStream();

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    const replyId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: replyId, role: "morphe", content: "", timestamp: new Date().toISOString() },
    ]);
    setPhase("thinking");

    try {
      const res = await api.morpheChat(sessionId, text, lang, useKnowledge);

      if (res.session_id && res.session_id !== sessionId) {
        setSessionId(res.session_id);
      }

      setPhase("streaming");

      const fullReply = res.reply || t("I’m here. Could you tell me a bit more?", "أنا هنا. هل يمكنك إخباري بالمزيد؟");
      if (res.search_used) {
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, searchUsed: true } : m))
        );
      }
      const cancel = typewriter(fullReply, (ch) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, content: m.content + ch } : m))
        );
      }, () => {
        setPhase("idle");
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, timestamp: m.timestamp || new Date().toISOString() } : m))
        );
        if (res.links && res.links.length > 0) {
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              role: "morphe",
              content: "",
              links: res.links,
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      });

      typewriterRef.current.cancel = cancel;
    } catch {
      setError(t("Couldn't get a response. Please try again.", "تعذّر الحصول على رد. يرجى المحاولة مرة أخرى."));
      setLastFailedInput(text);
      setMessages((prev) => prev.filter((m) => !(m.role === "morphe" && m.content === "" && !m.links?.length)));
      setPhase("idle");
    }
  }, [input, phase, sessionId, lang, useKnowledge, cancelStream, t, isListening, typewriter]);

  const downloadConversation = useCallback(() => {
    const blob = new Blob(
      [messages.map((m) => `${m.role === "user" ? t("You", "أنت") : "Morphe"}:\n${m.content}`).join("\n\n")],
      { type: "text/plain;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "morphe-conversation.txt";
    link.click();
    URL.revokeObjectURL(url);
  }, [messages, t]);

  const copyMessage = useCallback(async (content: string, id: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(id);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setError(t("Copy unavailable. Select the text instead.", "النسخ غير متاح. يمكنك تحديد النص بدلاً من ذلك."));
    }
  }, [t]);

  const renderMessageContent = (content: string, role: "morphe" | "user") => {
    // Split by URLs and render as clickable links
    const parts = content.split(/(https?:\/\/[^\s]+)/g);
    return parts.map((part, i) => {
      if (!/^https?:\/\//.test(part)) return <span key={i}>{part}</span>;
      const match = part.match(/^(https?:\/\/[^\s)]+)([),.!?;:]*)$/);
      const url = match?.[1] ?? part;
      const trailing = match?.[2] ?? "";
      return (
        <span key={i}>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            style={{
              color: role === "user" ? "#E4C57E" : "#C9A227",
              textDecoration: "underline",
              fontWeight: 600,
              wordBreak: "break-word",
            }}
          >
            {url}
          </a>
          {trailing}
        </span>
      );
    });
  };

  const renderLinks = (links: Array<{ id: string; url: string; label: string }>) => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
      {links.map((link) => (
        <a
          key={link.id}
          href={link.url}
          target="_blank"
          rel="noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 12px",
            background: "rgba(201,162,39,0.1)",
            border: "1px solid #C9A227",
            borderRadius: 8,
            color: "#C9A227",
            textDecoration: "none",
            fontSize: 13,
            fontWeight: 500,
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#C9A227";
            e.currentTarget.style.color = "#0F1C2E";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(201,162,39,0.1)";
            e.currentTarget.style.color = "#C9A227";
          }}
        >
          <LinkIcon size={14} />
          {link.label}
        </a>
      ))}
    </div>
  );

  return (
    <div dir={dir} style={{ fontFamily: "Jost, system-ui, -apple-system, sans-serif" }}>
      <style>{`
        /* ===== FLOATING LAUNCHER ===== */
        .widget-launcher {
          position: fixed;
          bottom: 40px;
          right: 24px;
          z-index: 1100;
        }
        .launcher-pill {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 16px 10px 14px;
          background: #0F1C2E;
          border: 2px solid #C9A227;
          border-radius: 32px;
          color: #FBF9F0;
          cursor: pointer;
          box-shadow: 
            0 8px 32px rgba(15,28,46,0.35),
            0 0 0 0 rgba(201,162,39,0);
          transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .launcher-pill:hover {
          box-shadow: 
            0 12px 40px rgba(15,28,46,0.45),
            0 0 0 4px rgba(201,162,39,0.3);
          transform: translateY(-2px);
        }
        .launcher-pill.expanded {
          background: linear-gradient(135deg, #0F1C2E 60%, #1a2f4a);
          padding-right: 20px;
        }
        .launcher-avatar { flex-shrink: 0; }
        .launcher-text {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          line-height: 1.2;
          white-space: nowrap;
          overflow: hidden;
          max-width: 0;
          opacity: 0;
          transition: max-width 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
        }
        .launcher-pill.expanded .launcher-text {
          max-width: 180px;
          opacity: 1;
        }
        .launcher-title {
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-weight: 600;
          font-size: 15px;
          letter-spacing: -0.01em;
        }
        .launcher-subtitle {
          font-size: 11px;
          opacity: 0.7;
          letter-spacing: 0.02em;
        }
        .launcher-arrow {
          flex-shrink: 0;
          margin-left: 4px;
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .launcher-pill.expanded .launcher-arrow {
          transform: rotate(-90deg);
        }
        
        /* Floating speech bubbles */
        .launcher-bubbles {
          position: absolute;
          bottom: 72px;
          right: 8px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          pointer-events: none;
          z-index: 1101;
        }
        .launcher-bubble {
          padding: 8px 14px;
          background: #FFFFFF;
          border: 1px solid #D8D4C4;
          border-radius: 16px;
          font-size: 12px;
          color: #1A1A1A;
          box-shadow: 0 8px 24px rgba(15,28,46,0.15);
          white-space: nowrap;
          transform-origin: bottom right;
          animation: bubbleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          opacity: 0;
        }
        .launcher-bubble::after {
          content: '';
          position: absolute;
          bottom: -6px;
          right: 20px;
          width: 12px;
          height: 12px;
          background: #FFFFFF;
          border: 1px solid #D8D4C4;
          border-top: none;
          border-left: none;
          transform: rotate(45deg);
          box-shadow: 2px -2px 4px rgba(15,28,46,0.08);
        }
        @keyframes bubbleIn {
          0% { opacity: 0; transform: translateY(12px) scale(0.8); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes bubbleOut {
          0% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-8px) scale(0.8); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 8px 32px rgba(15,28,46,0.35), 0 0 0 0 rgba(201,162,39,0); }
          50% { box-shadow: 0 8px 32px rgba(15,28,46,0.35), 0 0 0 8px rgba(201,162,39,0.15); }
        }
        .launcher-pill.idle-float {
          animation: float 3s ease-in-out infinite;
        }
        .launcher-pill.idle-pulse {
          animation: pulseGlow 2.5s ease-in-out infinite;
        }
        .launcher-pill.hiding {
          animation: hideRight 0.5s cubic-bezier(0.4, 0, 1, 1) forwards;
        }
        @keyframes hideRight {
          0% { transform: translateX(0); opacity: 1; }
          100% { transform: translateX(calc(100% + 40px)); opacity: 0; }
        }
        @keyframes showFromRight {
          0% { transform: translateX(calc(100% + 40px)); opacity: 0; }
          100% { transform: translateX(0); opacity: 1; }
        }
        .launcher-pill.showing {
          animation: showFromRight 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        /* ===== PANEL ===== */
        .widget-panel {
          position: fixed;
          bottom: 100px;
          right: 20px;
          width: 420px;
          max-width: calc(100vw - 40px);
          height: 72vh;
          max-height: calc(100vh - 120px);
          background: linear-gradient(160deg, #FBF9F0, #FFFFFF);
          border: 1px solid #D8D4C4;
          border-radius: 28px;
          box-shadow: 0 40px 120px rgba(15,28,46,0.45), 0 0 0 1px rgba(201,162,39,0.08);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          z-index: 1100;
        }
        @media (max-width: 767px) {
          .widget-panel {
            bottom: 12px; right: 12px; left: 12px;
            width: auto; max-width: calc(100vw - 24px);
            height: 85vh; max-height: calc(100vh - 24px);
            border-radius: 16px;
          }
        }

        /* ===== HEADER ===== */
        .widget-header {
          background: linear-gradient(135deg, #0F1C2E, #16263F);
          color: #FBF9F0;
          padding: 18px 20px;
          display: flex; align-items: center; gap: 14px;
          border-bottom: 1px solid #D8D4C4;
          flex-shrink: 0;
        }
        .widget-title { display: flex; flex-direction: column; line-height: 1.1; }
        .widget-title strong { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 600; font-size: 17px; letter-spacing: -0.01em; }
        .widget-title small { font-size: 10.5px; opacity: 0.75; letter-spacing: 0.03em; margin-top: 2px; }
        .widget-tools { display: flex; gap: 6px; margin-left: auto; flex-shrink: 0; }
        .widget-tool {
          background: rgba(255,255,255,0.08);
          border: 1px solid #D8D4C4;
          border-radius: 10px;
          width: 36px; height: 36px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: rgba(255,255,255,0.9);
          transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
          flex-shrink: 0;
        }
        .widget-tool:hover:not(:disabled) { background: rgba(255,255,255,0.16); border-color: #C9A227; color: #FBF9F0; transform: translateY(-1px); }
        .widget-tool:disabled { opacity: 0.4; cursor: not-allowed; }

        .clear-confirm {
          background: rgba(251,249,240,0.95);
          border-top: 1px solid #D8D4C4;
          padding: 12px 20px;
          display: flex; align-items: center; gap: 10px;
          font-size: 13px; flex-wrap: wrap; flex-shrink: 0;
        }
        .clear-confirm button { padding: 6px 14px; border-radius: 8px; font-weight: 600; font-size: 12px; cursor: pointer; }
        .clear-confirm button:first-child { background: #C9A227; color: #0F1C2E; border: none; }
        .clear-confirm button:last-child { background: transparent; color: #6B7280; border: 1px solid #D8D4C4; }

        /* ===== SCROLL AREA ===== */
        .widget-scroll {
          flex: 1; overflow-y: auto; overflow-x: hidden;
          padding: 18px 16px;
          display: flex; flex-direction: column; gap: 14px;
          background: #F3F0E6; min-height: 0;
        }

        /* ===== WELCOME SCREEN ===== */
        .widget-welcome { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 18px 12px; width: 100%; box-sizing: border-box; }
        .welcome-kicker { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #C9A227; }
        .widget-welcome h2 { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 28px; line-height: 1.2; color: #0F1C2E; margin: 0; word-wrap: break-word; }
        .widget-welcome h2 em { font-style: italic; color: #16263F; }
        .welcome-lead { font-size: 15px; color: #6B7280; margin: 0; max-width: 100%; }
        .widget-prompts { display: flex; flex-direction: column; gap: 8px; width: 100%; margin-top: 6px; }
        .widget-prompts > span { font-size: 9px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #6B7280; text-align: left; padding-left: 2px; }
        .prompts-wrap { position: relative; }
        .prompts-scroll {
          display: flex; gap: 10px; overflow-x: auto; padding: 6px 2px 10px;
          scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
        }
        .prompts-scroll::-webkit-scrollbar { display: none; }
        .prompts-fade {
          position: absolute; top: 0; bottom: 8px; width: 28px; pointer-events: none; z-index: 1;
          transition: opacity 0.2s ease;
        }
        .prompts-fade.start { inset-inline-start: 0; background: linear-gradient(to right, #F3F0E6 10%, rgba(243,240,230,0)); }
        .prompts-fade.end { inset-inline-end: 0; background: linear-gradient(to left, #F3F0E6 10%, rgba(243,240,230,0)); }
        .prompts-fade.hidden { opacity: 0; }
        .prompt-btn {
          display: flex; flex-direction: column; align-items: flex-start; gap: 6px;
          padding: 12px 14px; border-radius: 14px;
          border: 1px solid #D8D4C4; background: #FFFFFF; color: #1A1A1A;
          font-size: 13px; font-weight: 500; cursor: pointer; text-align: left;
          transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
          min-width: 160px; max-width: 180px; flex-shrink: 0;
          scroll-snap-align: start; box-sizing: border-box;
        }
        .prompt-btn:hover:not(:disabled) { border-color: #C9A227; transform: translateY(-2px); box-shadow: 0 8px 20px rgba(201,162,39,0.15); }
        .prompt-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .prompt-icon { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 8px; background: #F3F0E6; color: #C9A227; flex-shrink: 0; }
        .prompt-btn small { font-size: 10.5px; font-weight: 400; color: #6B7280; line-height: 1.3; }

        /* ===== MESSAGES ===== */
        .widget-messages { display: flex; flex-direction: column; gap: 14px; }
        .widget-message { display: flex; flex-direction: column; gap: 4px; width: 100%; box-sizing: border-box; }
        .widget-message-meta { display: flex; align-items: center; gap: 8px; padding: 0 4px; }
        .widget-message.user .widget-message-meta { justify-content: flex-end; }
        .widget-message-label { font-size: 10px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #C9A227; display:flex; align-items:center; gap:6px; }
        .widget-message.user .widget-message-label { color: #6B7280; }
        .kb-badge { font-size: 9px; letter-spacing: 0.04em; padding: 2px 6px; border-radius: 999px; background: rgba(201,162,39,0.12); border: 1px solid rgba(201,162,39,0.35); color: #8a6a12; text-transform: none; font-weight: 600; }
        .widget-time { font-size: 10.5px; color: #8A8F98; font-variant-numeric: tabular-nums; letter-spacing: 0.01em; }
        .widget-message.user .widget-message-body { align-items: flex-end; }
        .widget-message-body { display: flex; flex-direction: column; gap: 6px; max-width: 100%; }

        .widget-message-content {
          max-width: 86%;
          padding: 11px 15px;
          border-radius: 18px;
          white-space: pre-wrap;
          word-break: break-word;
          background: linear-gradient(135deg, #FFFFFF, #F7F4EA);
          color: #1A1A1A;
          border: 1px solid #D8D4C4;
          box-shadow: 0 2px 10px rgba(15,28,46,0.05);
          line-height: 1.55;
          font-size: 14.5px;
        }
        .widget-message.user .widget-message-content {
          background: linear-gradient(135deg, #0F1C2E, #16263F);
          color: #FBF9F0;
          border: 1px solid rgba(201,162,39,0.35);
          box-shadow: 0 6px 18px rgba(15,28,46,0.18);
        }
        .widget-message-links { margin-top: 0; }
        .widget-message-links > div { margin-top: 0 !important; }

        .widget-thinking { display: inline-flex; align-items: center; gap: 4px; margin-left: 6px; vertical-align: middle; }
        .widget-thinking .dots { display:inline-flex; gap:4px; align-items:center; }
        .widget-thinking .dots i { width: 6px; height: 6px; border-radius: 50%; background: #C9A227; animation: pulseDot 1.2s infinite ease-in-out; display:inline-block; }
        .widget-thinking .dots i:nth-child(2) { animation-delay: 0.15s; }
        .widget-thinking .dots i:nth-child(3) { animation-delay: 0.3s; }
        .widget-thinking .caret { width: 2px; height: 1.1em; background: #C9A227; animation: caretBlink 0.9s infinite; display:inline-block; border-radius:1px; }
        @keyframes pulseDot { 0%,100% { opacity: 0.4; transform: scale(1); } 50% { opacity: 1; transform: scale(1.15); } }
        @keyframes caretBlink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }

        .widget-actions { display: flex; align-items: center; gap: 8px; padding: 0 4px; }
        .widget-copy {
          display: inline-flex; align-items: center; gap: 4px;
          padding: 3px 8px; border-radius: 999px;
          background: transparent; border: 1px solid #D8D4C4;
          font-size: 10.5px; font-weight: 600; color: #6B7280; cursor: pointer; transition: all 0.2s;
        }
        .widget-copy:hover { background: #FFFFFF; border-color: #C9A227; color: #8a6a12; }

        .widget-error { font-size: 12px; color: #B42318; margin-top: 8px; padding: 8px 12px; background: rgba(180,35,24,0.08); border-radius: 10px; border: 1px solid rgba(180,35,24,0.18); width: 100%; box-sizing: border-box; display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .error-retry { border: 1px solid rgba(180,35,24,0.25); background: #fff; color: #B42318; border-radius: 8px; padding: 4px 10px; font-size: 11px; font-weight: 600; cursor: pointer; flex-shrink:0; }
        .error-retry:hover { background: rgba(180,35,24,0.06); }

        /* ===== COMPOSER ===== */
        .widget-composer {
          border-top: 1px solid #D8D4C4;
          padding: 12px 14px;
          background: linear-gradient(135deg, #FBF9F0, #FFFFFF);
          box-shadow: 0 -4px 20px rgba(15,28,46,0.04);
          flex-shrink: 0;
        }
        .widget-composer textarea {
          flex: 1; min-width: 0;
          border: 1px solid #D8D4C4; border-radius: 16px;
          padding: 8px 16px; font-size: 15px; line-height: 1.5; outline: none;
          background: #FFFFFF; color: #1A1A1A; resize: none; font-family: inherit;
          height: 40px; max-height: 160px;
          box-sizing: border-box;
          overflow-y: hidden;
          transition: border-color 0.2s, box-shadow 0.2s, height 0.1s ease-out;
        }
        .widget-composer textarea:focus { border-color: #C9A227; box-shadow: 0 0 0 3px rgba(201,162,39,0.15); }
        .widget-composer textarea::-webkit-scrollbar { width: 6px; }
        .widget-composer textarea::-webkit-scrollbar-track { background: transparent; }
        .widget-composer textarea::-webkit-scrollbar-thumb { background: #C9A227; border-radius: 3px; }
        .widget-composer textarea::-webkit-scrollbar-thumb:hover { background: #b89225; }
        .composer-row { display: flex; gap: 8px; align-items: center; width: 100%; box-sizing: border-box; }
        .composer-tools-left { display: flex; gap: 6px; flex-shrink: 0; align-items: center; }
        .composer-tools-right { display: flex; gap: 6px; flex-shrink: 0; align-items: center; }
        .composer-tool {
          background: #FFFFFF; border: 1px solid #D8D4C4; border-radius: 12px;
          width: 40px; height: 40px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: #6B7280;
          transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
          flex-shrink: 0;
        }
        .composer-tool:hover:not(:disabled) { border-color: #C9A227; color: #0F1C2E; box-shadow: 0 0 12px rgba(201,162,39,0.4); }
        .composer-tool.active { background: #C9A227; border-color: #C9A227; color: #0F1C2E; box-shadow: 0 0 12px rgba(201,162,39,0.4); }
        .send-btn {
          background: linear-gradient(135deg, #C9A227, #E4C57E); color: #0F1C2E; border: none;
          border-radius: 50%; width: 40px; height: 40px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; flex-shrink: 0;
          transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
          box-shadow: 0 6px 16px rgba(201,162,39,0.4);
        }
        .send-btn:disabled { opacity: 0.5; cursor: not-allowed; box-shadow: none; transform: scale(0.96); background: #6B7280; }
        .send-btn.stop { background: #B42318; color: #FFFFFF; box-shadow: 0 6px 16px rgba(180,35,24,0.4); }
      `}</style>

      {/* ===== FLOATING LAUNCHER ===== */}
      <AnimatePresence>
        {launcherVisible && !open && (
          <motion.div
            ref={launcherWrapperRef}
            key="launcher"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="widget-launcher"
          >
            <div className="launcher-bubbles" aria-hidden="true">
              {showBubbles && (
                <motion.div
                  key={currentBubble}
                  initial={{ opacity: 0, y: 12, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.8 }}
                  transition={{ duration: 0.3 }}
                  className="launcher-bubble"
                >
                  {[
                    t("Hi there! 👋", "أهلاً! 👋"),
                    t("Need help with a project?", "تحتاج مساعدة في مشروع؟"),
                    t("Ask me anything", "اسألني أي شيء"),
                    t("Let's shape your idea", "لنشكّل فكرتك معاً"),
                  ][currentBubble]}
                </motion.div>
              )}
            </div>
            
            <motion.button
              ref={launcherButtonRef}
              className={`launcher-pill${launcherExpanded ? " expanded" : ""}${launcherHiding ? " hiding" : ""}`}
              onClick={() => {
                setLauncherExpanded(true);
                setShowBubbles(false);
                if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
                setOpen(true);
                if (messages.length === 0 && !greeted) {
                  setGreeted(true);
                }
              }}
              onMouseEnter={() => {
                setLauncherExpanded(true);
                setShowBubbles(false);
                if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
              }}
              onMouseLeave={() => {
                if (!open) {
                  setTimeout(() => setLauncherExpanded(false), 350);
                }
              }}
              onFocus={() => {
                setLauncherExpanded(true);
                setShowBubbles(false);
              }}
              aria-label={t("Open Morphe chat", "افتح محادثة مورفي")}
              aria-expanded={open}
              whileTap={{ scale: 0.98 }}
              style={{ position: "relative" }}
            >
              <AvatarOrb size={32} tracking={false} pulse={false} />
              <div className="launcher-text">
                <span className="launcher-title">{t("Morphe", "مورفي")}</span>
                <span className="launcher-subtitle">{t("Your intake companion", "رفيقك في الاستقبال")}</span>
              </div>
              <motion.div
                className="launcher-arrow"
                animate={{ rotate: launcherExpanded ? -90 : 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <ArrowUpRight size={18} />
              </motion.div>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Proximity hotspot when hidden */}
      {!launcherVisible && !open && (
        <div
          ref={launcherRef}
          onMouseEnter={() => {
            setLauncherVisible(true);
            setLauncherHiding(false);
          }}
          aria-hidden="true"
          style={{
            position: "fixed",
            bottom: 24,
            right: 16,
            width: 96,
            height: 96,
            borderRadius: 24,
            opacity: 0,
            zIndex: 1099,
          }}
        />
      )}

      {/* ===== PANEL ===== */}
      <AnimatePresence>
        {open && (
          <motion.section
            ref={panelRef}
            className="widget-panel"
            role="dialog"
            aria-modal="true"
            aria-label={t("Morphe chat", "محادثة مورفي")}
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            {/* Header */}
            <header className="widget-header">
              <AvatarOrb size={42} tracking={!isMobile} pulse={phase === "idle"} thinking={phase === "thinking"} speaking={phase === "streaming"} />
              <div className="widget-title">
                <strong>Morphe</strong>
                <small>{t("Your intake companion", "رفيقك في الاستقبال")}</small>
              </div>
              <div className="widget-tools">
                <button
                  className="widget-tool"
                  title={t("Download conversation", "تنزيل المحادثة")}
                  aria-label={t("Download conversation", "تنزيل المحادثة")}
                  onClick={downloadConversation}
                  disabled={!messages.length || phase !== "idle"}
                >
                  <Download size={16} />
                </button>
                <button
                  className="widget-tool"
                  title={t("New conversation", "محادثة جديدة")}
                  aria-label={t("New conversation", "محادثة جديدة")}
                  disabled={!messages.length || phase !== "idle"}
                  onClick={() => setConfirmClear(true)}
                >
                  <RotateCcw size={16} />
                </button>
                <button className="widget-tool" aria-label={t("Close chat", "إغلاق المحادثة")} onClick={() => setOpen(false)}>
                  <X size={19} />
                </button>
              </div>
            </header>

            {/* Clear confirmation */}
            <AnimatePresence>
              {confirmClear && (
                <motion.div className="clear-confirm" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}>
                  <span>{t("Start a new conversation? This clears the current chat.", "بدء محادثة جديدة؟ سيؤدي ذلك إلى مسح المحادثة الحالية.")}</span>
                  <button onClick={() => { startOver(); setConfirmClear(false); }}>{t("Clear", "مسح")}</button>
                  <button onClick={() => setConfirmClear(false)}>{t("Cancel", "إلغاء")}</button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages / Welcome */}
            <div className="widget-scroll">
              <AnimatePresence initial={false}>
                {!messages.length ? (
                  <motion.div className="widget-welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ staggerChildren: 0.08, delayChildren: 0.1 }}>
                    <motion.div className="welcome-orb" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 18 }}>
                      <AvatarOrb size={64} tracking={false} pulse />
                    </motion.div>
                    <motion.p className="welcome-kicker" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                      {t("LEVERAGE FOR GOOD", "الرافعة للخير")}
                    </motion.p>
                    <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                      {t("Small questions.", "أسئلة صغيرة.")}<br />
                      <em>{t("Meaningful change.", "تغيير ذو معنى.")}</em>
                    </motion.h2>
                    <motion.p className="welcome-lead" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                      {t("Hi, I'm Morphe. I help turn ideas into real projects. What's on your mind?", "أهلاً، أنا مورفي. أساعد في تحويل الأفكار إلى مشاريع حقيقية. ماذا في بالك؟")}
                    </motion.p>
                    <div className="widget-prompts">
                      <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
                        {t("NOT SURE WHERE TO START?", "لا تعرف من أين تبدأ؟")}
                      </motion.span>
                      <div className="prompts-wrap">
                        <div className={`prompts-fade start${promptsAtStart ? " hidden" : ""}`} aria-hidden="true" />
                        <div
                          className="prompts-scroll"
                          role="list"
                          aria-label={t("Conversation starters", "بدايات المحادثة")}
                          ref={promptsScrollRef}
                          onScroll={updatePromptEdges}
                        >
                          {promptCategories.map((item, index) => {
                            const Icon = promptIcons[item.category as keyof typeof promptIcons];
                            return (
                              <motion.button
                                key={item.category}
                                className="prompt-btn"
                                onClick={() => handleSend(t(item.prompt.en, item.prompt.ar))}
                                disabled={phase !== "idle"}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.18 + index * 0.06 }}
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.98 }}
                                role="listitem"
                              >
                                <span className="prompt-icon"><Icon size={14} /></span>
                                <span>
                                  <strong>{t(item.label.en, item.label.ar)}</strong>
                                  <small>{t(item.description.en, item.description.ar)}</small>
                                </span>
                              </motion.button>
                            );
                          })}
                        </div>
                        <div className={`prompts-fade end${promptsAtEnd ? " hidden" : ""}`} aria-hidden="true" />
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="widget-messages">
                    <AnimatePresence initial={false}>
                      {messages.map((message, index) => {
                        const isStreamingMorphe =
                          phase === "streaming" && index === messages.length - 1 && message.role === "morphe";
                        const showMeta =
                          message.role === "user" ||
                          Boolean(message.content) ||
                          Boolean(message.links?.length) ||
                          isStreamingMorphe;

                        return (
                          <motion.article
                            key={message.id}
                            className={`widget-message ${message.role}`}
                            layout
                            initial={{ opacity: 0, y: 14, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.985 }}
                            transition={{ type: "spring", stiffness: 280, damping: 26 }}
                          >
                            {showMeta && (
                              <div className="widget-message-meta">
                                <span className="widget-message-label">
                                  {message.role === "user" ? t("YOU", "أنت") : t("MORPHE", "مورفي")}
                                  {message.role === "morphe" && message.searchUsed ? (
                                    <span className="kb-badge">{t("Knowledge", "معرفة")}</span>
                                  ) : null}
                                </span>
                                {message.timestamp ? (
                                  <time className="widget-time" dateTime={message.timestamp}>
                                    {formatTime(message.timestamp)}
                                  </time>
                                ) : null}
                              </div>
                            )}
                            <div className="widget-message-body">
                              {(message.content || isStreamingMorphe) && (
                                <div className="widget-message-content" dir="auto">
                                  {renderMessageContent(message.content, message.role)}
                                  {isStreamingMorphe && (
                                    <span className="widget-thinking">
                                      {message.content
                                        ? <span className="caret" aria-hidden="true" />
                                        : <span className="dots" aria-hidden="true"><i /><i /><i /></span>}
                                    </span>
                                  )}
                                </div>
                              )}
                              {message.role === "morphe" && message.links && message.links.length > 0 && (
                                <div className="widget-message-links">{renderLinks(message.links)}</div>
                              )}
                              {message.role === "morphe" && message.content && !isStreamingMorphe && (
                                <div className="widget-actions">
                                  <button className="widget-copy" onClick={() => copyMessage(message.content, message.id)}>
                                    {copied === message.id ? <Check size={13} /> : <Copy size={13} />}
                                    {copied === message.id ? t("Copied", "تم النسخ") : t("Copy", "نسخ")}
                                  </button>
                                </div>
                              )}
                            </div>
                          </motion.article>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </AnimatePresence>

              {error && (
                <motion.div className="widget-error" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
                  <span>{error}</span>
                  {lastFailedInput && phase === "idle" && (
                    <button
                      type="button"
                      className="error-retry"
                      onClick={() => handleSend(lastFailedInput)}
                    >
                      {t("Retry", "إعادة المحاولة")}
                    </button>
                  )}
                </motion.div>
              )}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <form className="widget-composer" onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
              <label className="sr-only" htmlFor="widget-message">{t("Your message", "رسالتك")}</label>
              <div className="composer-row">
                <div className="composer-tools-left">
                  <button
                    type="button"
                    className={`composer-tool${useKnowledge ? " active" : ""}`}
                    title={useKnowledge ? t("Teramorph knowledge ON — click to disable", "معرفة تيرامورف مفعلة — اضغط لإيقاف") : t("Teramorph knowledge OFF — click to enable", "معرفة تيرامورف معطلة — اضغط لتفعيل")}
                    onClick={() => setUseKnowledge((v) => !v)}
                    disabled={phase !== "idle"}
                    aria-pressed={useKnowledge}
                  >
                    <Sparkles size={16} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className={`composer-tool${isListening ? " active" : ""}`}
                    title={isListening ? t("Stop dictation", "إيقاف الإملاء") : t("Dictate a message", "إملاء رسالة")}
                    onClick={toggleListening}
                    disabled={phase !== "idle" || !speechSupported}
                    aria-pressed={isListening}
                  >
                    {isListening ? <MicOff size={16} strokeWidth={1.8} /> : <Mic size={16} strokeWidth={1.8} />}
                  </button>
                </div>
                <textarea
                  id="widget-message"
                  ref={textareaRef}
                  rows={2}
                  maxLength={MAX_MESSAGE}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={phase !== "idle"}
                  placeholder={t("What's on your mind?", "ماذا في بالك؟")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      if (phase === "idle") handleSend();
                    }
                  }}
                />
                <div className="composer-tools-right">
                  {phase === "streaming" ? (
                    <button type="button" className="send-btn stop" aria-label={t("Stop response", "إيقاف الرد")} onClick={cancelStream}>
                      <Square size={15} fill="currentColor" />
                    </button>
                  ) : (
                    <button className="send-btn" aria-label={t("Send message", "إرسال الرسالة")} disabled={!input.trim() || phase !== "idle"}>
                      <ArrowUp size={19} />
                    </button>
                  )}
                </div>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}