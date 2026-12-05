package main

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestParseBookmarkHTMLCrossBrowser(t *testing.T) {
	fixtures := map[string]string{
		"edge": `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE><H1>Bookmarks</H1><DL><p>
<DT><H3 ADD_DATE="1" LAST_MODIFIED="2">Tools &amp; Docs</H3>
<DD>Folder note</DD>
<DL><p>
<DT><A HREF="https://example.com/a?x=1&amp;y=2" ADD_DATE="1">A &lt;Demo&gt;</A>
<DD>Use &amp; share</DD>
<DT><A HREF="https://example.com/b" ADD_DATE="2">B</A>
</DL><p>
<DT><A HREF="https://example.com/root">Root</A>
</DL><p>`,
		"chrome": `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE><H1>Bookmarks</H1><DL><p>
<DT><H3 ADD_DATE="1" LAST_MODIFIED="2">Tools &amp; Docs</H3>
<DD>Folder note</DD>
<DL><p>
<DT><A HREF="https://example.com/a?x=1&amp;y=2" ADD_DATE="1">A &lt;Demo&gt;</A>
<DD>Use &amp; share</DD>
<DT><A HREF="https://example.com/b" ADD_DATE="2">B</A>
</DL><p>
<DT><A HREF="https://example.com/root">Root</A>
</DL><p>`,
		"firefox": `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE><H1>Bookmarks</H1><DL><p>
<DT><H3 ADD_DATE="1" LAST_MODIFIED="2">Tools &amp; Docs</H3>
<DD>Folder note</DD>
<DL><p>
<DT><A HREF="https://example.com/a?x=1&amp;y=2" ADD_DATE="1">A &lt;Demo&gt;</A>
<DD>Use &amp; share</DD>
<DT><A HREF="https://example.com/b" ADD_DATE="2">B</A>
</DL><p>
<DT><A HREF="https://example.com/root">Root</A>
</DL><p>`,
		"brave": `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE><H1>Bookmarks</H1><DL><p>
<DT><H3 ADD_DATE="1" LAST_MODIFIED="2" PERSONAL_TOOLBAR_FOLDER="true">Tools &amp; Docs</H3>
<DD>Folder note</DD>
<DL><p>
<DT><A HREF="https://example.com/a?x=1&amp;y=2" ADD_DATE="1" ICON="data:image/png;base64,AA==">A &lt;Demo&gt;</A>
<DD>Use &amp; share</DD>
<DT><A HREF="https://example.com/b" ADD_DATE="2">B</A>
</DL><p>
<DT><A HREF="https://example.com/root">Root</A>
</DL><p>`,
	}

	for name, fixture := range fixtures {
		t.Run(name, func(t *testing.T) {
			nodes, err := parseBookmarkHTML(fixture, t.TempDir())
			if err != nil {
				t.Fatalf("parse HTML: %v", err)
			}
			if len(nodes) != 2 {
				t.Fatalf("root nodes = %d, want 2", len(nodes))
			}
			folder := nodes[0]
			if folder.Type != nodeTypeFolder || folder.Title != "Tools & Docs" {
				t.Fatalf("first root = %#v, want Tools & Docs folder", folder)
			}
			if folder.Remark != "Folder note" {
				t.Fatalf("folder remark = %q, want %q", folder.Remark, "Folder note")
			}
			if len(folder.Children) != 2 {
				t.Fatalf("folder children = %d, want 2", len(folder.Children))
			}
			first := folder.Children[0]
			if first.Title != "A <Demo>" || first.URL == nil || *first.URL != "https://example.com/a?x=1&y=2" {
				t.Fatalf("first bookmark = %#v", first)
			}
			if first.Remark != "Use & share" {
				t.Fatalf("remark = %q, want %q", first.Remark, "Use & share")
			}
			if nodes[1].URL == nil || *nodes[1].URL != "https://example.com/root" {
				t.Fatalf("root bookmark = %#v", nodes[1])
			}
		})
	}
}

