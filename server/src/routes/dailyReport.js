// Báo cáo kết quả "Luyện mỗi ngày" cho quản trị: theo nhân viên, chi tiết câu sai, theo câu hỏi, dữ liệu thô.
// Chỉ ADMIN trở lên; chỉ tính phiên đã hoàn thành của nhân viên đang hoạt động.
import { Router } from 'express';
import { prisma } from '../db.js';
import { requireRole } from '../auth.js';
import { audit } from '../audit.js';
import { toCsv } from '../csv.js';
import { DATE_RE, diffDays, eachDay, vnDate } from '../daily/dates.js';
import { liveStreak } from '../daily/rules.js';
import { createdDateOf, dayStatus, holidaySet, loadQuestions } from '../daily/service.js';
import { LEVEL_LABEL, attendanceRate, classify, countMissedWorkdays, pct, previousRange, topBy } from '../daily/report.js';
import { messageFor, nudgeKind } from '../daily/messages.js';

export const reportRouter = Router();
reportRouter.use(requireRole('ADMIN'));

const MAX_DAYS = 366;
const RAW_LIMIT = 100_000;

// Đọc kỳ báo cáo; mặc định từ đầu tháng đến hôm nay. Trả null (và đã trả lỗi 400) nếu không hợp lệ.
function parseRange(req, res) {
  const today = vnDate();
  const from = DATE_RE.test(req.query.from) ? req.query.from : `${today.slice(0, 7)}-01`;
  const to = DATE_RE.test(req.query.to) ? req.query.to : today;
  if (from > to) { res.status(400).json({ error: 'Ngày bắt đầu phải trước ngày kết thúc' }); return null; }
  if (diffDays(to, from) >= MAX_DAYS) { res.status(400).json({ error: `Chỉ xem được tối đa ${MAX_DAYS} ngày một lần` }); return null; }
  return { from, to, end: to < today ? to : today, today };
}

const groupParam = q => (typeof q === 'string' && q ? q : null);

const employeeWhere = groupId => ({ role: 'EMPLOYEE', status: 'ACTIVE', ...(groupId && { groupMemberships: { some: { groupId } } }) });

const sessionWhere = (ids, from, to) => ({ userId: { in: ids }, finishedAt: { not: null }, deck: { date: { gte: from, lte: to } } });

