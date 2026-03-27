import { type Locale, localeConfig } from '../../i18n';

// Regional date and time formatting
export const dateTimeFormats: Record<Locale, Intl.DateTimeFormatOptions> = {
  en: { dateStyle: 'medium', timeStyle: 'short' },
  es: { dateStyle: 'medium', timeStyle: 'short' },
  fr: { dateStyle: 'medium', timeStyle: 'short' },
  de: { dateStyle: 'medium', timeStyle: 'short' },
  zh: { dateStyle: 'medium', timeStyle: 'short' },
  ar: { dateStyle: 'medium', timeStyle: 'short' },
  ja: { dateStyle: 'medium', timeStyle: 'short' },
  ko: { dateStyle: 'medium', timeStyle: 'short' },
  pt: { dateStyle: 'medium', timeStyle: 'short' },
  ru: { dateStyle: 'medium', timeStyle: 'short' },
};

// Regional number formatting
export const numberFormats: Record<Locale, Intl.NumberFormatOptions> = {
  en: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  es: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  fr: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  de: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  zh: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  ar: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  ja: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  ko: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  pt: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  ru: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
};

// Currency formatting by region
export const currencyFormats: Record<Locale, { currency: string; options: Intl.NumberFormatOptions }> = {
  en: { currency: 'USD', options: { style: 'currency', currency: 'USD' } },
  es: { currency: 'EUR', options: { style: 'currency', currency: 'EUR' } },
  fr: { currency: 'EUR', options: { style: 'currency', currency: 'EUR' } },
  de: { currency: 'EUR', options: { style: 'currency', currency: 'EUR' } },
  zh: { currency: 'CNY', options: { style: 'currency', currency: 'CNY' } },
  ar: { currency: 'SAR', options: { style: 'currency', currency: 'SAR' } },
  ja: { currency: 'JPY', options: { style: 'currency', currency: 'JPY' } },
  ko: { currency: 'KRW', options: { style: 'currency', currency: 'KRW' } },
  pt: { currency: 'BRL', options: { style: 'currency', currency: 'BRL' } },
  ru: { currency: 'RUB', options: { style: 'currency', currency: 'RUB' } },
};

// Academic calendar variations by region
export const academicCalendars: Record<Locale, {
  yearStart: number; // Month (0-11)
  yearEnd: number;
  semesters: Array<{ name: string; start: number; end: number }>;
  holidays: Array<{ name: string; date: string }>;
}> = {
  en: {
    yearStart: 8, // September
    yearEnd: 5,   // June
    semesters: [
      { name: 'Fall', start: 8, end: 11 },
      { name: 'Spring', start: 0, end: 4 }
    ],
    holidays: [
      { name: 'Labor Day', date: '09-01' },
      { name: 'Thanksgiving', date: '11-24' },
      { name: 'Christmas', date: '12-25' }
    ]
  },
  es: {
    yearStart: 8,
    yearEnd: 5,
    semesters: [
      { name: 'Otoño', start: 8, end: 11 },
      { name: 'Primavera', start: 0, end: 4 }
    ],
    holidays: [
      { name: 'Día del Trabajo', date: '05-01' },
      { name: 'Navidad', date: '12-25' }
    ]
  },
  fr: {
    yearStart: 8,
    yearEnd: 5,
    semesters: [
      { name: 'Automne', start: 8, end: 11 },
      { name: 'Printemps', start: 0, end: 4 }
    ],
    holidays: [
      { name: 'Fête du Travail', date: '05-01' },
      { name: 'Noël', date: '12-25' }
    ]
  },
  de: {
    yearStart: 8,
    yearEnd: 5,
    semesters: [
      { name: 'Herbst', start: 8, end: 11 },
      { name: 'Frühling', start: 0, end: 4 }
    ],
    holidays: [
      { name: 'Tag der Arbeit', date: '05-01' },
      { name: 'Weihnachten', date: '12-25' }
    ]
  },
  zh: {
    yearStart: 8,
    yearEnd: 5,
    semesters: [
      { name: '秋季', start: 8, end: 11 },
      { name: '春季', start: 0, end: 4 }
    ],
    holidays: [
      { name: '劳动节', date: '05-01' },
      { name: '圣诞节', date: '12-25' }
    ]
  },
  ar: {
    yearStart: 8,
    yearEnd: 5,
    semesters: [
      { name: 'الخريف', start: 8, end: 11 },
      { name: 'الربيع', start: 0, end: 4 }
    ],
    holidays: [
      { name: 'عيد العمال', date: '05-01' },
      { name: 'عيد الميلاد', date: '12-25' }
    ]
  },
  ja: {
    yearStart: 3, // April
    yearEnd: 2,   // March
    semesters: [
      { name: '前期', start: 3, end: 8 },
      { name: '後期', start: 9, end: 2 }
    ],
    holidays: [
      { name: '労働の日', date: '05-01' },
      { name: 'クリスマス', date: '12-25' }
    ]
  },
  ko: {
    yearStart: 2, // March
    yearEnd: 1,   // February
    semesters: [
      { name: '1학기', start: 2, end: 6 },
      { name: '2학기', start: 8, end: 1 }
    ],
    holidays: [
      { name: '근로자의 날', date: '05-01' },
      { name: '크리스마스', date: '12-25' }
    ]
  },
  pt: {
    yearStart: 1, // February
    yearEnd: 11,  // December
    semesters: [
      { name: 'Primeiro', start: 1, end: 6 },
      { name: 'Segundo', start: 7, end: 11 }
    ],
    holidays: [
      { name: 'Dia do Trabalho', date: '05-01' },
      { name: 'Natal', date: '12-25' }
    ]
  },
  ru: {
    yearStart: 8,
    yearEnd: 5,
    semesters: [
      { name: 'Осень', start: 8, end: 11 },
      { name: 'Весна', start: 0, end: 4 }
    ],
    holidays: [
      { name: 'День труда', date: '05-01' },
      { name: 'Рождество', date: '12-25' }
    ]
  }
};

