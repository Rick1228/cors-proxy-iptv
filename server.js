const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Proxy IPTV - Use /api/player' });
});

app.get('/api/player', async (req, res) => {
  const { username, password, dns, action, category_id, vod_id, series_id, stream_id, limit, extension, season, episode } = req.query;

  if (!username || !password || !dns) {
    return res.status(400).json({ error: 'Missing params' });
  }

  const baseDns = dns.replace(/\/$/, '');
  let targetUrl;

  if (action === 'get_vod_stream' && stream_id) {
    targetUrl = `${baseDns}/movie/${username}/${password}/${stream_id}.${extension || 'mp4'}`;
  } else if (action === 'get_live_stream' && stream_id) {
    targetUrl = `${baseDns}/live/${username}/${password}/${stream_id}.${extension || 'm3u8'}`;
  } else if (action === 'get_series_stream' && series_id && season && episode) {
    targetUrl = `${baseDns}/series/${username}/${password}/${series_id}/${season}_${episode}.${extension || 'mp4'}`;
  } else {
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);
    if (action) params.append('action', action);
    if (category_id) params.append('category_id', category_id);
    if (vod_id) params.append('vod_id', vod_id);
    if (series_id) params.append('series_id', series_id);
    if (limit) params.append('limit', limit);
    targetUrl = `${baseDns}/player_api.php?${params.toString()}`;
  }

  try {
    const response = await axios.get(targetUrl, {
      timeout: 60000,
      headers: { 'User-Agent': 'Mozilla/5.0' },
      responseType: action && action.includes('stream') ? 'stream' : 'json',
    });

    if (action && action.includes('stream')) {
      res.setHeader('Content-Type', response.headers['content-type'] || 'application/vnd.apple.mpegurl');
      response.data.pipe(res);
    } else {
      res.json(response.data);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => console.log(`Proxy on port ${PORT}`));
