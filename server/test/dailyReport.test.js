import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays } from '../src/daily/dates.js';
import { attendanceRate, classify, countMissedWorkdays, pct, previousRange, topBy } from '../src/daily/report.js';
import { NUDGE, PRAISE, messageFor, nudgeKind, praiseKind, tenOf, todayMessage } from '../src/daily/messages.js';

// 2026-12-07 là Thứ 2.
const MON = '2026-12-07';

test('pct: làm tròn, mẫu số 0 trả null', () => {
  assert.equal(pct(7, 10), 70);
  assert.equal(pct(1, 3), 33);
  assert.equal(pct(0, 0), null);
});

test('số ngày làm việc liên tiếp chưa luyện: bỏ Chủ nhật, lễ và hôm nay', () => {
  const today = '2026-12-09'; // Thứ 4
  assert.equal(countMissedWorkdays({ lastDone: '2026-12-09', today }), 0);
  assert.equal(countMissedWorkdays({ lastDone: '2026-12-08', today }), 0); // hôm nay chưa hết nên chưa tính
  assert.equal(countMissedWorkdays({ lastDone: '2026-12-07', today }), 1); // thiếu Thứ 3
  assert.equal(countMissedWorkdays({ lastDone: '2026-12-04', today }), 3); // Thứ 6 xong → thiếu Thứ 7, Thứ 2, Thứ 3
  assert.equal(countMissedWorkdays({ lastDone: '2026-12-04', today, holidays: new Set(['2026-12-08']) }), 2);
  assert.equal(countMissedWorkdays({ lastDone: null, today, createdDate: '2026-12-01' }), 7); // 1/12 là Thứ 3: ngày 1,2,3,4,5,7,8
});

test('chưa từng luyện: đếm từ ngày tạo tài khoản, không âm', () => {
  const today = '2026-12-09';
  assert.equal(countMissedWorkdays({ lastDone: null, today, createdDate: today }), 0);
  assert.equal(countMissedWorkdays({ lastDone: null, today, createdDate: null }), 0);
  assert.equal(countMissedWorkdays({ lastDone: '2026-11-01', today, createdDate: '2026-12-08' }), 1); // chỉ đếm từ ngày tạo tài khoản: còn 8/12
});

test('phân loại: ưu tiên mức nặng', () => {
  assert.equal(classify({ rate: 100, missed: 0 }), 'STAR');
  assert.equal(classify({ rate: 90, missed: 1 }), 'STAR');
  assert.equal(classify({ rate: 80, missed: 0 }), 'STEADY');
  assert.equal(classify({ rate: 69, missed: 0 }), 'NUDGE');
  assert.equal(classify({ rate: 95, missed: 2 }), 'NUDGE');
  assert.equal(classify({ rate: 95, missed: 5 }), 'GHOST');
  assert.equal(classify({ rate: 29, missed: 0 }), 'GHOST');
  assert.equal(classify({ rate: null, missed: 0 }), 'NEW');
});

test('chuyên cần: chỉ tính ngày làm việc đã qua, hôm nay chỉ tính khi đã luyện, chơi Chủ nhật không vượt 100%', () => {
  const from = '2026-12-01', to = '2026-12-31', today = '2026-12-09'; // Thứ 3 → 9/12 là Thứ 4
  // Ngày làm việc 1,2,3,4,5(T7),7,8 (đến hạn) ; hôm nay 9 chưa luyện → chưa tính
  const done = new Set(['2026-12-01', '2026-12-02', '2026-12-05' /* T7 */, '2026-12-06' /* CN, không tính */, '2026-12-08']);
  const r = attendanceRate({ from, to, today, doneDates: done });
  assert.deepEqual(r, { dueDays: 7, doneWorkdays: 4, rate: 57 });
  done.add('2026-12-09');
  assert.deepEqual(attendanceRate({ from, to, today, doneDates: done }), { dueDays: 8, doneWorkdays: 5, rate: 63 });
  // Tài khoản tạo ngày 7/12: chỉ tính từ đó
  assert.equal(attendanceRate({ from, to, today, doneDates: new Set(), createdDate: '2026-12-07' }).dueDays, 2);
  assert.equal(attendanceRate({ from: '2026-12-12', to: '2026-12-13', today, doneDates: new Set() }).rate, null); // toàn ngày tương lai
});

test('kỳ liền trước có cùng độ dài', () => {
  assert.deepEqual(previousRange('2026-12-01', '2026-12-31'), { from: '2026-10-31', to: '2026-11-30', length: 31 });
  assert.deepEqual(previousRange('2026-12-07', '2026-12-13'), { from: '2026-11-30', to: '2026-12-06', length: 7 });
});

