export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // Optional secret guard (recommended: set CRON_SECRET in Vercel env vars)
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.authorization || '';
    if (authHeader !== `Bearer ${cronSecret}`) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(500).json({
      ok: false,
      error: 'Server keep-alive environment variables are not configured.'
    });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(`${supabaseUrl}/rest/v1/students?select=id&limit=1`, {
      method: 'GET',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`
      },
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return res.status(502).json({
        ok: false,
        status: response.status,
        error: 'Supabase keep-alive query returned a non-2xx status.'
      });
    }

    return res.status(200).json({
      ok: true,
      status: response.status,
      checkedAt: new Date().toISOString()
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err?.name === 'AbortError' ? 'Keep-alive request timed out.' : 'Unable to reach database host (project may be paused).'
    });
  }
}
