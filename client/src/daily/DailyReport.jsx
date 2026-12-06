import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, ClipboardCopy, Download, Trophy } from 'lucide-react';
import { api } from '../api.js';
import { Chip, useDialog } from '../ui.jsx';
import { DayMark } from './Boards.jsx';

// ---------- Tiện ích ngày (giờ Việt Nam) ----------
const vnToday = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
const addDays = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const weekStart = s => addDays(s, -((new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7));
const fmtDate = d => (d ? `${d.slice(8)}/${d.slice(5, 7)}` : '—');
const fmtFull = d => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

const PRESETS = [
  ['week', 'Tuần này', t => [weekStart(t), t]],
  ['month', 'Tháng này', t => [`${t.slice(0, 7)}-01`, t]],
  ['d30', '30 ngày', t => [addDays(t, -29), t]],
  ['custom', 'Tuỳ chọn', null]
];

const LEVELS = {
  STAR: { label: 'Chăm chỉ', tone: 'success' },
  STEADY: { label: 'Đều đặn', tone: 'info' },
  NUDGE: { label: 'Cần nhắc', tone: 'warning' },
  GHOST: { label: 'Cần gọi hồn', tone: 'danger' },
  NEW: { label: 'Mới tham gia', tone: 'neutral' }
};

const qs = (o) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
const rateTone = r => (r == null ? '' : r >= 70 ? 'ok' : r >= 40 ? 'mid' : 'bad');
const pctText = v => (v == null ? '—' : `${v}%`);

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}

// ---------- Chi tiết một nhân viên ----------
function UserDetail({ id, params, onBack }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { setD(null); api(`/daily/report/user/${id}?${qs(params)}`).then(setD).catch(e => setError(e.message)); }, [id, params.from, params.to]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="stack">
    <div><button className="btn btn-link" onClick={onBack}><ArrowLeft />Quay lại bảng</button></div>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {!d && !error && <p className="muted">Đang tải…</p>}
    {d && <>
      <section className="panel">
        <div className="panel-head"><div><h2>{d.user.fullName}</h2><p>{d.user.username} · {fmtFull(d.from)} – {fmtFull(d.end)}</p></div></div>
        <div className="panel-body">
          <div className="admin-cards">
            <div className="stat-mini"><span className="muted">Ngày đã luyện</span><b className="big-num">{d.totals.doneDays}</b></div>
            <div className="stat-mini"><span className="muted">Câu đúng / tổng</span><b className="big-num">{d.totals.correct}/{d.totals.total}</b></div>
            <div className="stat-mini"><span className="muted">Câu sai</span><b className="big-num">{d.totals.wrong}</b></div>
            <div className="stat-mini"><span className="muted">Tỷ lệ đúng</span><b className="big-num">{pctText(d.totals.accuracy)}</b></div>
          </div>
        </div>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Từng ngày</h2><p>✓ đã luyện (đúng/tổng) · ✗ ngày làm việc chưa luyện · – nghỉ</p></div></div>
        <div className="panel-body"><div className="day-grid">
          {d.days.filter(x => x.status !== 'off').map(x => <div key={x.date} className="day-cell" title={fmtFull(x.date)}>
            <small>{fmtDate(x.date)}</small><DayMark status={x.status} /><small>{x.total ? `${x.correct}/${x.total}` : ''}</small></div>)}
        </div></div>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Các câu đã sai ({d.wrong.length})</h2><p>Gom theo câu, câu sai nhiều lần xếp trước.</p></div></div>
        <div className="panel-body">
          {d.wrong.length === 0 ? <p className="muted">Không có câu nào sai trong kỳ này. Quá đỉnh!</p>
            : <ol className="wrong-list">{d.wrong.map(w => <li key={w.questionId} className="wrong-item">
              <div className="wrong-head"><Chip tone="neutral">{w.topic || 'Chưa phân loại'}</Chip>
                <span className="muted">Sai {w.wrongCount}/{w.answered} lần · {w.dates.map(fmtDate).join(', ')}</span></div>
              <p className="wrong-q">{w.content}</p>
              <p><span className="bad-text">Đã chọn:</span> {w.picked.join(' | ') || '—'}</p>
              <p><span className="ok-text">Đáp án đúng:</span> {w.correct.join(' | ')}</p>
              {(w.explanation || w.reference) && <p className="muted">{w.explanation}{w.reference ? ` (${w.reference})` : ''}</p>}
            </li>)}</ol>}
        </div>
      </section>
    </>}
  </div>;
}

