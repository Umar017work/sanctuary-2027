import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Banknote,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { Button, inputClass, labelClass } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { NumberInput } from '../components/ui/NumberInput';
import { CurrencyAmount } from '../components/ui/CurrencyAmount';
import { cn, todayKey, uid } from '../lib/utils';
import type { FundedAccount, TradeEmotion, TradeLog } from '../types/diary';

const EMOTIONS: TradeEmotion[] = [
  'Calm',
  'Patient',
  'Disciplined',
  'FOMO',
  'Revenge',
  'Hesitant',
  'Overconfident',
  'Tired',
];

export const TradingPage: React.FC = () => {
  const { data, metrics, updateData, recordPayout, toast } = useData();
  const [tradeModal, setTradeModal] = useState(false);
  const [acctModal, setAcctModal] = useState(false);
  const [payoutModal, setPayoutModal] = useState(false);
  const [settingsModal, setSettingsModal] = useState(false);
  const [editingAcct, setEditingAcct] = useState<FundedAccount | null>(null);
  const [newRule, setNewRule] = useState('');
  const [payoutForm, setPayoutForm] = useState({
    accountId: '',
    amountUsd: 0,
    date: todayKey(),
    note: '',
    autoAllocateEmergency: true,
  });

  const [tradeForm, setTradeForm] = useState<Omit<TradeLog, 'id'>>({
    date: todayKey(),
    symbol: 'XAUUSD',
    direction: 'Long',
    session: 'London',
    setup: '',
    riskPercent: 0.5,
    plannedR: 2,
    actualR: 0,
    pnlUsd: 0,
    executionScore: 8,
    emotions: ['Calm'],
    followedPlan: true,
    properStopLoss: true,
    respectedMaxRisk: true,
    noChasing: true,
    notes: '',
  });

  const [acctForm, setAcctForm] = useState<Omit<FundedAccount, 'id'>>({
    firm: '',
    label: '',
    sizeUsd: 50000,
    status: 'Funded',
    currentBalanceUsd: 50000,
    totalPayoutsUsd: 0,
    notes: '',
  });

  if (!data || !metrics) return null;

  const totalFunded = metrics.activeFundedCapitalUsd;
  const totalPayouts = metrics.totalPayoutsUsd;
  const capitalPct =
    data.tradingSettings.fundedCapitalTargetUsd > 0
      ? Math.min(100, Math.round((totalFunded / data.tradingSettings.fundedCapitalTargetUsd) * 100))
      : 0;
  const payoutPct =
    data.tradingSettings.annualPayoutTargetUsd > 0
      ? Math.min(100, Math.round((totalPayouts / data.tradingSettings.annualPayoutTargetUsd) * 100))
      : 0;

  const sortedTrades = useMemo(
    () => [...data.trades].sort((a, b) => b.date.localeCompare(a.date)),
    [data.trades]
  );

  const stats = {
    avgExec: metrics.avgExecutionScore ?? 0,
    ruleAdherence: metrics.ruleAdherencePct,
    netPnl: metrics.netTradePnlUsd,
    winRate: metrics.tradeWinRatePct,
    emotionalAlerts: metrics.emotionalAlertCount,
  };

  const openRecordPayout = (accountId = '') => {
    setPayoutForm({
      accountId: accountId || data.fundedAccounts[0]?.id || '',
      amountUsd: 0,
      date: todayKey(),
      note: '',
      autoAllocateEmergency: true,
    });
    setPayoutModal(true);
  };

  const submitPayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (payoutForm.amountUsd <= 0) return;
    recordPayout({
      amountUsd: payoutForm.amountUsd,
      date: payoutForm.date,
      accountId: payoutForm.accountId || undefined,
      note: payoutForm.note,
      autoAllocateEmergency: payoutForm.autoAllocateEmergency,
    });
    setPayoutModal(false);
  };

  const chartData = useMemo(() => {
    let cumulative = 0;
    return [...data.trades]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-20)
      .map((t) => {
        cumulative += t.pnlUsd;
        return {
          label: `${t.date.slice(5)} ${t.symbol}`,
          pnl: t.pnlUsd,
          execution: t.executionScore,
          cumulative,
        };
      });
  }, [data.trades]);

  const toggleEmotion = (em: TradeEmotion) => {
    setTradeForm((f) => ({
      ...f,
      emotions: f.emotions.includes(em)
        ? f.emotions.filter((x) => x !== em)
        : [...f.emotions, em],
    }));
  };

  const saveTrade = (e: React.FormEvent) => {
    e.preventDefault();
    updateData((prev) => ({
      ...prev,
      trades: [{ id: uid('tr'), ...tradeForm }, ...prev.trades],
    }));
    setTradeModal(false);
    toast('Trade logged & scored');
  };

  const openAddAcct = () => {
    setEditingAcct(null);
    setAcctForm({
      firm: '',
      label: '',
      sizeUsd: 50000,
      status: 'Funded',
      currentBalanceUsd: 50000,
      totalPayoutsUsd: 0,
      notes: '',
    });
    setAcctModal(true);
  };

  const openEditAcct = (a: FundedAccount) => {
    setEditingAcct(a);
    setAcctForm({
      firm: a.firm,
      label: a.label,
      sizeUsd: a.sizeUsd,
      status: a.status,
      currentBalanceUsd: a.currentBalanceUsd,
      totalPayoutsUsd: a.totalPayoutsUsd,
      notes: a.notes || '',
    });
    setAcctModal(true);
  };

  const saveAcct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acctForm.firm.trim()) return;
    updateData((prev) => ({
      ...prev,
      fundedAccounts: editingAcct
        ? prev.fundedAccounts.map((a) => (a.id === editingAcct.id ? { ...a, ...acctForm } : a))
        : [...prev.fundedAccounts, { id: uid('acct'), ...acctForm }],
    }));
    setAcctModal(false);
    toast(
      editingAcct
        ? 'Account updated — Roadmap & Dashboard synced!'
        : 'Funded account added — Roadmap achievement bar updated!'
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-4xl text-primary">Trading Accountability</h1>
          <p className="mt-1 text-sm text-secondary">
            Execution quality first. Profits follow discipline. All figures in USD ($).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setSettingsModal(true)}>
            <Pencil className="h-3.5 w-3.5" /> Targets
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openRecordPayout()}>
            <Banknote className="h-3.5 w-3.5 text-emerald-400" /> Record Payout
          </Button>
          <Button size="sm" variant="secondary" onClick={openAddAcct}>
            <Plus className="h-3.5 w-3.5" /> Account
          </Button>
          <Button size="sm" onClick={() => setTradeModal(true)}>
            <Plus className="h-3.5 w-3.5" /> Log Trade
          </Button>
        </div>
      </div>

      {/* Emotional Alert Banner */}
      {stats.emotionalAlerts >= 2 && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <p className="font-semibold text-rose-200">
              Emotional execution flag: {stats.emotionalAlerts} FOMO / Revenge trades logged.
            </p>
            <p className="mt-0.5 text-rose-300/80">
              Pause sizing up until you complete 5 consecutive disciplined sessions scoring ≥ 8/10.
            </p>
          </div>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SpotlightCard className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Funded Capital
          </p>
          <div className="mt-2">
            <CurrencyAmount amountUsd={totalFunded} profile={data.profile} className="text-2xl" />
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-[11px] text-muted">
              <span>Goal ${data.tradingSettings.fundedCapitalTargetUsd.toLocaleString()}</span>
              <span className="font-mono text-amber-400">{capitalPct}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full bg-amber-400" style={{ width: `${capitalPct}%` }} />
            </div>
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-5" glowColor="rgba(16,185,129,0.1)">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Total Payouts
          </p>
          <div className="mt-2">
            <CurrencyAmount amountUsd={totalPayouts} profile={data.profile} className="text-2xl" />
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-[11px] text-muted">
              <span>Goal ${data.tradingSettings.annualPayoutTargetUsd.toLocaleString()}</span>
              <span className="font-mono text-emerald-400">{payoutPct}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full bg-emerald-400" style={{ width: `${payoutPct}%` }} />
            </div>
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Avg Execution Score
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-primary">
            {stats.avgExec}
            <span className="text-sm font-normal text-muted"> / 10</span>
          </p>
          <p className="mt-3 text-[11px] text-muted">
            Rule adherence: <strong className="text-emerald-400">{stats.ruleAdherence}%</strong>
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Journal Net P&L
          </p>
          <p
            className={cn(
              'mt-2 font-mono text-2xl font-bold tabular-nums',
              stats.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            )}
          >
            {stats.netPnl >= 0 ? '+' : '-'}${Math.abs(stats.netPnl).toLocaleString()}
          </p>
          <p className="mt-3 text-[11px] text-muted">
            {data.trades.length} trades · Win rate <strong className="text-primary">{stats.winRate}%</strong>
          </p>
        </SpotlightCard>
      </div>

      {/* Chart + Rules */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SpotlightCard className="p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-primary">Execution Score vs. Trade P&L</h2>
              <p className="text-xs text-muted">
                Spot whether wins came from discipline — not luck or over-risking.
              </p>
            </div>
          </div>
          {chartData.length === 0 ? (
            <div className="flex h-[230px] items-center justify-center rounded-xl border border-dashed border-subtle text-xs text-muted">
              Log your first trade to generate your execution vs. P&L visual.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#848A99' }} hide />
                  <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#848A99' }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 10]} tick={{ fontSize: 10, fill: '#E5BC5E' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#10141C',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#F3F4F6',
                    }}
                  />
                  <Bar yAxisId="left" dataKey="pnl" name="P&L ($)" fill="#10B981" radius={[5, 5, 0, 0]} />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="execution"
                    name="Execution (1-10)"
                    stroke="#E5BC5E"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#E5BC5E' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </SpotlightCard>

        <SpotlightCard className="p-6 lg:col-span-4">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
            <ShieldCheck className="h-4 w-4 text-amber-400" />
            Non-Negotiable Rules
          </h2>
          <p className="mt-1 text-[11px] font-mono text-muted">
            Max Risk: {data.tradingSettings.maxRiskPerTradePercent}% · Daily Loss Cap:{' '}
            {data.tradingSettings.maxDailyLossPercent}% · Max Trades: {data.tradingSettings.maxTradesPerDay}/day
          </p>
          <div className="mt-4 space-y-2">
            {data.tradingSettings.rules.map((r, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-2 rounded-xl border border-subtle bg-surface-muted/40 px-3 py-2 text-xs text-secondary"
              >
                <span>{r}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateData((prev) => ({
                      ...prev,
                      tradingSettings: {
                        ...prev.tradingSettings,
                        rules: prev.tradingSettings.rules.filter((_, i) => i !== idx),
                      },
                    }))
                  }
                  className="text-muted hover:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={newRule}
              onChange={(e) => setNewRule(e.target.value)}
              placeholder="Add trading rule..."
              className={inputClass + ' py-2 text-xs'}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                if (!newRule.trim()) return;
                updateData((prev) => ({
                  ...prev,
                  tradingSettings: {
                    ...prev.tradingSettings,
                    rules: [...prev.tradingSettings.rules, newRule.trim()],
                  },
                }));
                setNewRule('');
              }}
            >
              Add
            </Button>
          </div>
        </SpotlightCard>
      </div>

      {/* Funded Accounts */}
      <SpotlightCard className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-primary">Active Accounts</h2>
          <Button size="sm" variant="secondary" onClick={openAddAcct}>
            <Plus className="h-3.5 w-3.5" /> Add Account
          </Button>
        </div>
        {data.fundedAccounts.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted">
            Add your evaluation or funded accounts to track capital & payouts cleanly.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data.fundedAccounts.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-subtle bg-surface-muted/35 p-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-primary">{a.firm}</p>
                    <p className="text-xs text-muted">{a.label || 'Main account'}</p>
                  </div>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[10px] font-semibold',
                      a.status === 'Funded' || a.status === 'Scaling'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : a.status === 'Breached'
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-amber-400/15 text-amber-400'
                    )}
                  >
                    {a.status}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-subtle pt-3 text-xs">
                  <div>
                    <p className="text-[10px] text-muted">Size</p>
                    <p className="font-mono font-semibold text-primary">${a.sizeUsd.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted">Payouts</p>
                    <p className="font-mono font-semibold text-emerald-400">
                      ${a.totalPayoutsUsd.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-subtle pt-2.5">
                  <button
                    type="button"
                    onClick={() => openRecordPayout(a.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 transition hover:bg-emerald-500/20"
                  >
                    <Banknote className="h-3 w-3" /> + Payout
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditAcct(a)}
                      className="text-xs text-secondary hover:text-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          fundedAccounts: prev.fundedAccounts.filter((x) => x.id !== a.id),
                        }))
                      }
                      className="text-xs text-muted hover:text-rose-400"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </SpotlightCard>

      {/* Recent Trades Table */}
      <SpotlightCard className="overflow-hidden p-6">
        <h2 className="mb-4 inline-flex items-center gap-2 text-base font-semibold text-primary">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          Trade Execution Log
        </h2>
        {sortedTrades.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted">
            No trades logged yet. Focus on documenting emotion & rule adherence on every trade.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-subtle text-[11px] uppercase tracking-wider text-muted">
                  <th className="pb-3 pr-3">Date</th>
                  <th className="pb-3 pr-3">Asset</th>
                  <th className="pb-3 pr-3">Session / Setup</th>
                  <th className="pb-3 pr-3">Emotions</th>
                  <th className="pb-3 pr-3">Exec</th>
                  <th className="pb-3 pr-3 text-right">P&L (USD)</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {sortedTrades.map((t) => (
                  <tr key={t.id} className="hover:bg-surface-muted/30">
                    <td className="py-3 pr-3 font-mono text-secondary">{t.date}</td>
                    <td className="py-3 pr-3">
                      <span className="font-semibold text-primary">{t.symbol}</span>
                      <span
                        className={cn(
                          'ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium',
                          t.direction === 'Long'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        )}
                      >
                        {t.direction}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-secondary">
                      {t.session} {t.setup ? `· ${t.setup}` : ''}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {t.emotions.map((em) => (
                          <span
                            key={em}
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px]',
                              em === 'FOMO' || em === 'Revenge'
                                ? 'bg-rose-500/15 text-rose-400'
                                : 'bg-surface-muted text-secondary'
                            )}
                          >
                            {em}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono font-semibold text-amber-400">
                      {t.executionScore}/10
                    </td>
                    <td
                      className={cn(
                        'py-3 pr-3 text-right font-mono font-semibold',
                        t.pnlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      )}
                    >
                      {t.pnlUsd >= 0 ? '+' : '-'}${Math.abs(t.pnlUsd).toLocaleString()}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            trades: prev.trades.filter((x) => x.id !== t.id),
                          }))
                        }
                        className="text-muted hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SpotlightCard>

      {/* Log Trade Modal */}
      <Modal open={tradeModal} onClose={() => setTradeModal(false)} title="Log Trade" maxWidth="max-w-2xl">
        <form onSubmit={saveTrade} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className={labelClass}>Date</label>
              <input
                type="date"
                value={tradeForm.date}
                onChange={(e) => setTradeForm({ ...tradeForm, date: e.target.value })}
                className={inputClass + ' font-mono text-xs'}
              />
            </div>
            <div>
              <label className={labelClass}>Symbol</label>
              <input
                type="text"
                required
                value={tradeForm.symbol}
                onChange={(e) => setTradeForm({ ...tradeForm, symbol: e.target.value.toUpperCase() })}
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Direction</label>
              <select
                value={tradeForm.direction}
                onChange={(e) =>
                  setTradeForm({ ...tradeForm, direction: e.target.value as 'Long' | 'Short' })
                }
                className={inputClass}
              >
                <option value="Long">Long</option>
                <option value="Short">Short</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Session</label>
              <select
                value={tradeForm.session}
                onChange={(e) =>
                  setTradeForm({
                    ...tradeForm,
                    session: e.target.value as TradeLog['session'],
                  })
                }
                className={inputClass}
              >
                <option value="Asian">Asian</option>
                <option value="London">London</option>
                <option value="New York">New York</option>
                <option value="Overlap">Overlap</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className={labelClass}>Setup</label>
              <input
                type="text"
                placeholder="e.g. Breakout"
                value={tradeForm.setup}
                onChange={(e) => setTradeForm({ ...tradeForm, setup: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Risk %</label>
              <NumberInput
                step="0.1"
                value={tradeForm.riskPercent}
                onChange={(v) => setTradeForm({ ...tradeForm, riskPercent: v })}
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Actual R</label>
              <NumberInput
                step="0.1"
                value={tradeForm.actualR}
                onChange={(v) => setTradeForm({ ...tradeForm, actualR: v })}
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>P&L (USD)</label>
              <NumberInput
                step="1"
                value={tradeForm.pnlUsd}
                onChange={(v) => setTradeForm({ ...tradeForm, pnlUsd: v })}
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between">
              <label className={labelClass}>Execution quality score (process, not profit)</label>
              <span className="font-mono text-xs font-bold text-amber-400">
                {tradeForm.executionScore} / 10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={tradeForm.executionScore}
              onChange={(e) =>
                setTradeForm({ ...tradeForm, executionScore: Number(e.target.value) })
              }
              className="w-full accent-amber-400"
            />
          </div>

          <div>
            <label className={labelClass}>Emotions felt</label>
            <div className="flex flex-wrap gap-2">
              {EMOTIONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => toggleEmotion(em)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-xs font-medium transition',
                    tradeForm.emotions.includes(em)
                      ? em === 'FOMO' || em === 'Revenge'
                        ? 'border-rose-500/40 bg-rose-500/20 text-rose-300'
                        : 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                      : 'border-subtle bg-surface-muted/40 text-secondary'
                  )}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs text-secondary sm:grid-cols-4">
            {[
              { key: 'followedPlan', label: 'Followed plan' },
              { key: 'properStopLoss', label: 'Hard SL placed' },
              { key: 'respectedMaxRisk', label: 'Max risk obeyed' },
              { key: 'noChasing', label: 'No chasing' },
            ].map((chk) => (
              <label key={chk.key} className="flex items-center gap-2 rounded-lg border border-subtle bg-surface-muted/35 p-2.5">
                <input
                  type="checkbox"
                  checked={tradeForm[chk.key as 'followedPlan']}
                  onChange={(e) =>
                    setTradeForm({ ...tradeForm, [chk.key]: e.target.checked })
                  }
                  className="accent-emerald-400"
                />
                {chk.label}
              </label>
            ))}
          </div>

          <div>
            <label className={labelClass}>Lesson / note</label>
            <textarea
              rows={2}
              value={tradeForm.notes}
              onChange={(e) => setTradeForm({ ...tradeForm, notes: e.target.value })}
              className={inputClass + ' resize-none'}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setTradeModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Trade</Button>
          </div>
        </form>
      </Modal>

      {/* Account Modal */}
      <Modal
        open={acctModal}
        onClose={() => setAcctModal(false)}
        title={editingAcct ? 'Edit Account' : 'Add Trading Account'}
      >
        <form onSubmit={saveAcct} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Firm / Broker</label>
              <input
                type="text"
                required
                value={acctForm.firm}
                onChange={(e) => setAcctForm({ ...acctForm, firm: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Label</label>
              <input
                type="text"
                value={acctForm.label}
                onChange={(e) => setAcctForm({ ...acctForm, label: e.target.value })}
                placeholder="Account #1"
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Size (USD)</label>
              <NumberInput
                value={acctForm.sizeUsd}
                onChange={(v) => setAcctForm({ ...acctForm, sizeUsd: v })}
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Payouts (USD)</label>
              <NumberInput
                value={acctForm.totalPayoutsUsd}
                onChange={(v) => setAcctForm({ ...acctForm, totalPayoutsUsd: v })}
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={acctForm.status}
                onChange={(e) =>
                  setAcctForm({
                    ...acctForm,
                    status: e.target.value as FundedAccount['status'],
                  })
                }
                className={inputClass}
              >
                <option value="Evaluation">Evaluation</option>
                <option value="Funded">Funded</option>
                <option value="Scaling">Scaling</option>
                <option value="Paused">Paused</option>
                <option value="Breached">Breached</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setAcctModal(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingAcct ? 'Save Account' : 'Add Account'}</Button>
          </div>
        </form>
      </Modal>

      {/* Record Payout Modal (syncs Trading + Money + Roadmap + Dashboard) */}
      <Modal
        open={payoutModal}
        onClose={() => setPayoutModal(false)}
        title="Record Trading Payout"
        subtitle="Automatically updates Trading, Money, Dashboard & Roadmap Achievements — zero double-counting."
      >
        <form onSubmit={submitPayout} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Payout amount (USD)</label>
              <NumberInput
                required
                min={1}
                placeholder="e.g. 500"
                value={payoutForm.amountUsd}
                onChange={(v) => setPayoutForm((f) => ({ ...f, amountUsd: v }))}
                className={inputClass + ' font-mono text-base font-semibold'}
              />
            </div>
            <div>
              <label className={labelClass}>Date received</label>
              <input
                type="date"
                required
                value={payoutForm.date}
                onChange={(e) => setPayoutForm((f) => ({ ...f, date: e.target.value }))}
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>

          {data.fundedAccounts.length > 0 && (
            <div>
              <label className={labelClass}>Linked account</label>
              <select
                value={payoutForm.accountId}
                onChange={(e) => setPayoutForm((f) => ({ ...f, accountId: e.target.value }))}
                className={inputClass}
              >
                <option value="">General / Unlinked payout</option>
                {data.fundedAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.firm} {a.label ? `(${a.label})` : ''} — ${a.sizeUsd.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className={labelClass}>Optional note</label>
            <input
              type="text"
              placeholder="e.g. Bi-weekly payout #1"
              value={payoutForm.note}
              onChange={(e) => setPayoutForm((f) => ({ ...f, note: e.target.value }))}
              className={inputClass}
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-xs text-secondary">
            <input
              type="checkbox"
              checked={payoutForm.autoAllocateEmergency}
              onChange={(e) =>
                setPayoutForm((f) => ({ ...f, autoAllocateEmergency: e.target.checked }))
              }
              className="mt-0.5 accent-emerald-400"
            />
            <span>
              <strong className="text-emerald-400">Auto-split to Emergency Fund &amp; Giving</strong>
              <br />
              Applies your allocation percentages from <Link to="/finance" className="underline">Money</Link> automatically when saved.
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPayoutModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Record &amp; Sync Payout</Button>
          </div>
        </form>
      </Modal>

      {/* Settings Modal */}
      <Modal
        open={settingsModal}
        onClose={() => setSettingsModal(false)}
        title="Edit Trading Targets & Risk Limits"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Funded Capital Target (USD)</label>
              <NumberInput
                value={data.tradingSettings.fundedCapitalTargetUsd}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    tradingSettings: { ...prev.tradingSettings, fundedCapitalTargetUsd: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Annual Payout Target (USD)</label>
              <NumberInput
                value={data.tradingSettings.annualPayoutTargetUsd}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    tradingSettings: { ...prev.tradingSettings, annualPayoutTargetUsd: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Max Risk / Trade %</label>
              <NumberInput
                step="0.1"
                value={data.tradingSettings.maxRiskPerTradePercent}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    tradingSettings: { ...prev.tradingSettings, maxRiskPerTradePercent: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Daily Loss Cap %</label>
              <NumberInput
                step="0.1"
                value={data.tradingSettings.maxDailyLossPercent}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    tradingSettings: { ...prev.tradingSettings, maxDailyLossPercent: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Max Trades / Day</label>
              <NumberInput
                value={data.tradingSettings.maxTradesPerDay}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    tradingSettings: { ...prev.tradingSettings, maxTradesPerDay: v || 1 },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>
          <p className="text-[11px] text-muted">
            These targets automatically stay synced with your Achievement bars in Roadmap.
          </p>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setSettingsModal(false)}>Done</Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
};
