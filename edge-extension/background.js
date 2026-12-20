const extensionApi = globalThis.browser || globalThis.chrome;
if (typeof importScripts === 'function') importScripts('sync-utils.js');

const DEFAULT_E2A = {
  enableAutoSync: false,
  syncInterval: 5,
  syncMode: 'merge',
  edgeFolderMode: 'all',
  edgeFolderId: null,
  edgeFolderName: '',
  appFolderMode: 'all',
  appFolderId: null,
  appFolderName: ''
};

const DEFAULT_A2E = {
  enableAutoSync: false,
  syncInterval: 5,
  syncMode: 'merge',
  sourceFolderMode: 'all',
  sourceFolderId: null,
  sourceFolderName: '',
  targetFolderMode: 'select',
  targetFolderId: null,
  targetFolderName: ''
};

const DEFAULT_DEVICE = {
  id: 'device_default',
  name: '默认设备',
  serverUrl: 'http://localhost:8901',
  apiKey: '',
  enabled: true,
  e2a: { ...DEFAULT_E2A },
  a2e: { ...DEFAULT_A2E }
};

const DEFAULT_CONFIG = {
  devices: [{ ...DEFAULT_DEVICE }],
  lastSyncTime: null,
  folderIdMap: {},  // edgeId → serverId 持久映射，防止重复文件夹
  bookmarkIdMap: {} // edgeId → serverId 持久映射（书签）
};

let config = { ...DEFAULT_CONFIG };
let deviceSyncStatus = {};
let syncProgress = {
  total: 0,
  processed: 0,
  currentStep: '',
  steps: ['获取Edge书签', '获取服务器数据', '对比差异', '执行同步', '完成']
};
let progressWindowId = null;

function normalizeUrl(url) {
  // 缺协议时自动补 http://；并拒绝 localhost:8901 这类被浏览器当成协议的写法。
  return SyncUtils.normalizeServerUrl(url);
}

function getEnabledDevices() {
  if (!config.devices) return [];
  return config.devices.filter(d => d.enabled && d.apiKey);
}

function getDevicesWithE2aAutoSync() {
  return getEnabledDevices().filter(d => d.e2a && d.e2a.enableAutoSync);
}

function getDevicesWithA2eAutoSync() {
  return getEnabledDevices().filter(d => d.a2e && d.a2e.enableAutoSync);
}

function getDeviceSyncStatus(deviceId) {
  if (!deviceSyncStatus[deviceId]) {
    deviceSyncStatus[deviceId] = { inProgress: false, result: null, lastSyncTime: null, lastError: null };
  }
  return deviceSyncStatus[deviceId];
}

function isAnySyncInProgress() {
  return Object.values(deviceSyncStatus).some(s => s.inProgress);
}

function ensureDeviceDefaults(device) {
  if (!device.e2a) device.e2a = { ...DEFAULT_E2A };
  if (!device.a2e) device.a2e = { ...DEFAULT_A2E };
  device.e2a = { ...DEFAULT_E2A, ...device.e2a };
  device.a2e = { ...DEFAULT_A2E, ...device.a2e };
  return device;
}

function getEdgeToServerId(edgeId, type) {
  const map = type === 'folder' ? (config.folderIdMap || {}) : (config.bookmarkIdMap || {});
  return map[String(edgeId)] || null;
}

function setEdgeToServerId(edgeId, serverId, type) {
  if (!edgeId || !serverId) return;
  if (type === 'folder') {
    if (!config.folderIdMap) config.folderIdMap = {};
    config.folderIdMap[String(edgeId)] = serverId;
  } else {
    if (!config.bookmarkIdMap) config.bookmarkIdMap = {};
    config.bookmarkIdMap[String(edgeId)] = serverId;
  }
}

function removeEdgeToServerId(edgeId, type) {
  if (type === 'folder' && config.folderIdMap) {
    delete config.folderIdMap[String(edgeId)];
  } else if (type === 'bookmark' && config.bookmarkIdMap) {
    delete config.bookmarkIdMap[String(edgeId)];
  }
}

async function saveIdMaps() {
  await extensionApi.storage.local.set({ config });
}

function cleanupStaleIdMaps(serverBookmarkIds, serverFolderIds) {
  let changed = false;
  if (config.folderIdMap) {
    for (const [edgeId, serverId] of Object.entries(config.folderIdMap)) {
      if (!serverFolderIds.has(serverId)) {
        delete config.folderIdMap[edgeId];
        changed = true;
      }
    }
  }
  if (config.bookmarkIdMap) {
    for (const [edgeId, serverId] of Object.entries(config.bookmarkIdMap)) {
      if (!serverBookmarkIds.has(serverId)) {
        delete config.bookmarkIdMap[edgeId];
        changed = true;
      }
    }
  }
  return changed;
}

