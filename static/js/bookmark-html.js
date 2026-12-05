(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.BookmarksHTML = api;
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function escapeText(value) {
    return String(value == null ? "" : value).replace(/[&<>]/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[char];
    });
  }

  function escapeAttr(value) {
    return escapeText(value).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function generate(nodes) {
    const now = Math.floor(Date.now() / 1000);

    function recurse(list, depth) {
      let output = "";
      const indent = "  ".repeat(depth);
      for (const item of list || []) {
        if (item.type === "folder") {
          output += "\n" + indent + '<DT><H3 ADD_DATE="' + now + '" LAST_MODIFIED="0">' + escapeText(item.title) + "</H3>\n";
          if (item.remark) output += indent + "<DD>" + escapeText(item.remark) + "</DD>\n";
          output += indent + "<DL><p>";
          if (item.children && item.children.length) output += recurse(item.children, depth + 1);
          output += "\n" + indent + "</DL><p>";
        } else if (item.type === "bookmark") {
          const icon = item.favicon_url ? ' ICON="' + escapeAttr(item.favicon_url) + '"' : "";
          output += "\n" + indent + '<DT><A HREF="' + escapeAttr(item.url) + '" ADD_DATE="' + now + '"' + icon + ">" + escapeText(item.title) + "</A>";
          if (item.remark) output += "\n" + indent + "<DD>" + escapeText(item.remark) + "</DD>";
        }
      }
      return output;
    }

    return '<!DOCTYPE NETSCAPE-Bookmark-file-1>\n' +
      "<!-- This is an automatically generated file.\n" +
      "     It will be read and overwritten.\n" +
      "     DO NOT EDIT! -->\n" +
      '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n' +
      "<TITLE>网址收藏夹</TITLE>\n" +
      "<H1>网址收藏夹</H1>\n" +
      "<DL><p>" + recurse(nodes, 1) + "\n</DL><p>";
  }

  return { generate: generate, escapeText: escapeText, escapeAttr: escapeAttr };
});
