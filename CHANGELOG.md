# 📋 更新日志 (Changelog)

所有版本的详细更新记录。每个版本包含下载链接和部署配置。

> 📦 **下载地址**：[Gitee Releases](https://gitee.com/TechFunWay/bookmarks/releases) | [GitHub Releases](https://github.com/TechFunWay/bookmarks/releases)
> 🐳 **Docker 镜像**：`techfunways/bookmarks:latest`

---

## 📌 最新版本：v3.5.1

> 本版本汇总自 v3.5.0 之后的全部功能与修复。

### 🚀 快速开始

**方式一：下载安装包**
- 📥 [前往 GitHub Releases 下载 v3.5.1](https://github.com/TechFunWay/bookmarks/releases/tag/v3.5.1)
- 📥 [前往 Gitee Releases 查看 v3.5.1](https://gitee.com/TechFunWay/bookmarks/releases/tag/v3.5.1)

**方式二：Docker 一键部署**
```bash
docker pull techfunways/bookmarks:v3.5.1
docker run -d --name bookmarks -p 8901:8901 -v ./data:/app/data techfunways/bookmarks:v3.5.1
```

### 📥 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v3.5.1-linux-amd64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.1/bookmarks-v3.5.1-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v3.5.1-linux-arm64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.1/bookmarks-v3.5.1-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v3.5.1-macos-amd64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.1/bookmarks-v3.5.1-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v3.5.1-macos-arm64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.1/bookmarks-v3.5.1-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v3.5.1-windows-amd64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.1/bookmarks-v3.5.1-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v3.5.1-windows-arm64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.1/bookmarks-v3.5.1-windows-arm64.tar.gz) |

### ✨ 更新内容

#### 新增功能

- **飞牛直连与网关双入口**：飞牛版拆分为直连与网关两套独立入口，直连端口使用应用账号，网关入口使用飞牛身份，各自使用独立前端；直连端口不再暴露飞牛登录接口。
- **同步助手「测试连接」**：浏览器扩展的设备设置里可先测试服务器地址与 API Key，显示应用版本与可读取的文件夹数量，不用保存后盲试。

#### 改进

- **大批量同步更稳**：浏览器到应用的同步改为每批 100 条书签（创建、更新、删除均分批），每批单独超时与重试；服务端自动去重，中途失败可重新同步续上。
- **同步进度更真实**：按已处理的真实条数刷新进度，不再显示写死的百分比。
- **同步错误能照着排查**：服务器地址、端口、协议、服务未启动、API Key 无效或服务器错误都有具体中文提示；地址漏写 `http://` 会自动补全。
- **飞牛安装升级更可靠**：安装、升级与修改配置回调都会等待服务健康就绪后再返回，避免应用中心过早显示「打开」。

#### 问题修复

- **Chrome 扩展同步失败**：修复在扩展设置里填 `localhost:8901` 等省略协议的地址时被当成合法地址、同步却报 `Failed to fetch` 且一条书签都没同步的问题。
- **SQLite 并发写入**：修复数据库连接参数（WAL、忙等超时）实际未生效导致的 `database is locked`，大量书签同步与后台图标抓取同时进行时更稳定。
- **重复书签映射错位**：修复同目录同网址重复、部分创建被服务端跳过时，扩展记录的云端书签 ID 可能对错号的问题。
- **飞牛升级回调路径**：修复飞牛版升级提示「执行脚本出错」的问题。

#### 体验优化

- **服务器地址填写引导**：桌面端与手机端的插件下载弹窗补充服务器地址怎么填的说明，避免误填 `localhost` 或漏写协议。
- **扩展更兼容局域网地址**：扩展增加对 http 地址的访问权限，自建局域网地址也能正常同步。

---

## v3.5.0

> 本版本汇总自 v3.4.0 之后的全部功能与修复。

### 🚀 快速开始

**方式一：下载安装包**
- 📥 [前往 GitHub Releases 下载 v3.5.0](https://github.com/TechFunWay/bookmarks/releases/tag/v3.5.0)
- 📥 [前往 Gitee Releases 查看 v3.5.0](https://gitee.com/TechFunWay/bookmarks/releases/tag/v3.5.0)

**方式二：Docker 一键部署**
```bash
docker pull techfunways/bookmarks:v3.5.0
docker run -d --name bookmarks -p 8901:8901 -v ./data:/app/data techfunways/bookmarks:v3.5.0
```

### 📥 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v3.5.0-linux-amd64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.0/bookmarks-v3.5.0-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v3.5.0-linux-arm64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.0/bookmarks-v3.5.0-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v3.5.0-macos-amd64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.0/bookmarks-v3.5.0-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v3.5.0-macos-arm64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.0/bookmarks-v3.5.0-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v3.5.0-windows-amd64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.0/bookmarks-v3.5.0-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v3.5.0-windows-arm64.tar.gz](https://github.com/TechFunWay/bookmarks/releases/download/v3.5.0/bookmarks-v3.5.0-windows-arm64.tar.gz) |

### ✨ 更新内容

#### 新增功能

- **通用 HTML 书签导入导出**：由 Edge 专用升级为浏览器通用的 Netscape HTML 格式，兼容 Edge、Chrome、Firefox、Brave；支持 `.html` / `.htm` 文件，保留文件夹层级、书签图标和自定义备注，旧 `/api/import-edge` 接口继续兼容。
- **Firefox 同步扩展**：书签同步助手适配 Firefox 140+，新增 Firefox 插件下载入口、临时安装与签名分发说明；Edge / Chrome 121+ 继续可用。
- **指定位置添加书签**：添加书签时可直接放入根目录，也可选择插入到当前文件夹中任意同级项目之前；桌面端和手机端均支持，非法位置或写入失败会自动回滚。
- **Docker 可选自动更新**：新增默认关闭的 Watchtower `auto-update` 开关，可配置检查间隔和旧镜像清理，并明确 Docker Socket 挂载风险。

#### 改进

- **备注搜索**：桌面端和手机端搜索支持同时匹配标题、网址和自定义备注。
- **JSON 导入**：保留书签和文件夹的公开/私有状态；遇到非法状态时返回明确错误，避免写入失败或误导入。
- **安装文档**：README 新增零基础安装教程，覆盖 Windows、macOS、Linux、Docker、飞牛五种方式，并逐项解释启动参数、数据备份、升级与常见问题。
- **插件下载引导**：下载弹窗区分 Edge/Chrome 与 Firefox，分别展示安装步骤和版本要求。

#### 问题修复

- **公开书签隐私**：公开书签接口不再返回书签备注，公开门户和公开列表同步停止展示备注，避免备注中的私密内容泄露。
- **扩展下载缺失或过期**：调整扩展包生成与嵌入顺序，确保应用内 Edge/Chrome/Firefox 下载链接使用本次构建的插件，避免旧包或 404。
- **HTML 特殊字符**：统一各端口 HTML 导出逻辑，正确转义标题、网址和图标中的特殊字符，减少导入其他浏览器时格式错乱。

#### 体验优化

- **手机登录页**：改用动态视口和绝对定位背景，移除移动端毛玻璃效果，调整输入字号与滚动方式，小屏登录更稳定。
- **添加书签流程**：根目录添加不再强制先选择文件夹，添加位置默认“添加到末尾”，减少操作步骤。
- **搜索提示**：桌面端和手机端搜索提示同步更新为“标题、网址或备注”，让可搜索范围更直观。

---

## v3.4.0

> 本版本汇总自 v3.3.0 之后的全部功能与修复。

### 🚀 快速开始

**方式一：下载安装包**
- 📥 [前往 Gitee Releases 下载 v3.4.0](https://gitee.com/TechFunWay/bookmarks/releases/tag/v3.4.0)

**方式二：Docker 一键部署**
```bash
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks
docker-compose up -d
```

### 📥 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v3.4.0-linux-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.4.0/bookmarks-v3.4.0-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v3.4.0-linux-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.4.0/bookmarks-v3.4.0-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v3.4.0-macos-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.4.0/bookmarks-v3.4.0-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v3.4.0-macos-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.4.0/bookmarks-v3.4.0-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v3.4.0-windows-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.4.0/bookmarks-v3.4.0-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v3.4.0-windows-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.4.0/bookmarks-v3.4.0-windows-arm64.tar.gz) |

### ✨ 更新内容

**书签支持自定义图标**
- 电脑端、手机端、后台编辑书签时均可上传本地图片作为图标，自动居中裁方并压缩成 512×512。
- 手机端长按书签新增「自定义图标」直达入口：一键上传或恢复自动获取，不用再进编辑表单。
- 修改书签网址不再覆盖已上传的自定义图标。

**桌面快捷方式**
- 新增「添加到桌面」：为每个书签生成专用跳转页，手机浏览器「添加到主屏幕」即得到带自定义图标的快捷方式，点开直达网站；iPhone、安卓、电脑分别有操作引导。
- 支持浏览器首页快捷方式：复制跳转链接添加到浏览器首页，图标同样使用自定义图。

**应用图标可以换了**
- 后台「系统设置」新增「应用图标」：上传一张方图，即可自定义「网址收藏夹」本身的图标，手机添加到主屏幕时显示的就是它。
- 修复飞牛网关下添加到主屏幕时应用图标失效的问题。

**支持作者弹窗统一升级**
- 电脑端、手机端、后台三端弹窗精简为标准形态：文案一段、单枚赞赏码、一屏展示不截断，与其他应用统一。
- 点「已支持」可填写赞赏金额（预设 1/5/10/50 元或自定义），金额随匿名支持统计一并上报。

**图标更清晰**
- 网站图标自动抓取优先高清来源（apple-touch-icon、大尺寸图标），应用内书签图标显示更清晰。
- 抓取到的图标自动保存到本地，展示更稳定。

**其他**
- 赞赏提示改为按版本记忆：支持过后应用升级，还会再提示一次。
- 修复发行压缩包混入 macOS 资源叉文件的问题。

---

## v3.3.2

### 🚀 快速开始

**方式一：下载安装包**
- 📥 [前往 Gitee Releases 下载 v3.3.2](https://gitee.com/TechFunWay/bookmarks/releases/tag/v3.3.2)

**方式二：Docker 一键部署**
```bash
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks
docker-compose up -d
```

### 📥 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v3.3.2-linux-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.2/bookmarks-v3.3.2-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v3.3.2-linux-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.2/bookmarks-v3.3.2-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v3.3.2-macos-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.2/bookmarks-v3.3.2-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v3.3.2-macos-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.2/bookmarks-v3.3.2-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v3.3.2-windows-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.2/bookmarks-v3.3.2-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v3.3.2-windows-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.2/bookmarks-v3.3.2-windows-arm64.tar.gz) |

### ✨ 更新内容

**书签支持自定义图标**
- 电脑端、手机端、后台编辑书签时均可上传本地图片作为图标，自动居中裁方并压缩成 512×512。
- 手机端长按书签新增「自定义图标」直达入口：一键上传或恢复自动获取，不用再进编辑表单。
- 修改书签网址不再覆盖已上传的自定义图标。

**桌面快捷方式**
- 新增「添加到桌面」：为每个书签生成专用跳转页，手机浏览器「添加到主屏幕」即得到带自定义图标的快捷方式，点开直达网站；iPhone、安卓、电脑分别有操作引导。
- 支持浏览器首页快捷方式：复制跳转链接添加到浏览器首页，图标同样使用自定义图。

**应用图标可以换了**
- 后台「系统设置」新增「应用图标」：上传一张方图，即可自定义「网址收藏夹」本身的图标，手机添加到主屏幕时显示的就是它。
- 修复飞牛网关下添加到主屏幕时应用图标失效的问题。

**图标更清晰**
- 网站图标自动抓取优先高清来源（apple-touch-icon、大尺寸图标），应用内书签图标显示更清晰。
- 抓取到的图标自动保存到本地，展示更稳定。

**其他**
- 赞赏提示改为按版本记忆：支持过后应用升级，还会再提示一次。
- 修复发行压缩包混入 macOS 资源叉文件的问题。

---

## v3.3.0

### 🚀 快速开始

**方式一：下载安装包**
- 📥 [前往 Gitee Releases 下载 v3.3.0](https://gitee.com/TechFunWay/bookmarks/releases/tag/v3.3.0)

**方式二：Docker 一键部署**
```bash
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks
docker-compose up -d
```

### 📥 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v3.3.0-linux-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.0/bookmarks-v3.3.0-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v3.3.0-linux-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.0/bookmarks-v3.3.0-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v3.3.0-macos-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.0/bookmarks-v3.3.0-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v3.3.0-macos-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.0/bookmarks-v3.3.0-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v3.3.0-windows-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.0/bookmarks-v3.3.0-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v3.3.0-windows-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.3.0/bookmarks-v3.3.0-windows-arm64.tar.gz) |

### ✨ 更新内容

**链接检测更准确**
- 能区分「确定失效」和「可能无法访问」的链接，网络超时、DNS、证书等错误细分归类，不再直接当作失效。
- 修复跳转链接和部分限制普通请求的网站被误判为失效的问题。
- 遇到 403 拦截页（如 Cloudflare 防护）自动用无头浏览器复检，大幅降低误判。
- 「清理失效」新增按 HTTP 状态码分组视图，批量处理失效书签更直观。

**去重复更灵活**
- 去重复页支持自定义判定规则，并支持勾选批量删除，清理相似书签更省心。

**飞牛 NAS 一键登录**
- 支持从飞牛桌面一键登录并绑定账号，无需手动输入密码。
- 修复应用端口入口识别，桌面图标直接打开正确访问地址。
- 飞牛登录入口界面焕新。

**☕ 应用内赞赏支持**
- 管理后台新增「请作者喝杯咖啡」：完全免费、无广告，赞赏自愿、金额随意（1 元也是心意），不支付不影响任何功能。
- 应用每次启动后进入控制台弹出赞赏窗口：点【暂不支持】本次运行内不再弹出（刷新页面不重复弹），重启应用后再次提示；点【已支持】发送成功后永不再提示，发送失败则继续提示；顶部横幅同步保留。
- 匿名计数与设备统计改进：设备唯一标识升级为系统机器标识（容器重建、卸载重装后身份稳定），不再上报主机名，支持按设备类型/系统/架构统计装机分布。

**🎨 全新 3D 玻璃质感图标**
- 全新立体玻璃风格应用图标：飞牛应用中心、桌面入口、浏览器扩展、网页 favicon、PWA 图标全端统一换新，小尺寸下依然清晰。

**低配设备使用更流畅**
- 优化大量书签打开时的加载、图标请求和列表渲染，低配置 NAS、旧电脑和手机上滚动、管理书签更顺畅。
- 添加书签不再等待网页信息抓取，先立即保存，再自动补全标题和图标。
- 后台页面改用本地字体，不再等待远程字体加载。

**手机端体验**
- 补齐添加到手机桌面的应用图标，作为快捷方式打开时显示更完整。

---

## v3.0.0

### 🚀 快速开始

**方式一：下载安装包**
- 📥 [前往 Gitee Releases 下载 v3.0.0](https://gitee.com/TechFunWay/bookmarks/releases/tag/v3.0.0)
- 📥 [前往 GitHub Releases 下载 v3.0.0](https://github.com/TechFunWay/bookmarks/releases/tag/v3.0.0)

**方式二：Docker 一键部署**
```bash
# 克隆项目 (Gitee)
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks

# 或者 (GitHub)
# git clone https://github.com/TechFunWay/bookmarks.git
# cd bookmarks

# 启动服务
docker-compose up -d

# 访问应用
open http://localhost:8901
```

### 📥 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v3.0.0-linux-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.0.0/bookmarks-v3.0.0-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v3.0.0-linux-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.0.0/bookmarks-v3.0.0-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v3.0.0-macos-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.0.0/bookmarks-v3.0.0-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v3.0.0-macos-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.0.0/bookmarks-v3.0.0-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v3.0.0-windows-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.0.0/bookmarks-v3.0.0-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v3.0.0-windows-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.0.0/bookmarks-v3.0.0-windows-arm64.tar.gz) |
| Docker | multiarch | [bookmarks-v3.0.0-docker-multiarch.tar](https://gitee.com/TechFunWay/bookmarks/releases/download/v3.0.0/bookmarks-v3.0.0-docker-multiarch.tar) |

### 🐳 Docker 部署配置

```bash
# 克隆项目
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks

# 使用项目根目录的 docker-compose.yaml 启动
docker-compose up -d
```

### ✨ 更新内容

- 全新版本，包含最新功能和优化

---

## v2.2.0


### 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v2.2.0-linux-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.2.0/bookmarks-v2.2.0-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v2.2.0-linux-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.2.0/bookmarks-v2.2.0-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v2.2.0-macos-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.2.0/bookmarks-v2.2.0-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v2.2.0-macos-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.2.0/bookmarks-v2.2.0-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v2.2.0-windows-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.2.0/bookmarks-v2.2.0-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v2.2.0-windows-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.2.0/bookmarks-v2.2.0-windows-arm64.tar.gz) |

### 🐳 Docker 部署配置

```bash
# 克隆项目
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks

# 使用项目根目录的 docker-compose.yaml 启动
docker-compose up -d
```

### 更新内容

- 新增功能和性能优化

---

## v2.1.0


### 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v2.1.0-linux-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.1.0/bookmarks-v2.1.0-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v2.1.0-linux-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.1.0/bookmarks-v2.1.0-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v2.1.0-macos-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.1.0/bookmarks-v2.1.0-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v2.1.0-macos-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.1.0/bookmarks-v2.1.0-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v2.1.0-windows-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.1.0/bookmarks-v2.1.0-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v2.1.0-windows-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.1.0/bookmarks-v2.1.0-windows-arm64.tar.gz) |

### 🐳 Docker 部署配置

```bash
# 克隆项目
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks

# 使用项目根目录的 docker-compose.yaml 启动
docker-compose up -d
```

### 更新内容

- 更新：浏览器同步插件支持同时同步多个设备，每个设备独立配置设置
- 新增：免登录功能（开启免登录后实际使用的是管理员数据）
- 新增：新增分类显示页面，支持滑动缩放图标大小

---

## v2.0.0


### 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v2.0.0-linux-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.0.0/bookmarks-v2.0.0-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v2.0.0-linux-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.0.0/bookmarks-v2.0.0-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v2.0.0-macos-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.0.0/bookmarks-v2.0.0-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v2.0.0-macos-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.0.0/bookmarks-v2.0.0-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v2.0.0-windows-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.0.0/bookmarks-v2.0.0-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v2.0.0-windows-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v2.0.0/bookmarks-v2.0.0-windows-arm64.tar.gz) |

### 🐳 Docker 部署配置

```bash
# 克隆项目
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks

# 使用项目根目录的 docker-compose.yaml 启动
docker-compose up -d
```

### 更新内容

- 全新架构重构
- 新增多用户支持
- 新增用户认证系统（注册/登录/登出）
- 新增管理员用户管理功能
- 新增安全问题密码重置
- 新增 API Key 认证（支持浏览器扩展同步）
- 新增系统自动升级功能
- 新增书签备注功能
- 优化数据库结构和性能

---

## v1.9.0


### 下载链接

| 平台 | 架构 | 下载地址 |
|------|------|----------|
| Linux | amd64 | [bookmarks-v1.9.0-linux-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v1.9.0/bookmarks-v1.9.0-linux-amd64.tar.gz) |
| Linux | arm64 | [bookmarks-v1.9.0-linux-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v1.9.0/bookmarks-v1.9.0-linux-arm64.tar.gz) |
| macOS | amd64 | [bookmarks-v1.9.0-macos-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v1.9.0/bookmarks-v1.9.0-macos-amd64.tar.gz) |
| macOS | arm64 | [bookmarks-v1.9.0-macos-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v1.9.0/bookmarks-v1.9.0-macos-arm64.tar.gz) |
| Windows | amd64 | [bookmarks-v1.9.0-windows-amd64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v1.9.0/bookmarks-v1.9.0-windows-amd64.tar.gz) |
| Windows | arm64 | [bookmarks-v1.9.0-windows-arm64.tar.gz](https://gitee.com/TechFunWay/bookmarks/releases/download/v1.9.0/bookmarks-v1.9.0-windows-arm64.tar.gz) |

### 🐳 Docker 部署配置

```bash
# 克隆项目
git clone https://gitee.com/TechFunWay/bookmarks.git
cd bookmarks

# 使用项目根目录的 docker-compose.yaml 启动
docker-compose up -d
```

### 更新内容

- 性能优化和bug修复

---

## v1.4.0


### 下载链接

请从 [Gitee Releases](https://gitee.com/TechFunWay/bookmarks/releases) 或 [GitHub Releases](https://github.com/TechFunWay/bookmarks/releases) 页面下载对应版本。

### 更新内容

- 新增背景设置功能，支持默认背景、纯色背景、自定义图片背景
- 新增面板透明度调节功能，可调节列表和结构面板的透明度
- 新增每页显示数量保存功能，设置自动保存到数据库，跨浏览器同步
- 优化浅色主题下选中数字的显示效果
- 调整PC端列表布局高度，解决内容超出问题
- 性能优化和bug修复

---

## v1.2.0


### 下载链接

请从 [Gitee Releases](https://gitee.com/TechFunWay/bookmarks/releases) 或 [GitHub Releases](https://github.com/TechFunWay/bookmarks/releases) 页面下载对应版本。

### 更新内容

- 新增导入导出功能，支持JSON格式书签的导入和导出
- 新增Edge浏览器支持，支持导入和导出Edge浏览器的HTML格式书签
- 新增主题切换功能，支持浅色和深色主题切换
- 优化了文件夹选择功能，修复了导入时无法选择文件夹的问题
- 修复了交叉编译问题，支持生成不同架构的Linux二进制文件
- 性能优化和bug修复

---

## v1.1.0


### 下载链接

请从 [Gitee Releases](https://gitee.com/TechFunWay/bookmarks/releases) 或 [GitHub Releases](https://github.com/TechFunWay/bookmarks/releases) 页面下载对应版本。

### 更新内容

- 新增搜索功能，支持按网址名称搜索
- 手机端适配优化
- 性能优化和bug修复

---

## v1.0.0


### 下载链接

请从 [Gitee Releases](https://gitee.com/TechFunWay/bookmarks/releases) 或 [GitHub Releases](https://github.com/TechFunWay/bookmarks/releases) 页面下载对应版本。

### 更新内容

- 初始版本发布
- 基础文件夹和书签管理功能
- 拖拽排序支持
- 批量操作功能
- 网页元数据获取
- 响应式设计，适配不同屏幕尺寸
- 现代化美观界面
- 支持内网HTTPS站点访问
