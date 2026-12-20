const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeServerUrl, describeFetchError, describeHttpError } = require('../edge-extension/sync-utils.js');

test('服务器地址缺少协议时自动补 http://（localhost:8901 不再被当成 localhost: 协议）', () => {
  assert.equal(normalizeServerUrl('localhost:8901'), 'http://localhost:8901');
  assert.equal(normalizeServerUrl('192.0.2.10:8901'), 'http://192.0.2.10:8901');
  assert.equal(normalizeServerUrl('nas.example.com:8901/'), 'http://nas.example.com:8901');
});

test('保留 http/https、端口与飞牛网关应用前缀，去掉末尾斜杠与哈希', () => {
  assert.equal(normalizeServerUrl(' https://nas.example.com:5666/app/techfunway-bookmarks/ '), 'https://nas.example.com:5666/app/techfunway-bookmarks');
  assert.equal(normalizeServerUrl('http://127.0.0.1:8901/#/'), 'http://127.0.0.1:8901');
  assert.equal(normalizeServerUrl('http://192.0.2.10:8901'), 'http://192.0.2.10:8901');
});

test('拒绝非 http(s) 协议、页面路径和空地址', () => {
  assert.throws(() => normalizeServerUrl(''), /请输入服务器地址/);
  assert.throws(() => normalizeServerUrl('ftp://192.0.2.10:8901'), /只支持 http:\/\/ 或 https:\/\//);
  assert.throws(() => normalizeServerUrl('http://192.0.2.10:8901/pc.html'), /不要带 \/pc.html/);
  assert.throws(() => normalizeServerUrl('http://'), /格式不正确/);
});

test('Failed to fetch 和超时被翻译成带排查方向的提示', () => {
  const net = describeFetchError(new TypeError('Failed to fetch'), 'http://localhost:8901');
  assert.match(net, /无法连接服务器（http:\/\/localhost:8901）/);
  assert.match(net, /不要填 localhost/);
  assert.match(net, /http 还是 https/);
  const abort = describeFetchError(Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' }), 'http://192.0.2.10:8901');
  assert.match(abort, /请求超时/);
});

test('HTTP 401 与 500 给出各自可执行的建议', () => {
  assert.match(describeHttpError(401, '{"error":"无效的api_key"}', '获取服务器书签'), /API Key 无效或已失效.*无效的api_key/);
  assert.match(describeHttpError(500, '{"error":"database is locked"}', '同步书签'), /服务器内部错误.*database is locked/);
  assert.match(describeHttpError(404, 'not found', '获取服务器书签'), /获取服务器书签失败：HTTP 404：not found/);
});
