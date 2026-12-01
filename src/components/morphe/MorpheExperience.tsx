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
  Menu,
  MessageSquare,
  Paperclip,
  Pause,
  Play,
  Plus,
  Settings,
  Trash2,
  X,
} from "lucide-react"
import gsap from "gsap"

import { api, type MorpheChatAttachment } from "@/lib/api"
import type { Lang } from "@/pages/site/types"
import {
  MorpheCharacter,
  type MorpheCharacterState,
} from "./MorpheCharacter"

import "./MorpheExperience.css"

type WorkspaceView = "chat" | "memory" | "settings"
type Destination = "morphe" | "site"

type Message = {
  id: string
  role: "user" | "morphe"
  content: string
  citations?: Array<{ id: string; title: string; url?: string }>
}

type Props = {
  lang: Lang
  setLang: (lang: Lang) => void
  onExplore: () => void
  initialEntered?: boolean
  initialPrompt?: string
}

const SESSION_KEY = "tm_morphe_workspace_session"
const THREAD_KEY = "tm_morphe_workspace_thread"
const MEMORY_KEY = "tm_morphe_workspace_memories"
const PREFS_KEY = "tm_morphe_workspace_preferences"

const starterPrompts = {
  en: [
    {
      label: "Explain the LDIA methodology and its four layers.",
      meta: "Method · Overview",
    },
    {
      label: "Find evidence relevant to local economic development.",
      meta: "Evidence · Discovery",
    },
    {
      label: "Help me identify a suitable learning programme.",
      meta: "Learning · Pathway",
    },
  ],
  ar: [
    { label: "اشرح منهجية LDIA وطبقاتها الأربع.", meta: "المنهجية · نظرة عامة" },
    {
      label: "ابحث عن أدلة مرتبطة بالتنمية الاقتصادية المحلية.",
      meta: "الأدلة · استكشاف",
    },
    {
      label: "ساعدني في تحديد برنامج تعلّم مناسب.",
      meta: "التعلّم · مسار",
    },
  ],
} satisfies Record<Lang, Array<{ label: string; meta: string }>>

