// Vercel Serverless Function: /api/lead
// Captures Leads from both the Chatbot Quick Lead Form and the Main Website Contact Form (#lien-he)
// Saves to Supabase & sends instant alert to Telegram (@khanhvan_web_bot)

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://paaphwfpoiiowmthxtlp.supabase.co';
// All secrets are read from Vercel Environment Variables only (never hardcode keys in this public repo)
const SUPABASE_KEY = (process.env.SUPABASE_KEY || '').trim();
const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
// Lead alerts for real customers go to the shared Telegram group "Lead Web Chị Vân" (Andy + Chị Khánh Vân + team).
// Override with env TELEGRAM_LEAD_CHAT_IDS (comma-separated) if the group ever changes.
const LEAD_CHAT_IDS = (process.env.TELEGRAM_LEAD_CHAT_IDS || '-5171790211')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Personal Telegram routing for test messages (read strictly from Vercel Environment Variables)
const PERSONAL_TEST_CHAT_ID = (process.env.TELEGRAM_TEST_CHAT_ID || '').trim();
const PERSONAL_TEST_BOT_TOKEN = (process.env.TELEGRAM_TEST_BOT_TOKEN || '').trim();

// Short-window idempotency guard (prevents duplicate Telegram & DB rows on double-submit within 2 minutes)
const recentLeadsMemory = new Map();
const DEDUPE_WINDOW_MS = 2 * 60 * 1000;

