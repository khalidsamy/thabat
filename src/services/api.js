import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api',
  withCredentials: true,
  // The free backend sleeps after 15 minutes idle and can take close to a minute
  // to wake, so the first request after a quiet spell needs a generous timeout.
  timeout: 90000,
  headers: { 'Content-Type': 'application/json' },
});

// Tell the user when a request is slow because the free server is waking up.
const WAKE_NOTICE_DELAY = 5000;

const hideWakeNotice = () => {
  document.getElementById('thabat-wake-notice')?.remove();
};

const isArabicUi = () => {
  try {
    const stored = localStorage.getItem('thabat_lang') || document.documentElement.lang || 'ar';
    return String(stored).toLowerCase().startsWith('ar');
  } catch {
    return true;
  }
};

const showWakeNotice = () => {
  if (typeof document === 'undefined' || document.getElementById('thabat-wake-notice')) return;
  const el = document.createElement('div');
  el.id = 'thabat-wake-notice';
  el.setAttribute('role', 'status');
  el.textContent = isArabicUi()
    ? 'الخادم يستيقظ الآن. قد يستغرق أول طلب حتى دقيقة.'
    : 'The server is waking up. The first request can take up to a minute.';
  el.style.cssText =
    'position:fixed;z-index:9999;left:50%;transform:translateX(-50%);bottom:24px;max-width:90vw;' +
    'padding:10px 16px;border-radius:999px;background:#1f2937;color:#fff;' +
    'font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);text-align:center;';
  document.body.appendChild(el);
};

const startWakeTimer = (config) => {
  clearTimeout(config._wakeTimer);
  config._wakeTimer = setTimeout(showWakeNotice, WAKE_NOTICE_DELAY);
};

const stopWakeTimer = (config) => {
  clearTimeout(config?._wakeTimer);
  if (config) config._wakeTimer = null;
  hideWakeNotice();
};

// Retry a failed request once after a short delay — handles cold Railway starts.
const retryRequest = (config) =>
  new Promise((resolve, reject) => {
    if (config.signal?.aborted) {
      reject(new axios.CanceledError('Request aborted'));
      return;
    }

    const timeoutId = setTimeout(async () => {
      try {
        resolve(await api.request(config));
      } catch (retryError) {
        reject(retryError);
      }
    }, 1200);

    if (config.signal) {
      config.signal.addEventListener('abort', () => {
        clearTimeout(timeoutId);
        reject(new axios.CanceledError('Request aborted'));
      }, { once: true });
    }
  });

api.interceptors.request.use((config) => {
  // Remembered so the retry below can tell a fast 502 from a long timeout.
  config._startedAt = Date.now();
  const token = localStorage.getItem('thabat_token');
  config.headers = config.headers || {};
  if (token) config.headers.Authorization = `Bearer ${token}`;
  startWakeTimer(config);
  return config;
});

api.interceptors.response.use(
  (res) => {
    stopWakeTimer(res.config);
    return res;
  },
  async (error) => {
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      stopWakeTimer(error.config);
      return Promise.reject(error);
    }

    // Single automatic retry on network timeout or 502/503 (Railway cold start)
    const status = error.response?.status;
    // A request that already waited out the 90s timeout is not retried: retrying
    // it would hold the loading screen for around three minutes.
    const elapsed = error.config?._startedAt ? Date.now() - error.config._startedAt : 0;
    const isRetryable =
      (!error.response || status === 502 || status === 503 || status === 504) && elapsed < 20000;
    if (isRetryable && error.config && !error.config._retried) {
      error.config._retried = true;
      try {
        return await retryRequest(error.config);
      } catch (retryError) {
        stopWakeTimer(retryError.config || error.config);
        return Promise.reject(retryError);
      }
    }

    stopWakeTimer(error.config);

    if (status === 401) {
      localStorage.removeItem('thabat_token');
      localStorage.removeItem('thabat_user');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }

    // Normalize error message so components can just call showError(err.message)
    error.message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED' ? (isArabicUi() ? 'انتهت مهلة الطلب — قد يكون الخادم يستيقظ، حاول مرة أخرى.' : 'Request timed out — server may be waking up, try again.') :
      !error.response           ? (isArabicUi() ? 'تعذّر الاتصال بالخادم. تحقق من اتصالك بالإنترنت.' : 'Unable to connect to the server. Please check your connection.') :
                                  (isArabicUi() ? 'حدث خطأ ما. حاول مرة أخرى لاحقًا.' : 'Something went wrong. Please try again later.'));

    return Promise.reject(error);
  }
);

export default api;
