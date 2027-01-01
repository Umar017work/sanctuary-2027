import type { AppData, DailyLog, ScheduleBlock } from '../types/diary';
import { todayKey } from './utils';

export function timeToMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTimeLabel(totalMins: number): string {
  const wrapped = ((totalMins % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export interface EvaluatedBlock {
  block: ScheduleBlock;
  triggerMinutes: number;
  triggerLabel: string;
  isDue: boolean;
  status: 'pending' | 'yes' | 'no' | 'snooze' | 'upcoming';
  answeredAt?: string;
  note?: string;
}

export function evaluateScheduleCheckIns(
  data: AppData,
  dateStr: string,
  nowDate: Date = new Date()
): EvaluatedBlock[] {
  const delay = data.profile.checkInDelayMinutes ?? 60;
  const log: DailyLog | undefined = data.dailyLogs[dateStr];
  const isToday = dateStr === todayKey();
  const isPast = dateStr < todayKey();
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  const sorted = [...data.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return sorted.map((block) => {
    const endMins = timeToMinutes(block.endTime);
    const triggerMinutes = endMins + delay;
    const triggerLabel = minutesToTimeLabel(triggerMinutes);
    const response = log?.checkInResponses?.[block.id];
    const markedDoneInDiary = Boolean(log?.scheduleDone?.[block.id]);

    const isDue = isPast ? true : isToday ? nowMinutes >= triggerMinutes : false;

    let status: EvaluatedBlock['status'] = 'upcoming';
    if (response?.answer === 'yes' || markedDoneInDiary) {
      status = 'yes';
    } else if (response?.answer === 'no') {
      status = 'no';
    } else if (response?.answer === 'snooze') {
      status = 'snooze';
    } else if (isDue) {
      status = 'pending';
    }

    return {
      block,
      triggerMinutes,
      triggerLabel,
      isDue,
      status,
      answeredAt: response?.answeredAt,
      note: response?.note,
    };
  });
}

export function countPendingCheckIns(data: AppData, dateStr = todayKey()): number {
  return evaluateScheduleCheckIns(data, dateStr).filter((b) => b.status === 'pending').length;
}
