interface LegalSection {
  readonly heading: string;
  readonly body: readonly string[];
}

interface LegalDocument {
  readonly title: string;
  readonly updatedAt: string;
  readonly intro: string;
  readonly sections: readonly LegalSection[];
}

export const PRIVACY_DOCUMENTS: Readonly<Record<"ar" | "en", LegalDocument>> = {
  ar: {
    title: "سياسة الخصوصية",
    updatedAt: "آخر تحديث: أبريل 2026",
    intro:
      "تلتزم أكاديمية نولدج (Noldg Academy) بحماية خصوصية الطلاب وأولياء الأمور والمعلمين. توضّح هذه السياسة البيانات التي نجمعها، وكيفية استخدامها، وحقوقك الكاملة في إدارة بياناتك وحذف حسابك.",
    sections: [
      {
        heading: "1. البيانات التي نجمعها",
        body: [
          "بيانات الحساب الأساسية: الاسم الكامل، رقم الهاتف المحمول، كلمة المرور (تُحفظ مشفّرة بالكامل ولا يمكن قراءتها)، والصف أو المسار الدراسي.",
          "بيانات ولي الأمر (للطلاب): رقم هاتف ولي الأمر لمتابعة التقدم الدراسي وإشعارات الحضور والاختبارات عند الحاجة.",
          "بيانات التعليم والتقدم: سجل مشاهدة الحصص، درجات الاختبارات والواجبات، وتقييمات المعلمين.",
          "بيانات الأمان والجهاز: معرّف الجهاز المسجّل لحماية الحساب من المشاركة غير المصرح بها، ورمز إشعارات التطبيق (FCM) لإرسال تنبيهات الحصص والاختبارات.",
        ],
      },
      {
        heading: "2. كيف نستخدم بياناتك",
        body: [
          "تقديم الحصص التعليمية والملفات المرفقة والاختبارات المخصصة لصفك الدراسي، وحفظ موضع المشاهدة تلقائيًا.",
          "حماية الحسابات والمحتوى التعليمي باستخدام سياسة الجهاز الواحد وتسجيل الدخول الآمن.",
          "إرسال إشعارات الحصص الجديدة ومواعيد الاختبارات واستعادة كلمة المرور عند الطلب.",
        ],
      },
      {
        heading: "3. مزودو الخدمة الموثوقون",
        body: [
          "لا نبيع بياناتك الشخصية لأي طرف ثالث على الإطلاق. نعتمد فقط على مزودي بنية تحتية موثوقين لتشغيل الخدمة: بث الفيديو المحمي (Bunny Stream)، استضافة الصور والمرفقات (Cloudinary)، إشعارات الأجهزة (Firebase Cloud Messaging)، والأرشفة السحابية المشفرة للمحتوى التعليمي.",
        ],
      },
      {
        heading: "4. الاحتفاظ بالبيانات وحذف الحساب",
        body: [
          "نحتفظ ببياناتك طالما حسابك نشط. يمكنك حذف حسابك نهائيًا في أي وقت من داخل التطبيق (الحساب ← الأمان ← حذف الحساب) أو عبر صفحة حذف الحساب على الموقع الإلكتروني.",
          "فور تأكيد الحذف بكلمة المرور، يتم مسح/تجهيل بياناتك الشخصية (الاسم، رقم الهاتف، هاتف ولي الأمر، الأجهزة المسجلة، ورموز الإشعارات) وإنهاء جميع الجلسات فورًا. يُحتفظ فقط بسجلات الفواتير المحاسبية مجهّلة الهوية للوفاء بالالتزامات القانونية والضريبية.",
        ],
      },
      {
        heading: "5. خصوصية الطلاب والتواصل معنا",
        body: [
          "صُممت المنصة لطلاب المرحلتين الإعدادية والثانوية بمشاركة بيانات ولي الأمر عند التسجيل. لأي استفسار حول الخصوصية أو طلب مراجعة البيانات يمكنك التواصل مع إدارة أكاديمية نولدج عبر قنوات الدعم الرسمية في التطبيق والموقع.",
        ],
      },
    ],
  },
  en: {
    title: "Privacy Policy",
    updatedAt: "Last updated: April 2026",
    intro:
      "Noldg Academy respects the privacy of students, guardians, and teachers. This policy explains what data we collect, how we use it, and how you can permanently delete your account and personal data.",
    sections: [
      {
        heading: "1. Data We Collect",
        body: [
          "Account details: full name, mobile phone number, securely hashed password, and academic grade/track.",
          "Guardian contact (students): parent or guardian phone number for academic follow-up.",
          "Learning activity: lesson playback progress, quiz and exam scores, and teacher ratings.",
          "Security & device metadata: a device identifier to enforce single-device account security and Firebase Cloud Messaging (FCM) push tokens for lesson and exam notifications.",
        ],
      },
      {
        heading: "2. How We Use Your Data",
        body: [
          "Delivering structured lessons, handouts, and graded quizzes tailored to your school track while syncing watch progress.",
          "Protecting student accounts and educational content via single-device verification and secure session management.",
          "Sending lesson alerts, exam reminders, and password recovery codes requested by you.",
        ],
      },
      {
        heading: "3. Third-Party Infrastructure Providers",
        body: [
          "We never sell personal data. We use trusted infrastructure providers strictly to operate the platform: Bunny Stream (protected video delivery), Cloudinary (profile images and handouts), Firebase Cloud Messaging (push notifications), and encrypted cloud object storage for instructor video backups.",
        ],
      },
      {
        heading: "4. Data Retention & Account Deletion",
        body: [
          "We retain your account data while your account remains active. You may permanently delete your account at any time inside the app (Account -> Security -> Delete Account) or via our public web deletion page.",
          "Upon password confirmation, your personal identifiers (name, phone number, guardian phone, registered devices, push tokens, and active sessions) are immediately removed or anonymized. Anonymized accounting records may be retained strictly to satisfy statutory financial obligations.",
        ],
      },
      {
        heading: "5. Student Privacy & Contact",
        body: [
          "Noldg Academy serves preparatory and secondary school students with guardian contact registration. For privacy inquiries or support requests, contact Noldg Academy support through our official support channel.",
        ],
      },
    ],
  },
};

