// Nhận đồng bộ tài khoản từ Cổng phần mềm TTH (POST /api/dong-bo/nguoi-dung).
// Máy chủ này nằm ngoài mạng nội bộ nên xác thực bằng khoá bí mật dùng chung (TTH_KHOA_DONG_BO, >= 32 ký tự);
// chưa đặt khoá thì coi như không có đường dẫn này. Quyền của khoá được giữ ở mức hẹp nhất:
// chỉ tạo tài khoản Nhân viên và khoá tài khoản, không mở khoá, không đổi vai trò, không đụng Super Admin.
import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db.js';
import { audit } from '../audit.js';
import { hashPassword } from '../password.js';

export const syncRouter = Router();

// Chỉ đếm lần thất bại, để chặn dò khoá mà không chặn đồng bộ hàng loạt.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Quá nhiều lần thử, vui lòng thử lại sau' }
});

const digest = s => crypto.createHash('sha256').update(s).digest();

function requireSyncKey(req, res, next) {
  const key = (process.env.TTH_KHOA_DONG_BO || '').trim();
  if (key.length < 32) return res.status(404).json({ error: 'Không tìm thấy' });
  const given = /^Bearer (.+)$/.exec(req.get('authorization') || '')?.[1] ?? '';
  if (!crypto.timingSafeEqual(digest(given), digest(key))) return res.status(401).json({ error: 'Khoá đồng bộ không đúng' });
  next();
}

const bodySchema = z.object({
  ma_nv: z.string().regex(/^\d{6}$/, 'Mã nhân viên gồm 6 chữ số'),
  ho_ten: z.string().trim().max(100).default(''),
  ngung: z.boolean().default(false),
  khoa_moi: z.boolean().default(true),
  chi_cap_nhat: z.boolean().default(false)
});

syncRouter.post('/nguoi-dung', limiter, requireSyncKey, async (req, res, next) => {
  try {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
    const d = parsed.data;
    const existing = await prisma.user.findUnique({ where: { username: d.ma_nv } });

    if (existing) {
      if (d.ngung && existing.status === 'ACTIVE' && existing.role !== 'SUPER_ADMIN') {
        await prisma.user.update({ where: { id: existing.id }, data: { status: 'LOCKED', tokenVersion: { increment: 1 } } });
        await audit(req, 'USER_UPDATED', { actor: null, targetType: 'User', targetId: existing.id, detail: `${d.ma_nv} status=LOCKED (Cổng phần mềm)` });
      }
      return res.json({ ket_qua: 'da_co' });
    }
    if (d.chi_cap_nhat) return res.json({ ket_qua: 'khong_co' });

    // Mật khẩu ngẫu nhiên không ai biết: quản trị đặt lại mật khẩu khi mở tài khoản cho người dùng.
    const user = await prisma.user.create({
      data: {
        username: d.ma_nv, fullName: d.ho_ten || d.ma_nv, role: 'EMPLOYEE',
        status: d.ngung || d.khoa_moi ? 'LOCKED' : 'ACTIVE',
        passwordHash: await hashPassword(crypto.randomBytes(32).toString('base64url')), mustChangePassword: true
      }
    });
    await audit(req, 'USER_CREATED', { actor: null, targetType: 'User', targetId: user.id, detail: `${user.username} (Cổng phần mềm, ${user.status})` });
    res.json({ ket_qua: 'da_tao' });
  } catch (e) {
    if (e.code === 'P2002') return res.json({ ket_qua: 'da_co' });
    next(e);
  }
});
