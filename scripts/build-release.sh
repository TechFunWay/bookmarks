#!/bin/bash
# 发布构建脚本：一键编译全平台二进制包 + 飞牛 fpk 包
#
# 用法：
#   bash scripts/build-release.sh          # 从 main.go 自动读取版本号
#   bash scripts/build-release.sh v3.1.0   # 指定版本号
#
# 产物全部输出到 release/v<版本>/ 目录：
#   - bookmarks-v<版本>-<os>-<arch>.tar.gz   6 个通用平台包（上传 Gitee/GitHub Release）
#   - techfunway.bookmarks-v<版本>-x86.fpk    飞牛 amd64 安装包
#   - techfunway.bookmarks-v<版本>-arm64.fpk  飞牛 arm64 安装包
#
# 前置依赖：
#   - Go（交叉编译，CGO_ENABLED=0，纯 Go 的 sqlite 驱动无需 C 工具链）
#   - fnpack（飞牛官方打包工具，需提前安装到 /usr/local/bin/fnpack）

set -e
cd "$(dirname "$0")/.."   # 切到项目根目录

# ── 版本号 ──
if [ -n "$1" ]; then
    VERSION=${1#v}
else
    VERSION=$(awk -F'"' '/appVersion = "[^"]+"/ {print $2}' main.go)
    VERSION=${VERSION#v}
fi
[ -z "$VERSION" ] && { echo "❌ 无法确定版本号"; exit 1; }

OUTDIR="release/v${VERSION}"
echo "🚀 构建 v${VERSION} → ${OUTDIR}/"
echo ""

# ── 0. 预打包浏览器扩展（必须在 go build 前，static 会被嵌入二进制）──
echo "=== 预打包浏览器扩展 ==="
mkdir -p "$OUTDIR" static/downloads
EXT_ZIP="browser-extension-v${VERSION}.zip"
(cd edge-extension && zip -qrFS "../${OUTDIR}/${EXT_ZIP}" . -x "*.DS_Store" "._*" "manifest.firefox.json")
cp "${OUTDIR}/${EXT_ZIP}" static/downloads/browser-extension.zip
cp "${OUTDIR}/${EXT_ZIP}" static/downloads/edge-extension.zip
cp "${OUTDIR}/${EXT_ZIP}" static/downloads/firefox-extension.zip
cp "${OUTDIR}/${EXT_ZIP}" "${OUTDIR}/edge-extension-v${VERSION}.zip"
cp "${OUTDIR}/${EXT_ZIP}" "${OUTDIR}/firefox-extension-v${VERSION}.zip"
echo "ok"
echo ""

# ── 1. 全平台通用包（tar.gz）──
echo "=== 1/4 编译全平台通用包 ==="
mkdir -p "$OUTDIR"
build_tar() {
    local GOOS=$1 GOARCH=$2 EXT=$3
    local NAME="bookmarks-v${VERSION}-${GOOS/darwin/macos}-${GOARCH}"
    local DIR="${OUTDIR}/${NAME}"
    echo -n "  ${NAME} ... "
    mkdir -p "$DIR"
    GOOS=$GOOS GOARCH=$GOARCH CGO_ENABLED=0 go build -ldflags="-s -w" -o "${DIR}/bookmarks${EXT}" .
    cp docker-compose.yaml "${DIR}/" 2>/dev/null || true
    cp .env.example "${DIR}/" 2>/dev/null || true
    COPYFILE_DISABLE=1 tar -czf "${OUTDIR}/${NAME}.tar.gz" -C "$OUTDIR" "$NAME"
    rm -rf "$DIR"
    echo "ok"
}
build_tar linux   amd64 ""
build_tar linux   arm64 ""
build_tar darwin  amd64 ""
build_tar darwin  arm64 ""
build_tar windows amd64 ".exe"
build_tar windows arm64 ".exe"
echo ""

# ── 2. 把扩展 zip 打进每个 tar.gz ──
echo "=== 2/4 写入浏览器扩展 ==="
# 把扩展 zip 也打进每个 tar.gz（用户下载一个包即可获得全部）
for TGZ in "${OUTDIR}"/bookmarks-v${VERSION}-*.tar.gz; do
    [ -f "$TGZ" ] || continue
    TGZ_NAME=$(basename "$TGZ" .tar.gz)
    TMP_REPACK_ROOT="/tmp/ext-repack"
    TMP_REPACK_DIR="${TMP_REPACK_ROOT}/${TGZ_NAME}"
    rm -rf "$TMP_REPACK_DIR"
    mkdir -p "$TMP_REPACK_ROOT"
    tar xzf "$TGZ" -C "$TMP_REPACK_ROOT"
    cp "${OUTDIR}/${EXT_ZIP}" "${TMP_REPACK_DIR}/${EXT_ZIP}"
    COPYFILE_DISABLE=1 tar czf "$TGZ" -C "/tmp/ext-repack" "$TGZ_NAME"
    rm -rf "$TMP_REPACK_DIR"
done
echo ""

# ── 3. 调用仓库自带的飞牛打包脚本生成签名 fpk ──
echo "=== 3/4 打包飞牛 fpk（需 fnpack）==="
if ! command -v fnpack >/dev/null; then
    echo "⚠️  未找到 fnpack 命令，跳过 fpk 打包。"
    echo "   安装飞牛打包工具后重跑本脚本即可生成 fpk。"
else
    bash scripts/build-fnpack.sh
fi

# ── 生成版本化 docker-compose（镜像 tag 锁定当前版本）──
cat > "${OUTDIR}/docker-compose-v${VERSION}.yml" << COMPOSE_EOF
version: '3.8'

services:
  bookmarks:
    image: techfunways/bookmarks:v${VERSION}
    container_name: bookmarks
    restart: unless-stopped
    ports:
      - "8901:8901"
    volumes:
      - ./data:/app/data
    environment:
      - TZ=Asia/Shanghai
    command: ["/app/bookmarks", "-deviceType=docker"]
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:8901"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    labels:
      - com.centurylinklabs.watchtower.scope=bookmarks-auto-update
    networks:
      - bookmarks-network

  # 自动更新（可选，默认关闭）：设置 COMPOSE_PROFILES=auto-update 后启用。
  # 注意：挂载 docker.sock 等于把 Docker 宿主机的 root 级控制权交给 Watchtower。
  watchtower:
    image: nickfedor/watchtower:latest
    container_name: bookmarks-watchtower
    restart: unless-stopped
    profiles: ["auto-update"]
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
    environment:
      - WATCHTOWER_CLEANUP=\${WATCHTOWER_CLEANUP:-true}
      - WATCHTOWER_POLL_INTERVAL=\${WATCHTOWER_POLL_INTERVAL:-86400}
      - WATCHTOWER_SCOPE=bookmarks-auto-update
    labels:
      - com.centurylinklabs.watchtower.scope=bookmarks-auto-update
    networks:
      - bookmarks-network

networks:
  bookmarks-network:
    driver: bridge
COMPOSE_EOF
cp docker-compose.yaml "${OUTDIR}/docker-compose.latest.yml"
cp CHANGELOG.md "${OUTDIR}/CHANGELOG.md"
cp .env.example "${OUTDIR}/.env.example"

echo ""

echo "========================================="
echo "✅ 全部完成，产物在 ${OUTDIR}/"
echo "========================================="
ls -lh "$OUTDIR"/

# 目录说明：告诉用户每个文件是什么、哪个能装飞牛（2026-12-02 实测有用户
# 把 docker-multiarch.oci.tar 当飞牛安装包导入，报「格式错误」）。
if [ -f "scripts/RELEASE-README.txt" ]; then
  cp scripts/RELEASE-README.txt "${OUTDIR}/RELEASE-README.txt"
fi
