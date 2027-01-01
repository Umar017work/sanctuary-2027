import type { AppData, Milestone, MilestoneMetricLink } from '../types/diary';

export interface LiveMetrics {
  activeFundedCapitalUsd: number;
  totalEvaluationCapitalUsd: number;
  fundedAccountsCount: number;
  totalPayoutsUsd: number;
  payoutsFromAccountsUsd: number;
  payoutsFromTransactionsUsd: number;
  emergencyFundUsd: number;
  emergencyTargetUsd: number;
  emergencyPct: number;
  emergencyUnlocked: boolean;
  investmentsUsd: number;
  goldUsd: number;
  booksCompleted: number;
  booksReading: number;
  totalPagesRead: number;
  avgExecutionScore: number | null;
  ruleAdherencePct: number;
  netTradePnlUsd: number;
  emotionalAlertCount: number;
  tradeWinRatePct: number;
  totalTrades: number;
}

export const METRIC_LINK_OPTIONS: {
  value: MilestoneMetricLink;
  label: string;
  shortSource: string;
  route: string;
  defaultUnit: string;
}[] = [
  { value: 'manual', label: 'Manual slider', shortSource: 'Manual', route: '', defaultUnit: 'pts' },
  { value: 'funded_capital', label: 'Active Funded Capital ($)', shortSource: 'Trading', route: '/trading', defaultUnit: 'USD' },
  { value: 'total_payouts', label: 'Total Trading Payouts ($)', shortSource: 'Trading & Money', route: '/trading', defaultUnit: 'USD' },
  { value: 'emergency_fund', label: 'Emergency Reserve ($)', shortSource: 'Money', route: '/finance', defaultUnit: 'USD' },
  { value: 'investments', label: 'Long-Term Investments ($)', shortSource: 'Money', route: '/finance', defaultUnit: 'USD' },
  { value: 'gold_reserve', label: 'Gold Reserve ($)', shortSource: 'Money', route: '/finance', defaultUnit: 'USD' },
  { value: 'books_completed', label: 'Completed Books', shortSource: 'Reading', route: '/reading', defaultUnit: 'books' },
  { value: 'habit_streak', label: 'Current Habit Streak (days)', shortSource: 'Today', route: '/', defaultUnit: 'days' },
];

/**
 * Single source of truth for cross-tab metrics across the entire app.
 * Prevents double-counting payouts logged in both Trading and Money.
 */
export function computeLiveMetrics(data: AppData): LiveMetrics {
  const activeFundedCapitalUsd = data.fundedAccounts
    .filter((a) => a.status === 'Funded' || a.status === 'Scaling')
    .reduce((sum, a) => sum + (a.sizeUsd || 0), 0);

  const totalEvaluationCapitalUsd = data.fundedAccounts
    .filter((a) => a.status === 'Evaluation')
    .reduce((sum, a) => sum + (a.sizeUsd || 0), 0);

  const fundedAccountsCount = data.fundedAccounts.filter(
    (a) => a.status === 'Funded' || a.status === 'Scaling'
  ).length;

  // Smart payout deduplication:
  // For each account, take max(account.totalPayoutsUsd, linked payout tx sum).
  // Then add any unlinked payout transactions logged directly in Money.
  const payoutsByAcctTx = new Map<string, number>();
  let unlinkedPayoutTx = 0;
  let payoutsFromTransactionsUsd = 0;

  for (const tx of data.transactions) {
    if (tx.type !== 'payout') continue;
    payoutsFromTransactionsUsd += tx.amountUsd || 0;
    if (tx.accountId) {
      payoutsByAcctTx.set(tx.accountId, (payoutsByAcctTx.get(tx.accountId) || 0) + (tx.amountUsd || 0));
    } else {
      unlinkedPayoutTx += tx.amountUsd || 0;
    }
  }

  let payoutsFromAccountsUsd = 0;
  let totalPayoutsUsd = unlinkedPayoutTx;
  const knownAccountIds = new Set(data.fundedAccounts.map((a) => a.id));

  for (const acct of data.fundedAccounts) {
    payoutsFromAccountsUsd += acct.totalPayoutsUsd || 0;
    const txSum = payoutsByAcctTx.get(acct.id) || 0;
    totalPayoutsUsd += Math.max(acct.totalPayoutsUsd || 0, txSum);
  }
  // Keep payouts linked to deleted accounts so money history never disappears
  for (const [acctId, txSum] of payoutsByAcctTx.entries()) {
    if (!knownAccountIds.has(acctId)) {
      totalPayoutsUsd += txSum;
    }
  }

  const savingsDeposits = data.transactions
    .filter((t) => t.type === 'savings')
    .reduce((sum, t) => sum + (t.amountUsd || 0), 0);
  const emergencyFundUsd = (data.financeSettings.startingEmergencyFundUsd || 0) + savingsDeposits;
  const emergencyTargetUsd = data.financeSettings.emergencyFundTargetUsd || 0;
  const emergencyPct =
    emergencyTargetUsd > 0 ? Math.min(100, Math.round((emergencyFundUsd / emergencyTargetUsd) * 100)) : 0;
  const emergencyUnlocked = emergencyTargetUsd > 0 && emergencyFundUsd >= emergencyTargetUsd;

  const investTx = data.transactions
    .filter((t) => t.type === 'investment')
    .reduce((sum, t) => sum + (t.amountUsd || 0), 0);
  const investmentsUsd = (data.financeSettings.investmentBalanceUsd || 0) + investTx;
  const goldUsd = data.financeSettings.goldBalanceUsd || 0;

  const booksCompleted = data.books.filter((b) => b.status === 'Completed').length;
  const booksReading = data.books.filter((b) => b.status === 'Reading').length;
  const totalPagesRead = data.books.reduce((sum, b) => sum + (b.pagesRead || 0), 0);

  const totalTrades = data.trades.length;
  const avgExecutionScore =
    totalTrades > 0
      ? Number(
          (data.trades.reduce((s, t) => s + t.executionScore, 0) / totalTrades).toFixed(1)
        )
      : null;
  const perfectRules = data.trades.filter(
    (t) => t.followedPlan && t.properStopLoss && t.respectedMaxRisk && t.noChasing
  ).length;
  const ruleAdherencePct = totalTrades > 0 ? Math.round((perfectRules / totalTrades) * 100) : 0;
  const netTradePnlUsd = data.trades.reduce((s, t) => s + (t.pnlUsd || 0), 0);
  const wins = data.trades.filter((t) => t.pnlUsd > 0).length;
  const tradeWinRatePct = totalTrades > 0 ? Math.round((wins / totalTrades) * 100) : 0;
  const emotionalAlertCount = data.trades.filter(
    (t) => t.emotions.includes('FOMO') || t.emotions.includes('Revenge')
  ).length;

  return {
    activeFundedCapitalUsd,
    totalEvaluationCapitalUsd,
    fundedAccountsCount,
    totalPayoutsUsd,
    payoutsFromAccountsUsd,
    payoutsFromTransactionsUsd,
    emergencyFundUsd,
    emergencyTargetUsd,
    emergencyPct,
    emergencyUnlocked,
    investmentsUsd,
    goldUsd,
    booksCompleted,
    booksReading,
    totalPagesRead,
    avgExecutionScore,
    ruleAdherencePct,
    netTradePnlUsd,
    emotionalAlertCount,
    tradeWinRatePct,
    totalTrades,
  };
}