async function buildReport({ from, to, end, today }, groupId) {
  const users = await prisma.user.findMany({
    where: employeeWhere(groupId), select: { id: true, fullName: true, username: true, createdAt: true }, orderBy: { fullName: 'asc' }
  });
  const ids = users.map(u => u.id);
  const prev = previousRange(from, to);
  const [holidays, sessions, progresses, prevSums] = await Promise.all([
    holidaySet(),
    prisma.dailySession.findMany({ where: sessionWhere(ids, from, end), select: { userId: true, total: true, correct: true, deck: { select: { date: true } } } }),
    prisma.userProgress.findMany({ where: { userId: { in: ids } } }),
    prisma.dailySession.groupBy({ by: ['userId'], where: sessionWhere(ids, prev.from, prev.to), _sum: { total: true, correct: true }, _count: { _all: true } })
  ]);
  const byUser = new Map(users.map(u => [u.id, { dates: new Set(), total: 0, correct: 0 }]));
  for (const s of sessions) {
    const a = byUser.get(s.userId);
    a.dates.add(s.deck.date); a.total += s.total; a.correct += s.correct;
  }
  const progress = new Map(progresses.map(p => [p.userId, p]));
  const prevBy = new Map(prevSums.map(p => [p.userId, { total: p._sum.total ?? 0, correct: p._sum.correct ?? 0, days: p._count._all }]));

  const rows = users.map(u => {
    const a = byUser.get(u.id), p = progress.get(u.id) ?? null;
    const createdDate = createdDateOf(u);
    const att = attendanceRate({ from, to, today, holidays, doneDates: a.dates, createdDate });
    const lastDone = p?.lastCreditedDate ?? null;
    const missed = countMissedWorkdays({ lastDone, today, holidays, createdDate });
    const nk = nudgeKind({ missed, never: !lastDone });
    const pv = prevBy.get(u.id);
    const accuracy = pct(a.correct, a.total);
    const prevAccuracy = pv ? pct(pv.correct, pv.total) : null;
    return {
      userId: u.id, fullName: u.fullName, username: u.username,
      dueDays: att.dueDays, doneDays: a.dates.size, doneWorkdays: att.doneWorkdays, rate: att.rate,
      total: a.total, correct: a.correct, wrong: a.total - a.correct, accuracy,
      streak: liveStreak(p ?? {}, today, holidays), longestStreak: p?.longestStreak ?? 0,
      xp: p?.xp ?? 0, lastDone, missed, level: classify({ rate: att.rate, missed }),
      improvement: accuracy != null && prevAccuracy != null && a.dates.size >= 3 && pv.days >= 3 ? accuracy - prevAccuracy : null,
      nudge: nk ? messageFor('nudge', nk, { user: u, seed: today, n: missed }) : null
    };
  });

  const sum = f => rows.reduce((t, r) => t + f(r), 0);
  const levels = Object.fromEntries(Object.keys(LEVEL_LABEL).map(k => [k, rows.filter(r => r.level === k).length]));
  const participated = rows.filter(r => r.doneDays > 0).length;
  const summary = {
    employeeCount: rows.length, participated, participationRate: pct(participated, rows.length),
    attendanceRate: pct(sum(r => r.doneWorkdays), sum(r => r.dueDays)),
    totalAnswered: sum(r => r.total), totalCorrect: sum(r => r.correct), accuracy: pct(sum(r => r.correct), sum(r => r.total)), levels
  };
  const honors = {
    diligent: topBy(rows, r => (r.rate ?? 0) + r.doneWorkdays / 1000, { eligible: r => r.dueDays >= 3, show: r => r.rate }),
    streak: topBy(rows, r => r.streak + r.longestStreak / 1000, { show: r => r.streak }),
    accurate: topBy(rows, r => (r.accuracy ?? 0) + r.total / 1e6, { eligible: r => r.doneDays >= 5, show: r => r.accuracy }),
    improved: topBy(rows, r => r.improvement, { show: r => r.improvement })
  };
  return { from, to, end, today, groupId, previous: { from: prev.from, to: prev.to }, summary, honors, rows };
}

reportRouter.get('/', async (req, res, next) => {
  try {
    const range = parseRange(req, res); if (!range) return;
    res.json(await buildReport(range, groupParam(req.query.groupId)));
  } catch (e) { next(e); }
});

