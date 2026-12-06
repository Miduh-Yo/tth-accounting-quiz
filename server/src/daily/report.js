// Hàm thuần cho báo cáo kết quả luyện hàng ngày (có test).
import { addDays, diffDays, isWorkday } from './dates.js';

export const LEVEL_LABEL = { STAR: 'Chăm chỉ', STEADY: 'Đều đặn', NUDGE: 'Cần nhắc', GHOST: 'Cần gọi hồn', NEW: 'Mới tham gia' };

export const pct = (num, den) => (den > 0 ? Math.round((num / den) * 100) : null);

// Số ngày làm việc liên tiếp gần nhất chưa luyện, KHÔNG tính hôm nay (ngày chưa hết).
// lastDone: ngày hoàn thành gần nhất (null nếu chưa từng); createdDate: ngày tạo tài khoản.
export function countMissedWorkdays({ lastDone, today, holidays = new Set(), createdDate = null }) {
  let start = lastDone ? addDays(lastDone, 1) : createdDate;
  if (!start) return 0;
  if (createdDate && start < createdDate) start = createdDate;
  let n = 0;
  for (let d = start; d < today; d = addDays(d, 1)) if (isWorkday(d, holidays)) n++;
  return n;
}

// Phân loại: ưu tiên mức nặng trước. rate = % chuyên cần trong kỳ (null nếu chưa có ngày làm việc nào đến hạn).
export function classify({ rate, missed }) {
  if (missed >= 5 || (rate != null && rate < 30)) return 'GHOST';
  if (missed >= 2 || (rate != null && rate < 70)) return 'NUDGE';
  if (rate == null) return 'NEW';
  return rate >= 90 ? 'STAR' : 'STEADY';
}

// Chuyên cần trong [from, to]: chỉ tính ngày làm việc đã qua (hôm nay chỉ tính khi đã luyện), từ ngày tạo tài khoản.
export function attendanceRate({ from, to, today, holidays = new Set(), doneDates, createdDate = null }) {
  let due = 0, doneWorkdays = 0;
  const end = to < today ? to : today;
  for (let d = from; d <= end; d = addDays(d, 1)) {
    if (createdDate && d < createdDate) continue;
    if (!isWorkday(d, holidays)) continue;
    const done = doneDates.has(d);
    if (d < today || done) { due++; if (done) doneWorkdays++; }
  }
  return { dueDays: due, doneWorkdays, rate: pct(doneWorkdays, due) };
}

// Kỳ liền trước có cùng độ dài (dùng cho "tiến bộ nhất").
export function previousRange(from, to) {
  const length = diffDays(to, from) + 1;
  return { from: addDays(from, -length), to: addDays(from, -1), length };
}

// Top n theo giá trị giảm dần (hoà thì xếp theo tên); `show` là số hiển thị (mặc định = value).
export const topBy = (rows, value, { n = 3, eligible = () => true, show = value } = {}) =>
  rows.filter(eligible).map(r => ({ r, v: value(r) })).filter(x => x.v != null && x.v > 0)
    .sort((a, b) => b.v - a.v || a.r.fullName.localeCompare(b.r.fullName))
    .slice(0, n).map(x => ({ userId: x.r.userId, fullName: x.r.fullName, username: x.r.username, value: show(x.r) }));
