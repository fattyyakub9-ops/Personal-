// Privacy policy page (Arabic, English, French). Plain, honest wording about what the platform does with data.
// CONTACT_EMAIL: the platform's own address. While it is empty the page says the address will be added soon.
export const CONTACT_EMAIL = 'managermadrasa@gmail.com';
export const UPDATED = '2026-12-13';

const P = {
  ar: {
    title: 'سياسة الخصوصية',
    lead: 'منصة «إدارة المراكز والمدارس» تساعد مراكز تحفيظ القرآن والمدارس على تنظيم طلابها ومعلميها وحضورهم. وأكثر طلاب هذه المؤسسات أطفال، لذلك نتعامل مع بياناتهم بعناية، ونشرح هنا بوضوح ماذا نجمع، ومن يراه، وكيف نحميه.',
    updated: 'آخر تحديث',
    contactSoon: 'سيُضاف بريد التواصل قريبًا.',
    s: [
      ['من المسؤول عن البيانات؟', ['كل مؤسسة (مركز أو مدرسة) هي <b>صاحبة بياناتها</b>، ومديرها هو المسؤول عن إدخالها وعن الحصول على موافقة أولياء الأمور عند الحاجة.', 'والمنصة تحفظ هذه البيانات وتعالجها <b>نيابةً عن المؤسسة</b> ولخدمتها فقط.']],
      ['ما البيانات التي تُحفظ؟', ['<b>بيانات المؤسسة:</b> اسمها، ونوعها، وبلدها ومدينتها، واسم المدير وهاتفه وبريده.', '<b>بيانات الطلاب:</b> الاسم، ورقم الطالب، والصف، وتاريخ الميلاد، وتواريخ الالتحاق والتسجيل، واسم ولي الأمر وهاتفه، والعنوان، وسجل الصفوف والنتائج. و<b>الصورة الشخصية اختيارية</b>.', '<b>السجلات اليومية:</b> الحضور والغياب، والحفظ والمراجعة، والتقييمات، والدروس، وحضور الموظفين وانصرافهم.', '<b>بيانات المعلمين والموظفين:</b> الاسم، والهاتف، والوظيفة، والحلقات أو المواد.']],
      ['من يُدخل البيانات؟', ['<b>المدير وحده</b> يسجّل الطلاب والمعلمين والموظفين. ويسجّل المعلم الحضور والحفظ والدروس لطلابه فقط.']],
      ['من يرى البيانات؟', ['<b>المدير</b> يرى كل بيانات مؤسسته.', '<b>المعلم</b> يرى طلاب حلقاته وفصوله فقط.', '<b>الطالب</b> يرى ملفه هو فقط، ولا يرى أي طالب آخر.', '<b>لا تستطيع أي مؤسسة أن ترى بيانات مؤسسة أخرى.</b> وهذا تفرضه قواعد أمان على الخادم نفسه، لا التطبيق وحده.', '<b>إدارة المنصة</b> ترى بيانات المؤسسات المسجّلة (الاسم والمدير وحالة الاشتراك) لتوافق عليها أو تتابع اشتراكها، ولا تطّلع على بيانات الطلاب إلا لحل مشكلة يطلبها المدير.']],
      ['أين تُحفظ البيانات وكيف تُحمى؟', ['تُحفظ على خوادم <b>Google Firebase</b>، وتُنقل عبر اتصال مشفّر (HTTPS)، وتُخزَّن مشفّرة.', '<b>كلمات المرور لا يراها أحد</b>، ولا حتى إدارة المنصة: تحفظها خدمة Firebase بطريقة مشفّرة لا يمكن قراءتها.', 'ولكي يعمل التطبيق بدون إنترنت، يحتفظ <b>جهاز المستخدم</b> بنسخة من البيانات التي يحق له رؤيتها. لذلك ننصح بقفل الجوال بكلمة مرور، وبتسجيل الخروج من الأجهزة المشتركة.']],
      ['هل تُباع البيانات أو تُستعمل للإعلانات؟', ['<b>لا، أبدًا.</b> لا نبيع البيانات، ولا نشاركها مع أي جهة، ولا نعرض إعلانات، ولا نستعمل أدوات تتبّع أو إحصاءات إعلانية.', 'نستعمل خدمات Google Firebase فقط لتشغيل المنصة (الحفظ وتسجيل الدخول والاستضافة).']],
      ['ما الذي يُحفظ في المتصفح؟', ['لغة الواجهة، ورمز المؤسسة لتسهيل الدخول، ونسخة البيانات للعمل بدون إنترنت. ولا نستعمل ملفات تعريف الارتباط (Cookies) للإعلانات.']],
      ['حقوق المؤسسة وأولياء الأمور', ['<b>التحميل:</b> يستطيع المدير تحميل كل بيانات مؤسسته في ملف Excel في أي وقت.', '<b>التصحيح والحذف:</b> يستطيع المدير تعديل بيانات أي طالب، أو إيقافه، أو حذف صورته.', '<b>ولي الأمر</b> الذي يريد الاطلاع على بيانات ابنه أو تصحيحها أو حذفها، يتواصل أولًا مع مدير المؤسسة، فهو صاحب البيانات.', '<b>حذف المؤسسة كلها:</b> يطلبه المدير بالتواصل معنا، فنحذف بيانات المؤسسة خلال 30 يومًا.']],
      ['مدة الحفظ', ['تبقى البيانات ما دامت المؤسسة تستعمل المنصة. وإذا أوقِف اشتراك المؤسسة تبقى بياناتها محفوظة حتى يطلب المدير حذفها، أو تعود المؤسسة لاستعمال المنصة.']],
      ['تغيير هذه السياسة', ['إذا غيّرنا شيئًا مهمًا في هذه السياسة، نكتب تاريخ التحديث أعلى الصفحة، ونُعلم المديرين.']],
      ['التواصل', ['لأي سؤال عن الخصوصية أو طلب يخص البيانات، راسلنا على البريد:']],
    ],
  },
  en: {
    title: 'Privacy policy',
    lead: 'Centres & Schools Manager helps Quran centres and schools organise their students, teachers and attendance. Most of their students are children, so we treat their data with care. This page explains plainly what we keep, who can see it and how it is protected.',
    updated: 'Last updated',
    contactSoon: 'A contact address will be added soon.',
    s: [
      ['Who is responsible for the data?', ['Each institution (centre or school) <b>owns its data</b>. Its director is responsible for entering it and for obtaining parents’ consent where needed.', 'The platform stores and processes the data <b>on the institution’s behalf</b> and only to serve it.']],
      ['What data is kept?', ['<b>Institution:</b> name, type, country and city, and the director’s name, phone and email.', '<b>Students:</b> name, student number, grade, birth date, joining and registration dates, guardian’s name and phone, address, and grade history and results. <b>A photo is optional.</b>', '<b>Daily records:</b> attendance, memorisation and revision, assessments, lessons, and staff check-in and check-out.', '<b>Teachers and staff:</b> name, phone, job, and their groups or subjects.']],
      ['Who enters the data?', ['<b>Only the director</b> registers students, teachers and staff. Teachers record attendance, memorisation and lessons for their own students only.']],
      ['Who can see the data?', ['<b>The director</b> sees all of the institution’s data.', '<b>A teacher</b> sees only the students in their own groups and classes.', '<b>A student</b> sees only their own profile, never another student’s.', '<b>No institution can see another institution’s data.</b> This is enforced by security rules on the server itself, not only by the app.', '<b>The platform team</b> sees registered institutions (name, director, subscription status) to approve them and manage subscriptions, and looks at student data only to fix a problem the director asks about.']],
      ['Where is the data kept and how is it protected?', ['It is stored on <b>Google Firebase</b> servers, sent over an encrypted connection (HTTPS) and encrypted at rest.', '<b>No one can read passwords</b>, not even the platform team: Firebase stores them in a protected, unreadable form.', 'So the app can work offline, <b>the user’s device</b> keeps a copy of the data that user is allowed to see. Please lock phones with a passcode and sign out of shared devices.']],
      ['Is the data sold or used for advertising?', ['<b>No, never.</b> We do not sell or share the data with anyone, show no adverts, and use no advertising trackers or analytics.', 'We use Google Firebase only to run the platform (storage, sign-in and hosting).']],
      ['What is stored in the browser?', ['The interface language, the institution code to make signing in easier, and the offline copy of the data. We use no advertising cookies.']],
      ['Rights of institutions and parents', ['<b>Download:</b> the director can download all of the institution’s data as an Excel file at any time.', '<b>Correction and deletion:</b> the director can edit any student’s details, deactivate them, or remove their photo.', '<b>A parent</b> who wants to see, correct or delete their child’s data should first contact the institution’s director, who owns the data.', '<b>Deleting the whole institution:</b> the director can ask us, and we delete the institution’s data within 30 days.']],
      ['How long data is kept', ['Data is kept while the institution uses the platform. If a subscription is suspended, the data stays until the director asks for deletion or the institution returns.']],
      ['Changes to this policy', ['If we change anything important, we update the date at the top of this page and inform directors.']],
      ['Contact', ['For any privacy question or data request, email us at:']],
    ],
  },
  fr: {
    title: 'Politique de confidentialité',
    lead: 'Gestion des Centres et Écoles aide les centres coraniques et les écoles à organiser leurs élèves, leurs enseignants et les présences. La plupart des élèves sont des enfants : nous traitons donc leurs données avec soin. Cette page explique simplement ce que nous conservons, qui peut le voir et comment c’est protégé.',
    updated: 'Dernière mise à jour',
    contactSoon: 'Une adresse de contact sera ajoutée bientôt.',
    s: [
      ['Qui est responsable des données ?', ['Chaque établissement (centre ou école) <b>est propriétaire de ses données</b>. Son directeur les saisit et obtient l’accord des parents si nécessaire.', 'La plateforme conserve et traite les données <b>pour le compte de l’établissement</b>, uniquement pour le servir.']],
      ['Quelles données sont conservées ?', ['<b>Établissement :</b> nom, type, pays et ville, nom, téléphone et e-mail du directeur.', '<b>Élèves :</b> nom, numéro, classe, date de naissance, dates d’arrivée et d’inscription, nom et téléphone du tuteur, adresse, parcours et résultats. <b>La photo est facultative.</b>', '<b>Suivi quotidien :</b> présences, mémorisation et révision, évaluations, cours, arrivées et départs du personnel.', '<b>Enseignants et personnel :</b> nom, téléphone, poste, groupes ou matières.']],
      ['Qui saisit les données ?', ['<b>Seul le directeur</b> inscrit les élèves, les enseignants et le personnel. Les enseignants saisissent présences, mémorisation et cours pour leurs propres élèves.']],
      ['Qui voit les données ?', ['<b>Le directeur</b> voit toutes les données de l’établissement.', '<b>Un enseignant</b> ne voit que les élèves de ses groupes et classes.', '<b>Un élève</b> ne voit que son propre profil.', '<b>Aucun établissement ne peut voir les données d’un autre.</b> Des règles de sécurité l’imposent sur le serveur lui-même.', '<b>L’équipe de la plateforme</b> voit les établissements inscrits (nom, directeur, abonnement) pour les valider et gérer les abonnements, et ne consulte les données des élèves que pour résoudre un problème signalé par le directeur.']],
      ['Où sont les données et comment sont-elles protégées ?', ['Elles sont conservées sur les serveurs <b>Google Firebase</b>, transmises par connexion chiffrée (HTTPS) et chiffrées au repos.', '<b>Personne ne peut lire les mots de passe</b>, pas même l’équipe de la plateforme.', 'Pour fonctionner hors ligne, <b>l’appareil de l’utilisateur</b> garde une copie des données qu’il a le droit de voir. Verrouillez votre téléphone et déconnectez-vous des appareils partagés.']],
      ['Les données sont-elles vendues ou utilisées pour la publicité ?', ['<b>Non, jamais.</b> Nous ne vendons ni ne partageons les données, n’affichons aucune publicité et n’utilisons aucun traceur publicitaire.', 'Nous utilisons Google Firebase uniquement pour faire fonctionner la plateforme.']],
      ['Que garde le navigateur ?', ['La langue, le code de l’établissement pour faciliter la connexion, et la copie hors ligne des données. Aucun cookie publicitaire.']],
      ['Droits des établissements et des parents', ['<b>Téléchargement :</b> le directeur peut télécharger toutes les données en Excel à tout moment.', '<b>Correction et suppression :</b> le directeur peut modifier les informations d’un élève, le désactiver ou retirer sa photo.', '<b>Un parent</b> qui souhaite consulter, corriger ou supprimer les données de son enfant s’adresse d’abord au directeur.', '<b>Suppression de l’établissement :</b> sur demande du directeur, nous supprimons ses données sous 30 jours.']],
      ['Durée de conservation', ['Les données sont conservées tant que l’établissement utilise la plateforme. En cas de suspension, elles restent jusqu’à une demande de suppression ou le retour de l’établissement.']],
      ['Modifications', ['En cas de changement important, nous mettons à jour la date en haut de la page et informons les directeurs.']],
      ['Contact', ['Pour toute question ou demande concernant les données, écrivez-nous à :']],
    ],
  },
};

export function vPrivacy(lang, fmtDate) {
  const L = P[lang] || P.en, last = L.s.length - 1;
  const mail = CONTACT_EMAIL ? `<p><a class="pmail" href="mailto:${CONTACT_EMAIL}" dir="ltr">${CONTACT_EMAIL}</a></p>` : `<p><i>${L.contactSoon}</i></p>`;
  return `<article class="privacy"><h1>${L.title}</h1><p class="pupd">${L.updated}: ${fmtDate(UPDATED)}</p><p class="plead">${L.lead}</p>
  ${L.s.map(([h, ps], i) => `<section><h2><span>${i + 1}</span>${h}</h2>${ps.length > 1 ? `<ul>${ps.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${ps[0]}</p>`}${i === last ? mail : ''}</section>`).join('')}</article>`;
}
export const privacyTitle = lang => (P[lang] || P.en).title;