function migrateConfig(storedConfig) {
  if (storedConfig.serverUrl && !storedConfig.devices) {
    const device = {
      id: 'device_migrated_' + Date.now(),
      name: '默认设备',
      serverUrl: storedConfig.serverUrl,
      apiKey: storedConfig.apiKey || '',
      enabled: true,
      e2a: {
        enableAutoSync: !!storedConfig.enableAutoSync,
        syncInterval: storedConfig.syncInterval || 5,
        syncMode: storedConfig.syncMode || 'merge',
        edgeFolderMode: storedConfig.edgeFolderMode || 'all',
        edgeFolderId: storedConfig.edgeFolderId || null,
        edgeFolderName: storedConfig.edgeFolderName || '',
        appFolderMode: storedConfig.appFolderMode || 'all',
        appFolderId: storedConfig.appFolderId || null,
        appFolderName: storedConfig.appFolderName || ''
      },
      a2e: {
        enableAutoSync: !!storedConfig.enableAppToEdgeSync,
        syncInterval: storedConfig.appToEdgeSyncInterval || 5,
        syncMode: storedConfig.appToEdgeSyncMode || 'merge',
        sourceFolderMode: storedConfig.appToEdgeSourceFolderMode || 'all',
        sourceFolderId: storedConfig.appToEdgeSourceFolderId || null,
        sourceFolderName: storedConfig.appToEdgeSourceFolderName || '',
        targetFolderMode: storedConfig.appToEdgeTargetFolderMode || 'select',
        targetFolderId: storedConfig.appToEdgeTargetFolderId || null,
        targetFolderName: storedConfig.appToEdgeTargetFolderName || ''
      }
    };
    storedConfig.devices = [device];
    delete storedConfig.serverUrl;
    delete storedConfig.apiKey;
    delete storedConfig.activeDeviceId;
    delete storedConfig.enableAutoSync;
    delete storedConfig.syncInterval;
    delete storedConfig.syncMode;
    delete storedConfig.edgeFolderMode;
    delete storedConfig.edgeFolderId;
    delete storedConfig.edgeFolderName;
    delete storedConfig.appFolderMode;
    delete storedConfig.appFolderId;
    delete storedConfig.appFolderName;
    delete storedConfig.enableAppToEdgeSync;
    delete storedConfig.appToEdgeSyncInterval;
    delete storedConfig.appToEdgeSyncMode;
    delete storedConfig.appToEdgeSourceFolderMode;
    delete storedConfig.appToEdgeSourceFolderId;
    delete storedConfig.appToEdgeSourceFolderName;
    delete storedConfig.appToEdgeTargetFolderMode;
    delete storedConfig.appToEdgeTargetFolderId;
    delete storedConfig.appToEdgeTargetFolderName;
  }

  if (storedConfig.devices && storedConfig.devices.length > 0) {
    const hasGlobalSyncFields = storedConfig.enableAutoSync !== undefined || storedConfig.syncMode !== undefined;
    storedConfig.devices.forEach(device => {
      if (!device.e2a || hasGlobalSyncFields) {
        device.e2a = {
          enableAutoSync: storedConfig.enableAutoSync !== undefined ? !!storedConfig.enableAutoSync : (device.e2a?.enableAutoSync || false),
          syncInterval: storedConfig.syncInterval || device.e2a?.syncInterval || 5,
          syncMode: storedConfig.syncMode || device.e2a?.syncMode || 'merge',
          edgeFolderMode: storedConfig.edgeFolderMode || device.e2a?.edgeFolderMode || 'all',
          edgeFolderId: storedConfig.edgeFolderId ?? device.e2a?.edgeFolderId ?? null,
          edgeFolderName: storedConfig.edgeFolderName || device.e2a?.edgeFolderName || '',
          appFolderMode: storedConfig.appFolderMode || device.e2a?.appFolderMode || 'all',
          appFolderId: storedConfig.appFolderId ?? device.e2a?.appFolderId ?? null,
          appFolderName: storedConfig.appFolderName || device.e2a?.appFolderName || ''
        };
      }
      if (!device.a2e || hasGlobalSyncFields) {
        device.a2e = {
          enableAutoSync: storedConfig.enableAppToEdgeSync !== undefined ? !!storedConfig.enableAppToEdgeSync : (device.a2e?.enableAutoSync || false),
          syncInterval: storedConfig.appToEdgeSyncInterval || device.a2e?.syncInterval || 5,
          syncMode: storedConfig.appToEdgeSyncMode || device.a2e?.syncMode || 'merge',
          sourceFolderMode: storedConfig.appToEdgeSourceFolderMode || device.a2e?.sourceFolderMode || 'all',
          sourceFolderId: storedConfig.appToEdgeSourceFolderId ?? device.a2e?.sourceFolderId ?? null,
          sourceFolderName: storedConfig.appToEdgeSourceFolderName || device.a2e?.sourceFolderName || '',
          targetFolderMode: storedConfig.appToEdgeTargetFolderMode || device.a2e?.targetFolderMode || 'select',
          targetFolderId: storedConfig.appToEdgeTargetFolderId ?? device.a2e?.targetFolderId ?? null,
          targetFolderName: storedConfig.appToEdgeTargetFolderName || device.a2e?.targetFolderName || ''
        };
      }
      ensureDeviceDefaults(device);
    });
    if (hasGlobalSyncFields) {
      delete storedConfig.activeDeviceId;
      delete storedConfig.enableAutoSync;
      delete storedConfig.syncInterval;
      delete storedConfig.syncMode;
      delete storedConfig.edgeFolderMode;
      delete storedConfig.edgeFolderId;
      delete storedConfig.edgeFolderName;
      delete storedConfig.appFolderMode;
      delete storedConfig.appFolderId;
      delete storedConfig.appFolderName;
      delete storedConfig.enableAppToEdgeSync;
      delete storedConfig.appToEdgeSyncInterval;
      delete storedConfig.appToEdgeSyncMode;
      delete storedConfig.appToEdgeSourceFolderMode;
      delete storedConfig.appToEdgeSourceFolderId;
      delete storedConfig.appToEdgeSourceFolderName;
      delete storedConfig.appToEdgeTargetFolderMode;
      delete storedConfig.appToEdgeTargetFolderId;
      delete storedConfig.appToEdgeTargetFolderName;
    }
  }

  if (!storedConfig.devices || storedConfig.devices.length === 0) {
    storedConfig.devices = [{ ...DEFAULT_DEVICE }];
  }

  delete storedConfig.activeDeviceId;

  return storedConfig;
}

async function initialize() {
  console.log('【网址收藏夹】同步助手初始化...');

  await loadConfig();

  registerSyncAlarms();

  registerBookmarkListeners();

  const e2aDevices = getDevicesWithE2aAutoSync();
  if (e2aDevices.length > 0) {
    console.log(`${e2aDevices.length} 个设备启用了 E→A 自动同步，执行首次同步`);
    syncToAllDevices();
  } else {
    console.log('没有设备启用 E→A 自动同步，跳过首次同步');
  }

  console.log('【网址收藏夹】同步助手初始化完成');
}

async function loadConfig() {
  try {
    const storedConfig = await extensionApi.storage.local.get('config');
    if (storedConfig.config) {
      const migrated = migrateConfig(storedConfig.config);
      config = { ...DEFAULT_CONFIG, ...migrated };
      config.devices = config.devices.map(d => ensureDeviceDefaults({ ...d }));
      config.devices.forEach(d => {
        if (!d.serverUrl) return;
        try {
          d.serverUrl = normalizeUrl(d.serverUrl);
        } catch (e) {
          // 无效地址保留原样，等用户在设置页修正并看到明确的提示。
        }
      });
      await extensionApi.storage.local.set({ config });
      console.log('配置加载成功');
    } else {
      await extensionApi.storage.local.set({ config });
      console.log('使用默认配置');
    }
  } catch (error) {
    console.error('加载配置失败:', error);
  }
}

function registerSyncAlarms() {
  chrome.alarms.clearAll();

  config.devices.forEach(device => {
    if (!device.enabled || !device.apiKey) return;

    if (device.e2a && device.e2a.enableAutoSync) {
      const alarmName = `e2a_${device.id}`;
      chrome.alarms.create(alarmName, {
        periodInMinutes: device.e2a.syncInterval || 5
      });
      console.log(`设备 ${device.name} E→A 定时器已注册，间隔: ${device.e2a.syncInterval}分钟`);
    }

    if (device.a2e && device.a2e.enableAutoSync) {
      const alarmName = `a2e_${device.id}`;
      chrome.alarms.create(alarmName, {
        periodInMinutes: device.a2e.syncInterval || 5
      });
      console.log(`设备 ${device.name} A→E 定时器已注册，间隔: ${device.a2e.syncInterval}分钟`);
    }
  });

  chrome.alarms.onAlarm.removeListener(handleAlarm);
  chrome.alarms.onAlarm.addListener(handleAlarm);
}

