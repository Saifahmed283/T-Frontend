/**
 * Central message catalog for TerraMorph.
 *
 * One source of truth for user-facing copy. Keep tone consistent:
 * - What happened (plain language)
 * - What to do next (actionable)
 * - No technical jargon unless it's a support reference
 */

export type Tone = "error" | "warning" | "success" | "info";

export interface ToastOptions {
  tone: Tone;
  title: string;
  body?: string;
  dismissible?: boolean;
  action?: { label: string; onClick: () => void };
}

export interface AlertOptions {
  tone: Tone;
  title: string;
  body?: string;
  retry?: () => void;
  retryLabel?: string;
  dismissible?: boolean;
}

const AR_MESSAGES: Record<string, { en: string; ar: string }> = {
  // Auth
  "auth.invalid_credentials": {
    en: "Email or password is incorrect. Check both and try again.",
    ar: "البريد الإلكتروني أو كلمة المرور غير صحيحة. تحقّق من كليهما وحاول مرة أخرى.",
  },
  "auth.account_locked": {
    en: "Too many failed attempts. Try again in {minutes} minute(s).",
    ar: "محاولات فاشلة كثيرة. حاول مرة أخرى خلال {minutes} دقيقة.",
  },
  "auth.rate_limited": {
    en: "Too many requests. Wait a moment and retry.",
    ar: "طلبات كثيرة جداً. انتظر لحظة وأعد المحاولة.",
  },
  "auth.unauthenticated": {
    en: "Your session has expired. Please sign in again.",
    ar: "انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى.",
  },
  "auth.forbidden": {
    en: "You don't have permission to do that.",
    ar: "ليس لديك صلاحية للقيام بذلك.",
  },
  "auth.csrf_blocked": {
    en: "Security check failed. Refresh the page and try again.",
    ar: "فشل فحص الأمان. أعد تحميل الصفحة وحاول مرة أخرى.",
  },
  "auth.no_workspace": {
    en: "Your account has no workspace access. Contact an admin.",
    ar: "حسابك ليس لديه حق الوصول لمساحة العمل. تواصل مع مسؤول.",
  },
  "auth.no_password": {
    en: "This account has no password set. Use the reset link sent to your email.",
    ar: "هذا الحساب ليس له كلمة مرور. استخدم رابط إعادة التعيين المرسل إلى بريدك.",
  },
  "auth.invalid_reset_token": {
    en: "This password reset link is invalid or has expired. Request a new one.",
    ar: "رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية. اطلب رابطاً جديداً.",
  },
  "auth.password_too_short": {
    en: "Password must be at least 12 characters.",
    ar: "كلمة المرور يجب أن تكون 12 حرفاً على الأقل.",
  },
  "auth.password_missing_upper": {
    en: "Password must contain an uppercase letter.",
    ar: "كلمة المرور يجب أن تحتوي على حرف كبير.",
  },
  "auth.password_missing_lower": {
    en: "Password must contain a lowercase letter.",
    ar: "كلمة المرور يجب أن تحتوي على حرف صغير.",
  },
  "auth.password_missing_digit": {
    en: "Password must contain a number.",
    ar: "كلمة المرور يجب أن تحتوي على رقم.",
  },
  "auth.password_missing_special": {
    en: "Password must contain a special character.",
    ar: "كلمة المرور يجب أن تحتوي على رمز خاص.",
  },
  "auth.passwords_mismatch": {
    en: "Passwords do not match.",
    ar: "كلمات المرور غير متطابقة.",
  },
  "auth.current_password_wrong": {
    en: "Current password is incorrect.",
    ar: "كلمة المرور الحالية غير صحيحة.",
  },

  // Members
  "members.failed_load": {
    en: "Couldn't load team members. Retry or check your connection.",
    ar: "تعذر تحميل أعضاء الفريق. أعد المحاولة أو تحقق من اتصالك.",
  },
  "members.failed_role": {
    en: "Couldn't update role. The member may have been removed.",
    ar: "تعذر تحديث الدور. قد يكون العضو قد أُزيل.",
  },
  "members.failed_edit": {
    en: "Couldn't save changes. Check the email isn't already in use.",
    ar: "تعذر حفظ التغييرات. تأكد أن البريد الإلكتروني غير مستخدم بالفعل.",
  },
  "members.failed_suspend": {
    en: "Couldn't suspend member. They may already be suspended.",
    ar: "تعذر إيقاف العضو. قد يكون موقوفاً بالفعل.",
  },
  "members.failed_resume": {
    en: "Couldn't resume member. They may not be suspended.",
    ar: "تعذر إعادة تفعيل العضو. قد لا يكون موقوفاً.",
  },
  "members.failed_delete": {
    en: "Couldn't remove member. They may be the last admin.",
    ar: "تعذر إزالة العضو. قد يكون آخر مسؤول.",
  },
  "members.failed_invite": {
    en: "Couldn't send invitation. Check the email and try again.",
    ar: "تعذر إرسال الدعوة. تحقق من البريد الإلكتروني وأعد المحاولة.",
  },
  "members.self_demotion": {
    en: "You can't change your own role. Ask another admin.",
    ar: "لا يمكنك تغيير دورك بنفسك. اطلب من مسؤول آخر.",
  },
  "members.self_edit": {
    en: "You can't edit your own account here. Use Settings.",
    ar: "لا يمكنك تعديل حسابك هنا. استخدم الإعدادات.",
  },
  "members.self_suspend": {
    en: "You can't suspend yourself.",
    ar: "لا يمكنك إيقاف نفسك.",
  },
  "members.self_delete": {
    en: "You can't delete yourself.",
    ar: "لا يمكنك حذف نفسك.",
  },
  "members.last_admin": {
    en: "At least one admin must remain. Promote another member first.",
    ar: "يجب أن يبقى مسؤول واحد على الأقل. رَقِّ عضواً آخر أولاً.",
  },
  "members.email_in_use": {
    en: "That email is already used by another member.",
    ar: "هذا البريد الإلكتروني مستخدم من قبل عضو آخر.",
  },
  "members.already_member": {
    en: "This person is already a member of the workspace.",
    ar: "هذا الشخص عضو بالفعل في مساحة العمل.",
  },
  "members.already_suspended": {
    en: "Member is already suspended.",
    ar: "العضو موقوف بالفعل.",
  },
  "members.not_suspended": {
    en: "Member is not suspended.",
    ar: "العضو غير موقوف.",
  },
  "members.not_found": {
    en: "Member not found. They may have been removed.",
    ar: "العضو غير موجود. قد يكون قد أُزيل.",
  },

  // Content
  "content.failed_load": {
    en: "Couldn't load content. Retry or check your connection.",
    ar: "تعذر تحميل المحتوى. أعد المحاولة أو تحقق من اتصالك.",
  },
  "content.failed_detail": {
    en: "Couldn't load this item. It may have been deleted.",
    ar: "تعذر تحميل هذا العنصر. قد يكون قد حُذف.",
  },
  "content.failed_create": {
    en: "Couldn't create item. Check required fields and try again.",
    ar: "تعذر إنشاء العنصر. تحقق من الحقول المطلوبة وأعد المحاولة.",
  },
  "content.failed_update": {
    en: "Couldn't save changes. The item may have been modified by someone else.",
    ar: "تعذر حفظ التغييرات. قد يكون العنصر عُدِّل من قبل شخص آخر.",
  },
  "content.failed_transition": {
    en: "Couldn't change status. Check the workflow rules.",
    ar: "تعذر تغيير الحالة. تحقق من قواعد سير العمل.",
  },
  "content.failed_delete": {
    en: "Couldn't delete item. It may already be gone.",
    ar: "تعذر حذف العنصر. قد يكون حُذف بالفعل.",
  },
  "content.not_found": {
    en: "Content not found.",
    ar: "المحتوى غير موجود.",
  },
  "content.collection_not_found": {
    en: "That content collection doesn't exist.",
    ar: "مجموعة المحتوى هذه غير موجودة.",
  },
  "content.invalid_transition": {
    en: "That status change isn't allowed from the current state.",
    ar: "تغيير الحالة هذا غير مسموح من الحالة الحالية.",
  },
  "content.incomplete": {
    en: "Some required fields are missing. Complete them before continuing.",
    ar: "بعض الحقول المطلوبة مفقودة. أكملها قبل المتابعة.",
  },
  "content.schedule_required": {
    en: "Set a scheduled publish time before scheduling this item.",
    ar: "عيّن وقت نشر مجدول قبل جدولة هذا العنصر.",
  },
  "content.forbidden_transition": {
    en: "Only approvers can move content to this status.",
    ar: "الموافقون فقط يمكنهم نقل المحتوى لهذه الحالة.",
  },
  "content.required_field": {
    en: "{field} is required.",
    ar: "{field} مطلوب.",
  },
  "content.slug_invalid": {
    en: "Slug can only contain lowercase letters, numbers, and hyphens.",
    ar: "المعرف (slug) يمكن أن يحتوي على حروف صغيرة وأرقام وشرطات فقط.",
  },
  "content.slug_taken": {
    en: "This slug is already in use. Choose another.",
    ar: "هذا المعرف مستخدم بالفعل. اختر آخر.",
  },

  // Media
  "media.failed_load": {
    en: "Couldn't load media library. Retry or check your connection.",
    ar: "تعذر تحميل مكتبة الوسائط. أعد المحاولة أو تحقق من اتصالك.",
  },
  "media.failed_upload": {
    en: "Upload failed. Check file type and size, then retry.",
    ar: "فشل الرفع. تحقق من نوع الملف وحجمه ثم أعد المحاولة.",
  },
  "media.failed_delete": {
    en: "Couldn't delete file. It may already be gone.",
    ar: "تعذر حذف الملف. قد يكون حُذف بالفعل.",
  },
  "media.failed_alt": {
    en: "Couldn't save alt text. Retry or refresh.",
    ar: "تعذر حفظ النص البديل. أعد المحاولة أو حدّث الصفحة.",
  },
  "media.not_found": {
    en: "File not found. It may have been deleted.",
    ar: "الملف غير موجود. قد يكون قد حُذف.",
  },
  "media.storage_disabled": {
    en: "Media storage isn't configured. Uploads are disabled.",
    ar: "تخزين الوسائط غير مُعد. الرفع معطل.",
  },
  "media.file_too_large": {
    en: "File exceeds the 15 MB limit.",
    ar: "حجم الملف يتجاوز الحد المسموح 15 ميجابايت.",
  },
  "media.file_type_invalid": {
    en: "File type not allowed. Use images, PDFs, or Office documents.",
    ar: "نوع الملف غير مسموح. استخدم صوراً أو PDF أو مستندات Office.",
  },
  "media.file_type_unsupported": {
    en: "That file type isn't supported. Try an image, PDF, or Office document.",
    ar: "نوع الملف هذا غير مدعوم. جرّب صورة أو PDF أو مستند Office.",
  },
  "media.upload_success": {
    en: "File uploaded.",
    ar: "تم رفع الملف.",
  },
  "media.delete_success": {
    en: "File deleted.",
    ar: "تم حذف الملف.",
  },
  "media.alt_saved": {
    en: "Alt text saved.",
    ar: "تم حفظ النص البديل.",
  },
  "media.url_copied": {
    en: "URL copied to clipboard.",
    ar: "تم نسخ الرابط إلى الحافظة.",
  },

  // Submissions
  "submissions.failed_load": {
    en: "Couldn't load submissions. Retry or check your connection.",
    ar: "تعذر تحميل النماذج المرسلة. أعد المحاولة أو تحقق من اتصالك.",
  },
  "submissions.failed_detail": {
    en: "Couldn't load submission details.",
    ar: "تعذر تحميل تفاصيل النموذج.",
  },
  "submissions.failed_status": {
    en: "Couldn't update status. The submission may have been modified.",
    ar: "تعذر تحديث الحالة. قد يكون النموذج عُدِّل.",
  },
  "submissions.failed_delete": {
    en: "Couldn't delete submission.",
    ar: "تعذر حذف النموذج.",
  },
  "submissions.failed_export": {
    en: "Couldn't export CSV. Try again.",
    ar: "تعذر تصدير CSV. حاول مرة أخرى.",
  },
  "submissions.export_empty": {
    en: "No submissions match the current filters.",
    ar: "لا توجد نماذج مطابقة للتصفية الحالية.",
  },
  "submissions.status_changed": {
    en: "Status updated.",
    ar: "تم تحديث الحالة.",
  },
  "submissions.deleted": {
    en: "Submission deleted.",
    ar: "تم حذف النموذج.",
  },
  "submissions.not_found": {
    en: "Submission not found. It may have been deleted.",
    ar: "النموذج غير موجود. قد يكون قد حُذف.",
  },
  "submissions.exported": {
    en: "CSV exported.",
    ar: "تم تصدير CSV.",
  },

  // Settings
  "settings.failed_load": {
    en: "Couldn't load settings. Retry or check your connection.",
    ar: "تعذر تحميل الإعدادات. أعد المحاولة أو تحقق من اتصالك.",
  },
  "settings.failed_save": {
    en: "Couldn't save settings. Retry or check your connection.",
    ar: "تعذر حفظ الإعدادات. أعد المحاولة أو تحقق من اتصالك.",
  },
  "settings.saved": {
    en: "Settings saved.",
    ar: "تم حفظ الإعدادات.",
  },
  "settings.password_changed": {
    en: "Password updated.",
    ar: "تم تحديث كلمة المرور.",
  },

  // Website settings
  "website.failed_load": {
    en: "Couldn't load website settings. Retry or check your connection.",
    ar: "تعذر تحميل إعدادات الموقع. أعد المحاولة أو تحقق من اتصالك.",
  },
  "website.failed_save": {
    en: "Couldn't save website settings. Retry or check your connection.",
    ar: "تعذر حفظ إعدادات الموقع. أعد المحاولة أو تحقق من اتصالك.",
  },
  "website.saved": {
    en: "Website settings saved.",
    ar: "تم حفظ إعدادات الموقع.",
  },
  "website.invalid_url": {
    en: "Enter a valid URL starting with https://.",
    ar: "أدخل رابطاً صحيحاً يبدأ بـ https://.",
  },
  "website.invalid_email": {
    en: "Enter a valid email address.",
    ar: "أدخل عنوان بريد إلكتروني صحيح.",
  },

  // Activity
  "activity.failed_load": {
    en: "Couldn't load activity log. Retry or check your connection.",
    ar: "تعذر تحميل سجل النشاط. أعد المحاولة أو تحقق من اتصالك.",
  },
  "activity.failed_more": {
    en: "Couldn't load more activity. The list you have is still valid.",
    ar: "تعذر تحميل المزيد من النشاط. القائمة الحالية لا تزال صحيحة.",
  },

  // Common / Network
  "common.network_error": {
    en: "Cannot reach the server. Check your connection and retry.",
    ar: "تعذر الوصول للخادم. تحقق من اتصالك وأعد المحاولة.",
  },
  "common.timeout": {
    en: "The server took too long to respond. Retry or try later.",
    ar: "الخادم استغرق وقتاً طويلاً للرد. أعد المحاولة أو جرّب لاحقاً.",
  },
  "common.server_error": {
    en: "Something went wrong on our end. We've been notified. Try again shortly.",
    ar: "حدث خطأ من جهتنا. تم إبلاغنا. حاول مرة أخرى بعد قليل.",
  },
  "common.rate_limited": {
    en: "Too many requests. Wait a moment and retry.",
    ar: "طلبات كثيرة جداً. انتظر لحظة وأعد المحاولة.",
  },
  "common.not_found": {
    en: "Not found.",
    ar: "غير موجود.",
  },
  "common.assignment_not_found": {
    en: "Assignment not found.",
    ar: "المهمة غير موجودة.",
  },
  "common.validation_error": {
    en: "Check the highlighted fields and try again.",
    ar: "تحقق من الحقول المميزة وحاول مرة أخرى.",
  },
  "common.pageOf": { en: "Page {page} of {total}", ar: "صفحة {page} من {total}" },
  "common.previous": { en: "Previous", ar: "السابق" },
  "common.next": { en: "Next", ar: "التالي" },
  "common.total": { en: "{total} total", ar: "{total} إجمالاً" },
  "common.loading": { en: "Loading…", ar: "جارٍ التحميل…" },
  "common.untitled": { en: "Untitled", ar: "بلا عنوان" },
  "common.add": { en: "Add {item}", ar: "إضافة {item}" },
  "common.createFirst": {
    en: "Create your first record to see it here.",
    ar: "أنشئ أول سجل ليظهر هنا.",
  },
  "common.unsaved_changes": {
    en: "You have unsaved changes. Leave without saving?",
    ar: "لديك تغييرات غير محفوظة. مغادرة دون حفظ؟",
  },
  "common.delete_confirm": {
    en: "This can't be undone. Continue?",
    ar: "لا يمكن التراجع عن هذا. متابعة؟",
  },

  /* ---------------------------------------------------------------------- */
  /* Dashboard chrome                                                       */
  /* ---------------------------------------------------------------------- */
  "nav.workspace": { en: "Workspace", ar: "مساحة العمل" },
  "nav.website": { en: "Website", ar: "الموقع" },
  "nav.management": { en: "Management", ar: "الإدارة" },
  "nav.overview": { en: "Overview", ar: "نظرة عامة" },
  "nav.content": { en: "Content", ar: "المحتوى" },
  "nav.media": { en: "Media library", ar: "مكتبة الوسائط" },
  "nav.workflow": { en: "Publishing workflow", ar: "سير النشر" },
  "nav.websiteSettings": { en: "Website settings", ar: "إعدادات الموقع" },
  "nav.audiences": { en: "Audience hubs", ar: "مراكز الجمهور" },
  "nav.submissions": { en: "Submissions", ar: "الطلبات الواردة" },
  "nav.dataRequests": { en: "Data requests", ar: "طلبات البيانات" },
  "nav.users": { en: "Users & roles", ar: "المستخدمون والأدوار" },
  "nav.activity": { en: "Activity log", ar: "سجل النشاط" },
  "nav.settings": { en: "Settings", ar: "الإعدادات" },
  "nav.help": { en: "Help & documentation", ar: "المساعدة والتوثيق" },
  "collection.cases": { en: "Case Studies", ar: "دراسات الحالة" },
  "collection.publications": { en: "Publications", ar: "المنشورات" },
  "collection.instruments": { en: "Instruments", ar: "الأدوات والمناهج" },
  "collection.courses": { en: "Courses", ar: "الدورات" },
  "collection.experts": { en: "Experts", ar: "الخبراء" },
  "collection.partners": { en: "Partners", ar: "الشركاء" },
  "collection.vacancies": { en: "Vacancies", ar: "الوظائف الشاغرة" },
  "collection.initiatives": { en: "Initiatives", ar: "المبادرات" },
  "collection.audiences": { en: "Audience Hubs", ar: "مراكز الجمهور" },
  "collection.team": { en: "Team & founders", ar: "الفريق والمؤسس" },
  "collection.testimonials": { en: "Testimonials", ar: "شهادات العملاء" },
  "collection.awards": { en: "Awards & certifications", ar: "الجوائز والاعتمادات" },
  "collection.clients": { en: "Clients", ar: "العملاء" },
  "group.Evidence": { en: "Evidence", ar: "الأدلة" },
  "group.Knowledge": { en: "Knowledge", ar: "المعرفة" },
  "group.Network": { en: "Network", ar: "الشبكة" },
  "group.Website": { en: "Website", ar: "الموقع" },
  "group.About": { en: "About", ar: "من نحن" },
  "collectionDesc.cases": { en: "Evidence of work and measurable change", ar: "أدلة على العمل والتغيير القابل للقياس" },
  "collectionDesc.publications": { en: "Research, policy briefs and working papers", ar: "الأبحاث وموجزات السياسات وأوراق العمل" },
  "collectionDesc.instruments": { en: "Frameworks, methods and practical tools", ar: "الأطر والمناهج والأدوات العملية" },
  "collectionDesc.courses": { en: "Learning programmes and opportunities", ar: "برامج التعلم والفرص" },
  "collectionDesc.experts": { en: "Expert profiles and areas of practice", ar: "ملفات الخبراء ومجالات الممارسة" },
  "collectionDesc.partners": { en: "Organisations we deliver with", ar: "الجهات التي نعمل معها" },
  "collectionDesc.vacancies": { en: "Open roles and assignments", ar: "الوظائف والمهام المتاحة" },
  "collectionDesc.initiatives": { en: "Programmes we are currently advancing", ar: "البرامج التي نعمل على تقديمها" },
  "collectionDesc.audiences": { en: "The communities we serve", ar: "المجتمعات التي نخدمها" },
  "collectionDesc.team": { en: "Named people, roles and photos", ar: "الأسماء والأدوار والصور" },
  "collectionDesc.testimonials": { en: "Client feedback shown on the site", ar: "آراء العملاء المعروضة في الموقع" },
  "collectionDesc.awards": { en: "Recognition and certifications", ar: "الجوائز والاعتمادات" },
  "collectionDesc.clients": { en: "Client types and references", ar: "أنواع العملاء والمراجع" },
  "chrome.signOut": { en: "Sign out", ar: "تسجيل الخروج" },
  "chrome.expandSidebar": { en: "Expand sidebar", ar: "توسيع القائمة" },
  "chrome.collapseSidebar": { en: "Collapse sidebar", ar: "طي القائمة" },
  "chrome.search": { en: "Search workspace", ar: "ابحث في مساحة العمل" },
  "chrome.searchPlaceholder": { en: "Find a collection…", ar: "ابحث عن مجموعة…" },
  "chrome.viewWebsite": { en: "View website", ar: "عرض الموقع" },
  "chrome.notifications": { en: "Notifications", ar: "الإشعارات" },
  "chrome.themeLight": { en: "Switch to light theme", ar: "التبديل إلى الوضع الفاتح" },
  "chrome.themeDark": { en: "Switch to dark theme", ar: "التبديل إلى الوضع الداكن" },
  "chrome.language": { en: "العربية", ar: "English" },
  "chrome.openNav": { en: "Open navigation", ar: "فتح القائمة" },
  "chrome.breadcrumb": { en: "Workspace", ar: "مساحة العمل" },
  "chrome.createContent": { en: "Create content", ar: "إنشاء محتوى" },
  "chrome.addItem": { en: "Add {item}", ar: "إضافة {item}" },
  "chrome.overviewEyebrow": { en: "YOUR WORKSPACE, AT A GLANCE", ar: "مساحة عملك بنظرة واحدة" },
  "chrome.overviewTitle": { en: "Workspace overview", ar: "نظرة عامة على مساحة العمل" },
  "chrome.overviewBody": {
    en: "A clear view of your content, your workflow, and what comes next.",
    ar: "رؤية واضحة لمحتواك وسير عملك وما يأتي بعده.",
  },
  "chrome.websiteEyebrow": { en: "WEBSITE MANAGEMENT", ar: "إدارة الموقع" },
  "chrome.websiteBody": {
    en: "Manage your website in one thoughtfully organised workspace.",
    ar: "أدر موقعك من مساحة عمل واحدة منظمة بعناية.",
  },
  "chrome.loadError": { en: "Could not load workspace data", ar: "تعذّر تحميل بيانات مساحة العمل" },
  "chrome.retry": { en: "Retry", ar: "إعادة المحاولة" },
  "chrome.footerTagline": { en: "Leverage for Good.", ar: "نفع للخير." },
  "chrome.liveWorkspace": { en: "Live workspace", ar: "مساحة عمل مباشرة" },
  "chrome.syncing": { en: "Syncing", ar: "جارٍ التحديث" },
  "chrome.signedIn": { en: "Signed in", ar: "تم تسجيل الدخول" },
  "modal.createTitle": { en: "What would you like to create?", ar: "ماذا تريد إنشاء؟" },
  "modal.createBody": {
    en: "Choose a collection. You can save drafts and move records through the publishing workflow.",
    ar: "اختر مجموعة. يمكنك حفظ المسودات ونقل السجلات عبر سير النشر.",
  },
  "modal.notificationsEmpty": { en: "No notifications yet", ar: "لا توجد إشعارات بعد" },
  "modal.notificationsBody": {
    en: "Review requests, scheduled publications and system alerts will appear here.",
    ar: "ستظهر هنا طلبات المراجعة والمنشورات المجدولة وتنبيهات النظام.",
  },
  "modal.guideTitle": { en: "Your publishing guide", ar: "دليل النشر الخاص بك" },
  "modal.guideBody": {
    en: "Good evidence is structured, bilingual and reviewed. Follow this sequence for every new case study.",
    ar: "الدليل الجيد منظم وثنائي اللغة ومراجَع. اتبع هذا التسلسل لكل دراسة حالة جديدة.",
  },
  "modal.guide1": { en: "Prepare the evidence", ar: "جهّز الأدلة" },
  "modal.guide1Body": {
    en: "Add the client, mandate, constraint, work delivered, outcomes and measurement. Include a verifiable source.",
    ar: "أضف العميل والتكليف والقيد والعمل المُنجز والنتائج والقياس، مع مصدر يمكن التحقق منه.",
  },
  "modal.guide2": { en: "Add both languages", ar: "أضف اللغتين" },
  "modal.guide2Body": {
    en: "English and Arabic belong to one record. Review each translation separately.",
    ar: "الإنجليزية والعربية جزء من سجل واحد. راجع كل ترجمة على حدة.",
  },
  "modal.guide3": { en: "Review before publishing", ar: "راجع قبل النشر" },
  "modal.guide3Body": {
    en: "Request review, obtain approval and verify publication permission before moving a record to Published.",
    ar: "اطلب المراجعة واحصل على الموافقة وتحقق من إذن النشر قبل نقل السجل إلى منشور.",
  },

  /* ---------------------------------------------------------------------- */
  /* Statuses (submissions + workflow)                                      */
  /* ---------------------------------------------------------------------- */
  "status.NEW": { en: "New", ar: "جديد" },
  "status.IN_REVIEW": { en: "In review", ar: "قيد المراجعة" },
  "status.APPROVED": { en: "Approved", ar: "موافَق عليه" },
  "status.REJECTED": { en: "Rejected", ar: "مرفوض" },
  "status.ARCHIVED": { en: "Archived", ar: "مؤرشف" },
  "status.DRAFT": { en: "Draft", ar: "مسودة" },
  "status.REVIEW": { en: "Review", ar: "قيد المراجعة" },
  "status.SCHEDULED": { en: "Scheduled", ar: "مجدول" },
  "status.PUBLISHED": { en: "Published", ar: "منشور" },
  "status.UNPUBLISHED": { en: "Unpublished", ar: "غير منشور" },

  /* ---------------------------------------------------------------------- */
  /* Overview                                                               */
  /* ---------------------------------------------------------------------- */
  "overview.eyebrow": { en: "Content operations / Overview", ar: "عمليات المحتوى / نظرة عامة" },
  "overview.title": { en: "What needs your attention", ar: "ما يحتاج إلى انتباهك" },
  "overview.connecting": { en: "Connecting…", ar: "جارٍ الاتصال…" },
  "overview.boardPending": {
    en: "The workflow board has not loaded yet.",
    ar: "لم تُحمّل لوحة سير العمل بعد.",
  },
  "overview.stuck": {
    en: "{n} records are stuck in the pipeline.",
    ar: "{n} سجلات متوقفة في سير العمل.",
  },
  "overview.clear": {
    en: "Nothing is blocked. The pipeline is clear.",
    ar: "لا شيء متوقف. سير العمل يسير بسلاسة.",
  },
  "overview.needReview": { en: "{n} need your review", ar: "{n} تحتاج مراجعتك" },
  "overview.allCaughtUp": { en: "All caught up", ar: "كل شيء تحت السيطرة" },
  "overview.pipelineHealth": { en: "Pipeline health at a glance", ar: "حالة سير العمل بنظرة سريعة" },
  "overview.decisions": { en: "Needs your decision", ar: "يحتاج قرارك" },
  "overview.decisionsHint": {
    en: "Ranked by risk and time in stage. Oldest issues first.",
    ar: "مرتبة حسب الخطورة ومدة البقاء في المرحلة. الأقدم أولاً.",
  },
  "overview.openBoard": { en: "Open board", ar: "فتح اللوحة" },
  "overview.review": { en: "Review", ar: "مراجعة" },
  "overview.nothing": { en: "Nothing needs you", ar: "لا شيء يحتاجك" },
  "overview.nothingBody": {
    en: "Every record has an owner and a next step. New drafts, reviews and schedules will surface here.",
    ar: "كل سجل له مالك وخطوة تالية. ستظهر هنا المسودات والمراجعات والجدولة الجديدة.",
  },
  "overview.queueUnavailable": { en: "Queue unavailable", ar: "القائمة غير متاحة" },
  "overview.queueBody": {
    en: "Open the workflow board to see every record by status.",
    ar: "افتح لوحة سير العمل لرؤية كل سجل حسب حالته.",
  },
  "overview.goToBoard": { en: "Go to board", ar: "الذهاب إلى اللوحة" },
  "overview.moving": { en: "How your content is moving", ar: "كيف يتحرك محتواك" },
  "overview.live": { en: "Live", ar: "مباشر" },
  "overview.publishing": { en: "Publishing activity", ar: "نشاط النشر" },
  "overview.publishingBody": {
    en: "Records going live by publish date · {total} in the last {days} days",
    ar: "سجلات نُشرت حسب تاريخ النشر · {total} خلال آخر {days} يوم",
  },
  "overview.range7": { en: "7 days", ar: "٧ أيام" },
  "overview.range14": { en: "14 days", ar: "١٤ يوماً" },
  "overview.range30": { en: "30 days", ar: "٣٠ يوماً" },
  "overview.boardNotLoaded": { en: "Board not loaded", ar: "لم تُحمّل اللوحة" },
  "overview.boardBody": {
    en: "Publishing activity appears once the workflow board responds.",
    ar: "يظهر نشاط النشر بعد استجابة لوحة سير العمل.",
  },
  "overview.noPublishes": { en: "No publishes in this window", ar: "لا منشورات في هذه الفترة" },
  "overview.noPublishesBody": {
    en: "Choose a longer range, or publish a record from the workflow board.",
    ar: "اختر فترة أطول، أو انشر سجلاً من لوحة سير العمل.",
  },
  "overview.publishedRecords": { en: "Published records", ar: "السجلات المنشورة" },
  "overview.openWorkflow": { en: "Open workflow", ar: "فتح سير العمل" },
  "overview.statusMix": { en: "Status mix", ar: "توزيع الحالات" },
  "overview.statusMixBody": { en: "Where every record currently sits.", ar: "مكان وجود كل سجل حالياً." },
  "overview.noRecords": { en: "No records yet", ar: "لا توجد سجلات بعد" },
  "overview.noRecordsBody": {
    en: "Status distribution will appear as content is added.",
    ar: "سيظهر توزيع الحالات مع إضافة المحتوى.",
  },
  "kpi.records": { en: "Total records", ar: "إجمالي السجلات" },
  "kpi.recordsHint": { en: "Across all collections", ar: "في كل المجموعات" },
  "kpi.published": { en: "Published", ar: "منشور" },
  "kpi.publishedHint": { en: "Live on the public site", ar: "مباشر على الموقع العام" },
  "kpi.review": { en: "In review", ar: "قيد المراجعة" },
  "kpi.reviewHint": { en: "Awaiting an approver", ar: "بانتظار الموافق" },
  "kpi.decisions": { en: "Needs a decision", ar: "يحتاج قرارك" },
  "kpi.decisionsHint": { en: "Stuck in the pipeline", ar: "متوقف في سير العمل" },
  "kpi.boardHint": { en: "Board not loaded", ar: "لم تُحمّل اللوحة" },
  "attention.untitled": { en: "Untitled record", ar: "سجل بلا عنوان" },
  "attention.scheduled": { en: "Scheduled for {date} and still unpublished", ar: "مجدول في {date} ولا يزال غير منشور" },
  "attention.waiting": { en: "Waiting on a reviewer for {n} days", ar: "بانتظار مراجع منذ {n} يوماً" },
  "attention.approved": { en: "Approved {n} days ago with no publish date", ar: "موافَق عليه قبل {n} يوماً دون تاريخ نشر" },
  "attention.unpublished": { en: "Off the site for {n} days — republish or archive", ar: "خارج الموقع منذ {n} يوماً — أعد النشر أو أرشفه" },
  "attention.draft": { en: "Draft untouched for {n} days", ar: "مسودة لم تُلمس منذ {n} يوماً" },

  /* ---------------------------------------------------------------------- */
  /* Submissions                                                            */
  /* ---------------------------------------------------------------------- */
  "kind.CONTACT": { en: "Contact", ar: "تواصل" },
  "kind.EXPERT_REGISTRATION": { en: "Expert", ar: "خبير" },
  "kind.SEAT_RESERVATION": { en: "Seat", ar: "مقعد" },
  "kind.TENDER_INTEREST": { en: "Tender", ar: "مناقصة" },
  "kind.TEAM_PROPOSAL": { en: "Team", ar: "فريق" },
  "kind.JOB_APPLICATION": { en: "Job", ar: "وظيفة" },
  "kind.PUBLICATION_REQUEST": { en: "Publication", ar: "منشور" },
  "kind.NEWSLETTER": { en: "Newsletter", ar: "نشرة بريدية" },
  "kind.CONTRIBUTION": { en: "Contribution", ar: "مساهمة" },
  "kind.MORPHE_LEAD": { en: "Morphe lead", ar: "عميل محتمل" },
  "submissions.title": { en: "Submissions inbox", ar: "صندوق الطلبات الواردة" },
  "submissions.subtitle": {
    en: "Incoming contact, tender, registration and newsletter forms from the public site.",
    ar: "طلبات التواصل والمناقصات والتسجيل والنشرة البريدية من الموقع العام.",
  },
  "submissions.private": { en: "Submissions are private", ar: "الطلبات الواردة خاصة" },
  "submissions.privateBody": {
    en: "Sign in as an admin to read incoming contact, tender and registration submissions.",
    ar: "سجّل الدخول كمسؤول لقراءة طلبات التواصل والمناقصات والتسجيل.",
  },
  "submissions.all": { en: "All", ar: "الكل" },
  "submissions.export": { en: "Export CSV", ar: "تصدير CSV" },
  "submissions.exporting": { en: "Exporting…", ar: "جارٍ التصدير…" },
  "submissions.noMatch": { en: "No submissions match the current filters", ar: "لا طلبات تطابق المرشحات الحالية" },
  "submissions.empty": { en: "Nothing here yet", ar: "لا شيء هنا بعد" },
  "submissions.emptyBody": {
    en: "New submissions from the public site will appear here.",
    ar: "ستظهر هنا الطلبات الجديدة من الموقع العام.",
  },
  "submissions.page": { en: "Page {page} of {total}", ar: "صفحة {page} من {total}" },
  "submissions.anonymous": { en: "Anonymous", ar: "مجهول" },
  "submissions.status": { en: "Status", ar: "الحالة" },
  "submissions.email": { en: "Email", ar: "البريد الإلكتروني" },
  "submissions.source": { en: "Source", ar: "المصدر" },
  "submissions.received": { en: "Received", ar: "تاريخ الاستلام" },
  "submissions.lastDecision": { en: "Last decision", ar: "آخر قرار" },
  "submissions.expertLinked": { en: "Linked to expert profile", ar: "مرتبط بملف خبير" },
  "submissions.message": { en: "Message", ar: "الرسالة" },
  "submissions.attachments": { en: "Attachments", ar: "المرفقات" },
  "submissions.decisionTrail": { en: "Decision trail", ar: "سجل القرارات" },
  "submissions.system": { en: "System", ar: "النظام" },
  "submissions.moved": { en: "moved", ar: "نقل" },
  "submissions.cv": { en: "CV", ar: "السيرة الذاتية" },
  "submissions.document": { en: "Document", ar: "مستند" },
  "submissions.viewCv": { en: "View CV", ar: "عرض السيرة" },
  "submissions.download": { en: "Download", ar: "تنزيل" },
  "submissions.confirmRejection": { en: "Confirm rejection", ar: "تأكيد الرفض" },
  "submissions.confirmAction": { en: "Confirm {action}", ar: "تأكيد {action}" },
  "submissions.reasonBody": {
    en: "The reason is recorded in the audit trail and emailed to the sender.",
    ar: "يُسجّل السبب في سجل التدقيق ويُرسل بالبريد إلى صاحب الطلب.",
  },
  "submissions.noteBody": {
    en: "The note is recorded in the audit trail. Approval also emails the sender.",
    ar: "تُسجّل الملاحظة في سجل التدقيق، كما يُرسل إشعار بالموافقة إلى صاحب الطلب.",
  },
  "submissions.rejectionReason": { en: "Rejection reason", ar: "سبب الرفض" },
  "submissions.reviewNote": { en: "Review note", ar: "ملاحظة المراجعة" },
  "submissions.reasonHint": { en: "Explain why this cannot move forward.", ar: "اشرح سبب عدم إمكانية المتابعة." },
  "submissions.noteHint": { en: "What did you verify?", ar: "ما الذي تحققت منه؟" },
  "submissions.reasonPlaceholder": { en: "e.g. The role has been filled", ar: "مثال: تم شغل الوظيفة" },
  "submissions.notePlaceholder": { en: "e.g. Credentials and portfolio verified", ar: "مثال: تم التحقق من المؤهلات والأعمال" },
  "submissions.cancel": { en: "Cancel", ar: "إلغاء" },
  "submissions.reject": { en: "Reject submission", ar: "رفض الطلب" },
  "submissions.applying": { en: "Applying…", ar: "جارٍ التطبيق…" },
  "submissions.close": { en: "Close", ar: "إغلاق" },
  "submissions.delete": { en: "Delete submission", ar: "حذف الطلب" },
  "submissions.deleting": { en: "Deleting…", ar: "جارٍ الحذف…" },
  "submissions.noAction": { en: "No further action available", ar: "لا توجد إجراءات إضافية" },
  "submissions.decisionSuccess": { en: "Submission {status}", ar: "تم {status} الطلب" },
  "submissions.expertCreated": {
    en: "An expert record was created or linked from this application.",
    ar: "تم إنشاء ملف خبير أو ربطه بهذا الطلب.",
  },
  "submissions.noteRequired": { en: "Add a review note before continuing", ar: "أضف ملاحظة مراجعة قبل المتابعة" },
  "submissions.reasonRequired": { en: "Add a reason before rejecting this submission", ar: "أضف سبباً قبل رفض هذا الطلب" },
  "submissions.cvViewer": { en: "CV viewer", ar: "عارض السيرة الذاتية" },
  "submissions.privateDoc": { en: "Private document · only workspace admins can open it", ar: "مستند خاص · يمكن للمسؤولين فقط فتحه" },
  "submissions.openNewTab": { en: "Open in new tab", ar: "فتح في تبويب جديد" },
  "submissions.loading": { en: "Loading submissions", ar: "جارٍ تحميل الطلبات" },
  "submissions.expertRecord": { en: "Expert record", ar: "ملف الخبير" },
  "submissions.cancelDecision": { en: "Cancel decision", ar: "إلغاء القرار" },
  "submissions.viewerTitle": { en: "CV viewer — {name}", ar: "عارض السيرة — {name}" },
  "submissions.cvTitle": { en: "CV: {name}", ar: "السيرة: {name}" },
  "time.justNow": { en: "just now", ar: "الآن" },
  "time.minutes": { en: "{n}m ago", ar: "قبل {n} دقيقة" },
  "time.hours": { en: "{n}h ago", ar: "قبل {n} ساعة" },
  "time.days": { en: "{n}d ago", ar: "قبل {n} يوم" },

  // Content editor
  "editor.newRecord": { en: "New record", ar: "سجل جديد" },
  "editor.notSaved": { en: "Not saved yet", ar: "لم يُحفظ بعد" },
  "editor.draftRestored": {
    en: "Unsaved changes restored",
    ar: "تمت استعادة التغييرات غير المحفوظة",
  },
  "editor.discardDraft": { en: "Discard", ar: "تجاهل" },
  "editor.desktopPreview": { en: "Desktop preview", ar: "معاينة سطح المكتب" },
  "editor.mobilePreview": { en: "Mobile preview", ar: "معاينة الهاتف" },
  "editor.requiredFilled": { en: "Required fields filled", ar: "الحقول المطلوبة مكتملة" },
  "editor.incomplete": { en: "Incomplete", ar: "غير مكتمل" },
  "editor.tabContent": { en: "Content", ar: "المحتوى" },
  "editor.tabSeo": { en: "SEO", ar: "تحسين البحث" },
  "editor.tabPublishing": { en: "Publishing", ar: "النشر" },
  "editor.previewNote": {
    en: "Temporary layout preview only. This is not the public site.",
    ar: "معاينة مؤقتة للتخطيط فقط. هذا ليس الموقع العام.",
  },
  "editor.enterField": { en: "Enter {field}", ar: "أدخل {field}" },
  "editor.slug": { en: "Slug", ar: "الرابط المختصر" },
  "editor.slugHint": { en: "Leave blank to generate from the title.", ar: "اتركه فارغاً لإنشاء الرابط من العنوان." },
  "editor.seoTitle": { en: "SEO title", ar: "عنوان تحسين البحث" },
  "editor.seoDescription": { en: "SEO description", ar: "وصف تحسين البحث" },
  "editor.canonical": { en: "Canonical URL", ar: "الرابط الأساسي" },
  "editor.visibility": { en: "Search engine visibility", ar: "ظهور في محركات البحث" },
  "editor.allowIndex": { en: "Allow indexing", ar: "السماح بالفهرسة" },
  "editor.noindex": { en: "Noindex", ar: "عدم الفهرسة" },
  "editor.workflow": { en: "Workflow", ar: "سير العمل" },
  "editor.workflowBody": {
    en: "Move this record through the publishing states. Approver states are restricted to admin and lead roles.",
    ar: "انقل هذا السجل عبر حالات النشر. حالات الموافقة مقصورة على المسؤولين والقيادة.",
  },
  "editor.approverAction": { en: "Approver action", ar: "إجراء موافقة" },
  "editor.archive": { en: "Archive", ar: "أرشفة" },
  "editor.moveTo": { en: "Move to {status}", ar: "نقل إلى {status}" },
  "editor.sourceRef": { en: "Source / permission reference", ar: "مرجع المصدر / الإذن" },
  "editor.sourceRefHint": { en: "Reference or supporting evidence", ar: "المرجع أو الدليل الداعم" },
  "editor.scheduledPublish": { en: "Scheduled publish date", ar: "تاريخ النشر المجدول" },
  "editor.scheduledUnpublish": { en: "Scheduled unpublish date", ar: "تاريخ إلغاء النشر المجدول" },
  "editor.liveSave": {
    en: "Saving keeps a workspace copy; only published records appear on the site",
    ar: "الحفظ يُبقي نسخة في مساحة العمل؛ السجلات المنشورة فقط تظهر على الموقع",
  },
  "editor.notLive": {
    en: "Not on the public site yet",
    ar: "غير ظاهر على الموقع العام بعد",
  },
  "editor.notLiveBody": {
    en: "Saved as {status}. Public pages only show published records, so this stays invisible until you publish it.",
    ar: "محفوظ كـ {status}. الصفحات العامة تعرض السجلات المنشورة فقط، لذا يبقى غير ظاهر حتى تنشره.",
  },
  "editor.notLiveApprover": {
    en: "An approver has to publish this record.",
    ar: "يجب أن ينشر هذا السجل أحد المسؤولين.",
  },
  "editor.notLiveRestore": {
    en: "Restore this record to a draft from the Publishing tab to publish it again.",
    ar: "أعد هذا السجل إلى مسودة من تبويب النشر لنشره مرة أخرى.",
  },
  "editor.publishNow": { en: "Publish now", ar: "نشر الآن" },
  "editor.published": {
    en: "Published — live on the site",
    ar: "تم النشر — ظاهر على الموقع",
  },
  "editor.backToEditor": { en: "Back to editor", ar: "العودة إلى المحرر" },
  "editor.previewLayout": { en: "Preview layout", ar: "معاينة التخطيط" },
  "editor.delete": { en: "Delete", ar: "حذف" },
  "editor.saving": { en: "Saving…", ar: "جارٍ الحفظ…" },
  "editor.saveChanges": { en: "Save changes", ar: "حفظ التغييرات" },
  "editor.create": { en: "Create {item}", ar: "إنشاء {item}" },
  "editor.confirmDelete": { en: "Confirm deletion", ar: "تأكيد الحذف" },
  "editor.deleteQuestion": { en: "Delete this record?", ar: "حذف هذا السجل؟" },
  "editor.deleteBody": {
    en: "This action cannot be undone. The record will be removed from the workspace and the public site.",
    ar: "لا يمكن التراجع عن هذا الإجراء. سيُزال السجل من مساحة العمل والموقع العام.",
  },
  "editor.cancel": { en: "Cancel", ar: "إلغاء" },
  "editor.deleting": { en: "Deleting…", ar: "جارٍ الحذف…" },
  "editor.deletePermanent": { en: "Delete permanently", ar: "حذف نهائي" },
  "editor.history": { en: "History", ar: "السجل" },
  "editor.fieldRequired": { en: "{field} is required", ar: "{field} مطلوب" },
  "editor.saved": { en: "Changes saved", ar: "تم حفظ التغييرات" },
  "editor.savedNotPublished": {
    en: "Changes saved — still not published, so the site is unchanged",
    ar: "تم حفظ التغييرات — لم تُنشر بعد، لذا لم يتغير الموقع",
  },
  "editor.created": {
    en: "Created as a draft — publish it to show it on the site",
    ar: "أُنشئ كمسودة — انشره ليظهر على الموقع",
  },
  "editor.statusUpdated": { en: "Status updated", ar: "تم تحديث الحالة" },
  "editor.deleted": { en: "Content deleted", ar: "تم حذف المحتوى" },
  "editor.previewTitle": { en: "Draft layout preview", ar: "معاينة تخطيط المسودة" },

  // Content catalogue
  "content.search": { en: "Search collections", ar: "البحث في المجموعات" },
  "content.searchPlaceholder": { en: "Search content collections…", ar: "ابحث في مجموعات المحتوى…" },
  "content.filterGroup": { en: "Filter collection group", ar: "تصفية مجموعة المجموعات" },
  "content.sort": { en: "Sort collections", ar: "ترتيب المجموعات" },
  "content.defaultOrder": { en: "Default order", ar: "الترتيب الافتراضي" },
  "content.allCollections": { en: "All collections", ar: "كل المجموعات" },
  "content.records": { en: "{n} records", ar: "{n} سجلات" },
  "content.manage": { en: "Manage", ar: "إدارة" },
  "content.noMatch": { en: "No matching collections", ar: "لا توجد مجموعات مطابقة" },
  "content.noMatchBody": {
    en: "Try a different search term or collection group.",
    ar: "جرّب كلمة بحث أو مجموعة مختلفة.",
  },

  // Activity log
  "activity.title": { en: "Activity log", ar: "سجل النشاط" },
  "activity.subtitle": { en: "The audit trail across the workspace.", ar: "سجل التدقيق عبر مساحة العمل." },
  "activity.empty": { en: "No activity yet", ar: "لا يوجد نشاط بعد" },
  "activity.emptyBody": {
    en: "Actions across content and members will be recorded here.",
    ar: "ستُسجّل هنا الإجراءات المتعلقة بالمحتوى والأعضاء.",
  },
  "activity.loadMore": { en: "Load more", ar: "تحميل المزيد" },
  "activity.moreError": {
    en: "Couldn't load more activity. The list you have is still valid.",
    ar: "تعذّر تحميل المزيد من النشاط. القائمة الحالية صالحة.",
  },

  // Settings
  "settings.workspace": { en: "Workspace", ar: "مساحة العمل" },
  "settings.workspaceBody": { en: "Workspace and account details.", ar: "بيانات مساحة العمل والحساب." },
  "settings.signedInAs": { en: "Signed in as", ar: "مسجّل الدخول كـ" },
  "settings.email": { en: "Email", ar: "البريد الإلكتروني" },
  "settings.role": { en: "Role", ar: "الدور" },
  "settings.changePassword": { en: "Change password", ar: "تغيير كلمة المرور" },
  "settings.changePasswordBody": { en: "Update the password for your account.", ar: "حدّث كلمة مرور حسابك." },
  "settings.currentPassword": { en: "Current password", ar: "كلمة المرور الحالية" },
  "settings.newPassword": { en: "New password", ar: "كلمة المرور الجديدة" },
  "settings.passwordHint": { en: "12+ chars: upper, lower, number, special.", ar: "١٢ حرفاً أو أكثر: كبير، صغير، رقم، رمز خاص." },
  "settings.confirmPassword": { en: "Confirm new password", ar: "تأكيد كلمة المرور الجديدة" },
  "settings.updating": { en: "Updating…", ar: "جارٍ التحديث…" },
  "settings.updatePassword": { en: "Update password", ar: "تحديث كلمة المرور" },
  "settings.updated": {
    en: "✓ Your password was updated. You will need to sign in again on all devices.",
    ar: "✓ تم تحديث كلمة المرور. ستحتاج إلى تسجيل الدخول مجدداً على جميع الأجهزة.",
  },
  "settings.passwordUpdated": { en: "Password updated", ar: "تم تحديث كلمة المرور" },
  "settings.passwordFailed": { en: "Could not update the password. Try again.", ar: "تعذّر تحديث كلمة المرور. حاول مجدداً." },

  // Collection records table
  "collection.allContent": { en: "All content", ar: "كل المحتوى" },
  "collection.search": { en: "Search {name}…", ar: "ابحث في {name}…" },
  "collection.searchAria": { en: "Search {name}", ar: "البحث في {name}" },
  "collection.filters": { en: "Filters", ar: "عوامل التصفية" },
  "collection.geography": { en: "Geography", ar: "الجغرافيا" },
  "collection.filterGeography": { en: "Filter by geography", ar: "تصفية حسب الجغرافيا" },
  "collection.sector": { en: "Sector", ar: "القطاع" },
  "collection.filterSector": { en: "Filter by sector", ar: "تصفية حسب القطاع" },
  "collection.colTitle": { en: "Title", ar: "العنوان" },
  "collection.colStatus": { en: "Status", ar: "الحالة" },
  "collection.colLanguages": { en: "Languages", ar: "اللغات" },
  "collection.colLastUpdated": { en: "Last updated", ar: "آخر تحديث" },
  "collection.loadFailed": { en: "Failed to load items", ar: "تعذّر تحميل العناصر" },
  "collection.emptyTitle": { en: "No {name} yet", ar: "لا توجد {name} بعد" },
  "collection.emptyBody": {
    en: "Create your first record to see it here.",
    ar: "أنشئ أول سجل لرؤيته هنا.",
  },
  "collection.add": { en: "Add {item}", ar: "إضافة {item}" },

  // Media library
  "media.title": { en: "Media library", ar: "مكتبة الوسائط" },
  "media.subtitle": {
    en: "Upload and manage images and documents for your content.",
    ar: "ارفع وأدر الصور والمستندات الخاصة بمحتواك.",
  },
  "media.upload": { en: "Upload", ar: "رفع" },
  "media.storageTitle": { en: "Media storage not configured", ar: "تخزين الوسائط غير مُعدّ" },
  "media.storageBody": {
    en: "Storage is not configured on this environment, so uploads stay disabled.",
    ar: "التخزين غير مُعدّ في هذه البيئة، لذا يظل الرفع معطلاً.",
  },
  "media.loading": { en: "Loading media", ar: "جارٍ تحميل الوسائط" },
  "media.empty": { en: "No files yet", ar: "لا توجد ملفات بعد" },
  "media.emptyBody": {
    en: "Drag and drop files here, or click to upload.",
    ar: "اسحب الملفات وأفلتها هنا، أو انقر للرفع.",
  },
  "media.allowed": {
    en: "Allowed: JPEG, PNG, GIF, WebP, SVG and PDF (max 15 MB)",
    ar: "المسموح: JPEG وPNG وGIF وWebP وSVG وPDF (بحد أقصى ١٥ ميجابايت)",
  },
  "media.altEn": { en: "Alt text · EN", ar: "النص البديل · EN" },
  "media.altAr": { en: "Alt text · AR", ar: "النص البديل · AR" },
  "media.describeEn": { en: "Describe the image", ar: "صف الصورة" },
  "media.describeAr": { en: "صف الصورة", ar: "وصف الصورة" },
  "media.copyUrl": { en: "Copy URL", ar: "نسخ الرابط" },
  "media.preview": { en: "Preview", ar: "معاينة" },
  "media.deleteFile": { en: "Delete {name}", ar: "حذف {name}" },
  "media.openNewTab": { en: "Open in new tab", ar: "فتح في تبويب جديد" },
  "media.file": { en: "file", ar: "ملف" },
  "media.typeInvalid": {
    en: "File type {type} is not allowed. Allowed: images and PDF files.",
    ar: "نوع الملف {type} غير مسموح. المسموح: الصور وملفات PDF.",
  },
  "media.typeUnknown": { en: "unknown", ar: "غير معروف" },
  "media.tooLarge": {
    en: "File size {size} exceeds the 15 MB limit.",
    ar: "حجم الملف {size} يتجاوز حد ١٥ ميجابايت.",
  },
  "media.uploaded": { en: "Files uploaded", ar: "تم رفع الملفات" },
  "media.deleted": { en: "File deleted", ar: "تم حذف الملف" },
  "media.altSaved": { en: "Alt text saved", ar: "تم حفظ النص البديل" },
  "media.urlCopied": { en: "URL copied to clipboard", ar: "تم نسخ الرابط" },
  "media.copyFailed": { en: "Could not copy URL", ar: "تعذّر نسخ الرابط" },

  // Media picker used by image fields in the content editor
  "assetPicker.title": { en: "Choose an image", ar: "اختر صورة" },
  "assetPicker.choose": { en: "Choose from media", ar: "اختر من الوسائط" },
  "assetPicker.clear": { en: "Clear", ar: "إزالة" },
  "assetPicker.search": { en: "Search images", ar: "ابحث في الصور" },
  "assetPicker.empty": { en: "No images found", ar: "لم يتم العثور على صور" },
  "assetPicker.loadFailed": { en: "Could not load the media library", ar: "تعذّر تحميل مكتبة الوسائط" },

  // Workflow board
  "workflow.title": { en: "From draft to publication", ar: "من المسودة إلى النشر" },
  "workflow.subtitle": {
    en: "Drag a record into any state to move it through the workflow. Drop it and a window explains what happens before anything is saved.",
    ar: "اسحب سجلاً إلى أي حالة لنقله عبر سير العمل. عند الإفلات، تشرح نافذة ما سيحدث قبل حفظ أي شيء.",
  },
  "workflow.stateGuide": { en: "State guide", ar: "دليل الحالات" },
  "workflow.dropHere": { en: "Drop a record here", ar: "أفلت سجلاً هنا" },
  "workflow.moveToAnother": { en: "Move to another state", ar: "نقل إلى حالة أخرى" },
  "workflow.moveRecordTo": { en: "Move {name} to another state", ar: "نقل {name} إلى حالة أخرى" },
  "workflow.guideTitle": { en: "Workflow state guide", ar: "دليل حالات سير العمل" },
  "workflow.guideIntro": {
    en: "Each state has a specific job. Moving a record into one makes the following happen on the public site and inside the workspace.",
    ar: "لكل حالة وظيفة محددة. نقل سجل إلى إحداها يؤدي إلى ما يلي على الموقع العام وداخل مساحة العمل.",
  },
  "workflow.gotIt": { en: "Got it", ar: "فهمت" },
  "workflow.moveRecord": { en: "Move {name}", ar: "نقل {name}" },
  "workflow.currentlyIn": { en: "Currently in", ar: "الحالي:" },
  "workflow.chooseNext": { en: "Choose where to move it next.", ar: "اختر المكان الذي تريد نقله إليه تالياً." },
  "workflow.cancel": { en: "Cancel", ar: "إلغاء" },
  "workflow.moveTo": { en: "Move to {status}", ar: "نقل إلى {status}" },
  "workflow.from": { en: "From", ar: "من" },
  "workflow.to": { en: "To", ar: "إلى" },
  "workflow.untitledRecord": { en: "Untitled record", ar: "سجل بلا عنوان" },
  "workflow.whatHappens": { en: "What happens when you confirm", ar: "ما الذي يحدث عند التأكيد" },
  "workflow.approverRequired": {
    en: "Approver action — your admin or lead role is required.",
    ar: "إجراء موافقة — يتطلب دور المسؤول أو القيادة.",
  },
  "workflow.moving": { en: "Moving…", ar: "جارٍ النقل…" },
  "workflow.moveNotAllowed": { en: "Move not allowed", ar: "النقل غير مسموح" },
  "workflow.couldNotMove": { en: "Could not move record", ar: "تعذّر نقل السجل" },
  "workflow.unknownType": { en: "Unknown content type: {kind}", ar: "نوع محتوى غير معروف: {kind}" },
  "workflow.statusUpdated": { en: "Status updated", ar: "تم تحديث الحالة" },
  "workflow.movedTo": { en: "{name} moved to {status}.", ar: "تم نقل {name} إلى {status}." },
  "workflow.couldNotUpdate": { en: "Could not update status", ar: "تعذّر تحديث الحالة" },
  "workflow.alreadyInState": { en: "Already in this state", ar: "في هذه الحالة بالفعل" },
  "workflow.cannotMove": { en: "Cannot move from {from} to {to}", ar: "لا يمكن النقل من {from} إلى {to}" },
  "workflow.requiresApprover": { en: "Requires an admin or lead role", ar: "يتطلب دور مسؤول أو قيادة" },

  // Data subject requests
  "dr.title": { en: "Data Subject Requests", ar: "طلبات أصحاب البيانات" },
  "dr.subtitle": {
    en: "Manage GDPR/PDPL data subject requests: access, rectification, erasure, and more.",
    ar: "أدر طلبات أصحاب البيانات وفق GDPR/PDPL: الوصول والتصحيح والحذف وغيرها.",
  },
  "dr.newRequest": { en: "New Request", ar: "طلب جديد" },
  "dr.search": { en: "Search requests…", ar: "ابحث في الطلبات…" },
  "dr.searchAria": { en: "Search data requests", ar: "البحث في طلبات البيانات" },
  "dr.status": { en: "Status", ar: "الحالة" },
  "dr.allStatuses": { en: "All statuses", ar: "كل الحالات" },
  "dr.status.PENDING": { en: "Pending", ar: "قيد الانتظار" },
  "dr.status.IN_PROGRESS": { en: "In progress", ar: "قيد التنفيذ" },
  "dr.status.COMPLETED": { en: "Completed", ar: "مكتمل" },
  "dr.status.REJECTED": { en: "Rejected", ar: "مرفوض" },
  "dr.type.ACCESS": { en: "Access my data", ar: "الوصول إلى بياناتي" },
  "dr.type.RECTIFICATION": { en: "Correct my data", ar: "تصحيح بياناتي" },
  "dr.type.ERASURE": { en: "Delete my data", ar: "حذف بياناتي" },
  "dr.type.RESTRICTION": { en: "Restrict processing", ar: "تقييد المعالجة" },
  "dr.type.PORTABILITY": { en: "Port my data", ar: "نقل بياناتي" },
  "dr.type.OBJECTION": { en: "Object to processing", ar: "الاعتراض على المعالجة" },
  "dr.type.WITHDRAW_CONSENT": { en: "Withdraw consent", ar: "سحب الموافقة" },
  "dr.empty": { en: "No requests yet", ar: "لا توجد طلبات بعد" },
  "dr.emptyBody": { en: "Data subject requests will appear here.", ar: "ستظهر طلبات أصحاب البيانات هنا." },
  "dr.firstRequest": { en: "Submit your first request", ar: "أرسل أول طلب لك" },
  "dr.colType": { en: "Type", ar: "النوع" },
  "dr.colEmail": { en: "Email", ar: "البريد الإلكتروني" },
  "dr.colName": { en: "Name", ar: "الاسم" },
  "dr.colCreated": { en: "Created", ar: "تاريخ الإنشاء" },
  "dr.colActions": { en: "Actions", ar: "الإجراءات" },
  "dr.edit": { en: "Edit {type}", ar: "تعديل {type}" },
  "dr.export": { en: "Export data", ar: "تصدير البيانات" },
  "dr.delete": { en: "Delete {type}", ar: "حذف {type}" },
  "dr.confirm": { en: "Confirm", ar: "تأكيد" },
  "dr.editRequest": { en: "Edit Request", ar: "تعديل الطلب" },
  "dr.newDataRequest": { en: "New Data Subject Request", ar: "طلب جديد لصاحب بيانات" },
  "dr.requestType": { en: "Request Type", ar: "نوع الطلب" },
  "dr.name": { en: "Name", ar: "الاسم" },
  "dr.details": { en: "Details", ar: "التفاصيل" },
  "dr.detailsHint": {
    en: "Required for rectification and erasure requests",
    ar: "مطلوب لطلبات التصحيح والحذف",
  },
  "dr.fullName": { en: "Full name", ar: "الاسم الكامل" },
  "dr.detailsPlaceholder": { en: "Additional context or specific data points…", ar: "سياق إضافي أو نقاط بيانات محددة…" },
  "dr.cancel": { en: "Cancel", ar: "إلغاء" },
  "dr.saveChanges": { en: "Save Changes", ar: "حفظ التغييرات" },
  "dr.submitRequest": { en: "Submit Request", ar: "إرسال الطلب" },
  "dr.confirmDelete": { en: "Confirm Deletion", ar: "تأكيد الحذف" },
  "dr.deleteQuestion": {
    en: "Are you sure you want to delete this data subject request?",
    ar: "هل أنت متأكد من حذف طلب صاحب البيانات هذا؟",
  },
  "dr.typeLabel": { en: "Type:", ar: "النوع:" },
  "dr.emailLabel": { en: "Email:", ar: "البريد:" },
  "dr.cannotUndo": {
    en: "This action cannot be undone. The request record will be permanently removed.",
    ar: "لا يمكن التراجع عن هذا الإجراء. سيُحذف سجل الطلب نهائياً.",
  },
  "dr.deleting": { en: "Deleting…", ar: "جارٍ الحذف…" },
  "dr.deleteRequest": { en: "Delete Request", ar: "حذف الطلب" },
  "dr.errEmailRequired": { en: "Email is required", ar: "البريد الإلكتروني مطلوب" },
  "dr.errEmailInvalid": { en: "Enter a valid email address", ar: "أدخل بريداً إلكترونياً صالحاً" },
  "dr.errTypeRequired": { en: "Select a request type", ar: "اختر نوع الطلب" },
  "dr.errRectificationDetails": { en: "Details are required for rectification requests", ar: "التفاصيل مطلوبة لطلبات التصحيح" },
  "dr.errErasureDetails": { en: "Please explain the reason for erasure request", ar: "يرجى توضيح سبب طلب الحذف" },
  "dr.updated": { en: "Request updated", ar: "تم تحديث الطلب" },
  "dr.submitted": { en: "Request submitted", ar: "تم إرسال الطلب" },
  "dr.deleted": { en: "Request deleted", ar: "تم حذف الطلب" },
  "dr.exported": { en: "Data export downloaded for {email}", ar: "تم تنزيل تصدير البيانات لـ {email}" },

  // Users & roles
  "users.title": { en: "Users & roles", ar: "المستخدمون والأدوار" },
  "users.subtitle": {
    en: "Who can access this workspace and what they can do.",
    ar: "من يمكنه الوصول إلى مساحة العمل وما الذي يمكنه فعله.",
  },
  "users.invite": { en: "Invite member", ar: "دعوة عضو" },
  "users.empty": { en: "Only you so far", ar: "أنت فقط حتى الآن" },
  "users.inviteFirst": { en: "Invite your first teammate", ar: "ادعُ أول زميل لك" },
  "users.askAdmin": { en: "Ask an admin to invite teammates.", ar: "اطلب من مسؤول دعوة الزملاء." },
  "users.suspended": { en: "Suspended", ar: "موقوف" },
  "users.edit": { en: "Edit {name}", ar: "تعديل {name}" },
  "users.roleFor": { en: "Role for {name}", ar: "دور {name}" },
  "users.role.admin": { en: "Admin", ar: "مسؤول" },
  "users.role.lead": { en: "Lead", ar: "قيادي" },
  "users.role.member": { en: "Member", ar: "عضو" },
  "users.suspend": { en: "Suspend", ar: "إيقاف" },
  "users.resume": { en: "Resume", ar: "استئناف" },
  "users.suspendName": { en: "Suspend {name}", ar: "إيقاف {name}" },
  "users.resumeName": { en: "Resume {name}", ar: "استئناف {name}" },
  "users.deleteName": { en: "Delete {name}", ar: "حذف {name}" },
  "users.name": { en: "Name", ar: "الاسم" },
  "users.email": { en: "Email", ar: "البريد الإلكتروني" },
  "users.role": { en: "Role", ar: "الدور" },
  "users.cancel": { en: "Cancel", ar: "إلغاء" },
  "users.saving": { en: "Saving…", ar: "جارٍ الحفظ…" },
  "users.saveChanges": { en: "Save changes", ar: "حفظ التغييرات" },
  "users.removeMember": { en: "Remove member", ar: "إزالة العضو" },
  "users.removeQuestion": {
    en: "Remove this member from the workspace? They will lose access and their records will be unassigned.",
    ar: "إزالة هذا العضو من مساحة العمل؟ سيفقد الوصول وستُسحب منه سجلاته.",
  },
  "users.removing": { en: "Removing…", ar: "جارٍ الإزالة…" },
  "users.deleteMember": { en: "Delete member", ar: "حذف العضو" },
  "users.invited": { en: "Invitation sent!", ar: "تم إرسال الدعوة!" },
  "users.tempPassword": {
    en: "A temporary password has been generated. Share it securely with the new member:",
    ar: "تم إنشاء كلمة مرور مؤقتة. شاركها بأمان مع العضو الجديد:",
  },
  "users.copy": { en: "Copy", ar: "نسخ" },
  "users.existingAccount": {
    en: "The user already had an account. They can sign in with their existing password.",
    ar: "كان لدى المستخدم حساب بالفعل. يمكنه تسجيل الدخول بكلمة المرور الحالية.",
  },
  "users.inviteNote": {
    en: "If the email is new, a temporary password will be generated and shown once. If the user exists, they will be added with their existing password.",
    ar: "إذا كان البريد جديداً، سيتم إنشاء كلمة مرور مؤقتة تُعرض مرة واحدة. إذا كان المستخدم موجوداً، سيُضاف بكلمة المرور الحالية.",
  },
  "users.done": { en: "Done", ar: "تم" },
  "users.inviting": { en: "Inviting…", ar: "جارٍ الدعوة…" },
  "users.sendInvitation": { en: "Send invitation", ar: "إرسال الدعوة" },
  "users.roleUpdated": { en: "Role updated", ar: "تم تحديث الدور" },
  "users.changesSaved": { en: "Changes saved", ar: "تم حفظ التغييرات" },
  "users.memberSuspended": { en: "Member suspended", ar: "تم إيقاف العضو" },
  "users.memberResumed": { en: "Member resumed", ar: "تمت استعادة العضو" },
  "users.memberRemoved": { en: "Member removed", ar: "تمت إزالة العضو" },
  "users.inviteSentSecure": {
    en: "Invitation sent — share the temporary password securely",
    ar: "تم إرسال الدعوة — شارك كلمة المرور المؤقتة بأمان",
  },
  "users.memberAdded": { en: "Member added", ar: "تمت إضافة العضو" },

  // Website settings
  "website.title": { en: "Website settings", ar: "إعدادات الموقع" },
  "website.subtitle": {
    en: "Contact, legal identity, social links, default SEO, homepage hero, announcement banner, and navigation order.",
    ar: "بيانات التواصل والهوية القانونية وروابط التواصل الاجتماعي وإعدادات البحث الافتراضية وواجهة الصفحة الرئيسية والشريط الإعلاني وترتيب التنقل.",
  },
  "website.save": { en: "Save settings", ar: "حفظ الإعدادات" },
  "website.saving": { en: "Saving…", ar: "جارٍ الحفظ…" },
  "website.readOnly": {
    en: "Only workspace admins and leads can edit website settings.",
    ar: "يمكن لمسؤولي مساحة العمل والقياديين فقط تعديل إعدادات الموقع.",
  },
  "website.updated": { en: "Updated {date}", ar: "آخر تحديث {date}" },
  "website.section.announcement": { en: "Announcement banner", ar: "الشريط الإعلاني" },
  "website.section.contact": { en: "Contact", ar: "بيانات التواصل" },
  "website.section.legal": { en: "Legal", ar: "المعلومات القانونية" },
  "website.section.social": { en: "Social links", ar: "روابط التواصل الاجتماعي" },
  "website.section.seo": { en: "Default SEO", ar: "إعدادات البحث الافتراضية" },
  "website.section.hero": { en: "Homepage hero", ar: "واجهة الصفحة الرئيسية" },
  "website.section.nav": { en: "Navigation order", ar: "ترتيب التنقل" },
  "website.section.about": { en: "About section links", ar: "روابط قسم من نحن" },
  "website.pillarPhilosophy": { en: "Philosophy link URL", ar: "رابط الفلسفة" },
  "website.pillarPartnerships": { en: "Partnerships link URL", ar: "رابط الشراكات" },
  "website.pillarPeople": { en: "People link URL", ar: "رابط الأفراد" },
  "website.pillarClients": { en: "Clients link URL", ar: "رابط العملاء" },
  "website.enabled": { en: "Enabled", ar: "مفعّل" },
  "website.messageEn": { en: "Message (EN)", ar: "الرسالة (EN)" },
  "website.messageAr": { en: "Message (AR)", ar: "الرسالة (AR)" },
  "website.messageEnPlaceholder": { en: "Announcement text in English", ar: "نص الإعلان بالإنجليزية" },
  "website.messageArPlaceholder": { en: "نص الإعلان بالعربية", ar: "نص الإعلان بالعربية" },
  "website.linkText": { en: "Link text", ar: "نص الرابط" },
  "website.linkTextPlaceholder": { en: "Read more", ar: "اقرأ المزيد" },
  "website.linkUrl": { en: "Link URL", ar: "رابط الرابط" },
  "website.type": { en: "Type", ar: "النوع" },
  "website.type.info": { en: "Info", ar: "معلومة" },
  "website.type.warning": { en: "Warning", ar: "تحذير" },
  "website.type.success": { en: "Success", ar: "نجاح" },
  "website.email": { en: "Email", ar: "البريد الإلكتروني" },
  "website.phone": { en: "Phone", ar: "الهاتف" },
  "website.address": { en: "Address", ar: "العنوان" },
  "website.companyName": { en: "Company name", ar: "اسم الشركة" },
  "website.registrationNumber": { en: "Registration number", ar: "رقم التسجيل" },
  "website.vatNumber": { en: "VAT number", ar: "الرقم الضريبي" },
  "website.privacyUrl": { en: "Privacy policy URL", ar: "رابط سياسة الخصوصية" },
  "website.termsUrl": { en: "Terms of service URL", ar: "رابط شروط الخدمة" },
  "website.linkedin": { en: "LinkedIn", ar: "لينكدإن" },
  "website.twitter": { en: "Twitter / X", ar: "تويتر / إكس" },
  "website.youtube": { en: "YouTube", ar: "يوتيوب" },
  "website.instagram": { en: "Instagram", ar: "إنستغرام" },
  "website.defaultTitle": { en: "Default title", ar: "العنوان الافتراضي" },
  "website.defaultDescription": { en: "Default description", ar: "الوصف الافتراضي" },
  "website.defaultDescriptionPlaceholder": {
    en: "Evidence-based advisory for sustainable development.",
    ar: "استشارات مبنية على الأدلة للتنمية المستدامة.",
  },
  "website.defaultImage": { en: "Default social image", ar: "الصورة الاجتماعية الافتراضية" },
  "website.twitterHandle": { en: "Twitter handle", ar: "حساب تويتر" },
  "website.headline": { en: "Headline", ar: "العنوان الرئيسي" },
  "website.headlinePlaceholder": {
    en: "Good content. Lasting impact.",
    ar: "محتوى جيد. أثر مستدام.",
  },
  "website.subheadline": { en: "Subheadline", ar: "العنوان الفرعي" },
  "website.subheadlinePlaceholder": {
    en: "From the first draft to the published page…",
    ar: "من المسودة الأولى إلى الصفحة المنشورة…",
  },
  "website.ctaText": { en: "CTA text", ar: "نص دعوة الإجراء" },
  "website.ctaTextPlaceholder": { en: "Explore our work", ar: "استكشف أعمالنا" },
  "website.ctaUrl": { en: "CTA URL", ar: "رابط دعوة الإجراء" },
  "website.backgroundImage": { en: "Background image", ar: "صورة الخلفية" },
  "website.navBody": {
    en: "Navigation ordering is managed via the Audience Hubs page.",
    ar: "يتم إدارة ترتيب التنقل عبر صفحة مراكز الجمهور.",
  },

  // Shared dashboard primitives
  "ui.closeDialog": { en: "Close dialog", ar: "إغلاق النافذة" },
  "ui.dismiss": { en: "Dismiss", ar: "إلغاء" },
  "ui.confirm": { en: "Confirm", ar: "تأكيد" },
  "ui.cancel": { en: "Cancel", ar: "إلغاء" },
  "ui.retry": { en: "Retry", ar: "إعادة المحاولة" },
};

