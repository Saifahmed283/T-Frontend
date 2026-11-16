import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Play, Square, User, Volume2, X } from "lucide-react";
import { AvatarOrb } from "./AvatarOrb";

/* ------------------------------------------------------------ voice taxonomy */
export type VoiceGender = "female" | "male";
export type VoiceAge = "adult";
export type VoiceAccentId = "us" | "uk" | "au" | "in" | "za" | "ar-sa" | "ar-eg" | "ar-ae" | "ar-ma" | "ar-dz";

/** A voice is a category choice: gender + age + accent. */
export type VoiceProfileId = `${VoiceGender}-${VoiceAge}-${VoiceAccentId}`;

export const DEFAULT_VOICE_ID: VoiceProfileId = "female-adult-us";

export const VOICE_GENDERS: ReadonlyArray<{
  id: VoiceGender;
  label: { en: string; ar: string };
  desc: { en: string; ar: string };
  glyph: string;
}> = [
  {
    id: "female",
    label: { en: "Female", ar: "أنثى" },
    desc: { en: "Warmer, lighter register", ar: "نبرة أدفأ وأكثر خفة" },
    glyph: "♀",
  },
  {
    id: "male",
    label: { en: "Male", ar: "ذكر" },
    desc: { en: "Deeper, steadier register", ar: "نبرة أعمق وأكثر ثباتًا" },
    glyph: "♂",
  },
];

// Age is now fixed to adult - no UI step needed
export const VOICE_AGE_DEFAULT: VoiceAge = "adult";

type AccentDefinition = {
  id: VoiceAccentId;
  code: string;
  label: { en: string; ar: string };
  region: { en: string; ar: string };
  locale: string;
  preferred: { female: readonly string[]; male: readonly string[] };
  /** Distinct voice personality per accent */
  personality: { female: { rate: number; pitch: number }; male: { rate: number; pitch: number } };
  /** Language this accent belongs to */
  language: "en" | "ar";
};

