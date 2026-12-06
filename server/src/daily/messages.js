// Kho lời vinh danh và nhắc nhở cho "Luyện mỗi ngày" (hàm thuần, có test).
// {tên} = tên gọi (từ cuối của họ tên), {n} = số ngày làm việc chưa luyện, {chuỗi} = chuỗi ngày hiện tại.
// Quy tắc giọng điệu: đùa nhẹ, không so sánh hay mỉa mai nhân viên (không dùng "lười", "kém").

export const PRAISE = {
  FIRST: [
    'Chào mừng {tên} đến với hội luyện tay mỗi ngày! Bài đầu tiên xong rồi, 10 phút mà đã vững hơn hẳn. 🌱',
    'Khởi đầu suôn sẻ! {tên} vừa mở sổ bút toán đầu tiên của hành trình luyện tay. 📒'
  ],
  STREAK_3: [
    '{tên} ơi, 3 ngày liền rồi! Linh vật bắt đầu để ý bạn đấy 👀',
    'Ba ngày liên tiếp: thói quen đang nảy mầm. {tên} giữ nhịp nhé! 🌿'
  ],
  STREAK_7: [
    'Cả tuần không trượt buổi nào, {tên} kỷ luật như bút toán kết chuyển cuối kỳ! 🏅',
    '7 ngày liền! Sổ sách nhà bạn chắc cũng khớp như chuỗi ngày này. ✅'
  ],
  STREAK_14: [
    'Hai tuần liền! Kiểm toán viên gặp {tên} chắc cũng phải ngả mũ. 🎩',
    '14 ngày không đứt chuỗi: {tên} đã chính thức "đóng sổ" thói quen lười biếng… à nhầm, thói quen bỏ bê. 😄'
  ],
  STREAK_30: [
    '30 ngày liên tục! Chị Trang xin phép tự hào hơi lố một chút vì {tên}. 🏆',
    'Một tháng không nghỉ buổi luyện nào. {tên} xứng đáng được vinh danh trong sổ vàng của Tổng công ty! 👑'
  ],
  COMEBACK: [
    'Chào mừng trở lại, {tên}! Linh vật đã giữ ghế cho bạn mấy ngày nay đấy. 🤗',
    '{tên} quay lại rồi! Chuỗi mới bắt đầu từ hôm nay, mình cùng làm lại nhé. 💪'
  ],
  PERFECT: [
    'Đúng hết rồi! Câu hỏi nhìn {tên} mà run. 💯',
    'Điểm tuyệt đối! Kiểm toán viên gặp {tên} cũng phải xin chữ ký. ✍️',
    '{tên} vừa "khớp số" từng câu một: không lệch một đồng. 🎯'
  ],
  KEEP_TRYING: [
    'Sai không sao, bút toán điều chỉnh sinh ra là để dùng. Quan trọng là {tên} đã có mặt! 💪',
    'Hôm nay hơi khó nhưng {tên} đã không bỏ cuộc. Xem lại phần giải thích là ăn điểm ngay mai nhé. 📖'
  ],
  DONE: [
    'Xong bài hôm nay rồi, {tên} giỏi lắm! Hẹn gặp lại ngày mai. 👏',
    '10 phút mỗi ngày, kiến thức kế toán của {tên} dày thêm một lớp. 📚',
    'Hoàn thành! Linh vật xin gửi {tên} một cái ôm. 🤝'
  ],
  RANK1: [
    'Quán quân: số dư Có XP của {tên} lớn nhất công ty! 👑',
    '{tên} đang dẫn đầu bảng. Ai muốn vượt thì phải dậy sớm hơn! 🥇'
  ],
  RANK23: [
    'Sát nút ngôi đầu! {tên} chỉ cần thêm vài câu đúng là lên đỉnh. 🥈',
    '{tên} đang đứng trên bục vinh quang, giữ phong độ nhé! 🥉'
  ]
};