/**
 * Get a message by key, with optional interpolation.
 */
export function getMessage(
  key: string,
  lang: "en" | "ar" = "en",
  params?: Record<string, string | number>
): string {
  const entry = AR_MESSAGES[key];
  if (!entry) return key; // fallback to key for debugging
  let msg = entry[lang];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      msg = msg.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
  }
  return msg;
}

/**
 * Map an ApiError (or unknown error) to a message key and params.
 * Returns the catalog key so callers can also get the AR version.
 */
export function messageForError(
  err: unknown,
  lang: "en" | "ar" = "en"
): { key: string; params?: Record<string, string | number>; message: string } {
  // ApiError from our client
  if (err && typeof err === "object" && "code" in err && "status" in err) {
    const e = err as { code?: string; status: number; message: string; details?: unknown };
    const code = e.code;
    const status = e.status;

    // Domain error codes
    if (code) {
      switch (code) {
        case "INVALID_CREDENTIALS":
          return { key: "auth.invalid_credentials", message: getMessage("auth.invalid_credentials", lang) };
        case "ACCOUNT_LOCKED": {
          const m = e.message.match(/(\d+)\s*minute/);
          return { key: "auth.account_locked", params: { minutes: m ? m[1] : 15 }, message: getMessage("auth.account_locked", lang, { minutes: m ? m[1] : 15 }) };
        }
        case "RATE_LIMITED":
        case "RATE_LIMIT":
          return { key: "auth.rate_limited", message: getMessage("auth.rate_limited", lang) };
        case "UNAUTHENTICATED":
          return { key: "auth.unauthenticated", message: getMessage("auth.unauthenticated", lang) };
        case "FORBIDDEN":
          return { key: "auth.forbidden", message: getMessage("auth.forbidden", lang) };
        case "CSRF_BLOCKED":
          return { key: "auth.csrf_blocked", message: getMessage("auth.csrf_blocked", lang) };
        case "NO_WORKSPACE":
          return { key: "auth.no_workspace", message: getMessage("auth.no_workspace", lang) };
        case "NO_PASSWORD":
          return { key: "auth.no_password", message: getMessage("auth.no_password", lang) };
        case "INVALID_RESET_TOKEN":
          return { key: "auth.invalid_reset_token", message: getMessage("auth.invalid_reset_token", lang) };

        case "SELF_DEMOTION_BLOCKED":
          return { key: "members.self_demotion", message: getMessage("members.self_demotion", lang) };
        case "SELF_EDIT_BLOCKED":
          return { key: "members.self_edit", message: getMessage("members.self_edit", lang) };
        case "SELF_SUSPEND_BLOCKED":
          return { key: "members.self_suspend", message: getMessage("members.self_suspend", lang) };
        case "SELF_DELETE_BLOCKED":
          return { key: "members.self_delete", message: getMessage("members.self_delete", lang) };
        case "LAST_ADMIN":
          return { key: "members.last_admin", message: getMessage("members.last_admin", lang) };
        case "EMAIL_IN_USE":
          return { key: "members.email_in_use", message: getMessage("members.email_in_use", lang) };
        case "ALREADY_MEMBER":
          return { key: "members.already_member", message: getMessage("members.already_member", lang) };
        case "ALREADY_SUSPENDED":
          return { key: "members.already_suspended", message: getMessage("members.already_suspended", lang) };
        case "NOT_SUSPENDED":
          return { key: "members.not_suspended", message: getMessage("members.not_suspended", lang) };
        case "MEMBER_NOT_FOUND":
          return { key: "members.not_found", message: getMessage("members.not_found", lang) };
        case "NOT_FOUND":
          // Generic 404 from the framework (unmatched route). Domain services
          // use a specific code so the copy can name what is missing.
          return { key: "common.not_found", message: getMessage("common.not_found", lang) };
        case "CONTENT_NOT_FOUND":
          return { key: "content.not_found", message: getMessage("content.not_found", lang) };
        case "COLLECTION_NOT_FOUND":
          return { key: "content.collection_not_found", message: getMessage("content.collection_not_found", lang) };
        case "ASSET_NOT_FOUND":
          return { key: "media.not_found", message: getMessage("media.not_found", lang) };
        case "SUBMISSION_NOT_FOUND":
          return { key: "submissions.not_found", message: getMessage("submissions.not_found", lang) };
        case "ASSIGNMENT_NOT_FOUND":
          return { key: "common.assignment_not_found", message: getMessage("common.assignment_not_found", lang) };
        case "SCHEDULE_REQUIRED":
          return { key: "content.schedule_required", message: getMessage("content.schedule_required", lang) };
        case "INVALID_TRANSITION":
          return { key: "content.invalid_transition", message: getMessage("content.invalid_transition", lang) };
        case "INCOMPLETE_CONTENT":
          return { key: "content.incomplete", message: getMessage("content.incomplete", lang) };
        case "STORAGE_NOT_CONFIGURED":
          return { key: "media.storage_disabled", message: getMessage("media.storage_disabled", lang) };
        case "FILE_TOO_LARGE":
          return { key: "media.file_too_large", message: getMessage("media.file_too_large", lang) };
        case "INVALID_FILE_TYPE":
          return { key: "media.file_type_invalid", message: getMessage("media.file_type_invalid", lang) };
        case "UNSUPPORTED_MEDIA_TYPE":
          return { key: "media.file_type_unsupported", message: getMessage("media.file_type_unsupported", lang) };
        case "NO_FILE":
          return { key: "media.failed_upload", message: getMessage("media.failed_upload", lang) };
        case "VALIDATION_ERROR": {
          // Zod details available in e.details — callers render them under the
          // matching fields with fieldErrors().
          return { key: "common.validation_error", message: getMessage("common.validation_error", lang) };
        }
      }
    }

    // HTTP status fallback
    if (status === 401) return { key: "auth.unauthenticated", message: getMessage("auth.unauthenticated", lang) };
    if (status === 403) return { key: "auth.forbidden", message: getMessage("auth.forbidden", lang) };
    if (status === 404) return { key: "common.not_found", message: getMessage("common.not_found", lang) };
    if (status === 429) return { key: "common.rate_limited", message: getMessage("common.rate_limited", lang) };
    if (status >= 500) return { key: "common.server_error", message: getMessage("common.server_error", lang) };
    if (status === 0) return { key: "common.network_error", message: getMessage("common.network_error", lang) };
  }

  // Network / timeout from fetch
  if (err instanceof TypeError && err.message.includes("fetch")) {
    return { key: "common.network_error", message: getMessage("common.network_error", lang) };
  }
  if (err instanceof DOMException && err.name === "TimeoutError") {
    return { key: "common.timeout", message: getMessage("common.timeout", lang) };
  }

  // Generic Error
  if (err instanceof Error) {
    return { key: "common.server_error", message: err.message };
  }

  return { key: "common.server_error", message: getMessage("common.server_error", lang) };
}

