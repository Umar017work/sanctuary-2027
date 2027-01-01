import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calculator,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Unlock,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
import { cn, formatSecondaryCurrency, getMonthKey, todayKey, uid } from '../lib/utils';
import type { SecondaryCurrency, TransactionType } from '../types/diary';

const TX_TYPES: { value: TransactionType; label: string; color: string }[] = [
  { value: 'payout', label: 'Trading Payout', color: '#10B981' },
  { value: 'income', label: 'Other Income', color: '#34D399' },
  { value: 'savings', label: 'Emergency Fund Deposit', color: '#E5BC5E' },
  { value: 'essential', label: 'Essential Expense', color: '#38BDF8' },
  { value: 'impulse', label: 'Unnecessary / Impulse', color: '#F43F5E' },
  { value: 'investment', label: 'Long-Term Investment', color: '#A78BFA' },
  { value: 'charity', label: 'Charity / Giving', color: '#F97316' },
];

export const FinancePage: React.FC = () => {
  const { data, metrics, updateData, recordPayout, toast } = useData();
  const [txModal, setTxModal] = useState(false);
  const [settingsModal, setSettingsModal] = useState(false);
  const [calcAmount, setCalcAmount] = useState<number>(500);
  const [newRule, setNewRule] = useState('');
  const [filterMonth, setFilterMonth] = useState<string>(getMonthKey(todayKey()));

  const [txForm, setTxForm] = useState<{
    date: string;
    type: TransactionType;
    category: string;
    amountUsd: number;
    description: string;
    accountId: string;
    autoAllocateEmergency: boolean;
  }>({
    date: todayKey(),
    type: 'essential',
    category: 'Food',
    amountUsd: 0,
    description: '',
    accountId: '',
    autoAllocateEmergency: true,
  });

  if (!data || !metrics) return null;

  const efBalance = metrics.emergencyFundUsd;
  const efPct = metrics.emergencyPct;
  const efUnlocked = metrics.emergencyUnlocked;
  const investBalance = metrics.investmentsUsd;

  const monthTx = data.transactions.filter((t) => t.date.startsWith(filterMonth));
  const monthIncome = monthTx
    .filter((t) => t.type === 'payout' || t.type === 'income')
    .reduce((s, t) => s + t.amountUsd, 0);
  const monthEssential = monthTx
    .filter((t) => t.type === 'essential')
    .reduce((s, t) => s + t.amountUsd, 0);
  const monthImpulse = monthTx
    .filter((t) => t.type === 'impulse')
    .reduce((s, t) => s + t.amountUsd, 0);
  const monthSaved = monthTx
    .filter((t) => t.type === 'savings' || t.type === 'investment')
    .reduce((s, t) => s + t.amountUsd, 0);

  const allocTotal = data.financeSettings.allocations.reduce((s, a) => s + a.percent, 0);

  // Cashflow bar chart
  const cashflowData = [
    { name: 'Income', value: monthIncome, fill: '#10B981' },
    { name: 'Saved', value: monthSaved, fill: '#E5BC5E' },
    { name: 'Essential', value: monthEssential, fill: '#38BDF8' },
    { name: 'Impulse', value: monthImpulse, fill: '#F43F5E' },
  ];

  // Category breakdown donut (expenses only)
  const expensePie = useMemo(() => {
    const map = new Map<string, number>();
    monthTx
      .filter((t) => t.type === 'essential' || t.type === 'impulse' || t.type === 'charity')
      .forEach((t) => {
        const key = t.category || t.type;
        map.set(key, (map.get(key) || 0) + t.amountUsd);
      });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [monthTx]);

  const PIE_COLORS = ['#38BDF8', '#F43F5E', '#F97316', '#E5BC5E', '#A78BFA', '#10B981'];

  const setSecondaryCurrency = (curr: SecondaryCurrency) => {
    updateData((prev) => ({
      ...prev,
      profile: { ...prev.profile, secondaryCurrency: curr },
    }));
  };

  const saveTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (txForm.amountUsd <= 0) return;

    if (txForm.type === 'payout') {
      recordPayout({
        amountUsd: txForm.amountUsd,
        date: txForm.date,
        accountId: txForm.accountId || undefined,
        note: txForm.description,
        autoAllocateEmergency: txForm.autoAllocateEmergency,
      });
    } else {
      updateData((prev) => ({
        ...prev,
        transactions: [
          {
            id: uid('tx'),
            date: txForm.date,
            type: txForm.type,
            category: txForm.category,
            amountUsd: txForm.amountUsd,
            description: txForm.description,
          },
          ...prev.transactions,
        ],
      }));
      toast('Entry saved & synced across Dashboard & Roadmap!');
    }

    setTxModal(false);
    setTxForm({
      date: todayKey(),
      type: 'essential',
      category: 'Food',
      amountUsd: 0,
      description: '',
      accountId: '',
      autoAllocateEmergency: true,
    });
  };

  const sortedMonthTx = [...monthTx].sort((a, b) => b.date.localeCompare(a.date));

  const numericCalc = calcAmount || 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-editorial text-4xl text-primary">Money & Wealth Builder</h1>
          <p className="mt-1 text-sm text-secondary">
            Tracked in <strong className="text-primary">USD ($)</strong> so it&apos;s simple across India & Pakistan, with optional local conversion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Currency Conversion Switcher */}
          <div className="flex rounded-xl border border-subtle bg-surface p-1 text-xs">
            {(['NONE', 'INR', 'PKR'] as SecondaryCurrency[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSecondaryCurrency(c)}
                className={cn(
                  'rounded-lg px-2.5 py-1 font-mono font-semibold transition',
                  data.profile.secondaryCurrency === c
                    ? 'bg-amber-400 text-obsidian-950'
                    : 'text-muted hover:text-primary'
                )}
              >
                {c === 'NONE' ? 'USD' : `+${c}`}
              </button>
            ))}
          </div>

          <Button size="sm" variant="secondary" onClick={() => setSettingsModal(true)}>
            <Pencil className="h-3.5 w-3.5" /> Edit Budget
          </Button>
          <Button size="sm" onClick={() => setTxModal(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Entry
          </Button>
        </div>
      </div>

      {/* Emergency Fund Priority Gate Hero */}
      <SpotlightCard className="p-6" glowColor="rgba(16, 185, 129, 0.12)">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-2 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Priority #1 · Emergency Reserve
            </span>
            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <CurrencyAmount
                amountUsd={efBalance}
                profile={data.profile}
                className="text-3xl font-bold sm:text-4xl"
                inline
              />
              <span className="font-mono text-sm text-muted">
                / ${data.financeSettings.emergencyFundTargetUsd.toLocaleString()} USD goal
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-surface-muted">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${efPct}%` }}
                transition={{ duration: 0.75 }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400"
              />
            </div>
            <p className="text-xs text-secondary">
              {efUnlocked
                ? 'Emergency reserve completed! Long-term investing & gold allocations are now unlocked.'
                : `${100 - efPct}% remaining ($${Math.max(
                    0,
                    data.financeSettings.emergencyFundTargetUsd - efBalance
                  ).toLocaleString()} left) before aggressive investing or gold purchases.`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div
              className={cn(
                'rounded-xl border p-4',
                efUnlocked
                  ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                  : 'border-subtle bg-surface-muted/40 opacity-80'
              )}
            >
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>Long-Term Fund</span>
                {efUnlocked ? (
                  <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                )}
              </div>
              <div className="mt-2">
                <CurrencyAmount amountUsd={investBalance} profile={data.profile} className="text-lg" />
              </div>
              <p className="mt-1 text-[10px] text-muted">
                Goal ${data.financeSettings.longTermInvestTargetUsd.toLocaleString()}
              </p>
            </div>

            <div
              className={cn(
                'rounded-xl border p-4',
                efUnlocked
                  ? 'border-amber-400/30 bg-amber-400/[0.06]'
                  : 'border-subtle bg-surface-muted/40 opacity-80'
              )}
            >
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>Gold Reserve</span>
                {efUnlocked ? (
                  <Unlock className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                )}
              </div>
              <div className="mt-2">
                <CurrencyAmount
                  amountUsd={data.financeSettings.goldBalanceUsd}
                  profile={data.profile}
                  className="text-lg"
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">
                Goal ${data.financeSettings.goldFundTargetUsd.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* Month Filter + KPI Strip */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-primary">Monthly Overview</p>
        <input
          type="month"
          value={filterMonth}
          onChange={(e) => e.target.value && setFilterMonth(e.target.value)}
          className="rounded-xl border border-subtle bg-surface px-3 py-1.5 font-mono text-xs text-primary focus:border-amber-400/60 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SpotlightCard className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-muted">Income / Payouts</p>
          <div className="mt-1.5">
            <CurrencyAmount amountUsd={monthIncome} profile={data.profile} className="text-xl text-emerald-400" />
          </div>
        </SpotlightCard>
        <SpotlightCard className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-muted">Saved / Invested</p>
          <div className="mt-1.5">
            <CurrencyAmount amountUsd={monthSaved} profile={data.profile} className="text-xl text-amber-400" />
          </div>
        </SpotlightCard>
        <SpotlightCard className="p-4">
          <p className="text-[11px] uppercase tracking-wider text-muted">Essential Spend</p>
          <div className="mt-1.5">
            <CurrencyAmount amountUsd={monthEssential} profile={data.profile} className="text-xl" />
          </div>
          <p className="mt-1 font-mono text-[10px] text-muted">
            Budget: ${data.financeSettings.monthlyEssentialBudgetUsd}
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-4" glowColor="rgba(244,63,94,0.12)">
          <p className="text-[11px] uppercase tracking-wider text-muted">Impulse Spend</p>
          <div className="mt-1.5">
            <CurrencyAmount
              amountUsd={monthImpulse}
              profile={data.profile}
              className={cn(
                'text-xl',
                monthImpulse > data.financeSettings.monthlyImpulseLimitUsd
                  ? 'text-rose-400'
                  : 'text-primary'
              )}
            />
          </div>
          <p className="mt-1 font-mono text-[10px] text-muted">
            Limit: ${data.financeSettings.monthlyImpulseLimitUsd}
          </p>
        </SpotlightCard>
      </div>

      {/* Payout Allocation Calculator + Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Allocation Calculator */}
        <SpotlightCard className="space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
                <Calculator className="h-4 w-4 text-amber-400" />
                Payout Allocation Split
              </h2>
              <p className="text-xs text-muted">Decide where money goes before it arrives.</p>
            </div>
            <span
              className={cn(
                'rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold',
                allocTotal === 100
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-rose-500/15 text-rose-400'
              )}
            >
              {allocTotal}%
            </span>
          </div>

          <div>
            <label className={labelClass}>Enter incoming payout / income (USD)</label>
            <NumberInput
              min={0}
              value={calcAmount}
              onChange={(v) => setCalcAmount(v)}
              className={inputClass + ' font-mono text-base font-semibold'}
            />
          </div>

          <div className="space-y-2.5">
            {data.financeSettings.allocations.map((rule) => {
              const usdVal = (numericCalc * rule.percent) / 100;
              const sec = formatSecondaryCurrency(
                usdVal,
                data.profile.secondaryCurrency,
                data.profile.usdToInr,
                data.profile.usdToPkr
              );
              return (
                <div
                  key={rule.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-subtle bg-surface-muted/40 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: rule.color }}
                      />
                      <span className="truncate text-xs font-medium text-primary">{rule.label}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <NumberInput
                      min={0}
                      max={100}
                      value={rule.percent}
                      onChange={(val) => {
                        updateData((prev) => ({
                          ...prev,
                          financeSettings: {
                            ...prev.financeSettings,
                            allocations: prev.financeSettings.allocations.map((a) =>
                              a.id === rule.id ? { ...a, percent: val } : a
                            ),
                          },
                        }));
                      }}
                      className="w-14 rounded-lg border border-subtle bg-surface px-1.5 py-1 text-center font-mono text-xs text-primary"
                    />
                    <span className="w-16 text-right font-mono text-xs font-semibold text-amber-400">
                      ${Math.round(usdVal).toLocaleString()}
                    </span>
                  </div>
                  {sec && <span className="hidden font-mono text-[10px] text-muted xl:inline">{sec}</span>}
                </div>
              );
            })}
          </div>
        </SpotlightCard>

        {/* Cashflow + Donut Charts */}
        <SpotlightCard className="p-6 lg:col-span-7">
          <h2 className="mb-4 text-base font-semibold text-primary">Monthly Cashflow & Spending Mix</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashflowData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#848A99' }} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#848A99' }} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#10141C',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(v: number) => [`$${v.toLocaleString()}`, 'USD']}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {cashflowData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="h-[220px]">
              {expensePie.length === 0 ? (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-subtle text-xs text-muted">
                  Log expenses to see category breakdown
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expensePie}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {expensePie.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#10141C',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(v: number) => [`$${v.toLocaleString()}`, 'USD']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Anti-Impulse Rules */}
          <div className="mt-6 border-t border-subtle pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Anti-Impulse Rules
            </p>
            <div className="flex flex-wrap gap-2">
              {data.financeSettings.antiImpulseRules.map((rule, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-surface-muted/45 px-3 py-1.5 text-xs text-secondary"
                >
                  {rule}
                  <button
                    type="button"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        financeSettings: {
                          ...prev.financeSettings,
                          antiImpulseRules: prev.financeSettings.antiImpulseRules.filter(
                            (_, idx) => idx !== i
                          ),
                        },
                      }))
                    }
                    className="text-muted hover:text-rose-400"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                placeholder="Add personal spending rule..."
                className={inputClass + ' py-1.5 text-xs'}
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (!newRule.trim()) return;
                  updateData((prev) => ({
                    ...prev,
                    financeSettings: {
                      ...prev.financeSettings,
                      antiImpulseRules: [...prev.financeSettings.antiImpulseRules, newRule.trim()],
                    },
                  }));
                  setNewRule('');
                }}
              >
                Add
              </Button>
            </div>
          </div>
        </SpotlightCard>
      </div>

      {/* Transactions Table */}
      <SpotlightCard className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
            <Wallet className="h-4 w-4 text-amber-400" />
            Transactions ({filterMonth})
          </h2>
          <Button size="sm" variant="secondary" onClick={() => setTxModal(true)}>
            <Plus className="h-3.5 w-3.5" /> Log
          </Button>
        </div>

        {sortedMonthTx.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted">
            No transactions logged for {filterMonth}. Log every expense honestly to stop leaks.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-subtle text-[11px] uppercase tracking-wider text-muted">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Type</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Description</th>
                  <th className="pb-3 text-right">Amount (USD)</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {sortedMonthTx.map((tx) => {
                  const meta = TX_TYPES.find((x) => x.value === tx.type);
                  return (
                    <tr key={tx.id} className="hover:bg-surface-muted/30">
                      <td className="py-3 font-mono text-secondary">{tx.date}</td>
                      <td className="py-3">
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: `${meta?.color || '#999'}20`,
                            color: meta?.color || '#ccc',
                          }}
                        >
                          {meta?.label || tx.type}
                        </span>
                      </td>
                      <td className="py-3 text-secondary">{tx.category}</td>
                      <td className="py-3 text-primary">{tx.description || '—'}</td>
                      <td className="py-3 text-right">
                        <CurrencyAmount amountUsd={tx.amountUsd} profile={data.profile} className="text-xs" />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              transactions: prev.transactions.filter((x) => x.id !== tx.id),
                            }))
                          }
                          className="text-muted hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SpotlightCard>

      {/* Add Transaction Modal */}
      <Modal open={txModal} onClose={() => setTxModal(false)} title="Log Financial Entry (USD)">
        <form onSubmit={saveTx} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Date</label>
              <input
                type="date"
                value={txForm.date}
                onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Amount (USD)</label>
              <NumberInput
                step="0.01"
                min={0.01}
                required
                value={txForm.amountUsd}
                onChange={(v) => setTxForm({ ...txForm, amountUsd: v })}
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Type</label>
              <select
                value={txForm.type}
                onChange={(e) =>
                  setTxForm({ ...txForm, type: e.target.value as TransactionType })
                }
                className={inputClass}
              >
                {TX_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Category</label>
              <input
                type="text"
                value={txForm.category}
                onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
                placeholder="Food, Rent, Prop Fee..."
                className={inputClass}
              />
            </div>
          </div>
          {txForm.type === 'payout' && (
            <div className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
              {data.fundedAccounts.length > 0 && (
                <div>
                  <label className={labelClass}>Link to funded account (syncs Trading too)</label>
                  <select
                    value={txForm.accountId}
                    onChange={(e) => setTxForm({ ...txForm, accountId: e.target.value })}
                    className={inputClass + ' py-2 text-xs'}
                  >
                    <option value="">General / Unlinked payout</option>
                    {data.fundedAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.firm} {a.label ? `(${a.label})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <label className="flex items-center gap-2 text-xs text-emerald-300">
                <input
                  type="checkbox"
                  checked={txForm.autoAllocateEmergency}
                  onChange={(e) =>
                    setTxForm({ ...txForm, autoAllocateEmergency: e.target.checked })
                  }
                  className="accent-emerald-400"
                />
                Auto-split Emergency Fund &amp; Giving % from this payout
              </label>
            </div>
          )}
          <div>
            <label className={labelClass}>Description</label>
            <input
              type="text"
              value={txForm.description}
              onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
              placeholder="Be honest — what was this for?"
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setTxModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Entry</Button>
          </div>
        </form>
      </Modal>

      {/* Budget Settings Modal */}
      <Modal
        open={settingsModal}
        onClose={() => setSettingsModal(false)}
        title="Edit Personal Financial Targets (USD)"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Emergency Fund Goal ($)</label>
              <NumberInput
                value={data.financeSettings.emergencyFundTargetUsd}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    financeSettings: { ...prev.financeSettings, emergencyFundTargetUsd: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Starting Emergency Cash ($)</label>
              <NumberInput
                value={data.financeSettings.startingEmergencyFundUsd}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    financeSettings: { ...prev.financeSettings, startingEmergencyFundUsd: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Monthly Essential Budget ($)</label>
              <NumberInput
                value={data.financeSettings.monthlyEssentialBudgetUsd}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    financeSettings: { ...prev.financeSettings, monthlyEssentialBudgetUsd: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Monthly Impulse Limit ($)</label>
              <NumberInput
                value={data.financeSettings.monthlyImpulseLimitUsd}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    financeSettings: { ...prev.financeSettings, monthlyImpulseLimitUsd: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Gold Reserve Balance ($)</label>
              <NumberInput
                value={data.financeSettings.goldBalanceUsd}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    financeSettings: { ...prev.financeSettings, goldBalanceUsd: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Gold Target ($)</label>
              <NumberInput
                value={data.financeSettings.goldFundTargetUsd}
                onChange={(v) =>
                  updateData((prev) => ({
                    ...prev,
                    financeSettings: { ...prev.financeSettings, goldFundTargetUsd: v },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setSettingsModal(false)}>Done</Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
};
