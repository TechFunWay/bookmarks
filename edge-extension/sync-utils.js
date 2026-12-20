// 网址收藏夹同步助手共用的小工具：服务器地址规范化、错误文案。
// 这份文件同时被 background.js（importScripts）、options.js、sync-window.js 使用，
// 无浏览器依赖，可用 node:test 直接测。
(function (root) {
  'use strict';

  function normalizeServerUrl(raw) {
    let value = String(raw == null ? '' : raw).trim();
    if (!value) throw new Error('请输入服务器地址');
    // 用户常直接写 localhost:8901 或 192.0.2.10:8901。浏览器会把 localhost:8901
    // 当成合法 URL（协议 localhost:），以前能通过校验，但 fetch 必然 Failed to fetch。
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(value)) {
      value = 'http://' + value.replace(/^\/+/, '');
    }
    let parsed;
    try {
      parsed = new URL(value);
    } catch (e) {
      throw new Error('服务器地址格式不正确，示例：http://192.0.2.10:8901');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('服务器地址只支持 http:// 或 https:// 开头，示例：http://192.0.2.10:8901');
    }
    if (!parsed.hostname) throw new Error('服务器地址缺少主机名（IP 或域名）');
    if (parsed.username || parsed.password) throw new Error('服务器地址里不要填写用户名和密码');
    const path = parsed.pathname.replace(/\/+$/, '');
    if (/\.(?:html?|php)$/i.test(path)) {
      throw new Error('这里要填后端服务地址，不要带 /pc.html 这样的页面路径，示例：http://192.0.2.10:8901');
    }
    return parsed.origin + path;
  }

  function describeFetchError(error, url) {
    const name = error && error.name;
    const message = String((error && error.message) || error || '');
    let origin = url;
    try { origin = new URL(url).origin; } catch (e) { /* 保留原始地址 */ }
    if (name === 'AbortError' || /aborted/i.test(message)) {
      return '请求超时：服务器 ' + origin + ' 没有及时响应，请检查网络后重试';
    }
    if (name === 'TypeError' || /Failed to fetch/i.test(message)) {
      return '无法连接服务器（' + origin + '）。请检查：①服务器地址、端口是否写对（应用不在本机时不要填 localhost）；②协议是 http 还是 https；③应用是否已启动、防火墙是否放行。（' + (message || 'Failed to fetch') + '）';
    }
    return message || '未知错误';
  }

  function describeHttpError(status, bodyText, action) {
    let detail = '';
    if (bodyText) {
      try {
        const parsed = JSON.parse(bodyText);
        detail = parsed.message || parsed.error || '';
      } catch (e) {
        detail = String(bodyText).slice(0, 200);
      }
    }
    const spaceBeforeFailure = /[A-Za-z0-9]$/.test(action || '') ? ' ' : '';
    const prefix = action ? (action + spaceBeforeFailure + '失败') : '请求失败';
    if (status === 401 || status === 403) {
      return prefix + '：API Key 无效或已失效（HTTP ' + status + '），请到应用里重新复制 API Key 后填写。' + (detail ? ' 详情：' + detail : '');
    }
    if (status >= 500) {
      return prefix + '：服务器内部错误（HTTP ' + status + '）' + (detail ? '：' + detail : '') + '。请稍后重试，仍失败请查看应用日志。';
    }
    return prefix + '：HTTP ' + status + (detail ? '：' + detail : '');
  }

  root.SyncUtils = { normalizeServerUrl: normalizeServerUrl, describeFetchError: describeFetchError, describeHttpError: describeHttpError };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SyncUtils;
})(typeof globalThis !== 'undefined' ? globalThis : this);
