// Linh vật đổi theo ngày: Thứ 2 máy tính · Thứ 3 đồng xu · Thứ 4 bút chì · Thứ 5 mèo Thần Tài · Thứ 6 heo đất · Thứ 7, CN cú.
// mood: happy (bình thường) | cheer (mừng khi đúng) | oops (tiếc khi sai). Mỗi hình vẽ trong toạ độ gốc rồi thu về khung 100×100.
const INK = '#172b40', BLUSH = '#ff8aa0';

const KINDS = {
  calculator: {
    name: 'Máy tính bỏ túi', center: [113, 110],
    eyes: [[99, 74], [127, 74]], r: 4.5, mouth: [113, 87, 8], blush: [[90, 84], [136, 84]],
    body: <>
      <rect x="68" y="50" width="90" height="120" rx="12" fill="#00529c" />
      <rect x="77" y="58" width="72" height="42" rx="6" fill="#dff1ff" />
      <circle cx="89" cy="118" r="7" fill="#fff" /><circle cx="113" cy="118" r="7" fill="#fff" /><circle cx="137" cy="118" r="7" fill="#ffb800" />
      <circle cx="89" cy="140" r="7" fill="#fff" /><circle cx="113" cy="140" r="7" fill="#fff" /><circle cx="137" cy="140" r="7" fill="#ffb800" />
      <circle cx="89" cy="160" r="5" fill="#ffffff88" /><circle cx="113" cy="160" r="5" fill="#ffffff88" /><circle cx="137" cy="160" r="5" fill="#ffffff88" />
    </>
  },
  coin: {
    name: 'Đồng xu vàng', center: [340, 112],
    eyes: [[322, 104], [358, 104]], r: 5, mouth: [340, 123, 13], blush: [[311, 118], [369, 118]],
    body: <>
      <circle cx="340" cy="112" r="56" fill="#ffc61f" stroke="#d99a00" strokeWidth="4" />
      <circle cx="340" cy="112" r="44" fill="none" stroke="#e8ac00" strokeWidth="2" />
      <path d="M310 80 Q318 68 332 66" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      <path d="M404 62 L404 78 M396 70 L412 70" stroke="#ffb800" strokeWidth="3" strokeLinecap="round" />
      <path d="M270 150 L270 162 M264 156 L276 156" stroke="#ffb800" strokeWidth="3" strokeLinecap="round" />
    </>
  },
  pencil: {
    name: 'Bút chì', center: [567, 112],
    eyes: [[556, 102], [578, 102]], r: 4.5, mouth: [567, 117, 8], blush: [[549, 114], [585, 114]],
    body: <>
      <rect x="541" y="38" width="52" height="24" rx="8" fill="#ff8aa0" />
      <rect x="541" y="60" width="52" height="12" fill="#c6ccd3" />
      <rect x="541" y="72" width="52" height="88" fill="#ffb800" />
      <rect x="558" y="72" width="18" height="88" fill="#ffc94a" />
      <polygon points="541,160 593,160 567,186" fill="#f5d6a8" />
      <polygon points="559,175 575,175 567,186" fill={INK} />
    </>
  },
  cat: {
    name: 'Mèo Thần Tài', center: [118, 338],
    eyes: [[99, 320], [127, 320]], r: 4, mouth: [113, 340, 6], blush: [[90, 336], [136, 336]],
    body: <>
      <ellipse cx="113" cy="372" rx="38" ry="30" fill="#fff" stroke="#d5dee8" strokeWidth="2" />
      <polygon points="79,308 90,276 108,298" fill="#fff" stroke="#d5dee8" strokeWidth="2" />
      <polygon points="147,308 136,276 118,298" fill="#fff" stroke="#d5dee8" strokeWidth="2" />
      <polygon points="86,302 91,287 100,297" fill="#ffb3c1" /><polygon points="140,302 135,287 126,297" fill="#ffb3c1" />
      <circle cx="113" cy="325" r="40" fill="#fff" stroke="#d5dee8" strokeWidth="2" />
      <ellipse cx="113" cy="332" rx="4" ry="3" fill={BLUSH} />
      <path d="M84 330 L70 327 M84 336 L70 338 M142 330 L156 327 M142 336 L156 338" stroke="#c6ccd3" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="88" y="358" width="50" height="8" rx="4" fill="#e5484d" />
      <circle cx="113" cy="370" r="6" fill="#ffc61f" stroke="#d99a00" strokeWidth="1.5" />
      <ellipse cx="156" cy="352" rx="9" ry="18" fill="#fff" stroke="#d5dee8" strokeWidth="2" />
      <circle cx="160" cy="324" r="14" fill="#ffc61f" stroke="#d99a00" strokeWidth="2.5" />
      <path d="M156 324 L164 324 M160 319 L160 329" stroke="#d99a00" strokeWidth="2" strokeLinecap="round" />
    </>
  },
  pig: {
    name: 'Heo đất', center: [340, 326],
    eyes: [[326, 330], [352, 330]], r: 4.5, mouth: [339, 352, 9], blush: [[316, 344], [362, 344]],
    body: <>
      <rect x="300" y="365" width="14" height="22" rx="5" fill="#ff7f9a" /><rect x="366" y="365" width="14" height="22" rx="5" fill="#ff7f9a" />
      <ellipse cx="340" cy="342" rx="58" ry="42" fill="#ff9db1" />
      <polygon points="300,312 306,290 324,306" fill="#ff7f9a" /><polygon points="380,312 374,290 356,306" fill="#ff7f9a" />
      <rect x="326" y="300" width="28" height="6" rx="3" fill="#b5415a" />
      <circle cx="340" cy="280" r="12" fill="#ffc61f" stroke="#d99a00" strokeWidth="2.5" />
      <ellipse cx="384" cy="350" rx="15" ry="11" fill="#ff7f9a" />
      <circle cx="379" cy="350" r="2.5" fill="#b5415a" /><circle cx="389" cy="350" r="2.5" fill="#b5415a" />
      <path d="M284 336 Q272 326 280 316 Q288 308 282 300" fill="none" stroke="#ff7f9a" strokeWidth="4" strokeLinecap="round" />
    </>
  },
  owl: {
    name: 'Cú thông thái', center: [567, 341],
    eyes: [[550, 328], [584, 328]], r: 7, mouth: null, blush: [[534, 346], [600, 346]],
    body: <>
      <ellipse cx="567" cy="342" rx="46" ry="56" fill="#a67c52" />
      <ellipse cx="567" cy="356" rx="30" ry="38" fill="#f3dfc1" />
      <circle cx="548" cy="326" r="16" fill="#fff" /><circle cx="586" cy="326" r="16" fill="#fff" />
      <polygon points="560,342 574,342 567,354" fill="#ffb800" />
      <polygon points="522,298 567,278 612,298 567,318" fill={INK} />
      <rect x="545" y="302" width="44" height="12" fill={INK} />
      <path d="M606 300 L606 326" stroke="#ffc61f" strokeWidth="3" strokeLinecap="round" />
      <circle cx="606" cy="328" r="4" fill="#ffc61f" />
      <ellipse cx="552" cy="400" rx="9" ry="4" fill="#ff9a3c" /><ellipse cx="582" cy="400" rx="9" ry="4" fill="#ff9a3c" />
    </>
  }
};