export const VOICE_ACCENTS: ReadonlyArray<AccentDefinition> = [
  // English accents
  {
    id: "us",
    code: "US",
    label: { en: "American", ar: "أمريكي" },
    region: { en: "United States", ar: "الولايات المتحدة" },
    locale: "en-US",
    preferred: {
      female: ["aria", "jenny", "ava", "michelle", "monica", "samantha", "zoe", "google us english", "victoria"],
      male: ["guy", "davis", "brandon", "jason", "tony", "christopher", "eric", "david", "mark", "alex"],
    },
    personality: { female: { rate: 0.95, pitch: 1.05 }, male: { rate: 0.9, pitch: 0.88 } },
    language: "en",
  },
  {
    id: "uk",
    code: "UK",
    label: { en: "British", ar: "بريطاني" },
    region: { en: "United Kingdom", ar: "المملكة المتحدة" },
    locale: "en-GB",
    preferred: {
      female: ["libby", "sonia", "hazel", "maisie", "kate", "serena", "emma", "olivia"],
      male: ["ryan", "thomas", "oliver", "george", "arthur", "daniel", "brian", "harry"],
    },
    personality: { female: { rate: 0.88, pitch: 1.1 }, male: { rate: 0.85, pitch: 0.82 } },
    language: "en",
  },
  {
    id: "au",
    code: "AU",
    label: { en: "Australian", ar: "أسترالي" },
    region: { en: "Australia", ar: "أستراليا" },
    locale: "en-AU",
    preferred: {
      female: ["natasha", "clara", "catherine", "nicole", "samantha", "hayley"],
      male: ["william", "james", "darren", "alex", "jack", "liam"],
    },
    personality: { female: { rate: 1.05, pitch: 1.0 }, male: { rate: 1.0, pitch: 0.95 } },
    language: "en",
  },
  {
    id: "in",
    code: "IN",
    label: { en: "Indian", ar: "هندي" },
    region: { en: "India", ar: "الهند" },
    locale: "en-IN",
    preferred: {
      female: ["neerja", "heera", "swara", "kalpana", "priya", "aditi"],
      male: ["prabhat", "rishi", "ravi", "arjun", "karan", "rahul"],
    },
    personality: { female: { rate: 1.1, pitch: 1.1 }, male: { rate: 1.05, pitch: 1.0 } },
    language: "en",
  },
  {
    id: "za",
    code: "ZA",
    label: { en: "South African", ar: "جنوب أفريقي" },
    region: { en: "South Africa", ar: "جنوب أفريقيا" },
    locale: "en-ZA",
    preferred: {
      female: ["leah", "zoe", "samantha", "tarryn"],
      male: ["luke", "alex", "daniel", "johan"],
    },
    personality: { female: { rate: 0.92, pitch: 1.08 }, male: { rate: 0.88, pitch: 0.9 } },
    language: "en",
  },
  // Arabic accents
  {
    id: "ar-sa",
    code: "SA",
    label: { en: "Saudi (Gulf)", ar: "سعودي (خليجي)" },
    region: { en: "Saudi Arabia / Gulf", ar: "السعودية / الخليج" },
    locale: "ar-SA",
    preferred: {
      female: ["hoda", "laila", "amina", "zeina", "mariam", "hala", "zariyah", "nada", "reem"],
      male: ["naayf", "shakir", "hamza", "hamed", "tarik", "omar", "khalid", "fahad"],
    },
    personality: { female: { rate: 0.85, pitch: 1.15 }, male: { rate: 0.8, pitch: 0.8 } },
    language: "ar",
  },
  {
    id: "ar-eg",
    code: "EG",
    label: { en: "Egyptian", ar: "مصري" },
    region: { en: "Egypt", ar: "مصر" },
    locale: "ar-EG",
    preferred: {
      female: ["salma", "hoda", "layla", "amina", "zeina", "nour", "yara"],
      male: ["omar", "khaled", "ahmed", "hassan", "mohamed", "tarek", "karim"],
    },
    personality: { female: { rate: 1.1, pitch: 1.05 }, male: { rate: 1.05, pitch: 0.98 } },
    language: "ar",
  },
  {
    id: "ar-ae",
    code: "AE",
    label: { en: "Emirati (Gulf)", ar: "إماراتي (خليجي)" },
    region: { en: "UAE / Gulf", ar: "الإمارات / الخليج" },
    locale: "ar-AE",
    preferred: {
      female: ["mariam", "hala", "zariyah", "noura", "shamma"],
      male: ["rashid", "sultan", "khalifa", "mohammed", "ahmed"],
    },
    personality: { female: { rate: 0.8, pitch: 1.2 }, male: { rate: 0.75, pitch: 0.78 } },
    language: "ar",
  },
  {
    id: "ar-ma",
    code: "MA",
    label: { en: "Moroccan (Maghrebi)", ar: "مغربي (مغاربي)" },
    region: { en: "Morocco / Maghreb", ar: "المغرب / المغرب العربي" },
    locale: "ar-MA",
    preferred: {
      female: ["amina", "fatima", "khadija", "sanaa", "nada"],
      male: ["youssef", "omar", "hassan", "karim", "mehdi"],
    },
    personality: { female: { rate: 1.0, pitch: 1.1 }, male: { rate: 0.95, pitch: 1.0 } },
    language: "ar",
  },
  {
    id: "ar-dz",
    code: "DZ",
    label: { en: "Algerian (Maghrebi)", ar: "جزائري (مغاربي)" },
    region: { en: "Algeria / Maghreb", ar: "الجزائر / المغرب العربي" },
    locale: "ar-DZ",
    preferred: {
      female: ["zahra", "amina", "fatima", "khadija", "meriem"],
      male: ["mohamed", "karim", "yacine", "omar", "hichem"],
    },
    personality: { female: { rate: 1.05, pitch: 1.0 }, male: { rate: 1.0, pitch: 0.95 } },
    language: "ar",
  },
];

/** Get accents filtered by language */
export function getAccentsForLanguage(lang: "en" | "ar"): ReadonlyArray<AccentDefinition> {
  return VOICE_ACCENTS.filter((accent) => accent.language === lang);
}

export type VoiceProfile = {
  id: VoiceProfileId;
  gender: VoiceGender;
  age: VoiceAge;
  accent: VoiceAccentId;
  label: { en: string; ar: string };
  desc: { en: string; ar: string };
  rate: number;
  pitch: number;
  prefer: VoiceGender;
  preferred: readonly string[];
  locale: string;
  language: "en" | "ar";
};

