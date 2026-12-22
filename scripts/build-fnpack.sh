#!/bin/bash
# ---- 飞牛打包签名（统一口径，源自父仓库 fnos-signing/README.md）----
# 有开发者证书 -> 签名打包；无证书 -> --nosign 打调试包(不能上架)；旧版 fnpack 无 cert 子命令 -> 原样构建。
fnpack_build() {
  if ! fnpack cert --help >/dev/null 2>&1; then
    fnpack build
    return
  fi
  if fnpack cert status 2>&1 | grep -qi 'not configured'; then
    echo "⚠️  本机未导入飞牛开发者证书，改用 --nosign 打调试包（此包不能提交上架）" >&2
    fnpack build --nosign
  else
    fnpack build
  fi
}


set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

VERSION_RAW=$(awk -F'"' '/appVersion = "[^"]+"/ {print $2}' main.go)
[ -z "$VERSION_RAW" ] && echo "❌ 无法获取版本号" && exit 1
VERSION="${VERSION_RAW#v}"
APP_NAME="techfunway.bookmarks"
RELEASE_DIR="release/v${VERSION}"
GOCACHE_DIR="${GOCACHE:-/tmp/bookmarks-fnos-go-cache}"
WORK_DIR=$(mktemp -d "${TMPDIR:-/tmp}/bookmarks-fnpack.XXXXXX")
trap 'rm -rf "$WORK_DIR"' EXIT

command -v fnpack >/dev/null 2>&1 || echo "⚠️ 未找到 fnpack 命令，改用手工组装（结构与 fnpack build 产物一致）"
mkdir -p "$RELEASE_DIR"

# fnos-osmin-gate：飞牛统一网关强制要求 os_min_version ≥ 1.1.3100（2026-12-21 审核驳回，防再犯）
python3 - <<'FNOSOSMINGATE'
import re, sys
m = re.search(r'^os_min_version\s*=\s*(\S+)', open('techfunway.bookmarks/manifest', encoding='utf-8').read(), re.M)
v = m.group(1) if m else ''
try:
    ok = tuple(int(x) for x in v.split('.')) >= (1, 1, 3100)
except ValueError:
    ok = False
if not ok:
    sys.exit('错误：os_min_version=%s 低于统一网关要求的 1.1.3100，飞牛上架会被审核驳回' % (v or '缺失'))
FNOSOSMINGATE

echo "============================================"
echo "  仅构建飞牛 fnOS 安装包 v${VERSION}"
echo "============================================"

# 静态目录会被 go:embed 进二进制，浏览器扩展必须在编译前生成。
mkdir -p static/downloads
EXT_ZIP="browser-extension-v${VERSION}.zip"
(cd edge-extension && zip -qrFS "../${RELEASE_DIR}/${EXT_ZIP}" . -x "*.DS_Store" "._*" "manifest.firefox.json")
cp "${RELEASE_DIR}/${EXT_ZIP}" static/downloads/browser-extension.zip
cp "${RELEASE_DIR}/${EXT_ZIP}" static/downloads/edge-extension.zip
cp "${RELEASE_DIR}/${EXT_ZIP}" static/downloads/firefox-extension.zip
cp "${RELEASE_DIR}/${EXT_ZIP}" "${RELEASE_DIR}/edge-extension-v${VERSION}.zip"
cp "${RELEASE_DIR}/${EXT_ZIP}" "${RELEASE_DIR}/firefox-extension-v${VERSION}.zip"

build_fpk_file() {
    # 优先用 fnpack CLI；没有时手工组装：app/ 打成 app.tgz（与 fnpack 产物一致，
    # 条目不带 app/ 前缀），再与其余文件按同顺序合成外层 tar.gz
    local package_dir=$1 out_file=$2
    if command -v fnpack >/dev/null 2>&1; then
        (cd "$package_dir" && fnpack_build)
        mv "$package_dir/${APP_NAME}.fpk" "$out_file"
        return
    fi
    local app_entries
    app_entries=$(ls -A "$package_dir/app")
    (cd "$package_dir/app" && COPYFILE_DISABLE=1 tar czf ../app.tgz $app_entries)
    (cd "$package_dir" && COPYFILE_DISABLE=1 tar czf fpk-outer.tar.gz \
        app.tgz cmd config ICON.PNG ICON_256.PNG manifest wizard)
    rm -f "$package_dir/app.tgz"
    mv "$package_dir/fpk-outer.tar.gz" "$out_file"
}

build_fnpack() {
    local arch=$1 platform=$2 label=$3
    local binary_dir="${WORK_DIR}/bin-${arch}"
    local package_dir="${WORK_DIR}/package-${arch}"

    mkdir -p "$binary_dir" "$package_dir"
    echo "🔨 编译 linux/${arch}..."
    GOCACHE="$GOCACHE_DIR" CGO_ENABLED=0 GOOS=linux GOARCH="$arch" \
        go build -trimpath -ldflags="-s -w" -o "$binary_dir/bookmarks" .
    (
        cd cmd/reset-password
        GOCACHE="$GOCACHE_DIR" CGO_ENABLED=0 GOOS=linux GOARCH="$arch" \
            go build -trimpath -ldflags="-s -w" -o "$binary_dir/reset-password" .
    )

    cp -R techfunway.bookmarks/. "$package_dir/"
    rm -rf "$package_dir/app/server"
    mkdir -p "$package_dir/app/server"
    cp "$binary_dir/bookmarks" "$binary_dir/reset-password" "$package_dir/app/server/"
    chmod +x "$package_dir/app/server/bookmarks" "$package_dir/app/server/reset-password"
    # 同一份原始静态资源分别落到直连与网关目录；网关运行时注入前缀兼容层。
    rm -rf "$package_dir/app/www"
    mkdir -p "$package_dir/app/www"
    cp -R static/. "$package_dir/app/www/"
    cp -R static/. "$package_dir/app/ui/"
    sed -e "s/^version.*/version               = ${VERSION}/" \
        -e "s/^platform.*/platform              = ${platform}/" \
        "$package_dir/manifest" > "$package_dir/manifest.tmp"
    mv "$package_dir/manifest.tmp" "$package_dir/manifest"
    find "$package_dir" -name '.DS_Store' -delete

    build_fpk_file "$package_dir" "$RELEASE_DIR/${APP_NAME}-v${VERSION}-${label}.fpk"
    echo "✅ ${APP_NAME}-v${VERSION}-${label}.fpk"
}

build_fnpack amd64 x86 fnos-x86
build_fnpack arm64 arm fnos-arm64

echo "✅ 飞牛安装包已输出到 ${RELEASE_DIR}/"
ls -lh "$RELEASE_DIR"/*.fpk