func TestImportNodesPreservesHTMLAndJSONMetadata(t *testing.T) {
	srv, db := newTestServer(t)
	userID := insertTestUser(t, db, "html-import", false)
	visibility := "public"
	folderIcon := "📁"
	bookmarkIcon := "🔖"
	nodes := []*node{{
		Type:       nodeTypeFolder,
		Title:      "Imported folder",
		FaviconURL: &folderIcon,
		Remark:     "folder note",
		Visibility: visibility,
		Children: []*node{{
			Type:       nodeTypeBookmark,
			Title:      "Imported bookmark",
			URL:        stringPtr("https://example.com/imported"),
			FaviconURL: &bookmarkIcon,
			Remark:     "bookmark note",
			Visibility: visibility,
		}},
	}}

	tx, err := db.BeginTx(context.Background(), nil)
	if err != nil {
		t.Fatalf("begin tx: %v", err)
	}
	defer tx.Rollback()
	stats := &importStats{}
	favicons := []int64{}
	if err := srv.importNodes(tx, context.Background(), userID, nodes, nil, "merge", stats, false, &favicons, nil); err != nil {
		t.Fatalf("import nodes: %v", err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatalf("commit: %v", err)
	}

	tree, err := srv.loadTree(context.Background(), userID)
	if err != nil {
		t.Fatalf("load tree: %v", err)
	}
	if len(tree) != 1 || len(tree[0].Children) != 1 {
		t.Fatalf("imported tree = %#v", tree)
	}
	folder := tree[0]
	if folder.FaviconURL == nil || *folder.FaviconURL != folderIcon || folder.Remark != "folder note" || folder.Visibility != visibility {
		t.Fatalf("folder metadata not preserved: %#v", folder)
	}
	bookmark := folder.Children[0]
	if bookmark.Remark != "bookmark note" || bookmark.Visibility != visibility {
		t.Fatalf("bookmark metadata not preserved: %#v", bookmark)
	}
}

func TestPublicTreeDoesNotExposePrivateRemarks(t *testing.T) {
	srv, db := newTestServer(t)
	userID := insertTestUser(t, db, "public-privacy", false)
	id := insertTestNode(t, db, userID, nil, nodeTypeBookmark, "Public bookmark", "https://example.com/public", "public", 0)
	mustExec(t, db, "UPDATE nodes SET remark = ? WHERE id = ?", "secret-private-note", id)

	req := httptest.NewRequest(http.MethodGet, "/api/public-tree", nil)
	rec := runHandler(srv, srv.handleGetPublicTree, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("public tree: want 200, got %d (body=%q)", rec.Code, rec.Body.String())
	}
	if strings.Contains(rec.Body.String(), "secret-private-note") {
		t.Fatalf("public tree leaked private remark: %s", rec.Body.String())
	}
	var tree []node
	if err := json.Unmarshal(rec.Body.Bytes(), &tree); err != nil {
		t.Fatalf("decode public tree: %v", err)
	}
	if len(tree) != 1 || tree[0].Remark != "" {
		t.Fatalf("public remark = %#v, want empty", tree)
	}
}

func TestHandleImportRejectsInvalidVisibility(t *testing.T) {
	srv, db := newTestServer(t)
	userID := insertTestUser(t, db, "invalid-visibility", false)
	req := jsonRequest(t, http.MethodPost, "/api/import", map[string]any{
		"mode": "merge",
		"bookmarks": []*node{{
			Type:       nodeTypeBookmark,
			Title:      "Bad visibility",
			URL:        stringPtr("https://example.com/bad"),
			Visibility: "secret",
		}},
	})
	req = req.WithContext(withUserID(req.Context(), userID))
	rec := runHandler(srv, srv.handleImport, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("import invalid visibility: want 400, got %d (body=%q)", rec.Code, rec.Body.String())
	}
	var count int
	if err := db.QueryRow("SELECT COUNT(1) FROM nodes WHERE user_id = ?", userID).Scan(&count); err != nil {
		t.Fatalf("count nodes: %v", err)
	}
	if count != 0 {
		t.Fatalf("invalid import left %d nodes", count)
	}
}
