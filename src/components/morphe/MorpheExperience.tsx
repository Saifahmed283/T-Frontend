import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import {
  ArrowUp,
  ArrowUpRight,
  Brain,
  Check,
  Mic,
  MicOff,
  Menu,
  MessageSquare,
  Paperclip,
  Pause,
  Play,
  Plus,
  Settings,
  Square,
  Trash2,
  X,
} from "lucide-react"
import gsap from "gsap"

import { api, type MorpheChatAttachment } from "@/lib/api"
import type { Lang } from "@/pages/site/types"
import { MorpheCharacter, type MorpheCharacterState } from "./MorpheCharacter"
import {
  ACTIVE_CONVERSATION_KEY,
  CONVERSATIONS_KEY,
  MAX_ACTIVE_MESSAGES,
  addConversationRestorePoint,
  parseSavedConversations,
  restoreConversationPoint,
  upsertSavedConversation,
  type ConversationMessage,
  type SavedConversation,
} from "./conversation-memory"

import "./MorpheExperience.css"

type WorkspaceView = "chat" | "memory" | "settings"
type Destination = "morphe" | "site"

type Message = ConversationMessage

type SpeechResultLike = {
  isFinal: boolean
  0?: { transcript: string }
}

type SpeechResultEventLike = {
  resultIndex: number
  results: ArrayLike<SpeechResultLike>
}

type SpeechErrorEventLike = {
  error: string
}

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechResultEventLike) => void) | null
  onerror: ((event: SpeechErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

type BrowserSpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

type Props = {
  lang: Lang
  setLang: (lang: Lang) => void
  onExplore: () => void
  initialEntered?: boolean
  initialPrompt?: string
}

function MorpheFlight({
  sequence,
  paused,
  rtl,
}: {
  sequence: number
  paused: boolean
  rtl: boolean
}) {
  const characterRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const character = characterRef.current
    if (
      !character ||
      !sequence ||
      paused ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return
    }

    const width = window.innerWidth
    const height = window.innerHeight
    const tween = gsap.fromTo(
      character,
      {
        autoAlpha: 0,
        x: rtl ? width + 140 : -140,
        y: height * 0.72,
        rotation: rtl ? 18 : -18,
        scale: 0.55,
      },
      {
        keyframes: [
          {
            x: rtl ? width * 0.72 : width * 0.28,
            y: height * 0.2,
            rotation: rtl ? -7 : 7,
            autoAlpha: 0.94,
            scale: 0.92,
            duration: 0.72,
            ease: "power2.out",
          },
          {
            x: rtl ? width * 0.32 : width * 0.68,
            y: height * 0.66,
            rotation: rtl ? 8 : -8,
            scale: 1,
            duration: 0.74,
            ease: "sine.inOut",
          },
          {
            x: rtl ? -140 : width + 140,
            y: height * 0.24,
            rotation: rtl ? -14 : 14,
            autoAlpha: 0,
            scale: 0.64,
            duration: 0.72,
            ease: "power2.in",
          },
        ],
        overwrite: true,
      },
    )
    return () => {
      tween.kill()
    }
  }, [paused, rtl, sequence])

  return (
    <span ref={characterRef} className="morphe-flight" aria-hidden="true">
      <MorpheCharacter state="guiding" paused={paused} />
    </span>
  )
}

const SESSION_KEY = "tm_morphe_workspace_session"
const THREAD_KEY = "tm_morphe_workspace_thread"
const MEMORY_KEY = "tm_morphe_workspace_memories"
const PREFS_KEY = "tm_morphe_workspace_preferences"

const CHARACTER_STATUS: Record<MorpheCharacterState, Record<Lang, string>> = {
  idle: { en: "Ready when you are.", ar: "أنا مستعد عندما تكون جاهزاً." },
  listening: { en: "Listening.", ar: "أستمع إليك." },
  thinking: { en: "Thinking through your question.", ar: "أفكر في سؤالك." },
  speaking: { en: "Sharing an answer.", ar: "أشاركك الإجابة." },
  guiding: { en: "Showing you around.", ar: "أرشدك في الموقع." },
  happy: { en: "Glad that helped.", ar: "يسعدني أن ذلك أفادك." },
  sad: {
    en: "Something went wrong. You can try again.",
    ar: "حدث خطأ. يمكنك المحاولة مجدداً.",
  },
  exhausted: { en: "Taking it slowly.", ar: "سأتمهل قليلاً." },
  bored: { en: "Ready when you are.", ar: "أنا مستعد عندما تكون جاهزاً." },
  angry: {
    en: "Something needs attention.",
    ar: "هناك ما يحتاج إلى الانتباه.",
  },
  surprised: {
    en: "I noticed something unexpected.",
    ar: "لاحظت شيئاً غير متوقع.",
  },
  paused: { en: "Response stopped.", ar: "تم إيقاف الاستجابة." },
}

const starterPrompts = {
  en: [
    {
      label: "Explain the LDIA methodology and its four layers.",
      meta: "Method · Overview",
    },
    {
      label: "Explain TerraMorph's three houses and services.",
      meta: "TerraMorph · Overview",
    },
    {
      label: "Help me choose the right service for my challenge.",
      meta: "Next step · Guided by Morphe",
    },
  ],
  ar: [
    {
      label: "اشرح منهجية LDIA وطبقاتها الأربع.",
      meta: "المنهجية · نظرة عامة",
    },
    {
      label: "اشرح بيوت TerraMorph الثلاثة وخدماتها.",
      meta: "TerraMorph · نظرة عامة",
    },
    {
      label: "ساعدني في اختيار الخدمة الأنسب لتحديي.",
      meta: "الخطوة التالية · بإرشاد مورفي",
    },
  ],
} satisfies Record<Lang, Array<{
  label: string
  meta: string
}>>

function readJson<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const value = storage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