/** Get profiles for a specific language */
export function getProfilesForLanguage(lang: "en" | "ar"): ReadonlyArray<VoiceProfile> {
  return VOICE_GENDERS.flatMap((gender) =>
    getAccentsForLanguage(lang).map((accent) => ({
      id: `${gender.id}-${VOICE_AGE_DEFAULT}-${accent.id}` as VoiceProfileId,
      gender: gender.id,
      age: VOICE_AGE_DEFAULT,
      accent: accent.id,
      label: {
        en: `${accent.label.en} ${gender.label.en.toLowerCase()}`,
        ar: `${accent.label.ar} · ${gender.label.ar}`,
      },
      desc: {
        en: `${accent.region.en} accent · adult tone`,
        ar: `لهجة ${accent.region.ar} · نبرة بالغة`,
      },
      rate: accent.personality[gender.id].rate,
      pitch: accent.personality[gender.id].pitch,
      prefer: gender.id,
      preferred: accent.preferred[gender.id],
      locale: accent.locale,
      language: accent.language,
    }))
  );
}

/** All profiles (both languages) for backwards compatibility */
export const VOICE_PROFILES: ReadonlyArray<VoiceProfile> = [
  ...getProfilesForLanguage("en"),
  ...getProfilesForLanguage("ar"),
];

const ACCENT_IDS = VOICE_ACCENTS.map((accent) => accent.id);

export const makeVoiceId = (gender: VoiceGender, accent: VoiceAccentId): VoiceProfileId =>
  `${gender}-${VOICE_AGE_DEFAULT}-${accent}` as VoiceProfileId;

export const parseVoiceId = (id?: string | null): { gender: VoiceGender; age: VoiceAge; accent: VoiceAccentId } => {
  const [rawGender, rawAge, rawAccent] = (id ?? "").split("-");
  return {
    gender: rawGender === "male" ? "male" : "female",
    age: "adult",
    accent: ACCENT_IDS.includes(rawAccent as VoiceAccentId) ? (rawAccent as VoiceAccentId) : "us",
  };
};

/** Profiles saved before the category redesign used warm/calm/bright/deep. */
const LEGACY_VOICE_MAP: Record<string, VoiceProfileId> = {
  warm: "female-adult-us",
  calm: "female-adult-uk",
  bright: "female-adult-us",
  deep: "male-adult-us",
};

export const normalizeVoiceId = (id?: string | null): VoiceProfileId => {
  if (id && VOICE_PROFILES.some((profile) => profile.id === id)) return id as VoiceProfileId;
  if (id && LEGACY_VOICE_MAP[id]) return LEGACY_VOICE_MAP[id];
  return DEFAULT_VOICE_ID;
};

const STEPS = 3;

