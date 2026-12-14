// Public homepage: animated hero scenes, marketing sections, all three languages.
import { getLang, LANGS } from './i18n.js';

/* ───────────── copy ───────────── */
const LT = {
  ar: {
    navFeatures: 'المميزات', navHow: 'كيف تعمل', navWho: 'لمن هي', signIn: 'دخول',
    eyebrow: 'منصة واحدة لمراكز التحفيظ والمدارس',
    h1a: 'كل حلقة، كل فصل، كل طالب', h1b: 'تحت عينك… في مكان واحد',
    heroSub: 'من حضور الصباح إلى تقرير آخر الشهر: الطلاب والمعلمون، الحفظ والمراجعة، المواد والدروس، والتقارير — منظّمة في منصة واحدة، على جوالك، وبلغتك.',
    ctaStart: 'سجّل مؤسستك الآن', ctaExplore: 'اكتشف المميزات',
    scene1: 'حلقة التحفيظ', scene2: 'التسميع والتقييم', scene3: 'الفصل الدراسي',
    pause: 'إيقاف الحركة', play: 'تشغيل الحركة',
    chip1: 'حضر اليوم', chip1v: '14 من 15', chip2: 'حفظ جديد', chip2v: 'البقرة 1–5 · ممتاز', chip3: 'التقرير الشهري', chip3v: 'جاهز للطباعة',
    trust1: 'العربية · English · Français', trust2: 'على الجوال والحاسوب', trust3: 'بيانات كل مؤسسة محمية ومستقلة', trust4: 'صلاحيات للمدير والمعلم والطالب',
    aboutK: 'لماذا المنصة؟', aboutT: 'أكثر من دفتر حضور',
    aboutP: 'الأوراق تضيع، والدفاتر تتكدّس، ومعرفة حضور طالب واحد في شهر كامل تحتاج ساعة من البحث. صُمّمت المنصة مع معلّمين في الميدان لتجمع كل ما يحدث في مؤسستك في مكان واحد: يسجّل المعلم في حلقته أو فصله من جواله، ويرى المدير الصورة كاملة لحظة بلحظة.',
    p1t: 'بدل الأوراق المتفرقة', p1d: 'سجلّ واحد لكل طالب: حضوره وحفظه ودروسه ونتائجه.',
    p2t: 'بدل ساعات البحث', p2d: 'كم حضر الطالب؟ وأين وصل في حفظه؟ الجواب في ثوانٍ.',
    p3t: 'بدل التقارير اليدوية', p3d: 'تقارير أسبوعية وشهرية جاهزة للطباعة وPDF.',
    featK: 'المميزات', privacy: 'سياسة الخصوصية', featT: 'كل ما تحتاجه مؤسستك التعليمية', featS: 'أدوات صُمّمت لواقع الحلقات والفصول، لا قوالب عامة.',
    f1t: 'إدارة الطلاب', f1d: 'ملف كامل لكل طالب: صورته، وصفّه، ووليّ أمره، وتاريخ التحاقه، وسجلّ نتائجه السنوية.',
    f2t: 'المعلمون والموظفون', f2d: 'حساب لكل معلم برمز خاص، وحضور الموظفين وانصرافهم مع حساب ساعات العمل.',
    f3t: 'متابعة الحفظ', f3d: 'الحفظ الجديد يكمل من حيث توقف الطالب، والمراجعة لمن ختم، ووقت تسميع لكل طالب.',
    f4t: 'الصفوف والمواد', f4d: 'أنشئ المادة واختر الصف، فيُضاف طلابه تلقائيًا، ويسجّل المعلم ما درّسه في كل حصة.',
    f5t: 'الحضور والغياب', f5d: 'حاضر، متأخر، غائب، بعذر — بلمسة واحدة، مع سبب الغياب ونسبة حضور كل طالب وغيابه.',
    f6t: 'تقييم الأداء', f6d: 'ممتاز، جيد، مقبول، يحتاج إعادة — تقييم لكل تسميع يُحفظ في سجلّ الطالب.',
    f7t: 'تقارير أسبوعية وشهرية', f7d: 'جداول مرتّبة لكل حلقة وفصل ومعلم، تُطبع أو تُحفظ PDF وتُرسل للإدارة.',
    f8t: 'الجداول والمواعيد', f8d: 'أيام الدراسة تحدّدها المؤسسة، وأوقات الحلقات والحصص أمام كل معلم.',
    f9t: 'لوحة المؤسسة', f9d: 'أعداد الطلاب والمعلمين، وحضور اليوم، ونشاط المعلمين — نظرة واحدة على كل شيء.', f10t: 'يعمل بدون إنترنت', f10d: 'يسجّل المعلم الحضور والحفظ حتى لو انقطع الإنترنت، ويُرسل التطبيق كل شيء وحده حين يعود الاتصال.', f11t: 'نسخة احتياطية في Excel', f11d: 'بضغطة واحدة يحمّل المدير كل بيانات مؤسسته في ملف Excel: الطلاب والمعلمون والحضور والحفظ والدروس.', f12t: 'بلغتك', f12d: 'العربية والإنجليزية والفرنسية، والواجهة تتّجه من اليمين أو من اليسار حسب اللغة.',
    howK: 'كيف تعمل', howT: 'ستّ خطوات من التسجيل إلى التقرير',
    s1t: 'أنشئ حساب مؤسستك', s1d: 'سجّل مركزك أو مدرستك، ويُفعَّل الحساب بعد المراجعة.',
    s2t: 'سجّل طلابك', s2d: 'بالاسم والصف وتاريخ الالتحاق، وصورة إن شئت.',
    s3t: 'أنشئ حسابات المعلمين', s3d: 'لكل معلم رمز وكلمة مرور تُرسل له بالواتساب.',
    s4t: 'وزّع الطلاب', s4d: 'على الحلقات والمواد، مع وقت تسميع لكل طالب.',
    s5t: 'سجّل يومًا بيوم', s5d: 'الحضور والحفظ والدروس والتقييم من جوال المعلم.',
    s6t: 'تابع واستخرج التقارير', s6d: 'لوحة المدير وتقارير الأسبوع والشهر جاهزة دائمًا.',
    whoK: 'لمن هي', whoT: 'صُمّمت لنوعين من المؤسسات',
    w1t: 'مراكز تحفيظ القرآن', w1a: 'حلقات بأوقات تسميع مرتّبة لكل طالب', w1b: 'الحفظ الجديد والمراجعة لكل طالب بحسب حاله', w1c: 'تقييم كل تسميع وسجلّ كامل للحفظ', w1d: 'نسبة حضور كل طالب وغيابه في الأسبوع والشهر',
    w2t: 'المدارس والمعاهد', w2a: 'الصفوف والمواد والمعلمون في نظام واحد', w2b: 'سجلّ الدروس: الكتاب والصفحات والوحدة والموضوع', w2c: 'ملف الطالب ونتائجه السنوية: ناجح أو راسب', w2d: 'دخول للطالب يرى فيه ملفه وحالة قيده',
    ctaK: 'ابدأ اليوم', ctaT: 'امنح مؤسستك النظام الذي تستحقه', ctaP: 'سجّل مؤسستك في دقائق، وادخل الحلقة غدًا بدفتر لا يضيع.',
    teacherIn: 'دخول المعلم', studentIn: 'دخول الطالب', foot: 'منصة إدارة مراكز تحفيظ القرآن والمدارس',
  },
  en: {
    navFeatures: 'Features', navHow: 'How it works', navWho: 'Who it’s for', signIn: 'Sign in',
    eyebrow: 'One platform for Quran centres and schools',
    h1a: 'Every circle, every class, every student', h1b: 'in view — in one place.',
    heroSub: 'From morning attendance to the end-of-month report: students and teachers, memorisation and revision, subjects and lessons, and reports — organised in one platform, on your phone, in your language.',
    ctaStart: 'Register your institution', ctaExplore: 'Explore features',
    scene1: 'Quran circle', scene2: 'Recitation & grading', scene3: 'Classroom',
    pause: 'Pause animation', play: 'Play animation',
    chip1: 'Present today', chip1v: '14 of 15', chip2: 'New memorisation', chip2v: 'Al-Baqarah 1–5 · Excellent', chip3: 'Monthly report', chip3v: 'Ready to print',
    trust1: 'العربية · English · Français', trust2: 'Phone and computer', trust3: 'Each institution’s data kept private', trust4: 'Director, teacher and student access',
    aboutK: 'Why this platform', aboutT: 'Much more than an attendance book',
    aboutP: 'Papers get lost, notebooks pile up, and checking one student’s attendance for a whole month takes an hour. The platform was shaped with teachers in the field to bring everything that happens in your institution into one place: teachers record from their phone in the circle or classroom, and the director sees the whole picture as it happens.',
    p1t: 'Instead of scattered papers', p1d: 'One record per student: attendance, memorisation, lessons and results.',
    p2t: 'Instead of hours of searching', p2d: 'How often did a student attend? How far have they memorised? Answered in seconds.',
    p3t: 'Instead of hand-made reports', p3d: 'Weekly and monthly reports, ready to print or save as PDF.',
    featK: 'Features', privacy: 'Privacy policy', featT: 'Everything your institution needs', featS: 'Tools built for real Quran circles and classrooms, not a generic template.',
    f1t: 'Student management', f1d: 'A full profile for every student: photo, grade, guardian, joining date and yearly results.',
    f2t: 'Teachers & staff', f2d: 'A personal sign-in code for every teacher, plus staff check-in, check-out and working hours.',
    f3t: 'Memorisation tracking', f3d: 'New memorisation continues where the student stopped, revision for those who finished, a time slot for each student.',
    f4t: 'Grades & subjects', f4d: 'Create a subject, pick the grade and its students are added; teachers log what they taught each lesson.',
    f5t: 'Attendance', f5d: 'Present, late, absent, excused — one tap, with the reason and each student’s attendance rate.',
    f6t: 'Performance grading', f6d: 'Excellent, good, pass, needs revision — every recitation graded and kept on record.',
    f7t: 'Weekly & monthly reports', f7d: 'Clean tables per circle, class and teacher, printed or saved as PDF for the office.',
    f8t: 'Schedules', f8d: 'Your institution sets its own school days; each teacher sees their circle and lesson times.',
    f9t: 'Institution dashboard', f9d: 'Students, teachers, today’s attendance and teacher activity — everything at a glance.', f10t: 'Works offline', f10d: 'Teachers record attendance and memorisation even when the internet drops; everything is sent automatically when the connection returns.', f11t: 'Excel backup', f11d: 'One tap downloads all your institution’s data to Excel: students, teachers, attendance, memorisation and lessons.', f12t: 'In your language', f12d: 'Arabic, English and French — the whole interface flows right-to-left or left-to-right to match.',
    howK: 'How it works', howT: 'Six steps from sign-up to report',
    s1t: 'Create your institution account', s1d: 'Register your centre or school; it is activated after review.',
    s2t: 'Register your students', s2d: 'Name, grade, joining date — and a photo if you like.',
    s3t: 'Create teacher accounts', s3d: 'Each teacher gets a code and password, sent by WhatsApp.',
    s4t: 'Assign students', s4d: 'To circles and subjects, with a recitation time for each student.',
    s5t: 'Record day by day', s5d: 'Attendance, memorisation, lessons and grades from the teacher’s phone.',
    s6t: 'Monitor and report', s6d: 'The director’s dashboard and weekly and monthly reports are always ready.',
    whoK: 'Who it’s for', whoT: 'Built for two kinds of institution',
    w1t: 'Quran memorisation centres', w1a: 'Circles with each student’s recitation time, in order', w1b: 'New memorisation and revision for each student', w1c: 'Every recitation graded, a full memorisation history', w1d: 'Each student’s attendance and absence rate, by week and month',
    w2t: 'Schools & institutes', w2a: 'Grades, subjects and teachers in one system', w2b: 'Lesson log: book, pages, unit and topic', w2c: 'Student profile with yearly results: passed or failed', w2d: 'A student sign-in to see their own record and enrolment',
    ctaK: 'Start today', ctaT: 'Give your institution the system it deserves', ctaP: 'Register in minutes, and walk into class tomorrow with a register that never gets lost.',
    teacherIn: 'Teacher sign-in', studentIn: 'Student sign-in', foot: 'Management platform for Quran centres and schools',
  },
  fr: {
    navFeatures: 'Fonctionnalités', navHow: 'Fonctionnement', navWho: 'Pour qui', signIn: 'Connexion',
    eyebrow: 'Une plateforme pour centres coraniques et écoles',
    h1a: 'Chaque groupe, chaque classe, chaque élève', h1b: 'sous vos yeux — en un seul lieu.',
    heroSub: 'De la présence du matin au rapport de fin de mois : élèves et enseignants, mémorisation et révision, matières et leçons, rapports — organisés dans une seule plateforme, sur votre téléphone, dans votre langue.',
    ctaStart: 'Inscrire mon établissement', ctaExplore: 'Découvrir',
    scene1: 'Groupe coranique', scene2: 'Récitation et évaluation', scene3: 'Salle de classe',
    pause: 'Mettre en pause', play: 'Lancer l’animation',
    chip1: 'Présents aujourd’hui', chip1v: '14 sur 15', chip2: 'Nouvelle mémorisation', chip2v: 'Al-Baqara 1–5 · Excellent', chip3: 'Rapport mensuel', chip3v: 'Prêt à imprimer',
    trust1: 'العربية · English · Français', trust2: 'Téléphone et ordinateur', trust3: 'Données de chaque établissement protégées', trust4: 'Accès directeur, enseignant et élève',
    aboutK: 'Pourquoi cette plateforme', aboutT: 'Bien plus qu’un cahier d’appel',
    aboutP: 'Les feuilles se perdent, les cahiers s’empilent, et retrouver les présences d’un élève sur un mois prend une heure. La plateforme réunit tout ce qui se passe dans votre établissement : l’enseignant saisit depuis son téléphone, le directeur voit l’ensemble en temps réel.',
    p1t: 'Au lieu de feuilles éparses', p1d: 'Un dossier par élève : présences, mémorisation, leçons et résultats.',
    p2t: 'Au lieu d’heures de recherche', p2d: 'Combien de présences ? Où en est la mémorisation ? Réponse en quelques secondes.',
    p3t: 'Au lieu de rapports à la main', p3d: 'Rapports hebdomadaires et mensuels, à imprimer ou en PDF.',
    featK: 'Fonctionnalités', privacy: 'Confidentialité', featT: 'Tout ce dont votre établissement a besoin', featS: 'Des outils pensés pour les vrais groupes coraniques et les vraies classes.',
    f1t: 'Gestion des élèves', f1d: 'Un dossier complet : photo, classe, tuteur, date d’entrée et résultats annuels.',
    f2t: 'Enseignants et personnel', f2d: 'Un code de connexion par enseignant, et les arrivées et départs du personnel.',
    f3t: 'Suivi de la mémorisation', f3d: 'La mémorisation reprend là où l’élève s’est arrêté ; révision et horaire par élève.',
    f4t: 'Classes et matières', f4d: 'Créez la matière, choisissez la classe : ses élèves sont ajoutés automatiquement.',
    f5t: 'Présences', f5d: 'Présent, en retard, absent, excusé — en un geste, avec le motif et le taux de présence de chaque élève.',
    f6t: 'Évaluation', f6d: 'Excellent, bien, passable, à reprendre — chaque récitation est notée et conservée.',
    f7t: 'Rapports hebdo et mensuels', f7d: 'Des tableaux clairs par groupe, classe et enseignant, imprimables ou en PDF.',
    f8t: 'Emplois du temps', f8d: 'L’établissement fixe ses jours ; chaque enseignant voit ses horaires.',
    f9t: 'Tableau de bord', f9d: 'Élèves, enseignants, présences du jour et activité — tout en un coup d’œil.', f10t: 'Fonctionne hors ligne', f10d: 'Les enseignants saisissent présences et mémorisation même sans internet ; tout part automatiquement au retour de la connexion.', f11t: 'Sauvegarde Excel', f11d: 'En un geste, le directeur télécharge toutes les données de l’établissement dans Excel : élèves, enseignants, présences, mémorisation et cours.', f12t: 'Dans votre langue', f12d: 'Arabe, anglais et français — l’interface s’oriente de droite à gauche ou de gauche à droite.',
    howK: 'Fonctionnement', howT: 'Six étapes de l’inscription au rapport',
    s1t: 'Créez le compte de l’établissement', s1d: 'Inscrivez votre centre ou école ; activation après vérification.',
    s2t: 'Inscrivez vos élèves', s2d: 'Nom, classe, date d’entrée — et une photo si vous voulez.',
    s3t: 'Créez les comptes enseignants', s3d: 'Un code et un mot de passe, envoyés par WhatsApp.',
    s4t: 'Répartissez les élèves', s4d: 'Dans les groupes et matières, avec un horaire par élève.',
    s5t: 'Saisissez au jour le jour', s5d: 'Présences, mémorisation, leçons et notes depuis le téléphone.',
    s6t: 'Suivez et éditez les rapports', s6d: 'Tableau de bord et rapports toujours prêts.',
    whoK: 'Pour qui', whoT: 'Conçue pour deux types d’établissements',
    w1t: 'Centres coraniques', w1a: 'Groupes avec l’horaire de récitation de chaque élève', w1b: 'Nouvelle mémorisation et révision par élève', w1c: 'Chaque récitation évaluée, historique complet', w1d: 'Le taux de présence et d’absence de chaque élève, par semaine et par mois',
    w2t: 'Écoles et instituts', w2a: 'Classes, matières et enseignants dans un seul système', w2b: 'Cahier de textes : livre, pages, unité et sujet', w2c: 'Dossier de l’élève avec ses résultats annuels', w2d: 'Une connexion élève pour consulter son dossier',
    ctaK: 'Commencez aujourd’hui', ctaT: 'Offrez à votre établissement le système qu’il mérite', ctaP: 'Inscrivez-vous en quelques minutes.',
    teacherIn: 'Connexion enseignant', studentIn: 'Connexion élève', foot: 'Plateforme de gestion des centres coraniques et des écoles',
  },
};
const L = k => (LT[getLang()] && LT[getLang()][k]) ?? LT.en[k] ?? k;

