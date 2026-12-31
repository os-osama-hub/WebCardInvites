// ترتيب الخانات بالفورم (اللي مش موجود بالقالب ما بيظهر)
export const FIELD_GROUPS = [
    { title: 'المناسبة', fields: ['EventType'] },
    { id: 'when', title: 'موعد الحفلة', fields: ['TimeFrom', 'TimeTo'] },   // التاريخ بينضاف فوقهم
    { title: 'العرسان', fields: ['GroomName', 'BrideName', 'GroomFamily', 'BrideFamily', 'GroomParent', 'BrideParent'] },
    {
        title: 'برنامج الحفل',
        layout: 'time-place', // الوقت ضيّق والمكان أعرض جنبه
        hint: 'اختياري، إذا ما في تجمّع أو زفّة اتركهم فاضيين وبيختفوا من الدعوة',
        fields: ['GatherTime', 'GatherPlace', 'GatherMapUrl', 'ZaffaTime', 'ZaffaPlace'],
    },
    { title: 'الخرّيجة', fields: ['GradName', 'GradFamily', 'GradMajor', 'GradUniversity', 'GradPhoto'] },
    {
        title: 'رحلة التخرّج',
        layout: 'journey', // السنة ضيّقة والعنوان أعرض جنبها، والسطر تحتهم
        hint: 'عدّلي المحطات زي ما بدك. أي محطة بتمسحي عنوانها بتختفي من الدعوة',
        fields: ['Journey1Year', 'Journey1Title', 'Journey1Text', 'Journey2Year', 'Journey2Title', 'Journey2Text', 'Journey3Year', 'Journey3Title', 'Journey3Text', 'Journey4Year', 'Journey4Title', 'Journey4Text', 'Journey5Year', 'Journey5Title', 'Journey5Text'],
    },
    { title: 'كلمة الخرّيجة', fields: ['GradNote'] },
    {
        title: 'برنامج الليلة',
        layout: 'journey', // الوقت ضيّق والفقرة أعرض جنبه، والسطر تحتهم
        hint: 'عدّلي الفقرات زي ما بدك. أي فقرة بتمسحي عنوانها بتختفي من الدعوة',
        fields: ['Program1Time', 'Program1Title', 'Program1Text', 'Program2Time', 'Program2Title', 'Program2Text', 'Program3Time', 'Program3Title', 'Program3Text', 'Program4Time', 'Program4Title', 'Program4Text', 'Program5Time', 'Program5Title', 'Program5Text'],
    },
    { title: 'القاعة', fields: ['HallName', 'HallAddress', 'MapUrl', 'HallPhoto'] },
    { title: 'ملاحظات للضيوف', hint: 'اختياري، الفاضي بيختفي من الدعوة', fields: ['Note1', 'Note2'] },
    { title: 'الآية', fields: ['Verse'] },
    { title: 'المقطع الصوتي', fields: ['AudioUrl'] },
];

