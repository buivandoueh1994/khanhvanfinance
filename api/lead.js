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

async function isDuplicateLeadSubmission(rawPhone = '', source = '') {
  const digits = String(rawPhone).replace(/\D/g, '').replace(/^84/, '0');
  if (digits.length < 9) return false;
  const memKey = `${digits}:${source}`;
  const now = Date.now();
  const prevTs = recentLeadsMemory.get(memKey);
  if (prevTs && now - prevTs < DEDUPE_WINDOW_MS) {
    return true;
  }

  if (SUPABASE_KEY) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    try {
      const sinceIso = new Date(now - DEDUPE_WINDOW_MS).toISOString();
      const checkRes = await fetch(
        `${SUPABASE_URL}/rest/v1/web_leads?phone=eq.${encodeURIComponent(rawPhone.trim())}&created_at=gte.${encodeURIComponent(sinceIso)}&select=id&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
          signal: controller.signal,
        }
      );
      if (checkRes.ok) {
        const rows = await checkRes.json().catch(() => []);
        if (Array.isArray(rows) && rows.length > 0) {
          recentLeadsMemory.set(memKey, now);
          return true;
        }
      }
    } catch {
      // Non-fatal: fall through and allow lead delivery
    } finally {
      clearTimeout(timer);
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
  } catch {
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
    const res = await fetch(`${SUPABASE_URL}/rest/v1/web_leads`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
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
    });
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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      sessionId = '',
      fullName = '',
      phone = '',
      email = '',
      topic = 'Tham vấn 1-1 cùng Khánh Vân',
      background = '',
      note = '',
      source = 'chatbot',
      isTest = false,
      testMode = false,
    } = req.body || {};

    if (!phone && !fullName) {
      return res.status(400).json({ error: 'Missing required lead fields' });
    }

    const testLead = isTestSubmission({
      isTest,
      testMode,
      sessionId,
      fullName,
      phone,
      topic,
      note,
    });

    if (!testLead && (await isDuplicateLeadSubmission(phone, source))) {
      return res.status(200).json({
        ok: true,
        deduplicated: true,
        telegramNotified: true,
        testMode: false,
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
    if (!testLead) {
      await Promise.allSettled([
        logLeadToChiVanDb({
          sessionId,
          fullName,
          phone,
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
    }

    return res.status(200).json({
      ok: true,
      telegramNotified,
      testMode: testLead,
    });
  } catch (err) {
    console.error('Lead API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
