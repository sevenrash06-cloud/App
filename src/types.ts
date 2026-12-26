export type TabId = 'home' | 'stats' | 'credit';

export type CreditType = 'to_me' | 'i_owe';

export type CategoryName =
  | 'ماكلة'
  | 'قهوة'
  | 'طرونسبور'
  | 'التقدية'
  | 'تعبئة'
  | 'فواتير'
  | 'حوايج'
  | 'أخرى';

export interface CategoryMeta {
  name: CategoryName;
  icon: string;
  color: string;
  softBg: string;
  textClass: string;
}

export interface Expense {
  id: number | string;
  docId?: string;
  amount: number;
  icon: string;
  category: string;
  note: string;
  date?: string; // YYYY-MM-DD
  clientOrder?: number;
}

export interface CreditEntry {
  id: number | string;
  docId?: string;
  type: CreditType;
  name: string;
  amount: number;
  note?: string;
  date?: string; // YYYY-MM-DD
  clientOrder?: number;
}

export interface BudgetStatus {
  tone: 'neutral' | 'safe' | 'warn' | 'danger';
  label: string;
  message: string;
  barColor: string;
  textColor: string;
  surfaceClass: string;
  borderClass: string;
}

export const STORAGE_KEYS = {
  budget: 'floussi_budget',
  expenses: 'floussi_expenses',
  credits: 'floussi_credits',
} as const;

export const FIELD_LIMITS = {
  maxAmount: 100000000,
  maxIconLen: 16,
  maxCategoryLen: 32,
  maxNoteLen: 80,
  maxNameLen: 60,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const CATEGORIES: CategoryMeta[] = [
  {
    name: 'ماكلة',
    icon: '🍔',
    color: '#0f766e',
    softBg: 'bg-teal-50 dark:bg-teal-950/60',
    textClass: 'text-teal-700 dark:text-teal-300',
  },
  {
    name: 'قهوة',
    icon: '☕',
    color: '#b45309',
    softBg: 'bg-amber-50 dark:bg-amber-950/60',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    name: 'طرونسبور',
    icon: '🚕',
    color: '#0369a1',
    softBg: 'bg-sky-50 dark:bg-sky-950/60',
    textClass: 'text-sky-700 dark:text-sky-300',
  },
  {
    name: 'التقدية',
    icon: '🛒',
    color: '#15803d',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    name: 'تعبئة',
    icon: '📱',
    color: '#4338ca',
    softBg: 'bg-indigo-50 dark:bg-indigo-950/60',
    textClass: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    name: 'فواتير',
    icon: '📄',
    color: '#475569',
    softBg: 'bg-slate-100 dark:bg-slate-800',
    textClass: 'text-slate-700 dark:text-slate-300',
  },
  {
    name: 'حوايج',
    icon: '👕',
    color: '#be185d',
    softBg: 'bg-pink-50 dark:bg-pink-950/60',
    textClass: 'text-pink-700 dark:text-pink-300',
  },
  {
    name: 'أخرى',
    icon: '🎲',
    color: '#64748b',
    softBg: 'bg-slate-100 dark:bg-slate-800',
    textClass: 'text-slate-600 dark:text-slate-300',
  },
];

export const CATEGORY_MAP: Record<string, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.name] = item;
    return acc;
  },
  {} as Record<string, CategoryMeta>,
);

export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORY_MAP[category] ?? CATEGORIES[CATEGORIES.length - 1];
}

export function formatMAD(value: number): string {
  const rounded = Number.isInteger(value) ? value : Math.round(value * 100) / 100;
  return `${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(rounded)} درهم`;
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeDateISO(value?: string): string {
  if (value && FIELD_LIMITS.datePattern.test(value)) return value;
  return getTodayISO();
}

export function formatDateShort(iso?: string): string {
  if (!iso) return 'اليوم';
  const today = getTodayISO();
  if (iso === today) return 'اليوم';
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
    yesterday.getDate(),
  ).padStart(2, '0')}`;
  if (iso === yIso) return 'البارح';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function getDaysRemainingInMonth(): number {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(1, lastDay - now.getDate() + 1);
}

export function getCurrentMonthLabel(): string {
  const months = [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'ماي',
    'يونيو',
    'يوليوز',
    'غشت',
    'شتنبر',
    'أكتوبر',
    'نونبر',
    'دجنبر',
  ];
  const now = new Date();
  return `${months[now.getMonth()]} ${now.getFullYear()}`;
}

export function getBudgetStatus(budget: number, spent: number): BudgetStatus {
  const remaining = budget - spent;
  const pct = budget > 0 ? (spent / budget) * 100 : 0;

  if (budget <= 0) {
    return {
      tone: 'neutral',
      label: 'بلا ميزانية',
      message: 'كتب الميزانية الفوق وبرك على حفظ باش نبداو الحساب',
      barColor: '#94a3b8',
      textColor: 'text-slate-700 dark:text-slate-300',
      surfaceClass: 'bg-slate-50 dark:bg-slate-800/70',
      borderClass: 'border-slate-200 dark:border-slate-700',
    };
  }
  if (remaining < 0) {
    return {
      tone: 'danger',
      label: 'تجاوزتي الميزانية',
      message: 'سالات الحفلة! راك دخلتي فالكريدي دابا!',
      barColor: '#dc2626',
      textColor: 'text-red-700 dark:text-red-300',
      surfaceClass: 'bg-red-50 dark:bg-red-950/40',
      borderClass: 'border-red-200 dark:border-red-900/70',
    };
  }
  if (pct >= 80) {
    return {
      tone: 'danger',
      label: 'منطقة الخطر',
      message: 'عنداك! الصالير كيبكي، نقص من القهاوي!',
      barColor: '#dc2626',
      textColor: 'text-red-700 dark:text-red-300',
      surfaceClass: 'bg-red-50 dark:bg-red-950/40',
      borderClass: 'border-red-200 dark:border-red-900/70',
    };
  }
  if (pct >= 50) {
    return {
      tone: 'warn',
      label: 'رد البال',
      message: 'وصلتي للنص، رد البال شوية لمصروفك!',
      barColor: '#d97706',
      textColor: 'text-amber-800 dark:text-amber-300',
      surfaceClass: 'bg-amber-50 dark:bg-amber-950/40',
      borderClass: 'border-amber-200 dark:border-amber-900/70',
    };
  }
  return {
    tone: 'safe',
    label: 'الأمور مزيانة',
    message: 'الأمور مزيانة، باقي الخير تبارك الله!',
    barColor: '#059669',
    textColor: 'text-emerald-800 dark:text-emerald-300',
    surfaceClass: 'bg-emerald-50 dark:bg-emerald-950/40',
    borderClass: 'border-emerald-200 dark:border-emerald-900/70',
  };
}