// Per-IP rate limiter (max 8 lead submissions per 10 minutes per IP to prevent Telegram/DB flood)
const leadIpBuckets = new Map();
function checkLeadIpRateLimit(req, maxPerWindow = 8, windowMs = 10 * 60 * 1000) {
  const ip =
    String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
      .split(',')[0]
      .trim() || 'unknown';
  const now = Date.now();
  const entry = leadIpBuckets.get(ip);
  if (!entry || now - entry.windowStart > windowMs) {
    leadIpBuckets.set(ip, { windowStart: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= maxPerWindow;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function normalizeLeadPhone(rawPhone = '') {
  let digits = String(rawPhone).replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length >= 11) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

const ALLOWED_ORIGINS = new Set([
  'https://www.khanhvanfinance.com',
  'https://khanhvanfinance.com',
  'http://localhost:5173',
  'http://localhost:3000',
]);

// Test-lead per-IP rate limiter (prevents attackers using isTest:true to bomb Andy's personal Telegram)
const testLeadIpBuckets = new Map();
function checkTestLeadIpRateLimit(req, maxPerWindow = 3, windowMs = 10 * 60 * 1000) {
  const ip =
    String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
      .split(',')[0]
      .trim() || 'unknown';
  const now = Date.now();
  const entry = testLeadIpBuckets.get(ip);
  if (!entry || now - entry.windowStart > windowMs) {
    testLeadIpBuckets.set(ip, { windowStart: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= maxPerWindow;
}

async function isDuplicateLeadSubmission(rawPhone = '', source = '', skipDbCheck = false) {
  const digits = normalizeLeadPhone(rawPhone);
  if (digits.length < 9) return false;
  const memKey = `${digits}:${source}:${skipDbCheck ? 'test' : 'real'}`;
  const now = Date.now();
  const prevTs = recentLeadsMemory.get(memKey);
  if (prevTs && now - prevTs < DEDUPE_WINDOW_MS) {
    return true;
  }

  if (SUPABASE_KEY && !skipDbCheck) {
    try {
      const sinceIso = new Date(now - DEDUPE_WINDOW_MS).toISOString();
      const checkRes = await fetchWithTimeout(
        `${SUPABASE_URL}/rest/v1/web_leads?phone=eq.${encodeURIComponent(digits)}&created_at=gte.${encodeURIComponent(sinceIso)}&select=id&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        },
        1800
      );
      if (checkRes.ok) {
        const rows = await checkRes.json().catch(() => []);
        if (Array.isArray(rows) && rows.length > 0) {
          recentLeadsMemory.set(memKey, now);
          return true;
        }
      }
    } catch (dupErr) {
      console.warn('Lead dedupe check skipped:', dupErr?.message);
    }
  }

  recentLeadsMemory.set(memKey, now);
  return false;
}

const TEST_PHONES = new Set([
  '0931212321',
  '0328238348',
  '0123456789',
  '0900000000',
  '0999999999',
]);

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isTestSubmission({ isTest, testMode, sessionId = '', fullName = '', phone = '', topic = '', note = '' }) {
  if (isTest === true || testMode === true) return true;
  if (/^test[-_]/i.test(String(sessionId).trim())) return true;
  const cleanPhone = String(phone).replace(/[\s.\-()]/g, '');
  if (TEST_PHONES.has(cleanPhone)) return true;
  const combinedText = `${fullName} ${topic} ${note}`;
  return /(\[test|\btest\b|kiểm tra hệ thống|tin nhắn test|nháp|demo\b)/i.test(combinedText);
}

// Non-blocking telemetry ping to Executive OS V4 (Agency Pulse)
async function pushAgencyLeadTelemetry({ source = 'form', leadName = '' }) {
  const key = (process.env.AGENCY_TELEMETRY_KEY || '').trim();
  if (!key) return false;
  const baseUrl = (process.env.AGENCY_TELEMETRY_URL || 'https://tro-ly-ca-nhan-pi.vercel.app')
    .trim()
    .replace(/\/$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${baseUrl}/api/telemetry/lead`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        domain: 'khanhvanfinance.com',
        source,
        count: 1,
        lead_name: leadName || '',
      }),
      signal: controller.signal,
    });
    return res.ok;
  } catch (telErr) {
    console.warn('Agency telemetry skipped:', telErr?.message);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// Log directly into Project Chị Vân's dedicated web_leads table (https://paaphwfpoiiowmthxtlp.supabase.co)
async function logLeadToChiVanDb({
  sessionId = '',
  fullName = '',
  phone = '',
  email = '',
  topic = '',
  background = '',
  note = '',
  source = '',
  telegramNotified = false,
}) {
  if (!SUPABASE_KEY) return false;
  try {
    const res = await fetchWithTimeout(
      `${SUPABASE_URL}/rest/v1/web_leads`,
      {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          session_id: sessionId || null,
          full_name: fullName,
          phone,
          email: email || null,
          topic: topic || null,
          background: background || null,
          note: note || null,
          source: source || null,
          telegram_notified: telegramNotified,
        }),
      },
      6000
    );
    return res.ok;
  } catch (err) {
    console.error('Error inserting into web_leads (Chi Van DB):', err.message);
    return false;
  }
}

// Send one message to a chat; auto-follows group -> supergroup migration (chat_id changes to -100...)
async function sendTelegramTo(chatId, text, botToken = TELEGRAM_BOT_TOKEN) {
  if (!botToken) return false;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: String(chatId),
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });
    if (res.ok) return true;
    const data = await res.json().catch(() => ({}));
    const migrateTo = data?.parameters?.migrate_to_chat_id;
    if (migrateTo) {
      console.warn(`Telegram group ${chatId} migrated to ${migrateTo}. Update TELEGRAM_LEAD_CHAT_IDS.`);
      return sendTelegramTo(migrateTo, text, botToken);
    }
    console.error('Telegram send lead failed:', chatId, data?.description);
    return false;
  } catch (e) {
    console.error('Telegram send lead error:', chatId, e.message);
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}

export default async function handler(req, res) {
  const origin = String(req.headers?.origin || '');
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    if (!checkLeadIpRateLimit(req)) {
      return res.status(429).json({
        ok: false,
        error: 'Bạn vừa gửi thông tin liên tiếp, vui lòng đợi ít phút hoặc nhắn Zalo 0931 579 771 nhé.',
      });
    }

    const rawBody = req.body || {};
    const sessionId = String(rawBody.sessionId || '').trim().slice(0, 120);
    const fullName = String(rawBody.fullName || '').trim().slice(0, 120);
    const phone = String(rawBody.phone || '').trim().slice(0, 30);
    const email = String(rawBody.email || '').trim().slice(0, 160);
    const topic = String(rawBody.topic || 'Tham vấn 1-1 cùng Khánh Vân').trim().slice(0, 200);
    const background = String(rawBody.background || '').trim().slice(0, 200);
    const note = String(rawBody.note || '').trim().slice(0, 1500);
    const source = String(rawBody.source || 'chatbot').trim().slice(0, 50);
    const isTest = Boolean(rawBody.isTest);
    const testMode = Boolean(rawBody.testMode);

    if (!phone && !fullName) {
      return res.status(400).json({ ok: false, error: 'Missing required lead fields' });
    }

    const cleanCanonicalPhone = normalizeLeadPhone(phone);
    const effectivePhone = cleanCanonicalPhone.length >= 9 ? cleanCanonicalPhone : phone;

    const testLead = isTestSubmission({
      isTest,
      testMode,
      sessionId,
      fullName,
      phone: effectivePhone,
      topic,
      note,
    });

    if (testLead && !checkTestLeadIpRateLimit(req)) {
      return res.status(429).json({
        ok: false,
        error: 'Quá nhiều yêu cầu kiểm tra liên tiếp, vui lòng thử lại sau 10 phút.',
      });
    }

    if (await isDuplicateLeadSubmission(effectivePhone, source, testLead)) {
      return res.status(200).json({
        ok: true,
        deduplicated: true,
        telegramNotified: true,
        testMode: testLead,
      });
    }

    // 1. Send Telegram Alert (Test leads -> Andy's personal Telegram only; Real leads -> Group Lead Web Chị Vân)
    const headerTitle = testLead
      ? `🧪 <b>[TEST LEAD - CHỈ GỬI RIÊNG CHO ANDY]</b>`
      : `🎯 <b>CÓ LEAD MỚI TỪ WEBSITE KHÁNH VÂN!</b>`;

    const tgMessage =
      `${headerTitle}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `👤 <b>Họ và tên:</b> ${escapeHtml(fullName || 'Chưa điền')}\n` +
      `📞 <b>SĐT / Zalo:</b> <code>${escapeHtml(phone)}</code>\n` +
      (email ? `✉️ <b>Email:</b> ${escapeHtml(email)}\n` : '') +
      `📌 <b>Chủ đề quan tâm:</b> ${escapeHtml(topic)}\n` +
      (background ? `💼 <b>Lĩnh vực:</b> ${escapeHtml(background)}\n` : '') +
      (note ? `📝 <b>Ghi chú:</b> ${escapeHtml(note)}\n` : '') +
      `📍 <b>Nguồn:</b> ${source === 'contact_form' ? 'Form Liên Hệ Cuối Trang' : 'Chatbot Trợ Lý AI'}\n` +
      `⏰ <b>Thời gian:</b> ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`;

    let telegramNotified = false;
    if (testLead) {
      telegramNotified = await sendTelegramTo(
        PERSONAL_TEST_CHAT_ID,
        tgMessage,
        PERSONAL_TEST_BOT_TOKEN
      );
    } else {
      const sendResults = await Promise.all(
        LEAD_CHAT_IDS.map((chatId) => sendTelegramTo(chatId, tgMessage, TELEGRAM_BOT_TOKEN))
      );
      telegramNotified = sendResults.some(Boolean);
    }

    // 2. Save real customer leads to Project Chị Vân's web_leads table & Executive OS V4 telemetry (skip test leads)
    let dbSaved = false;
    if (!testLead) {
      const [dbSettled] = await Promise.allSettled([
        logLeadToChiVanDb({
          sessionId,
          fullName,
          phone: effectivePhone,
          email,
          topic,
          background,
          note,
          source,
          telegramNotified,
        }),
        pushAgencyLeadTelemetry({
          source: source === 'contact_form' ? 'form' : 'chatbot',
          leadName: fullName,
        }),
      ]);
      dbSaved = dbSettled.status === 'fulfilled' && Boolean(dbSettled.value);

      if (!telegramNotified && !dbSaved) {
        console.error('CRITICAL lead sink failure (both Telegram and DB failed) for phone:', phone);
        return res.status(502).json({
          ok: false,
          error: 'Hệ thống tiếp nhận đang tạm gián đoạn, bạn vui lòng bấm gửi lại hoặc nhắn Zalo 0931 579 771 giúp Vân nhé.',
        });
      }
    } else if (!telegramNotified) {
      return res.status(502).json({
        ok: false,
        error: 'Không gửi được tin nhắn test Telegram (kiểm tra TELEGRAM_TEST_BOT_TOKEN / TELEGRAM_TEST_CHAT_ID).',
      });
    }

    return res.status(200).json({
      ok: true,
      telegramNotified,
      dbSaved,
      testMode: testLead,
    });
  } catch (err) {
    console.error('Lead API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
