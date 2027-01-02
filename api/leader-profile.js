// Vercel Serverless Function: /api/leader-profile
// Handles Leader Profile Onboarding for "Hệ thống Khánh Vân — Khu vực HCM69":
// 1. Direct-to-Supabase HD photo signed upload URLs (bypasses 4.5MB Vercel serverless payload limit)
// 2. Private JSON storage in Supabase bucket `leader-submissions` (upsert by phone + immutable history)
// 3. Self-service lookup by phone (so leaders can edit/replace photos anytime)
// 4. Summary listing for internal review & automated page generation

import crypto from 'crypto';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://paaphwfpoiiowmthxtlp.supabase.co';
const SUPABASE_KEY = (process.env.SUPABASE_KEY || '').trim();
const PORTRAIT_BUCKET = 'leader-portraits';
const SUBMISSION_BUCKET = 'leader-submissions';
const ADMIN_VIEW_KEY = (process.env.LEADER_ADMIN_KEY || '').trim();

const ALLOWED_ORIGINS = new Set([
  'https://www.khanhvanfinance.com',
  'https://khanhvanfinance.com',
  'http://localhost:5173',
  'http://localhost:3000',
]);

function isAdminKeyValid(req) {
  if (!ADMIN_VIEW_KEY) return false;
  const candidate = String(
    req.headers?.['x-admin-key'] || req.query?.key || req.body?.adminKey || ''
  ).trim();
  if (!candidate) return false;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(ADMIN_VIEW_KEY, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isAllowedPortraitUrl(rawUrl = '') {
  const u = String(rawUrl || '').trim();
  if (!u || /[<>"'\s]/.test(u)) return false;
  const expectedPrefix = `${SUPABASE_URL}/storage/v1/object/public/${PORTRAIT_BUCKET}/`;
  if (u.startsWith(expectedPrefix)) {
    const rest = u.slice(expectedPrefix.length);
    return /^(portraits|gallery)\/[A-Za-z0-9._-]+$/.test(rest);
  }
  if (u.startsWith('/images/leaders/')) {
    return /^\/images\/leaders\/[A-Za-z0-9/._-]+$/.test(u) && !u.includes('..');
  }
  return false;
}
// Internal Telegram notification to Andy's chat (never disturbs customer lead group -5171790211)
const PERSONAL_TEST_CHAT_ID = (process.env.TELEGRAM_TEST_CHAT_ID || '').trim();
const PERSONAL_TEST_BOT_TOKEN = (process.env.TELEGRAM_TEST_BOT_TOKEN || '').trim();

// Lightweight per-instance IP rate limiter against phone-lookup enumeration & upload spam
const rateBuckets = new Map();
function checkRateLimit(req, bucketName, maxPerWindow = 15, windowMs = 60_000) {
  const ip =
    String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
      .split(',')[0]
      .trim() || 'unknown';
  const now = Date.now();
  const key = `${bucketName}:${ip}`;
  const entry = rateBuckets.get(key);
  if (!entry || now - entry.windowStart > windowMs) {
    rateBuckets.set(key, { windowStart: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= maxPerWindow;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function normalizeUnitCode(raw = '') {
  return String(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function hashEditPin(pin = '', cleanPhone = '') {
  const normalizedPin = String(pin).trim();
  const secret = ADMIN_VIEW_KEY || SUPABASE_KEY || 'kv-gpg-pin-hmac';
  return crypto
    .createHmac('sha256', secret)
    .update(`${cleanPhone}:${normalizedPin}`)
    .digest('hex');
}

function verifyEditPin(pin = '', cleanPhone = '', expectedHex = '') {
  if (!pin || !expectedHex) return false;
  const candidateHex = hashEditPin(pin, cleanPhone);
  if (candidateHex.length !== expectedHex.length) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(candidateHex, 'hex'),
      Buffer.from(expectedHex, 'hex')
    );
  } catch (cmpErr) {
    console.warn('PIN compare error:', cmpErr?.message);
    return false;
  }
}

function sanitizePublicProfile(record) {
  if (!record || typeof record !== 'object') return null;
  const { pinHash, ...safe } = record;
  void pinHash;
  return safe;
}

function normalizePhone(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length >= 11) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

function slugifyAscii(str = '') {
  return (
    String(str)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'leader'
  );
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function supabaseHeaders(extra = {}) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    ...extra,
  };
}

async function readExistingSubmission(cleanPhone) {
  const res = await fetchWithTimeout(
    `${SUPABASE_URL}/storage/v1/object/${SUBMISSION_BUCKET}/profiles/${cleanPhone}.json`,
    { headers: supabaseHeaders() },
    8000
  );
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch (parseErr) {
    console.warn('Invalid JSON in leader submission:', cleanPhone, parseErr?.message);
    return null;
  }
}

async function putSubmissionObject(objectPath, dataObj) {
  const res = await fetchWithTimeout(
    `${SUPABASE_URL}/storage/v1/object/${SUBMISSION_BUCKET}/${objectPath}`,
    {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        'x-upsert': 'true',
      }),
      body: JSON.stringify(dataObj, null, 2),
    },
    8000
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Storage write failed (${res.status}): ${errText}`);
  }
  return res.json().catch(() => ({ ok: true }));
}

async function sendInternalTelegram(text) {
  if (!PERSONAL_TEST_BOT_TOKEN || !PERSONAL_TEST_CHAT_ID) return false;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${PERSONAL_TEST_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: PERSONAL_TEST_CHAT_ID,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: false,
        }),
        signal: controller.signal,
      }
    );
    return res.ok;
  } catch (err) {
    console.error('Telegram notify error:', err.message);
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function backupToPostgresNotes(record) {
  try {
    const res = await fetchWithTimeout(
      `${SUPABASE_URL}/rest/v1/pa_notes`,
      {
        method: 'POST',
        headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          category: 'Ho_So_Leader_HCM69',
          title: `[Leader HCM69] ${record.displayName} - ${record.phone} (v${record.revision || 1})`,
          content: JSON.stringify(record),
          is_archived: true,
        }),
      },
      8000
    );
    return res.ok;
  } catch (err) {
    console.error('Postgres backup note error:', err.message);
    return false;
  }
}

export default async function handler(req, res) {
  const origin = String(req.headers?.origin || '');
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-key');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (!SUPABASE_KEY) {
    return res.status(500).json({
      ok: false,
      error: 'Missing SUPABASE_KEY environment variable on server.',
    });
  }

  try {
    // =========================================================================
    // GET ACTIONS: health | lookup | list
    // =========================================================================
    if (req.method === 'GET') {
      const action = String(req.query?.action || 'health');

      if (action === 'health') {
        return res.status(200).json({ ok: true });
      }

      if (action === 'lookup') {
        if (!checkRateLimit(req, 'lookup', 6, 10 * 60_000)) {
          return res.status(429).json({
            ok: false,
            error: 'Bạn đã tra cứu quá số lần cho phép. Vui lòng đợi 10 phút rồi thử lại nhé.',
          });
        }
        const cleanPhone = normalizePhone(req.query?.phone || '');
        if (cleanPhone.length < 9 || cleanPhone.length > 12) {
          return res.status(400).json({
            ok: false,
            error: 'Số điện thoại không hợp lệ.',
          });
        }
        const existing = await readExistingSubmission(cleanPhone);
        if (!existing) {
          return res.status(200).json({
            ok: true,
            found: false,
            profile: null,
          });
        }

        const adminBypass = isAdminKeyValid(req);

        if (!adminBypass) {
          if (existing.pinHash) {
            const suppliedPin = String(req.query?.pin || '').trim();
            if (!verifyEditPin(suppliedPin, cleanPhone, existing.pinHash)) {
              return res.status(403).json({
                ok: false,
                requiresPin: true,
                error:
                  'Hồ sơ này được bảo vệ bằng Mã PIN cá nhân. Vui lòng nhập đúng Mã PIN bạn đã đặt để tải lại hồ sơ.',
              });
            }
          } else {
            return res.status(403).json({
              ok: false,
              requiresPin: true,
              error:
                'Hồ sơ đợt đầu này đang được khóa bảo vệ an toàn. Vui lòng nhắn Ban Điều Hành (Trà My / Khánh Vân) để cấp Mã PIN cá nhân trước khi chỉnh sửa nhé.',
            });
          }
        }

        return res.status(200).json({
          ok: true,
          found: true,
          legacyNeedsNewPin: !existing.pinHash,
          profile: sanitizePublicProfile(existing),
        });
      }

      if (action === 'list') {
        if (!checkRateLimit(req, 'admin-list', 10, 10 * 60_000)) {
          return res.status(429).json({
            ok: false,
            error: 'Quá nhiều yêu cầu xác thực, vui lòng thử lại sau ít phút.',
          });
        }
        if (!isAdminKeyValid(req)) {
          return res.status(403).json({
            ok: false,
            error: 'Vui lòng nhập đúng mã quản trị nội bộ để xem danh sách hồ sơ.',
          });
        }

        const listRes = await fetchWithTimeout(
          `${SUPABASE_URL}/storage/v1/object/list/${SUBMISSION_BUCKET}`,
          {
            method: 'POST',
            headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              prefix: 'profiles/',
              limit: 200,
              offset: 0,
              sortBy: { column: 'updated_at', order: 'desc' },
            }),
          },
          8000
        );

        if (!listRes.ok) {
          const errText = await listRes.text().catch(() => '');
          console.error('Leader list storage error:', listRes.status, errText);
          return res.status(502).json({
            ok: false,
            error: 'Không thể tải danh sách hồ sơ lúc này, vui lòng thử lại sau ít phút.',
          });
        }

        const items = (await listRes.json()) || [];
        const jsonFiles = items.filter(
          (item) => item?.name && item.name.endsWith('.json')
        );

        const storageProfiles = (
          await Promise.all(
            jsonFiles.map(async (item) => {
              const fileRes = await fetchWithTimeout(
                `${SUPABASE_URL}/storage/v1/object/${SUBMISSION_BUCKET}/profiles/${item.name}`,
                { headers: supabaseHeaders() },
                8000
              );
              if (!fileRes.ok) return null;
              return fileRes.json().catch(() => null);
            })
          )
        ).filter(Boolean);

        // Merge fallback backup records from PostgreSQL `pa_notes` if any phone is missing in Storage
        const byPhone = new Map();
        for (const p of storageProfiles) {
          if (p?.phone) byPhone.set(p.phone, sanitizePublicProfile(p));
        }
        try {
          const notesRes = await fetchWithTimeout(
            `${SUPABASE_URL}/rest/v1/pa_notes?category=eq.Ho_So_Leader_HCM69&order=id.desc&limit=200`,
            { headers: supabaseHeaders() },
            8000
          );
          if (notesRes.ok) {
            const notes = (await notesRes.json()) || [];
            for (const n of notes) {
              try {
                const parsed = JSON.parse(n.content || '{}');
                if (parsed?.phone && !byPhone.has(parsed.phone)) {
                  byPhone.set(parsed.phone, sanitizePublicProfile(parsed));
                }
              } catch (noteParseErr) {
                console.warn('Skipped malformed backup note:', noteParseErr?.message);
              }
            }
          }
        } catch (notesFetchErr) {
          console.warn('Fallback pa_notes fetch skipped:', notesFetchErr?.message);
        }

        const profiles = Array.from(byPhone.values()).sort((a, b) =>
          String(b.updatedAt || b.createdAt || '').localeCompare(
            String(a.updatedAt || a.createdAt || '')
          )
        );

        return res.status(200).json({
          ok: true,
          count: profiles.length,
          profiles,
        });
      }

      return res.status(400).json({ ok: false, error: 'Unknown GET action' });
    }

    // =========================================================================
    // POST ACTIONS: sign-upload | submit
    // =========================================================================
    if (req.method === 'POST') {
      const body = req.body || {};
      const action = String(body.action || '');

      if (action === 'sign-upload') {
        if (!checkRateLimit(req, 'sign-upload', 8, 10 * 60_000)) {
          return res.status(429).json({
            ok: false,
            error: 'Bạn tải ảnh quá nhanh, vui lòng đợi ít phút rồi thử lại nhé.',
          });
        }
        const fileSize = Number(body.fileSize || 0);
        if (fileSize > 15 * 1024 * 1024) {
          return res.status(413).json({
            ok: false,
            error: 'Ảnh vượt quá dung lượng 15MB cho phép. Vui lòng chọn ảnh nhẹ hơn nhé.',
          });
        }
        const rawName = String(body.fileName || 'portrait.jpg');
        const contentType = String(body.contentType || 'image/jpeg').toLowerCase();
        const allowedMime = new Set([
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/webp',
          'image/heic',
          'image/heif',
        ]);
        if (!allowedMime.has(contentType)) {
          return res.status(400).json({
            ok: false,
            error: 'Chỉ hỗ trợ định dạng ảnh chuẩn (JPG, PNG, WEBP, HEIC).',
          });
        }
        const kind = body.kind === 'extra' ? 'gallery' : 'portraits';
        const leaderHint = slugifyAscii(body.leaderName || 'leader');

        const extMatch = rawName.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
        const allowedExts = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif']);
        let ext = extMatch ? extMatch[1] : 'jpg';
        if (!allowedExts.has(ext)) {
          if (contentType.includes('png')) ext = 'png';
          else if (contentType.includes('webp')) ext = 'webp';
          else if (contentType.includes('heic')) ext = 'heic';
          else ext = 'jpg';
        }

        const rand = Math.random().toString(36).slice(2, 8);
        const objectPath = `${kind}/${Date.now()}-${leaderHint}-${rand}.${ext}`;

        const signRes = await fetchWithTimeout(
          `${SUPABASE_URL}/storage/v1/object/upload/sign/${PORTRAIT_BUCKET}/${objectPath}`,
          {
            method: 'POST',
            headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({}),
          },
          8000
        );

        if (!signRes.ok) {
          const errText = await signRes.text().catch(() => '');
          console.error('Sign upload storage error:', signRes.status, errText);
          return res.status(502).json({
            ok: false,
            error: 'Không thể khởi tạo đường dẫn tải ảnh lúc này, vui lòng thử lại sau ít phút.',
          });
        }

        const signData = await signRes.json();
        const relUrl = String(signData.url || '');
        const uploadUrl = relUrl.startsWith('/')
          ? `${SUPABASE_URL}/storage/v1${relUrl}`
          : `${SUPABASE_URL}/storage/v1/${relUrl}`;
        const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${PORTRAIT_BUCKET}/${objectPath}`;

        return res.status(200).json({
          ok: true,
          uploadUrl,
          publicUrl,
          path: objectPath,
        });
      }

      if (action === 'submit') {
        if (!checkRateLimit(req, 'submit', 8, 10 * 60_000)) {
          return res.status(429).json({
            ok: false,
            error: 'Bạn vừa gửi hồ sơ liên tiếp nhiều lần. Vui lòng đợi ít phút rồi thử lại nhé.',
          });
        }
        const raw = body.profile || {};
        const editPin = String(body.editPin || '').trim();
        const adminBypass = isAdminKeyValid(req);
        const displayName = String(raw.displayName || '').trim().slice(0, 120);
        const fullName = String(raw.fullName || displayName).trim().slice(0, 140);
        const cleanPhone = normalizePhone(raw.phone || '');
        const roleCode = String(raw.roleCode || '').trim().slice(0, 20);
        const roleTitle = String(raw.roleTitle || '').trim().slice(0, 160);
        const unitCode = String(raw.unitCode || '').trim().slice(0, 40);
        const directLeader = String(raw.directLeader || '').trim().slice(0, 140);
        const joinedYear = String(raw.joinedYear || '').trim().slice(0, 20);
        const experienceSummary = String(raw.experienceSummary || '').trim().slice(0, 200);
        const priorBackground = String(raw.priorBackground || '').trim().slice(0, 400);
        const achievements = Array.isArray(raw.achievements)
          ? raw.achievements.map((s) => String(s).trim().slice(0, 80)).filter(Boolean).slice(0, 16)
          : [];
        const strengthsNote = String(raw.strengthsNote || '').trim().slice(0, 500);
        const story = String(raw.story || '').trim().slice(0, 3000);
        const quote = String(raw.quote || '').trim().slice(0, 400);
        const facebookUrl = String(raw.facebookUrl || '').trim().slice(0, 300);
        const portraitUrl = String(raw.portraitUrl || '').trim().slice(0, 500);
        const extraPhotos = Array.isArray(raw.extraPhotos)
          ? raw.extraPhotos.map((u) => String(u).trim().slice(0, 500)).filter(Boolean).slice(0, 4)
          : [];
        const isTest = Boolean(body.isTest);

        if (!displayName) {
          return res.status(400).json({ ok: false, error: 'Vui lòng nhập Tên hiển thị.' });
        }
        if (cleanPhone.length < 9 || cleanPhone.length > 12) {
          return res.status(400).json({ ok: false, error: 'Vui lòng nhập Số điện thoại / Zalo hợp lệ.' });
        }
        if (!roleTitle) {
          return res.status(400).json({ ok: false, error: 'Vui lòng chọn hoặc nhập Chức danh hiện tại.' });
        }
        if (!portraitUrl || !isAllowedPortraitUrl(portraitUrl)) {
          return res.status(400).json({
            ok: false,
            error: 'Đường dẫn ảnh chân dung không hợp lệ. Vui lòng tải ảnh trực tiếp từ biểu mẫu.',
          });
        }
        if (extraPhotos.some((u) => !isAllowedPortraitUrl(u))) {
          return res.status(400).json({
            ok: false,
            error: 'Một trong các ảnh phụ có đường dẫn không hợp lệ. Vui lòng tải lại trực tiếp từ biểu mẫu.',
          });
        }

        const nowIso = new Date().toISOString();
        const existing = isTest ? null : await readExistingSubmission(cleanPhone);

        let nextPinHash = existing?.pinHash || '';
        if (!isTest && !adminBypass) {
          if (!existing) {
            if (editPin.length < 4 || editPin.length > 8) {
              return res.status(400).json({
                ok: false,
                requiresPin: true,
                error:
                  'Vui lòng đặt Mã PIN bảo mật cá nhân (4–8 ký tự, VD: 4 chữ số) ở mục 01 để bảo vệ hồ sơ của bạn.',
              });
            }
            nextPinHash = hashEditPin(editPin, cleanPhone);
          } else if (existing.pinHash) {
            if (!verifyEditPin(editPin, cleanPhone, existing.pinHash)) {
              return res.status(403).json({
                ok: false,
                requiresPin: true,
                error:
                  'Số điện thoại này đã có hồ sơ trên hệ thống. Vui lòng nhập đúng Mã PIN cá nhân bạn đã đặt để cập nhật.',
              });
            }
          } else {
            return res.status(403).json({
              ok: false,
              requiresPin: true,
              error:
                'Số điện thoại này đã có hồ sơ đợt đầu trên hệ thống. Để bảo mật thông tin, vui lòng nhắn Ban Điều Hành (Trà My / Khánh Vân) cấp Mã PIN cá nhân trước khi cập nhật nhé.',
            });
          }
        } else if (!isTest && adminBypass && editPin.length >= 4 && editPin.length <= 8) {
          nextPinHash = hashEditPin(editPin, cleanPhone);
        }

        const revision = existing ? Number(existing.revision || 1) + 1 : 1;

        const record = {
          id: `${slugifyAscii(displayName)}-${cleanPhone.slice(-4)}`,
          displayName,
          fullName,
          phone: cleanPhone,
          roleCode,
          roleTitle,
          unitCode,
          directLeader,
          joinedYear,
          experienceSummary,
          priorBackground,
          achievements,
          strengthsNote,
          story,
          quote,
          facebookUrl,
          portraitUrl,
          extraPhotos,
          ...(nextPinHash ? { pinHash: nextPinHash } : {}),
          revision,
          createdAt: existing?.createdAt || nowIso,
          updatedAt: nowIso,
        };

        if (!isTest) {
          let storageSaved = false;
          try {
            await putSubmissionObject(`profiles/${cleanPhone}.json`, record);
            storageSaved = true;
            const safeTs = nowIso.replace(/[:.]/g, '-');
            await putSubmissionObject(
              `history/${safeTs}-${slugifyAscii(displayName)}-${cleanPhone}.json`,
              record
            );
          } catch (storageErr) {
            console.error('Primary storage write error:', storageErr.message);
          }
          const dbSaved = await backupToPostgresNotes(record);
          if (!storageSaved && !dbSaved) {
            throw new Error('Không thể lưu dữ liệu vào kho lưu trữ, vui lòng thử lại.');
          }
        }

        const storyPreview =
          story.length > 450 ? `${story.slice(0, 450)}...` : story;

        const tgTitle = isTest
          ? `🧪 <b>[TEST] HỒ SƠ LEADER VÙNG KHÁNH VÂN</b>`
          : existing
          ? `🔄 <b>CẬP NHẬT HỒ SƠ LEADER (Lần ${revision})</b>`
          : `✨ <b>HỒ SƠ LEADER MỚI — HỆ THỐNG VÙNG KHÁNH VÂN</b>`;

        const tgMsg =
          `${tgTitle}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `👤 <b>Tên hiển thị:</b> ${escapeHtml(displayName)}` +
          (fullName && fullName !== displayName ? ` (${escapeHtml(fullName)})` : '') +
          `\n` +
          `🏅 <b>Chức danh:</b> ${escapeHtml(roleCode ? `${roleCode} — ${roleTitle}` : roleTitle)}\n` +
          (unitCode || directLeader
            ? `🏢 <b>Đơn vị / Nhánh:</b> ${escapeHtml([unitCode, directLeader].filter(Boolean).join(' • '))}\n`
            : '') +
          `📞 <b>SĐT / Zalo:</b> <code>${escapeHtml(cleanPhone)}</code>\n` +
          (joinedYear || experienceSummary
            ? `⏳ <b>Kinh nghiệm:</b> ${escapeHtml([joinedYear ? `Manulife từ ${joinedYear}` : '', experienceSummary].filter(Boolean).join(' • '))}\n`
            : '') +
          (priorBackground ? `💼 <b>Nền tảng trước đó:</b> ${escapeHtml(priorBackground)}\n` : '') +
          (quote ? `💬 <b>Châm ngôn:</b> <i>"${escapeHtml(quote)}"</i>\n` : '') +
          (storyPreview ? `📖 <b>Câu chuyện:</b> ${escapeHtml(storyPreview)}\n` : '') +
          `🖼 <b>Ảnh chân dung HD:</b> <a href="${escapeHtml(portraitUrl)}">Mở xem ảnh gốc</a>` +
          (extraPhotos.length ? ` (+${extraPhotos.length} ảnh phụ)` : '') +
          `\n📋 <b>Trang tổng hợp:</b> https://www.khanhvanfinance.com/quan-ly-ho-so-leader`;

        await sendInternalTelegram(tgMsg);

        return res.status(200).json({
          ok: true,
          updated: Boolean(existing),
          revision,
          profile: sanitizePublicProfile(record),
        });
      }

      return res.status(400).json({ ok: false, error: 'Unknown POST action' });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('Leader profile API error:', err);
    return res.status(500).json({
      ok: false,
      error: err.message || 'Đã có lỗi máy chủ xảy ra, vui lòng thử lại.',
    });
  }
}
