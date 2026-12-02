// Gửi request tới Backend kèm Bearer Token. Chỉ dùng khi FG.config.USE_MOCK = false.
window.FG = window.FG || {};
(function (FG) {
  async function request(method, path, body) {
    const session = JSON.parse(localStorage.getItem('fg_session') || 'null');
    const headers = { 'Content-Type': 'application/json' };
    if (session && session.token) headers.Authorization = 'Bearer ' + session.token;

    let res;
    try {
      res = await fetch(FG.config.API_BASE_URL + path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
    }

    if (res.status === 401) {
      localStorage.removeItem('fg_session');
      location.replace('auth.html');
      throw new Error('Phiên đăng nhập đã hết hạn.');
    }
    if (res.status === 429) throw new Error('Bạn thao tác quá nhanh. Đợi vài giây rồi thử lại.');

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Máy chủ trả về lỗi ' + res.status + '.');
    return data;
  }

  FG.api = {
    get: (p) => request('GET', p),
    post: (p, b) => request('POST', p, b),
    put: (p, b) => request('PUT', p, b),
    del: (p) => request('DELETE', p),
  };
})(window.FG);