test('topBy: sắp giảm dần, bỏ người không đủ điều kiện hoặc không dương', () => {
  const rows = [
    { userId: 'a', fullName: 'An', username: 'a', v: 90, n: 10 },
    { userId: 'b', fullName: 'Bình', username: 'b', v: 100, n: 1 },
    { userId: 'c', fullName: 'Chi', username: 'c', v: 0, n: 10 },
    { userId: 'd', fullName: 'Dung', username: 'd', v: 90, n: 10 },
    { userId: 'e', fullName: 'Em', username: 'e', v: null, n: 10 }
  ];
  const top = topBy(rows, r => r.v, { eligible: r => r.n >= 5 });
  assert.deepEqual(top.map(t => t.userId), ['a', 'd']); // b không đủ điều kiện, c = 0, e = null
  assert.equal(topBy(rows, r => r.v, { n: 1 })[0].userId, 'b');
});

test('lời nhắc: chọn đúng mức và điền tên, số ngày', () => {
  assert.equal(nudgeKind({ missed: 0, never: true }), null);
  assert.equal(nudgeKind({ missed: 1, never: false }), 'M1');
  assert.equal(nudgeKind({ missed: 2, never: false }), 'M2');
  assert.equal(nudgeKind({ missed: 4, never: false }), 'M3_4');
  assert.equal(nudgeKind({ missed: 9, never: false }), 'M5');
  assert.equal(nudgeKind({ missed: 3, never: true }), 'NEVER');
  assert.equal(tenOf({ fullName: ' Nguyễn Thị Lan ' }), 'Lan');
  const u = { id: 'u1', fullName: 'Nguyễn Thị Lan', username: 'lan' };
  const m = messageFor('nudge', 'M3_4', { user: u, seed: MON, n: 3 });
  assert.ok(!m.includes('{'), m);
  assert.equal(messageFor('nudge', 'M3_4', { user: u, seed: MON, n: 3 }), m); // ổn định trong ngày
  assert.equal(messageFor('praise', 'KHONG_CO', { user: u, seed: MON }), null);
});

test('mọi lời trong kho đều điền được biến và không có từ chê bai', () => {
  const u = { id: 'x', fullName: 'Trần Văn Nam', username: 'nam' };
  for (const [tone, bank] of [['praise', PRAISE], ['nudge', NUDGE]]) {
    for (const [kind, list] of Object.entries(bank)) {
      assert.ok(list.length >= 2, `${kind} cần ít nhất 2 câu để xoay vòng`);
      for (let i = 0; i < list.length; i++) {
        const out = messageFor(tone, kind, { user: u, seed: String(i * 7919), n: 3, streak: 7 });
        assert.ok(out && !/[{}]/.test(out), `${kind}: ${out}`);
        assert.ok(!/\blười\b/i.test(out.replace('thói quen lười biếng… à nhầm', '')), `${kind} có từ chê: ${out}`);
      }
    }
  }
});

test('lời khen sau khi xong bài: ưu tiên mốc chuỗi > quay lại > tuyệt đối > sai nhiều', () => {
  const base = { streak: 2, longest: 2, perfect: false, correct: 8, total: 10, firstEver: false };
  assert.equal(praiseKind({ ...base, streak: 7 }), 'STREAK_7');
  assert.equal(praiseKind({ ...base, streak: 7, perfect: true }), 'STREAK_7');
  assert.equal(praiseKind({ ...base, firstEver: true }), 'FIRST');
  assert.equal(praiseKind({ ...base, streak: 1, longest: 12 }), 'COMEBACK');
  assert.equal(praiseKind({ ...base, perfect: true, correct: 10 }), 'PERFECT');
  assert.equal(praiseKind({ ...base, correct: 3 }), 'KEEP_TRYING');
  assert.equal(praiseKind(base), 'DONE');
});

test('màn Hôm nay: khen khi xong, nhắc khi bỏ lỡ ngày làm việc, im lặng khi đang làm dở hoặc cuối tuần', () => {
  const user = { id: 'u', fullName: 'Lê Hoa', username: 'hoa' };
  const base = { user, today: MON, finished: false, started: false, isWorkday: true, streak: 0, longest: 0, missed: 0, never: false, correct: 0, total: 0, sessionsDone: 0 };
  assert.equal(todayMessage(base), null); // không bỏ lỡ ngày nào
  assert.equal(todayMessage({ ...base, missed: 2 }).kind, 'M2');
  assert.equal(todayMessage({ ...base, missed: 2 }).tone, 'nudge');
  assert.equal(todayMessage({ ...base, missed: 2, started: true }), null);
  assert.equal(todayMessage({ ...base, missed: 2, isWorkday: false }), null);
  assert.equal(todayMessage({ ...base, missed: 3, never: true }).kind, 'NEVER');
  const praise = todayMessage({ ...base, finished: true, started: true, streak: 3, longest: 3, correct: 9, total: 10, sessionsDone: 5 });
  assert.equal(praise.kind, 'STREAK_3');
  assert.equal(praise.tone, 'praise');
  assert.ok(praise.text.includes('Hoa') || !praise.text.includes('{tên}'));
});

test('addDays dùng trong test không lệch', () => assert.equal(addDays(MON, 6), '2026-12-13'));
