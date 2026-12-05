(function (root, factory) {
  const api = factory()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.BookmarksSupportStorage = api
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict'

  const KEYS = {
    supportedVersion: 'bookmarks.donate_supported_version',
    supportedForever: 'bookmarks.donate_supported_forever',
    autoPromptVersion: 'bookmarks.donate_auto_prompt_version',
    bannerDismissedVersion: 'bookmarks.donate_banner_dismissed_version',
  }

  const LEGACY_APP_KEYS = {
    supported: 'bookmarks.donate_supported',
    promptSeen: 'bookmarks.donate_prompt_seen',
    supportSeen: 'bookmarks.donate_support_seen',
    supportSeenShort: 'bookmarks.support_seen',
    promptDismissed: 'bookmarks.donate_prompt_dismissed',
    promptDismissedShort: 'bookmarks.prompt_dismissed',
    dismissedVersion: 'bookmarks.donate_dismissed_version',
    dismissedStart: 'bookmarks.donate_dismissed_start',
    bannerSeenVersion: 'bookmarks.donate_banner_seen_version',
    bannerDismissed: 'bookmarks.donate_banner_dismissed',
  }

  function read(storage, key) {
    try { return storage.getItem(key) || '' } catch { return '' }
  }

  function write(storage, key, value) {
    try { storage.setItem(key, value) } catch { /* 隐私模式下不可用，忽略 */ }
  }

  function remove(storage, key) {
    try { storage.removeItem(key) } catch { /* 隐私模式下不可用，忽略 */ }
  }

  function migrate(storage) {
    const supportedVersion = read(storage, KEYS.supportedVersion)
    const supportedForever = read(storage, KEYS.supportedForever) === '1'
      || read(storage, LEGACY_APP_KEYS.supported) === '1'
      || !!supportedVersion

    if (supportedForever) write(storage, KEYS.supportedForever, '1')

    const autoPromptVersion = read(storage, KEYS.autoPromptVersion)
      || read(storage, LEGACY_APP_KEYS.dismissedVersion)
    if (autoPromptVersion) write(storage, KEYS.autoPromptVersion, autoPromptVersion)

    const bannerDismissedVersion = read(storage, KEYS.bannerDismissedVersion)
      || read(storage, LEGACY_APP_KEYS.bannerSeenVersion)
      || read(storage, LEGACY_APP_KEYS.bannerDismissed)
    if (bannerDismissedVersion) write(storage, KEYS.bannerDismissedVersion, bannerDismissedVersion)

    // 只迁移/清理可证明属于 bookmarks 的旧前缀键；裸 donate_* 等键绝不读取或删除。
    Object.values(LEGACY_APP_KEYS).forEach(key => remove(storage, key))

    return { supportedVersion, supportedForever, autoPromptVersion, bannerDismissedVersion }
  }

  function markSupported(storage, version) {
    if (version) write(storage, KEYS.supportedVersion, version)
    write(storage, KEYS.supportedForever, '1')
  }

  function markAutoPromptVersion(storage, version) {
    if (version) write(storage, KEYS.autoPromptVersion, version)
  }

  function markBannerDismissed(storage, version) {
    if (version) write(storage, KEYS.bannerDismissedVersion, version)
  }

  function shouldAutoPrompt(state, version) {
    return !!version
      && !state.supportedForever
      && state.supportedVersion !== version
      && state.autoPromptVersion !== version
  }

  function shouldShowBanner(state, version) {
    return !!version
      && state.supportedVersion !== version
      && state.bannerDismissedVersion !== version
  }

  return { KEYS, migrate, markSupported, markAutoPromptVersion, markBannerDismissed, shouldAutoPrompt, shouldShowBanner }
})
