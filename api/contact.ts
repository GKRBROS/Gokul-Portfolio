import nodemailer from 'nodemailer';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_CATEGORIES = new Set([
  'General enquiry',
  'Job opportunity',
  'Project collaboration',
  'Technical discussion',
  'Other',
]);

// Per-IP in-memory rate limiting (5 submissions per 10 minutes)
const rateBucket = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBucket.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS) {
    rateBucket.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBucket.set(ip, timestamps);
  return false;
}

function sanitizeHeaderValue(value: string, maxLen: number): string {
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

interface ReqLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: Record<string, unknown>;
}

interface ResLike {
  status: (code: number) => { json: (body: unknown) => void };
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const forwarded = req.headers?.['x-forwarded-for'];
  const clientIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : 'unknown';

  if (isRateLimited(clientIp)) {
    return res.status(429).json({
      error: 'Too many enquiries sent recently. Please wait a few minutes and try again.',
    });
  }

  const body = req.body || {};

  // Honeypot check: bots filling hidden "website" field are rejected silently
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return res.status(400).json({ error: 'Invalid submission.' });
  }

  const rawName = typeof body.name === 'string' ? body.name : '';
  const rawEmail = typeof body.email === 'string' ? body.email : '';
  const rawSubject = typeof body.subject === 'string' ? body.subject : '';
  const rawCategory = typeof body.category === 'string' ? body.category.trim() : 'General enquiry';
  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';

  const name = sanitizeHeaderValue(rawName, 120);
  const email = sanitizeHeaderValue(rawEmail, 160);
  const subject = sanitizeHeaderValue(rawSubject, 160);
  const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : 'General enquiry';
  const message = rawMessage.slice(0, 3000);

  if (!name || !email || !subject || !message) {
    return res.status(400).json({
      error: 'Please complete all required fields (Name, Email, Subject, and Message).',
    });
  }

  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  if (message.length < 10) {
    return res.status(400).json({ error: 'Message must be at least 10 characters long.' });
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const fromEmail = process.env.SMTP_FROM_EMAIL || smtpUser;
  const contactEmail = process.env.CONTACT_EMAIL || 'gokulkiranr03@gmail.com';

  if (!smtpHost || !smtpUser || !smtpPass || !fromEmail) {
    return res.status(503).json({
      error:
        'SMTP email delivery is not configured on the server yet. Please configure SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM_EMAIL.',
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const submittedAt = new Date().toISOString();

    await transporter.sendMail({
      from: fromEmail,
      to: contactEmail,
      replyTo: email,
      subject: `[Portfolio Enquiry] - ${subject}`,
      text: [
        'New portfolio enquiry received.',
        '',
        `Name: ${name}`,
        `Email: ${email}`,
        `Subject: ${subject}`,
        `Category: ${category}`,
        `Submitted At: ${submittedAt}`,
        '',
        'Message:',
        message,
      ].join('\n'),
    });

    return res.status(200).json({ ok: true, message: 'Enquiry sent successfully.' });
  } catch (err) {
    console.error('SMTP delivery error:', err instanceof Error ? err.message : 'Unknown error');
    return res.status(500).json({
      error: 'Unable to send your message right now. Please try again later or email directly.',
    });
  }
}