reportRouter.get('/export.csv', async (req, res, next) => {
  try {
    const range = parseRange(req, res); if (!range) return;
    const r = await buildReport(range, groupParam(req.query.groupId));
    const rows = [['Tài khoản', 'Họ tên', 'Ngày làm việc đến hạn', 'Số ngày đã luyện', 'Chuyên cần (%)', 'Tổng câu', 'Số câu đúng', 'Số câu sai', 'Tỷ lệ đúng (%)',
      'Chuỗi hiện tại', 'Chuỗi dài nhất', 'XP', 'Lần luyện gần nhất', 'Ngày làm việc liên tiếp chưa luyện', 'Phân loại'],
    ...r.rows.map(x => [x.username, x.fullName, x.dueDays, x.doneDays, x.rate ?? '', x.total, x.correct, x.wrong, x.accuracy ?? '',
      x.streak, x.longestStreak, x.xp, x.lastDone ?? '', x.missed, LEVEL_LABEL[x.level]])];
    await audit(req, 'DAILY_REPORT_EXPORTED', { detail: `${r.from}..${r.to}` });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="ket-qua-luyen-${r.from}_${r.to}.csv"`);
    res.send(toCsv(rows));
  } catch (e) { next(e); }
});

// Chi tiết một nhân viên: lịch từng ngày + các câu đã sai (gom theo câu).
reportRouter.get('/user/:id', async (req, res, next) => {
  try {
    const range = parseRange(req, res); if (!range) return;
    const user = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true, fullName: true, username: true, createdAt: true, role: true } });
    if (!user) return res.status(404).json({ error: 'Không tìm thấy nhân viên' });
    const { from, to, end, today } = range;
    const [holidays, sessions, answers] = await Promise.all([
      holidaySet(),
      prisma.dailySession.findMany({ where: sessionWhere([user.id], from, end), select: { total: true, correct: true, deck: { select: { date: true } } } }),
      prisma.dailyAnswer.findMany({
        where: { session: sessionWhere([user.id], from, end) },
        select: { questionId: true, isCorrect: true, selectedIds: true, session: { select: { deck: { select: { date: true } } } } },
        orderBy: { answeredAt: 'asc' }
      })
    ]);
    const perDay = new Map(sessions.map(s => [s.deck.date, { correct: s.correct, total: s.total }]));
    const ctx = { today, holidays, done: new Set(perDay.keys()), createdDate: createdDateOf(user) };
    const days = eachDay(from, end).map(date => ({ date, status: dayStatus(date, ctx), ...(perDay.get(date) ?? {}) }));

    const byQ = new Map();
    for (const a of answers) {
      const e = byQ.get(a.questionId) ?? { answered: 0, wrong: 0, dates: [], lastSelectedIds: [] };
      e.answered++;
      if (!a.isCorrect) { e.wrong++; e.dates.push(a.session.deck.date); e.lastSelectedIds = a.selectedIds; }
      byQ.set(a.questionId, e);
    }
    const wrongIds = [...byQ].filter(([, e]) => e.wrong > 0).map(([id]) => id);
    const qs = new Map((await loadQuestions(wrongIds)).map(q => [q.id, q]));
    const wrong = wrongIds.filter(id => qs.has(id)).map(id => {
      const q = qs.get(id), e = byQ.get(id), text = new Map(q.options.map(o => [o.id, o.text]));
      return { questionId: id, topic: q.topic, content: q.content, answered: e.answered, wrongCount: e.wrong, dates: e.dates,
        picked: e.lastSelectedIds.map(x => text.get(x)).filter(Boolean),
        correct: q.options.filter(o => o.isCorrect).map(o => o.text),
        explanation: q.explanation, reference: q.reference };
    }).sort((a, b) => b.wrongCount - a.wrongCount || b.dates.at(-1).localeCompare(a.dates.at(-1)));

    const total = sessions.reduce((t, s) => t + s.total, 0), correct = sessions.reduce((t, s) => t + s.correct, 0);
    res.json({ user: { id: user.id, fullName: user.fullName, username: user.username }, from, to, end, days,
      totals: { doneDays: sessions.length, total, correct, wrong: total - correct, accuracy: pct(correct, total) }, wrong });
  } catch (e) { next(e); }
});

// Theo câu hỏi: câu sai nhiều nhất và chủ đề yếu nhất.
reportRouter.get('/questions', async (req, res, next) => {
  try {
    const range = parseRange(req, res); if (!range) return;
    const groupId = groupParam(req.query.groupId);
    const min = Math.min(100, Math.max(1, Number(req.query.min) || 5));
    const rows = await prisma.dailyAnswer.groupBy({
      by: ['questionId', 'isCorrect'], _count: { _all: true },
      where: { session: { finishedAt: { not: null }, deck: { date: { gte: range.from, lte: range.end } }, user: employeeWhere(groupId) } }
    });
    const stat = new Map();
    for (const r of rows) {
      const e = stat.get(r.questionId) ?? { answered: 0, wrong: 0 };
      e.answered += r._count._all; if (!r.isCorrect) e.wrong += r._count._all;
      stat.set(r.questionId, e);
    }
    const meta = await prisma.question.findMany({ where: { id: { in: [...stat.keys()] } }, select: { id: true, topic: true } });
    const topicOf = new Map(meta.map(m => [m.id, m.topic || 'Chưa phân loại']));
    const topics = new Map();
    for (const [id, e] of stat) {
      const t = topics.get(topicOf.get(id) ?? 'Chưa phân loại') ?? { answered: 0, wrong: 0 };
      t.answered += e.answered; t.wrong += e.wrong; topics.set(topicOf.get(id) ?? 'Chưa phân loại', t);
    }
    const top = [...stat].filter(([, e]) => e.answered >= min && e.wrong > 0)
      .map(([id, e]) => ({ id, ...e, wrongRate: pct(e.wrong, e.answered) }))
      .sort((a, b) => b.wrongRate - a.wrongRate || b.answered - a.answered).slice(0, 10);
    const qs = new Map((await loadQuestions(top.map(t => t.id))).map(q => [q.id, q]));
    res.json({
      from: range.from, to: range.end, minAttempts: min,
      questions: top.filter(t => qs.has(t.id)).map(t => { const q = qs.get(t.id); return { ...t, topic: q.topic, content: q.content,
        correct: q.options.filter(o => o.isCorrect).map(o => o.text), explanation: q.explanation, reference: q.reference }; }),
      topics: [...topics].map(([topic, e]) => ({ topic, ...e, wrongRate: pct(e.wrong, e.answered) }))
        .filter(t => t.answered >= min).sort((a, b) => b.wrongRate - a.wrongRate || b.answered - a.answered)
    });
  } catch (e) { next(e); }
});

// Dữ liệu thô từng câu trả lời (mỗi dòng một câu của một người) để phân tích bằng Excel / Power BI.
reportRouter.get('/answers.csv', async (req, res, next) => {
  try {
    const range = parseRange(req, res); if (!range) return;
    const where = { session: { finishedAt: { not: null }, deck: { date: { gte: range.from, lte: range.end } }, user: employeeWhere(groupParam(req.query.groupId)) } };
    if (await prisma.dailyAnswer.count({ where }) > RAW_LIMIT) {
      return res.status(400).json({ error: `Quá nhiều dòng (trên ${RAW_LIMIT.toLocaleString('vi-VN')}). Hãy thu hẹp khoảng ngày hoặc lọc theo nhóm.` });
    }
    const answers = await prisma.dailyAnswer.findMany({
      where, orderBy: [{ session: { deck: { date: 'asc' } } }, { answeredAt: 'asc' }],
      select: { questionId: true, isCorrect: true, selectedIds: true, answeredAt: true,
        session: { select: { user: { select: { username: true, fullName: true } }, deck: { select: { date: true } } } } }
    });
    const qs = new Map();
    const need = [...new Set(answers.map(a => a.questionId))];
    for (let i = 0; i < need.length; i += 500) for (const q of await loadQuestions(need.slice(i, i + 500))) qs.set(q.id, q);
    const rows = [['Ngày', 'Tài khoản', 'Họ tên', 'Mã câu', 'Chủ đề', 'Nội dung câu hỏi', 'Kết quả', 'Đáp án đã chọn', 'Đáp án đúng'],
      ...answers.map(a => {
        const q = qs.get(a.questionId), text = new Map((q?.options ?? []).map(o => [o.id, o.text]));
        return [a.session.deck.date, a.session.user.username, a.session.user.fullName, a.questionId, q?.topic ?? '', q?.content ?? '',
          a.isCorrect ? 'Đúng' : 'Sai', a.selectedIds.map(id => text.get(id)).filter(Boolean).join(' | '),
          (q?.options ?? []).filter(o => o.isCorrect).map(o => o.text).join(' | ')];
      })];
    await audit(req, 'DAILY_ANSWERS_EXPORTED', { detail: `${range.from}..${range.end}` });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cau-tra-loi-${range.from}_${range.end}.csv"`);
    res.send(toCsv(rows));
  } catch (e) { next(e); }
});
