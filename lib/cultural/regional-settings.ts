import { type Locale } from '@/i18n';

// Regional academic system configurations
export interface RegionalAcademicSystem {
  locale: Locale;
  country: string;
  academicYear: {
    startMonth: number; // 0-11 (January = 0)
    endMonth: number;
    structure: 'semester' | 'trimester' | 'quarter' | 'annual';
    terms: Array<{
      name: string;
      startMonth: number;
      endMonth: number;
      isMainTerm: boolean;
    }>;
  };
  gradingSystem: {
    type: 'letter' | 'numeric' | 'percentage' | 'points';
    scale: Array<{
      grade: string;
      minScore: number;
      maxScore: number;
      gpa?: number;
      description: string;
      passingGrade: boolean;
    }>;
    maxScore: number;
    passingScore: number;
  };
  degreeStructure: {
    undergraduate: {
      duration: number; // years
      creditHours: number;
      thesisRequired: boolean;
      internshipRequired: boolean;
    };
    graduate: {
      duration: number;
      creditHours: number;
      thesisRequired: boolean;
      comprehensiveExam: boolean;
    };
  };
  communicationStyle: {
    formality: 'formal' | 'semi-formal' | 'informal';
    directness: 'direct' | 'indirect';
    hierarchical: boolean;
    titleUsage: 'always' | 'formal-only' | 'optional';
  };
  privacyLaws: {
    dataProtection: string[];
    studentRecords: string[];
    parentalAccess: boolean;
    thirdPartySharing: 'prohibited' | 'restricted' | 'allowed';
  };
  timeZone: string;
  workingDays: number[];
  holidays: Array<{
    name: string;
    date: string; // MM-DD format
    type: 'national' | 'religious' | 'academic';
    moveable: boolean;
  }>;
}