function handleAlarm(alarm) {
  if (alarm.name.startsWith('e2a_')) {
    const deviceId = alarm.name.substring(4);
    const device = config.devices.find(d => d.id === deviceId);
    if (device && device.enabled && device.e2a && device.e2a.enableAutoSync) {
      console.log(`执行定时 E→A 同步: ${device.name}`);
      syncBookmarks(deviceId).catch(e => console.error(`定时 E→A 同步失败 [${device.name}]:`, e));
    }
  }
  if (alarm.name.startsWith('a2e_')) {
    const deviceId = alarm.name.substring(4);
    const device = config.devices.find(d => d.id === deviceId);
    if (device && device.enabled && device.a2e && device.a2e.enableAutoSync) {
      console.log(`执行定时 A→E 同步: ${device.name}`);
      syncFromApp(deviceId).catch(e => console.error(`定时 A→E 同步失败 [${device.name}]:`, e));
    }
  }
}

function registerBookmarkListeners() {
  chrome.bookmarks.onCreated.addListener((id, bookmark) => {
    console.log('书签创建:', id, bookmark);
    const devices = getDevicesWithE2aAutoSync();
    if (devices.length > 0) {
      setTimeout(() => { syncToAllDevices(); }, 1000);
    }
  });

  chrome.bookmarks.onRemoved.addListener((id, removeInfo) => {
    console.log('书签删除:', id, removeInfo);
    if (getDevicesWithE2aAutoSync().length > 0) {
      syncToAllDevices();
    }
  });

  chrome.bookmarks.onChanged.addListener((id, changeInfo) => {
    console.log('书签修改:', id, changeInfo);
    if (getDevicesWithE2aAutoSync().length > 0) {
      syncToAllDevices();
    }
  });

  chrome.bookmarks.onMoved.addListener((id, moveInfo) => {
    console.log('书签移动:', id, moveInfo);
    if (getDevicesWithE2aAutoSync().length > 0) {
      syncToAllDevices();
    }
  });

  if (chrome.bookmarks.onChildrenReordered) {
    chrome.bookmarks.onChildrenReordered.addListener((id, reorderInfo) => {
      console.log('书签重排序:', id, reorderInfo);
      if (getDevicesWithE2aAutoSync().length > 0) {
        syncToAllDevices();
      }
    });
  }

  console.log('书签变更监听器已注册');
}

async function syncBookmarks(deviceId) {
  if (!deviceId) {
    console.error('syncBookmarks 需要指定 deviceId');
    return;
  }
  const device = config.devices.find(d => d.id === deviceId);
  if (!device) {
    console.error('设备不存在:', deviceId);
    return;
  }

  const status = getDeviceSyncStatus(deviceId);
  if (status.inProgress) {
    console.log('设备', device.name, '同步已在进行中，跳过');
    return;
  }

  status.inProgress = true;
  syncProgress = {
    total: 0,
    processed: 0,
    currentStep: '准备同步...',
    steps: ['获取Edge书签', '获取服务器数据', '对比差异', '执行同步', '完成'],
    deviceId: deviceId,
    deviceName: device.name
  };

  try {
    console.log('开始同步书签到设备:', device.name);

    const e2a = device.e2a || DEFAULT_E2A;

    syncProgress.currentStep = '获取Edge书签...';
    let edgeBookmarks;
    if (e2a.edgeFolderMode === 'select' && e2a.edgeFolderId) {
      edgeBookmarks = await getEdgeBookmarks(e2a.edgeFolderId);
    } else {
      edgeBookmarks = await getEdgeBookmarks();
    }
    const bookmarkCount = countBookmarks(edgeBookmarks);
    syncProgress.total = bookmarkCount;

    sendProgressToWindow();

    if (bookmarkCount === 0) {
      syncProgress.currentStep = '同步完成';
      syncProgress.processed = 0;
      status.lastSyncTime = new Date().toISOString();
      status.result = { folders: 0, bookmarks: 0, skipped: 0 };
      config.lastSyncTime = status.lastSyncTime;
      await extensionApi.storage.local.set({ config });
      sendSyncCompleteToWindow(deviceId);
      return { stats: { folders: 0, bookmarks: 0, skipped: 0 } };
    }

    syncProgress.currentStep = '获取服务器数据...';
    syncProgress.processed = 0;
    sendProgressToWindow();

    syncProgress.currentStep = '执行同步...';
    sendProgressToWindow();

    const syncResult = await syncToBackend(edgeBookmarks, device);
    syncProgress.processed = syncProgress.total;
    syncProgress.currentStep = '同步完成';

    if (syncResult && syncResult.stats) {
      status.result = syncResult.stats;
    }

    status.lastSyncTime = new Date().toISOString();
    config.lastSyncTime = status.lastSyncTime;
    await extensionApi.storage.local.set({ config });

    sendSyncCompleteToWindow(deviceId);
    return syncResult;
  } catch (error) {
    console.error('同步书签到设备', device.name, '失败:', error);
    syncProgress.currentStep = '同步失败: ' + error.message;
    status.lastError = error.message;
    sendSyncErrorToWindow(error.message, deviceId);
    throw error;
  } finally {
    status.inProgress = false;
  }
}

async function syncToAllDevices() {
  const devices = getDevicesWithE2aAutoSync();
  if (devices.length === 0) return {};
  const promises = devices.map(device =>
    syncBookmarks(device.id).catch(error => ({ error: error.message }))
  );
  const results = await Promise.allSettled(promises);
  const output = {};
  devices.forEach((device, i) => {
    const r = results[i];
    output[device.id] = r.status === 'fulfilled' ? r.value : { error: r.reason?.message || '未知错误' };
  });
  return output;
}

async function getEdgeBookmarks(folderId = null) {
  return new Promise((resolve, reject) => {
    if (folderId) {
      console.log('获取指定 Edge 文件夹，ID:', folderId);
      chrome.bookmarks.getSubTree(folderId, (tree) => {
        if (chrome.runtime.lastError) {
          console.error('获取 Edge 文件夹失败:', chrome.runtime.lastError);
          reject(chrome.runtime.lastError);
        } else {
          resolve(tree);
        }
      });
    } else {
      console.log('获取全部 Edge 书签');
      chrome.bookmarks.getTree((tree) => {
        if (chrome.runtime.lastError) {
          console.error('获取全部 Edge 书签失败:', chrome.runtime.lastError);
          reject(chrome.runtime.lastError);
        } else {
          resolve(tree);
        }
      });
    }
  });
}

function countBookmarks(bookmarks) {
  let count = 0;
  function traverse(node) {
    if (node.url) count++;
    if (node.children) node.children.forEach(child => traverse(child));
  }
  bookmarks.forEach(root => traverse(root));
  return count;
}

function convertToApiFormat(edgeBookmarks) {
  const result = [];
  function traverse(edgeNode, parentId = null) {
    const node = {
      type: edgeNode.url ? 'bookmark' : 'folder',
      title: edgeNode.title || '未命名',
      position: edgeNode.index || 0
    };
    if (edgeNode.url) {
      node.url = edgeNode.url;
    }
    if (edgeNode.children && edgeNode.children.length > 0) {
      node.children = edgeNode.children.map(child => traverse(child));
    }
    return node;
  }
  edgeBookmarks.forEach(root => {
    if (root.children) {
      root.children.forEach(child => {
        result.push(traverse(child));
      });
    }
  });
  return result;
}