export const TERMS_DOCUMENTS: Readonly<Record<"ar" | "en", LegalDocument>> = {
  ar: {
    title: "الشروط والأحكام",
    updatedAt: "آخر تحديث: أبريل 2026",
    intro:
      "باستخدامك لمنصة وتطبيق أكاديمية نولدج (Noldg Academy)، فإنك توافق على الالتزام بالشروط والأحكام التالية لضمان تجربة تعليمية آمنة ومنظمة للجميع.",
    sections: [
      {
        heading: "1. إنشاء الحساب ودقة البيانات",
        body: [
          "يجب إدخال بيانات صحيحة عند إنشاء حساب الطالب أو التقديم كمعلم، والحفاظ على سرية كلمة المرور.",
          "الحساب شخصي ولا يجوز بيعه أو تأجيره أو مشاركته مع أي شخص آخر.",
        ],
      },
      {
        heading: "2. سياسة الجهاز الواحد وحماية المحتوى",
        body: [
          "حساب الطالب مرتبط بجهاز مسجّل واحد لحماية حقوق المعلمين ومنع تسريب المحتوى. عند تغيير جهازك يمكنك تقديم طلب تغيير جهاز لمراجعة الإدارة.",
          "جميع الفيديوهات والملازم والاختبارات محمية بحقوق الملكية الفكرية لأكاديمية نولدج والمعلمين؛ يُمنع تمامًا تسجيل الشاشة أو تحميل الفيديوهات بطرق غير مصرح بها أو إعادة نشرها.",
        ],
      },
      {
        heading: "3. نوافذ إتاحة الحصص والاختبارات",
        body: [
          "تُعرض كل حصة واختبار وفق المواعيد والنوافذ الزمنية التي يحددها المعلم. بعد انتهاء المدة المحددة قد تُغلق الحصة أو تُؤرشف تلقائيًا وفق إعدادات الكورس.",
        ],
      },
      {
        heading: "4. إيقاف أو حذف الحساب",
        body: [
          "تحتفظ إدارة المنصة بحق إيقاف أي حساب يخالف سياسة حماية المحتوى أو يُسيء استخدام الخدمة.",
          "يحق لكل مستخدم حذف حسابه نهائيًا في أي وقت عبر إعدادات الأمان في التطبيق أو صفحة حذف الحساب الرسمية.",
        ],
      },
    ],
  },
  en: {
    title: "Terms of Service",
    updatedAt: "Last updated: April 2026",
    intro:
      "By using the Noldg Academy web portal or mobile application, you agree to the following terms designed to protect learners and educators.",
    sections: [
      {
        heading: "1. Account Registration & Accuracy",
        body: [
          "You agree to provide accurate registration information and keep your account credentials confidential.",
          "Accounts are strictly personal and may not be shared, rented, or transferred to third parties.",
        ],
      },
      {
        heading: "2. Single-Device Policy & Content Protection",
        body: [
          "Student accounts are bound to a registered device to protect educator content. If you replace your device, submit a device-change request for admin approval.",
          "All lessons, handouts, and quizzes are protected intellectual property. Screen recording, unauthorized downloading, or redistribution of course content is strictly prohibited.",
        ],
      },
      {
        heading: "3. Lesson & Exam Availability Windows",
        body: [
          "Lessons and assessments are accessible during the schedule defined by the instructor and may expire or archive automatically once their availability window closes.",
        ],
      },
      {
        heading: "4. Account Suspension & Deletion",
        body: [
          "We reserve the right to suspend accounts that violate content-protection rules or abuse platform services.",
          "You may permanently delete your own account at any time from Account -> Security inside the app or from the public web deletion page.",
        ],
      },
    ],
  },
};