// getDay(): 0 = Chủ nhật … 6 = Thứ 7
const BY_WEEKDAY = ['owl', 'calculator', 'coin', 'pencil', 'cat', 'pig', 'owl'];
export const mascotOfDay = (date = new Date()) => BY_WEEKDAY[date.getDay()];
export const mascotName = kind => KINDS[kind]?.name ?? '';

function Eye({ x, y, r, mood }) {
  if (mood === 'cheer') return <path d={`M${x - r - 1} ${y + 1} Q${x} ${y - r * 1.8} ${x + r + 1} ${y + 1}`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
  const rr = mood === 'oops' ? r * 0.8 : r;
  return <><circle cx={x} cy={y} r={rr} fill={INK} /><circle cx={x + rr * 0.35} cy={y - rr * 0.35} r={rr * 0.32} fill="#fff" /></>;
}

function Mouth({ m, mood }) {
  if (!m) return null;
  const [x, y, w] = m;
  if (mood === 'cheer') return <path d={`M${x - w} ${y} Q${x} ${y + w * 1.7} ${x + w} ${y} Z`} fill={INK} />;
  if (mood === 'oops') return <path d={`M${x - w * 0.7} ${y + 4} Q${x} ${y - 3} ${x + w * 0.7} ${y + 4}`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
  return <path d={`M${x - w} ${y} Q${x} ${y + w * 0.9} ${x + w} ${y}`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
}

export default function Mascot({ mood = 'happy', size = 96, kind = mascotOfDay() }) {
  const k = KINDS[kind] ?? KINDS.calculator;
  const [cx, cy] = k.center;
  const [e1, e2] = k.eyes;
  return <svg className={`mascot mascot-${mood}`} width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`Linh vật ${k.name}`}>
    <g transform={`translate(50 50) scale(0.62) translate(${-cx} ${-cy})`}>
      {k.body}
      {k.blush.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill={BLUSH} opacity="0.55" />)}
      <Eye x={e1[0]} y={e1[1]} r={k.r} mood={mood} /><Eye x={e2[0]} y={e2[1]} r={k.r} mood={mood} />
      <Mouth m={k.mouth} mood={mood} />
      {mood === 'oops' && <path d={`M${e2[0] + k.r + 10} ${e2[1] - 12} q5 9 0 12 q-5 -3 0 -12 Z`} fill="#7cc4ff" />}
      {mood === 'cheer' && <path d={`M${cx + 58} ${cy - 50} l0 12 M${cx + 52} ${cy - 44} l12 0`} stroke="#ffb800" strokeWidth="3" strokeLinecap="round" />}
    </g>
  </svg>;
}