// Grading systems by region
export const gradingSystems: Record<Locale, {
  type: 'letter' | 'numeric' | 'percentage';
  scale: Array<{ grade: string; min: number; max: number; description: string }>;
}> = {
  en: {
    type: 'letter',
    scale: [
      { grade: 'A+', min: 97, max: 100, description: 'Excellent' },
      { grade: 'A', min: 93, max: 96, description: 'Excellent' },
      { grade: 'A-', min: 90, max: 92, description: 'Very Good' },
      { grade: 'B+', min: 87, max: 89, description: 'Good' },
      { grade: 'B', min: 83, max: 86, description: 'Good' },
      { grade: 'B-', min: 80, max: 82, description: 'Satisfactory' },
      { grade: 'C+', min: 77, max: 79, description: 'Satisfactory' },
      { grade: 'C', min: 73, max: 76, description: 'Acceptable' },
      { grade: 'C-', min: 70, max: 72, description: 'Acceptable' },
      { grade: 'D', min: 60, max: 69, description: 'Poor' },
      { grade: 'F', min: 0, max: 59, description: 'Fail' }
    ]
  },
  es: {
    type: 'numeric',
    scale: [
      { grade: '10', min: 90, max: 100, description: 'Sobresaliente' },
      { grade: '9', min: 80, max: 89, description: 'Notable' },
      { grade: '8', min: 70, max: 79, description: 'Notable' },
      { grade: '7', min: 60, max: 69, description: 'Bien' },
      { grade: '6', min: 50, max: 59, description: 'Suficiente' },
      { grade: '5', min: 0, max: 49, description: 'Insuficiente' }
    ]
  },
  fr: {
    type: 'numeric',
    scale: [
      { grade: '20', min: 95, max: 100, description: 'Excellent' },
      { grade: '18-19', min: 85, max: 94, description: 'Très bien' },
      { grade: '16-17', min: 75, max: 84, description: 'Bien' },
      { grade: '14-15', min: 65, max: 74, description: 'Assez bien' },
      { grade: '12-13', min: 55, max: 64, description: 'Passable' },
      { grade: '10-11', min: 50, max: 54, description: 'Passable' },
      { grade: '<10', min: 0, max: 49, description: 'Insuffisant' }
    ]
  },
  de: {
    type: 'numeric',
    scale: [
      { grade: '1.0', min: 95, max: 100, description: 'Sehr gut' },
      { grade: '1.3', min: 90, max: 94, description: 'Sehr gut' },
      { grade: '1.7', min: 85, max: 89, description: 'Gut' },
      { grade: '2.0', min: 80, max: 84, description: 'Gut' },
      { grade: '2.3', min: 75, max: 79, description: 'Gut' },
      { grade: '2.7', min: 70, max: 74, description: 'Befriedigend' },
      { grade: '3.0', min: 65, max: 69, description: 'Befriedigend' },
      { grade: '3.3', min: 60, max: 64, description: 'Befriedigend' },
      { grade: '3.7', min: 55, max: 59, description: 'Ausreichend' },
      { grade: '4.0', min: 50, max: 54, description: 'Ausreichend' },
      { grade: '5.0', min: 0, max: 49, description: 'Nicht bestanden' }
    ]
  },
  zh: {
    type: 'percentage',
    scale: [
      { grade: '优秀', min: 90, max: 100, description: '优秀' },
      { grade: '良好', min: 80, max: 89, description: '良好' },
      { grade: '中等', min: 70, max: 79, description: '中等' },
      { grade: '及格', min: 60, max: 69, description: '及格' },
      { grade: '不及格', min: 0, max: 59, description: '不及格' }
    ]
  },
  ar: {
    type: 'letter',
    scale: [
      { grade: 'أ+', min: 95, max: 100, description: 'ممتاز' },
      { grade: 'أ', min: 90, max: 94, description: 'ممتاز' },
      { grade: 'ب+', min: 85, max: 89, description: 'جيد جداً' },
      { grade: 'ب', min: 80, max: 84, description: 'جيد' },
      { grade: 'ج+', min: 75, max: 79, description: 'مقبول' },
      { grade: 'ج', min: 70, max: 74, description: 'مقبول' },
      { grade: 'د', min: 60, max: 69, description: 'ضعيف' },
      { grade: 'ف', min: 0, max: 59, description: 'راسب' }
    ]
  },
  ja: {
    type: 'letter',
    scale: [
      { grade: 'S', min: 90, max: 100, description: '秀' },
      { grade: 'A', min: 80, max: 89, description: '優' },
      { grade: 'B', min: 70, max: 79, description: '良' },
      { grade: 'C', min: 60, max: 69, description: '可' },
      { grade: 'F', min: 0, max: 59, description: '不可' }
    ]
  },
  ko: {
    type: 'letter',
    scale: [
      { grade: 'A+', min: 95, max: 100, description: '매우 우수' },
      { grade: 'A', min: 90, max: 94, description: '우수' },
      { grade: 'B+', min: 85, max: 89, description: '양호' },
      { grade: 'B', min: 80, max: 84, description: '양호' },
      { grade: 'C+', min: 75, max: 79, description: '보통' },
      { grade: 'C', min: 70, max: 74, description: '보통' },
      { grade: 'D', min: 60, max: 69, description: '미흡' },
      { grade: 'F', min: 0, max: 59, description: '불합격' }
    ]
  },
  pt: {
    type: 'numeric',
    scale: [
      { grade: '10', min: 90, max: 100, description: 'Excelente' },
      { grade: '9', min: 80, max: 89, description: 'Muito Bom' },
      { grade: '8', min: 70, max: 79, description: 'Bom' },
      { grade: '7', min: 60, max: 69, description: 'Satisfatório' },
      { grade: '6', min: 50, max: 59, description: 'Suficiente' },
      { grade: '<6', min: 0, max: 49, description: 'Insuficiente' }
    ]
  },
  ru: {
    type: 'numeric',
    scale: [
      { grade: '5', min: 85, max: 100, description: 'Отлично' },
      { grade: '4', min: 70, max: 84, description: 'Хорошо' },
      { grade: '3', min: 55, max: 69, description: 'Удовлетворительно' },
      { grade: '2', min: 0, max: 54, description: 'Неудовлетворительно' }
    ]
  }
};

