package main

import (
	"net"
	"strconv"
	"testing"
	"time"
)

// 飞牛应用中心审核指出默认只有 IPv6 全地址监听的暴露风险。默认直连端口必须只监听
// 本机回环与局域网 IPv4，绝不能出现 0.0.0.0 / :: 这类未指定地址。
func TestDefaultListenScopeIsLANIPv4Only(t *testing.T) {
	hosts := defaultTCPListenHosts()
	if len(hosts) == 0 || hosts[0] != "127.0.0.1" {
		t.Fatalf("default hosts must start with loopback, got %v", hosts)
	}
	for _, h := range hosts {
		ip := net.ParseIP(h)
		if ip == nil || ip.To4() == nil || ip.IsUnspecified() || !isLANIPv4(ip) {
			t.Fatalf("default host %q is not a restricted LAN IPv4 address", h)
		}
	}
	for _, h := range []string{"0.0.0.0", "::", "8.8.8.8", "2408:826a::1"} {
		if isLANIPv4(net.ParseIP(h)) {
			t.Fatalf("isLANIPv4(%s) = true, want false", h)
		}
	}
}

func TestListenDirectTCPDefaultBindsOnlyLANIPv4(t *testing.T) {
	probe, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	port := probe.Addr().(*net.TCPAddr).Port
	probe.Close()

	listeners, err := listenDirectTCP("", strconv.Itoa(port))
	if err != nil {
		t.Fatalf("listen default: %v", err)
	}
	defer func() {
		for _, l := range listeners {
			l.Close()
		}
	}()
	hosts := defaultTCPListenHosts()
	if len(listeners) != len(hosts) {
		t.Fatalf("listener count %d, want %d (%v)", len(listeners), len(hosts), hosts)
	}
	seen := map[string]bool{}
	for _, l := range listeners {
		addr, ok := l.Addr().(*net.TCPAddr)
		if !ok {
			t.Fatalf("non-TCP listener %T", l.Addr())
		}
		if addr.Port != port {
			t.Fatalf("listener port %d, want %d", addr.Port, port)
		}
		if addr.IP.To4() == nil || addr.IP.IsUnspecified() || !isLANIPv4(addr.IP) {
			t.Fatalf("listener %s is not a restricted LAN IPv4 address", addr)
		}
		seen[addr.IP.String()] = true
	}
	for _, h := range hosts {
		if !seen[h] {
			t.Fatalf("missing default listener %s (got %v)", h, seen)
		}
	}
}

func TestListenDirectTCPExplicitHostIsHonored(t *testing.T) {
	listeners, err := listenDirectTCP("127.0.0.1", "0")
	if err != nil {
		t.Fatalf("listen host: %v", err)
	}
	defer func() {
		for _, l := range listeners {
			l.Close()
		}
	}()
	if len(listeners) != 1 {
		t.Fatalf("explicit host listeners = %d, want 1", len(listeners))
	}
	if addr := listeners[0].Addr().(*net.TCPAddr); !addr.IP.Equal(net.ParseIP("127.0.0.1")) {
		t.Fatalf("listen address = %v, want 127.0.0.1", addr)
	}
}

// 0.0.0.0 是显式的「全部地址」开关：不能被当成默认受限口径；用户主动选择后才放开。
func TestListenDirectTCPZeroHostIsExplicitAndAcceptsLoopback(t *testing.T) {
	listeners, err := listenDirectTCP("0.0.0.0", "0")
	if err != nil {
		t.Fatalf("listen 0.0.0.0: %v", err)
	}
	defer func() {
		for _, l := range listeners {
			l.Close()
		}
	}()
	if len(listeners) != 1 {
		t.Fatalf("0.0.0.0 listeners = %d, want 1", len(listeners))
	}
	addr, ok := listeners[0].Addr().(*net.TCPAddr)
	if !ok || !addr.IP.IsUnspecified() {
		t.Fatalf("0.0.0.0 should bind an unspecified address, got %v", listeners[0].Addr())
	}
	conn, err := net.DialTimeout("tcp4", net.JoinHostPort("127.0.0.1", strconv.Itoa(addr.Port)), 2*time.Second)
	if err != nil {
		t.Fatalf("explicit 0.0.0.0 must accept IPv4 loopback: %v", err)
	}
	conn.Close()
}