/* ───────────── icons ───────────── */
const P = {
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-6 6.5-6s5.9 2.4 6.5 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.9.2 4.9 2.3 5.4 5.3"/>',
  teacher: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c.6-4 3.4-6.5 7-6.5s6.4 2.5 7 6.5"/><path d="M9.5 14.8 12 18l2.5-3.2"/>',
  quran: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z"/><path d="M12 6.5v13"/><path d="M6.5 9h3M6.5 12h3M14.5 9h3M14.5 12h3"/>',
  layers: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20h10M12 16v4"/><path d="M7 8.5h6M7 11.5h4"/>',
  check: '<rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M3.5 9h17M8 3v3M16 3v3"/><path d="m8.5 14.5 2.3 2.3 4.7-4.6"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8Z"/>',
  chart: '<path d="M4 20V4M4 20h16"/><rect x="7" y="11" width="3" height="6" rx=".8"/><rect x="12" y="7" width="3" height="10" rx=".8"/><rect x="17" y="13" width="3" height="4" rx=".8"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="4.5" rx="1.8"/><rect x="13.5" y="11" width="7" height="9.5" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  pause: '<path d="M9 5v14M15 5v14"/>', play: '<path d="M7 5v14l12-7Z"/>',
  dot: '<path d="m6 12.5 4 4 8-9"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6Z"/><path d="m8.8 12 2.2 2.2 4.2-4.2"/>',
  wifi: '<path d="M2.5 8.5a14 14 0 0 1 19 0"/><path d="M5.5 12a9.5 9.5 0 0 1 13 0"/><path d="M8.7 15.4a5 5 0 0 1 6.6 0"/><path d="M12 19h.01"/><path d="m3 3 18 18"/>',
  dl: '<path d="M12 3.5v11"/><path d="m7.5 10 4.5 4.5 4.5-4.5"/><path d="M4.5 15.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
  lang: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.7 3.8 5.7 3.8 9s-1.2 6.3-3.8 9c-2.6-2.7-3.8-5.7-3.8-9S9.4 5.7 12 3Z"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
};
const I = (n, s = 24) => `<svg class="ldi" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

/* ───────────── illustrated scenes (no faces) ───────────── */
const SK = ['#5b3a24', '#7a4c2c', '#3f2817', '#8d5b35', '#6a4027'];
const ROBE = ['#e9e4d8', '#d9cdb4', '#f2efe7', '#cfd8d2', '#e4d6bd'];
// one seated figure seen from the front; head is a plain shape, no facial features
function seated(x, y, s, robe, skin, cap = '#f6f3ea', cls = '') {
  return `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})">
   <ellipse cx="0" cy="96" rx="78" ry="16" fill="#000" opacity=".22"/>
   <path d="M-70 96C-66 40-42 8 0 6s66 34 70 90Z" fill="${robe}"/>
   <path d="M-20 14 0 40 20 14" fill="none" stroke="#0000001f" stroke-width="3"/>
   <circle cx="0" cy="-20" r="26" fill="${skin}"/>
   <path d="M-26 -24a26 26 0 0 1 52 0c-6-4-15-6-26-6s-20 2-26 6Z" fill="${cap}"/></g>`;
}
// a figure seen from behind (classroom)
function back(x, y, s, robe, skin, cap) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-58 80C-54 30-34 8 0 8s54 22 58 72Z" fill="${robe}"/><circle cx="0" cy="-14" r="24" fill="${skin}"/>${cap ? `<path d="M-24 -16a24 24 0 0 1 48 0c-6-5-14-7-24-7s-18 2-24 7Z" fill="${cap}"/>` : `<path d="M-24 -12a24 24 0 0 1 48 0c-3 6-10 10-24 10s-21-4-24-10Z" fill="#1d1410"/>`}</g>`;
}
// Quran stand with an open book
const rehal = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 40 30-10M30 40-30-10" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/><path d="M-44 -14 0 -4 44 -14 44 4 0 14-44 4Z" fill="#fbf6e9"/><path d="M0 -4V14" stroke="#c9b98f" stroke-width="2"/><path d="M-36 -6h28M-36 0h28M8 -6h28M8 0h28" stroke="#b9a77d" stroke-width="2" opacity=".7"/></g>`;
const stars = id => `<pattern id="${id}" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M40 6 50 30 74 40 50 50 40 74 30 50 6 40 30 30Z" fill="none" stroke="#d8b25a" stroke-opacity=".16" stroke-width="2"/><circle cx="40" cy="40" r="6" fill="none" stroke="#d8b25a" stroke-opacity=".14" stroke-width="2"/></pattern>`;
const dust = n => Array.from({ length: n }, (_, i) => `<circle class="mote" style="--d:${(i * 1.7) % 9}s;--x:${(i * 37) % 60 - 30}px" cx="${300 + (i * 131) % 1000}" cy="${250 + (i * 89) % 450}" r="${1.5 + (i % 3)}" fill="#f3d98c"/>`).join('');

