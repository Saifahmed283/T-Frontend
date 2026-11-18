/**
 * MorpheWidget vNext - TerraMorph's advanced AI intake companion
 * - Living constellation canvas + expressive avatar states
 * - Streaming/typewriter replies with timestamps and structured rendering
 * - Live intake brief, suggestion chips, and knowledge citations/provenance
 * - Multimodal: voice dictation (STT), voice playback (TTS), file/image attachments
 * - Command palette, rich export, accessibility and reduced-motion awareness
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  X,
  Lightbulb,
  MoveUpRight,
  Compass,
  Network,
  Paperclip,
  Volume2,
  VolumeX,
  Terminal,
  FileText,
  Image as ImageIcon,
  Trash2,
  ChevronDown,
  Quote,
  AudioLines,
  FileDown,
  FileType2,
} from "lucide-react";
import { KnowledgeIcon } from "./KnowledgeIcon";
import { api } from "@/lib/api";
import type { MorpheChatAttachment, MorpheChatResponse } from "@/lib/api";
import { chatOpenStore } from "@/lib/chatOpen";
import { AvatarOrb } from "./AvatarOrb";
import { MorpheIntro, VOICE_PROFILES, DEFAULT_VOICE_ID, normalizeVoiceId, getProfilesForLanguage, type VoiceProfileId } from "./MorpheIntro";
import { RichContent } from "./richText";
import { buildConversationMarkdown, downloadBlob, signatureLine } from "./transcript";
import type { Lang } from "@/pages/site/types";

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
interface SpeechRecognitionEvent extends Event { resultIndex: number; results: SpeechRecognitionResultList; }
interface SpeechRecognitionErrorEvent extends Event { error: string; message: string; }
interface SpeechRecognitionResultList { length: number; item(index: number): SpeechRecognitionResult; [index: number]: SpeechRecognitionResult; }
interface SpeechRecognitionResult { length: number; item(index: number): SpeechRecognitionAlternative; [index: number]: SpeechRecognitionAlternative; isFinal: boolean; }
interface SpeechRecognitionAlternative { transcript: string; confidence: number; }

type ChatMessage = {
  id: string;
  role: "morphe" | "user";
  content: string;
  links?: Array<{ id: string; url: string; label: string }>;
  timestamp?: string;
  searchUsed?: boolean;
  citations?: Array<{ id: string; title: string; url?: string }>;
  suggestions?: string[];
  attachments?: Array<{ name: string; type?: string }>;
};

type Phase = "idle" | "thinking" | "streaming";
type AttachmentItem = MorpheChatAttachment & { id: string; kind: "image" | "file" };

const SESSION_KEY = "morphe_v5_session_id";
const PROFILE_KEY = "morphe_profile_v1";
const INTRO_PENDING_KEY = "morphe_intro_pending";
const TRANSCRIPT_KEY = "morphe_transcript_v1";
const PROFILE_COOKIE_DAYS = 365;
const MAX_MESSAGE = 4000;

/* ------------------------------------------------------- profile persistence */
type StoredProfile = { name: string; voice: VoiceProfileId };

const readCookie = (key: string): string | null => {
  if (typeof document === "undefined") return null;
  try {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
};

const writeCookie = (key: string, value: string, days: number) => {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${key}=${encodeURIComponent(value)}; path=/; max-age=${days * 86400}; SameSite=Lax`;
  } catch { /* storage blocked */ }
};

const removeCookie = (key: string) => {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${key}=; path=/; max-age=0; SameSite=Lax`;
  } catch { /* storage blocked */ }
};

const parseStoredProfile = (raw: string | null): StoredProfile | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredProfile> | null;
    if (!parsed || typeof parsed !== "object") return null;
    const name = typeof parsed.name === "string" ? parsed.name.slice(0, 60) : "";
    const voice = normalizeVoiceId(parsed.voice);
    if (!name && !parsed.voice) return null;
    return { name, voice };
  } catch {
    return null;
  }
};

/** Look for the visitor's profile in browser storage, session storage, then cookies. */
const loadStoredProfile = (): StoredProfile | null => {
  const readers: Array<() => string | null> = [
    () => localStorage.getItem(PROFILE_KEY),
    () => sessionStorage.getItem(PROFILE_KEY),
    () => readCookie(PROFILE_KEY),
  ];
  for (const read of readers) {
    try {
      const profile = parseStoredProfile(read());
      if (profile) return profile;
    } catch { /* storage blocked */ }
  }
  return null;
};

/** Keep the profile in every store so a refresh, new tab or cleared storage still has a name. */
const persistStoredProfile = (profile: StoredProfile) => {
  const raw = JSON.stringify(profile);
  try { localStorage.setItem(PROFILE_KEY, raw); } catch { /* noop */ }
  try { sessionStorage.setItem(PROFILE_KEY, raw); } catch { /* noop */ }
  writeCookie(PROFILE_KEY, raw, PROFILE_COOKIE_DAYS);
};

const isIntroPending = () => {
  try { if (localStorage.getItem(INTRO_PENDING_KEY) === "1") return true; } catch { /* noop */ }
  try { if (sessionStorage.getItem(INTRO_PENDING_KEY) === "1") return true; } catch { /* noop */ }
  return readCookie(INTRO_PENDING_KEY) === "1";
};

/** Marks the wizard as requested so it survives a refresh until it is finished or skipped. */
const setIntroPending = (pending: boolean) => {
  if (pending) {
    try { localStorage.setItem(INTRO_PENDING_KEY, "1"); } catch { /* noop */ }
    try { sessionStorage.setItem(INTRO_PENDING_KEY, "1"); } catch { /* noop */ }
    writeCookie(INTRO_PENDING_KEY, "1", PROFILE_COOKIE_DAYS);
    return;
  }
  try { localStorage.removeItem(INTRO_PENDING_KEY); } catch { /* noop */ }
  try { sessionStorage.removeItem(INTRO_PENDING_KEY); } catch { /* noop */ }
  removeCookie(INTRO_PENDING_KEY);
};

/* ---------------------------------------------------------------- voice QA */
/** Modern/neural engines sound human; legacy SAPI voices sound like a machine. */
const NATURAL_VOICE = /(natural|neural|enhanced|premium)/i;
const ONLINE_VOICE = /(online|google|siri)/i;
const ROBOTIC_VOICE = /(desktop|espeak|e-speak|compact|novelty|albert|zarvox|trinoids|bells|bubbles|whisper|cellos|boing|jester|organ|superstar|wobble|deranged|hysterical|bahh|good news|bad news)/i;

// English voice gender detection
const FEMALE_VOICE_EN = /(female|aria|jenny|sonia|libby|natasha|hollie|maisie|emma|olivia|ava|samantha|serena|karen|moira|tessa|victoria|zoe|susan|hazel|heera|swara|kalpana|victoria|google us english|libby|hazel|maisie|kate|serena|natasha|clara|catherine|nicole|neerja|heera|swara|kalpana|priya|aditi|leah|zoe|tarryn)/i;
const MALE_VOICE_EN = /(\bmale\b|guy|ryan|davis|tony|jason|brandon|christopher|eric|andrew|brian|arthur|daniel|alex|fred|george|oliver|thomas|david|mark|rishi|omar|prabhat|ravi|arjun|karan|rahul|william|james|darren|jack|liam|luke|johan|naayf|shakir|hamza|hamed|tarik|onyx|echo|guy|davis|brandon|christopher|eric)/i;

// Arabic voice gender detection - female voices
const FEMALE_VOICE_AR = /(hoda|laila|amina|zeina|mariam|hala|zariyah|nada|reem|salma|layla|nour|yara|noura|shamma|fatima|khadija|sanaa|zahra|meriem)/i;
// Arabic voice gender detection - male voices
const MALE_VOICE_AR = /(naayf|shakir|hamza|hamed|tarik|omar|khalid|fahad|khaled|ahmed|hassan|mohamed|tarek|karim|rashid|sultan|khalifa|mohammed|youssef|mehdi|yacine|hichem)/i;

type VoiceProfile = (typeof VOICE_PROFILES)[number];

/** Rank a system voice: naturalness first, then gender fit, locale and per-profile taste. */
const scoreVoice = (voice: SpeechSynthesisVoice, profile: VoiceProfile, ar: boolean) => {
  const name = voice.name || "";
  const lang = (voice.lang || "").replace("_", "-").toLowerCase();
  const isArabic = lang.startsWith("ar");
  const targetLang = isArabic ? "ar" : "en";
  if (!lang.startsWith(targetLang)) return -1e6;

  let score = 0;
  if (NATURAL_VOICE.test(name)) score += 120;
  if (ONLINE_VOICE.test(name)) score += 70;
  if (ROBOTIC_VOICE.test(name)) score -= 240;

  const preferMale = profile.prefer === "male";
  const isArabicLang = isArabic;

  if (isArabicLang) {
    if (preferMale) {
      if (MALE_VOICE_AR.test(name)) score += 32;
      if (FEMALE_VOICE_AR.test(name)) score -= 24;
    } else {
      if (FEMALE_VOICE_AR.test(name)) score += 32;
      if (MALE_VOICE_AR.test(name)) score -= 24;
    }
  } else {
    if (preferMale) {
      if (MALE_VOICE_EN.test(name)) score += 32;
      if (FEMALE_VOICE_EN.test(name)) score -= 24;
    } else {
      if (FEMALE_VOICE_EN.test(name)) score += 32;
      if (MALE_VOICE_EN.test(name)) score -= 24;
    }
  }

  const lower = name.toLowerCase();
  if (profile.preferred.some((token) => lower.includes(token))) score += 26;

  // Match the chosen accent's locale FIRST - this is critical for distinct accents
  const target = profile.locale;
  if (lang === target) score += 100; // Strongly prefer exact locale match
  else if (isArabicLang) score += 10;
  else if (lang.startsWith("en-")) score += 15;

  // Network voices are almost always the newer neural ones.
  if (!voice.localService) score += 12;
  if (voice.default) score += 4;
  return score;
};