const API_REQUEST_TIMEOUT_MS = 25000;
const API_RETRY_DELAY_MS = 600;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function fetchErrorForUser(error, url) {
  const wrapped = new Error(SyncUtils.describeFetchError(error, url));
  wrapped.cause = error;
  return wrapped;
}

// 统一的后端请求：超时、网络失败翻译成能照着排查的中文提示；
// 网络错误与 5xx 自动重试一次。4xx（如 API Key 无效）立即失败。
async function apiFetch(url, options = {}, action = '请求') {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) {
        let bodyText = '';
        try { bodyText = await response.text(); } catch (e) { /* 忽略读取失败 */ }
        const httpError = new Error(SyncUtils.describeHttpError(response.status, bodyText, action));
        httpError.status = response.status;
        if (response.status >= 500 && attempt === 0) {
          lastError = httpError;
          clearTimeout(timer);
          await sleep(API_RETRY_DELAY_MS);
          continue;
        }
        throw httpError;
      }
      clearTimeout(timer);
      return response;
    } catch (error) {
      clearTimeout(timer);
      if (error && error.status) throw error;
      if (error && error.name === 'AbortError') throw fetchErrorForUser(error, url);
      lastError = error;
      if (attempt === 0) {
        await sleep(API_RETRY_DELAY_MS);
        continue;
      }
      throw fetchErrorForUser(error, url);
    }
  }
  throw lastError;
}

async function readJsonResponse(response, action) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch (error) {
    const spaceBeforeFailure = /[A-Za-z0-9]$/.test(action || '') ? ' ' : '';
    throw new Error(action + spaceBeforeFailure + '失败：服务器返回的不是 JSON，请确认服务器地址填的是应用地址（不要带 /pc.html 等页面路径）');
  }
}

async function fetchServerBookmarks(device) {
  const response = await apiFetch(normalizeUrl(device.serverUrl) + '/api/sync/bookmarks', {
    headers: { 'X-API-Key': device.apiKey }
  }, '获取服务器书签');
  const data = await readJsonResponse(response, '获取服务器书签');
  return data.bookmarks || [];
}

async function fetchServerFolders(device) {
  const response = await apiFetch(normalizeUrl(device.serverUrl) + '/api/sync/folders', {
    headers: { 'X-API-Key': device.apiKey }
  }, '获取服务器文件夹');
  const data = await readJsonResponse(response, '获取服务器文件夹');
  return data.folders || [];
}

function convertEdgeToSyncFormat(edgeBookmarks, targetParentId = null) {
  const bookmarks = [];
  const folders = [];
  const edgeIdToTempId = new Map();
  let tempIdCounter = 1;

  function traverse(node, parentTempId = null) {
    if (node.url) {
      bookmarks.push({
        temp_id: null,
        edge_id: node.id,
        edge_parent_id: parentTempId,
        title: node.title || '未命名',
        url: node.url,
        favicon_url: null,
        position: node.index || 0
      });
    } else {
      const tempId = tempIdCounter++;
      edgeIdToTempId.set(node.id, tempId);
      const folder = {
        temp_id: tempId,
        edge_id: node.id,
        edge_parent_id: parentTempId,
        title: node.title || '未命名文件夹',
        position: node.index || 0
      };
      folders.push(folder);
      if (node.children && node.children.length > 0) {
        node.children.forEach(child => traverse(child, tempId));
      }
    }
  }

  edgeBookmarks.forEach(node => traverse(node, null));
  return { bookmarks, folders, edgeIdToTempId, targetParentId };
}

function generateBookmarkBatchRequest(edgeData, serverBookmarks, serverFolders, tempIdToServerId, targetParentId, syncMode) {
  const request = {
    create: { bookmarks: [], folders: [] },
    update: { bookmarks: [], folders: [] },
    delete: { bookmark_ids: [], folder_ids: [] }
  };

  edgeData.bookmarks.forEach(edgeBookmark => {
    let parentServerId = null;
    if (edgeBookmark.edge_parent_id) {
      parentServerId = tempIdToServerId.get(edgeBookmark.edge_parent_id) || null;
    } else if (targetParentId) {
      parentServerId = targetParentId;
    }

    let existingBookmark = null;

    const mappedServerId = getEdgeToServerId(edgeBookmark.edge_id, 'bookmark');
    if (mappedServerId) {
      existingBookmark = serverBookmarks.find(b => b.id === mappedServerId);
    }

    if (!existingBookmark) {
      existingBookmark = serverBookmarks.find(b =>
        b.parent_id === parentServerId &&
        b.title === edgeBookmark.title &&
        b.url === edgeBookmark.url
      );
    }

    if (existingBookmark) {
      request.update.bookmarks.push({
        id: existingBookmark.id,
        parent_id: parentServerId,
        title: edgeBookmark.title,
        url: edgeBookmark.url,
        favicon_url: edgeBookmark.favicon_url,
        position: edgeBookmark.position
      });
      setEdgeToServerId(edgeBookmark.edge_id, existingBookmark.id, 'bookmark');
    } else {
      request.create.bookmarks.push({
        parent_id: parentServerId,
        title: edgeBookmark.title,
        url: edgeBookmark.url,
        favicon_url: edgeBookmark.favicon_url,
        position: edgeBookmark.position,
        _edge_id: edgeBookmark.edge_id
      });
    }
  });

  if (syncMode === 'replace') {
    const edgeBookmarkKeys = new Set(edgeData.bookmarks.map(b => {
      const parentSrvId = b.edge_parent_id
        ? (tempIdToServerId.get(b.edge_parent_id) ?? null)
        : (targetParentId ?? null);
      return `${parentSrvId}_${b.title}_${b.url}`;
    }));

    const scopeFolderIds = targetParentId !== null
      ? collectScopeFolderIds(targetParentId, serverFolders)
      : null;

    serverBookmarks.forEach(serverBookmark => {
      if (scopeFolderIds !== null && !scopeFolderIds.has(serverBookmark.parent_id)) {
        return;
      }
      const key = `${serverBookmark.parent_id ?? null}_${serverBookmark.title}_${serverBookmark.url}`;
      if (!edgeBookmarkKeys.has(key)) {
        request.delete.bookmark_ids.push(serverBookmark.id);
      }
    });
  }

  return request;
}

function getFolderDepth(folder, allFolders) {
  let depth = 0;
  let current = folder;
  while (current.edge_parent_id) {
    depth++;
    current = allFolders.find(f => f.temp_id === current.edge_parent_id);
    if (!current) break;
  }
  return depth;
}

async function callBatchAPI(batchRequest, device) {
  const response = await apiFetch(normalizeUrl(device.serverUrl) + '/api/sync/batch', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': device.apiKey
    },
    body: JSON.stringify(batchRequest)
  }, '同步数据');

  return await readJsonResponse(response, '同步数据');
}

const BOOKMARK_BATCH_SIZE = 100;

function bookmarkMatchKey(bookmark) {
  return [bookmark.parent_id == null ? '' : bookmark.parent_id, bookmark.title, bookmark.url].join('\u0000');
}

