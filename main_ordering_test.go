package main

import (
	"context"
	"errors"
	"net/http"
	"testing"
)

func TestInsertNodeBeforeIDInsertsAtAnchor(t *testing.T) {
	srv, db := newTestServer(t)
	userID := insertTestUser(t, db, "before-order", false)
	folderID := insertTestNode(t, db, userID, nil, nodeTypeFolder, "Folder", "", "private", 0)
	insert := func(title string) *node {
		t.Helper()
		url := "https://example.com/" + title
		n, err := srv.insertNode(context.Background(), userID, nodeTypeBookmark, title, &folderID, &url, nil, "", "private")
		if err != nil {
			t.Fatalf("insert %s: %v", title, err)
		}
		return n
	}
	insert("a")
	before := insert("b")
	insert("c")

	url := "https://example.com/x"
	inserted, err := srv.insertNodeBefore(context.Background(), userID, nodeTypeBookmark, "x", &folderID, &url, nil, "", "private", &before.ID)
	if err != nil {
		t.Fatalf("insert before b: %v", err)
	}
	if inserted.Position != 1 {
		t.Fatalf("inserted position = %d, want 1", inserted.Position)
	}

	tree, err := srv.loadTree(context.Background(), userID)
	if err != nil {
		t.Fatalf("load tree: %v", err)
	}
	if len(tree) != 1 || len(tree[0].Children) != 4 {
		t.Fatalf("tree = %#v", tree)
	}
	got := []string{tree[0].Children[0].Title, tree[0].Children[1].Title, tree[0].Children[2].Title, tree[0].Children[3].Title}
	want := []string{"a", "x", "b", "c"}
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("order = %v, want %v", got, want)
		}
	}
}

func TestInsertNodeBeforeIDAtRoot(t *testing.T) {
	srv, db := newTestServer(t)
	userID := insertTestUser(t, db, "before-root", false)
	firstURL := "https://example.com/first"
	first, err := srv.insertNode(context.Background(), userID, nodeTypeBookmark, "first", nil, &firstURL, nil, "", "private")
	if err != nil {
		t.Fatalf("insert first: %v", err)
	}
	secondURL := "https://example.com/second"
	if _, err := srv.insertNode(context.Background(), userID, nodeTypeBookmark, "second", nil, &secondURL, nil, "", "private"); err != nil {
		t.Fatalf("insert second: %v", err)
	}
	newURL := "https://example.com/new"
	if _, err := srv.insertNodeBefore(context.Background(), userID, nodeTypeBookmark, "new", nil, &newURL, nil, "", "private", &first.ID); err != nil {
		t.Fatalf("insert before first: %v", err)
	}
	tree, err := srv.loadTree(context.Background(), userID)
	if err != nil {
		t.Fatalf("load tree: %v", err)
	}
	if len(tree) != 3 || tree[0].Title != "new" || tree[1].Title != "first" || tree[2].Title != "second" {
		t.Fatalf("root order = %#v", tree)
	}
}

func TestInsertNodeBeforeIDRejectsForeignParentAndUser(t *testing.T) {
	srv, db := newTestServer(t)
	userID := insertTestUser(t, db, "before-owner", false)
	otherUserID := insertTestUser(t, db, "before-other", false)
	folderA := insertTestNode(t, db, userID, nil, nodeTypeFolder, "A", "", "private", 0)
	folderB := insertTestNode(t, db, userID, nil, nodeTypeFolder, "B", "", "private", 1)
	target := insertTestNode(t, db, userID, &folderB, nodeTypeBookmark, "target", "https://example.com/target", "private", 0)
	insertTestNode(t, db, otherUserID, nil, nodeTypeBookmark, "other user", "https://example.com/other", "private", 0)

	url := "https://example.com/new"
	if _, err := srv.insertNodeBefore(context.Background(), userID, nodeTypeBookmark, "new", &folderA, &url, nil, "", "private", &target); !errors.Is(err, ErrInvalidBeforeNode) {
		t.Fatalf("cross-parent before_id: want ErrInvalidBeforeNode, got %v", err)
	}
	if _, err := srv.insertNodeBefore(context.Background(), otherUserID, nodeTypeBookmark, "new", nil, &url, nil, "", "private", &target); !errors.Is(err, ErrInvalidBeforeNode) {
		t.Fatalf("cross-user before_id: want ErrInvalidBeforeNode, got %v", err)
	}

	tree, err := srv.loadTree(context.Background(), userID)
	if err != nil {
		t.Fatalf("load tree: %v", err)
	}
	if len(tree) != 2 || len(tree[0].Children) != 0 || len(tree[1].Children) != 1 {
		t.Fatalf("rejected insert changed tree: %#v", tree)
	}
}

func TestInsertNodeBeforeIDRollsBackShiftOnInsertFailure(t *testing.T) {
	srv, db := newTestServer(t)
	userID := insertTestUser(t, db, "before-rollback", false)
	folderID := insertTestNode(t, db, userID, nil, nodeTypeFolder, "Folder", "", "private", 0)
	a := insertTestNode(t, db, userID, &folderID, nodeTypeBookmark, "a", "https://example.com/a", "private", 0)
	b := insertTestNode(t, db, userID, &folderID, nodeTypeBookmark, "b", "https://example.com/b", "private", 1)
	mustExec(t, db, `CREATE TRIGGER fail_test_insert BEFORE INSERT ON nodes WHEN NEW.title = 'fail' BEGIN SELECT RAISE(ABORT, 'forced insert failure'); END`)

	url := "https://example.com/fail"
	if _, err := srv.insertNodeBefore(context.Background(), userID, nodeTypeBookmark, "fail", &folderID, &url, nil, "", "private", &b); err == nil {
		t.Fatal("insert should fail")
	}
	var aPos, bPos int
	if err := db.QueryRow("SELECT position FROM nodes WHERE id = ?", a).Scan(&aPos); err != nil {
		t.Fatalf("read a position: %v", err)
	}
	if err := db.QueryRow("SELECT position FROM nodes WHERE id = ?", b).Scan(&bPos); err != nil {
		t.Fatalf("read b position: %v", err)
	}
	if aPos != 0 || bPos != 1 {
		t.Fatalf("positions after rollback = a:%d b:%d, want 0 1", aPos, bPos)
	}
}

func TestHandleCreateBookmarkRejectsInvalidBeforeID(t *testing.T) {
	srv, db := newTestServer(t)
	userID := insertTestUser(t, db, "before-handler", false)
	folderID := insertTestNode(t, db, userID, nil, nodeTypeFolder, "Folder", "", "private", 0)
	target := insertTestNode(t, db, userID, nil, nodeTypeBookmark, "root", "https://example.com/root", "private", 0)
	req := jsonRequest(t, http.MethodPost, "/api/bookmarks", map[string]any{
		"url":       "https://example.com/new",
		"title":     "new",
		"parent_id": folderID,
		"before_id": target,
	})
	req = req.WithContext(withUserID(req.Context(), userID))
	rec := runHandler(srv, srv.handleCreateBookmark, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("invalid before_id: want 400, got %d (body=%q)", rec.Code, rec.Body.String())
	}
}
