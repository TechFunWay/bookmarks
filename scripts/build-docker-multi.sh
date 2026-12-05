#!/bin/bash
# 构建 bookmarks 的 linux/amd64 + linux/arm64 多平台 Docker OCI 归档。
# 用法：bash scripts/build-docker-multi.sh [vX.Y.Z]
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION_RAW=${1:-$(awk -F'"' '/appVersion = "[^"]+"/ {print $2}' main.go)}
VERSION=${VERSION_RAW#v}
[ -z "$VERSION" ] && { echo "❌ 无法确定版本号"; exit 1; }
SOURCE_VERSION=$(awk -F'"' '/appVersion = "[^"]+"/ {print $2}' main.go)
if [ "${SOURCE_VERSION#v}" != "$VERSION" ]; then
  echo "❌ 源码版本 ${SOURCE_VERSION} 与构建版本 v${VERSION} 不一致" >&2
  exit 1
fi
OUTDIR="release/v${VERSION}"
BUILDER=${BUILDER:-default}
mkdir -p "$OUTDIR"

if [ -z "${DOCKER_HOST:-}" ] && [ -S "${HOME:-}/.orbstack/run/docker.sock" ]; then
  export DOCKER_HOST="unix://${HOME}/.orbstack/run/docker.sock"
fi

echo "🔨 编译 Docker 用 linux 二进制 v${VERSION}"
for ARCH in amd64 arm64; do
  DIR="release/bookmarks-v${VERSION}-linux-${ARCH}"
  rm -rf "$DIR" && mkdir -p "$DIR"
  CGO_ENABLED=0 GOOS=linux GOARCH="$ARCH" go build -trimpath -ldflags="-s -w" -o "$DIR/bookmarks" .
  (cd cmd/reset-password && CGO_ENABLED=0 GOOS=linux GOARCH="$ARCH" go build -trimpath -ldflags="-s -w" -o "../../$DIR/reset-password" .)
done

echo "🐳 构建多平台 Docker 镜像"
docker buildx build \
  --builder "$BUILDER" \
  --platform linux/amd64,linux/arm64 \
  --build-arg VERSION="$VERSION" \
  --tag "techfunways/bookmarks:v${VERSION}" \
  --provenance=false \
  --output "type=oci,dest=${OUTDIR}/bookmarks-v${VERSION}-docker-multiarch.oci.tar" \
  .

echo "✅ ${OUTDIR}/bookmarks-v${VERSION}-docker-multiarch.oci.tar"