// Format date according to locale
export function formatDate(date: Date, locale: Locale, options?: Intl.DateTimeFormatOptions): string {
  const formatOptions = options || dateTimeFormats[locale];
  return new Intl.DateTimeFormat(locale, formatOptions).format(date);
}

// Format number according to locale
export function formatNumber(number: number, locale: Locale, options?: Intl.NumberFormatOptions): string {
  const formatOptions = options || numberFormats[locale];
  return new Intl.NumberFormat(locale, formatOptions).format(number);
}

// Format currency according to locale
export function formatCurrency(amount: number, locale: Locale, currency?: string): string {
  const currencyConfig = currencyFormats[locale];
  const formatOptions = currency 
    ? { ...currencyConfig.options, currency }
    : currencyConfig.options;
  
  return new Intl.NumberFormat(locale, formatOptions).format(amount);
}

// Get RTL direction for locale
export function isRTL(locale: Locale): boolean {
  return localeConfig[locale].dir === 'rtl';
}

// Get academic year for locale
export function getAcademicYear(locale: Locale, date: Date = new Date()): string {
  const calendar = academicCalendars[locale];
  const currentMonth = date.getMonth();
  const currentYear = date.getFullYear();
  
  if (currentMonth >= calendar.yearStart) {
    return `${currentYear}-${currentYear + 1}`;
  } else {
    return `${currentYear - 1}-${currentYear}`;
  }
}

// Convert grade to locale-specific format
export function convertGrade(score: number, locale: Locale): { grade: string; description: string } {
  const gradingSystem = gradingSystems[locale];
  const gradeInfo = gradingSystem.scale.find(g => score >= g.min && score <= g.max);
  
  return gradeInfo || { grade: 'N/A', description: 'Not Available' };
}