// 服务端遇到重复会跳过某条创建，result.created.bookmarks 不再和请求下标一一对应。
// 根据 parent_id + title + url 精确配对，避免映射到错误的书签 id。
function mapCreatedBookmarksToEdgeIds(requestBookmarks, createdBookmarks) {
  const pendingByKey = new Map();
  requestBookmarks.forEach(bookmark => {
    if (!bookmark._edge_id) return;
    const key = bookmarkMatchKey(bookmark);
    if (!pendingByKey.has(key)) pendingByKey.set(key, []);
    pendingByKey.get(key).push(bookmark._edge_id);
  });
  createdBookmarks.forEach(created => {
    const queue = pendingByKey.get(bookmarkMatchKey(created));
    const edgeId = queue && queue.length ? queue.shift() : null;
    if (edgeId) setEdgeToServerId(edgeId, created.id, 'bookmark');
  });
}

// 每批最多 100 条。581 条一次性提交时请求太大、进度又停在 50%；分批后
// 每批单独计时/重试，也能按真实已处理条数刷新进度。
async function executeBookmarkBatch(bookmarkBatchRequest, device) {
  const result = {
    created: { bookmarks: [] },
    updated: { bookmarks: [] },
    deleted: { bookmark_ids: [], folder_ids: [] },
    errors: []
  };
  const createList = bookmarkBatchRequest.create?.bookmarks || [];
  const updateList = bookmarkBatchRequest.update?.bookmarks || [];
  const deleteIds = bookmarkBatchRequest.delete?.bookmark_ids || [];
  let processed = 0;
  const advance = (n) => {
    processed += n;
    syncProgress.processed = Math.max(0, Math.min(syncProgress.total, processed));
    sendProgressToWindow();
  };

  for (let start = 0; start < createList.length; start += BOOKMARK_BATCH_SIZE) {
    const chunk = createList.slice(start, start + BOOKMARK_BATCH_SIZE);
    const chunkResult = await callBatchAPI({
      create: { bookmarks: chunk, folders: [] },
      update: { bookmarks: [], folders: [] },
      delete: { bookmark_ids: [], folder_ids: [] }
    }, device);
    const created = chunkResult.created?.bookmarks || [];
    mapCreatedBookmarksToEdgeIds(chunk, created);
    result.created.bookmarks.push(...created);
    result.errors.push(...(chunkResult.errors || []));
    advance(chunk.length);
  }

  for (let start = 0; start < updateList.length; start += BOOKMARK_BATCH_SIZE) {
    const chunk = updateList.slice(start, start + BOOKMARK_BATCH_SIZE);
    const chunkResult = await callBatchAPI({
      create: { bookmarks: [], folders: [] },
      update: { bookmarks: chunk, folders: [] },
      delete: { bookmark_ids: [], folder_ids: [] }
    }, device);
    result.updated.bookmarks.push(...(chunkResult.updated?.bookmarks || []));
    result.errors.push(...(chunkResult.errors || []));
    advance(chunk.length);
  }

  for (let start = 0; start < deleteIds.length; start += BOOKMARK_BATCH_SIZE) {
    const chunk = deleteIds.slice(start, start + BOOKMARK_BATCH_SIZE);
    const chunkResult = await callBatchAPI({
      create: { bookmarks: [], folders: [] },
      update: { bookmarks: [], folders: [] },
      delete: { bookmark_ids: chunk, folder_ids: [] }
    }, device);
    result.deleted.bookmark_ids.push(...(chunkResult.deleted?.bookmark_ids || []));
    result.errors.push(...(chunkResult.errors || []));
  }

  return result;
}


function collectDescendantFolderIds(parentId, allFolders) {
  const ids = new Set();
  const queue = [parentId];
  while (queue.length > 0) {
    const cur = queue.shift();
    allFolders.forEach(f => {
      if (f.parent_id === cur) {
        ids.add(f.id);
        queue.push(f.id);
      }
    });
  }
  return ids;
}

function collectScopeFolderIds(parentId, allFolders) {
  const ids = collectDescendantFolderIds(parentId, allFolders);
  if (parentId !== null) ids.add(parentId);
  return ids;
}

