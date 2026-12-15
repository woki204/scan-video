// קוד משותף לאפליקציית התלמיד ולממשק המורה
(function () {
  const LS_KEY = 'ar_api_url';

  function getApiUrl() {
    const q = new URLSearchParams(location.search).get('api');
    if (q) { localStorage.setItem(LS_KEY, q); return q; }
    const cfg = (window.APP_CONFIG && window.APP_CONFIG.API_URL) || '';
    if (cfg && !cfg.startsWith('PASTE_')) return cfg;
    return localStorage.getItem(LS_KEY) || '';
  }

  async function parse(res) {
    const text = await res.text();
    let j;
    try { j = JSON.parse(text); } catch (e) {
      throw new Error('התקבלה תשובה לא תקינה מהשרת. ודאו שפרסתם את Apps Script כ-Web App עם גישה ל"כל אחד" (Anyone).');
    }
    if (!j.ok) throw new Error(j.error || 'שגיאה לא ידועה');
    return j;
  }

  async function apiGet(params) {
    const u = new URL(getApiUrl());
    Object.keys(params).forEach(k => u.searchParams.set(k, params[k]));
    return parse(await fetch(u.toString()));
  }

  // בלי כותרת Content-Type → text/plain, כך שאין בקשת preflight ו-Apps Script מקבל את הגוף
  async function apiPost(body) {
    return parse(await fetch(getApiUrl(), { method: 'POST', body: JSON.stringify(body) }));
  }

  function bufToB64(buf) {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(s);
  }

  function b64ToBytes(b64) {
    const s = atob(b64);
    const a = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }

  function youtubeId(u) {
    const m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    return m && m[1];
  }

  function driveId(u) {
    const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([\w-]{20,})/);
    return m && m[1];
  }

  // מחזיר איך להציג את הסרטון: iframe (דרייב / יוטיוב) או <video> לקובץ ישיר
  function videoEmbed(item) {
    if (item.videoId) return { type: 'iframe', src: 'https://drive.google.com/file/d/' + item.videoId + '/preview' };
    const u = (item.videoUrl || '').trim();
    const yt = youtubeId(u);
    if (yt) return { type: 'iframe', src: 'https://www.youtube.com/embed/' + yt + '?autoplay=1&playsinline=1&rel=0' };
    const d = driveId(u);
    if (d) return { type: 'iframe', src: 'https://drive.google.com/file/d/' + d + '/preview' };
    if (/\.(mp4|webm|m4v|mov)(\?|#|$)/i.test(u)) return { type: 'video', src: u };
    return { type: 'iframe', src: u };
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('טעינת התמונה נכשלה'));
      img.src = src;
    });
  }

  window.AR = { getApiUrl, apiGet, apiPost, bufToB64, b64ToBytes, videoEmbed, loadImage, youtubeId, driveId };
})();