// Regional configurations
export const regionalSettings: Record<Locale, RegionalAcademicSystem> = {
  en: {
    locale: 'en',
    country: 'United States',
    academicYear: {
      startMonth: 8, // September
      endMonth: 4,   // May
      structure: 'semester',
      terms: [
        { name: 'Fall Semester', startMonth: 8, endMonth: 11, isMainTerm: true },
        { name: 'Spring Semester', startMonth: 0, endMonth: 4, isMainTerm: true },
        { name: 'Summer Session', startMonth: 5, endMonth: 7, isMainTerm: false }
      ]
    },
    gradingSystem: {
      type: 'letter',
      scale: [
        { grade: 'A+', minScore: 97, maxScore: 100, gpa: 4.0, description: 'Excellent', passingGrade: true },
        { grade: 'A', minScore: 93, maxScore: 96, gpa: 4.0, description: 'Excellent', passingGrade: true },
        { grade: 'A-', minScore: 90, maxScore: 92, gpa: 3.7, description: 'Very Good', passingGrade: true },
        { grade: 'B+', minScore: 87, maxScore: 89, gpa: 3.3, description: 'Good', passingGrade: true },
        { grade: 'B', minScore: 83, maxScore: 86, gpa: 3.0, description: 'Good', passingGrade: true },
        { grade: 'B-', minScore: 80, maxScore: 82, gpa: 2.7, description: 'Satisfactory', passingGrade: true },
        { grade: 'C+', minScore: 77, maxScore: 79, gpa: 2.3, description: 'Satisfactory', passingGrade: true },
        { grade: 'C', minScore: 73, maxScore: 76, gpa: 2.0, description: 'Acceptable', passingGrade: true },
        { grade: 'C-', minScore: 70, maxScore: 72, gpa: 1.7, description: 'Acceptable', passingGrade: true },
        { grade: 'D', minScore: 60, maxScore: 69, gpa: 1.0, description: 'Poor', passingGrade: true },
        { grade: 'F', minScore: 0, maxScore: 59, gpa: 0.0, description: 'Fail', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 60
    },
    degreeStructure: {
      undergraduate: {
        duration: 4,
        creditHours: 120,
        thesisRequired: false,
        internshipRequired: false
      },
      graduate: {
        duration: 2,
        creditHours: 36,
        thesisRequired: true,
        comprehensiveExam: true
      }
    },
    communicationStyle: {
      formality: 'semi-formal',
      directness: 'direct',
      hierarchical: false,
      titleUsage: 'formal-only'
    },
    privacyLaws: {
      dataProtection: ['FERPA', 'COPPA'],
      studentRecords: ['FERPA'],
      parentalAccess: true,
      thirdPartySharing: 'restricted'
    },
    timeZone: 'America/New_York',
    workingDays: [1, 2, 3, 4, 5], // Monday to Friday
    holidays: [
      { name: 'New Year\'s Day', date: '01-01', type: 'national', moveable: false },
      { name: 'Martin Luther King Jr. Day', date: '01-15', type: 'national', moveable: true },
      { name: 'Presidents\' Day', date: '02-19', type: 'national', moveable: true },
      { name: 'Memorial Day', date: '05-27', type: 'national', moveable: true },
      { name: 'Independence Day', date: '07-04', type: 'national', moveable: false },
      { name: 'Labor Day', date: '09-02', type: 'national', moveable: true },
      { name: 'Thanksgiving', date: '11-28', type: 'national', moveable: true },
      { name: 'Christmas Day', date: '12-25', type: 'national', moveable: false }
    ]
  },
  es: {
    locale: 'es',
    country: 'Spain',
    academicYear: {
      startMonth: 8, // September
      endMonth: 5,   // June
      structure: 'semester',
      terms: [
        { name: 'Primer Cuatrimestre', startMonth: 8, endMonth: 11, isMainTerm: true },
        { name: 'Segundo Cuatrimestre', startMonth: 0, endMonth: 4, isMainTerm: true },
        { name: 'Período de Verano', startMonth: 5, endMonth: 7, isMainTerm: false }
      ]
    },
    gradingSystem: {
      type: 'numeric',
      scale: [
        { grade: '10', minScore: 90, maxScore: 100, description: 'Matrícula de Honor', passingGrade: true },
        { grade: '9', minScore: 80, maxScore: 89, description: 'Sobresaliente', passingGrade: true },
        { grade: '8', minScore: 70, maxScore: 79, description: 'Notable', passingGrade: true },
        { grade: '7', minScore: 60, maxScore: 69, description: 'Bien', passingGrade: true },
        { grade: '6', minScore: 50, maxScore: 59, description: 'Aprobado', passingGrade: true },
        { grade: '5', minScore: 0, maxScore: 49, description: 'Suspenso', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 50
    },
    degreeStructure: {
      undergraduate: {
        duration: 4,
        creditHours: 240,
        thesisRequired: true,
        internshipRequired: true
      },
      graduate: {
        duration: 2,
        creditHours: 120,
        thesisRequired: true,
        comprehensiveExam: false
      }
    },
    communicationStyle: {
      formality: 'formal',
      directness: 'indirect',
      hierarchical: true,
      titleUsage: 'always'
    },
    privacyLaws: {
      dataProtection: ['GDPR', 'LOPD'],
      studentRecords: ['LOPD'],
      parentalAccess: false,
      thirdPartySharing: 'prohibited'
    },
    timeZone: 'Europe/Madrid',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [
      { name: 'Año Nuevo', date: '01-01', type: 'national', moveable: false },
      { name: 'Día de Reyes', date: '01-06', type: 'national', moveable: false },
      { name: 'Día del Trabajador', date: '05-01', type: 'national', moveable: false },
      { name: 'Asunción de la Virgen', date: '08-15', type: 'religious', moveable: false },
      { name: 'Día de la Hispanidad', date: '10-12', type: 'national', moveable: false },
      { name: 'Día de Todos los Santos', date: '11-01', type: 'religious', moveable: false },
      { name: 'Día de la Constitución', date: '12-06', type: 'national', moveable: false },
      { name: 'Inmaculada Concepción', date: '12-08', type: 'religious', moveable: false },
      { name: 'Navidad', date: '12-25', type: 'religious', moveable: false }
    ]
  },
  ar: {
    locale: 'ar',
    country: 'Saudi Arabia',
    academicYear: {
      startMonth: 8, // September
      endMonth: 5,   // June
      structure: 'semester',
      terms: [
        { name: 'الفصل الأول', startMonth: 8, endMonth: 11, isMainTerm: true },
        { name: 'الفصل الثاني', startMonth: 0, endMonth: 4, isMainTerm: true },
        { name: 'الفصل الصيفي', startMonth: 5, endMonth: 7, isMainTerm: false }
      ]
    },
    gradingSystem: {
      type: 'letter',
      scale: [
        { grade: 'أ+', minScore: 95, maxScore: 100, gpa: 4.0, description: 'ممتاز مرتفع', passingGrade: true },
        { grade: 'أ', minScore: 90, maxScore: 94, gpa: 3.75, description: 'ممتاز', passingGrade: true },
        { grade: 'ب+', minScore: 85, maxScore: 89, gpa: 3.5, description: 'جيد جداً مرتفع', passingGrade: true },
        { grade: 'ب', minScore: 80, maxScore: 84, gpa: 3.0, description: 'جيد جداً', passingGrade: true },
        { grade: 'ج+', minScore: 75, maxScore: 79, gpa: 2.5, description: 'جيد مرتفع', passingGrade: true },
        { grade: 'ج', minScore: 70, maxScore: 74, gpa: 2.0, description: 'جيد', passingGrade: true },
        { grade: 'د+', minScore: 65, maxScore: 69, gpa: 1.5, description: 'مقبول مرتفع', passingGrade: true },
        { grade: 'د', minScore: 60, maxScore: 64, gpa: 1.0, description: 'مقبول', passingGrade: true },
        { grade: 'ف', minScore: 0, maxScore: 59, gpa: 0.0, description: 'راسب', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 60
    },
    degreeStructure: {
      undergraduate: {
        duration: 4,
        creditHours: 128,
        thesisRequired: true,
        internshipRequired: true
      },
      graduate: {
        duration: 2,
        creditHours: 36,
        thesisRequired: true,
        comprehensiveExam: true
      }
    },
    communicationStyle: {
      formality: 'formal',
      directness: 'indirect',
      hierarchical: true,
      titleUsage: 'always'
    },
    privacyLaws: {
      dataProtection: ['PDPL'],
      studentRecords: ['PDPL'],
      parentalAccess: true,
      thirdPartySharing: 'restricted'
    },
    timeZone: 'Asia/Riyadh',
    workingDays: [0, 1, 2, 3, 4], // Sunday to Thursday
    holidays: [
      { name: 'رأس السنة الهجرية', date: '01-01', type: 'religious', moveable: true },
      { name: 'عيد الفطر', date: '04-21', type: 'religious', moveable: true },
      { name: 'عيد الأضحى', date: '06-28', type: 'religious', moveable: true },
      { name: 'اليوم الوطني', date: '09-23', type: 'national', moveable: false },
      { name: 'يوم التأسيس', date: '02-22', type: 'national', moveable: false }
    ]
  },
  fr: {
    locale: 'fr',
    country: 'France',
    academicYear: {
      startMonth: 8, // September
      endMonth: 5,   // June
      structure: 'semester',
      terms: [
        { name: 'Premier Semestre', startMonth: 8, endMonth: 11, isMainTerm: true },
        { name: 'Deuxième Semestre', startMonth: 0, endMonth: 4, isMainTerm: true },
        { name: 'Session d\'Été', startMonth: 5, endMonth: 7, isMainTerm: false }
      ]
    },
    gradingSystem: {
      type: 'numeric',
      scale: [
        { grade: '20', minScore: 95, maxScore: 100, description: 'Excellent', passingGrade: true },
        { grade: '18-19', minScore: 85, maxScore: 94, description: 'Très bien', passingGrade: true },
        { grade: '16-17', minScore: 75, maxScore: 84, description: 'Bien', passingGrade: true },
        { grade: '14-15', minScore: 65, maxScore: 74, description: 'Assez bien', passingGrade: true },
        { grade: '12-13', minScore: 55, maxScore: 64, description: 'Passable', passingGrade: true },
        { grade: '10-11', minScore: 50, maxScore: 54, description: 'Passable', passingGrade: true },
        { grade: '<10', minScore: 0, maxScore: 49, description: 'Insuffisant', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 50
    },
    degreeStructure: {
      undergraduate: {
        duration: 3,
        creditHours: 180,
        thesisRequired: false,
        internshipRequired: true
      },
      graduate: {
        duration: 2,
        creditHours: 120,
        thesisRequired: true,
        comprehensiveExam: false
      }
    },
    communicationStyle: {
      formality: 'formal',
      directness: 'indirect',
      hierarchical: true,
      titleUsage: 'always'
    },
    privacyLaws: {
      dataProtection: ['GDPR', 'Loi Informatique et Libertés'],
      studentRecords: ['GDPR'],
      parentalAccess: false,
      thirdPartySharing: 'prohibited'
    },
    timeZone: 'Europe/Paris',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [
      { name: 'Jour de l\'An', date: '01-01', type: 'national', moveable: false },
      { name: 'Lundi de Pâques', date: '04-01', type: 'religious', moveable: true },
      { name: 'Fête du Travail', date: '05-01', type: 'national', moveable: false },
      { name: 'Victoire 1945', date: '05-08', type: 'national', moveable: false },
      { name: 'Ascension', date: '05-09', type: 'religious', moveable: true },
      { name: 'Lundi de Pentecôte', date: '05-20', type: 'religious', moveable: true },
      { name: 'Fête Nationale', date: '07-14', type: 'national', moveable: false },
      { name: 'Assomption', date: '08-15', type: 'religious', moveable: false },
      { name: 'Toussaint', date: '11-01', type: 'religious', moveable: false },
      { name: 'Armistice 1918', date: '11-11', type: 'national', moveable: false },
      { name: 'Noël', date: '12-25', type: 'religious', moveable: false }
    ]
  },
  de: {
    locale: 'de',
    country: 'Germany',
    academicYear: {
      startMonth: 9, // October
      endMonth: 6,   // July
      structure: 'semester',
      terms: [
        { name: 'Wintersemester', startMonth: 9, endMonth: 1, isMainTerm: true },
        { name: 'Sommersemester', startMonth: 3, endMonth: 6, isMainTerm: true }
      ]
    },
    gradingSystem: {
      type: 'numeric',
      scale: [
        { grade: '1.0', minScore: 95, maxScore: 100, description: 'Sehr gut', passingGrade: true },
        { grade: '1.3', minScore: 90, maxScore: 94, description: 'Sehr gut', passingGrade: true },
        { grade: '1.7', minScore: 85, maxScore: 89, description: 'Gut', passingGrade: true },
        { grade: '2.0', minScore: 80, maxScore: 84, description: 'Gut', passingGrade: true },
        { grade: '2.3', minScore: 75, maxScore: 79, description: 'Gut', passingGrade: true },
        { grade: '2.7', minScore: 70, maxScore: 74, description: 'Befriedigend', passingGrade: true },
        { grade: '3.0', minScore: 65, maxScore: 69, description: 'Befriedigend', passingGrade: true },
        { grade: '3.3', minScore: 60, maxScore: 64, description: 'Befriedigend', passingGrade: true },
        { grade: '3.7', minScore: 55, maxScore: 59, description: 'Ausreichend', passingGrade: true },
        { grade: '4.0', minScore: 50, maxScore: 54, description: 'Ausreichend', passingGrade: true },
        { grade: '5.0', minScore: 0, maxScore: 49, description: 'Nicht bestanden', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 50
    },
    degreeStructure: {
      undergraduate: {
        duration: 3,
        creditHours: 180,
        thesisRequired: true,
        internshipRequired: false
      },
      graduate: {
        duration: 2,
        creditHours: 120,
        thesisRequired: true,
        comprehensiveExam: false
      }
    },
    communicationStyle: {
      formality: 'formal',
      directness: 'direct',
      hierarchical: true,
      titleUsage: 'always'
    },
    privacyLaws: {
      dataProtection: ['GDPR', 'BDSG'],
      studentRecords: ['GDPR'],
      parentalAccess: false,
      thirdPartySharing: 'prohibited'
    },
    timeZone: 'Europe/Berlin',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [
      { name: 'Neujahr', date: '01-01', type: 'national', moveable: false },
      { name: 'Karfreitag', date: '03-29', type: 'religious', moveable: true },
      { name: 'Ostermontag', date: '04-01', type: 'religious', moveable: true },
      { name: 'Tag der Arbeit', date: '05-01', type: 'national', moveable: false },
      { name: 'Christi Himmelfahrt', date: '05-09', type: 'religious', moveable: true },
      { name: 'Pfingstmontag', date: '05-20', type: 'religious', moveable: true },
      { name: 'Tag der Deutschen Einheit', date: '10-03', type: 'national', moveable: false },
      { name: 'Weihnachtstag', date: '12-25', type: 'religious', moveable: false },
      { name: 'Zweiter Weihnachtstag', date: '12-26', type: 'religious', moveable: false }
    ]
  },
  zh: {
    locale: 'zh',
    country: 'China',
    academicYear: {
      startMonth: 8, // September
      endMonth: 5,   // June
      structure: 'semester',
      terms: [
        { name: '秋季学期', startMonth: 8, endMonth: 11, isMainTerm: true },
        { name: '春季学期', startMonth: 1, endMonth: 5, isMainTerm: true },
        { name: '夏季学期', startMonth: 6, endMonth: 7, isMainTerm: false }
      ]
    },
    gradingSystem: {
      type: 'percentage',
      scale: [
        { grade: '优秀', minScore: 90, maxScore: 100, description: '优秀', passingGrade: true },
        { grade: '良好', minScore: 80, maxScore: 89, description: '良好', passingGrade: true },
        { grade: '中等', minScore: 70, maxScore: 79, description: '中等', passingGrade: true },
        { grade: '及格', minScore: 60, maxScore: 69, description: '及格', passingGrade: true },
        { grade: '不及格', minScore: 0, maxScore: 59, description: '不及格', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 60
    },
    degreeStructure: {
      undergraduate: {
        duration: 4,
        creditHours: 160,
        thesisRequired: true,
        internshipRequired: true
      },
      graduate: {
        duration: 3,
        creditHours: 80,
        thesisRequired: true,
        comprehensiveExam: true
      }
    },
    communicationStyle: {
      formality: 'formal',
      directness: 'indirect',
      hierarchical: true,
      titleUsage: 'always'
    },
    privacyLaws: {
      dataProtection: ['PIPL', 'Cybersecurity Law'],
      studentRecords: ['PIPL'],
      parentalAccess: true,
      thirdPartySharing: 'restricted'
    },
    timeZone: 'Asia/Shanghai',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [
      { name: '元旦', date: '01-01', type: 'national', moveable: false },
      { name: '春节', date: '02-10', type: 'national', moveable: true },
      { name: '清明节', date: '04-04', type: 'national', moveable: true },
      { name: '劳动节', date: '05-01', type: 'national', moveable: false },
      { name: '端午节', date: '06-14', type: 'national', moveable: true },
      { name: '中秋节', date: '09-17', type: 'national', moveable: true },
      { name: '国庆节', date: '10-01', type: 'national', moveable: false }
    ]
  },
  ja: {
    locale: 'ja',
    country: 'Japan',
    academicYear: {
      startMonth: 3, // April
      endMonth: 2,   // March
      structure: 'semester',
      terms: [
        { name: '前期', startMonth: 3, endMonth: 8, isMainTerm: true },
        { name: '後期', startMonth: 9, endMonth: 2, isMainTerm: true }
      ]
    },
    gradingSystem: {
      type: 'letter',
      scale: [
        { grade: 'S', minScore: 90, maxScore: 100, description: '秀', passingGrade: true },
        { grade: 'A', minScore: 80, maxScore: 89, description: '優', passingGrade: true },
        { grade: 'B', minScore: 70, maxScore: 79, description: '良', passingGrade: true },
        { grade: 'C', minScore: 60, maxScore: 69, description: '可', passingGrade: true },
        { grade: 'F', minScore: 0, maxScore: 59, description: '不可', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 60
    },
    degreeStructure: {
      undergraduate: {
        duration: 4,
        creditHours: 124,
        thesisRequired: true,
        internshipRequired: false
      },
      graduate: {
        duration: 2,
        creditHours: 30,
        thesisRequired: true,
        comprehensiveExam: false
      }
    },
    communicationStyle: {
      formality: 'formal',
      directness: 'indirect',
      hierarchical: true,
      titleUsage: 'always'
    },
    privacyLaws: {
      dataProtection: ['APPI'],
      studentRecords: ['APPI'],
      parentalAccess: true,
      thirdPartySharing: 'restricted'
    },
    timeZone: 'Asia/Tokyo',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [
      { name: '元日', date: '01-01', type: 'national', moveable: false },
      { name: '成人の日', date: '01-08', type: 'national', moveable: true },
      { name: '建国記念の日', date: '02-11', type: 'national', moveable: false },
      { name: '天皇誕生日', date: '02-23', type: 'national', moveable: false },
      { name: '春分の日', date: '03-20', type: 'national', moveable: true },
      { name: '昭和の日', date: '04-29', type: 'national', moveable: false },
      { name: '憲法記念日', date: '05-03', type: 'national', moveable: false },
      { name: 'みどりの日', date: '05-04', type: 'national', moveable: false },
      { name: 'こどもの日', date: '05-05', type: 'national', moveable: false },
      { name: '海の日', date: '07-15', type: 'national', moveable: true },
      { name: '山の日', date: '08-11', type: 'national', moveable: false },
      { name: '敬老の日', date: '09-16', type: 'national', moveable: true },
      { name: '秋分の日', date: '09-23', type: 'national', moveable: true },
      { name: 'スポーツの日', date: '10-14', type: 'national', moveable: true },
      { name: '文化の日', date: '11-03', type: 'national', moveable: false },
      { name: '勤労感謝の日', date: '11-23', type: 'national', moveable: false }
    ]
  },
  ko: {
    locale: 'ko',
    country: 'South Korea',
    academicYear: {
      startMonth: 2, // March
      endMonth: 1,   // February
      structure: 'semester',
      terms: [
        { name: '1학기', startMonth: 2, endMonth: 6, isMainTerm: true },
        { name: '2학기', startMonth: 8, endMonth: 1, isMainTerm: true },
        { name: '계절학기', startMonth: 6, endMonth: 7, isMainTerm: false }
      ]
    },
    gradingSystem: {
      type: 'letter',
      scale: [
        { grade: 'A+', minScore: 95, maxScore: 100, gpa: 4.5, description: '매우 우수', passingGrade: true },
        { grade: 'A', minScore: 90, maxScore: 94, gpa: 4.0, description: '우수', passingGrade: true },
        { grade: 'B+', minScore: 85, maxScore: 89, gpa: 3.5, description: '양호', passingGrade: true },
        { grade: 'B', minScore: 80, maxScore: 84, gpa: 3.0, description: '양호', passingGrade: true },
        { grade: 'C+', minScore: 75, maxScore: 79, gpa: 2.5, description: '보통', passingGrade: true },
        { grade: 'C', minScore: 70, maxScore: 74, gpa: 2.0, description: '보통', passingGrade: true },
        { grade: 'D+', minScore: 65, maxScore: 69, gpa: 1.5, description: '미흡', passingGrade: true },
        { grade: 'D', minScore: 60, maxScore: 64, gpa: 1.0, description: '미흡', passingGrade: true },
        { grade: 'F', minScore: 0, maxScore: 59, gpa: 0.0, description: '불합격', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 60
    },
    degreeStructure: {
      undergraduate: {
        duration: 4,
        creditHours: 130,
        thesisRequired: false,
        internshipRequired: true
      },
      graduate: {
        duration: 2,
        creditHours: 24,
        thesisRequired: true,
        comprehensiveExam: true
      }
    },
    communicationStyle: {
      formality: 'formal',
      directness: 'indirect',
      hierarchical: true,
      titleUsage: 'always'
    },
    privacyLaws: {
      dataProtection: ['PIPA'],
      studentRecords: ['PIPA'],
      parentalAccess: true,
      thirdPartySharing: 'restricted'
    },
    timeZone: 'Asia/Seoul',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [
      { name: '신정', date: '01-01', type: 'national', moveable: false },
      { name: '설날', date: '02-10', type: 'national', moveable: true },
      { name: '삼일절', date: '03-01', type: 'national', moveable: false },
      { name: '어린이날', date: '05-05', type: 'national', moveable: false },
      { name: '부처님 오신 날', date: '05-15', type: 'religious', moveable: true },
      { name: '현충일', date: '06-06', type: 'national', moveable: false },
      { name: '광복절', date: '08-15', type: 'national', moveable: false },
      { name: '추석', date: '09-17', type: 'national', moveable: true },
      { name: '개천절', date: '10-03', type: 'national', moveable: false },
      { name: '한글날', date: '10-09', type: 'national', moveable: false },
      { name: '크리스마스', date: '12-25', type: 'religious', moveable: false }
    ]
  },
  pt: {
    locale: 'pt',
    country: 'Brazil',
    academicYear: {
      startMonth: 1, // February
      endMonth: 11,  // December
      structure: 'semester',
      terms: [
        { name: 'Primeiro Semestre', startMonth: 1, endMonth: 6, isMainTerm: true },
        { name: 'Segundo Semestre', startMonth: 7, endMonth: 11, isMainTerm: true }
      ]
    },
    gradingSystem: {
      type: 'numeric',
      scale: [
        { grade: '10', minScore: 90, maxScore: 100, description: 'Excelente', passingGrade: true },
        { grade: '9', minScore: 80, maxScore: 89, description: 'Muito Bom', passingGrade: true },
        { grade: '8', minScore: 70, maxScore: 79, description: 'Bom', passingGrade: true },
        { grade: '7', minScore: 60, maxScore: 69, description: 'Satisfatório', passingGrade: true },
        { grade: '6', minScore: 50, maxScore: 59, description: 'Suficiente', passingGrade: true },
        { grade: '<6', minScore: 0, maxScore: 49, description: 'Insuficiente', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 50
    },
    degreeStructure: {
      undergraduate: {
        duration: 4,
        creditHours: 160,
        thesisRequired: true,
        internshipRequired: true
      },
      graduate: {
        duration: 2,
        creditHours: 96,
        thesisRequired: true,
        comprehensiveExam: false
      }
    },
    communicationStyle: {
      formality: 'semi-formal',
      directness: 'indirect',
      hierarchical: true,
      titleUsage: 'formal-only'
    },
    privacyLaws: {
      dataProtection: ['LGPD'],
      studentRecords: ['LGPD'],
      parentalAccess: true,
      thirdPartySharing: 'restricted'
    },
    timeZone: 'America/Sao_Paulo',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [
      { name: 'Confraternização Universal', date: '01-01', type: 'national', moveable: false },
      { name: 'Carnaval', date: '02-20', type: 'national', moveable: true },
      { name: 'Sexta-feira Santa', date: '03-29', type: 'religious', moveable: true },
      { name: 'Tiradentes', date: '04-21', type: 'national', moveable: false },
      { name: 'Dia do Trabalhador', date: '05-01', type: 'national', moveable: false },
      { name: 'Independência do Brasil', date: '09-07', type: 'national', moveable: false },
      { name: 'Nossa Senhora Aparecida', date: '10-12', type: 'religious', moveable: false },
      { name: 'Finados', date: '11-02', type: 'religious', moveable: false },
      { name: 'Proclamação da República', date: '11-15', type: 'national', moveable: false },
      { name: 'Natal', date: '12-25', type: 'religious', moveable: false }
    ]
  },
  ru: {
    locale: 'ru',
    country: 'Russia',
    academicYear: {
      startMonth: 8, // September
      endMonth: 5,   // June
      structure: 'semester',
      terms: [
        { name: 'Осенний семестр', startMonth: 8, endMonth: 11, isMainTerm: true },
        { name: 'Весенний семестр', startMonth: 0, endMonth: 4, isMainTerm: true },
        { name: 'Летняя сессия', startMonth: 5, endMonth: 7, isMainTerm: false }
      ]
    },
    gradingSystem: {
      type: 'numeric',
      scale: [
        { grade: '5', minScore: 85, maxScore: 100, description: 'Отлично', passingGrade: true },
        { grade: '4', minScore: 70, maxScore: 84, description: 'Хорошо', passingGrade: true },
        { grade: '3', minScore: 55, maxScore: 69, description: 'Удовлетворительно', passingGrade: true },
        { grade: '2', minScore: 0, maxScore: 54, description: 'Неудовлетворительно', passingGrade: false }
      ],
      maxScore: 100,
      passingScore: 55
    },
    degreeStructure: {
      undergraduate: {
        duration: 4,
        creditHours: 240,
        thesisRequired: true,
        internshipRequired: true
      },
      graduate: {
        duration: 2,
        creditHours: 120,
        thesisRequired: true,
        comprehensiveExam: true
      }
    },
    communicationStyle: {
      formality: 'formal',
      directness: 'direct',
      hierarchical: true,
      titleUsage: 'always'
    },
    privacyLaws: {
      dataProtection: ['Federal Law 152-FZ'],
      studentRecords: ['Federal Law 152-FZ'],
      parentalAccess: true,
      thirdPartySharing: 'restricted'
    },
    timeZone: 'Europe/Moscow',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [
      { name: 'Новый год', date: '01-01', type: 'national', moveable: false },
      { name: 'Рождество Христово', date: '01-07', type: 'religious', moveable: false },
      { name: 'День защитника Отечества', date: '02-23', type: 'national', moveable: false },
      { name: 'Международный женский день', date: '03-08', type: 'national', moveable: false },
      { name: 'Праздник Весны и Труда', date: '05-01', type: 'national', moveable: false },
      { name: 'День Победы', date: '05-09', type: 'national', moveable: false },
      { name: 'День России', date: '06-12', type: 'national', moveable: false },
      { name: 'День народного единства', date: '11-04', type: 'national', moveable: false }
    ]
  }
};

// Utility functions
export function getRegionalSettings(locale: Locale): RegionalAcademicSystem {
  return regionalSettings[locale] || regionalSettings.en;
}

export function getCurrentAcademicYear(locale: Locale, date: Date = new Date()): string {
  const settings = getRegionalSettings(locale);
  const currentMonth = date.getMonth();
  const currentYear = date.getFullYear();
  
  if (currentMonth >= settings.academicYear.startMonth) {
    return `${currentYear}-${currentYear + 1}`;
  } else {
    return `${currentYear - 1}-${currentYear}`;
  }
}

export function getCurrentTerm(locale: Locale, date: Date = new Date()): string {
  const settings = getRegionalSettings(locale);
  const currentMonth = date.getMonth();
  
  for (const term of settings.academicYear.terms) {
    if (term.startMonth <= term.endMonth) {
      // Same year term
      if (currentMonth >= term.startMonth && currentMonth <= term.endMonth) {
        return term.name;
      }
    } else {
      // Cross-year term
      if (currentMonth >= term.startMonth || currentMonth <= term.endMonth) {
        return term.name;
      }
    }
  }
  
  return settings.academicYear.terms[0].name; // Default to first term
}

export function convertGradeToLocal(score: number, fromLocale: Locale, toLocale: Locale): string {
  const fromSettings = getRegionalSettings(fromLocale);
  const toSettings = getRegionalSettings(toLocale);
  
  // Convert score to percentage based on source system
  const percentage = (score / fromSettings.gradingSystem.maxScore) * 100;
  
  // Find equivalent grade in target system
  const targetGrade = toSettings.gradingSystem.scale.find(
    grade => percentage >= grade.minScore && percentage <= grade.maxScore
  );
  
  return targetGrade?.grade || 'N/A';
}

export function isWorkingDay(locale: Locale, date: Date): boolean {
  const settings = getRegionalSettings(locale);
  const dayOfWeek = date.getDay();
  return settings.workingDays.includes(dayOfWeek);
}

export function getHolidays(locale: Locale, year: number): Array<{ name: string; date: Date; type: string }> {
  const settings = getRegionalSettings(locale);
  
  return settings.holidays.map(holiday => ({
    name: holiday.name,
    date: new Date(year, parseInt(holiday.date.split('-')[0]) - 1, parseInt(holiday.date.split('-')[1])),
    type: holiday.type
  }));
}

export function formatGradeDisplay(score: number, locale: Locale): string {
  const settings = getRegionalSettings(locale);
  const grade = settings.gradingSystem.scale.find(
    g => score >= g.minScore && score <= g.maxScore
  );
  
  if (!grade) return 'N/A';
  
  switch (settings.gradingSystem.type) {
    case 'letter':
      return `${grade.grade} (${score}%)`;
    case 'numeric':
      return `${grade.grade}/10 (${score}%)`;
    case 'percentage':
      return `${score}% (${grade.grade})`;
    case 'points':
      return `${score}/${settings.gradingSystem.maxScore} (${grade.grade})`;
    default:
      return `${score}%`;
  }
}