async function syncToBackend(edgeBookmarks, device) {
  try {
    if (!device || !device.apiKey) {
      throw new Error('请先配置设备的 API Key');
    }

    const e2a = device.e2a || DEFAULT_E2A;

    const serverBookmarks = await fetchServerBookmarks(device);
    const serverFolders = await fetchServerFolders(device);

    let targetParentId = null;
    if (e2a.appFolderMode === 'select' && e2a.appFolderId) {
      targetParentId = parseInt(e2a.appFolderId, 10);
      console.log('同步到应用指定文件夹 ID:', targetParentId);
    }

    let nodesToSync;
    if (e2a.edgeFolderMode === 'select' && e2a.edgeFolderId && edgeBookmarks.length === 1 && !edgeBookmarks[0].url) {
      nodesToSync = edgeBookmarks[0].children || [];
      console.log('指定浏览器目录，只同步其子节点，数量:', nodesToSync.length);
    } else {
      nodesToSync = edgeBookmarks;
    }

    const edgeData = convertEdgeToSyncFormat(nodesToSync, targetParentId);
    console.log('Edge 数据转换完成:', {
      folders: edgeData.folders.length,
      bookmarks: edgeData.bookmarks.length
    });

    console.log('=== 第一步：按层级同步文件夹 ===');

    const tempIdToServerId = new Map();
    const maxDepth = Math.max(0, ...edgeData.folders.map(f => getFolderDepth(f, edgeData.folders)));

    for (let depth = 0; depth <= maxDepth; depth++) {
      const layerFolders = edgeData.folders.filter(
        f => getFolderDepth(f, edgeData.folders) === depth
      );
      if (layerFolders.length === 0) continue;

      const layerRequest = {
        create: { bookmarks: [], folders: [] },
        update: { bookmarks: [], folders: [] },
        delete: { bookmark_ids: [], folder_ids: [] }
      };

      layerFolders.forEach(edgeFolder => {
        let parentServerId = null;
        if (edgeFolder.edge_parent_id) {
          parentServerId = tempIdToServerId.get(edgeFolder.edge_parent_id) || null;
        } else if (targetParentId) {
          parentServerId = targetParentId;
        }

        let existingFolder = null;

        const mappedServerId = getEdgeToServerId(edgeFolder.edge_id, 'folder');
        if (mappedServerId) {
          existingFolder = serverFolders.find(f => f.id === mappedServerId);
          if (existingFolder && existingFolder.parent_id !== parentServerId) {
            existingFolder = null;
          }
        }

        if (!existingFolder) {
          existingFolder = serverFolders.find(f =>
            f.parent_id === parentServerId &&
            f.title === edgeFolder.title
          );
        }

        if (existingFolder) {
          layerRequest.update.folders.push({
            id: existingFolder.id,
            parent_id: parentServerId,
            title: edgeFolder.title,
            position: edgeFolder.position
          });
          tempIdToServerId.set(edgeFolder.temp_id, existingFolder.id);
          setEdgeToServerId(edgeFolder.edge_id, existingFolder.id, 'folder');
        } else {
          layerRequest.create.folders.push({
            parent_id: parentServerId,
            title: edgeFolder.title,
            position: edgeFolder.position,
            _temp_id: edgeFolder.temp_id,
            _edge_id: edgeFolder.edge_id
          });
        }
      });

      if (depth === maxDepth && e2a.syncMode === 'replace') {
        const edgeFolderTitles = new Set(edgeData.folders.map(f => f.title));
        const scopeParentId = targetParentId;
        serverFolders.forEach(serverFolder => {
          if (serverFolder.parent_id === scopeParentId && !edgeFolderTitles.has(serverFolder.title)) {
            layerRequest.delete.folder_ids.push(serverFolder.id);
          }
        });
      }

      const cleanFolders = layerRequest.create.folders.map(({ _temp_id, _edge_id, ...rest }) => rest);
      const sendRequest = {
        ...layerRequest,
        create: { ...layerRequest.create, folders: cleanFolders }
      };

      if (
        sendRequest.create.folders.length > 0 ||
        sendRequest.update.folders.length > 0 ||
        sendRequest.delete.folder_ids.length > 0
      ) {
        const layerResult = await callBatchAPI(sendRequest, device);
        const createList = layerRequest.create.folders;
        layerResult.created?.folders?.forEach((folder, index) => {
          if (index < createList.length) {
            const tempId = createList[index]._temp_id;
            const edgeId = createList[index]._edge_id;
            tempIdToServerId.set(tempId, folder.id);
            if (edgeId) {
              setEdgeToServerId(edgeId, folder.id, 'folder');
            }
          }
        });
      }
    }

    console.log('=== 第二步：同步书签 ===');
    const bookmarkBatchRequest = generateBookmarkBatchRequest(
      edgeData,
      serverBookmarks,
      serverFolders,
      tempIdToServerId,
      targetParentId,
      e2a.syncMode
    );

    const bookmarkResult = await executeBookmarkBatch(bookmarkBatchRequest, device);

    const result = {
      created: {
        folders: [],
        bookmarks: bookmarkResult.created?.bookmarks || []
      },
      updated: {
        folders: [],
        bookmarks: bookmarkResult.updated?.bookmarks || []
      },
      deleted: {
        folder_ids: [],
        bookmark_ids: bookmarkResult.deleted?.bookmark_ids || []
      },
      errors: [...(bookmarkResult.errors || [])]
    };

    const stats = {
      folders: tempIdToServerId.size,
      bookmarks: result.created.bookmarks.length,
      updated_folders: result.updated.folders.length,
      updated_bookmarks: result.updated.bookmarks.length,
      deleted_folders: result.deleted.folder_ids.length,
      deleted_bookmarks: result.deleted.bookmark_ids.length,
      errors: result.errors.length
    };

    console.log('同步完成，统计:', stats);

    const freshBookmarks = await fetchServerBookmarks(device);
    const freshFolders = await fetchServerFolders(device);
    const serverFolderIds = new Set(freshFolders.map(f => f.id));
    const serverBookmarkIds = new Set(freshBookmarks.map(b => b.id));
    if (cleanupStaleIdMaps(serverBookmarkIds, serverFolderIds)) {
      await saveIdMaps();
    }

    return { stats, result };
  } catch (error) {
    console.error('同步到后端失败:', error);
    throw error;
  }
}

async function getEdgeFolders() {
  try {
    const tree = await getEdgeBookmarks();
    const folders = [];
    function traverse(node, path = '') {
      if (!node.url) {
        const currentPath = path ? `${path}/${node.title}` : node.title;
        folders.push({
          id: node.id,
          title: node.title,
          path: currentPath,
          children: node.children || []
        });
        if (node.children) {
          node.children.forEach(child => traverse(child, currentPath));
        }
      }
    }
    tree.forEach(root => traverse(root));
    return folders;
  } catch (error) {
    console.error('获取 Edge 文件夹失败:', error);
    return [];
  }
}

async function getAppFolders(deviceId, tempServerUrl, tempApiKey) {
  try {
    // 优先使用传入的临时 serverUrl 和 apiKey（用于编辑时实时加载）
    let serverUrl = tempServerUrl;
    let apiKey = tempApiKey;

    // 如果没有传入临时值，从已保存的设备配置中获取
    if (!serverUrl || !apiKey) {
      if (!deviceId) return [];
      const device = config.devices.find(d => d.id === deviceId);
      if (!device || !device.apiKey) {
        return [];
      }
      serverUrl = serverUrl || device.serverUrl;
      apiKey = apiKey || device.apiKey;
    }

    if (!serverUrl || !apiKey) return [];

    const response = await apiFetch(normalizeUrl(serverUrl) + '/api/sync/folders', {
      headers: { 'X-API-Key': apiKey }
    }, '获取应用文件夹');

    const data = await readJsonResponse(response, '获取应用文件夹');
    const folders = data.folders || [];

    const folderMap = new Map();
    folders.forEach(folder => {
      folderMap.set(folder.id, folder);
    });

    function buildFullPath(folder) {
      if (!folder.parent_id) {
        return folder.title;
      }
      const parent = folderMap.get(folder.parent_id);
      if (!parent) {
        return folder.title;
      }
      return `${buildFullPath(parent)}/${folder.title}`;
    }

    return folders.map(folder => ({
      id: folder.id,
      title: buildFullPath(folder)
    }));
  } catch (error) {
    console.error('获取应用文件夹失败:', error);
    throw error;
  }
}

// 设置页的「测试连接」：先确认能连上服务器，再确认 API Key 能读取同步目录。
async function testConnection(serverUrl, apiKey) {
  if (!apiKey) throw new Error('请输入 API Key');
  const base = normalizeUrl(serverUrl);
  const versionResp = await apiFetch(base + '/api/version', {}, '连接服务器');
  const versionData = await readJsonResponse(versionResp, '连接服务器');
  const folderResp = await apiFetch(base + '/api/sync/folders', {
    headers: { 'X-API-Key': apiKey }
  }, '验证 API Key');
  const folderData = await readJsonResponse(folderResp, '验证 API Key');
  return { ok: true, version: versionData.version || '', folders: (folderData.folders || []).length };
}


