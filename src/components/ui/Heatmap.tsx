import React, { useMemo, useState } from 'react';
import { addDays, format, startOfWeek } from 'date-fns';
import { cn } from '../../lib/utils';

interface HeatmapProps {
  year?: number;
  getScore: (dateStr: string) => number;
  selectedDate?: string;
  onSelectDate?: (dateStr: string) => void;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const Heatmap: React.FC<HeatmapProps> = ({
  year = 2027,
  getScore,
  selectedDate,
  onSelectDate,
}) => {
  const [hoverInfo, setHoverInfo] = useState<{ date: string; score: number } | null>(null);

  const { weeks, monthPositions } = useMemo(() => {
    const start = startOfWeek(new Date(year, 0, 1), { weekStartsOn: 1 });
    const end = new Date(year, 11, 31);
    const cols: { dateStr: string; inYear: boolean; score: number }[][] = [];
    const months: { label: string; colIndex: number }[] = [];
    const seenMonths = new Set<number>();

    let cursor = start;
    let colIdx = 0;
    while (cursor <= end || cursor.getDay() !== 1) {
      const col: { dateStr: string; inYear: boolean; score: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const dt = addDays(cursor, d);
        const dateStr = format(dt, 'yyyy-MM-dd');
        const inYear = dt.getFullYear() === year;
        if (inYear && dt.getDate() <= 7 && !seenMonths.has(dt.getMonth())) {
          seenMonths.add(dt.getMonth());
          months.push({ label: MONTH_LABELS[dt.getMonth()], colIndex: colIdx });
        }
        col.push({ dateStr, inYear, score: inYear ? getScore(dateStr) : -1 });
      }
      cols.push(col);
      cursor = addDays(cursor, 7);
      colIdx += 1;
      if (colIdx > 54) break;
    }
    return { weeks: cols, monthPositions: months };
  }, [year, getScore]);

  const cellColor = (score: number, inYear: boolean) => {
    if (!inYear) return 'bg-transparent';
    if (score <= 0) return 'bg-slate-400/15 dark:bg-white/[0.05]';
    if (score < 30) return 'bg-emerald-500/25';
    if (score < 55) return 'bg-emerald-500/45';
    if (score < 80) return 'bg-emerald-500/70';
    return 'bg-amber-400';
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          {hoverInfo ? (
            <span className="font-mono text-primary">
              {hoverInfo.date} · <strong className="text-amber-400">{hoverInfo.score}%</strong> complete
            </span>
          ) : (
            `Every square represents one day of ${year}. Click any day to open its diary.`
          )}
        </span>
        <div className="flex items-center gap-1.5 text-[11px]">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-[3px] bg-slate-400/15 dark:bg-white/[0.05]" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500/25" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500/45" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500/70" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-amber-400" />
          <span>100%</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-full">
          <div className="relative mb-1.5 h-4 text-[10px] font-medium text-muted">
            {monthPositions.map((m) => (
              <span
                key={m.label}
                className="absolute"
                style={{ left: `${m.colIndex * 14}px` }}
              >
                {m.label}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((day) => {
                  const isSelected = day.dateStr === selectedDate;
                  return (
                    <button
                      key={day.dateStr}
                      type="button"
                      disabled={!day.inYear}
                      onMouseEnter={() =>
                        day.inYear && setHoverInfo({ date: day.dateStr, score: day.score })
                      }
                      onMouseLeave={() => setHoverInfo(null)}
                      onClick={() => day.inYear && onSelectDate?.(day.dateStr)}
                      aria-label={`${day.dateStr}: ${day.score}%`}
                      className={cn(
                        'h-[11px] w-[11px] rounded-[2.5px] transition-transform duration-150',
                        cellColor(day.score, day.inYear),
                        day.inYear && 'hover:scale-125 hover:z-10 cursor-pointer',
                        isSelected && 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[var(--bg-surface)]'
                      )}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