/**
 * Extract field-level errors from a Zod validation error (VALIDATION_ERROR).
 * Returns a map of field path -> message.
 *
 * `error.flatten()` (what the API sends as `details`) returns
 * `fieldErrors: Record<string, string[]>`, but older Zod payloads nested an
 * object with `message`, so both shapes are accepted.
 */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!err || typeof err !== "object") return {}
  const details = (err as { details?: unknown }).details as
    | { fieldErrors?: Record<string, unknown> }
    | undefined
  const raw = details?.fieldErrors
  if (!raw || typeof raw !== "object") return {}

  const out: Record<string, string> = {}
  for (const [path, issues] of Object.entries(raw)) {
    const first = Array.isArray(issues) ? issues[0] : issues
    if (typeof first === "string" && first.length > 0) {
      out[path] = first
    } else if (
      first &&
      typeof first === "object" &&
      typeof (first as { message?: unknown }).message === "string"
    ) {
      out[path] = (first as { message: string }).message
    }
  }
  return out
}

/**
 * Map backend field paths to frontend field names.
 * Extend as needed for each form.
 */
export function mapFieldPath(path: string): string {
  // data.title.en -> title_en
  // data.description.ar -> description_ar
  // slug -> slug
  // email -> email
  return path
    .replace(/^data\./, "")
    .replace(/\./g, "_");
}