function sceneHalaqa() {
  const st = [[540, 650, .95], [680, 700, 1.05], [920, 700, 1.05], [1060, 650, .95], [800, 720, 1.1]];
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="w1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b3d2e"/><stop offset="1" stop-color="#05211a"/></linearGradient>
  <radialGradient id="g1" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#f6d27a" stop-opacity=".55"/><stop offset="1" stop-color="#f6d27a" stop-opacity="0"/></radialGradient>
  <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a6" stop-opacity=".35"/><stop offset="1" stop-color="#ffe7a6" stop-opacity="0"/></linearGradient>${stars('p1')}</defs>
  <rect width="1600" height="900" fill="url(#w1)"/><rect width="1600" height="560" fill="url(#p1)"/><rect y="560" width="1600" height="340" fill="#4a1f1a"/><rect y="560" width="1600" height="340" fill="url(#p1)" opacity=".6"/><g class="art">
  <path d="M640 560V250a160 160 0 0 1 320 0v310Z" fill="#0f5240"/><path d="M675 560V262a125 125 0 0 1 250 0v298Z" fill="#14634d"/>
  <path d="M735 300a65 65 0 0 1 130 0v120H735Z" fill="#f3cf76" opacity=".9"/><path d="M800 235v185M735 330h130" stroke="#14634d" stroke-width="6"/>
  <polygon class="rays" points="735,330 865,330 1100,900 500,900" fill="url(#ray)"/>
  <circle cx="800" cy="300" r="420" fill="url(#g1)"/>
  <g class="lamp"><path d="M800 0v120" stroke="#d8b25a" stroke-width="3"/><path d="M770 120h60l-10 34h-40Z" fill="#d8b25a"/><circle cx="800" cy="168" r="16" fill="#ffe7a6"/><circle class="glow" cx="800" cy="168" r="60" fill="#ffe7a6" opacity=".18"/></g>
  <ellipse cx="800" cy="760" rx="560" ry="150" fill="#6b2a22"/><ellipse cx="800" cy="760" rx="520" ry="128" fill="none" stroke="#d8b25a" stroke-opacity=".5" stroke-width="4" stroke-dasharray="14 10"/>
  ${seated(800, 520, 1.25, '#f4f1e8', SK[2], '#ffffff')}${rehal(800, 640, 1.1)}
  ${st.map(([x, y, s], i) => `<g class="sway" style="--d:${i * .6}s">${seated(x, y, s * .85, ROBE[i], SK[i], i % 2 ? '#ffffff' : '#e8dcc0')}${rehal(x, y + 78 * s, .8 * s)}</g>`).join('')}
  ${dust(18)}</g></svg>`;
}
function sceneTasmi() {
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="w2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c4433"/><stop offset="1" stop-color="#041b14"/></linearGradient>
  <radialGradient id="g2" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#f6d27a" stop-opacity=".45"/><stop offset="1" stop-color="#f6d27a" stop-opacity="0"/></radialGradient>${stars('p2')}</defs>
  <rect width="1600" height="900" fill="url(#w2)"/><rect width="1600" height="900" fill="url(#p2)"/><rect y="700" width="1600" height="200" fill="#3e1b16"/><g class="art">
  ${[260, 520, 1080, 1340].map(x => `<path d="M${x - 70} 900V330a70 70 0 0 1 140 0v570Z" fill="#0f5240" opacity=".75"/>`).join('')}
  <circle cx="800" cy="520" r="420" fill="url(#g2)"/>
  ${seated(560, 560, 1.6, '#f4f1e8', SK[2], '#ffffff')}
  ${seated(1040, 590, 1.35, ROBE[1], SK[3], '#e8dcc0')}
  ${rehal(800, 690, 1.6)}
  <g class="waves" fill="none" stroke="#f3d98c" stroke-width="5" stroke-linecap="round">${[0, 1, 2].map(i => `<path style="--d:${i * .7}s" d="M${930 - i * 40} ${470 - i * 30}a${80 + i * 40} ${80 + i * 40} 0 0 0 0 ${120 + i * 60}"/>`).join('')}</g>
  <g class="tick"><circle cx="560" cy="330" r="46" fill="#1f8a5b"/><path d="m538 331 15 15 30-31" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
  ${dust(14)}</g></svg>`;
}
function sceneClass() {
  const rows = [[430, 760, 1.15], [640, 780, 1.2], [960, 780, 1.2], [1170, 760, 1.15], [530, 880, 1.35], [800, 900, 1.4], [1070, 880, 1.35]];
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="w3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d3b46"/><stop offset="1" stop-color="#062027"/></linearGradient>${stars('p3')}</defs>
  <rect width="1600" height="900" fill="url(#w3)"/><rect width="1600" height="900" fill="url(#p3)" opacity=".7"/><rect y="690" width="1600" height="210" fill="#5c3a20"/><rect y="850" width="1600" height="50" fill="#3a2414"/><g class="art">
  <rect x="380" y="150" width="840" height="420" rx="14" fill="#8a5a2b"/><rect x="396" y="166" width="808" height="388" rx="8" fill="#14402f"/><rect x="396" y="166" width="808" height="388" rx="8" fill="url(#p3)" opacity=".25"/>
  <g class="write" fill="none" stroke="#f1eee2" stroke-width="6" stroke-linecap="round" opacity=".9">
   <path style="--d:0s" d="M450 230h260"/><path style="--d:.6s" d="M450 280h200"/><path style="--d:1.2s" d="M450 330h240"/>
   <path style="--d:1.8s" stroke="#f0d27f" d="M800 230v120M760 290h80"/><path style="--d:2.4s" d="M880 250l40 40m0-40-40 40"/>
   <path style="--d:3s" d="M960 225c40-10 70 10 60 40s-60 40-60 70h70"/><path style="--d:3.6s" stroke="#9fd8c2" d="M450 420c60-40 120 40 180 0s120 40 180 0 120 40 180 0"/></g>
  <rect x="1240" y="210" width="120" height="160" rx="8" fill="#14634d"/><path d="M1260 240h80M1260 270h60M1260 300h70" stroke="#d8b25a" stroke-width="5" stroke-linecap="round" opacity=".7"/>
  <g transform="translate(1290 560)"><path d="M-62 200C-58 70-36 20 0 20s58 50 62 180Z" fill="#f4f1e8"/><circle cx="0" cy="-8" r="30" fill="${SK[0]}"/><path d="M-30 -12a30 30 0 0 1 60 0c-8-5-18-7-30-7s-22 2-30 7Z" fill="#fff"/>
   <path class="arm" d="M-30 60C-80 20-110-40-118-90" stroke="#f4f1e8" stroke-width="26" stroke-linecap="round" fill="none"/></g>
  ${rows.map(([x, y, s], i) => back(x, y - 70 * s, s, ROBE[i % 5], SK[i % 5], i % 3 === 1 ? null : (i % 2 ? '#ffffff' : '#e8dcc0'))).join('')}
  </g></svg>`;
}
const SCENES = [sceneHalaqa, sceneTasmi, sceneClass];
const SN = ['scene1', 'scene2', 'scene3'];

/* ───────────── page ───────────── */
export function vLanding(logo) {
  const feats = [['users', 1], ['teacher', 2], ['quran', 3], ['layers', 4], ['check', 5], ['star', 6], ['chart', 7], ['clock', 8], ['grid', 9], ['wifi', 10], ['dl', 11], ['lang', 12]];
  const langs = Object.entries(LANGS).map(([k, v]) => `<button class="${getLang() === k ? 'on' : ''}" data-act="pickLang" data-v="${k}" lang="${k}">${v.name}</button>`).join('');
  return `<div class="ld">
  <header class="ldnav" id="ldnav"><div class="ldwrap"><a class="ldbrand" href="#top" data-act="ldScroll" data-v="top">${logo(36)}<b>${brandName()}</b></a>
   <nav class="ldlinks"><button data-act="ldScroll" data-v="features">${L('navFeatures')}</button><button data-act="ldScroll" data-v="how">${L('navHow')}</button><button data-act="ldScroll" data-v="who">${L('navWho')}</button></nav>
   <div class="ldlangs" role="group" aria-label="Language">${I('globe', 18)}${langs}</div>
   <button class="ldbtn ghost sm" data-act="go" data-v="role">${L('signIn')}</button></div></header>
  <section class="ldhero" id="top">
   <div class="scenes">${SCENES.map((f, i) => `<div class="scene ${i ? '' : 'on'}" data-scene="${i}">${f()}</div>`).join('')}</div>
   <div class="veil"></div>
   <div class="ldwrap herobody">
    <div class="herotext"><span class="eyebrow">${I('quran', 18)} ${L('eyebrow')}</span>
     <h1><span>${L('h1a')}</span><span class="gold">${L('h1b')}</span></h1>
     <p>${L('heroSub')}</p>
     <div class="ctas"><button class="ldbtn gold" data-act="go" data-v="dirSignup">${L('ctaStart')} ${I('arrow', 20)}</button><button class="ldbtn glass" data-act="ldScroll" data-v="features">${L('ctaExplore')}</button></div>
    </div>
   </div>
   <div class="ldwrap herofoot"><div class="dots">${SN.map((k, i) => `<button class="${i ? '' : 'on'}" data-act="ldSlide" data-v="${i}"><i></i><span>${L(k)}</span></button>`).join('')}</div>
    <button class="pausebtn" data-act="ldPause" aria-label="${L('pause')}" title="${L('pause')}">${I('pause', 18)}</button></div>
  </section>
  <div class="trust"><div class="ldwrap">${[['globe', 'trust1'], ['phone', 'trust2'], ['shield', 'trust3'], ['users', 'trust4']].map(([i, k]) => `<span>${I(i, 20)}${L(k)}</span>`).join('')}</div></div>
  <section class="ldsec about"><div class="ldwrap ldtwo">
   <div class="reveal"><span class="kicker">${L('aboutK')}</span><h2>${L('aboutT')}</h2><p class="lead">${L('aboutP')}</p></div>
   <div class="probs reveal">${[1, 2, 3].map(i => `<div class="prob"><i>${I('dot', 18)}</i><div><b>${L('p' + i + 't')}</b><span>${L('p' + i + 'd')}</span></div></div>`).join('')}</div></div></section>
  <section class="ldsec feats" id="features"><div class="ldwrap"><div class="sechead reveal"><span class="kicker">${L('featK')}</span><h2>${L('featT')}</h2><p>${L('featS')}</p></div>
   <div class="fgrid">${feats.map(([ic, n]) => `<article class="fcard reveal"><div class="fic">${I(ic, 26)}</div><h3>${L('f' + n + 't')}</h3><p>${L('f' + n + 'd')}</p></article>`).join('')}</div></div></section>
  <section class="ldsec how" id="how"><div class="ldwrap"><div class="sechead reveal"><span class="kicker">${L('howK')}</span><h2>${L('howT')}</h2></div>
   <ol class="ldsteps">${[1, 2, 3, 4, 5, 6].map(i => `<li class="reveal"><span class="num">${i}</span><div><b>${L('s' + i + 't')}</b><p>${L('s' + i + 'd')}</p></div></li>`).join('')}</ol></div></section>
  <section class="ldsec who" id="who"><div class="ldwrap"><div class="sechead reveal"><span class="kicker">${L('whoK')}</span><h2>${L('whoT')}</h2></div>
   <div class="wgrid">${[['quran', 1, 'q'], ['layers', 2, 's']].map(([ic, n, c]) => `<article class="wcard ${c} reveal"><div class="wtop"><div class="fic">${I(ic, 28)}</div><h3>${L('w' + n + 't')}</h3></div><ul>${['a', 'b', 'c', 'd'].map(x => `<li>${I('dot', 18)}<span>${L('w' + n + x)}</span></li>`).join('')}</ul></article>`).join('')}</div></div></section>
  <section class="ldsec final"><div class="ldwrap"><div class="finalbox reveal"><span class="kicker">${L('ctaK')}</span><h2>${L('ctaT')}</h2><p>${L('ctaP')}</p>
   <div class="ctas"><button class="ldbtn gold" data-act="go" data-v="dirSignup">${L('ctaStart')} ${I('arrow', 20)}</button><button class="ldbtn glass" data-act="go" data-v="role">${L('signIn')}</button></div></div></div></section>
  <footer class="ldfoot"><div class="ldwrap">${logo(34)}<div><b>${brandName()}</b><span>${L('foot')}</span></div>
   <nav><button data-act="go" data-v="dirLogin">${L('signIn')}</button><button data-act="go" data-v="tLogin">${L('teacherIn')}</button><button data-act="go" data-v="sLogin">${L('studentIn')}</button><button data-act="go" data-v="privacy">${L('privacy')}</button></nav><small>© ${new Date().getFullYear()}</small></div></footer>
  </div>`;
}
const brandName = () => ({ ar: 'إدارة المراكز والمدارس', en: 'Centres & Schools Manager', fr: 'Gestion des centres et écoles' })[getLang()] || 'Centres & Schools Manager';

/* ───────────── behaviour ───────────── */
let timer = null, cur = 0, paused = false, obs = null;
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function show(i) {
  const sc = document.querySelectorAll('.scene'), dots = document.querySelectorAll('.dots button'); if (!sc.length) return;
  cur = (i + sc.length) % sc.length;
  sc.forEach((s, k) => s.classList.toggle('on', k === cur)); dots.forEach((d, k) => d.classList.toggle('on', k === cur));
}
function tick() { clearInterval(timer); timer = null; if (!paused && !reduce()) timer = setInterval(() => show(cur + 1), 7000); }
function onScroll() { const n = document.getElementById('ldnav'); if (n) n.classList.toggle('solid', scrollY > 40); }
export function initLanding() {
  const root = document.querySelector('.ld'); if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  if (reduce()) { paused = true; root.classList.add('still'); }
  show(cur); tick(); syncPause();
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (obs) obs.disconnect();
  obs = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target); } }), { threshold: .12 }) : null;
  root.querySelectorAll('.reveal').forEach(el => obs ? obs.observe(el) : el.classList.add('in'));
}
export function stopLanding() { clearInterval(timer); timer = null; removeEventListener('scroll', onScroll); if (obs) { obs.disconnect(); obs = null; } }
function syncPause() {
  const b = document.querySelector('.pausebtn'), root = document.querySelector('.ld'); if (!b) return;
  b.innerHTML = I(paused ? 'play' : 'pause', 18); b.setAttribute('aria-label', L(paused ? 'play' : 'pause')); b.title = L(paused ? 'play' : 'pause');
  root.classList.toggle('still', paused);
}
export function landingAct(a, v) {
  if (a === 'ldSlide') { show(+v); tick(); }
  else if (a === 'ldPause') { paused = !paused; tick(); syncPause(); }
  else if (a === 'ldScroll') { const el = document.getElementById(v); if (el) el.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' }); }
}