/**
 * Infers live link for legacy milestones (created before linkedMetric existed).
 */
export function resolveMilestoneLink(m: Milestone): MilestoneMetricLink {
  if (m.linkedMetric) return m.linkedMetric;
  if (m.id === 'ms-funded') return 'funded_capital';
  if (m.id === 'ms-payout') return 'total_payouts';
  if (m.id === 'ms-efund') return 'emergency_fund';
  if (m.id === 'ms-books') return 'books_completed';
  return 'manual';
}

export function getResolvedMilestoneValues(
  m: Milestone,
  data: AppData,
  metrics: LiveMetrics,
  currentStreak: number
): {
  link: MilestoneMetricLink;
  currentValue: number;
  targetValue: number;
  percent: number;
  completed: boolean;
  isLive: boolean;
} {
  const link = resolveMilestoneLink(m);
  let currentValue = m.currentValue;
  let targetValue = m.targetValue;

  switch (link) {
    case 'funded_capital':
      currentValue = metrics.activeFundedCapitalUsd;
      targetValue = data.tradingSettings.fundedCapitalTargetUsd || m.targetValue;
      break;
    case 'total_payouts':
      currentValue = metrics.totalPayoutsUsd;
      targetValue = data.tradingSettings.annualPayoutTargetUsd || m.targetValue;
      break;
    case 'emergency_fund':
      currentValue = metrics.emergencyFundUsd;
      targetValue = data.financeSettings.emergencyFundTargetUsd || m.targetValue;
      break;
    case 'investments':
      currentValue = metrics.investmentsUsd;
      targetValue = data.financeSettings.longTermInvestTargetUsd || m.targetValue;
      break;
    case 'gold_reserve':
      currentValue = metrics.goldUsd;
      targetValue = data.financeSettings.goldFundTargetUsd || m.targetValue;
      break;
    case 'books_completed':
      currentValue = metrics.booksCompleted;
      targetValue = data.profile.yearlyBooksTarget || m.targetValue;
      break;
    case 'habit_streak':
      currentValue = currentStreak;
      break;
    case 'manual':
    default:
      break;
  }

  const percent =
    targetValue > 0 ? Math.min(100, Math.round((currentValue / targetValue) * 100)) : 0;
  return {
    link,
    currentValue,
    targetValue,
    percent,
    completed: targetValue > 0 && currentValue >= targetValue,
    isLive: link !== 'manual',
  };
}
