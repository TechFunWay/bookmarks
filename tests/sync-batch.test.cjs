const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// 从 background.js 取出分批/映射两个纯逻辑函数，用桩替换 chrome 环境来测。
const source = fs.readFileSync(path.join(__dirname, '../edge-extension/background.js'), 'utf8');
const start = source.indexOf('const BOOKMARK_BATCH_SIZE = 100;');
const end = source.indexOf('function collectDescendantFolderIds(');
if (start < 0 || end < 0) throw new Error('bk chunk helper not found');
const batchCode = source.slice(start, end);

function loadBatchHelpers(callBatchAPIStub) {
  const state = { mappings: [], calls: [], progress: { total: 0, processed: 0 }, progressHistory: [] };
  const factory = new Function('setEdgeToServerId', 'syncProgress', 'sendProgressToWindow', 'callBatchAPI', batchCode + '\nreturn { executeBookmarkBatch, mapCreatedBookmarksToEdgeIds };');
  const api = factory(
    (edgeId, serverId, type) => state.mappings.push([edgeId, serverId, type]),
    state.progress,
    () => state.progressHistory.push(state.progress.processed),
    async (request) => { state.calls.push(request); return callBatchAPIStub(request, state); }
  );
  return { ...api, state };
}

function createBookmark(i) {
  return { parent_id: 1, title: '书签' + i, url: 'https://example.com/' + i, favicon_url: null, position: i, _edge_id: 'e' + i };
}

test('581 条书签按 100 条一批提交，进度按真实已处理数推进并映射所有 edge id', async () => {
  let nextId = 1;
  const { executeBookmarkBatch, state } = loadBatchHelpers(async (request) => {
    const created = request.create.bookmarks.map((b) => ({
      id: nextId++, parent_id: b.parent_id, title: b.title, url: b.url, position: b.position
    }));
    return { created: { bookmarks: created, folders: [] }, updated: { bookmarks: [], folders: [] }, deleted: { bookmark_ids: [], folder_ids: [] } };
  });
  state.progress.total = 581;
  const request = { create: { bookmarks: Array.from({ length: 581 }, (_, i) => createBookmark(i)), folders: [] }, update: { bookmarks: [], folders: [] }, delete: { bookmark_ids: [], folder_ids: [] } };
  const result = await executeBookmarkBatch(request, {});
  assert.deepEqual(state.calls.map(c => c.create.bookmarks.length), [100, 100, 100, 100, 100, 81]);
  assert.equal(result.created.bookmarks.length, 581);
  assert.equal(state.mappings.length, 581);
  assert.deepEqual(state.mappings[0], ['e0', 1, 'bookmark']);
  assert.deepEqual(state.mappings[580], ['e580', 581, 'bookmark']);
  assert.ok(state.progressHistory.includes(100));
  assert.equal(state.progressHistory.at(-1), 581);
  assert.equal(state.progress.processed, 581);
});

test('创建结果比请求少时按 parent+title+url 配对，不再拿错下标映射 edge id', () => {
  const { mapCreatedBookmarksToEdgeIds, state } = loadBatchHelpers(async () => ({}));
  const request = [
    { _edge_id: 'e1', parent_id: 1, title: 'A', url: 'https://a.example' },
    { _edge_id: 'e2', parent_id: 1, title: 'B', url: 'https://b.example' },
    { _edge_id: 'e3', parent_id: 1, title: 'A', url: 'https://a.example' },
  ];
  mapCreatedBookmarksToEdgeIds(request, [{ id: 10, parent_id: 1, title: 'B', url: 'https://b.example' }]);
  assert.deepEqual(state.mappings, [['e2', 10, 'bookmark']]);
});

test('更新与删除也按 100 条一批，并累计进度', async () => {
  const { executeBookmarkBatch, state } = loadBatchHelpers(async (request) => ({
    created: { bookmarks: [] },
    updated: { bookmarks: request.update.bookmarks },
    deleted: { bookmark_ids: request.delete.bookmark_ids, folder_ids: [] }
  }));
  state.progress.total = 205;
  const request = {
    create: { bookmarks: [], folders: [] },
    update: { bookmarks: Array.from({ length: 205 }, (_, i) => ({ id: i + 1, parent_id: 1, title: 'U' + i, url: 'https://u' + i })), folders: [] },
    delete: { bookmark_ids: Array.from({ length: 150 }, (_, i) => i + 1000), folder_ids: [] }
  };
  await executeBookmarkBatch(request, {});
  assert.deepEqual(state.calls.map(c => c.update.bookmarks.length).filter(Boolean), [100, 100, 5]);
  assert.deepEqual(state.calls.map(c => c.delete.bookmark_ids.length).filter(Boolean), [100, 50]);
  assert.equal(state.progress.processed, 205);
});
