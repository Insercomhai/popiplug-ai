export class PopiPlugAI {
  constructor({ apiKey, baseUrl = 'https://api.popiplug.com/api/v1' } = {}) {
    if (!apiKey) throw new Error('PopiPlugAI apiKey is required');
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.images = { generate: (body) => this.post('/images/generations', body), edit: (body) => this.post('/images/edits', body), upscale: (body) => this.post('/images/upscale', body) };
    this.videos = { generate: (body) => this.post('/videos/generations', body), imageToVideo: (body) => this.post('/videos/image-to-video', body) };
    this.voice = { textToSpeech: (body) => this.post('/voice/text-to-speech', body), clone: (body) => this.post('/voice/clone', body) };
    this.music = { generate: (body) => this.post('/music/generations', body) };
    this.avatar = { talkingAvatar: (body) => this.post('/avatar/talking-avatar', body) };
    this.models = { list: () => this.get('/models') };
    this.jobs = { retrieve: (id) => this.get(`/jobs/${id}`) };
  }

  async request(path, options = {}) {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}`, ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error?.message || 'PopiPlug API error'), { response: data, status: response.status });
    return data;
  }

  get(path) { return this.request(path); }
  post(path, body) { return this.request(path, { method: 'POST', body: JSON.stringify(body || {}) }); }
}