function readJson<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const value = storage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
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
  const t = useCallback((en: string, arText: string) => (ar ? arText : en), [ar])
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
  const [memoryDraft, setMemoryDraft] = useState("")
  const [deepThinking, setDeepThinking] = useState(false)
  const [motionPaused, setMotionPaused] = useState(false)
  const [rememberDevice, setRememberDevice] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [gatewayCharacterState, setGatewayCharacterState] =
    useState<MorpheCharacterState>("idle")
  const [transitionTarget, setTransitionTarget] = useState<Destination | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const workspaceMainRef = useRef<HTMLElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const transitionTimerRef = useRef<number | null>(null)
  const settleTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setMessages(readJson<Message[]>(sessionStorage, THREAD_KEY, []))
    setSessionId(sessionStorage.getItem(SESSION_KEY))
    setMemories(readJson<string[]>(localStorage, MEMORY_KEY, []))
    const prefs = readJson<{ deep?: boolean; paused?: boolean; remember?: boolean }>(
      localStorage,
      PREFS_KEY,
      {},
    )
    setDeepThinking(Boolean(prefs.deep))
    setMotionPaused(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        Boolean(prefs.paused),
    )
    setRememberDevice(Boolean(prefs.remember))
  }, [])

  useEffect(() => {
    try {
      sessionStorage.setItem(THREAD_KEY, JSON.stringify(messages.slice(-40)))
    } catch {
      // Session persistence is an enhancement; chat remains usable without it.
    }
  }, [messages])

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
        gsap.fromTo(
          ".morphe-workspace__main",
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.72, ease: "power3.out" },
        )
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

  const newConversation = useCallback(() => {
    setMessages([])
    setSessionId(null)
    setInput("")
    setAttachments([])
    setError("")
    setConfirmClear(false)
    setView("chat")
    try {
      sessionStorage.removeItem(THREAD_KEY)
      sessionStorage.removeItem(SESSION_KEY)
    } catch {
      // The in-memory reset still succeeds.
    }
  }, [])

  const send = useCallback(
    async (value?: string) => {
      const text = (value ?? input).trim()
      if ((!text && attachments.length === 0) || sending) return

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: text || t("Shared an attachment", "تمت مشاركة مرفق"),
      }
      setMessages((current) => [...current, userMessage])
      setInput("")
      setError("")
      setSending(true)

      const files = attachments
      setAttachments([])

      try {
        const response = await api.morpheChat(
          sessionId,
          userMessage.content,
          lang,
          deepThinking,
          files,
        )
        setSessionId(response.session_id)
        try {
          sessionStorage.setItem(SESSION_KEY, response.session_id)
        } catch {
          // The current conversation still works without restoration.
        }
        setMessages((current) => [
          ...current,
          {
            id: crypto.randomUUID(),
            role: "morphe",
            content: response.reply,
            citations: response.citations,
          },
        ])
      } catch {
        setError(
          t(
            "Morphe could not reach the TerraMorph knowledge service. Try again.",
            "تعذّر على مورفي الوصول إلى خدمة معرفة تيرامورف. حاول مرة أخرى.",
          ),
        )
      } finally {
        setSending(false)
      }
    },
    [attachments, deepThinking, input, lang, sending, sessionId, t],
  )

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void send()
  }

  const onComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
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

  const addMemory = (event: FormEvent) => {
    event.preventDefault()
    const value = memoryDraft.trim()
    if (!value) return
    setMemories((current) => [...current, value].slice(-20))
    setMemoryDraft("")
  }

  const switchView = (next: WorkspaceView) => {
    setView(next)
    setSidebarOpen(false)
  }

  return (
    <div
      ref={rootRef}
      className="morphe-experience"
      data-paused={motionPaused || undefined}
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

      {!entered ? (
        <main
          className="morphe-entry"
          aria-busy={transitionTarget ? true : undefined}
        >
          <section className="morphe-entry__card" aria-labelledby="morphe-entry-title">
            <div className="morphe-entry__brand">
              <span>TerraMorph</span>
              <span>{t("Leverage For Good.", "رافعة من أجل الخير.")}</span>
            </div>

            <div className="morphe-entry__intro">
              <p className="morphe-eyebrow">
                {t(
                  "Strategy · Policy · Transformation",
                  "الاستراتيجية · السياسات · التحوّل",
                )}
              </p>
              <h1 id="morphe-entry-title">
                {t("Two ways to", "طريقتان")}{" "}
                <em>{t("experience", "لاستكشاف")}</em>{" "}
                {t("TerraMorph.", "تيرامورف.")}
              </h1>
              <p>
                {t(
                  "Move directly into a guided conversation with Morphe, or open the complete TerraMorph website and explore independently.",
                  "انتقل مباشرة إلى محادثة موجّهة مع مورفي، أو افتح موقع تيرامورف الكامل واستكشفه باستقلالية.",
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
                <span className="morphe-choice__index">01 / {t("Intelligence", "الذكاء")}</span>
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
                <span className="morphe-choice__index">02 / {t("Exploration", "الاستكشاف")}</span>
                <strong>{t("Explore TerraMorph", "استكشف تيرامورف")}</strong>
                <span>
                  {t(
                    "Browse the evidence, methodology, knowledge, learning programmes and opportunities.",
                    "تصفّح الأدلة والمنهجية والمعرفة وبرامج التعلّم والفرص.",
                  )}
                </span>
                <span className="morphe-choice__action">
                  {t("Open the website", "افتح الموقع")} <ArrowUpRight size={15} />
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
            aria-label={t("Morphe workspace navigation", "تنقل مساحة عمل مورفي")}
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
                <MorpheCharacter state={sending ? "thinking" : "listening"} compact />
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
                {t("Saved memory", "الذاكرة المحفوظة")}
                <span>{memories.length}</span>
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
              {userMessageCount ? (
                <button type="button" onClick={() => switchView("chat")}>
                  <i aria-hidden="true" />
                  <span>
                    <strong>{t("Current conversation", "المحادثة الحالية")}</strong>
                    <small>
                      {t(`${userMessageCount} messages from you`, `${userMessageCount} رسائل منك`)}
                    </small>
                  </span>
                </button>
              ) : (
                <p>{t("Your conversations will appear here.", "ستظهر محادثاتك هنا.")}</p>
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
                <small>{t("Session only · Not signed in", "جلسة مؤقتة · غير مسجل")}</small>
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
                    ? t("New conversation", "محادثة جديدة")
                    : view === "memory"
                      ? t("Saved memory", "الذاكرة المحفوظة")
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
                  {motionPaused ? t("Resume motion", "استئناف الحركة") : t("Pause motion", "إيقاف الحركة")}
                </button>
                <button type="button" onClick={onExplore}>
                  {t("Main website", "الموقع الرئيسي")}
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </header>

            {view === "chat" ? (
              <div className="morphe-chat">
                <div className="morphe-chat__scroll">
                  {!messages.length ? (
                    <section className="morphe-chat__welcome">
                      <div className="morphe-chat__welcome-hero">
                        <MorpheCharacter
                          state={sending ? "thinking" : "listening"}
                          className="morphe-chat__character"
                        />
                        <div>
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
                      {messages.map((message) => (
                        <article key={message.id} data-role={message.role}>
                          <span>
                            {message.role === "morphe" ? (
                              <MorpheCharacter state="speaking" compact />
                            ) : null}
                            {message.role === "user" ? t("You", "أنت") : "Morphe"}
                          </span>
                          <div>
                            <p>{message.content}</p>
                            {message.citations?.length ? (
                              <ul>
                                {message.citations.map((citation) => (
                                  <li key={citation.id}>
                                    {citation.url ? (
                                      <a href={citation.url} target="_blank" rel="noreferrer">
                                        {citation.title}
                                      </a>
                                    ) : (
                                      citation.title
                                    )}
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </div>
                        </article>
                      ))}
                      {sending ? (
                        <article data-role="morphe" data-thinking>
                          <span>Morphe</span>
                          <div>
                            <p>{t("Reading across TerraMorph’s knowledge…", "أقرأ عبر معرفة تيرامورف…")}</p>
                          </div>
                        </article>
                      ) : null}
                      <div ref={endRef} />
                    </div>
                  )}
                </div>

                <form className="morphe-composer" onSubmit={onSubmit}>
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
                      onKeyDown={onComposerKeyDown}
                      placeholder={t(
                        "Ask about TerraMorph’s work, methods, evidence or programmes…",
                        "اسأل عن عمل تيرامورف أو منهجيته أو أدلته أو برامجه…",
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
                        data-active={deepThinking || undefined}
                        onClick={() => setDeepThinking((value) => !value)}
                        aria-pressed={deepThinking}
                      >
                        <Brain size={17} />
                        {t("Deep Thinking", "تفكير عميق")}
                      </button>
                      <button
                        type="submit"
                        className="morphe-composer__send"
                        disabled={sending || (!input.trim() && !attachments.length)}
                        aria-label={t("Send message", "إرسال الرسالة")}
                      >
                        <ArrowUp size={18} />
                      </button>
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
                  {error ? <p className="morphe-composer__error" role="alert">{error}</p> : null}
                  <p className="morphe-composer__notice">
                    {t(
                      "AI-generated response · Verify important information against approved TerraMorph sources.",
                      "استجابة مولّدة بالذكاء الاصطناعي · تحقّق من المعلومات المهمة عبر مصادر تيرامورف المعتمدة.",
                    )}
                  </p>
                </form>
              </div>
            ) : null}

            {view === "memory" ? (
              <section className="morphe-workspace__view" aria-labelledby="memory-title">
                <p className="morphe-eyebrow">
                  {t("Your context · Under your control", "سياقك · تحت سيطرتك")}
                </p>
                <h1 id="memory-title">{t("Saved memory", "الذاكرة المحفوظة")}</h1>
                <p>
                  {t(
                    "Save details that can make this browser prototype more relevant. These notes are not sent with chat requests yet.",
                    "احفظ تفاصيل تجعل هذا النموذج في المتصفح أكثر صلة. لا تُرسل هذه الملاحظات مع طلبات المحادثة بعد.",
                  )}
                </p>

                <form className="morphe-memory-form" onSubmit={addMemory}>
                  <label htmlFor="memory-detail">{t("Detail to remember", "تفصيل للتذكّر")}</label>
                  <div>
                    <input
                      id="memory-detail"
                      value={memoryDraft}
                      onChange={(event) => setMemoryDraft(event.target.value)}
                      placeholder={t(
                        "For example: I work in local economic development",
                        "مثال: أعمل في التنمية الاقتصادية المحلية",
                      )}
                    />
                    <button type="submit" disabled={!memoryDraft.trim()}>
                      <Plus size={16} />
                      {t("Add memory", "إضافة ذاكرة")}
                    </button>
                  </div>
                </form>

                <div className="morphe-memory-list">
                  {memories.length ? (
                    memories.map((memory, index) => (
                      <article key={`${memory}-${index}`}>
                        <Check size={17} />
                        <p>{memory}</p>
                        <button
                          type="button"
                          onClick={() =>
                            setMemories((current) =>
                              current.filter((_, itemIndex) => itemIndex !== index),
                            )
                          }
                          aria-label={t("Forget this detail", "نسيان هذا التفصيل")}
                        >
                          <Trash2 size={16} />
                        </button>
                      </article>
                    ))
                  ) : (
                    <p>{t("No saved details yet.", "لا توجد تفاصيل محفوظة بعد.")}</p>
                  )}
                </div>

                <aside className="morphe-workspace__privacy">
                  <strong>{t("Privacy in this release", "الخصوصية في هذا الإصدار")}</strong>
                  <p>
                    {t(
                      "Anonymous conversations remain session-only. Saved notes stay in this browser until the account-based memory service is available.",
                      "تبقى محادثات الضيف ضمن الجلسة فقط. وتظل الملاحظات المحفوظة في هذا المتصفح حتى تتوفر خدمة الذاكرة المرتبطة بالحساب.",
                    )}
                  </p>
                </aside>
              </section>
            ) : null}

            {view === "settings" ? (
              <section className="morphe-workspace__view" aria-labelledby="settings-title">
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
                      <small>{t("Search approved sources when forming a response.", "ابحث في المصادر المعتمدة عند صياغة الاستجابة.")}</small>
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
                      <strong>{t("Pause background motion", "إيقاف حركة الخلفية")}</strong>
                      <small>{t("Freeze the ambient field and transitions.", "جمّد المجال المحيط والانتقالات.")}</small>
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
                      <strong>{t("Remember this device", "تذكّر هذا الجهاز")}</strong>
                      <small>{t("Keep workspace preferences in this browser.", "احتفظ بتفضيلات مساحة العمل في هذا المتصفح.")}</small>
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
                  <strong>{t("Clear conversation history", "مسح سجل المحادثة")}</strong>
                  <p>{t("Delete the current session thread from this browser.", "احذف محادثة الجلسة الحالية من هذا المتصفح.")}</p>
                  {confirmClear ? (
                    <div className="morphe-settings__confirm">
                      <span>{t("This cannot be undone in this session.", "لا يمكن التراجع عن ذلك في هذه الجلسة.")}</span>
                      <button type="button" onClick={newConversation}>
                        <Trash2 size={16} />
                        {t("Delete conversation", "حذف المحادثة")}
                      </button>
                      <button type="button" onClick={() => setConfirmClear(false)}>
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