/** Strip markdown and URLs so the voice reads words, not symbols. */
const toSpeakable = (text: string) =>
  text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "link")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "")
    .replace(/[*_#>~^|=]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Short sentence-sized utterances keep prosody natural on every engine. */
const toSpeechChunks = (text: string, max = 200): string[] => {
  if (text.length <= max) return [text];
  const sentences = text.match(/[^.!?؟]+[.!?؟]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let buffer = "";
  const flush = () => { if (buffer.trim()) chunks.push(buffer.trim()); buffer = ""; };

  for (const sentence of sentences) {
    const next = sentence.trim();
    if (!next) continue;
    if (!buffer) buffer = next;
    else if (buffer.length + 1 + next.length <= max) buffer = `${buffer} ${next}`;
    else { flush(); buffer = next; }

    while (buffer.length > max) {
      const cut = buffer.lastIndexOf(" ", max);
      const at = cut > max * 0.5 ? cut : max;
      chunks.push(buffer.slice(0, at).trim());
      buffer = buffer.slice(at).trim();
    }
  }
  flush();
  return chunks.length ? chunks : [text];
};

const promptCategories = [
  { category: "strategy", label: { en: "Strategy", ar: "الاستراتيجية" }, description: { en: "Shape your idea into a fundable case", ar: "حوّل فكرتك إلى حالة قابلة للتمويل" }, prompt: { en: "Help me shape my idea into a structured, fundable case", ar: "ساعدني في تشكيل فكرتي إلى حالة منظمة وقابلة للتمويل" } },
  { category: "partnerships", label: { en: "Partnerships", ar: "الشراكات" }, description: { en: "Explore how to work with TerraMorph", ar: "استكشف كيف تعمل مع تيرامورف" }, prompt: { en: "What partnership models does TerraMorph offer?", ar: "ما نماذج الشراكة التي تقدمها تيرامورف؟" } },
  { category: "approach", label: { en: "Approach", ar: "المنهجية" }, description: { en: "Understand the LDIA delivery architecture", ar: "افهم هندسة LDIA للتسليم" }, prompt: { en: "Explain the LDIA architecture — Locate, Design, Implement, Assure", ar: "اشرح هندسة LDIA — تحديد، تصميم، تنفيذ، تأكيد" } },
  { category: "network", label: { en: "Network", ar: "الشبكة" }, description: { en: "Connect with experts and associates", ar: "تواصل مع الخبراء والشركاء" }, prompt: { en: "How does the expert network work?", ar: "كيف تعمل شبكة الخبراء؟" } },
];
const promptIcons = { strategy: Lightbulb, partnerships: MoveUpRight, approach: Compass, network: Network } as const;

export default function MorpheWidget({ lang = "en" }: { lang?: Lang }) {
  const ar = lang !== "en";
  const dir = ar ? "rtl" : "ltr";
  const t = useCallback((en: string, arText: string) => (ar ? arText : en), [ar]);
  const formatTime = useCallback((iso?: string) => {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(ar ? "ar" : "en", { hour: "numeric", minute: "2-digit" }).format(date);
  }, [ar]);

  const [open, setOpen] = useState(false);

  // Publish chat visibility so the homepage section rail can hide while open.
  useEffect(() => {
    chatOpenStore.set(open);
    return () => chatOpenStore.set(false);
  }, [open]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [useKnowledge, setUseKnowledge] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [commandOpen, setCommandOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(74);

  // Onboarding: intro -> name -> voice -> chat
  const [onboarded, setOnboarded] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [introStep, setIntroStep] = useState(0);
  const [userName, setUserName] = useState("");
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfileId>(DEFAULT_VOICE_ID);
  const [previewing, setPreviewing] = useState<VoiceProfileId | null>(null);
  const [naturalVoices, setNaturalVoices] = useState<boolean | null>(null);
  const [micMenuOpen, setMicMenuOpen] = useState(false);
  const [liveActive, setLiveActive] = useState(false);
  const [liveInterim, setLiveInterim] = useState("");

  const [launcherExpanded, setLauncherExpanded] = useState(false);
  const [launcherVisible, setLauncherVisible] = useState(false);
  const [launcherHiding, setLauncherHiding] = useState(false);
  const [currentBubble, setCurrentBubble] = useState(0);
  const [showBubbles, setShowBubbles] = useState(true);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mouseNearRef = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLDivElement>(null);
  const launcherWrapperRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const launcherButtonRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const promptsScrollRef = useRef<HTMLDivElement>(null);
  const typewriterRef = useRef<{ cancel: (() => void) | null }>({ cancel: null });
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const speechSeqRef = useRef(0);
  const voiceModeRef = useRef<"dictation" | "live" | null>(null);
  const liveActiveRef = useRef(false);
  const liveBusyRef = useRef(false);
  const liveSendRef = useRef<((text: string) => void) | null>(null);
  const liveRestartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [promptsAtStart, setPromptsAtStart] = useState(true);
  const [promptsAtEnd, setPromptsAtEnd] = useState(false);
  const [thinkingIndex, setThinkingIndex] = useState(0);

  const thinkingPhrases = useMemo(
    () => ar
      ? ["أقرأ ما بين السطور…", "أربط هذا بهندسة LDIA…", "أصوغ الخطوة التالية…", "أراجع ما نعرفه بالفعل…"]
      : ["Reading between the lines…", "Connecting this to LDIA…", "Shaping the next step…", "Checking what we already know…"],
    [ar]
  );

  useEffect(() => { setTtsSupported(typeof window !== "undefined" && "speechSynthesis" in window); }, []);

  // Rotate a short status line while Morphe works, so waiting feels intentional rather than slow.
  useEffect(() => {
    if (phase === "idle") { setThinkingIndex(0); return; }
    const timer = setInterval(() => setThinkingIndex((index) => (index + 1) % thinkingPhrases.length), 2400);
    return () => clearInterval(timer);
  }, [phase, thinkingPhrases.length]);

  // Restore the visitor's saved profile (name + chosen voice) and warm up voices.
  useEffect(() => {
    const stored = loadStoredProfile();
    if (stored) {
      if (stored.name) setUserName(stored.name);
      setVoiceProfile(stored.voice);
      setOnboarded(true);
    }

    // If the wizard was explicitly requested (/intro, clear, start over) it resumes after a refresh.
    if (isIntroPending()) {
      setShowIntro(true);
      setIntroStep(0);
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const warm = () => { voicesRef.current = window.speechSynthesis.getVoices(); };
      warm();
      window.speechSynthesis.addEventListener?.("voiceschanged", warm);
      return () => window.speechSynthesis.removeEventListener?.("voiceschanged", warm);
    }
  }, []);

  // Ensure voiceProfile matches current language (ar/en)
  useEffect(() => {
    const profiles = getProfilesForLanguage(ar ? "ar" : "en");
    const currentProfile = profiles.find((p) => p.id === voiceProfile);
    if (!currentProfile && profiles.length > 0) {
      // Switch to first profile for current language (female by default)
      const defaultProfile = profiles.find((p) => p.gender === "female") ?? profiles[0];
      setVoiceProfile(defaultProfile.id);
    }
  }, [ar, voiceProfile]);

  // First visit (no saved profile, no messages): run the intro before chatting.
  useEffect(() => {
    if (!open) return;
    if (isIntroPending()) {
      setShowIntro(true);
      setIntroStep(0);
      return;
    }
    if (!onboarded && messages.length === 0) setShowIntro(true);
  }, [open, onboarded, messages.length]);

  // Detect whether this browser offers modern (neural) voices at all.
  useEffect(() => {
    if (!ttsSupported) return;
    const evaluate = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      voicesRef.current = voices;
      const pool = voices.filter((v) => v.lang?.toLowerCase().startsWith(ar ? "ar" : "en"));
      const list = pool.length ? pool : voices;
      setNaturalVoices(list.some((v) => NATURAL_VOICE.test(v.name) || ONLINE_VOICE.test(v.name) || /siri/i.test(v.name) || !v.localService));
      
      // Debug: log available voices for current language
      if (ar) {
        const arVoices = voices.filter((v) => v.lang?.toLowerCase().startsWith("ar"));
        console.log(`[Morphe TTS] Arabic voices available: ${arVoices.length}`, arVoices.map(v => `${v.name} (${v.lang})`));
        if (arVoices.length === 0) {
          console.warn("[Morphe TTS] No Arabic voices installed in browser. Arabic TTS will not work properly.");
        }
      }
    };
    evaluate();
    window.speechSynthesis.addEventListener?.("voiceschanged", evaluate);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", evaluate);
  }, [ttsSupported, ar]);

  // Ensure recognition language matches current UI language (including Arabic variants)
  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = ar ? "ar-SA" : "en-US";
    }
  }, [ar]);

  useEffect(() => {
    if (typeof window !== "undefined" && "webkitSpeechRecognition" in window) {
      const SR = (window as any).webkitSpeechRecognition;
      const recognition = new SR();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = ar ? "ar-SA" : "en-US";

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        // Live conversation: send each finished thought, keep listening after Morphe replies.
        if (voiceModeRef.current === "live") {
          let interim = "";
          let finalText = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            const transcript = result[0]?.transcript ?? "";
            if (result.isFinal) finalText += transcript;
            else interim += transcript;
          }
          const pending = (finalText || interim).trim();
          if (pending) setLiveInterim(pending);
          if (finalText.trim()) {
            liveBusyRef.current = true;
            setLiveInterim("");
            setIsListening(false);
            try { recognition.stop(); } catch { /* noop */ }
            liveSendRef.current?.(finalText.trim());
          }
          return;
        }

        // Dictation: draft the message in the composer so it can be edited first.
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
        setInput(transcript);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        if (event.error === "no-speech" || event.error === "aborted") return;
        setIsListening(false);
        if (voiceModeRef.current === "live") {
          liveActiveRef.current = false;
          voiceModeRef.current = null;
          setLiveActive(false);
          setLiveInterim("");
          setError(t("Live voice paused. Tap the mic to start again.", "توقف الصوت المباشر مؤقتًا. اضغط على الميكروفون للبدء مجددًا."));
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (voiceModeRef.current === "live" && liveActiveRef.current && !liveBusyRef.current) {
          if (liveRestartTimerRef.current) clearTimeout(liveRestartTimerRef.current);
          liveRestartTimerRef.current = setTimeout(() => {
            if (liveActiveRef.current && voiceModeRef.current === "live" && !liveBusyRef.current) {
              try { recognition.start(); setIsListening(true); } catch { /* already running */ }
            }
          }, 420);
        }
      };

      recognitionRef.current = recognition;
      setSpeechSupported(true);
      return () => {
        voiceModeRef.current = null;
        liveActiveRef.current = false;
        liveBusyRef.current = false;
        if (liveRestartTimerRef.current) clearTimeout(liveRestartTimerRef.current);
        try { recognition.abort(); } catch { /* noop */ }
        recognitionRef.current = null;
      };
    }
    setSpeechSupported(false);
    return undefined;
  }, [ar, t]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    onResize();
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Restore the session and the conversation so a refresh keeps both the chat and the visitor's name.
  useEffect(() => {
    try { const stored = sessionStorage.getItem(SESSION_KEY); if (stored) setSessionId(stored); } catch { /* noop */ }
    try {
      const raw = sessionStorage.getItem(TRANSCRIPT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const restored = parsed.filter((m): m is ChatMessage => {
            const candidate = m as ChatMessage | null;
            return !!candidate && typeof candidate === "object"
              && typeof candidate.id === "string"
              && typeof candidate.content === "string"
              && (candidate.role === "morphe" || candidate.role === "user");
          }).filter((m) => m.role === "user" || m.content.trim().length > 0 || Boolean(m.links?.length)).slice(-40);
          if (restored.length) setMessages(restored);
        }
      }
    } catch { /* noop */ }
  }, []);

  // Persist the conversation for this tab (debounced so streaming doesn't thrash storage).
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (messages.length) sessionStorage.setItem(TRANSCRIPT_KEY, JSON.stringify(messages.slice(-40)));
        else sessionStorage.removeItem(TRANSCRIPT_KEY);
      } catch { /* noop */ }
    }, 400);
    return () => clearTimeout(timer);
  }, [messages]);
  useEffect(() => { if (sessionId) { try { sessionStorage.setItem(SESSION_KEY, sessionId); } catch { /* noop */ } } }, [sessionId]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, phase, suggestions.length]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const scrollHeight = textarea.scrollHeight;
    const maxHeight = 160;
    textarea.style.height = Math.min(scrollHeight, maxHeight) + "px";
    textarea.style.overflowY = scrollHeight > maxHeight ? "auto" : "hidden";
  }, [input, phase]);

  const updatePromptEdges = useCallback(() => {
    const el = promptsScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setPromptsAtStart(el.scrollLeft <= 2);
    setPromptsAtEnd(maxScroll <= 2 || el.scrollLeft >= maxScroll - 2);
  }, []);

  useEffect(() => {
    if (messages.length) return;
    const el = promptsScrollRef.current;
    if (!el) return;
    updatePromptEdges();
    el.addEventListener("scroll", updatePromptEdges, { passive: true });
    window.addEventListener("resize", updatePromptEdges);
    return () => { el.removeEventListener("scroll", updatePromptEdges); window.removeEventListener("resize", updatePromptEdges); };
  }, [messages.length, updatePromptEdges, lang, open]);

  useEffect(() => () => {
    typewriterRef.current.cancel?.();
    recognitionRef.current?.abort();
    if (liveRestartTimerRef.current) clearTimeout(liveRestartTimerRef.current);
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
  }, []);

  // Show launcher after component mounts — Site.tsx only mounts MorpheWidget
  // after intro AND cookie consent are both finished.
  useEffect(() => {
    const timer = setTimeout(() => setLauncherVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!launcherVisible || open || launcherHiding) return;
    const pill = launcherButtonRef.current;
    pill?.classList.add("idle-float");
    const rotateBubble = () => {
      if (!launcherVisible || open || launcherHiding) return;
      setCurrentBubble((prev) => (prev + 1) % 4);
      bubbleTimerRef.current = setTimeout(rotateBubble, 4000);
    };
    bubbleTimerRef.current = setTimeout(rotateBubble, 2500);
    return () => { pill?.classList.remove("idle-float"); if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current); };
  }, [launcherVisible, open, launcherHiding]);

  useEffect(() => {
    if (!launcherVisible || open || messages.length > 0 || launcherExpanded) { if (hideTimerRef.current) clearTimeout(hideTimerRef.current); return; }
    hideTimerRef.current = setTimeout(() => { setLauncherHiding(true); setTimeout(() => { setLauncherVisible(false); setLauncherHiding(false); }, 450); }, 12000);
    return () => { if (hideTimerRef.current) clearTimeout(hideTimerRef.current); };
  }, [launcherVisible, open, messages.length, launcherExpanded]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (open) return;
      const target = launcherVisible ? launcherWrapperRef.current : launcherRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const d = Math.hypot(e.clientX - (rect.left + rect.width / 2), e.clientY - (rect.top + rect.height / 2));
      const wasNear = mouseNearRef.current;
      const isNear = d < 220;
      if (!launcherVisible && isNear && !wasNear) { mouseNearRef.current = true; setLauncherVisible(true); setLauncherHiding(false); }
      else if (!isNear && wasNear && d > 260) mouseNearRef.current = false;
      else if (launcherVisible && isNear && hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [launcherVisible, open]);

  useEffect(() => {
    if (!open) { setLauncherVisible(true); setLauncherHiding(false); setLauncherExpanded(false); setShowBubbles(true); }
    else if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
  }, [open]);

  const typewriter = useCallback((text: string, onChar: (ch: string) => void, onDone: () => void) => {
    let i = 0; let cancelled = false;
    // Reveal long replies faster: every reply finishes in roughly 2.4 seconds.
    const stepSize = Math.max(1, Math.ceil(text.length / 200));
    const step = () => {
      if (cancelled || i >= text.length) { if (!cancelled) onDone(); return; }
      onChar(text.slice(i, i + stepSize));
      i += stepSize;
      setTimeout(step, 12);
    };
    step();
    return () => { cancelled = true; };
  }, []);

  const stopSpeaking = useCallback(() => {
    speechSeqRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeakingId(null);
    setPreviewing(null);
  }, []);

  /** Best available system voice for a profile: neural/online first, legacy robotic voices last. */
  const pickVoice = useCallback((profileId: VoiceProfileId) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const live = window.speechSynthesis.getVoices();
    if (live.length) voicesRef.current = live;
    const voices = voicesRef.current;
    if (!voices.length) return null;
    const profiles = getProfilesForLanguage(ar ? "ar" : "en");
    const profile = profiles.find((p) => p.id === profileId) ?? profiles[0];
    const ranked = voices
      .map((voice) => ({ voice, score: scoreVoice(voice, profile, ar) }))
      .filter((entry) => entry.score > -1000)
      .sort((a, b) => b.score - a.score);
    
    // Debug: log which voice was selected for this profile
    if (ranked[0]) {
      console.log(`[Morphe TTS] Profile: ${profileId}, Selected voice: ${ranked[0].voice.name} (${ranked[0].voice.lang}), Score: ${ranked[0].score}, Profile rate/pitch: ${profile.rate}/${profile.pitch}`);
    }
    
    return ranked[0]?.voice ?? null;
  }, [ar]);

  /**
   * Speak in sentence-sized chunks with gentle rate/pitch using browser SpeechSynthesis.
   * Uses accent-specific rate/pitch and locale for distinct pronunciation per profile.
   */
  const queueSpeech = useCallback((text: string, profileId: VoiceProfileId, onDone: () => void) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) { onDone(); return; }
    const spoken = toSpeakable(text);
    if (!spoken) { onDone(); return; }

    const profiles = getProfilesForLanguage(ar ? "ar" : "en");
    const profile = profiles.find((p) => p.id === profileId) ?? profiles[0];
    
    // Debug: log TTS attempt
    console.log(`[Morphe TTS] Speaking with profile: ${profile.id} (${profile.locale}), lang: ${ar ? "ar" : "en"}, text length: ${spoken.length}`);
    
    const chunks = toSpeechChunks(spoken);
    const seq = ++speechSeqRef.current;

    window.speechSynthesis.cancel();
    chunks.forEach((chunk, index) => {
      const utter = new SpeechSynthesisUtterance(chunk);
      // CRITICAL: Use the profile's specific locale for proper accent/pronunciation
      utter.lang = profile.locale;
      
      // Pick best matching system voice for this locale + gender
      const voices = window.speechSynthesis.getVoices();
      const ranked = voices
        .map((voice) => ({ voice, score: scoreVoice(voice, profile, ar) }))
        .filter((entry) => entry.score > -1000)
        .sort((a, b) => b.score - a.score);
      
      if (ranked[0]) {
        utter.voice = ranked[0].voice;
        console.log(`[Morphe TTS] Selected voice: ${ranked[0].voice.name} (${ranked[0].voice.lang}), score: ${ranked[0].score}`);
      } else {
        console.warn(`[Morphe TTS] No matching voice found for locale ${profile.locale}, using default`);
      }
      
      // Apply the profile's distinct personality (rate/pitch)
      utter.rate = profile.rate;
      utter.pitch = profile.pitch;
      utter.volume = 1;
      if (index === chunks.length - 1) {
        utter.onend = () => { if (seq === speechSeqRef.current) onDone(); };
      }
      utter.onerror = (e) => { 
        console.error(`[Morphe TTS] Speech error:`, e); 
        if (seq === speechSeqRef.current) onDone(); 
      };
      window.speechSynthesis.speak(utter);
    });
    // Chrome can leave the queue paused right after cancel().
    window.speechSynthesis.resume();
  }, [ar]);

  const speakText = useCallback((id: string, text: string) => {
    if (!ttsSupported || !toSpeakable(text)) return;
    setPreviewing(null);
    setSpeakingId(id);
    queueSpeech(text, voiceProfile, () => setSpeakingId(null));
  }, [ttsSupported, voiceProfile, queueSpeech]);

  const previewVoice = useCallback((profileId: VoiceProfileId) => {
    if (!ttsSupported) return;
    if (previewing === profileId) { stopSpeaking(); return; }
    const name = userName.trim();
    const profiles = getProfilesForLanguage(ar ? "ar" : "en");
    const profile = profiles.find((p) => p.id === profileId) ?? profiles[0];
    const isFemale = profile.prefer === "female";
    const sample = ar
      ? isFemale
        ? name
          ? `مرحبًا ${name}، أنا مورفي، رفيقتك في الاستقبال.`
          : "مرحبًا، أنا مورفي، رفيقتك في الاستقبال."
        : name
          ? `مرحبًا ${name}، أنا مورفي، رفيقك في الاستقبال.`
          : "مرحبًا، أنا مورفي، رفيقك في الاستقبال."
      : name
        ? `Hi ${name}, I'm Morphe, your intake companion.`
        : "Hi, I'm Morphe, your intake companion.";
    setPreviewing(profileId);
    queueSpeech(sample, profileId, () => setPreviewing(null));
  }, [ttsSupported, previewing, userName, ar, queueSpeech, stopSpeaking]);

  const cancelStream = useCallback(() => {
    typewriterRef.current.cancel?.();
    typewriterRef.current.cancel = null;
    setPhase("idle");
  }, []);

  const stopVoiceCapture = useCallback(() => {
    if (liveRestartTimerRef.current) { clearTimeout(liveRestartTimerRef.current); liveRestartTimerRef.current = null; }
    try { recognitionRef.current?.abort(); } catch { /* noop */ }
    setIsListening(false);
    setLiveInterim("");
  }, []);

  /** Record a message: transcribe into the composer so it can be edited before sending. */
  const startDictation = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) { setError(t("Voice input not supported in this browser.", "الإدخال الصوتي غير مدعوم في هذا المتصفح.")); return; }
    setMicMenuOpen(false);
    if (isListening && voiceModeRef.current === "dictation") { stopVoiceCapture(); return; }
    voiceModeRef.current = "dictation";
    liveActiveRef.current = false;
    liveBusyRef.current = false;
    setLiveActive(false);
    setLiveInterim("");
    recognition.continuous = false;
    try { recognition.start(); setIsListening(true); setError(""); }
    catch { setIsListening(false); setError(t("Could not start voice input.", "تعذر بدء الإدخال الصوتي.")); }
  }, [isListening, stopVoiceCapture, t]);

  /** Live conversation: hands-free capture, auto-send, spoken replies, listen again. */
  const startLiveConversation = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) { setError(t("Voice input not supported in this browser.", "الإدخال الصوتي غير مدعوم في هذا المتصفح.")); return; }
    setMicMenuOpen(false);
    stopSpeaking();
    if (isListening) { try { recognition.abort(); } catch { /* noop */ } }
    voiceModeRef.current = "live";
    liveActiveRef.current = true;
    liveBusyRef.current = false;
    setLiveActive(true);
    setLiveInterim("");
    setError("");
    if (ttsSupported) setAutoSpeak(true);
    recognition.continuous = true;
    try { recognition.start(); setIsListening(true); }
    catch { /* onend / busy effect retries */ }
  }, [isListening, stopSpeaking, t, ttsSupported]);

  const stopLiveConversation = useCallback(() => {
    liveActiveRef.current = false;
    liveBusyRef.current = false;
    voiceModeRef.current = null;
    setLiveActive(false);
    setMicMenuOpen(false);
    if (liveRestartTimerRef.current) { clearTimeout(liveRestartTimerRef.current); liveRestartTimerRef.current = null; }
    try { recognitionRef.current?.abort(); } catch { /* noop */ }
    if (recognitionRef.current) recognitionRef.current.continuous = false;
    setIsListening(false);
    setLiveInterim("");
  }, []);

  // While Morphe thinks or speaks, pause live capture; resume when the turn is done.
  useEffect(() => {
    liveBusyRef.current = liveActive && (phase !== "idle" || Boolean(speakingId));
    if (!liveActive) return;
    const recognition = recognitionRef.current;
    if (!recognition) return;
    if (liveBusyRef.current) {
      try { recognition.stop(); } catch { /* noop */ }
      setIsListening(false);
      return;
    }
    const timer = setTimeout(() => {
      if (!liveActiveRef.current || liveBusyRef.current) return;
      try { recognition.start(); setIsListening(true); } catch { /* already running */ }
    }, 520);
    return () => clearTimeout(timer);
  }, [liveActive, phase, speakingId]);

  // Leaving the panel ends live conversation so the mic never stays hot in the background.
  useEffect(() => { if (!open) stopLiveConversation(); }, [open, stopLiveConversation]);

  // Dismiss the mic menu on an outside click or Escape.
  useEffect(() => {
    if (!micMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest(".composer-mic")) return;
      setMicMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setMicMenuOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [micMenuOpen]);

  // Dismiss the export menu on an outside click or Escape.
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest(".export-menu") || target?.closest("[data-export-toggle]")) return;
      setExportMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setExportMenuOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exportMenuOpen]);

  // Keep the export menu pinned just under the header, which grows on narrow screens.
  useEffect(() => {
    const el = headerRef.current;
    if (!el || !open) return;
    const measure = () => setHeaderHeight(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, ar]);

  const startOver = useCallback(() => {
    cancelStream(); stopSpeaking(); stopLiveConversation();
    setMessages([]); setSessionId(null); setError(""); setLastFailedInput(null); setInput("");
    setPhase("idle"); setConfirmClear(false); setUseKnowledge(true); setAttachments([]);
    setSuggestions([]); setCommandOpen(false); setPreviewing(null);
    setUserName(""); // Clear name so wizard starts fresh
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* noop */ }
    try { sessionStorage.removeItem(TRANSCRIPT_KEY); } catch { /* noop */ }
    // Starting over re-opens onboarding fresh — name is cleared, voice preference stays.
    setIntroPending(true);
    setIntroStep(0);
    setShowIntro(true);
  }, [cancelStream, stopSpeaking, stopLiveConversation]);

  const openIntro = useCallback(() => {
    cancelStream();
    stopSpeaking();
    stopLiveConversation();
    setPreviewing(null);
    setShowIntro(true);
    setIntroStep(0);
    setError("");
    setCommandOpen(false);
    setIntroPending(true);
  }, [cancelStream, stopSpeaking, stopLiveConversation]);

  const skipIntro = useCallback(() => {
    setOnboarded(true);
    setShowIntro(false);
    setIntroStep(0);
    setPreviewing(null);
    setIntroPending(false);
    persistStoredProfile({ name: userName.trim(), voice: voiceProfile });
  }, [userName, voiceProfile]);

  const finishIntro = useCallback(() => {
    const name = userName.trim();
    const fresh = messages.length === 0;
    setOnboarded(true);
    setShowIntro(false);
    setIntroStep(0);
    setPreviewing(null);
    setIntroPending(false);
    persistStoredProfile({ name, voice: voiceProfile });
    if (ttsSupported) {
      setAutoSpeak(true);
      window.speechSynthesis.cancel();
    }

    // Replaying the wizard only updates the profile; never wipe an existing conversation.
    if (!fresh) {
      setPhase("idle");
      return;
    }

    const profiles = getProfilesForLanguage(ar ? "ar" : "en");
    const profile = profiles.find((p) => p.id === voiceProfile) ?? profiles[0];
    const isFemale = profile.prefer === "female";

    const greeting = name
      ? t(
          `It's a pleasure to meet you, ${name}. I'm Morphe — I'll help turn what you're carrying into a clear, fundable next step. May I ask what brings you here today?`,
          isFemale
            ? `سعيد بلقائك، ${name}. أنا مورفي — سأساعدك في تحويل ما تحمله إلى خطوة تالية واضحة وقابلة للتمويل. هل تخبريني بما يجلبك اليوم؟`
            : `سعيد بلقائك، ${name}. أنا مورفي — سأساعدك في تحويل ما تحمله إلى خطوة تالية واضحة وقابلة للتمويل. هل تخبرني بما يجلبك اليوم؟`
        )
      : t(
          "It's a pleasure to meet you. I'm Morphe — I'll help turn what you're carrying into a clear, fundable next step. May I ask what brings you here today?",
          isFemale
            ? "سعيد بلقائك. أنا مورفي — سأساعدك في تحويل ما تحمله إلى خطوة تالية واضحة وقابلة للتمويل. هل تخبريني بما يجلبك اليوم؟"
            : "سعيد بلقائك. أنا مورفي — سأساعدك في تحويل ما تحمله إلى خطوة تالية واضحة وقابلة للتمويل. هل تخبرني بما يجلبك اليوم؟"
        );

    const id = crypto.randomUUID();
    setMessages([{ id, role: "morphe", content: greeting, timestamp: new Date().toISOString() }]);
    setSuggestions(ar
      ? ["لدي فكرة جديدة", "أريد الشراكة", "أخبرني عن LDIA", "أتصفح فقط"]
      : ["I have a new idea", "I want to partner", "Tell me about LDIA", "I'm just browsing"]);
    setPhase("idle");

    if (ttsSupported) window.setTimeout(() => speakText(id, greeting), 320);
  }, [userName, voiceProfile, ttsSupported, t, ar, speakText, messages.length]);

  const readAttachment = async (file: File): Promise<AttachmentItem> => {
    const base: AttachmentItem = { id: crypto.randomUUID(), name: file.name, type: file.type || undefined, size: file.size, kind: file.type.startsWith("image/") ? "image" : "file" };
    const textLike = file.type.startsWith("text/") || /\.(txt|md|json|csv|xml|ya?ml|js|ts|tsx|py)$/i.test(file.name);
    if (textLike && file.size <= 200_000) {
      const text = await file.text();
      return { ...base, text: text.slice(0, 6000) };
    }
    return base;
  };

  const onPickFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const picked = Array.from(files).slice(0, 5 - attachments.length);
    const mapped = await Promise.all(picked.map(readAttachment));
    setAttachments((prev) => [...prev, ...mapped].slice(0, 5));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const applyCommand = (cmd: string) => {
    const c = cmd.trim().toLocaleLowerCase();
    if (c === "/clear" || c === "/reset") { startOver(); return true; }
    if (c === "/export") { void downloadWordDocument(); return true; }
    if (c === "/knowledge") { setUseKnowledge((v) => !v); return true; }
    if (c === "/intro") { openIntro(); return true; }
    if (c === "/mute" || c === "/stop") { stopSpeaking(); return true; }
    if (c === "/tts") { setAutoSpeak((v) => !v); return true; }
    if (c === "/help") { setError(t("Commands: /clear /export /knowledge /intro /tts /mute", "الأوامر: /clear /export /knowledge /intro /tts /mute")); return true; }
    return false;
  };

  const handleSend = useCallback(async (value?: string) => {
    const raw = (value ?? input);
    const text = raw.trim();

    // Slash commands run immediately — even while Morphe is still replying.
    if (!value && text.startsWith("/") && applyCommand(text)) { setInput(""); setCommandOpen(false); return; }

    if ((!text && attachments.length === 0) || phase !== "idle") return;
    if (text.length > MAX_MESSAGE) return;

    if (liveActiveRef.current) {
      liveBusyRef.current = true;
      try { recognitionRef.current?.stop(); } catch { /* noop */ }
      setIsListening(false);
    } else if (isListening) {
      recognitionRef.current?.abort();
      setIsListening(false);
    }
    setInput(""); setError(""); setLastFailedInput(null); cancelStream(); stopSpeaking();

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text || (attachments.length ? t("Shared attachments", "تمت مشاركة مرفقات") : ""),
      timestamp: new Date().toISOString(),
      attachments: attachments.map((a) => ({ name: a.name, type: a.type })),
    };

    const sendAttachments: MorpheChatAttachment[] = attachments.map(({ name, type, size, text }) => ({ name, type, size, text }));
    setAttachments([]);

    const replyId = crypto.randomUUID();
    setMessages((prev) => [...prev, userMessage, { id: replyId, role: "morphe", content: "", timestamp: new Date().toISOString() }]);
    setPhase("thinking");

    // Determine voice gender from current profile
    const profiles = getProfilesForLanguage(ar ? "ar" : "en");
    const profile = profiles.find((p) => p.id === voiceProfile) ?? profiles[0];
    const voiceGender = profile.prefer;

    try {
      const res: MorpheChatResponse = await api.morpheChat(sessionId, userMessage.content, lang, useKnowledge, sendAttachments, voiceGender);
      if (res.session_id && res.session_id !== sessionId) setSessionId(res.session_id);
      setSuggestions(res.suggestions ?? []);
      setPhase("streaming");

      const fullReply = res.reply || t("I'm here. Could you tell me a bit more?", "أنا هنا. هل يمكنك إخباري بالمزيد؟");
      if (res.search_used || res.citations?.length) {
        setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, searchUsed: !!res.search_used, citations: res.citations } : m)));
      }
      const cancel = typewriter(fullReply, (ch) => {
        setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, content: m.content + ch } : m)));
      }, () => {
        setPhase("idle");
        setMessages((prev) => prev.map((m) => {
          if (m.id !== replyId) return m;
          // Render redirect links inside this same reply (below Copy/Speak/time),
          // never as a separate link-only message. Skip when citations already cover them.
          const links = res.links && res.links.length > 0 && !res.search_used && !res.citations?.length
            ? res.links
            : m.links;
          return { ...m, timestamp: m.timestamp || new Date().toISOString(), suggestions: res.suggestions, links };
        }));
        if (autoSpeak) speakText(replyId, fullReply);
      });
      typewriterRef.current.cancel = cancel;
    } catch {
      setError(t("Couldn't get a response. Please try again.", "تعذّر الحصول على رد. يرجى المحاولة مرة أخرى."));
      setLastFailedInput(userMessage.content);
      setMessages((prev) => prev.filter((m) => !(m.role === "morphe" && m.content === "" && !m.links?.length)));
      setPhase("idle");
    }
  }, [input, attachments, phase, sessionId, lang, useKnowledge, cancelStream, t, isListening, typewriter, autoSpeak, speakText, stopSpeaking]);

  // Always route finalized live speech through the latest handleSend closure.
  useEffect(() => {
    liveSendRef.current = (text) => { void handleSend(text); };
  }, [handleSend]);

  const exportMessages = useCallback(() => messages.map((m) => ({
    role: m.role,
    content: m.content,
    timestamp: m.timestamp,
    searchUsed: m.searchUsed,
    links: m.links?.map((l) => ({ label: l.label, url: l.url })),
    citations: m.citations?.map((c) => ({ title: c.title, url: c.url })),
  })), [messages]);

  const downloadConversation = useCallback(() => {
    const markdown = buildConversationMarkdown({
      messages: exportMessages(),
      lang: ar ? "ar" : "en",
      formatTime,
    });
    downloadBlob(new Blob([markdown], { type: "text/markdown;charset=utf-8" }), "morphe-conversation.md");
    setExportMenuOpen(false);
  }, [exportMessages, ar, formatTime]);

  const downloadWordDocument = useCallback(async () => {
    try {
      // Loaded on demand so the Word package never weighs down the first paint.
      const { buildConversationDocx } = await import("./docx-export");
      const blob = await buildConversationDocx({
        messages: exportMessages(),
        lang: ar ? "ar" : "en",
        formatTime,
      });
      downloadBlob(blob, "morphe-conversation.docx");
      setExportMenuOpen(false);
    } catch {
      setError(t("Couldn't build the Word document. Please try again.", "تعذّر إنشاء مستند وورد. يرجى المحاولة مرة أخرى."));
      setExportMenuOpen(false);
    }
  }, [exportMessages, ar, formatTime, t]);

  const copyMessage = useCallback(async (content: string, id: string, role: "morphe" | "user") => {
    const body = role === "morphe" ? `${content}\n\n${signatureLine(ar ? "ar" : "en")}` : content;
    try { await navigator.clipboard.writeText(body); setCopied(id); setTimeout(() => setCopied(null), 1600); }
    catch { setError(t("Copy unavailable. Select the text instead.", "النسخ غير متاح. يمكنك تحديد النص بدلاً من ذلك.")); }
  }, [t, ar]);

  const handleEditorKeyDown = useCallback((event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") { setCommandOpen(false); setExportMenuOpen(false); }
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (phase === "idle") handleSend();
    }
  }, [phase, handleSend]);

  const renderLinks = (links: Array<{ id: string; url: string; label: string }>) => (
    <div className="msg-citations">
      {links.map((link) => (
        <a key={link.id} href={link.url} target="_blank" rel="noreferrer" className="msg-citation">
          <Quote size={11} />{link.label}
        </a>
      ))}
    </div>
  );

  const commands = useMemo(() => [
    { cmd: "/clear", label: t("New conversation", "محادثة جديدة") },
    { cmd: "/export", label: t("Export as Word", "تصدير بصيغة وورد") },
    { cmd: "/knowledge", label: t("Toggle knowledge", "تبديل المعرفة") },
    { cmd: "/intro", label: t("Replay AI setup", "إعادة إعداد المساعد") },
    { cmd: "/tts", label: t("Toggle auto voice", "تبديل الصوت التلقائي") },
    { cmd: "/mute", label: t("Stop voice", "إيقاف الصوت") },
  ], [t]);

  const filteredCommands = commands.filter((c) => c.cmd.startsWith(input.toLocaleLowerCase()));

  return (
    <div dir={dir} style={{ fontFamily: ar ? "var(--font-arabic)" : "var(--font-sans)" }}>
      <style>{`
        .widget-launcher { position: fixed; bottom: 24px; inset-inline-end: 24px; z-index: 1100; }
        .launcher-pill { display:flex; align-items:center; gap:6px; padding-block:10px; padding-inline-start:14px; padding-inline-end:16px; background:transparent; border:none; border-radius:32px; color:#C9A227; cursor:pointer; box-shadow:none; transition:transform .4s cubic-bezier(.34,1.56,.64,1),color .3s ease; }
        .launcher-pill:hover { transform:translateY(-2px); color:#E4C57E; }
        .launcher-pill.expanded { background:transparent; border:none; padding-inline-end:20px; color:#C9A227; }
        .launcher-pill.is-close { background:transparent; border:none; color:#C9A227; padding-block:10px; padding-inline-start:12px; padding-inline-end:20px; box-shadow:0 12px 38px rgba(15,28,46,0.45),0 4px 14px rgba(15,28,46,0.25); }
        .launcher-pill.is-close:hover { box-shadow:0 16px 46px rgba(201,162,39,.55),0 0 0 5px rgba(201,162,39,.22); transform:translateY(-3px) rotate(-1.5deg); }
        .launcher-close-icon { display:inline-flex; align-items:center; justify-content:center; width:32px; height:32px; border-radius:50%; background:#C9A227; color:#0F1C2E; flex-shrink:0; box-shadow:0 4px 12px rgba(201,162,39,.35); }
        .launcher-pill.is-close .launcher-title { font-weight:700; }
        .launcher-pill.is-close .launcher-subtitle { opacity:.75; }
        .launcher-text { display:flex; flex-direction:column; align-items:flex-start; line-height:1.2; white-space:nowrap; overflow:hidden; max-width:0; opacity:0; transition:max-width .4s cubic-bezier(.34,1.56,.64,1),opacity .3s ease; }
        .launcher-pill.expanded .launcher-text { max-width:180px; opacity:1; }
        .launcher-title { font-family:'Cormorant Garamond', Georgia, serif; font-weight:600; font-size:15px; }
        .launcher-subtitle { font-size:11px; opacity:.7; }
        .launcher-arrow { flex-shrink:0; margin-inline-start:4px; transition:transform .3s cubic-bezier(.34,1.56,.64,1); }
        .launcher-pill.expanded .launcher-arrow { transform:rotate(-90deg); }
        .launcher-bubbles { position:absolute; bottom:72px; inset-inline-end:8px; display:flex; flex-direction:column; gap:6px; pointer-events:none; z-index:1101; }
        .launcher-bubble { padding:8px 14px; background:#FFF; border:1px solid #D8D4C4; border-radius:16px; font-size:12px; color:#1A1A1A; box-shadow:0 8px 24px rgba(15,28,46,0.15); white-space:nowrap; }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        .launcher-pill.idle-float { animation: float 3s ease-in-out infinite; }
        .launcher-pill.hiding { animation: hideRight .5s cubic-bezier(.4,0,1,1) forwards; }
        @keyframes hideRight { 0%{transform:translateX(0);opacity:1} 100%{transform:translateX(calc(100% + 40px));opacity:0} }
        @keyframes hideLeft { 0%{transform:translateX(0);opacity:1} 100%{transform:translateX(calc(-100% - 40px));opacity:0} }

        .widget-panel { position:fixed; bottom:96px; inset-inline-end:20px; width:400px; max-width:calc(100vw - 40px); height:65vh; max-height:calc(100vh - 120px); background:linear-gradient(160deg,#FBF9F0,#FFFFFF); border:1px solid #D8D4C4; border-radius:28px; box-shadow:0 40px 120px rgba(15,28,46,.45),0 0 0 1px rgba(201,162,39,.08); display:flex; flex-direction:column; overflow:hidden; backdrop-filter:blur(20px); z-index:1100; transform-origin:100% 100%; }
        @media (max-width:767px){ .widget-panel{ bottom:74px; inset-inline-start:12px; inset-inline-end:12px; width:auto; max-width:calc(100vw - 24px); height:calc(100dvh - 92px); max-height:calc(100dvh - 92px); border-radius:18px; } .widget-launcher{ bottom:8px; inset-inline-end:14px; } }
        .widget-header { position:relative; background:linear-gradient(135deg,#0F1C2E,#16263F); color:#FBF9F0; padding:14px 18px; display:flex; align-items:center; gap:12px; border-bottom:none; flex-shrink:0; overflow:hidden; }
        .widget-title { display:flex; flex-direction:column; line-height:1.1; position:relative; z-index:1; }
        .widget-title strong { font-family:'Cormorant Garamond', Georgia, serif; font-weight:600; font-size:18px; }
        .widget-title small { font-size:10.5px; opacity:.75; margin-top:2px; }
        .widget-tools { display:flex; gap:6px; margin-inline-start:auto; flex-shrink:0; position:relative; z-index:1; }
        .widget-tool { background:#FFF; border:1px solid #D8D4C4; border-radius:10px; width:34px; height:34px; display:flex; align-items:center; justify-content:center; cursor:pointer; color:#0F1C2E; transition:all .2s; }
        .widget-tool:hover:not(:disabled){ background:#F3F0E6; border-color:#C9A227; color:#C9A227; }
        .widget-tool.active{ background:rgba(201,162,39,.2); border-color:#C9A227; color:#E4C57E; }
        .widget-tool:disabled{ opacity:.4; cursor:not-allowed; }
        .export-menu { position:absolute; top:78px; inset-inline-end:12px; z-index:30; width:min(320px, calc(100% - 24px)); display:flex; flex-direction:column; gap:4px; padding:6px; background:#FFF; border:1px solid #D8D4C4; border-radius:14px; box-shadow:0 16px 40px rgba(15,28,46,.16); }
        .export-option { display:flex; align-items:center; gap:10px; width:100%; padding:9px 10px; border:none; background:transparent; border-radius:10px; cursor:pointer; text-align:start; font-family:inherit; color:#0F1C2E; }
        .export-option:hover { background:#F7F4EA; }
        .export-option:focus-visible { outline:2px solid #C9A227; outline-offset:1px; }
        .export-option > svg { margin-inline-start:auto; color:#9CA3AF; flex:0 0 auto; }
        .export-icon { flex:0 0 auto; width:32px; height:32px; border-radius:9px; background:#F3F0E6; color:#8a6a12; display:inline-flex; align-items:center; justify-content:center; }
        .export-icon.word { background:rgba(15,28,46,.08); color:#0F1C2E; }
        .export-copy { display:flex; flex-direction:column; gap:1px; min-width:0; }
        .export-copy strong { font-size:12.5px; font-weight:700; }
        .export-copy small { font-size:11px; color:#6B7280; line-height:1.3; }
        .clear-confirm { background:rgba(251,249,240,.97); border-top:1px solid #D8D4C4; padding:10px 16px; display:flex; align-items:center; gap:10px; font-size:13px; flex-wrap:wrap; flex-shrink:0; }
        .clear-confirm button { padding:6px 14px; border-radius:8px; font-weight:600; font-size:12px; cursor:pointer; }
        .clear-confirm button:first-of-type { background:#C9A227; color:#0F1C2E; border:none; }
        .clear-confirm button:last-of-type { background:transparent; color:#6B7280; border:1px solid #D8D4C4; }

        .close-confirm-overlay { position:absolute; inset:0; z-index:10; background:rgba(15,28,46,0.35); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; }
        .close-confirm-card { background:#FBF9F0; border:1px solid #D8D4C4; border-radius:20px; padding:20px 24px; width:min(320px, 85vw); max-width:360px; display:flex; flex-direction:column; gap:14px; box-shadow:0 20px 60px rgba(15,28,46,0.35); }
        .close-confirm-title { font-family:'Cormorant Garamond', Georgia, serif; font-weight:600; font-size:16px; color:#0F1C2E; margin:0; }
        .close-confirm-actions { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; }
        .close-confirm-btn { padding:8px 16px; border-radius:10px; font-weight:600; font-size:13px; cursor:pointer; transition:all .2s; border:none; }
        .close-confirm-save { background:#C9A227; color:#0F1C2E; }
        .close-confirm-save:hover { background:#E4C57E; }
        .close-confirm-clear { background:#FBF9F0; color:#B42318; border:1px solid #E1DDCE; }
        .close-confirm-clear:hover { background:#F7F4EA; }
        .close-confirm-cancel { background:transparent; color:#6B7280; border:1px solid #D8D4C4; }
        .close-confirm-cancel:hover { background:#F3F0E6; }

        .intake-brief { margin:10px 12px 0; border:1px solid #D8D4C4; border-radius:14px; background:rgba(255,255,255,.7); overflow:hidden; flex-shrink:0; }
        .brief-toggle { width:100%; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 12px; background:transparent; border:none; cursor:pointer; color:#0F1C2E; }
        .brief-toggle-left { display:flex; align-items:center; gap:8px; min-width:0; }
        .brief-icon { width:22px; height:22px; border-radius:7px; background:rgba(201,162,39,.12); color:#8a6a12; display:inline-flex; align-items:center; justify-content:center; }
        .brief-title { font-size:12px; font-weight:700; letter-spacing:.02em; }
        .brief-progress-pill { font-size:10px; font-weight:700; color:#8a6a12; background:rgba(201,162,39,.12); border:1px solid rgba(201,162,39,.3); padding:2px 7px; border-radius:999px; }
        .brief-chevron { color:#6B7280; transition:transform .2s; } .brief-chevron.open { transform:rotate(180deg); }
        .brief-body-wrap { overflow:hidden; }
        .brief-body { padding:0 12px 12px; display:flex; flex-direction:column; gap:8px; }
        .brief-progress-bar { height:6px; background:#E8E4D4; border-radius:999px; overflow:hidden; }
        .brief-progress-fill { height:100%; background:linear-gradient(90deg,#C9A227,#E4C57E); border-radius:999px; transition:width .3s ease; }
        .brief-summary { margin:0; font-size:12px; color:#4B5563; display:flex; align-items:center; gap:6px; }
        .brief-fields { margin:0; display:grid; grid-template-columns:1fr 1fr; gap:6px 10px; }
        .brief-field { min-width:0; }
        .brief-field dt { font-size:10px; color:#6B7280; text-transform:uppercase; letter-spacing:.04em; }
        .brief-field dd { margin:1px 0 0; font-size:12px; color:#1A1A1A; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .brief-empty { margin:0; font-size:12px; color:#6B7280; }

        .widget-scroll { flex:1; overflow-y:auto; overflow-x:hidden; padding:14px 14px 16px; display:flex; flex-direction:column; gap:12px; background:#F3F0E6; min-height:0; position:relative; border-top:1px solid #E1DDCE; }
        .widget-welcome { display:flex; flex-direction:column; align-items:center; text-align:center; gap:10px; padding:16px 10px; width:100%; box-sizing:border-box; }
        .welcome-kicker { font-size:10px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#C9A227; }
        .widget-welcome h2 { font-family:'Cormorant Garamond', Georgia, serif; font-size:28px; line-height:1.2; color:#0F1C2E; margin:0; }
        .widget-welcome h2 em { font-style:italic; color:#16263F; }
        .welcome-lead { font-size:14.5px; color:#6B7280; margin:0; }
        .widget-prompts { display:flex; flex-direction:column; gap:8px; width:100%; margin-top:4px; }
        .widget-prompts > span { font-size:9px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#6B7280; text-align:start; }
        .prompts-wrap { position:relative; }
        .prompts-scroll { display:flex; gap:10px; overflow-x:auto; padding:6px 2px 10px; scroll-snap-type:x mandatory; -webkit-overflow-scrolling:touch; scrollbar-width:none; }
        .prompts-scroll::-webkit-scrollbar { display:none; }
        .prompts-fade { position:absolute; top:0; bottom:8px; width:28px; pointer-events:none; z-index:1; transition:opacity .2s; }
        .prompts-fade.start { inset-inline-start:0; background:linear-gradient(to right,#F3F0E6 10%, rgba(243,240,230,0)); }
        .prompts-fade.end { inset-inline-end:0; background:linear-gradient(to left,#F3F0E6 10%, rgba(243,240,230,0)); }
        .prompts-fade.hidden { opacity:0; }
        .prompt-btn { display:flex; flex-direction:column; align-items:flex-start; gap:6px; padding:12px 14px; border-radius:14px; border:1px solid #D8D4C4; background:#FFF; color:#1A1A1A; font-size:13px; cursor:pointer; text-align:start; min-width:160px; max-width:180px; flex-shrink:0; scroll-snap-align:start; }
        .prompt-btn:hover:not(:disabled){ border-color:#C9A227; transform:translateY(-2px); box-shadow:0 8px 20px rgba(201,162,39,.15); }
        .prompt-icon { display:flex; align-items:center; justify-content:center; width:28px; height:28px; border-radius:8px; background:#F3F0E6; color:#C9A227; }
        .prompt-btn small { font-size:10.5px; color:#6B7280; line-height:1.3; }

        .intro-flow { display:flex; flex-direction:column; gap:16px; width:100%; box-sizing:border-box; padding:8px 2px 10px; }
        .intro-topbar { display:flex; align-items:center; justify-content:space-between; gap:10px; min-height:26px; }
        .intro-dots { display:flex; gap:6px; align-items:center; }
        .intro-dot { width:7px; height:7px; border-radius:999px; background:#E1DDCE; transition:width .25s ease, background .25s ease; }
        .intro-dot.done { background:#E4C57E; }
        .intro-dot.active { width:22px; background:#C9A227; }
        .intro-skip { display:inline-flex; align-items:center; gap:4px; padding:4px 8px; border:none; border-radius:999px; background:transparent; color:#8A8F98; font-size:11.5px; font-weight:600; font-family:inherit; cursor:pointer; transition:color .2s ease, background .2s ease; }
        .intro-skip:hover { color:#8a6a12; background:rgba(201,162,39,.1); }
        .intro-skip:focus-visible { outline:2px solid #C9A227; outline-offset:2px; }
        .intro-step { display:flex; flex-direction:column; gap:10px; }
        .intro-hero { align-items:center; text-align:center; gap:12px; padding:8px 0 2px; }
        .intro-avatar { position:relative; display:flex; align-items:center; justify-content:center; }
        .intro-avatar-ring { position:absolute; width:112px; height:112px; border-radius:50%; background:radial-gradient(circle, rgba(201,162,39,.22) 0%, rgba(201,162,39,0) 70%); }
        .intro-step-icon { width:36px; height:36px; border-radius:11px; background:rgba(201,162,39,.12); border:1px solid rgba(201,162,39,.28); color:#8a6a12; display:inline-flex; align-items:center; justify-content:center; }
        .intro-kicker { margin:0; font-size:10px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:#C9A227; }
        .intro-title { margin:0; font-family:'Cormorant Garamond', Georgia, serif; font-size:28px; line-height:1.15; letter-spacing:-.01em; color:#0F1C2E; }
        .intro-title em { font-style:italic; color:#8a6a12; }
        .intro-lead { margin:0; max-width:38ch; font-size:13.5px; line-height:1.6; color:#4B5563; }
        .intro-hero .intro-lead { max-width:34ch; }
        .intro-field { display:flex; flex-direction:column; gap:6px; margin-top:2px; }
        .intro-input-wrap { position:relative; display:flex; align-items:center; }
        .intro-input-icon { position:absolute; inset-inline-start:14px; color:#9CA3AF; pointer-events:none; }
        .intro-input { width:100%; box-sizing:border-box; border:1px solid #D8D4C4; border-radius:14px; padding:13px 40px; font-size:15px; background:#FFF; color:#1A1A1A; outline:none; font-family:inherit; transition:border-color .2s ease, box-shadow .2s ease; }
        .intro-input::placeholder { color:#B0B4BC; }
        .intro-input:focus { border-color:#C9A227; box-shadow:0 0 0 3px rgba(201,162,39,.15); }
        .intro-input-check { position:absolute; inset-inline-end:14px; color:#1F9D62; }
        .intro-actions { display:flex; align-items:center; gap:8px; margin-top:6px; }
        .intro-actions-center { justify-content:center; }
        .intro-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; border-radius:14px; font-size:14px; font-weight:600; font-family:inherit; cursor:pointer; border:1px solid transparent; transition:transform .2s ease, box-shadow .2s ease, background .2s ease, border-color .2s ease, color .2s ease; }
        .intro-btn.primary { flex:1; padding:11px 18px; background:linear-gradient(135deg,#C9A227,#E4C57E); color:#0F1C2E; box-shadow:0 8px 20px rgba(201,162,39,.3); }
        .intro-actions-center .intro-btn.primary { flex:0 1 auto; min-width:180px; }
        .intro-btn.primary:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 12px 26px rgba(201,162,39,.38); }
        .intro-btn.primary:disabled { opacity:.5; cursor:not-allowed; box-shadow:none; }
        .intro-btn.ghost { flex:0 0 auto; width:44px; height:44px; padding:0; background:#FFF; border-color:#D8D4C4; color:#6B7280; }
        .intro-btn.ghost:hover { border-color:#C9A227; color:#0F1C2E; }
        .intro-arrow { flex-shrink:0; }
        .intro-btn:focus-visible, .intro-link:focus-visible, .voice-card:focus-visible, .voice-preview:focus-visible { outline:2px solid #C9A227; outline-offset:2px; }
        .intro-hint-row { display:flex; justify-content:center; margin-top:-2px; }
        .intro-link { background:none; border:none; padding:4px 6px; font-size:12px; font-family:inherit; color:#6B7280; cursor:pointer; text-decoration:underline; text-underline-offset:2px; }
        .intro-link:hover { color:#8a6a12; }
        .voice-grid { display:flex; flex-direction:column; gap:8px; }
        .voice-card { display:flex; align-items:center; gap:10px; width:100%; box-sizing:border-box; padding:11px 12px; border:1px solid #D8D4C4; border-radius:14px; background:#FFF; cursor:pointer; text-align:start; transition:border-color .2s ease, box-shadow .2s ease, background .2s ease; }
        .voice-card:hover { border-color:#C9A227; box-shadow:0 6px 16px rgba(201,162,39,.12); }
        .voice-card.selected { border-color:#C9A227; background:linear-gradient(135deg, rgba(201,162,39,.13), rgba(228,197,126,.05)); box-shadow:0 0 0 1px rgba(201,162,39,.45); }
        .voice-radio { flex:0 0 auto; width:20px; height:20px; border-radius:50%; border:1.5px solid #C9C5B6; background:#FFF; display:inline-flex; align-items:center; justify-content:center; color:#0F1C2E; transition:background .2s ease, border-color .2s ease; }
        .voice-card.selected .voice-radio { background:#C9A227; border-color:#C9A227; }
        .voice-info { display:flex; flex-direction:column; gap:1px; flex:1; min-width:0; }
        .voice-name { font-size:13.5px; font-weight:700; color:#0F1C2E; }
        .voice-desc { font-size:11.5px; line-height:1.3; color:#6B7280; }
        .voice-preview { flex:0 0 auto; width:32px; height:32px; border-radius:50%; border:1px solid #D8D4C4; background:#FBF9F0; color:#8a6a12; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; transition:background .2s ease, color .2s ease, border-color .2s ease, transform .2s ease; }
        .voice-preview:hover { background:#C9A227; border-color:#C9A227; color:#0F1C2E; transform:scale(1.04); }
        .voice-preview.active { background:#0F1C2E; border-color:#0F1C2E; color:#E4C57E; }
        .intro-note { margin:0; font-size:11.5px; line-height:1.5; color:#8a6a12; background:rgba(201,162,39,.08); border:1px solid rgba(201,162,39,.22); border-radius:10px; padding:8px 10px; }
        .intro-note-soft { color:#4B5563; background:#FBF9F0; border-color:#E1DDCE; }
        .voice-grid.two { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
        .voice-glyph { flex:0 0 auto; min-width:30px; height:30px; padding:0 6px; border-radius:9px; background:#F3F0E6; border:1px solid #E1DDCE; color:#8a6a12; font-size:12px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; }
        .voice-card.selected .voice-glyph { background:#0F1C2E; border-color:#0F1C2E; color:#E4C57E; }
        .accent-chip { flex:0 0 auto; width:30px; height:30px; border-radius:9px; background:#F3F0E6; border:1px solid #E1DDCE; color:#8a6a12; font-size:10px; font-weight:800; letter-spacing:.04em; display:inline-flex; align-items:center; justify-content:center; }
        .voice-card.selected .accent-chip { background:#C9A227; border-color:#C9A227; color:#0F1C2E; }

        .widget-messages { display:flex; flex-direction:column; gap:14px; }
        .widget-message { display:flex; flex-direction:column; gap:4px; width:100%; box-sizing:border-box; }
        .widget-message-meta { display:flex; align-items:center; gap:8px; padding:0 4px; }
        .widget-message.user .widget-message-meta { justify-content:flex-end; }
        .widget-message-label { font-size:10px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#C9A227; display:flex; align-items:center; gap:6px; }
        .widget-message.user .widget-message-label { color:#6B7280; }
        .kb-badge { font-size:9px; padding:2px 6px; border-radius:999px; background:rgba(201,162,39,.12); border:1px solid rgba(201,162,39,.35); color:#8a6a12; text-transform:none; font-weight:600; }
        .widget-time { font-size:10.5px; color:#8A8F98; font-variant-numeric:tabular-nums; padding:0 4px; align-self:flex-end; }
        .widget-time-inline { align-self:auto; margin-inline-start:2px; padding:0; }
        .widget-message-body { display:flex; flex-direction:column; gap:6px; }
        .widget-message.user .widget-message-body { align-items:flex-end; }
        .widget-message-content { max-width:88%; padding:11px 15px; border-radius:18px; white-space:normal; word-break:break-word; background:linear-gradient(135deg,#FFFFFF,#F7F4EA); color:#1A1A1A; border:1px solid #D8D4C4; box-shadow:0 2px 10px rgba(15,28,46,.05); line-height:1.55; font-size:14.5px; position:relative; }
        .widget-message-content::before { content:""; position:absolute; left:-8px; top:14px; width:0; height:0; border-top:6px solid transparent; border-bottom:6px solid transparent; border-right:8px solid #E1DDCE; }
        .widget-message.user .widget-message-content { background:linear-gradient(135deg,#0F1C2E,#16263F); color:#FBF9F0; border:1px solid rgba(201,162,39,.35); box-shadow:0 6px 18px rgba(15,28,46,.18); position:relative; }
        .widget-message.user .widget-message-content::before { left:auto; right:-8px; border-right:none; border-left:8px solid #16263F; }
        .msg-p { margin:0 0 .45em; } .msg-p:last-child { margin-bottom:0; }
        .msg-list { margin:.1em 0 .3em 1.1em; padding:0; } .msg-list li { margin:.15em 0; }
        .msg-h { font-family:'Cormorant Garamond', Georgia, serif; font-weight:600; line-height:1.25; letter-spacing:.005em; color:#0F1C2E; margin:.4em 0 .26em; }
        .msg-h:first-child { margin-top:0; }
        .msg-h1 { font-size:20px; } .msg-h2 { font-size:17px; } .msg-h3 { font-size:15.5px; }
        .widget-message.user .msg-h { color:#FBF9F0; }
        .msg-quote { margin:.35em 0; padding-block:.15em; padding-inline-start:11px; border-inline-start:2px solid #C9A227; color:#4B5563; font-style:italic; }
        .msg-quote p { margin:0 0 .3em; } .msg-quote p:last-child { margin-bottom:0; }
        .msg-hr { border:none; border-top:1px solid #D8D4C4; margin:.55em 0; }
        .msg-code { font-family:'JetBrains Mono', ui-monospace, monospace; font-size:12.5px; background:#F3F0E6; border:1px solid #E1DDCE; border-radius:5px; padding:1px 5px; }
        .msg-pre { margin:.4em 0; padding:10px 12px; border-radius:11px; background:#0F1C2E; color:#FBF9F0; overflow-x:auto; }
        .msg-pre code { font-family:'JetBrains Mono', ui-monospace, monospace; font-size:12px; line-height:1.5; color:inherit; background:none; border:none; padding:0; }
        .msg-u { text-decoration:underline; text-decoration-thickness:1.5px; text-underline-offset:2px; text-decoration-color:#C9A227; }
        .msg-mark { background:linear-gradient(180deg, transparent 52%, rgba(201,162,39,.48) 52%); color:inherit; padding:0 1.5px; border-radius:2px; }
        .widget-message.user .msg-mark { background:linear-gradient(180deg, transparent 52%, rgba(228,197,126,.5) 52%); }
        .msg-link { color:#C9A227; text-decoration:underline; font-weight:600; word-break:break-word; }
        .widget-message.user .msg-link { color:#E4C57E; }
        .widget-message.user .msg-quote { border-inline-start-color:#E4C57E; color:rgba(251,249,240,.8); }
        .widget-message.user .msg-hr { border-top-color:rgba(228,197,126,.35); }
        .widget-message.user .msg-code { background:rgba(255,255,255,.12); border-color:rgba(228,197,126,.3); color:#FBF9F0; }
        .widget-message.user .msg-pre { background:#0B1523; border:1px solid rgba(228,197,126,.25); }
        .widget-message.user .msg-u { text-decoration-color:#E4C57E; }
        [dir='rtl'] .msg-signature-brand, [dir='rtl'] .msg-signature small, [dir='rtl'] .export-copy small { letter-spacing:0; text-transform:none; }
        [dir='rtl'] .msg-signature small { font-size:11px; }
        .msg-signature { display:flex; align-items:center; gap:7px; flex-wrap:wrap; align-self:flex-start; max-width:88%; margin-top:7px; padding-top:8px; border-top:1px solid rgba(201,162,39,.3); }
        .msg-signature-mark { font-family:'Cormorant Garamond', Georgia, serif; font-size:15px; font-weight:600; letter-spacing:.01em; color:#0F1C2E; }
        .msg-signature-dot { width:4px; height:4px; border-radius:50%; background:#C9A227; }
        .msg-signature-brand { font-size:10px; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:#8a6a12; }
        .msg-signature small { font-size:9px; font-weight:600; letter-spacing:.18em; text-transform:uppercase; color:#9CA3AF; }
        .widget-thinking { display:inline-flex; align-items:center; gap:4px; margin-inline-start:6px; vertical-align:middle; }
        .widget-thinking .dots { display:inline-flex; gap:4px; align-items:center; }
        .widget-thinking .dots i { width:6px; height:6px; border-radius:50%; background:#C9A227; animation:pulseDot 1.2s infinite ease-in-out; display:inline-block; }
        .widget-thinking .dots i:nth-child(2){animation-delay:.15s} .widget-thinking .dots i:nth-child(3){animation-delay:.3s}
        .widget-thinking .caret { width:2px; height:1.1em; background:#C9A227; animation:caretBlink .9s infinite; display:inline-block; border-radius:1px; }
        .thinking-idle { display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .thinking-label { font-size:11.5px; color:#6B7280; font-style:italic; letter-spacing:.01em; animation:thinkFade .4s ease; }
        @keyframes thinkFade { from{opacity:0; transform:translateY(2px)} to{opacity:1; transform:none} }
        @keyframes pulseDot { 0%,100%{opacity:.4;transform:scale(1)} 50%{opacity:1;transform:scale(1.15)} }
        @keyframes caretBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        .msg-citations { display:flex; flex-wrap:wrap; gap:6px; margin-top:2px; }
        .msg-citation { display:inline-flex; align-items:center; gap:4px; font-size:10.5px; color:#6B7280; background:#fff; border:1px solid #D8D4C4; border-radius:999px; padding:3px 8px; text-decoration:none; }
        .msg-citation:hover { border-color:#C9A227; color:#8a6a12; }
        .widget-actions { display:flex; align-items:center; gap:6px; padding:0 4px; flex-wrap:wrap; }
        .widget-copy, .widget-speak { display:inline-flex; align-items:center; gap:4px; padding:3px 8px; border-radius:999px; background:transparent; border:1px solid #D8D4C4; font-size:10.5px; font-weight:600; color:#6B7280; cursor:pointer; }
        .widget-copy:hover, .widget-speak:hover { background:#FFF; border-color:#C9A227; color:#8a6a12; }
        .suggestion-row { display:flex; flex-wrap:nowrap; gap:8px; padding:2px 2px 10px; overflow-x:auto; overflow-y:hidden; -webkit-overflow-scrolling:touch; scrollbar-width:none; scroll-snap-type:x proximity; }
        .suggestion-row::-webkit-scrollbar { display:none; height:0; }
        .suggestion-chip { border:1px solid #D8D4C4; background:#FFF; color:#1A1A1A; border-radius:999px; padding:7px 12px; font-size:12.5px; cursor:pointer; white-space:nowrap; flex:0 0 auto; scroll-snap-align:start; }
        .suggestion-chip:hover { border-color:#C9A227; color:#8a6a12; box-shadow:0 4px 12px rgba(201,162,39,.12); }
        .attach-row { display:flex; flex-wrap:wrap; gap:6px; padding:0 2px 8px; }
        .attach-chip { display:inline-flex; align-items:center; gap:6px; padding:4px 8px; border-radius:999px; background:#FFF; border:1px solid #D8D4C4; font-size:11px; color:#374151; }
        .attach-chip button { background:none; border:none; cursor:pointer; color:#6B7280; display:inline-flex; padding:0; }

        .widget-error { font-size:12px; color:#B42318; margin-top:4px; padding:8px 12px; background:rgba(180,35,24,.08); border-radius:10px; border:1px solid rgba(180,35,24,.18); display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .error-retry { border:1px solid rgba(180,35,24,.25); background:#fff; color:#B42318; border-radius:8px; padding:4px 10px; font-size:11px; font-weight:600; cursor:pointer; }

        .widget-composer { border-top:1px solid #D8D4C4; padding:10px 12px 12px; background:linear-gradient(135deg,#FBF9F0,#FFFFFF); flex-shrink:0; position:relative; box-shadow:0 -4px 20px rgba(15,28,46,.04); }
        .widget-composer.is-hidden { display:none; }
        .command-menu { position:absolute; left:12px; right:12px; bottom:100%; margin-bottom:8px; background:#FFF; border:1px solid #D8D4C4; border-radius:14px; box-shadow:0 16px 40px rgba(15,28,46,.18); padding:6px; display:flex; flex-direction:column; gap:2px; z-index:2; }
        .command-item { display:flex; justify-content:space-between; gap:10px; align-items:center; padding:8px 10px; border-radius:10px; border:none; background:transparent; cursor:pointer; text-align:start; }
        .command-item:hover { background:#F7F4EA; }
        .command-item code { font-size:12px; color:#8a6a12; font-weight:700; }
        .command-item span { font-size:12px; color:#4B5563; }
        .composer-row { display:flex; gap:8px; align-items:center; width:100%; }
        
        .composer-tools-left, .composer-tools-right { display:flex; gap:6px; flex-shrink:0; align-items:center; }
        .widget-composer textarea { flex:1; min-width:0; border:1px solid #D8D4C4; border-radius:16px; padding:8px 14px; font-size:14.5px; line-height:1.5; outline:none; background:#FFF; color:#1A1A1A; resize:none; font-family:inherit; height:40px; max-height:160px; box-sizing:border-box; }
        .widget-composer textarea:focus { border-color:#C9A227; box-shadow:0 0 0 3px rgba(201,162,39,.15); }
        .composer-tool { background:#FFF; border:1px solid #D8D4C4; border-radius:12px; width:38px; height:38px; display:flex; align-items:center; justify-content:center; cursor:pointer; color:#6B7280; transition:all .2s; }
        .composer-tool:hover:not(:disabled){ border-color:#C9A227; color:#0F1C2E; }
        .composer-tool.active { background:#C9A227; border-color:#C9A227; color:#0F1C2E; }
        .composer-tool.live { background:#B42318; border-color:#B42318; color:#FFF; box-shadow:0 0 0 0 rgba(180,35,24,.45); animation:livePulse 1.8s ease-out infinite; }
        .composer-mic { position:relative; display:flex; }
        .mic-menu { position:absolute; bottom:calc(100% + 10px); inset-inline-start:0; width:256px; background:#FFF; border:1px solid #D8D4C4; border-radius:14px; box-shadow:0 18px 44px rgba(15,28,46,.2); padding:6px; display:flex; flex-direction:column; gap:4px; z-index:6; }
        .mic-option { display:flex; align-items:center; gap:10px; padding:9px 10px; border:none; background:transparent; border-radius:10px; cursor:pointer; text-align:start; font-family:inherit; }
        .mic-option:hover { background:#F7F4EA; }
        .mic-option:focus-visible { outline:2px solid #C9A227; outline-offset:1px; }
        .mic-option-icon { flex:0 0 auto; width:32px; height:32px; border-radius:9px; background:#F3F0E6; color:#8a6a12; display:inline-flex; align-items:center; justify-content:center; }
        .mic-option-icon.live { background:rgba(180,35,24,.1); color:#B42318; }
        .mic-option-copy { display:flex; flex-direction:column; gap:1px; min-width:0; }
        .mic-option-copy strong { font-size:12.5px; font-weight:700; color:#0F1C2E; }
        .mic-option-copy small { font-size:11px; color:#6B7280; line-height:1.3; }
        .live-bar { display:flex; align-items:center; gap:9px; padding:8px 10px; margin-bottom:8px; border-radius:12px; background:linear-gradient(135deg, rgba(180,35,24,.08), rgba(201,162,39,.08)); border:1px solid rgba(180,35,24,.2); }
        .live-pulse { flex:0 0 auto; width:9px; height:9px; border-radius:50%; background:#B42318; opacity:.5; }
        .live-pulse.on { opacity:1; animation:livePulse 1.4s ease-in-out infinite; }
        .live-copy { display:flex; flex-direction:column; gap:1px; min-width:0; flex:1; }
        .live-copy strong { font-size:11.5px; font-weight:700; color:#7a1a12; }
        .live-copy span { font-size:11px; color:#6B7280; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .live-end { flex:0 0 auto; padding:5px 10px; border-radius:999px; border:1px solid rgba(180,35,24,.3); background:#FFF; color:#B42318; font-size:11px; font-weight:700; cursor:pointer; }
        .live-end:hover { background:#B42318; color:#FFF; }
        @keyframes livePulse { 0%{box-shadow:0 0 0 0 rgba(180,35,24,.45)} 70%{box-shadow:0 0 0 6px rgba(180,35,24,0)} 100%{box-shadow:0 0 0 0 rgba(180,35,24,0)} }
        .send-btn { background:linear-gradient(135deg,#C9A227,#E4C57E); color:#0F1C2E; border:none; border-radius:50%; width:40px; height:40px; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 6px 16px rgba(201,162,39,.4); }
        .send-btn:disabled { opacity:.5; cursor:not-allowed; box-shadow:none; background:#9CA3AF; }
        .send-btn.stop { background:#B42318; color:#FFF; box-shadow:0 6px 16px rgba(180,35,24,.4); }
        .sr-live { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }

        /* RTL mirrors: the widget sets dir on its root, so logical properties
           above cover most of it. These handle the transform/border shapes that
           have no logical equivalent. */
        [dir='rtl'] .widget-panel { transform-origin:0 100%; }
        [dir='rtl'] .launcher-pill.hiding { animation-name:hideLeft; }
        [dir='rtl'] .widget-message-content::before { left:auto; right:-8px; border-right:none; border-left:8px solid #E1DDCE; }
        [dir='rtl'] .widget-message.user .widget-message-content::before { right:auto; left:-8px; border-left:none; border-right:8px solid #16263F; }
      `}</style>

      <AnimatePresence>
        {launcherVisible && (
          <motion.div ref={launcherWrapperRef} key="launcher" initial={{ opacity: 0, x: ar ? -100 : 100 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: ar ? -100 : 100 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className={`widget-launcher${open ? " is-open" : ""}`}>
            {!open && (
              <div className="launcher-bubbles" aria-hidden="true">
                {showBubbles && (
                  <motion.div key={currentBubble} initial={{ opacity: 0, y: 12, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.8 }} className="launcher-bubble">
                    {[t("Hi there! 👋", "أهلاً! 👋"), t("Need help with a project?", "تحتاج مساعدة في مشروع؟"), t("Ask me anything", "اسألني أي شيء"), t("Let's shape your idea", "لنشكّل فكرتك معاً")][currentBubble]}
                  </motion.div>
                )}
              </div>
            )}
            <motion.button ref={launcherButtonRef} className={`launcher-pill${launcherExpanded || open ? " expanded" : ""}${launcherHiding ? " hiding" : ""}${open ? " is-close" : ""}`}
              onClick={() => {
                if (open) {
                  if (messages.length > 0) {
                    setConfirmClose(true);
                    return;
                  }
                  setOpen(false);
                  return;
                }
                setLauncherExpanded(true); setShowBubbles(false);
                if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
                setOpen(true);
              }}
              onMouseEnter={() => { if (!open) { setLauncherExpanded(true); setShowBubbles(false); if (hideTimerRef.current) clearTimeout(hideTimerRef.current); } }}
              onMouseLeave={() => { if (!open) setTimeout(() => setLauncherExpanded(false), 350); }}
              onFocus={() => { if (!open) { setLauncherExpanded(true); setShowBubbles(false); } }}
              aria-label={open ? t("Close Morphe chat", "إغلاق محادثة مورفي") : t("Open Morphe chat", "افتح محادثة مورفي")}
              aria-expanded={open}
              whileTap={{ scale: open ? 0.9 : 0.98 }}
              animate={open ? { rotate: [0, -2.5, 2.5, 0] } : { rotate: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              style={{ position: "relative" }}>
              <AnimatePresence mode="wait" initial={false}>
                {open ? (
                  <motion.span key="close" className="launcher-close-icon"
                    initial={{ rotate: -140, scale: 0.2, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 140, scale: 0.2, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 20 }}>
                    <X size={20} strokeWidth={2.8} />
                  </motion.span>
                ) : (
                  <motion.span key="avatar" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <AvatarOrb size={48} tracking={false} pulse={false} />
                  </motion.span>
                )}
              </AnimatePresence>
              <div className="launcher-text">
                <span className="launcher-title">{open ? t("Close", "إغلاق") : t("Morphe", "مورفي")}</span>
                <span className="launcher-subtitle">{open ? t("Talk soon", "إلى لقاء قريب") : t("Your intake companion", "رفيقك في الاستقبال")}</span>
              </div>
              {!open && (
                <motion.div className="launcher-arrow" animate={{ rotate: launcherExpanded ? -90 : 0, scaleX: ar ? -1 : 1 }}><ArrowUpRight size={18} /></motion.div>
              )}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {!launcherVisible && !open && (
        <div ref={launcherRef} onMouseEnter={() => { setLauncherVisible(true); setLauncherHiding(false); }} aria-hidden="true" style={{ position: "fixed", bottom: 8, insetInlineEnd: 16, width: 96, height: 96, borderRadius: 24, opacity: 0, zIndex: 1099 }} />
      )}

      <AnimatePresence>
        {open && (
          <motion.section className="widget-panel" role="dialog" aria-modal="true" aria-label={t("Morphe chat", "محادثة مورفي")}
            initial={{ opacity: 0, y: 110, scale: 0.45, rotate: 2.5 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, y: 100, scale: 0.5, rotate: -2 }}
            transition={{ type: "spring", stiffness: 250, damping: 21, mass: 0.9 }}>
            <header className="widget-header" ref={headerRef}>
              <AvatarOrb size={56} tracking={!isMobile} pulse={phase === "idle"} thinking={phase === "thinking"} speaking={phase === "streaming" || !!speakingId} />
              <div className="widget-title">
                <strong>Morphe</strong>
                <small>{t("Your intake companion · LDIA-guided", "رفيقك في الاستقبال · موجّه بـ LDIA")}</small>
              </div>
              <div className="widget-tools">
                <button className={`widget-tool${autoSpeak ? " active" : ""}`} title={t("Auto-speak replies", "نطق الردود تلقائيًا")} onClick={() => setAutoSpeak((v) => !v)} disabled={!ttsSupported}><Volume2 size={15} /></button>
                <button className="widget-tool" title={t("Stop voice", "إيقاف الصوت")} onClick={stopSpeaking} disabled={!speakingId}><VolumeX size={15} /></button>
                <button className="widget-tool" data-export-toggle="true" title={t("Export conversation", "تصدير المحادثة")} onClick={() => setExportMenuOpen((v) => !v)} aria-expanded={exportMenuOpen} aria-haspopup="menu" disabled={!messages.length || phase !== "idle"}><Download size={15} /></button>
                <button className="widget-tool" title={t("New conversation", "محادثة جديدة")} disabled={!messages.length || phase !== "idle"} onClick={() => setConfirmClear(true)}><RotateCcw size={15} /></button>
              </div>
            </header>

            <AnimatePresence>
              {exportMenuOpen && messages.length > 0 && (
                <motion.div className="export-menu" role="menu" aria-label={t("Export conversation", "تصدير المحادثة")} style={{ top: headerHeight + 4 }}
                  initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }} transition={{ duration: 0.16, ease: "easeOut" }}>
                  <button type="button" role="menuitem" className="export-option" onClick={() => void downloadWordDocument()}>
                    <span className="export-icon word"><FileType2 size={16} /></span>
                    <span className="export-copy">
                      <strong>{t("Word document", "مستند وورد")}</strong>
                      <small>{t("Formal .docx with TerraMorph styling", "ملف .docx رسمي بهوية تيرامورف")}</small>
                    </span>
                    <FileDown size={15} />
                  </button>
                  <button type="button" role="menuitem" className="export-option" onClick={downloadConversation}>
                    <span className="export-icon"><FileText size={16} /></span>
                    <span className="export-copy">
                      <strong>{t("Markdown file", "ملف ماركداون")}</strong>
                      <small>{t("Plain text that keeps the formatting", "نص بسيط يحافظ على التنسيق")}</small>
                    </span>
                    <FileDown size={15} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {confirmClear && (
                <motion.div className="clear-confirm" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                  <span>{t("Start a new conversation?", "بدء محادثة جديدة؟ سيؤدي ذلك إلى مسح المحادثة الحالية.")}</span>
                  <button onClick={() => { startOver(); setConfirmClear(false); }}>{t("Clear", "مسح")}</button>
                  <button onClick={() => setConfirmClear(false)}>{t("Cancel", "إلغاء")}</button>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {confirmClose && (
                <motion.div
                  className="close-confirm-overlay"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <motion.div
                    className="close-confirm-card"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  >
                    <span className="close-confirm-title">
                      {t("Save conversation before closing?", "حفظ المحادثة قبل الإغلاق؟")}
                    </span>
                    <div className="close-confirm-actions">
                      <button
                        className="close-confirm-btn close-confirm-save"
                        onClick={() => { setConfirmClose(false); setOpen(false); }}
                      >
                        {t("Save & Close", "حفظ وإغلاق")}
                      </button>
                      <button
                        className="close-confirm-btn close-confirm-clear"
                        onClick={() => { startOver(); setConfirmClose(false); setOpen(false); }}
                      >
                        {t("Clear & Close", "مسح وإغلاق")}
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="widget-scroll">
              <div className="sr-live" aria-live="polite">{phase === "thinking" ? t("Morphe is thinking", "مورفي يفكر") : phase === "streaming" ? t("Morphe is responding", "مورفي يرد") : ""}</div>
              {showIntro ? (
                <MorpheIntro
                  step={introStep}
                  name={userName}
                  voice={voiceProfile}
                  ttsSupported={ttsSupported}
                  naturalVoices={naturalVoices}
                  previewing={previewing}
                  onNameChange={setUserName}
                  onVoiceChange={setVoiceProfile}
                  onNext={() => setIntroStep((s) => Math.min(4, s + 1))}
                  onBack={() => setIntroStep((s) => Math.max(0, s - 1))}
                  onSkip={skipIntro}
                  onFinish={finishIntro}
                  onPreview={previewVoice}
                  t={t}
                  ar={ar}
                />
              ) : !messages.length ? (
                <div className="widget-welcome">
                  <AvatarOrb size={64} tracking={false} pulse />
                  <p className="welcome-kicker">{t("LEVERAGE FOR GOOD", "الرافعة للخير")}</p>
                  <h2>{t("Small questions.", "أسئلة صغيرة.")}<br /><em>{t("Meaningful change.", "تغيير ذو معنى.")}</em></h2>
                  <p className="welcome-lead">
                    {userName
                      ? t(`Welcome back, ${userName}. What's on your mind today?`, `أهلاً بعودتك، ${userName}. ماذا في بالك اليوم؟`)
                      : t("Hi, I'm Morphe. I help turn ideas into real projects. What's on your mind?", "أهلاً، أنا مورفي. أساعد في تحويل الأفكار إلى مشاريع حقيقية. ماذا في بالك؟")}
                  </p>
                  <div className="widget-prompts">
                    <span>{t("NOT SURE WHERE TO START?", "لا تعرف من أين تبدأ؟")}</span>
                    <div className="prompts-wrap">
                      <div className={`prompts-fade start${promptsAtStart ? " hidden" : ""}`} aria-hidden="true" />
                      <div className="prompts-scroll" role="list" aria-label={t("Conversation starters", "بدايات المحادثة")} ref={promptsScrollRef} onScroll={updatePromptEdges}>
                        {promptCategories.map((item, index) => {
                          const Icon = promptIcons[item.category as keyof typeof promptIcons];
                          return (
                            <motion.button key={item.category} className="prompt-btn" onClick={() => handleSend(t(item.prompt.en, item.prompt.ar))} disabled={phase !== "idle"}
                              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + index * 0.05 }} whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} role="listitem">
                              <span className="prompt-icon"><Icon size={14} /></span>
                              <span><strong>{t(item.label.en, item.label.ar)}</strong><small>{t(item.description.en, item.description.ar)}</small></span>
                            </motion.button>
                          );
                        })}
                      </div>
                      <div className={`prompts-fade end${promptsAtEnd ? " hidden" : ""}`} aria-hidden="true" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="widget-messages">
                  <AnimatePresence initial={false}>
                    {messages.map((message, index) => {
                      const isStreamingMorphe = phase === "streaming" && index === messages.length - 1 && message.role === "morphe";
                      const isPendingMorphe = phase !== "idle" && index === messages.length - 1 && message.role === "morphe" && !message.content;
                      const showMeta = message.role === "user" || Boolean(message.content) || Boolean(message.links?.length) || isStreamingMorphe || isPendingMorphe;
                      return (
                        <motion.article key={message.id} className={`widget-message ${message.role}`} layout initial={{ opacity: 0, y: 14, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.985 }} transition={{ type: "spring", stiffness: 280, damping: 26 }}>
                          {showMeta && (
                            <div className="widget-message-meta">
                              <span className="widget-message-label">
                                {message.role === "user" ? t("YOU", "أنت") : t("MORPHE", "مورفي")}
                                {message.role === "morphe" && message.searchUsed ? <span className="kb-badge">{t("Knowledge", "معرفة")}</span> : null}
                              </span>
                            </div>
                          )}
                          <div className="widget-message-body">
                            {message.attachments && message.attachments.length > 0 && (
                              <div className="attach-row">
                                {message.attachments.map((a, i) => (
                                  <span key={i} className="attach-chip">{a.type?.startsWith("image/") ? <ImageIcon size={12} /> : <FileText size={12} />}{a.name}</span>
                                ))}
                              </div>
                            )}
                            {(message.content || isStreamingMorphe || isPendingMorphe) && (
                              <div className="widget-message-content" dir="auto">
                                {message.content ? <RichContent content={message.content} /> : null}
                                {(isStreamingMorphe || isPendingMorphe) && (
                                  <span className="widget-thinking">
                                    {message.content
                                      ? <span className="caret" aria-hidden="true" />
                                      : <span className="thinking-idle"><span className="dots" aria-hidden="true"><i /><i /><i /></span><span className="thinking-label">{thinkingPhrases[thinkingIndex]}</span></span>}
                                  </span>
                                )}
                              </div>
                            )}
                            {message.role === "morphe" && message.content && !isStreamingMorphe && (
                              <div className="widget-actions">
                                <button className="widget-copy" onClick={() => copyMessage(message.content, message.id, message.role)}>
                                  {copied === message.id ? <Check size={13} /> : <Copy size={13} />}
                                  {copied === message.id ? t("Copied", "تم النسخ") : t("Copy", "نسخ")}
                                </button>
                                {ttsSupported && (
                                  <button className="widget-speak" onClick={() => speakingId === message.id ? stopSpeaking() : speakText(message.id, message.content)}>
                                    {speakingId === message.id ? <VolumeX size={13} /> : <Volume2 size={13} />}
                                    {speakingId === message.id ? t("Stop", "إيقاف") : t("Speak", "استماع")}
                                  </button>
                                )}
                                {message.timestamp ? <time className="widget-time widget-time-inline" dateTime={message.timestamp}>{formatTime(message.timestamp)}</time> : null}
                              </div>
                            )}
                            {message.role === "morphe" && message.citations && message.citations.length > 0 && (
                              <div className="msg-citations">
                                {message.citations.map((c) => c.url ? (
                                  <a key={c.id} href={c.url} target="_blank" rel="noreferrer" className="msg-citation"><Quote size={11} />{c.title}</a>
                                ) : (
                                  <span key={c.id} className="msg-citation"><Quote size={11} />{c.title}</span>
                                ))}
                              </div>
                            )}
                            {message.role === "morphe" && message.links && message.links.length > 0 && !message.citations?.length && renderLinks(message.links)}
                          </div>
                          {!(message.role === "morphe" && message.content && !isStreamingMorphe) && message.timestamp ? <time className="widget-time" dateTime={message.timestamp}>{formatTime(message.timestamp)}</time> : null}
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}

              {error && (
                <motion.div className="widget-error" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
                  <span>{error}</span>
                  {lastFailedInput && phase === "idle" && <button type="button" className="error-retry" onClick={() => handleSend(lastFailedInput)}>{t("Retry", "إعادة المحاولة")}</button>}
                </motion.div>
              )}
              <div ref={endRef} />
            </div>

            <form className={`widget-composer${showIntro ? " is-hidden" : ""}`} onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
              <AnimatePresence initial={false}>
                {liveActive && (
                  <motion.div className="live-bar" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
                    <span className={`live-pulse${isListening ? " on" : ""}`} aria-hidden="true" />
                    <div className="live-copy">
                      <strong>
                        {phase !== "idle"
                          ? t("Morphe is replying…", "مورفي يرد…")
                          : isListening
                            ? t("Listening…", "أستمع…")
                            : t("Live conversation", "محادثة مباشرة")}
                      </strong>
                      <span>
                        {liveInterim || (isListening
                          ? t("Speak naturally — I'll answer when you pause.", "تحدث بشكل طبيعي — سأجيب عندما تتوقف.")
                          : t("The mic reopens after each reply.", "يعود الميكروفون بعد كل رد."))}
                      </span>
                    </div>
                    <button type="button" className="live-end" onClick={stopLiveConversation}>{t("End", "إنهاء")}</button>
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence initial={false}>
                {suggestions.length > 0 && phase === "idle" && (
                  <motion.div
                    className="suggestion-row"
                    aria-label={t("Suggested replies", "ردود مقترحة")}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                  >
                    {suggestions.slice(0, 8).map((s, i) => (
                      <motion.button
                        key={`${s}-${i}`}
                        type="button"
                        className="suggestion-chip"
                        onClick={() => handleSend(s)}
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ delay: 0.04 * i, duration: 0.24, ease: "easeOut" }}
                        whileTap={{ scale: 0.97 }}
                      >
                        {s}
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
              {commandOpen && input.startsWith("/") && filteredCommands.length > 0 && (
                <div className="command-menu" role="listbox" aria-label={t("Commands", "الأوامر")}>
                  {filteredCommands.map((c) => (
                    <button key={c.cmd} type="button" className="command-item" onClick={() => { applyCommand(c.cmd); setInput(""); setCommandOpen(false); }}>
                      <code>{c.cmd}</code><span>{c.label}</span>
                    </button>
                  ))}
                </div>
              )}
              {attachments.length > 0 && (
                <div className="attach-row">
                  {attachments.map((a) => (
                    <span key={a.id} className="attach-chip">{a.kind === "image" ? <ImageIcon size={12} /> : <FileText size={12} />}{a.name}<button type="button" aria-label={t("Remove attachment", "إزالة المرفق")} onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== a.id))}><X size={12} /></button></span>
                  ))}
                </div>
              )}
              <label className="sr-only" htmlFor="widget-message">{t("Your message", "رسالتك")}</label>
              <div className="composer-row">
                <div className="composer-tools-left">
                  <button type="button" className={`composer-tool${useKnowledge ? " active" : ""}`} title={useKnowledge ? t("Knowledge ON", "المعرفة مفعلة") : t("Knowledge OFF", "المعرفة معطلة")} onClick={() => setUseKnowledge((v) => !v)} disabled={phase !== "idle"} aria-pressed={useKnowledge}><KnowledgeIcon size={22} /></button>
                  <div className="composer-mic">
                    <button type="button" className={`composer-tool${isListening || liveActive ? " active" : ""}${liveActive ? " live" : ""}`} title={liveActive ? t("Live conversation is on", "المحادثة المباشرة مفعلة") : t("Voice input", "إدخال صوتي")} onClick={() => { if (liveActive) { stopLiveConversation(); return; } setMicMenuOpen((v) => !v); }} disabled={(!liveActive && phase !== "idle") || !speechSupported} aria-expanded={micMenuOpen} aria-pressed={liveActive || isListening}>
                      {liveActive || isListening ? <MicOff size={16} strokeWidth={1.8} /> : <Mic size={16} strokeWidth={1.8} />}
                    </button>
                    <AnimatePresence>
                      {micMenuOpen && !liveActive && (
                        <motion.div className="mic-menu" role="menu" initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.96 }} transition={{ duration: 0.18, ease: "easeOut" }}>
                          <button type="button" role="menuitem" className="mic-option" onClick={startDictation}>
                            <span className="mic-option-icon"><Mic size={15} /></span>
                            <span className="mic-option-copy">
                              <strong>{t("Record a message", "سجّل رسالة")}</strong>
                              <small>{t("Speak, then edit before sending", "تحدث ثم عدّل قبل الإرسال")}</small>
                            </span>
                          </button>
                          <button type="button" role="menuitem" className="mic-option" onClick={startLiveConversation}>
                            <span className="mic-option-icon live"><AudioLines size={15} /></span>
                            <span className="mic-option-copy">
                              <strong>{t("Live conversation", "محادثة مباشرة")}</strong>
                              <small>{t("Hands-free, back-and-forth voice", "صوتي بدون استخدام اليدين")}</small>
                            </span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <button type="button" className="composer-tool" title={t("Attach file/image", "إرفاق ملف/صورة")} onClick={() => fileInputRef.current?.click()} disabled={phase !== "idle" || attachments.length >= 5}><Paperclip size={16} strokeWidth={1.8} /></button>
                  <input ref={fileInputRef} type="file" multiple accept="image/*,.txt,.md,.json,.csv,.xml,.yaml,.yml,.pdf" style={{ display: "none" }} onChange={(e) => void onPickFiles(e.target.files)} />
                </div>
                <textarea id="widget-message" ref={textareaRef} rows={2} maxLength={MAX_MESSAGE} value={input}
                  onChange={(e) => { const v = e.target.value; setInput(v); setCommandOpen(v.startsWith("/")); }}
                  disabled={phase !== "idle"} placeholder={t("What's on your mind ?", "ماذا في بالك ؟ ")}
                  onKeyDown={handleEditorKeyDown} />
                <div className="composer-tools-right">
                  {phase === "streaming" ? (
                    <button type="button" className="send-btn stop" aria-label={t("Stop response", "إيقاف الرد")} onClick={cancelStream}><Square size={15} fill="currentColor" /></button>
                  ) : (
                    <button className="send-btn" aria-label={t("Send message", "إرسال الرسالة")} disabled={(!input.trim() && attachments.length === 0) || phase !== "idle"}><ArrowUp size={19} /></button>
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
