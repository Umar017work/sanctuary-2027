export type SecondaryCurrency = 'NONE' | 'INR' | 'PKR';

export type HabitType = 'boolean' | 'number';

export type PillarIconName =
  | 'moon'
  | 'heart'
  | 'trending'
  | 'book'
  | 'wallet'
  | 'target'
  | 'flame'
  | 'compass'
  | 'sparkles'
  | 'shield';

export interface StageDefinition {
  id: string;
  label: string;
  shortLabel: string;
  months: string; // e.g., "Jan", "Feb–Mar"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  focus: string;
}

export interface Pillar {
  id: string;
  name: string;
  description: string;
  color: string; // hex
  icon: PillarIconName;
  enabled: boolean;
}

export interface HabitStageTarget {
  stageId: string;
  target: number; // for boolean habits, 1 = done; for numeric, count/minutes/pages
  note?: string;
}

export interface Habit {
  id: string;
  pillarId: string;
  name: string;
  type: HabitType;
  unit: string; // e.g. "prayers", "min", "pages", "hrs", "done"
  weeklyFrequency: number; // 1–7 days per week
  startingTarget: number;
  minimumCommitment: string; // what counts on a hard / bad day
  measureOfSuccess: string;
  stageTargets: HabitStageTarget[];
  active: boolean;
}

export interface ScheduleBlock {
  id: string;
  startTime: string; // "05:30"
  endTime: string; // "06:15"
  title: string;
  pillarId?: string;
  note?: string;
}

export type MilestoneMetricLink =
  | 'manual'
  | 'funded_capital'
  | 'total_payouts'
  | 'emergency_fund'
  | 'investments'
  | 'gold_reserve'
  | 'books_completed'
  | 'habit_streak';

export interface Milestone {
  id: string;
  pillarId: string;
  title: string;
  currentValue: number;
  targetValue: number;
  unit: string; // "$", "books", "days", etc.
  deadline: string; // YYYY-MM-DD
  completed: boolean;
  notes?: string;
  linkedMetric?: MilestoneMetricLink;
}

export interface DailyHabitEntry {
  done: boolean;
  value?: number;
  minMode?: boolean;
}

export interface CheckInResponse {
  answer: 'yes' | 'no' | 'snooze';
  answeredAt: string;
  note?: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  habits: Record<string, DailyHabitEntry>;
  scheduleDone: Record<string, boolean>;
  checkInResponses?: Record<string, CheckInResponse>;
  mood: number; // 1–5
  energy: number; // 1–5
  focus: number; // 1–5
  badDayMode: boolean;
  wakeTime?: string;
  sleepTime?: string;
  phoneHours?: number;
  morningIntention?: string;
  eveningReflection?: string;
  lessonLearned?: string;
  tomorrowPriority?: string;
  journalEntry?: string;
  updatedAt: string;
}

export interface FundedAccount {
  id: string;
  firm: string;
  label: string;
  sizeUsd: number;
  status: 'Evaluation' | 'Funded' | 'Scaling' | 'Paused' | 'Breached';
  currentBalanceUsd: number;
  totalPayoutsUsd: number;
  notes?: string;
}

export type TradeEmotion =
  | 'Calm'
  | 'Patient'
  | 'Disciplined'
  | 'FOMO'
  | 'Revenge'
  | 'Hesitant'
  | 'Overconfident'
  | 'Tired';

export interface TradeLog {
  id: string;
  date: string; // YYYY-MM-DD
  accountId?: string;
  symbol: string;
  direction: 'Long' | 'Short';
  session: 'Asian' | 'London' | 'New York' | 'Overlap';
  setup: string;
  riskPercent: number;
  plannedR: number;
  actualR: number;
  pnlUsd: number;
  executionScore: number; // 1–10
  emotions: TradeEmotion[];
  followedPlan: boolean;
  properStopLoss: boolean;
  respectedMaxRisk: boolean;
  noChasing: boolean;
  notes: string;
}

export interface TradingSettings {
  fundedCapitalTargetUsd: number;
  annualPayoutTargetUsd: number;
  maxDailyLossPercent: number;
  maxRiskPerTradePercent: number;
  maxTradesPerDay: number;
  rules: string[];
}

export type TransactionType =
  | 'payout'
  | 'income'
  | 'essential'
  | 'impulse'
  | 'savings'
  | 'investment'
  | 'charity';

export interface FinancialTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  amountUsd: number;
  description: string;
  note?: string;
  accountId?: string;
}

export interface AllocationRule {
  id: string;
  label: string;
  percent: number;
  bucket: 'emergency' | 'essential' | 'trading' | 'buffer' | 'investment' | 'gold' | 'charity';
  color: string;
}

export interface FinanceSettings {
  emergencyFundTargetUsd: number;
  startingEmergencyFundUsd: number;
  monthlyEssentialBudgetUsd: number;
  monthlyImpulseLimitUsd: number;
  longTermInvestTargetUsd: number;
  goldFundTargetUsd: number;
  investmentBalanceUsd: number;
  goldBalanceUsd: number;
  antiImpulseRules: string[];
  allocations: AllocationRule[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  status: 'Reading' | 'Completed' | 'Queued';
  pagesRead: number;
  totalPages: number;
  rating?: number; // 1–5
  takeaways: string;
  startedAt?: string;
  finishedAt?: string;
}

export interface WeeklyReview {
  weekStart: string; // YYYY-MM-DD (Monday)
  wins: string;
  friction: string;
  nextWeekFocus: string;
  adjustment: string;
  rating: number; // 1–10
  updatedAt: string;
}

export interface MonthlyReview {
  month: string; // YYYY-MM
  highlights: string;
  misses: string;
  nextMonthPriority: string;
  financialNote: string;
  rating: number; // 1–10
  updatedAt: string;
}

export interface YearEndEvaluation {
  jan1Identity: string;
  dec31Identity: string;
  proudestShift: string;
  hardestLesson: string;
  carryInto2028: string;
  pillarScores: Record<string, number>; // 1–10
  updatedAt: string;
}

export interface UserProfile {
  displayName: string;
  country: 'India' | 'Pakistan' | 'Other';
  secondaryCurrency: SecondaryCurrency;
  usdToInr: number;
  usdToPkr: number;
  yearLabel: string; // "2027"
  northStar: string;
  recoveryProtocol: string[];
  showTradingModule: boolean;
  yearlyBooksTarget: number;
  theme: 'dark' | 'light';
  checkInDelayMinutes?: number; // default 60 min after schedule block ends
  checkInNotifications?: boolean; // quiet by default unless toggled on
}

export interface AppData {
  version: number;
  profile: UserProfile;
  stages: StageDefinition[];
  pillars: Pillar[];
  habits: Habit[];
  schedule: ScheduleBlock[];
  milestones: Milestone[];
  dailyLogs: Record<string, DailyLog>;
  fundedAccounts: FundedAccount[];
  trades: TradeLog[];
  tradingSettings: TradingSettings;
  transactions: FinancialTransaction[];
  financeSettings: FinanceSettings;
  books: Book[];
  weeklyReviews: Record<string, WeeklyReview>;
  monthlyReviews: Record<string, MonthlyReview>;
  yearEndEval: YearEndEvaluation;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  mode: 'local' | 'supabase';
}