// ---------- Theo câu hỏi ----------
function QuestionsView({ params }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { setD(null); api(`/daily/report/questions?${qs(params)}`).then(setD).catch(e => setError(e.message)); }, [params.from, params.to, params.groupId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <div className="alert alert-danger" role="alert">{error}</div>;
  if (!d) return <p className="muted">Đang tải…</p>;
  return <div className="stack">
    <section className="panel">
      <div className="panel-head"><div><h2>Chủ đề yếu nhất</h2><p>Tỷ lệ sai theo chủ đề (chỉ chủ đề có từ {d.minAttempts} lượt làm trở lên). Dùng để chọn nội dung ôn tập chung.</p></div></div>
      <div className="panel-body flush"><div className="table-wrap"><table>
        <thead><tr><th>Chủ đề</th><th className="num">Lượt làm</th><th className="num">Lượt sai</th><th className="num">Tỷ lệ sai</th></tr></thead>
        <tbody>{d.topics.map(t => <tr key={t.topic}><td>{t.topic}</td><td className="num">{t.answered}</td><td className="num">{t.wrong}</td>
          <td className="num"><b>{t.wrongRate}%</b></td></tr>)}
        {d.topics.length === 0 && <tr><td className="empty" colSpan={4}>Chưa đủ dữ liệu.</td></tr>}</tbody>
      </table></div></div>
    </section>
    <section className="panel">
      <div className="panel-head"><div><h2>10 câu sai nhiều nhất</h2><p>Tỷ lệ sai = số lượt sai / số lượt làm. Câu có tỷ lệ sai cao nên được giải thích lại cho toàn công ty.</p></div></div>
      <div className="panel-body">
        {d.questions.length === 0 ? <p className="muted">Chưa có câu nào đủ {d.minAttempts} lượt làm và có người sai.</p>
          : <ol className="wrong-list">{d.questions.map(q => <li key={q.id} className="wrong-item">
            <div className="wrong-head"><Chip tone="danger">Sai {q.wrongRate}%</Chip><Chip tone="neutral">{q.topic || 'Chưa phân loại'}</Chip>
              <span className="muted">{q.wrong}/{q.answered} lượt</span></div>
            <p className="wrong-q">{q.content}</p>
            <p><span className="ok-text">Đáp án đúng:</span> {q.correct.join(' | ')}</p>
            {(q.explanation || q.reference) && <p className="muted">{q.explanation}{q.reference ? ` (${q.reference})` : ''}</p>}
          </li>)}</ol>}
      </div>
    </section>
  </div>;
}

// ---------- Danh sách cần nhắc ----------
function NudgeList({ rows, onOpen }) {
  const { toast } = useDialog();
  const list = useMemo(() => rows.filter(r => r.missed > 0).sort((a, b) => b.missed - a.missed || a.fullName.localeCompare(b.fullName)), [rows]);
  const copy = async (text, msg) => toast(await copyText(text) ? msg : 'Không sao chép được, hãy chọn và copy thủ công.', 'success');
  const all = () => list.map(r => `${r.fullName}: ${r.nudge}`).join('\n');
  return <section className="panel">
    <div className="panel-head"><div><h2>Cần nhắc ({list.length})</h2>
      <p>Nhân viên đang bỏ lỡ ít nhất 1 ngày làm việc (không tính hôm nay). Lời nhắc cũng hiện riêng cho từng người trên màn Hôm nay của họ. Tránh đăng danh sách này công khai.</p></div>
      {list.length > 0 && <button className="btn btn-secondary btn-sm" onClick={() => copy(all(), 'Đã sao chép toàn bộ lời nhắc.')}><ClipboardCopy />Sao chép tất cả</button>}</div>
    <div className="panel-body">
      {list.length === 0 ? <p className="muted">Không ai đang bỏ lỡ ngày nào. Cả công ty chăm quá!</p>
        : <ul className="nudge-list">{list.map(r => <li key={r.userId}>
          <div><button className="btn btn-link" onClick={() => onOpen(r.userId)}>{r.fullName}</button>
            <span className="sub-inline">{r.username} · {r.lastDone ? `luyện gần nhất ${fmtFull(r.lastDone)}` : 'chưa từng luyện'}</span>
            <Chip tone={LEVELS[r.level].tone}>{r.missed} ngày chưa luyện</Chip></div>
          <p className="nudge-text">{r.nudge}</p>
          <button className="btn btn-secondary btn-sm" onClick={() => copy(r.nudge, 'Đã sao chép lời nhắc.')}><ClipboardCopy />Sao chép lời nhắc</button>
        </li>)}</ul>}
    </div>
  </section>;
}

// ---------- Bảng theo nhân viên ----------
const COLS = [
  ['fullName', 'Nhân viên', r => r.fullName.toLocaleLowerCase('vi')],
  ['rate', 'Chuyên cần', r => r.rate ?? -1],
  ['total', 'Tổng câu', r => r.total],
  ['correct', 'Đúng', r => r.correct],
  ['wrong', 'Sai', r => r.wrong],
  ['accuracy', '% đúng', r => r.accuracy ?? -1],
  ['streak', 'Chuỗi', r => r.streak],
  ['lastDone', 'Gần nhất', r => r.lastDone ?? ''],
  ['missed', 'Chưa luyện', r => r.missed]
];

function Table({ rows, onOpen }) {
  const [sort, setSort] = useState({ key: 'rate', dir: 'desc' });
  const [level, setLevel] = useState('');
  const [kw, setKw] = useState('');
  const shown = useMemo(() => {
    const acc = COLS.find(c => c[0] === sort.key)[2];
    const k = kw.trim().toLocaleLowerCase('vi');
    return rows.filter(r => (!level || r.level === level) && (!k || `${r.fullName} ${r.username}`.toLocaleLowerCase('vi').includes(k)))
      .sort((a, b) => { const x = acc(a), y = acc(b); return (x < y ? -1 : x > y ? 1 : 0) * (sort.dir === 'asc' ? 1 : -1) || a.fullName.localeCompare(b.fullName, 'vi'); });
  }, [rows, sort, level, kw]);
  const head = ([key, label]) => <th key={key} className={key === 'fullName' || key === 'lastDone' ? '' : 'num'} aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
    <button className="th-sort" onClick={() => setSort(s => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' }))}>
      {label}{sort.key === key && (sort.dir === 'asc' ? <ChevronUp /> : <ChevronDown />)}</button></th>;
  return <section className="panel">
    <div className="panel-head"><div><h2>Kết quả theo nhân viên</h2>
      <p>Chuyên cần = ngày làm việc đã luyện / ngày làm việc đến hạn (từ ngày tạo tài khoản). "Chưa luyện" = số ngày làm việc liên tiếp gần nhất bỏ lỡ, không tính hôm nay.</p></div>
      <div className="toolbar">
        <input type="text" placeholder="Tìm tên hoặc tài khoản" value={kw} onChange={e => setKw(e.target.value)} aria-label="Tìm nhân viên" />
        <select value={level} onChange={e => setLevel(e.target.value)} aria-label="Lọc theo phân loại">
          <option value="">Mọi phân loại</option>
          {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select></div></div>
    <div className="panel-body flush"><div className="table-wrap"><table>
      <thead><tr>{COLS.map(head)}<th>Phân loại</th><th></th></tr></thead>
      <tbody>
        {shown.map(r => <tr key={r.userId}>
          <td>{r.fullName}<span className="sub">{r.username}</span></td>
          <td className="num"><div className="rate-cell"><b>{pctText(r.rate)}</b>
            <div className="meter" role="img" aria-label={pctText(r.rate)}><span className={rateTone(r.rate)} style={{ width: `${r.rate ?? 0}%` }} /></div>
            <small className="muted">{r.doneWorkdays}/{r.dueDays} ngày</small></div></td>
          <td className="num">{r.total}</td><td className="num">{r.correct}</td><td className="num">{r.wrong}</td>
          <td className="num">{pctText(r.accuracy)}</td><td className="num">{r.streak}</td>
          <td>{fmtDate(r.lastDone)}</td><td className="num">{r.missed}</td>
          <td><Chip tone={LEVELS[r.level].tone}>{LEVELS[r.level].label}</Chip></td>
          <td className="actions"><button className="btn btn-link" onClick={() => onOpen(r.userId)}>Chi tiết</button></td>
        </tr>)}
        {shown.length === 0 && <tr><td className="empty" colSpan={COLS.length + 2}>Không có nhân viên phù hợp.</td></tr>}
      </tbody>
    </table></div></div>
  </section>;
}

// ---------- Vinh danh ----------
const HONORS = [
  ['diligent', 'Chăm chỉ nhất', v => `${v}%`, 'Chuyên cần cao nhất (từ 3 ngày đến hạn)'],
  ['streak', 'Chuỗi dài nhất', v => `${v} ngày`, 'Đang giữ chuỗi liên tiếp'],
  ['accurate', 'Chính xác nhất', v => `${v}%`, 'Tỷ lệ đúng cao nhất (từ 5 ngày luyện)'],
  ['improved', 'Tiến bộ nhất', v => `+${v} điểm %`, 'Tỷ lệ đúng tăng so với kỳ trước']
];

function Honors({ honors }) {
  return <div className="honors">{HONORS.map(([key, title, fmt, hint]) => <div key={key} className="panel panel-body honor">
    <h3><Trophy />{title}</h3><small className="muted">{hint}</small>
    {honors[key].length === 0 ? <p className="muted">Chưa có dữ liệu</p>
      : <ol>{honors[key].map(h => <li key={h.userId}><span>{h.fullName}</span><b>{fmt(h.value)}</b></li>)}</ol>}
  </div>)}</div>;
}

// ---------- Màn chính ----------
export default function DailyReport() {
  const [preset, setPreset] = useState('month');
  const [range, setRange] = useState(() => PRESETS[1][2](vnToday()));
  const [groupId, setGroupId] = useState('');
  const [groups, setGroups] = useState([]);
  const [view, setView] = useState('people');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const params = useMemo(() => ({ from: range[0], to: range[1], groupId }), [range, groupId]);

  useEffect(() => { api('/groups').then(d => setGroups(d.groups)).catch(() => {}); }, []);
  useEffect(() => {
    setData(null); setError('');
    api(`/daily/report?${qs(params)}`).then(setData).catch(e => setError(e.message));
  }, [params]);

  const pick = key => { setPreset(key); const p = PRESETS.find(x => x[0] === key)[2]; if (p) setRange(p(vnToday())); };
  if (detail) return <UserDetail id={detail} params={params} onBack={() => setDetail(null)} />;

  const s = data?.summary;
  const needNudge = s ? s.levels.NUDGE + s.levels.GHOST : 0;
  return <div className="stack">
    <section className="panel">
      <div className="panel-head"><div><h2>Kết quả luyện hàng ngày</h2>
        <p>Chỉ tính bài đã hoàn thành của nhân viên đang hoạt động. Báo cáo dùng để rèn luyện và nhắc nhở, không dùng chấm kỷ luật.</p></div></div>
      <div className="panel-body">
        <div className="toolbar">
          <div className="seg" role="group" aria-label="Kỳ báo cáo">
            {PRESETS.map(([k, label]) => <button key={k} className={preset === k ? 'on' : ''} aria-pressed={preset === k} onClick={() => pick(k)}>{label}</button>)}
          </div>
          {preset === 'custom' && <>
            <label className="field-inline">Từ<input type="date" value={range[0]} max={range[1]} onChange={e => e.target.value && setRange([e.target.value, range[1]])} /></label>
            <label className="field-inline">Đến<input type="date" value={range[1]} min={range[0]} onChange={e => e.target.value && setRange([range[0], e.target.value])} /></label>
          </>}
          <select value={groupId} onChange={e => setGroupId(e.target.value)} aria-label="Lọc theo nhóm">
            <option value="">Tất cả nhân viên</option>
            {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <a className="btn btn-secondary btn-sm" href={`/api/daily/report/export.csv?${qs(params)}`} download><Download />CSV theo nhân viên</a>
          <a className="btn btn-secondary btn-sm" href={`/api/daily/report/answers.csv?${qs(params)}`} download title="Mỗi dòng một câu trả lời, dùng cho Excel / Power BI"><Download />CSV từng câu trả lời</a>
        </div>
        {data && <p className="muted">Kỳ {fmtFull(data.from)} – {fmtFull(data.end)}{data.end < data.to ? ' (đến hôm nay)' : ''}</p>}
      </div>
    </section>

    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {!data && !error && <p className="muted">Đang tải…</p>}
    {data && <>
      <div className="admin-cards">
        <div className="panel panel-body"><span className="muted">Đã tham gia</span><b className="big-num">{s.participated}/{s.employeeCount}</b>
          <span className="muted">{pctText(s.participationRate)} nhân viên có ít nhất 1 bài trong kỳ</span></div>
        <div className="panel panel-body"><span className="muted">Chuyên cần chung</span><b className="big-num">{pctText(s.attendanceRate)}</b>
          <span className="muted">Ngày làm việc đã luyện / đến hạn</span></div>
        <div className="panel panel-body"><span className="muted">Tỷ lệ đúng chung</span><b className="big-num">{pctText(s.accuracy)}</b>
          <span className="muted">{s.totalCorrect}/{s.totalAnswered} câu</span></div>
        <div className="panel panel-body"><span className="muted">Cần nhắc / gọi hồn</span><b className="big-num">{needNudge}</b>
          <span className="muted">{s.levels.GHOST} cần gọi hồn · {s.levels.NUDGE} cần nhắc</span></div>
      </div>
      <Honors honors={data.honors} />
      <div className="seg seg-wide" role="tablist" aria-label="Chế độ xem">
        {[['people', 'Theo nhân viên'], ['nudge', `Cần nhắc (${data.rows.filter(r => r.missed > 0).length})`], ['questions', 'Theo câu hỏi']].map(([id, label]) =>
          <button key={id} role="tab" aria-selected={view === id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>{label}</button>)}
      </div>
      {view === 'people' && <Table rows={data.rows} onOpen={setDetail} />}
      {view === 'nudge' && <NudgeList rows={data.rows} onOpen={setDetail} />}
      {view === 'questions' && <QuestionsView params={params} />}
    </>}
  </div>;
}
