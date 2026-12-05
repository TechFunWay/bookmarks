# 使用 Alpine 内置的 CA 证书与 compose 健康检查所需的 wget。
FROM alpine:3.21

WORKDIR /app

ARG TARGETARCH
ARG VERSION
COPY release/bookmarks-v${VERSION}-linux-${TARGETARCH}/bookmarks /app/bookmarks
COPY release/bookmarks-v${VERSION}-linux-${TARGETARCH}/reset-password /app/reset-password

EXPOSE 8901

VOLUME /app/data

CMD ["/app/bookmarks", "-deviceType=docker"]