export const NUDGE = {
  M1: [
    'Hôm qua linh vật ngồi đợi {tên} mãi mà không thấy. Hôm nay bù nhé? 😉',
    'Chào {tên}! Bài luyện hôm qua vẫn đang chờ bạn. 10 câu thôi, 5 phút là xong!'
  ],
  M2: [
    'Xí hổ quá, {tên} đã quên luyện tay {n} ngày rồi! 🙈',
    '{n} ngày chưa gặp {tên} rồi nhé. Linh vật đã bắt đầu nhớ đấy! 🥺'
  ],
  M3_4: [
    'Chị Trang sẽ buồn lắm khi biết {tên} đã {n} ngày chưa luyện… Chỉ 10 câu thôi, 5 phút là xong! 🥹',
    '{tên} ơi, {n} ngày rồi! Mở bài hôm nay ra làm một lượt cho đỡ nhớ nhé. 📖'
  ],
  M5: [
    '{tên} ơi, chuỗi ngày của bạn đã tan như đá trong ly cà phê rồi ☕ Bắt đầu lại chuỗi mới ngay hôm nay nhé!',
    '{n} ngày không gặp! Hôm nay quay lại, mọi thứ vẫn còn đó, kể cả linh vật đang vẫy đuôi chào bạn. 🐾'
  ],
  NEVER: [
    'Linh vật chưa được làm quen với {tên}. Bấm "Bắt đầu" cái, bé hiền lắm! 🐣',
    '{tên} chưa thử bài luyện nào cả. 10 câu, 10 phút, thử một lần xem sao nhé! ✨'
  ]
};

export const tenOf = u => (u.fullName || u.username || '').trim().split(/\s+/).pop() ?? '';

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Chọn câu ổn định theo (người, ngày): tải lại trang không đổi câu, hôm sau sẽ đổi.
export const pick = (list, seed) => list[hash(seed) % list.length];

const fill = (text, vars) => text.replace(/\{(tên|n|chuỗi)\}/g, (_, k) => String(vars[k] ?? ''));

export function nudgeKind({ missed, never }) {
  if (missed <= 0) return null;
  if (never) return 'NEVER';
  if (missed === 1) return 'M1';
  if (missed === 2) return 'M2';
  if (missed <= 4) return 'M3_4';
  return 'M5';
}

// Lời khen sau khi hoàn thành bài hôm nay. Ưu tiên: mốc chuỗi > quay lại > điểm tuyệt đối > sai nhiều > chung.
export function praiseKind({ streak, longest, perfect, correct, total, firstEver }) {
  if ([30, 14, 7, 3].includes(streak)) return `STREAK_${streak}`;
  if (firstEver) return 'FIRST';
  if (streak === 1 && longest >= 3) return 'COMEBACK';
  if (perfect) return 'PERFECT';
  if (total > 0 && correct / total < 0.5) return 'KEEP_TRYING';
  return 'DONE';
}

export function messageFor(tone, kind, { user, seed, n = 0, streak = 0 }) {
  const list = (tone === 'praise' ? PRAISE : NUDGE)[kind];
  if (!list) return null;
  return fill(pick(list, `${user.id ?? user.username}:${seed}:${kind}`), { tên: tenOf(user), n, chuỗi: streak });
}

// Lời hiện trên màn "Hôm nay": khen sau khi xong bài, nhắc nhẹ nếu đang bỏ lỡ ngày làm việc. null = không hiện gì.
export function todayMessage({ user, today, finished, started, isWorkday, streak, longest, missed, never, correct, total, sessionsDone }) {
  if (finished) {
    const kind = praiseKind({ streak, longest, perfect: total > 0 && correct === total, correct, total, firstEver: sessionsDone === 1 });
    return { tone: 'praise', kind, text: messageFor('praise', kind, { user, seed: today, streak }) };
  }
  if (!isWorkday || started) return null;
  const kind = nudgeKind({ missed, never });
  return kind ? { tone: 'nudge', kind, text: messageFor('nudge', kind, { user, seed: today, n: missed }) } : null;
}