export const FIELD_META = {
    EventType: { label: 'نوع المناسبة', required: true, placeholder: 'اكتب نوع مناسبتك' },
    GroomName: { label: 'اسم العريس', required: true, placeholder: 'أحمد' },
    BrideName: { label: 'اسم العروس', required: true, placeholder: 'سارة' },
    GroomFamily: { label: 'عائلة العريس', placeholder: 'الخطيب' },
    BrideFamily: { label: 'عائلة العروس', placeholder: 'النجار' },
    GroomParent: { label: 'تحت اسم العريس', type: 'textarea', placeholder: 'نجل السيد\nخالد محمود الخطيب' },
    BrideParent: { label: 'تحت اسم العروس', type: 'textarea', placeholder: 'كريمة السيد\nعمر يوسف النجار' },
    TimeFrom: { label: 'من الساعة', type: 'time', required: true },
    TimeTo: { label: 'لحد الساعة', type: 'time' },
    GatherTime: { label: 'وقت التجمّع', type: 'time' },
    GatherPlace: { label: 'مكان التجمّع', placeholder: 'أمام منزل العريس' },
    GatherMapUrl: { label: 'رابط موقع التجمّع (اختياري)', type: 'url', placeholder: 'https://maps.app.goo.gl/...' },
    ZaffaTime: { label: 'وقت الزفّة', type: 'time' },
    ZaffaPlace: { label: 'مكان الزفّة', placeholder: 'من منزل والد العروس' },
    GradName: { label: 'اسم الخرّيجة', required: true, placeholder: 'لين' },
    GradFamily: { label: 'اسم العائلة', placeholder: 'أحمد' },
    GradMajor: { label: 'التخصص', placeholder: 'هندسة معمارية' },
    GradUniversity: { label: 'الجامعة', placeholder: 'الجامعة الأردنية' },
    GradPhoto: { label: 'صورة الخرّيجة (اختياري)', type: 'image', hint: 'إذا ما رفعتي صورة، القسم بيختفي' },
    Journey1Year: { label: 'السنة', defaultYear: -4 },
    Journey1Title: { label: 'المحطة الأولى', default: 'أول يوم بالجامعة' },
    Journey1Text: { label: 'سطر قصير', default: 'خطوة أولى وحلم كبير' },
    Journey2Year: { label: 'السنة', defaultYear: -3 },
    Journey2Title: { label: 'المحطة الثانية', default: 'محاضرات وسهر' },
    Journey2Text: { label: 'سطر قصير', default: 'مشاريع ومذاكرة وقهوة كثير' },
    Journey3Year: { label: 'السنة', defaultYear: -2 },
    Journey3Title: { label: 'المحطة الثالثة', default: 'أحلى صحبة' },
    Journey3Text: { label: 'سطر قصير', default: 'ذكريات ما بتنتسى مع صاحباتي' },
    Journey4Year: { label: 'السنة', defaultYear: -1 },
    Journey4Title: { label: 'المحطة الرابعة', default: 'مشروع التخرّج' },
    Journey4Text: { label: 'سطر قصير', default: 'آخر تحدّي وأحلى إنجاز' },
    Journey5Year: { label: 'السنة', defaultYear: 0 },
    Journey5Title: { label: 'المحطة الخامسة', default: 'تخرّجت 🎓' },
    Journey5Text: { label: 'سطر قصير', default: 'الحمد لله، وصلنا' },

    // برنامج الليلة (تصميم الحنّة)
    Program1Time: { label: 'الوقت', type: 'time', default: '19:00' },
    Program1Title: { label: 'الفقرة الأولى', default: 'استقبال المعازيم' },
    Program1Text: { label: 'سطر قصير', default: 'بالقهوة السادة والورد' },
    Program2Time: { label: 'الوقت', type: 'time', default: '19:30' },
    Program2Title: { label: 'الفقرة الثانية', default: 'زفّة العروس' },
    Program2Text: { label: 'سطر قصير', default: 'بالثوب المطرّز والزغاريد' },
    Program3Time: { label: 'الوقت', type: 'time', default: '20:00' },
    Program3Title: { label: 'الفقرة الثالثة', default: 'صينية الحنّة' },
    Program3Text: { label: 'سطر قصير', default: 'على ضوّ الشموع' },
    Program4Time: { label: 'الوقت', type: 'time', default: '20:30' },
    Program4Title: { label: 'الفقرة الرابعة', default: 'الدبكة والأهازيج' },
    Program4Text: { label: 'سطر قصير', default: 'وحلقات الفرح' },
    Program5Time: { label: 'الوقت', type: 'time', default: '21:30' },
    Program5Title: { label: 'الفقرة الخامسة', default: 'العشاء والحلويات' },
    Program5Text: { label: 'سطر قصير', default: 'حلاوة الليلة' },
    GradNote: { label: 'رسالة منك لأهلك وحبايبك (اختياري)', type: 'textarea', placeholder: 'لماما وبابا، يا أحلى سند…' },
    Note1: { label: 'ملاحظة 1', placeholder: 'مثلاً: الحفلة للبنات فقط' },
    Note2: { label: 'ملاحظة 2', placeholder: 'مثلاً: الدريس كود ألوان هادية' },
    HallName: { label: 'اسم القاعة', required: true, placeholder: 'قاعة الياسمين' },
    HallAddress: { label: 'عنوان القاعة', placeholder: 'عمّان – دوار الواحة' },
    MapUrl: { label: 'رابط Google Maps', type: 'url', placeholder: 'https://maps.app.goo.gl/...' },
    HallPhoto: { label: 'صورة القاعة (اختياري)', type: 'image' },
    Verse: { label: 'الآية أو الدعاء', type: 'verse' },
    AudioUrl: { label: 'اختياري', type: 'audio' },
};

// خانات بيعبيها السيستم لحاله
export const SYSTEM_FIELDS = new Set([
    'GroomInitial', 'BrideInitial', 'EventDayName', 'EventDay', 'EventMonthName',
    'EventYear', 'EventMonthYear', 'PageUrl', 'OgImage', 'GradInitial', 'ClassYear',
]);

export const VERSES = [
    'بارك الله لهما وبارك عليهما وجمع بينهما في خير',
    'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا',
    'وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
];