export function MorpheIntro({
  step,
  name,
  voice,
  ttsSupported,
  naturalVoices,
  previewing,
  onNameChange,
  onVoiceChange,
  onNext,
  onBack,
  onSkip,
  onFinish,
  onPreview,
  t,
  ar,
}: {
  step: number;
  name: string;
  voice: VoiceProfileId;
  ttsSupported: boolean;
  naturalVoices: boolean | null;
  previewing: VoiceProfileId | null;
  onNameChange: (value: string) => void;
  onVoiceChange: (value: VoiceProfileId) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onFinish: () => void;
  onPreview: (voice: VoiceProfileId) => void;
  t: (en: string, arText: string) => string;
  ar: boolean;
}) {
  const { gender, age, accent } = parseVoiceId(voice);
  const activeProfile = VOICE_PROFILES.find((profile) => profile.id === voice) ?? VOICE_PROFILES[0];

  const enter = (dir: "next" | "back") => ({
    initial: { opacity: 0, x: dir === "next" ? 22 : -22 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: dir === "next" ? -22 : 22 },
  });

  const previewButton = (profileId: VoiceProfileId, label: string) => (
    <button
      type="button"
      className={`voice-preview${previewing === profileId ? " active" : ""}`}
      aria-label={t(`Preview ${label} voice`, `تجربة صوت ${label}`)}
      onClick={(e) => {
        e.stopPropagation();
        onVoiceChange(profileId);
        onPreview(profileId);
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {previewing === profileId ? <Square size={10} fill="currentColor" /> : <Play size={11} fill="currentColor" />}
    </button>
  );

  const backButton = (
    <button type="button" className="intro-btn ghost" onClick={onBack} aria-label={t("Back", "رجوع")}>
      <ArrowLeft size={16} />
    </button>
  );

  const continueButton = (labelEn: string, labelAr: string, onClick: () => void, disabled = false) => (
    <button type="button" className="intro-btn primary" onClick={onClick} disabled={disabled}>
      {t(labelEn, labelAr)} <ArrowRight size={16} className="intro-arrow" />
    </button>
  );

  return (
    <div className="intro-flow">
      <div className="intro-topbar">
        <div className="intro-dots" aria-hidden="true">
          {Array.from({ length: STEPS }).map((_, i) => (
            <span key={i} className={`intro-dot${i === step ? " active" : i < step ? " done" : ""}`} />
          ))}
        </div>
        <button type="button" className="intro-skip" onClick={onSkip}>
          {t("Skip", "تخطّي")} <X size={13} />
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === 0 && (
          <motion.div key="intro" className="intro-step intro-hero" {...enter("next")} transition={{ duration: 0.28, ease: "easeOut" }}>
            <div className="intro-avatar">
              <span className="intro-avatar-ring" aria-hidden="true" />
              <AvatarOrb size={84} tracking={!ar} pulse />
            </div>
            <p className="intro-kicker">{t("MEET MORPHE", "تعرّف على مورفي")}</p>
            <h2 className="intro-title">
              {ar ? <>أهلاً — أنا <em>مورفي</em>.</> : <>Hello — I&apos;m <em>Morphe</em>.</>}
            </h2>
            <p className="intro-lead">
              {t(
                "Your TerraMorph intake companion. I'll learn what brought you here, shape it into a clear next step, and speak it back in a voice you choose.",
                "رفيقك في الاستقبال لدى تيرامورف. سأفهم ما يجلبك إلى هنا، وأحوّله إلى خطوة تالية واضحة، وأتحدث معك بالصوت الذي تختاره."
              )}
            </p>
            <div className="intro-actions intro-actions-center">
              {continueButton("Let's begin", "لنبدأ", onNext)}
            </div>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div key="name" className="intro-step" {...enter("next")} transition={{ duration: 0.28, ease: "easeOut" }}>
            <span className="intro-step-icon" aria-hidden="true">
              <User size={17} />
            </span>
            <p className="intro-kicker">{t("STEP 1 OF 4 · ABOUT YOU", "الخطوة ١ من ٤ · عنك")}</p>
            <h2 className="intro-title">{t("What should I call you?", "بماذا أودّ أن أناديك؟")}</h2>
            <p className="intro-lead">
              {t("So I can greet you properly — nothing more.", "فقط حتى أحيّيك باسمك — لا شيء أكثر.")}
            </p>

            <div className="intro-field">
              <div className="intro-input-wrap">
                <User size={15} className="intro-input-icon" aria-hidden="true" />
                <input
                  id="morphe-intro-name"
                  className="intro-input"
                  type="text"
                  autoFocus
                  autoComplete="given-name"
                  aria-label={t("Your name", "اسمك")}
                  maxLength={60}
                  value={name}
                  placeholder={t("Your name — e.g. Layla", "اسمك — مثال: ليلى")}
                  onChange={(e) => onNameChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onNext();
                    }
                  }}
                />
                {name.trim() ? <Check size={15} className="intro-input-check" aria-hidden="true" /> : null}
              </div>
            </div>

            <div className="intro-actions">
              {backButton}
              {continueButton("Continue", "متابعة", onNext, !name.trim())}
            </div>
            <div className="intro-hint-row">
              <button type="button" className="intro-link" onClick={onNext}>
                {t("Prefer not to say", "أفضّل عدم الإفصاح")}
              </button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="gender" className="intro-step" {...enter("next")} transition={{ duration: 0.28, ease: "easeOut" }}>
            <span className="intro-step-icon" aria-hidden="true">
              <Volume2 size={17} />
            </span>
            <p className="intro-kicker">{t("STEP 2 OF 3 · VOICE", "الخطوة ٢ من ٣ · الصوت")}</p>
            <h2 className="intro-title">{t("Who should I sound like?", "من يشبه صوتي؟")}</h2>
            <p className="intro-lead">
              {t("Pick a voice character first. Accent comes next.", "اختر شخصية الصوت أولاً. اللهجة بعد ذلك.")}
            </p>

            <div className="voice-grid two" role="radiogroup" aria-label={t("Voice gender", "جنس الصوت")}>
              {VOICE_GENDERS.map((option) => {
                const selected = gender === option.id;
                // Use first accent for current language as default
                const accentsForLang = getAccentsForLanguage(ar ? "ar" : "en");
                const defaultAccent = accentsForLang[0]?.id ?? "us";
                const profileId = makeVoiceId(option.id, defaultAccent);
                return (
                  <div
                    key={option.id}
                    role="radio"
                    aria-checked={selected}
                    tabIndex={0}
                    className={`voice-card${selected ? " selected" : ""}`}
                    onClick={() => onVoiceChange(profileId)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onVoiceChange(profileId);
                      }
                    }}
                  >
                    <span className="voice-radio" aria-hidden="true">
                      {selected ? <Check size={11} strokeWidth={3.5} /> : null}
                    </span>
                    <span className="voice-info">
                      <span className="voice-name">{t(option.label.en, option.label.ar)}</span>
                      <span className="voice-desc">{t(option.desc.en, option.desc.ar)}</span>
                    </span>
                    <span className="voice-glyph" aria-hidden="true">{option.glyph}</span>
                  </div>
                );
              })}
            </div>

            <div className="intro-actions">
              {backButton}
              {continueButton("Continue", "متابعة", onNext)}
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="accent" className="intro-step" {...enter("next")} transition={{ duration: 0.28, ease: "easeOut" }}>
            <span className="intro-step-icon" aria-hidden="true">
              <Volume2 size={17} />
            </span>
            <p className="intro-kicker">{t("STEP 3 OF 3 · ACCENT", "الخطوة ٣ من ٣ · اللهجة")}</p>
            <h2 className="intro-title">{t("Pick my accent", "اختر لهجتي")}</h2>
            <p className="intro-lead">
              {t("Five voices, distinct roots. Tap play to hear each one.", "خمسة أصوات، أصول متميزة. اضغط تشغيل لتسمع كل واحد.")}
            </p>

            <div className="voice-grid" role="radiogroup" aria-label={t("Voice accent", "لهجة الصوت")}>
              {getAccentsForLanguage(ar ? "ar" : "en").map((option) => {
                const selected = accent === option.id;
                const profileId = makeVoiceId(gender, option.id);
                return (
                  <div
                    key={option.id}
                    role="radio"
                    aria-checked={selected}
                    tabIndex={0}
                    className={`voice-card${selected ? " selected" : ""}`}
                    onClick={() => onVoiceChange(profileId)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onVoiceChange(profileId);
                      }
                    }}
                  >
                    <span className="voice-radio" aria-hidden="true">
                      {selected ? <Check size={11} strokeWidth={3.5} /> : null}
                    </span>
                    <span className="accent-chip" aria-hidden="true">{option.code}</span>
                    <span className="voice-info">
                      <span className="voice-name">{t(option.label.en, option.label.ar)}</span>
                      <span className="voice-desc">{t(option.region.en, option.region.ar)}</span>
                    </span>
                    {previewButton(profileId, t(option.label.en, option.label.ar))}
                  </div>
                );
              })}
            </div>

            <p className="intro-note intro-note-soft">
              {t(
                `Selected: ${activeProfile.label.en}. You can change this any time in the chat.`,
                `المحدد: ${activeProfile.label.ar}. يمكنك تغييره في أي وقت داخل المحادثة.`
              )}
            </p>

            {!ttsSupported && (
              <p className="intro-note">
                {t(
                  "Voice preview isn't available in this browser — you can still choose a profile.",
                  "معاينة الصوت غير متاحة في هذا المتصفح — يمكنك اختيار ملف الصوت على أي حال."
                )}
              </p>
            )}
            {ttsSupported && naturalVoices === false && (
              <p className="intro-note">
                {t(
                  "This browser only exposes older system voices. For Morphe's most natural, human-sounding voice, open this page in Microsoft Edge.",
                  "لا يوفّر هذا المتصفح إلا أصوات النظام القديمة. للحصول على صوت مورفي الأكثر طبيعية، افتح هذه الصفحة في Microsoft Edge."
                )}
              </p>
            )}

            <div className="intro-actions">
              {backButton}
              {continueButton("Start chatting", "ابدأ المحادثة", onFinish)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