async function syncFromApp(deviceId) {
  if (!deviceId) {
    throw new Error('syncFromApp 需要指定 deviceId');
  }
  const device = config.devices.find(d => d.id === deviceId);
  if (!device) {
    throw new Error('设备不存在: ' + deviceId);
  }

  const status = getDeviceSyncStatus(deviceId);
  if (status.inProgress) {
    console.log('设备', device.name, 'A→E同步已在进行中，跳过');
    return;
  }

  const a2e = device.a2e || DEFAULT_A2E;

  status.inProgress = true;
  syncProgress = {
    total: 0,
    processed: 0,
    currentStep: '准备同步（应用→浏览器）...',
    steps: ['拉取应用数据', '准备浏览器目录', '写入书签', '完成'],
    deviceId: deviceId,
    deviceName: device.name
  };

  try {
    if (!device.apiKey) throw new Error('请先配置设备的 API Key');

    if (!a2e.targetFolderId) {
      throw new Error('请先在设备设置中指定「浏览器目标目录」');
    }
    const targetEdgeFolderId = String(a2e.targetFolderId);

    await new Promise((resolve, reject) => {
      chrome.bookmarks.get(targetEdgeFolderId, (result) => {
        if (chrome.runtime.lastError || !result || result.length === 0) {
          reject(new Error(`浏览器目标目录不存在，请重新选择`));
        } else {
          resolve(result[0]);
        }
      });
    });

    syncProgress.currentStep = '拉取应用数据...';
    sendProgressToWindow();

    let treeUrl = `${normalizeUrl(device.serverUrl)}/api/sync/tree`;
    if (a2e.sourceFolderMode === 'select' && a2e.sourceFolderId) {
      treeUrl += `?folder_id=${a2e.sourceFolderId}`;
    }

    const treeResp = await apiFetch(treeUrl, {
      headers: { 'X-API-Key': device.apiKey }
    }, '拉取应用数据');
    const treeData = await readJsonResponse(treeResp, '拉取应用数据');
    const appNodes = treeData.nodes || [];
    console.log('拉取到应用节点数:', appNodes.length);

    function countNodes(nodes) {
      let n = 0;
      nodes.forEach(node => {
        n++;
        if (node.children) n += countNodes(node.children);
      });
      return n;
    }
    syncProgress.total = countNodes(appNodes);
    sendProgressToWindow();

    syncProgress.currentStep = '准备浏览器目录...';
    sendProgressToWindow();

    const existingEdgeChildren = await new Promise((resolve, reject) => {
      chrome.bookmarks.getChildren(targetEdgeFolderId, (children) => {
        if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
        else resolve(children || []);
      });
    });

    syncProgress.currentStep = '写入书签...';
    sendProgressToWindow();

    const stats = { created: 0, updated: 0, deleted: 0, folders: 0 };
    await writeNodesToEdge(appNodes, targetEdgeFolderId, existingEdgeChildren, a2e.syncMode, stats);

    syncProgress.processed = syncProgress.total;
    syncProgress.currentStep = '同步完成';
    status.lastSyncTime = new Date().toISOString();
    status.result = stats;
    config.lastSyncTime = status.lastSyncTime;
    config.syncResult = stats;
    await extensionApi.storage.local.set({ config });

    console.log('应用→浏览器同步完成:', stats);
    sendSyncCompleteToWindow(deviceId);
    return { stats };
  } catch (error) {
    console.error('应用→浏览器同步失败:', error);
    syncProgress.currentStep = '同步失败: ' + error.message;
    status.lastError = error.message;
    config.lastError = error.message;
    await extensionApi.storage.local.set({ config });
    sendSyncErrorToWindow(error.message, deviceId);
    throw error;
  } finally {
    status.inProgress = false;
  }
}

async function syncFromAppAllDevices() {
  const devices = getDevicesWithA2eAutoSync();
  if (devices.length === 0) return {};
  const promises = devices.map(device =>
    syncFromApp(device.id).catch(error => ({ error: error.message }))
  );
  const results = await Promise.allSettled(promises);
  const output = {};
  devices.forEach((device, i) => {
    const r = results[i];
    output[device.id] = r.status === 'fulfilled' ? r.value : { error: r.reason?.message || '未知错误' };
  });
  return output;
}

async function writeNodesToEdge(appNodes, parentEdgeId, existingChildren, syncMode, stats) {
  const existingByTitle = new Map();
  existingChildren.forEach(n => {
    const key = `${n.url ? 'bm' : 'dir'}_${n.title}`;
    if (!existingByTitle.has(key)) existingByTitle.set(key, []);
    existingByTitle.get(key).push(n);
  });

  const processedEdgeIds = new Set();

  for (const appNode of appNodes) {
    const isFolder = appNode.type === 'folder';
    const key = `${isFolder ? 'dir' : 'bm'}_${appNode.title}`;
    const candidates = existingByTitle.get(key) || [];

    if (isFolder) {
      let edgeFolder = candidates.find(c => !c.url);
      if (!edgeFolder) {
        edgeFolder = await new Promise((resolve, reject) => {
          chrome.bookmarks.create({ parentId: parentEdgeId, title: appNode.title }, (node) => {
            if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
            else resolve(node);
          });
        });
        stats.folders++;
        stats.created++;
      } else {
        processedEdgeIds.add(edgeFolder.id);
      }

      if (appNode.children && appNode.children.length > 0) {
        const folderChildren = await new Promise((resolve, reject) => {
          chrome.bookmarks.getChildren(edgeFolder.id, (children) => {
            if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
            else resolve(children || []);
          });
        });
        await writeNodesToEdge(appNode.children, edgeFolder.id, folderChildren, syncMode, stats);
      }
      processedEdgeIds.add(edgeFolder.id);
    } else {
      let existingBm = existingChildren.find(c => c.url === appNode.url);
      if (!existingBm) existingBm = candidates.find(c => c.url);

      if (existingBm) {
        if (existingBm.title !== appNode.title) {
          await new Promise((resolve, reject) => {
            chrome.bookmarks.update(existingBm.id, { title: appNode.title }, (node) => {
              if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
              else resolve(node);
            });
          });
          stats.updated++;
        }
        processedEdgeIds.add(existingBm.id);
      } else {
        const newNode = await new Promise((resolve, reject) => {
          chrome.bookmarks.create({
            parentId: parentEdgeId,
            title: appNode.title,
            url: appNode.url
          }, (node) => {
            if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
            else resolve(node);
          });
        });
        processedEdgeIds.add(newNode.id);
        stats.created++;
        syncProgress.processed++;
        sendProgressToWindow();
      }
    }
  }

  if (syncMode === 'replace') {
    for (const child of existingChildren) {
      if (!processedEdgeIds.has(child.id)) {
        try {
          await new Promise((resolve, reject) => {
            if (child.url) {
              chrome.bookmarks.remove(child.id, () => {
                if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
                else resolve();
              });
            } else {
              chrome.bookmarks.removeTree(child.id, () => {
                if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
                else resolve();
              });
            }
          });
          stats.deleted++;
        } catch (e) {
          console.error(`删除浏览器节点失败: ${child.title}`, e);
        }
      }
    }
  }
}

async function updateConfig(newConfig) {
  if (newConfig.serverUrl && !newConfig.devices) {
    newConfig = migrateConfig(newConfig);
  }
  config = { ...DEFAULT_CONFIG, ...newConfig };
  if (config.devices) {
    config.devices = config.devices.map(d => ensureDeviceDefaults({ ...d }));
  }
  await extensionApi.storage.local.set({ config });

  registerSyncAlarms();

  console.log('配置已更新:', config);
  extensionApi.runtime.sendMessage({ action: 'configUpdated', config }).catch(() => {});
}

async function addDevice(device) {
  if (!device.id) {
    device.id = 'device_' + Date.now();
  }
  if (!device.name) {
    device.name = '新设备';
  }
  if (device.enabled === undefined) {
    device.enabled = true;
  }
  if (device.serverUrl) {
    device.serverUrl = normalizeUrl(device.serverUrl);
  }
  ensureDeviceDefaults(device);
  config.devices.push(device);
  await extensionApi.storage.local.set({ config });
  registerSyncAlarms();
  extensionApi.runtime.sendMessage({ action: 'configUpdated' }).catch(() => {});
  return { status: 'success', device };
}

