# 网址收藏夹

一个简单易用的网址收藏夹管理工具，基于Go语言后端和Vue.js前端构建。

![Bookmark Manager](bookmarks.png)

## 应用截图

![网址收藏夹应用界面](docs/screenshots/app-screenshot.jpg)

---

# 🚀 **最新动态与更新日志**

> **👉 完整更新日志、各平台下载链接和 Docker 部署配置请查看：[CHANGELOG.md](CHANGELOG.md)**
>
> **📥 下载地址**：[Gitee Releases](https://gitee.com/TechFunWay/bookmarks/releases) | [GitHub Releases](https://github.com/TechFunWay/bookmarks/releases)

**最新版本：v3.5.1** - 飞牛双入口、Chrome 同步修复与大批量同步可靠性 | [查看详情](CHANGELOG.md) | [立即下载 (GitHub)](https://github.com/TechFunWay/bookmarks/releases/tag/v3.5.1)

---

## ☕ 请作者喝杯咖啡

本应用完全免费、无广告、开源，你的书签数据始终存储在你自己的设备上。

如果它帮到了你，欢迎请作者喝杯咖啡——**金额随意，1 元也是心意**。当然，不赞赏也完全可以，所有功能不受任何影响，项目会持续维护。

<p align="center"><img src="static/img/donate-wechat.png" alt="微信收款码" width="240" /></p>

---

## 功能特性

- 📁 **文件夹管理** - 创建、编辑、删除文件夹，支持嵌套结构
- 🔖 **书签管理** - 添加、编辑、删除网址书签，支持批量操作
- 🔄 **拖拽排序** - 支持文件夹和书签的拖拽重排序
- 📦 **批量操作** - 批量选择、删除和移动书签
- 🌐 **元数据获取** - 自动获取网页标题和favicon图标
- 🎨 **现代化界面** - 简洁美观的用户界面
- 📱 **响应式设计** - 适配不同屏幕尺寸
- ⚡ **快速响应** - 基于SQLite本地数据库，查询速度快
- 🔒 **安全可靠** - 支持内网HTTPS站点访问
- 📤 **导入导出** - 支持完整备份的 JSON 格式，以及 Edge / Chrome / Firefox / Brave 通用的 HTML 书签格式
- 🧩 **浏览器扩展** - 支持 Edge / Chrome / Firefox 的书签双向同步
- 🎨 **主题切换** - 支持浅色和深色主题切换
- 🎨 **背景设置** - 支持自定义背景（默认、纯色、图片），可调节面板透明度
- 📊 **每页显示** - 支持自定义每行显示的书签数量（1-6个）
- 🔍 **搜索功能** - 支持同时搜索书签标题、网址和自定义备注
- 📍 **指定位置添加** - 添加书签时可选择插入到某个同级项目之前，无需逐条上移
- 💾 **配置保存** - 书签、排序和大部分显示配置按账号保存；部分主题、移动端视图等浏览器本地偏好仅在当前浏览器中保存

## 浏览器扩展

应用设置里可下载书签同步扩展，支持 Edge / Chrome 121+ 与 Firefox 140+。扩展通过 API Key 与当前账号绑定，可双向同步书签和文件夹。

Firefox 正式版不能安装未签名扩展：临时自用可在 `about:debugging#/runtime/this-firefox` 中载入解压后的 `manifest.json`，重启 Firefox 后需重新载入；正式分发需使用 AMO 或其他渠道签名的 XPI。

## 多用户、权限与公共书签

项目支持在同一个实例中创建多个用户。书签树和用户配置使用账号维度隔离，适合部署在飞牛 NAS 上供家人或朋友共同使用。需要注意：这是同一个 SQLite 数据库中的逻辑隔离，不是为每个用户创建独立数据库文件。

### 当前行为

| 问题 | 当前行为 |
| --- | --- |
| 文件夹、书签和排序是否独立 | 是。普通接口会按当前登录用户的 `user_id` 查询、创建、修改、删除和排序，用户 A 无法通过普通接口读取或操作用户 B 的私有数据。 |
| 主题、背景、页面布局等配置是否独立 | 不完全一致。显示开关、每行数量、默认首页、文件夹视图缩放和桌面端背景等配置保存在用户级 `sys_config` 中；部分主题、移动端视图/背景和模板排序仍保存在浏览器 `localStorage`，同一浏览器切换账号时可能沿用本地偏好。 |
| 浏览器扩展同步范围 | 是。扩展使用 `X-API-Key`，API Key 先解析到所属用户，随后所有同步查询和写入都限制在该用户的数据范围内。不要在多个账号之间共用 API Key。 |
| 管理员能否操作其他用户数据 | 可以。管理员后台可以查看指定用户的书签树、修改或删除节点、为用户创建节点、调整排序，并导出指定用户的 JSON 数据。相关操作受管理员接口保护。 |
| 免登录模式的数据归属 | 未携带有效 Token 的访客会以当前第一个启用的管理员账号访问和修改数据；所有未登录访客看到的是同一份管理员数据。免登录模式不等于为每位访客创建临时账号。携带有效 Token 的用户仍会使用自己的数据。 |

### 公共书签与共享收藏夹的边界

当前已经支持“公开书签”：书签可以设置为 `public`，并通过“公开门户”、`/public-bookmarks.html` 和 `/api/public-tree` 对外展示。公开内容不是用户私有树的一部分，其他用户不能因此获得该书签的编辑或删除权限。

当前还不支持真正的“公共收藏夹/共享文件夹”模型：

- 文件夹仍归属于创建它的用户，不能把整个文件夹授权给多个用户共同维护；
- 管理员可以为指定用户预置书签，也可以把书签设为公开，但这不是一个所有用户共同挂载的公共目录；
- 暂无把公开书签一键复制到当前用户收藏夹的接口或页面，用户需要手动重新添加，或由管理员分别预置副本；
- 因此下面这种“管理员维护一份公共收藏夹、用户各自拥有私人收藏夹”的结构目前尚未完整实现：

```text
公共收藏夹（当前版本：仅支持公开书签展示，不支持共享目录）
├── 常用工具
├── 公司系统
└── 推荐网站

用户 A / 用户 B：各自独立的私人收藏夹
```

公共收藏夹、指定文件夹共享、公共书签复制等功能可作为后续版本的独立权限模型设计；在实现前不会把现有的“公开书签”描述为“共享收藏夹”，以免造成权限预期误解。

## 安装与使用（零基础照着做）

### 0. 先搞懂一件事：它是网页服务

**它不是一个双击就弹窗的桌面软件，装了也不会在桌面出现图标。** 程序启动后，会在你的电脑上开一个「网站」，你用**浏览器**访问就能用。

- 启动时弹出的那个**黑色命令行窗口，就是服务本身**，用的时候**千万别关它**——一关窗口，网站就停了。
- 双击 `bookmarks.exe` 之所以看起来「没反应」，是因为它是**后台服务**、不带界面。请按下面 Windows 一节的 `启动.bat` 启动，或在命令行里启动。
- 第一次打开要**注册**，第一个注册的账号自动成为**管理员**。
- 本应用的前端页面**已经打包进程序里**，不需要另外放前端文件夹，解压出程序直接启动就行。

### 1. 选一种安装方式

| 你的情况 | 用哪个方式 | 一句话理由 |
|---|---|---|
| 有一台飞牛 NAS | 飞牛 fnOS | 点几下装好，开机自启，手机随时访问 |
| 有 Docker（群晖/威联通/服务器/自己电脑） | Docker | 一条命令，升级方便，数据不丢 |
| Windows 电脑，不想装任何东西 | Windows | 解压即用 |
| Mac 电脑 | macOS | 解压即用 |
| Linux 服务器 | Linux | 解压即用，可配开机自启 |

下载渠道（五种方式都用这里的包）：

| 渠道 | 地址 |
|---|---|
| GitHub Releases（推荐） | <https://github.com/TechFunWay/bookmarks/releases> —— 各平台压缩包、飞牛 `.fpk`、`docker-compose.yml` |
| Gitee 发行版 | <https://gitee.com/TechFunWay/bookmarks/releases> —— 国内镜像，产物与 GitHub 一致 |
| Docker 镜像 | `docker pull techfunways/bookmarks:latest`（amd64 / arm64 多平台） |
| 官网介绍页 | <https://techfunway.wycto.cn/fnapp/bookmarks> |

**文件名怎么读**：`bookmarks-v3.3.0-linux-amd64.tar.gz`

- `windows` / `macos` / `linux` = 系统（`macos` 就是 macOS）
- `amd64` = Intel/AMD 的 64 位（绝大多数电脑）；`arm64` = ARM 64 位（Apple 芯片、部分 NAS）
- 注意：本应用的压缩包**所有系统都是 `.tar.gz` 格式**（连 Windows 也是）。Windows 上请用 7-Zip 或 Bandizip 解压。
- `.fpk` 是飞牛安装包；`.oci.tar` 是给「离线导入 Docker 镜像」用的，普通用户请忽略。

### 2. 方式一：Windows

1. **下载** `bookmarks-v<版本>-windows-amd64.tar.gz`。
2. **解压**：右键压缩包 →「7-Zip / Bandizip」→ 解压到当前文件夹。
   Windows 自带的「全部解压缩」不认识 `.tar.gz`，没装 7-Zip 就先装一个（免费）。**不要在压缩包里直接双击运行。**
   解压后目录里应该就只有 `bookmarks.exe`（前端已内置在程序里，不需要其它文件夹）。
3. **推荐做法：做一个启动脚本**（直接解决「双击没反应」）。在解压目录里：右键 → 新建 → 文本文档 → 粘贴下面内容 → 保存 → 把文件名连同扩展名改成 `启动.bat`（注意从 `.txt` 改成 `.bat`）：

   ```bat
   @echo off
   cd /d "%~dp0"
   start "" http://localhost:8901
   bookmarks.exe -dataUrl .\data
   pause
   ```

   四行的意思：`cd /d "%~dp0"` 切到脚本所在目录；`start` 打开浏览器；第三行启动服务（数据存到当前目录的 `data` 文件夹）；`pause` 让窗口在出错时不闪退，方便看报错。以后**双击 `启动.bat` 就能用**。
4. **或者手动启动**：在解压目录的地址栏输入 `cmd` 回车（在该目录打开命令行），输入 `bookmarks.exe -dataUrl .\data` 回车。
5. **成功的样子**：窗口里出现 `监听端口: 8901` 这类字样，并且停在那里不再往下刷，就是启动成功了。
6. **打开使用**：浏览器地址栏输入 <http://localhost:8901>，先点「立即注册」建管理员账号。
7. **关闭服务**：在那个黑窗口按 `Ctrl + C`，或直接关掉窗口。

### 3. 方式二：macOS

1. **先看芯片**：苹果菜单 → 关于本机 →「芯片」一栏。`Apple M1 / M2 / M3 / M4` 下载 `macos-arm64`；`Intel` 下载 `macos-amd64`。
2. **解压**：双击 `.tar.gz` 即自动解压出同名文件夹。
3. **第一次运行会被系统拦住**（程序未签名，属正常现象）：右键点 `bookmarks` 文件 → 打开 → 再点「打开」；或在终端执行一次 `xattr -d com.apple.quarantine ./bookmarks`。
4. **启动**：打开「终端」，`cd` 到解压出来的目录，执行：

   ```bash
   ./bookmarks -dataUrl ./data
   ```

   > 偷懒写法：在访达里把文件夹拖进终端窗口，会自动填好路径。
5. **打开使用**：浏览器访问 <http://localhost:8901>。

### 4. 方式三：Linux

1. **看架构**：`uname -m` —— `x86_64` 用 `linux-amd64`，`aarch64` 用 `linux-arm64`。
2. **解压并赋权**：

   ```bash
   tar -xzf bookmarks-v3.3.0-linux-amd64.tar.gz
   cd bookmarks-v3.3.0-linux-amd64
   chmod +x bookmarks      # 不写这步会报 Permission denied
   ```

3. **前台试跑**：`./bookmarks -dataUrl ./data`，浏览器能打开就说明没问题，`Ctrl + C` 停掉。
4. **后台常驻（systemd）**：新建 `/etc/systemd/system/bookmarks.service`：

   ```ini
   [Unit]
   Description=Bookmarks 书签收藏
   After=network.target
   
   [Service]
   Type=simple
   WorkingDirectory=/opt/bookmarks
   ExecStart=/opt/bookmarks/bookmarks -dataUrl /opt/bookmarks/data
   Restart=always
   RestartSec=3
   User=bookmarks
   
   [Install]
   WantedBy=multi-user.target
   ```

   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now bookmarks
   sudo systemctl status bookmarks      # 看是否 active (running)
   ```
5. **放行端口**：`sudo ufw allow 8901/tcp`（Debian/Ubuntu）或 `sudo firewall-cmd --add-port=8901/tcp --permanent && sudo firewall-cmd --reload`（CentOS/RHEL）。

### 5. 方式四：Docker（推荐 NAS / 服务器）

1. **先装 Docker**：Windows / macOS 装 [Docker Desktop](https://www.docker.com/products/docker-desktop/)，Linux 用 `curl -fsSL https://get.docker.com | sh`。装完等托盘图标变绿，或 `docker info` 能正常输出再继续。
2. **推荐用 compose**：新建一个目录，放入 `docker-compose.yml`：

   ```yaml
   services:
     bookmarks:
       image: techfunways/bookmarks:latest
       container_name: bookmarks
       restart: unless-stopped
       ports:
         - "8901:8901"            # 左边是电脑上的端口，右边是容器内端口，别改右边
       volumes:
         - ./data:/app/data       # 数据目录，映射到当前目录下的 data/
       environment:
         - TZ=Asia/Shanghai
   ```

   ```bash
   docker compose up -d        # 启动
   docker compose logs -f      # 看日志，Ctrl+C 退出查看（不会停服务）
   docker compose down         # 停止（数据在 ./data 里，不会丢）
   docker compose pull && docker compose up -d   # 升级
   ```

3. **或者一条命令**：

   ```bash
   docker run -d --name bookmarks \
     -p 8901:8901 \
     -v /你的路径/bookmarks-data:/app/data \
     -e TZ=Asia/Shanghai \
     --restart unless-stopped \
     techfunways/bookmarks:latest
   ```

4. **端口被占用**：改冒号**左边**的数字，例如 `-p 18901:8901`，然后访问 `http://localhost:18901`。改右边（容器内端口）会导致打不开，这是最常见的错误。
5. **数据在哪**：compose 用相对路径 `./data` 就是当前目录下的 `data/`；用命名卷的话，`docker volume inspect <卷名>` 能看到宿主机实际路径。**删容器不丢数据，删卷才丢。**
6. **可选：开启自动更新（默认关闭）**：把仓库里的 `.env.example` 复制为 `.env`，将 `COMPOSE_PROFILES=` 改成 `COMPOSE_PROFILES=auto-update`，再执行 `docker compose up -d`。Watchtower 会按 `WATCHTOWER_POLL_INTERVAL`（默认 86400 秒，即每天一次）检查并更新带 `bookmarks-auto-update` 标签的镜像；关闭时把 `COMPOSE_PROFILES=` 留空并执行 `docker compose up -d --remove-orphans`。

   > **安全提醒**：Watchtower 需要挂载 `/var/run/docker.sock`，这等于把 Docker 宿主机的 root 级控制权交给该容器。请只在可信主机上开启，并先备份 `./data`；scope 标签只能限制更新范围，不能降低这份权限。

### 6. 方式五：飞牛 fnOS（应用中心安装包）

1. **看 CPU 架构**：飞牛「系统设置 → 关于」里看处理器。Intel / AMD 选 `x86`，ARM 选 `arm64`。
2. **下载** `techfunway.bookmarks-v<版本>-x86.fpk` 或 `techfunway.bookmarks-v<版本>-arm64.fpk`。
   注意包名里 `techfunway` 和 `bookmarks` 之间是**点号 `.`**，不是横杠。
3. **安装**：飞牛桌面 → 应用中心 → 右上角「手动安装」→ 选择下载的 `.fpk` → 等待完成。
4. **打开**：装好后桌面出现「书签收藏」图标，点开即用。走飞牛统一网关，**不用记端口、不用自己输地址**。
5. **登录**：可以点「使用飞牛 NAS 登录」，也可以普通账号密码注册登录。
6. **数据位置**：存在飞牛的应用数据目录里，**卸载应用不会删数据**，重装 / 升级都不丢。

### 7. 启动参数逐项说明

用 `bookmarks.exe -h`（macOS / Linux 用 `./bookmarks -h`）可以随时看到参数列表。

| 参数 | 默认值 | 是干什么的 | 什么时候需要改 |
|---|---|---|---|
| `-port` | `8901` | 服务监听哪个端口，就是浏览器地址里 `:` 后面那个数字 | 端口被别的软件占用时改，例如 `-port 18901`，然后访问 `http://localhost:18901` |
| `-host` | 空（自动：本机回环 + 本机局域网 IPv4） | 直连端口监听地址。留空只监听 `127.0.0.1` 和本机各网卡的局域网 IPv4，**不监听 IPv6 全地址**（安全默认，飞牛应用中心审核要求） | 需要让局域网外的设备访问（含 IPv6 公网可达）时显式填 `0.0.0.0`（Go 做 IPv4+IPv6 双栈监听，存在直接暴露风险，确认网络环境后再用）；填 `127.0.0.1` 只允许本机访问 |
| `-dataUrl` | `./data` | **所有数据都放这个文件夹**：SQLite 数据库、自定义图标等。注意这个参数名是 `dataUrl`（大小写敏感），**不是** `-data-dir` | 想把数据放到别的盘（如 NAS 存储空间、D 盘）时改 |
| `-logmode` | `release` | 日志详细程度；`debug` 会打印更多调试信息 | 排查问题时临时改 `debug`，平时别动 |
| `-deviceType` | 空 | 部署形态标签，只用于匿名统计里的「部署形态」 | 一般不用管。Docker 镜像已自动传 `-deviceType=docker` |
| `-insecureTLS` | 关 | 抓取网页标题 / 图标时跳过 HTTPS 证书校验 | **只在内网使用自签名证书、抓不到图标时**加；公网环境别开 |
| `-disableStats` | 关 | 关闭匿名使用统计上报 | 不想上报任何数据时加这个开关（也可设 `DISABLE_STATS=1`） |
| `-fnos-app` | 关 | 以飞牛统一网关模式运行（走 Unix Socket） | **只在飞牛上由安装包自动加**，手动部署不要用 |
| `-gateway-prefix` | `/app/techfunway-bookmarks` | 飞牛网关路径前缀（配合 `-fnos-app`） | 一般不改 |
| `-gateway-socket` | 空 | 飞牛网关 Socket 路径（配合 `-fnos-app`） | 同上，飞牛安装包自动填 |
| `-h` / `-help` | — | 打印全部参数说明后退出 | 忘了参数怎么写 |

**重置密码要单独的工具**（主程序上没有这个参数）：应用附带一个独立的 `reset-password` 程序，参数如下：

| 参数 | 默认值 | 是干什么的 |
|---|---|---|
| `-db` | `./data/db/database.db` | 数据库文件路径（重置工具专用的参数） |
| `-username` | 空 | 要重置密码的用户名；留空则自动查找管理员账号 |
| `-password` | — | 新密码（至少 6 位） |

用法示例：`./reset-password -username admin -password 你的新密码`。

**环境变量对照表**：环境变量优先级**高于**命令行参数（Docker 里就是靠它传参）。

| 环境变量 | 对应参数 | 说明 |
|---|---|---|
| `HOST` | `-host` | 直连端口监听地址；留空=仅本机回环+局域网 IPv4，`0.0.0.0`=全部地址（含 IPv6，公网可达） |
| `LOG_MODE` | `-logmode` | `release` / `debug` |
| `DISABLE_STATS` | `-disableStats` | 设 `1` 关闭匿名统计上报 |
| `STATS_ENDPOINT` | 无 | 统计上报地址，仅测试时改 |

**常用组合示例**（每条都写明做了什么）：

```bat
:: Windows：换端口到 18901，数据放 D 盘（避开系统盘）
bookmarks.exe -port 18901 -dataUrl D:\bookmarks-data
```

```bash
# macOS / Linux：换端口 + 数据放指定目录
./bookmarks -port 18901 -dataUrl /mnt/disk/bookmarks
```

### 8. 数据存在哪、怎么备份、怎么升级

数据全部在 `-dataUrl` 指定的目录里（默认 `./data`）：

```
data/
├── db/database.db    ← 数据库（账号、文件夹、书签全在这）
└── ...               ← 自定义图标等文件
```

- **备份**：停服务后把整个 `data` 目录复制走即可；也可以在应用内「备份」里生成并下载 `.db` 文件。
- **恢复**：应用内「备份 → 恢复」支持从**本地上传**一个 `.db` 备份文件恢复，恢复前会自动做一次安全快照，失败不会改动现有数据。换电脑迁移就用这个。
- **升级**：替换掉 `bookmarks` 程序（或 `docker compose pull && docker compose up -d`），**`data` 目录一个字都不要动**，重启后自动迁移数据库结构，数据不会丢。

### 9. 常见问题

**① 双击 `bookmarks.exe` 没反应 / 窗口一闪就没了**
→ 它是后台服务，不是桌面软件。用 `启动.bat` 启动；想看报错就在该目录开命令行运行 `bookmarks.exe`，窗口会停住并打印错误。

**② 浏览器打开是 404 / 空白**
→ 本应用前端**已内置**，正常不会 404。若出现，多半是下载的不是发行包、或解压不完整，重新下载解压即可。**本应用不需要 `www` 目录。**

**③ 提示端口被占用（`address already in use`）**
→ 8901 被别的程序占了。换一个端口：`bookmarks.exe -port 18901`，然后访问 `http://localhost:18901`。

**④ 忘记管理员密码**
→ 用应用自带的 `reset-password` 工具（见第 7 节）：`./reset-password -username admin -password 新密码`；Docker 里执行 `docker exec bookmarks /app/reset-password -username admin -password 新密码`。

**⑤ 手机怎么访问**
→ 手机和电脑连**同一个 WiFi**，在手机浏览器打开 `http://<电脑的局域网IP>:8901`，例如 `http://192.0.2.10:8901`。查本机 IP：Windows 命令行输入 `ipconfig` 找「IPv4 地址」；macOS / Linux 用 `ifconfig` 或 `ip addr`。

**⑥ 保存书签时抓不到标题 / 图标（内网 HTTPS 站点）**
→ 加 `-insecureTLS` 参数再启动（只对自签名证书的内网站点需要，公网别开）。也可能是该网站禁止爬虫，属正常。

**⑦ 升级会不会丢数据**
→ 不会，只要不动 `data` 目录。升级只替换程序文件。

**⑧ Docker 里数据丢了**
→ 确认 `-v` 或 compose 的 `./data:/app/data` 挂载没写错；**不要用 `docker compose down -v`**（会连数据卷一起删）。



## 技术架构

### 后端技术栈
- **Go 1.21+** - 主要编程语言
- **Chi** - 轻量级HTTP路由器
- **SQLite** - 本地数据库存储
- **Go Modules** - 依赖管理

### 前端技术栈
- **Vue.js 3** - 现代JavaScript框架
- **HTML5/CSS3** - 页面布局和样式
- **Fetch API** - HTTP请求处理

### 数据存储
- SQLite数据库文件：`data.db`
- 支持外键约束和数据一致性
- 自动维护排序位置

## 使用说明

### 基础操作

1. **创建文件夹**
   - 点击左侧"新建文件夹"按钮
   - 或右键点击现有文件夹选择"新建子文件夹"

2. **添加书签**
   - 点击左侧"添加网址"按钮
   - 或右键点击文件夹选择"添加网址"
   - 输入网址后点击"获取信息"可自动填充标题和图标

3. **编辑项目**
   - 双击文件夹或书签名称进行编辑
   - 或右键选择"编辑"选项

4. **删除项目**
   - 右键选择"删除"选项
   - 或在编辑模式下批量选择删除

### 高级功能

1. **重排序**
   - 拖拽文件夹或书签到新位置
   - 或使用右键菜单的"上移"/"下移"选项

2. **移动到文件夹**
   - 右键选择"移动到文件夹"
   - 选择目标文件夹并确认

3. **批量操作**
   - 点击"编辑"按钮进入编辑模式
   - 使用复选框选择多个项目
   - 执行批量删除或移动操作

4. **搜索和组织**
   - 通过文件夹结构组织书签
   - 查看书签路径信息
   - 使用搜索框按名称搜索书签

5. **导入导出**
   - 点击顶部的"导出"按钮导出JSON格式书签
   - 点击顶部的"导入"按钮导入JSON格式书签
   - 选择导入模式（合并或替换）
   - 选择导入目标文件夹
   - 支持从Edge浏览器导入HTML格式书签

6. **主题切换**
   - 点击右上角的主题切换按钮
   - 在浅色和深色主题之间切换
   - 主题设置会自动保存

7. **背景设置**
   - 点击右上角的"背景"按钮
   - 选择背景类型：默认背景、纯色背景、图片背景
   - 可以上传自定义图片作为背景
   - 支持调节面板透明度，让背景图片或颜色透过面板显示
   - 背景设置会自动保存

8. **每页显示设置**
   - 在网址列表上方选择每行显示的书签数量（1-6个）
   - 设置会自动保存到数据库
   - 换浏览器后设置依然有效

### 快捷操作

- **右键菜单**：在任何项目上右键查看可用操作
- **双击编辑**：双击项目名称快速编辑
- **拖拽移动**：直接拖拽到目标位置
- **批量选择**：使用编辑模式进行批量操作

## API接口

### RESTful API
- `GET /api/tree` - 获取完整树结构
- `GET /api/metadata?url=<网址>` - 获取网页元数据
- `POST /api/folders` - 创建文件夹
- `POST /api/bookmarks` - 创建书签
- `PUT /api/nodes/{id}` - 更新节点
- `DELETE /api/nodes/{id}` - 删除节点
- `POST /api/nodes/reorder` - 重新排序节点
- `POST /api/import` - 导入JSON格式书签
- `POST /api/import-edge` - 导入Edge浏览器HTML格式书签
- `GET /api/config` - 获取配置（主题、背景、每页显示等）
- `POST /api/config` - 保存配置（主题、背景、每页显示等）

### 请求示例

```bash
# 获取树结构
curl http://localhost:8901/api/tree

# 创建文件夹
curl -X POST http://localhost:8901/api/folders \
  -H "Content-Type: application/json" \
  -d '{"title":"工作相关","parent_id":null}'

# 创建书签
curl -X POST http://localhost:8901/api/bookmarks \
  -H "Content-Type: application/json" \
  -d '{"title":"GitHub","url":"https://github.com","parent_id":1}'
```

## 目录结构

```
bookmarks/
├── main.go              # 主程序入口
├── go.mod               # Go模块定义
├── go.sum               # 依赖校验
├── data.db              # SQLite数据库文件（运行时生成）
├── static/              # 静态文件目录
│   ├── index.html       # 主页面
│   ├── app.js          # Vue.js应用
│   └── style.css       # 样式文件
├── README.md           # 中文说明
├── README.en.md        # English README
└── techfunway.bookmarks/ # 打包相关文件
```

## 开发说明

### 环境要求
- Go 1.21+
- 现代浏览器支持（Chrome、Firefox、Safari、Edge）

### 开发运行
```bash
# 启动开发服务器
go run main.go

# 修改前端代码后刷新浏览器即可看到效果
```

### 部署建议
- 可以打包成单文件可执行程序
- 支持在任何支持Go的平台上运行
- 数据文件可与程序分离，便于备份

## 许可证

本项目采用MIT许可证，详见LICENSE文件。

## 参与贡献

欢迎提交Issue和Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 更新日志

### v2.1.0
- 1.更新：浏览器同步插件支持同时同步多个设备，每个设备独立配置设置
- 2.新增：免登录功能（开启免登录后实际使用的是管理员数据）
- 3.新增：新增分类显示页面，支持滑动缩放图标大小

### v1.4.0
- 新增背景设置功能，支持默认背景、纯色背景、自定义图片背景
- 新增面板透明度调节功能，可调节列表和结构面板的透明度
- 新增每页显示数量保存功能，设置自动保存到数据库，跨浏览器同步
- 优化浅色主题下选中数字的显示效果
- 调整PC端列表布局高度，解决内容超出问题
- 性能优化和bug修复

### v1.2.0
- 新增导入导出功能，支持JSON格式书签的导入和导出
- 新增Edge浏览器支持，支持导入和导出Edge浏览器的HTML格式书签
- 新增主题切换功能，支持浅色和深色主题切换
- 优化了文件夹选择功能，修复了导入时无法选择文件夹的问题
- 修复了交叉编译问题，支持生成不同架构的Linux二进制文件
- 性能优化和bug修复

### v1.1.0
- 新增搜索功能，支持按网址名称搜索
- 手机端适配优化
- 性能优化和bug修复

### v1.0.0
- 初始版本发布
- 基础文件夹和书签管理功能
- 拖拽排序支持
- 批量操作功能
- 网页元数据获取
- 响应式设计，适配不同屏幕尺寸
- 现代化美观界面
- 支持内网HTTPS站点访问

## 安全说明

### 数据安全
- 数据存储在本地SQLite数据库文件中，不会上传到云端
- 支持定期备份数据库文件
- 建议将数据文件存储在安全位置

### 网络安全
- 仅通过本地HTTP服务器访问，不暴露公网
- 支持内网HTTPS站点访问
- 无第三方依赖，减少安全风险

## 浏览器兼容性

- ✅ Chrome 80+
- ✅ Firefox 75+
- ✅ Safari 13+
- ✅ Edge 80+

## 性能优化

- 本地SQLite数据库，查询速度快
- 前端采用Vue.js 3，渲染性能优秀
- 支持大量书签和文件夹的高效管理
- 拖拽操作流畅，响应迅速

## 未来计划

- [ ] 支持标签功能
- [ ] 支持快捷键操作
- [ ] 支持书签预览功能
- [ ] 支持云同步功能
- [ ] 支持更多浏览器的书签导入导出
- [ ] 支持更高级的搜索功能
- [ ] 支持书签分组和智能分类
- [ ] 支持自定义主题和样式

## 支持和反馈

如果您在使用过程中遇到问题或有任何建议，欢迎通过以下方式反馈：

- 创建Issue：在GitHub仓库提交Issue
- 邮件反馈：发送邮件到[your-email@example.com]
- 提交Pull Request：贡献代码或改进

☕ **觉得好用？文档上方有「请作者喝杯咖啡」入口，1 元也是心意～**

## 致谢

感谢所有为本项目做出贡献的开发者和用户！

## 关于作者

一个热爱技术的开发者，致力于创建简单易用的工具，提高工作效率。