export default function MorpheExperience({
  lang,
  setLang,
  onExplore,
  initialEntered = false,
  initialPrompt = "",
}: Props) {
  const ar = lang === "ar"
  const t = useCallback(
    (en: string, arText: string) => (ar ? arText : en),
    [ar],
  )
  const translateRef = useRef(t)
  translateRef.current = t
  const [entered, setEntered] = useState(initialEntered)
  const [view, setView] = useState<WorkspaceView>("chat")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [input, setInput] = useState(initialPrompt)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [attachments, setAttachments] = useState<MorpheChatAttachment[]>([])
  const [memories, setMemories] = useState<string[]>([])
  const [conversations, setConversations] = useState<SavedConversation[]>([])
  const [activeConversationId, setActiveConversationId] =
    useState<string | null>(null)
  const [persistenceError, setPersistenceError] = useState("")
  const [archiveLoaded, setArchiveLoaded] = useState(false)
  const [deepThinking, setDeepThinking] = useState(false)
  const [motionPaused, setMotionPaused] = useState(false)
  const [characterState, setCharacterState] =
    useState<MorpheCharacterState>("idle")
  const [voiceSupported, setVoiceSupported] = useState(false)
  const [voiceActive, setVoiceActive] = useState(false)
  const [voiceListening, setVoiceListening] = useState(false)
  const [voiceTranscript, setVoiceTranscript] = useState("")
  const [flightSequence, setFlightSequence] = useState(0)
  const [rememberDevice, setRememberDevice] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [gatewayCharacterState, setGatewayCharacterState] =
    useState<MorpheCharacterState>("idle")
  const [transitionTarget, setTransitionTarget] = useState<Destination | null>(
    null,
  )
  const rootRef = useRef<HTMLDivElement>(null)
  const workspaceMainRef = useRef<HTMLElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const transitionTimerRef = useRef<number | null>(null)
  const settleTimerRef = useRef<number | null>(null)
  const responseTimerRef = useRef<number | null>(null)
  const requestControllerRef = useRef<AbortController | null>(null)
  const conversationsRef = useRef<SavedConversation[]>([])
  const activeConversationIdRef = useRef<string | null>(null)
  const archiveWritableRef = useRef(true)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const voiceActiveRef = useRef(false)
  const voiceBusyRef = useRef(false)
  const voiceRestartTimerRef = useRef<number | null>(null)
  const restartRecognitionRef = useRef<() => void>(() => {})
  const sendRef = useRef<(text: string) => void>(() => {})

  useEffect(() => {
    let restoredConversations: SavedConversation[] = []
    let activeKey: string | null = null
    let legacyMessages: Message[] = []
    let restoredSessionId: string | null = null

    try {
      restoredConversations = parseSavedConversations(
        localStorage.getItem(CONVERSATIONS_KEY),
      )
    } catch {
      archiveWritableRef.current = false
      setPersistenceError(
        translateRef.current(
          "Saved conversations could not be read and have not been overwritten.",
          "تعذّرت قراءة المحادثات المحفوظة ولم يتم استبدالها.",
        ),
      )
    }

    try {
      activeKey = sessionStorage.getItem(ACTIVE_CONVERSATION_KEY)
      legacyMessages = readJson<Message[]>(sessionStorage, THREAD_KEY, [])
      restoredSessionId = sessionStorage.getItem(SESSION_KEY)
    } catch {
      setPersistenceError(
        translateRef.current(
          "This browser blocked conversation storage. Your current chat will still work.",
          "حظر المتصفح حفظ المحادثات. ستظل المحادثة الحالية متاحة.",
        ),
      )
    }

    const restoredConversation =
      activeKey === ""
        ? undefined
        : (restoredConversations.find(
            (conversation) => conversation.id === activeKey,
          ) ?? (activeKey === null ? restoredConversations[0] : undefined))
    const initialMessages = restoredConversation
      ? restoredConversation.messages
      : activeKey === ""
        ? []
        : legacyMessages.slice(-MAX_ACTIVE_MESSAGES)

    conversationsRef.current = restoredConversations
    activeConversationIdRef.current = restoredConversation?.id ?? null
    setConversations(restoredConversations)
    setActiveConversationId(restoredConversation?.id ?? null)
    setMessages(initialMessages)
    setSessionId(restoredConversation?.sessionId ?? restoredSessionId)
    setArchiveLoaded(true)
    try {
      setMemories(readJson<string[]>(localStorage, MEMORY_KEY, []))
      const prefs = readJson<{
        deep?: boolean
        paused?: boolean
        remember?: boolean
      }>(localStorage, PREFS_KEY, {})
      setDeepThinking(Boolean(prefs.deep))
      setMotionPaused(
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          Boolean(prefs.paused),
      )
      setRememberDevice(Boolean(prefs.remember))
    } catch {
      setPersistenceError(
        translateRef.current(
          "This browser blocked saved preferences. Conversation memory will still be attempted.",
          "حظر المتصفح التفضيلات المحفوظة. ستظل محاولة حفظ المحادثات متاحة.",
        ),
      )
    }
  }, [])

  useEffect(() => {
    const speechWindow = window as BrowserSpeechWindow
    const Recognition =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
    if (!Recognition) {
      setVoiceSupported(false)
      recognitionRef.current = null
      return
    }

    const recognition = new Recognition()
    recognition.lang = lang === "ar" ? "ar-EG" : "en-US"
    recognition.continuous = true
    recognition.interimResults = true
    recognitionRef.current = recognition
    setVoiceSupported(true)

    recognition.onresult = (event) => {
      let interim = ""
      let finalText = ""
      for (
        let index = event.resultIndex;
        index < event.results.length;
        index += 1
      ) {
        const result = event.results[index]
        const transcript = result?.[0]?.transcript ?? ""
        if (result?.isFinal) finalText += transcript
        else interim += transcript
      }

      const partial = finalText.trim() || interim.trim()
      if (partial) setVoiceTranscript(partial)

      const message = finalText.trim()
      if (!message || !voiceActiveRef.current || voiceBusyRef.current) return
      voiceBusyRef.current = true
      setVoiceTranscript("")
      setVoiceListening(false)
      recognition.stop()
      sendRef.current(message)
    }

    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return
      voiceActiveRef.current = false
      voiceBusyRef.current = false
      setVoiceActive(false)
      setVoiceListening(false)
      setVoiceTranscript("")
      setError(
        event.error === "not-allowed"
          ? t(
              "Microphone access was blocked. Allow microphone access in your browser and try again.",
              "تم حظر الوصول إلى الميكروفون. اسمح بالوصول إليه في المتصفح ثم حاول مجددًا.",
            )
          : t(
              "Voice input stopped. You can continue by typing or try voice again.",
              "توقف الإدخال الصوتي. يمكنك المتابعة بالكتابة أو تجربة الصوت مجددًا.",
            ),
      )
      setCharacterState("sad")
    }

    restartRecognitionRef.current = () => {
      if (!voiceActiveRef.current || voiceBusyRef.current) return
      try {
        recognition.start()
        setVoiceListening(true)
        setCharacterState("listening")
      } catch {
        setVoiceListening(false)
      }
    }

    recognition.onend = () => {
      setVoiceListening(false)
      if (!voiceActiveRef.current || voiceBusyRef.current) return
      if (voiceRestartTimerRef.current !== null) {
        window.clearTimeout(voiceRestartTimerRef.current)
      }
      voiceRestartTimerRef.current = window.setTimeout(
        () => restartRecognitionRef.current(),
        450,
      )
    }

    return () => {
      voiceActiveRef.current = false
      voiceBusyRef.current = false
      recognitionRef.current = null
      restartRecognitionRef.current = () => {}
      if (voiceRestartTimerRef.current !== null) {
        window.clearTimeout(voiceRestartTimerRef.current)
        voiceRestartTimerRef.current = null
      }
      recognition.abort()
    }
  }, [lang, t])

  useEffect(() => {
    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(memories))
    } catch {
      // Browser-local memory is optional.
    }
  }, [memories])

  useEffect(() => {
    try {
      if (rememberDevice) {
        localStorage.setItem(
          PREFS_KEY,
          JSON.stringify({
            deep: deepThinking,
            paused: motionPaused,
            remember: true,
          }),
        )
      } else {
        localStorage.removeItem(PREFS_KEY)
      }
    } catch {
      // Preferences remain active for this render if storage is blocked.
    }
  }, [deepThinking, motionPaused, rememberDevice])

  useEffect(() => {
    if (!rootRef.current || motionPaused) return
    const context = gsap.context(() => {
      if (entered) {
        gsap.fromTo(".morphe-workspace__main", { autoAlpha: 0, y: 18 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.72,
          ease: "power3.out",
        })
      } else {
        gsap.fromTo(
          ".morphe-entry__card",
          { autoAlpha: 0, scale: 0.985, y: 18 },
          { autoAlpha: 1, scale: 1, y: 0, duration: 0.8, ease: "power3.out" },
        )
        gsap.fromTo(
          ".morphe-entry__intro > *, .morphe-entry__character, .morphe-entry__choices > button",
          { autoAlpha: 0, y: 22 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.075,
            delay: 0.15,
            ease: "power3.out",
          },
        )
      }
    }, rootRef)
    return () => context.revert()
  }, [entered, motionPaused])

  useEffect(() => {
    const previous = document.documentElement.style.overflow
    document.documentElement.style.overflow = "hidden"
    return () => {
      document.documentElement.style.overflow = previous
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current)
      }
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current)
      }
      const requestController = requestControllerRef.current
      requestControllerRef.current = null
      requestController?.abort()
      voiceActiveRef.current = false
      voiceBusyRef.current = false
      recognitionRef.current?.abort()
      if ("speechSynthesis" in window) window.speechSynthesis.cancel()
      if (voiceRestartTimerRef.current !== null) {
        window.clearTimeout(voiceRestartTimerRef.current)
      }
      if (responseTimerRef.current !== null) {
        window.clearTimeout(responseTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!entered) return
    window.requestAnimationFrame(() => workspaceMainRef.current?.focus())
  }, [entered])

  const chooseDestination = useCallback(
    (destination: Destination) => {
      if (transitionTarget) return

      const reduced =
        motionPaused ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches

      setTransitionTarget(destination)
      setGatewayCharacterState(destination === "morphe" ? "happy" : "guiding")

      const arrive = () => {
        if (destination === "morphe") {
          setEntered(true)
          settleTimerRef.current = window.setTimeout(
            () => setTransitionTarget(null),
            380,
          )
        } else {
          onExplore()
        }
      }

      if (reduced) {
        arrive()
        return
      }

      transitionTimerRef.current = window.setTimeout(arrive, 760)
    },
    [motionPaused, onExplore, transitionTarget],
  )

  const resumeVoice = useCallback(() => {
    if (!voiceActiveRef.current) return
    voiceBusyRef.current = false
    if (voiceRestartTimerRef.current !== null) {
      window.clearTimeout(voiceRestartTimerRef.current)
    }
    voiceRestartTimerRef.current = window.setTimeout(
      () => restartRecognitionRef.current(),
      450,
    )
  }, [])

  const stopVoice = useCallback(() => {
    voiceActiveRef.current = false
    voiceBusyRef.current = false
    setVoiceActive(false)
    setVoiceListening(false)
    setVoiceTranscript("")
    if (voiceRestartTimerRef.current !== null) {
      window.clearTimeout(voiceRestartTimerRef.current)
      voiceRestartTimerRef.current = null
    }
    recognitionRef.current?.abort()
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
    setCharacterState("idle")
  }, [])

  const startVoice = useCallback(() => {
    const recognition = recognitionRef.current
    if (!recognition) {
      setError(
        t(
          "Live voice is not supported in this browser. You can still chat by typing.",
          "المحادثة الصوتية المباشرة غير مدعومة في هذا المتصفح. يمكنك متابعة المحادثة بالكتابة.",
        ),
      )
      return
    }

    setError("")
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
    recognition.lang = lang === "ar" ? "ar-EG" : "en-US"
    recognition.continuous = true
    recognition.interimResults = true
    voiceActiveRef.current = true
    voiceBusyRef.current = false
    setVoiceActive(true)
    setCharacterState("listening")
    try {
      recognition.start()
      setVoiceListening(true)
    } catch {
      voiceActiveRef.current = false
      setVoiceActive(false)
      setVoiceListening(false)
      setError(
        t(
          "The microphone could not start. Check browser permission and try again.",
          "تعذّر تشغيل الميكروفون. تحقّق من أذونات المتصفح ثم حاول مجددًا.",
        ),
      )
    }
  }, [lang, t])

  useEffect(() => {
    endRef.current?.scrollIntoView?.({
      behavior: motionPaused ? "auto" : "smooth",
      block: "end",
    })
  }, [messages, sending, motionPaused])

  const userMessageCount = useMemo(
    () => messages.filter((message) => message.role === "user").length,
    [messages],
  )
  const activeConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation.id === activeConversationId,
      ) ?? null,
    [activeConversationId, conversations],
  )
  const persistArchive = useCallback(
    (items: SavedConversation[]) => {
      if (!archiveLoaded) return
      if (!archiveWritableRef.current) return
      try {
        localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(items))
        setPersistenceError("")
      } catch {
        setPersistenceError(
          t(
            "Could not save this conversation on the device. Free browser storage and try again.",
            "تعذّر حفظ هذه المحادثة على الجهاز. أفرغ مساحة من تخزين المتصفح ثم حاول مجددًا.",
          ),
        )
      }
    },
    [archiveLoaded, t],
  )

  const commitConversationMessages = useCallback(
    (nextMessages: Message[], nextSessionId: string | null) => {
      let id = activeConversationIdRef.current
      if (!id) {
        id = crypto.randomUUID()
        activeConversationIdRef.current = id
        setActiveConversationId(id)
      }

      const result = upsertSavedConversation(
        conversationsRef.current,
        id,
        nextMessages,
        nextSessionId,
        lang,
        new Date().toISOString(),
        () => crypto.randomUUID(),
      )
      conversationsRef.current = result.conversations
      setConversations(result.conversations)
      setMessages(result.conversation.messages)
      setSessionId(nextSessionId)

      try {
        sessionStorage.setItem(ACTIVE_CONVERSATION_KEY, id)
        sessionStorage.setItem(
          THREAD_KEY,
          JSON.stringify(result.conversation.messages),
        )
        if (nextSessionId) sessionStorage.setItem(SESSION_KEY, nextSessionId)
        else sessionStorage.removeItem(SESSION_KEY)
      } catch {
        setPersistenceError(
          t(
            "The active chat could not be restored after leaving this page.",
            "حُفظت المحادثة في هذا المتصفح، لكن تعذّرت استعادة جلستها النشطة.",
          ),
        )
      }
      persistArchive(result.conversations)
    },
    [lang, persistArchive, t],
  )

  const newConversation = useCallback(() => {
    const requestController = requestControllerRef.current
    requestControllerRef.current = null
    requestController?.abort()
    stopVoice()
    setSending(false)
    if (responseTimerRef.current !== null) {
      window.clearTimeout(responseTimerRef.current)
      responseTimerRef.current = null
    }
    setMessages([])
    setSessionId(null)
    setInput("")
    setAttachments([])
    setError("")
    setCharacterState("idle")
    setConfirmClear(false)
    setView("chat")
    activeConversationIdRef.current = null
    setActiveConversationId(null)
    try {
      sessionStorage.removeItem(THREAD_KEY)
      sessionStorage.removeItem(SESSION_KEY)
      sessionStorage.setItem(ACTIVE_CONVERSATION_KEY, "")
    } catch {
      setPersistenceError(
        t(
          "The new chat is ready, but this browser could not save its active-chat marker. It may reopen the previous chat after refresh.",
          "المحادثة الجديدة جاهزة، لكن تعذّر على المتصفح حفظ مؤشرها. قد يعيد فتح المحادثة السابقة بعد التحديث.",
        ),
      )
    }
  }, [stopVoice, t])

  const openConversation = (conversation: SavedConversation) => {
    requestControllerRef.current?.abort()
    requestControllerRef.current = null
    stopVoice()
    setSending(false)
    if (responseTimerRef.current !== null) {
      window.clearTimeout(responseTimerRef.current)
      responseTimerRef.current = null
    }

    activeConversationIdRef.current = conversation.id
    setActiveConversationId(conversation.id)
    setSessionId(conversation.sessionId)
    setMessages(conversation.messages)
    setInput("")
    setAttachments([])
    setError("")
    setCharacterState("idle")
    setConfirmClear(false)
    setView("chat")
    setSidebarOpen(false)
    try {
      sessionStorage.setItem(ACTIVE_CONVERSATION_KEY, conversation.id)
      sessionStorage.setItem(THREAD_KEY, JSON.stringify(conversation.messages))
      if (conversation.sessionId) {
        sessionStorage.setItem(SESSION_KEY, conversation.sessionId)
      } else {
        sessionStorage.removeItem(SESSION_KEY)
      }
    } catch {
      setPersistenceError(
        t(
          "This browser could not restore the active chat after leaving this page.",
          "تعذّرت استعادة المحادثة النشطة بعد مغادرة هذه الصفحة.",
        ),
      )
    }
  }

  const restoreCheckpoint = (
    conversationId: string,
    restorePointId: string,
  ) => {
    const saved = conversationsRef.current.find(
      (conversation) => conversation.id === conversationId,
    )
    const point = saved?.restorePoints.find(
      (restorePoint) => restorePoint.id === restorePointId,
    )
    if (!saved || !point) return

    requestControllerRef.current?.abort()
    requestControllerRef.current = null
    stopVoice()
    setSending(false)
    if (responseTimerRef.current !== null) {
      window.clearTimeout(responseTimerRef.current)
      responseTimerRef.current = null
    }

    const beforeRestore = addConversationRestorePoint(
      saved,
      "before-restore",
      new Date().toISOString(),
      () => crypto.randomUUID(),
    )
    const restored = restoreConversationPoint(
      beforeRestore,
      point,
      new Date().toISOString(),
    )
    const next = conversationsRef.current
      .map((conversation) =>
        conversation.id === conversationId ? restored : conversation,
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    conversationsRef.current = next
    setConversations(next)
    setActiveConversationId(conversationId)
    activeConversationIdRef.current = conversationId
    setMessages(restored.messages)
    setSessionId(restored.sessionId)
    setInput("")
    setAttachments([])
    setError("")
    setCharacterState("idle")
    setView("chat")
    setSidebarOpen(false)
    setConfirmClear(false)
    persistArchive(next)
    try {
      sessionStorage.setItem(ACTIVE_CONVERSATION_KEY, conversationId)
      sessionStorage.setItem(THREAD_KEY, JSON.stringify(restored.messages))
      if (restored.sessionId) {
        sessionStorage.setItem(SESSION_KEY, restored.sessionId)
      } else {
        sessionStorage.removeItem(SESSION_KEY)
      }
    } catch {
      setPersistenceError(
        t(
          "The restore point was loaded, but this browser could not save the active session.",
          "تم تحميل نقطة الاستعادة، لكن تعذّر على المتصفح حفظ الجلسة النشطة.",
        ),
      )
    }
  }

  const deleteSavedConversation = (conversationId: string) => {
    const next = conversationsRef.current.filter(
      (conversation) => conversation.id !== conversationId,
    )
    conversationsRef.current = next
    setConversations(next)
    persistArchive(next)
    if (activeConversationIdRef.current === conversationId) newConversation()
  }

  const forgetCurrentConversation = () => {
    if (activeConversationIdRef.current) {
      deleteSavedConversation(activeConversationIdRef.current)
    } else {
      newConversation()
    }
  }

  const send = useCallback(
    async (value?: string) => {
      const text = (value ?? input).trim()
      if ((!text && attachments.length === 0) || sending) return

      if (voiceActiveRef.current) {
        voiceBusyRef.current = true
        setVoiceListening(false)
        setVoiceTranscript("")
        recognitionRef.current?.stop()
      }

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: text || t("Shared an attachment", "تمت مشاركة مرفق"),
      }
      const historyWithUser = [...messages, userMessage]
      commitConversationMessages(historyWithUser, sessionId)
      setInput("")
      setError("")
      setSending(true)
      setCharacterState("thinking")
      setFlightSequence((sequence) => sequence + 1)

      const files = attachments
      setAttachments([])
      const controller = new AbortController()
      requestControllerRef.current = controller
      if (responseTimerRef.current !== null) {
        window.clearTimeout(responseTimerRef.current)
        responseTimerRef.current = null
      }

      try {
        const response = await api.morpheChat(
          sessionId,
          userMessage.content,
          lang,
          deepThinking,
          files,
          undefined,
          controller.signal,
        )
        if (controller.signal.aborted) return
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "morphe",
          content: response.reply,
          citations: response.citations,
        }
        commitConversationMessages(
          [...historyWithUser, assistantMessage],
          response.session_id,
        )

        let spoken = false
        if (voiceActiveRef.current && "speechSynthesis" in window) {
          try {
            const utterance = new SpeechSynthesisUtterance(response.reply)
            utterance.lang = lang === "ar" ? "ar-EG" : "en-US"
            const languagePrefix = lang === "ar" ? "ar" : "en"
            const voice = window.speechSynthesis
              .getVoices()
              .find((candidate) =>
                candidate.lang.toLowerCase().startsWith(languagePrefix),
              )
            if (voice) utterance.voice = voice
            utterance.onstart = () => setCharacterState("speaking")
            utterance.onend = () => {
              setCharacterState("listening")
              resumeVoice()
            }
            utterance.onerror = () => {
              setCharacterState("listening")
              resumeVoice()
            }
            window.speechSynthesis.cancel()
            window.speechSynthesis.speak(utterance)
            setCharacterState("speaking")
            spoken = true
          } catch {
            spoken = false
          }
        }

        if (!spoken) {
          setCharacterState(voiceActiveRef.current ? "listening" : "speaking")
          if (voiceActiveRef.current) resumeVoice()
          else {
            const speakingMs = Math.min(
              5_000,
              Math.max(1_400, response.reply.trim().length * 34),
            )
            responseTimerRef.current = window.setTimeout(() => {
              setCharacterState("happy")
              responseTimerRef.current = window.setTimeout(() => {
                setCharacterState("idle")
                responseTimerRef.current = null
              }, 900)
            }, speakingMs)
          }
        }
      } catch {
        if (controller.signal.aborted) return
        setError(
          t(
            "Morphe could not reach the TerraMorph knowledge service. Try again.",
            "تعذّر على مورفي الوصول إلى خدمة معرفة تيرامورف. حاول مرة أخرى.",
          ),
        )
        if (voiceActiveRef.current) {
          setCharacterState("listening")
          resumeVoice()
        } else {
          setCharacterState("sad")
          responseTimerRef.current = window.setTimeout(() => {
            setCharacterState("idle")
            responseTimerRef.current = null
          }, 1_800)
        }
      } finally {
        if (requestControllerRef.current === controller) {
          requestControllerRef.current = null
          setSending(false)
        }
      }
    },
    [
      attachments,
      commitConversationMessages,
      deepThinking,
      input,
      lang,
      messages,
      resumeVoice,
      sending,
      sessionId,
      t,
    ],
  )

  useEffect(() => {
    sendRef.current = (text) => {
      void send(text)
    }
  }, [send])

  const stopResponse = () => {
    requestControllerRef.current?.abort()
    if (voiceActiveRef.current) {
      setCharacterState("listening")
      resumeVoice()
    } else {
      setCharacterState("paused")
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void send()
  }

  const onComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      void send()
    }
  }

  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, 3)
    const mapped = await Promise.all(
      files.map(async (file): Promise<MorpheChatAttachment> => {
        const textLike =
          file.type.startsWith("text/") ||
          /\.(txt|md|json|csv|xml|ya?ml)$/i.test(file.name)
        return {
          name: file.name,
          type: file.type || undefined,
          size: file.size,
          text:
            textLike && file.size <= 200_000
              ? (await file.text()).slice(0, 6000)
              : undefined,
        }
      }),
    )
    setAttachments(mapped)
    event.target.value = ""
  }

  const switchView = (next: WorkspaceView) => {
    if (next !== "chat" && voiceActiveRef.current) stopVoice()
    setView(next)
    setSidebarOpen(false)
  }

  return (
    <div
      ref={rootRef}
      className="morphe-experience"
      data-paused={motionPaused || undefined}
      data-focused={
        sending ||
        voiceActive ||
        characterState === "thinking" ||
        characterState === "speaking" ||
        undefined
      }
      data-voice-active={voiceActive || undefined}
      data-transition={transitionTarget ?? undefined}
      data-entered={entered || undefined}
      dir={ar ? "rtl" : "ltr"}
    >
      <div className="morphe-experience__ambient" aria-hidden="true" />
      <div className="morphe-experience__depth" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      {entered && view === "chat" && flightSequence > 0 ? (
        <MorpheFlight
          key={flightSequence}
          sequence={flightSequence}
          paused={motionPaused}
          rtl={ar}
        />
      ) : null}

      {!entered ? (
        <main
          className="morphe-entry"
          aria-busy={transitionTarget ? true : undefined}
        >
          <section
            className="morphe-entry__card"
            aria-labelledby="morphe-entry-title"
          >
            <div className="morphe-entry__brand">
              <span>TerraMorph</span>
              <span>{t("Leverage For Good.", "رافعة من أجل الخير.")}</span>
            </div>

            <div className="morphe-entry__intro">
              <p className="morphe-eyebrow">
                {t("TerraMorph intelligence", "ذكاء تيرامورف")}
              </p>
              <h1 id="morphe-entry-title">
                {t("Meet", "تعرّف إلى")} <em>Morphe</em>
                {t(", your guide to TerraMorph.", "، دليلك إلى تيرامورف.")}
              </h1>
              <p>
                {t(
                  "Morphe is TerraMorph's AI guide. Ask questions about our work, explore the right service and find a clear next step. Prefer to browse independently? The full site is one click away.",
                  "مورفي هو دليلك الذكي إلى TerraMorph. اطرح أسئلتك حول عملنا، واستكشف الخدمة المناسبة، وحدد الخطوة التالية بوضوح. تفضّل التصفح بنفسك؟ الموقع الكامل على بُعد نقرة.",
                )}
              </p>
            </div>

            <div className="morphe-entry__character">
              <MorpheCharacter state={gatewayCharacterState} />
              <div>
                <span>{t("Morphe is ready", "مورفي جاهز")}</span>
                <p>
                  {t(
                    "A calm intelligence for complex questions.",
                    "ذكاء هادئ للأسئلة المعقدة.",
                  )}
                </p>
              </div>
            </div>

            <div className="morphe-entry__choices">
              <button
                type="button"
                data-destination="morphe"
                data-selected={transitionTarget === "morphe" || undefined}
                onClick={() => chooseDestination("morphe")}
                onPointerEnter={() => setGatewayCharacterState("listening")}
                onPointerLeave={() => setGatewayCharacterState("idle")}
                onFocus={() => setGatewayCharacterState("listening")}
                onBlur={() => setGatewayCharacterState("idle")}
                disabled={Boolean(transitionTarget)}
              >
                <span className="morphe-choice__index">
                  01 / {t("Intelligence", "الذكاء")}
                </span>
                <strong>{t("Enter with Morphe", "ادخل مع مورفي")}</strong>
                <span>
                  {t(
                    "A dedicated workspace for questions, research, memory and guided discovery.",
                    "مساحة مخصصة للأسئلة والبحث والذاكرة والاستكشاف الموجّه.",
                  )}
                </span>
                <span className="morphe-choice__action">
                  {t("Open Morphe", "افتح مورفي")} <ArrowUpRight size={15} />
                </span>
              </button>
              <button
                type="button"
                data-destination="site"
                data-selected={transitionTarget === "site" || undefined}
                onClick={() => chooseDestination("site")}
                disabled={Boolean(transitionTarget)}
              >
                <span className="morphe-choice__index">
                  02 / {t("Exploration", "الاستكشاف")}
                </span>
                <strong>{t("Explore TerraMorph", "استكشف تيرامورف")}</strong>
                <span>
                  {t(
                    "Explore TerraMorph's work, approach, services and ways to collaborate.",
                    "استكشف أعمال TerraMorph ونهجها وخدماتها وسبل التعاون معها.",
                  )}
                </span>
                <span className="morphe-choice__action">
                  {t("Open the website", "افتح الموقع")}{" "}
                  <ArrowUpRight size={15} />
                </span>
              </button>
            </div>

            <p className="morphe-entry__footer">
              {t("One TerraMorph · Two experiences", "تيرامورف واحد · تجربتان")}
            </p>
          </section>
        </main>
      ) : (
        <main className="morphe-workspace">
          <aside
            className="morphe-workspace__sidebar"
            data-open={sidebarOpen || undefined}
            aria-label={t(
              "Morphe workspace navigation",
              "تنقل مساحة عمل مورفي",
            )}
          >
            <div className="morphe-workspace__identity">
              <button
                type="button"
                className="morphe-workspace__close-mobile"
                onClick={() => setSidebarOpen(false)}
                aria-label={t("Close navigation", "إغلاق التنقل")}
              >
                <X size={20} />
              </button>
              <div className="morphe-workspace__identity-mark">
                <MorpheCharacter
                  state={sending ? "thinking" : "listening"}
                  compact
                />
                <span>
                  <strong>MORPHE</strong>
                  <small>{t("TerraMorph Intelligence", "ذكاء تيرامورف")}</small>
                </span>
              </div>
            </div>

            <button
              type="button"
              className="morphe-workspace__new"
              onClick={newConversation}
            >
              <Plus size={17} />
              {t("New conversation", "محادثة جديدة")}
            </button>

            <nav className="morphe-workspace__nav">
              <button
                type="button"
                data-active={view === "chat" || undefined}
                onClick={() => switchView("chat")}
              >
                <MessageSquare size={17} />
                {t("Conversation", "المحادثة")}
                <span>{userMessageCount ? 1 : 0}</span>
              </button>
              <button
                type="button"
                data-active={view === "memory" || undefined}
                onClick={() => switchView("memory")}
              >
                <Brain size={17} />
                {t("Conversation memory", "ذاكرة المحادثات")}
                <span>{conversations.length}</span>
              </button>
              <button
                type="button"
                data-active={view === "settings" || undefined}
                onClick={() => switchView("settings")}
              >
                <Settings size={17} />
                {t("Settings", "الإعدادات")}
              </button>
            </nav>

            <div className="morphe-workspace__recent">
              <span>{t("Recent conversations", "المحادثات الأخيرة")}</span>
              {conversations.length ? (
                conversations.slice(0, 4).map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    data-active={
                      conversation.id === activeConversationId || undefined
                    }
                    onClick={() => openConversation(conversation)}
                    aria-label={`${t("Open conversation", "افتح المحادثة")}: ${conversation.title}`}
                  >
                    <i aria-hidden="true" />
                    <span>
                      <strong>{conversation.title}</strong>
                      <small>
                        {t(
                          `${conversation.totalMessages} saved messages`,
                          `${conversation.totalMessages} رسائل محفوظة`,
                        )}
                      </small>
                    </span>
                  </button>
                ))
              ) : (
                <p>
                  {t(
                    "Your conversations will appear here.",
                    "ستظهر محادثاتك هنا.",
                  )}
                </p>
              )}
            </div>

            <button
              type="button"
              className="morphe-workspace__profile"
              onClick={() => switchView("settings")}
            >
              <span>TM</span>
              <span>
                <strong>{t("Guest workspace", "مساحة ضيف")}</strong>
                <small>
                  {t(
                    "Saved on this device · Guest",
                    "محفوظة على هذا الجهاز · ضيف",
                  )}
                </small>
              </span>
              <Settings size={16} />
            </button>
          </aside>

          {sidebarOpen ? (
            <button
              type="button"
              className="morphe-workspace__scrim"
              aria-label={t("Close navigation", "إغلاق التنقل")}
              onClick={() => setSidebarOpen(false)}
            />
          ) : null}

          <section
            ref={workspaceMainRef}
            className="morphe-workspace__main"
            tabIndex={-1}
          >
            <header className="morphe-workspace__header">
              <button
                type="button"
                className="morphe-workspace__menu"
                onClick={() => setSidebarOpen(true)}
                aria-label={t("Open navigation", "فتح التنقل")}
              >
                <Menu size={20} />
              </button>
              <p>
                MORPHE /{" "}
                <strong>
                  {view === "chat"
                    ? (activeConversation?.title ??
                      t("New conversation", "محادثة جديدة"))
                    : view === "memory"
                      ? t("Conversation memory", "ذاكرة المحادثات")
                      : t("Settings", "الإعدادات")}
                </strong>
              </p>
              <div>
                <button type="button" onClick={() => switchView("memory")}>
                  <Brain size={15} />
                  {t("Memory", "الذاكرة")}
                </button>
                <button
                  type="button"
                  onClick={() => setMotionPaused((value) => !value)}
                >
                  {motionPaused ? <Play size={15} /> : <Pause size={15} />}
                  {motionPaused
                    ? t("Resume motion", "استئناف الحركة")
                    : t("Pause motion", "إيقاف الحركة")}
                </button>
                <button type="button" onClick={onExplore}>
                  {t("Main website", "الموقع الرئيسي")}
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </header>

            {persistenceError ? (
              <p className="morphe-workspace__storage-alert" role="alert">
                {persistenceError}
              </p>
            ) : null}

            {view === "chat" ? (
              <div className="morphe-chat">
                <div className="morphe-chat__scroll">
                  {activeConversation?.compactedMessageCount ? (
                    <aside className="morphe-chat__compacted">
                      <p>
                        {t(
                          `${activeConversation.compactedMessageCount} older messages were compacted. Restore points are available in conversation memory.`,
                          `تم ضغط ${activeConversation.compactedMessageCount} رسائل أقدم. تتوفر نقاط الاستعادة في ذاكرة المحادثات.`,
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => switchView("memory")}
                      >
                        {t("View restore points", "عرض نقاط الاستعادة")}
                      </button>
                    </aside>
                  ) : null}
                  {!messages.length ? (
                    <section className="morphe-chat__welcome">
                      <div className="morphe-chat__welcome-hero">
                        <span className="morphe-chat__character">
                          <MorpheCharacter
                            state={characterState}
                            paused={motionPaused}
                          />
                        </span>
                        <div>
                          <p className="morphe-character-status" role="status">
                            {CHARACTER_STATUS[characterState][lang]}
                          </p>
                          <p className="morphe-eyebrow">
                            {t(
                              "TerraMorph Intelligence · Workspace",
                              "ذكاء تيرامورف · مساحة العمل",
                            )}
                          </p>
                          <h1>
                            {t("Good evening.", "مساء الخير.")}
                            <br />
                            {t("What shall we explore?", "ماذا سنستكشف؟")}
                          </h1>
                          <p>
                            {t(
                              "Research, understand, and navigate TerraMorph with a little more intelligence.",
                              "ابحث وافهم وتنقّل في تيرامورف بقدر أكبر من الذكاء.",
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="morphe-chat__starters">
                        {starterPrompts[lang].map((prompt) => (
                          <button
                            type="button"
                            key={prompt.label}
                            onClick={() => void send(prompt.label)}
                          >
                            <span>{prompt.label}</span>
                            <small>
                              {prompt.meta} <ArrowUpRight size={13} />
                            </small>
                          </button>
                        ))}
                      </div>
                    </section>
                  ) : (
                    <div className="morphe-chat__thread" aria-live="polite">
                      <div className="morphe-chat__companion">
                        <span className="morphe-chat__companion-character">
                          <MorpheCharacter
                            state={characterState}
                            paused={motionPaused}
                          />
                        </span>
                        <span role="status">
                          {CHARACTER_STATUS[characterState][lang]}
                        </span>
                      </div>
                      {messages.map((message) => (
                        <article key={message.id} data-role={message.role}>
                          <span>
                            {message.role === "morphe" &&
                            message.id === messages[messages.length - 1]?.id &&
                            (characterState === "speaking" ||
                              characterState === "happy") ? (
                              <MorpheCharacter state={characterState} compact />
                            ) : null}
                            {message.role === "user"
                              ? t("You", "أنت")
                              : "Morphe"}
                          </span>
                          <div>
                            <p>{message.content}</p>
                            {message.citations?.length ? (
                              <section
                                className="morphe-chat__references"
                                aria-label={t("References", "المراجع")}
                              >
                                <strong>{t("References", "المراجع")}</strong>
                                <ol>
                                  {message.citations.map((citation) => (
                                    <li key={citation.id}>
                                      {citation.url ? (
                                        <a
                                          href={citation.url}
                                          target="_blank"
                                          rel="noreferrer"
                                        >
                                          {citation.title}
                                        </a>
                                      ) : (
                                        citation.title
                                      )}
                                    </li>
                                  ))}
                                </ol>
                              </section>
                            ) : null}
                          </div>
                        </article>
                      ))}
                      {sending ? (
                        <article data-role="morphe" data-thinking>
                          <span>Morphe</span>
                          <div>
                            <p>
                              {t(
                                "Reading across TerraMorph’s knowledge…",
                                "أقرأ عبر معرفة تيرامورف…",
                              )}
                            </p>
                          </div>
                        </article>
                      ) : null}
                      <div ref={endRef} />
                    </div>
                  )}
                </div>

                <form className="morphe-composer" onSubmit={onSubmit}>
                  {voiceActive ? (
                    <div className="morphe-voice-status" role="status">
                      <span
                        className={`morphe-voice-status__pulse${
                          voiceListening ? " is-listening" : ""
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        <strong>
                          {voiceListening
                            ? t("Listening", "أستمع إليك")
                            : sending
                              ? t("Morphe is thinking", "مورفي يفكر")
                              : t(
                                  "Voice conversation on",
                                  "المحادثة الصوتية مفعّلة",
                                )}
                        </strong>
                        <small>
                          {voiceTranscript ||
                            t(
                              "Speak naturally. Morphe will reply aloud, then listen again.",
                              "تحدث بطبيعتك. سيرد مورفي بصوت مسموع ثم سيستمع مجددًا.",
                            )}
                        </small>
                      </span>
                    </div>
                  ) : null}
                  {attachments.length ? (
                    <div className="morphe-composer__attachments">
                      {attachments.map((attachment) => (
                        <span key={attachment.name}>
                          {attachment.name}
                          <button
                            type="button"
                            onClick={() =>
                              setAttachments((current) =>
                                current.filter((item) => item !== attachment),
                              )
                            }
                            aria-label={t("Remove attachment", "إزالة المرفق")}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="morphe-composer__box">
                    <label htmlFor="morphe-message">
                      {t("Ask Morphe", "اسأل مورفي")}
                    </label>
                    <textarea
                      id="morphe-message"
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      onFocus={() => setCharacterState("listening")}
                      onBlur={() => {
                        if (!sending) setCharacterState("idle")
                      }}
                      onKeyDown={onComposerKeyDown}
                      placeholder={t(
                        "Ask about TerraMorph's work, methods, services or partnerships…",
                        "اسأل عن أعمال TerraMorph أو منهجيتها أو خدماتها أو الشراكات…",
                      )}
                      rows={2}
                      disabled={sending}
                    />
                    <div>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        aria-label={t("Attach a file", "إرفاق ملف")}
                      >
                        <Paperclip size={17} />
                        {t("Attach", "إرفاق")}
                      </button>
                      <button
                        type="button"
                        className="morphe-composer__voice"
                        data-active={voiceActive || undefined}
                        onClick={voiceActive ? stopVoice : startVoice}
                        disabled={!voiceSupported && !voiceActive}
                        aria-pressed={voiceActive}
                        aria-label={
                          voiceActive
                            ? t(
                                "End voice conversation",
                                "إنهاء المحادثة الصوتية",
                              )
                            : t(
                                "Start voice conversation",
                                "بدء المحادثة الصوتية",
                              )
                        }
                        title={
                          voiceActive
                            ? t(
                                "End voice conversation",
                                "إنهاء المحادثة الصوتية",
                              )
                            : voiceSupported
                              ? t(
                                  "Start live voice conversation",
                                  "بدء المحادثة الصوتية المباشرة",
                                )
                              : t(
                                  "Live voice is not supported in this browser",
                                  "المحادثة الصوتية غير مدعومة في هذا المتصفح",
                                )
                        }
                      >
                        {voiceActive ? <MicOff size={17} /> : <Mic size={17} />}
                        {voiceActive
                          ? t("End voice", "إنهاء الصوت")
                          : t("Voice", "صوت")}
                      </button>
                      <button
                        type="button"
                        data-active={deepThinking || undefined}
                        onClick={() => setDeepThinking((value) => !value)}
                        aria-pressed={deepThinking}
                      >
                        <Brain size={17} />
                        {t("Deep Thinking", "تفكير عميق")}
                      </button>
                      {sending ? (
                        <button
                          type="button"
                          className="morphe-composer__send"
                          onClick={stopResponse}
                          aria-label={t(
                            "Stop Morphe response",
                            "إيقاف استجابة مورفي",
                          )}
                          title={t("Stop response", "إيقاف الاستجابة")}
                        >
                          <Square size={15} />
                        </button>
                      ) : (
                        <button
                          type="submit"
                          className="morphe-composer__send"
                          disabled={!input.trim() && !attachments.length}
                          aria-label={t("Send message", "إرسال الرسالة")}
                        >
                          <ArrowUp size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    hidden
                    accept="image/*,.txt,.md,.json,.csv,.xml,.yaml,.yml,.pdf"
                    onChange={(event) => void onFiles(event)}
                  />
                  {error ? (
                    <p className="morphe-composer__error" role="alert">
                      {error}
                    </p>
                  ) : null}
                  <p className="morphe-composer__voice-note">
                    {voiceSupported
                      ? t(
                          "Voice starts only when you activate it. Speech recognition is handled by your browser and may use its speech service.",
                          "يبدأ الصوت عند تفعيله فقط. يتولى المتصفح التعرّف على الكلام وقد يستخدم خدمة الصوت التابعة له.",
                        )
                      : t(
                          "Live voice is unavailable in this browser; text chat remains available.",
                          "المحادثة الصوتية غير متاحة في هذا المتصفح؛ ويمكنك استخدام المحادثة النصية.",
                        )}
                  </p>
                  <p className="morphe-composer__notice">
                    {t(
                      "TerraMorph knowledge response · Verify important information against approved sources.",
                      "استجابة من معرفة تيرامورف · تحقّق من المعلومات المهمة عبر المصادر المعتمدة.",
                    )}
                  </p>
                </form>
              </div>
            ) : null}

            {view === "memory" ? (
              <section
                className="morphe-workspace__view"
                aria-labelledby="memory-title"
              >
                <p className="morphe-eyebrow">
                  {t("Your context · Under your control", "سياقك · تحت سيطرتك")}
                </p>
                <h1 id="memory-title">
                  {t("Conversation memory", "ذاكرة المحادثات")}
                </h1>
                <p>
                  {t(
                    "Morphe automatically saves each conversation using the title from your first message. You do not need to add it manually.",
                    "يحفظ مورفي كل محادثة تلقائياً بعنوان مستمد من رسالتك الأولى. لا حاجة لإضافتها يدوياً.",
                  )}
                </p>

                <div className="morphe-conversation-library">
                  {conversations.length ? (
                    conversations.map((conversation) => (
                      <article
                        key={conversation.id}
                        className="morphe-conversation-card"
                      >
                        <div className="morphe-conversation-card__heading">
                          <button
                            type="button"
                            onClick={() => openConversation(conversation)}
                            aria-label={`${t("Open conversation", "افتح المحادثة")}: ${conversation.title}`}
                          >
                            <strong>{conversation.title}</strong>
                            <small>
                              {t(
                                `${conversation.totalMessages} messages · last saved ${new Date(conversation.updatedAt).toLocaleString("en-US")}`,
                                `${conversation.totalMessages} رسائل · آخر حفظ ${new Date(conversation.updatedAt).toLocaleString("ar-EG")}`,
                              )}
                            </small>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              deleteSavedConversation(conversation.id)
                            }
                            aria-label={`${t("Delete saved conversation", "احذف المحادثة المحفوظة")}: ${conversation.title}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {conversation.compactedMessageCount ? (
                          <p className="morphe-conversation-card__compacted">
                            {t(
                              `${conversation.compactedMessageCount} older messages were compacted; restore points keep them recoverable.`,
                              `تم ضغط ${conversation.compactedMessageCount} رسائل أقدم؛ وتحفظ نقاط الاستعادة إمكانية استرجاعها.`,
                            )}
                          </p>
                        ) : null}

                        {conversation.restorePoints.length ? (
                          <div className="morphe-conversation-card__points">
                            <strong>
                              {t("Restore points", "نقاط الاستعادة")}
                            </strong>
                            {conversation.restorePoints.map((point) => (
                              <div key={point.id}>
                                <span>
                                  <b>
                                    {point.reason === "compaction"
                                      ? t(
                                          "Before compaction",
                                          "قبل ضغط المحادثة",
                                        )
                                      : point.reason === "before-restore"
                                        ? t("Before restore", "قبل الاستعادة")
                                        : t(
                                            "Automatic backup",
                                            "نسخة احتياطية تلقائية",
                                          )}
                                  </b>
                                  <small>
                                    {t(
                                      `${point.messageCount} messages · ${new Date(point.createdAt).toLocaleString("en-US")}`,
                                      `${point.messageCount} رسائل · ${new Date(point.createdAt).toLocaleString("ar-EG")}`,
                                    )}
                                  </small>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    restoreCheckpoint(conversation.id, point.id)
                                  }
                                  aria-label={`${t("Restore point for", "استعد نقطة")}: ${conversation.title}`}
                                >
                                  {t("Restore", "استعادة")}
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </article>
                    ))
                  ) : (
                    <p className="morphe-memory-list__empty">
                      {t(
                        "Your conversations will be saved here automatically after your first message.",
                        "ستُحفظ محادثاتك هنا تلقائياً بعد رسالتك الأولى.",
                      )}
                    </p>
                  )}
                </div>

                <div className="morphe-memory-list">
                  <h2>{t("Previously saved notes", "ملاحظات محفوظة سابقاً")}</h2>
                  <p>
                    {t(
                      "These existing notes stay on this device. Conversation memory is saved automatically above.",
                      "تبقى هذه الملاحظات الموجودة على هذا الجهاز. وتُحفظ ذاكرة المحادثات تلقائياً أعلاه.",
                    )}
                  </p>
                  {memories.length ? (
                    memories.map((memory, index) => (
                      <article key={`${memory}-${index}`}>
                        <Check size={17} />
                        <p>{memory}</p>
                        <button
                          type="button"
                          onClick={() =>
                            setMemories((current) =>
                              current.filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                            )
                          }
                          aria-label={t(
                            "Forget this detail",
                            "نسيان هذا التفصيل",
                          )}
                        >
                          <Trash2 size={16} />
                        </button>
                      </article>
                    ))
                  ) : (
                    <p className="morphe-memory-list__empty">
                      {t("No saved details yet.", "لا توجد تفاصيل محفوظة بعد.")}
                    </p>
                  )}
                </div>

                <aside className="morphe-workspace__privacy">
                  <strong>
                    {t("Privacy in this release", "الخصوصية في هذا الإصدار")}
                  </strong>
                  <p>
                    {t(
                      "The latest 12 conversation titles, transcripts and up to 3 restore points each are stored in this browser only. They are not synced to an account; clearing this browser's site data removes them.",
                      "تُخزّن أحدث 12 محادثة ونصوصها وما يصل إلى 3 نقاط استعادة لكل محادثة في هذا المتصفح فقط. لا تتم مزامنتها مع حساب، وسيؤدي مسح بيانات الموقع إلى حذفها.",
                    )}
                  </p>
                </aside>
              </section>
            ) : null}

            {view === "settings" ? (
              <section
                className="morphe-workspace__view"
                aria-labelledby="settings-title"
              >
                <p className="morphe-eyebrow">
                  {t("Workspace preferences", "تفضيلات مساحة العمل")}
                </p>
                <h1 id="settings-title">{t("Settings", "الإعدادات")}</h1>
                <p>
                  {t(
                    "Adjust how Morphe feels and how this prototype behaves on this device.",
                    "اضبط طريقة عمل مورفي وسلوك هذا النموذج على هذا الجهاز.",
                  )}
                </p>

                <div className="morphe-settings">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={deepThinking}
                    onClick={() => setDeepThinking((value) => !value)}
                  >
                    <span>
                      <strong>{t("Deep Thinking", "تفكير عميق")}</strong>
                      <small>
                        {t(
                          "Search approved sources when forming a response.",
                          "ابحث في المصادر المعتمدة عند صياغة الاستجابة.",
                        )}
                      </small>
                    </span>
                    <i data-on={deepThinking || undefined} />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={motionPaused}
                    onClick={() => setMotionPaused((value) => !value)}
                  >
                    <span>
                      <strong>
                        {t("Pause background motion", "إيقاف حركة الخلفية")}
                      </strong>
                      <small>
                        {t(
                          "Freeze the ambient field and transitions.",
                          "جمّد المجال المحيط والانتقالات.",
                        )}
                      </small>
                    </span>
                    <i data-on={motionPaused || undefined} />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rememberDevice}
                    onClick={() => setRememberDevice((value) => !value)}
                  >
                    <span>
                      <strong>
                        {t("Remember this device", "تذكّر هذا الجهاز")}
                      </strong>
                      <small>
                        {t(
                          "Keep workspace preferences in this browser.",
                          "احتفظ بتفضيلات مساحة العمل في هذا المتصفح.",
                        )}
                      </small>
                    </span>
                    <i data-on={rememberDevice || undefined} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang(ar ? "en" : "ar")}
                  >
                    <span>
                      <strong>{t("Language", "اللغة")}</strong>
                      <small>{t("Interface language", "لغة الواجهة")}</small>
                    </span>
                    <b>{ar ? "English" : "العربية"}</b>
                  </button>
                </div>

                <div className="morphe-settings__danger">
                  <strong>
                    {t("Clear conversation history", "مسح سجل المحادثة")}
                  </strong>
                  <p>
                    {t(
                      "Delete this conversation and its restore points from this browser.",
                      "احذف هذه المحادثة ونقاط استعادتها من هذا المتصفح.",
                    )}
                  </p>
                  {confirmClear ? (
                    <div className="morphe-settings__confirm">
                      <span>
                        {t(
                          "This removes the saved conversation and its restore points.",
                          "سيؤدي ذلك إلى حذف المحادثة المحفوظة ونقاط استعادتها.",
                        )}
                      </span>
                      <button type="button" onClick={forgetCurrentConversation}>
                        <Trash2 size={16} />
                        {t("Delete conversation", "حذف المحادثة")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                      >
                        {t("Keep conversation", "الاحتفاظ بالمحادثة")}
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmClear(true)}>
                      <Trash2 size={16} />
                      {t("Clear conversation", "مسح المحادثة")}
                    </button>
                  )}
                </div>
              </section>
            ) : null}
          </section>
        </main>
      )}
      <div
        className="morphe-entry__portal"
        data-destination={transitionTarget ?? undefined}
        aria-hidden="true"
      >
        <span />
        <span />
      </div>
    </div>
  )
}