async function removeDevice(deviceId) {
  config.devices = config.devices.filter(d => d.id !== deviceId);
  delete deviceSyncStatus[deviceId];
  await extensionApi.storage.local.set({ config });
  registerSyncAlarms();
  extensionApi.runtime.sendMessage({ action: 'configUpdated' }).catch(() => {});
  return { status: 'success' };
}

async function updateDevice(deviceId, updates) {
  const index = config.devices.findIndex(d => d.id === deviceId);
  if (index === -1) {
    throw new Error('设备不存在');
  }
  if (updates.serverUrl) {
    updates.serverUrl = normalizeUrl(updates.serverUrl);
  }
  config.devices[index] = ensureDeviceDefaults({ ...config.devices[index], ...updates });
  await extensionApi.storage.local.set({ config });
  registerSyncAlarms();
  extensionApi.runtime.sendMessage({ action: 'configUpdated' }).catch(() => {});
  return { status: 'success', device: config.devices[index] };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('收到消息:', message.action, message);

  switch (message.action) {
    case 'sync':
      console.log('处理 sync 消息（浏览器→应用）');
      if (!message.deviceId) {
        sendResponse({ status: 'error', error: '请指定 deviceId' });
        return;
      }
      syncBookmarks(message.deviceId).then((result) => {
        sendResponse(result);
      }).catch((error) => {
        sendResponse({ status: 'error', error: error.message });
      });
      return true;
    case 'syncFromApp':
      console.log('处理 syncFromApp 消息');
      if (!message.deviceId) {
        sendResponse({ status: 'error', error: '请指定 deviceId' });
        return;
      }
      syncFromApp(message.deviceId).then((result) => {
        sendResponse({ status: 'success', result });
      }).catch((error) => {
        sendResponse({ status: 'error', error: error.message });
      });
      return true;
    case 'syncAllDevices':
      console.log('处理 syncAllDevices 消息');
      syncToAllDevices().then((result) => {
        sendResponse({ status: 'success', result });
      }).catch((error) => {
        sendResponse({ status: 'error', error: error.message });
      });
      return true;
    case 'syncFromAppAllDevices':
      console.log('处理 syncFromAppAllDevices 消息');
      syncFromAppAllDevices().then((result) => {
        sendResponse({ status: 'success', result });
      }).catch((error) => {
        sendResponse({ status: 'error', error: error.message });
      });
      return true;
    case 'getConfig':
      sendResponse({ config });
      break;
    case 'updateConfig':
      updateConfig(message.config).then(() => {
        sendResponse({ status: 'success' });
      }).catch((error) => {
        sendResponse({ status: 'error', error: error.message });
      });
      return true;
    case 'getSyncStatus':
      sendResponse({
        syncInProgress: isAnySyncInProgress(),
        deviceSyncStatus,
        syncProgress,
        lastSyncTime: config.lastSyncTime,
        lastError: config.lastError
      });
      break;
    case 'getAppFolders':
      getAppFolders(message.deviceId, message.serverUrl, message.apiKey).then(folders => {
        sendResponse({ folders });
      }).catch(error => {
        sendResponse({ folders: [], error: error.message });
      });
      return true;
    case 'testConnection':
      testConnection(message.serverUrl, message.apiKey).then(result => {
        sendResponse(result);
      }).catch(error => {
        sendResponse({ ok: false, error: error.message });
      });
      return true;
    case 'getEdgeFolders':
      getEdgeFolders().then(folders => {
        sendResponse({ folders });
      }).catch(error => {
        sendResponse({ folders: [], error: error.message });
      });
      return true;
    case 'addDevice':
      addDevice(message.device).then(result => {
        sendResponse(result);
      }).catch(error => {
        sendResponse({ status: 'error', error: error.message });
      });
      return true;
    case 'removeDevice':
      removeDevice(message.deviceId).then(result => {
        sendResponse(result);
      }).catch(error => {
        sendResponse({ status: 'error', error: error.message });
      });
      return true;
    case 'updateDevice':
      updateDevice(message.deviceId, message.updates).then(result => {
        sendResponse(result);
      }).catch(error => {
        sendResponse({ status: 'error', error: error.message });
      });
      return true;
    case 'getDevices':
      sendResponse({ devices: config.devices || [] });
      break;
    case 'openSyncWindow':
      try {
        openSyncWindow();
        sendResponse({ status: 'success' });
      } catch (error) {
        sendResponse({ status: 'error', error: error.message });
      }
      break;
    default:
      sendResponse({ status: 'unknown action' });
      break;
  }
});

function sendProgressToWindow() {
  chrome.runtime.sendMessage({
    action: 'syncProgress',
    progress: { ...syncProgress },
    deviceId: syncProgress.deviceId || null,
    deviceName: syncProgress.deviceName || null
  }, () => {
    if (chrome.runtime.lastError) {}
  });
}

function sendSyncCompleteToWindow(deviceId) {
  chrome.runtime.sendMessage({
    action: 'syncComplete',
    progress: { ...syncProgress },
    deviceId: deviceId || syncProgress.deviceId || null,
    deviceName: syncProgress.deviceName || null
  }, () => {
    if (chrome.runtime.lastError) {}
  });
}

function sendSyncErrorToWindow(errorMsg, deviceId) {
  chrome.runtime.sendMessage({
    action: 'syncError',
    error: errorMsg,
    deviceId: deviceId || syncProgress.deviceId || null,
    deviceName: syncProgress.deviceName || null
  }, () => {
    if (chrome.runtime.lastError) {}
  });
}

initialize();

function openSyncWindow() {
  try {
    chrome.windows.create({
      url: chrome.runtime.getURL('sync-window.html'),
      type: 'normal',
      width: 800,
      height: 600
    }, (window) => {
      if (chrome.runtime.lastError) {
        console.error('创建窗口失败:', chrome.runtime.lastError);
      } else if (window && window.id) {
        progressWindowId = window.id;
      }
    });
  } catch (error) {
    console.error('打开同步窗口异常:', error);
  }
}

chrome.runtime.onInstalled.addListener((details) => {
  console.log('插件安装/更新:', details);
  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('sync-window.html') });
  } else if (details.reason === 'update') {
    console.log('插件已更新到版本:', chrome.runtime.getManifest().version);
  }
});

chrome.action.onClicked.addListener(() => {
  const syncWindowUrl = chrome.runtime.getURL('sync-window.html');
  chrome.tabs.query({}, (tabs) => {
    const existing = tabs.find(t => t.url === syncWindowUrl);
    if (existing) {
      chrome.tabs.update(existing.id, { active: true });
      chrome.windows.update(existing.windowId, { focused: true });
    } else {
      chrome.tabs.create({ url: syncWindowUrl });
    }
  });
});

chrome.runtime.onStartup.addListener(() => {
  console.log('浏览器启动，初始化【网址收藏夹】同步助手');
  initialize();
});
