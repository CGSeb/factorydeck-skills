#!/bin/sh
# Checks every ADF document ("type": "doc") of a JSON request or answer file.
# Usage: adf-check.sh [--keep <answer file>] <file>
# Prints "ok: <n> documents, <t> tasks, <d> done" and exits 0, prints
# "invalid: <reason> at <path>" and exits 1, or exits 2 on wrong arguments or an unreadable file.
# --keep: node types and marks present in <answer file> (a body just read) are accepted too.

keep=
while [ $# -gt 0 ]; do
  case "$1" in
    --keep)
      [ $# -ge 2 ] || exit 2
      keep=$2
      shift 2
      ;;
    -*) exit 2 ;;
    *) break ;;
  esac
done
[ $# -eq 1 ] || exit 2
file=$1
[ -f "$file" ] && [ -r "$file" ] || exit 2
if [ -n "$keep" ]; then
  [ -f "$keep" ] && [ -r "$keep" ] || exit 2
fi

prog=$(
  cat <<'EOF'
function fail(m) {
  print "invalid: " m " at offset " pos
  exit 1
}
function skipws(   c) {
  while (pos <= len) {
    c = substr(s, pos, 1)
    if (c == " " || c == "\n" || c == "\t" || c == "\r") pos++
    else break
  }
}
function pstring(   out, c, e) {
  pos++
  out = ""
  while (pos <= len) {
    c = substr(s, pos, 1)
    if (c == "\"") { pos++; return out }
    if (c == "\\") {
      pos++
      e = substr(s, pos, 1)
      if (e == "u") { pos += 4; out = out "?" } else out = out e
    } else out = out c
    pos++
  }
  fail("malformed JSON: unterminated string")
}
function pv(   c, id, st, key, child, t) {
  skipws()
  c = substr(s, pos, 1)
  if (c == "{") {
    id = ++n
    kind[id] = "o"
    nk[id] = 0
    pos++
    skipws()
    if (substr(s, pos, 1) == "}") { pos++; return id }
    while (1) {
      skipws()
      if (substr(s, pos, 1) != "\"") fail("malformed JSON: expected a key")
      key = pstring()
      skipws()
      if (substr(s, pos, 1) != ":") fail("malformed JSON: expected a colon")
      pos++
      child = pv()
      nk[id]++
      kn[id, nk[id]] = key
      kc[id, nk[id]] = child
      mem[id, key] = child
      skipws()
      c = substr(s, pos, 1)
      if (c == ",") { pos++; continue }
      if (c == "}") { pos++; break }
      fail("malformed JSON: expected a comma or a closing brace")
    }
    return id
  }
  if (c == "[") {
    id = ++n
    kind[id] = "a"
    ne[id] = 0
    pos++
    skipws()
    if (substr(s, pos, 1) == "]") { pos++; return id }
    while (1) {
      child = pv()
      ne[id]++
      el[id, ne[id]] = child
      skipws()
      c = substr(s, pos, 1)
      if (c == ",") { pos++; continue }
      if (c == "]") { pos++; break }
      fail("malformed JSON: expected a comma or a closing bracket")
    }
    return id
  }
  if (c == "\"") {
    id = ++n
    kind[id] = "s"
    sv[id] = pstring()
    return id
  }
  if (c ~ /[-0-9]/) {
    id = ++n
    kind[id] = "n"
    st = pos
    while (pos <= len && index("-+.eE0123456789", substr(s, pos, 1)) > 0) pos++
    sv[id] = substr(s, st, pos - st)
    return id
  }
  if (substr(s, pos, 4) == "true" || substr(s, pos, 4) == "null") { id = ++n; kind[id] = "l"; pos += 4; return id }
  if (substr(s, pos, 5) == "false") { id = ++n; kind[id] = "l"; pos += 5; return id }
  fail("malformed JSON: unexpected character")
}
function mget(id, key) {
  if ((id, key) in mem) return mem[id, key]
  return 0
}
function isstr(id) { return id != 0 && kind[id] == "s" }
function sub2(path, seg) { return path == "" ? seg : path "." seg }
function bad(m, path) {
  print "invalid: " m " at " (path == "" ? "document" : path)
  exit 1
}
function collect(id,   i, t) {
  if (kind[id] == "o") {
    t = mget(id, "type")
    if (isstr(t)) kept[sv[t]] = 1
    for (i = 1; i <= nk[id]; i++) collect(kc[id, i])
  } else if (kind[id] == "a") {
    for (i = 1; i <= ne[id]; i++) collect(el[id, i])
  }
}
function allowed(t) {
  return (t in okt) || (t in kept)
}
function checkattrid(node, path,   a, l) {
  a = mget(node, "attrs")
  l = a ? mget(a, "localId") : 0
  if (!isstr(l) || sv[l] == "") bad(sv[mget(node, "type")] " needs a non-empty attrs.localId", path)
  if (sv[l] in seen) bad("duplicate localId " sv[l], path)
  seen[sv[l]] = 1
}
function checknode(id, path, inline,   t, ty, c, i, m, mt, a, v, k, ch) {
  if (kind[id] != "o") bad("a node must be an object", path)
  t = mget(id, "type")
  if (!isstr(t)) bad("a node needs a type", path)
  ty = sv[t]
  if (!allowed(ty)) bad("unknown node type " ty, path)
  if (inline && ty != "text" && ty != "hardBreak") bad(ty " is not allowed inside a taskItem", path)
  if (ty == "text") {
    v = mget(id, "text")
    if (!isstr(v) || sv[v] == "") bad("text node is empty", path)
    m = mget(id, "marks")
    if (m) {
      if (kind[m] != "a") bad("marks must be an array", sub2(path, "marks"))
      for (i = 1; i <= ne[m]; i++) {
        mt = mget(el[m, i], "type")
        if (!isstr(mt)) bad("a mark needs a type", sub2(path, "marks[" i - 1 "]"))
        if (!(sv[mt] in okm) && !(sv[mt] in kept)) bad("unknown mark type " sv[mt], sub2(path, "marks[" i - 1 "]"))
      }
    }
  } else if (ty == "heading") {
    a = mget(id, "attrs")
    v = a ? mget(a, "level") : 0
    if (!v || kind[v] != "n" || sv[v] !~ /^[1-6]$/) bad("heading level must be 1 to 6", path)
  } else if (ty == "taskList") {
    checkattrid(id, path)
  } else if (ty == "taskItem") {
    checkattrid(id, path)
    a = mget(id, "attrs")
    v = mget(a, "state")
    if (!isstr(v) || (sv[v] != "TODO" && sv[v] != "DONE")) bad("taskItem state must be TODO or DONE", path)
    tasks++
    if (sv[v] == "DONE") done++
  }
  c = mget(id, "content")
  if (c) {
    if (kind[c] != "a") bad("content must be an array", sub2(path, "content"))
    for (i = 1; i <= ne[c]; i++) checknode(el[c, i], sub2(path, "content[" i - 1 "]"), ty == "taskItem")
  }
}
function finddocs(id, path,   t, v, c, i, k) {
  if (kind[id] == "o") {
    t = mget(id, "type")
    if (isstr(t) && sv[t] == "doc") {
      v = mget(id, "version")
      if (!v || kind[v] != "n" || sv[v] != "1") bad("version must be 1", path)
      c = mget(id, "content")
      if (!c || kind[c] != "a") bad("content must be an array", sub2(path, "content"))
      docs++
      for (k in seen) delete seen[k]
      for (i = 1; i <= ne[c]; i++) checknode(el[c, i], sub2(path, "content[" i - 1 "]"), 0)
      return
    }
    for (i = 1; i <= nk[id]; i++) finddocs(kc[id, i], sub2(path, kn[id, i]))
  } else if (kind[id] == "a") {
    for (i = 1; i <= ne[id]; i++) finddocs(el[id, i], path "[" i - 1 "]")
  }
}
BEGIN {
  split("paragraph text heading bulletList listItem orderedList taskList taskItem codeBlock hardBreak rule", a, " ")
  for (i in a) okt[a[i]] = 1
  split("strong em code link", a, " ")
  for (i in a) okm[a[i]] = 1
}
FNR == 1 { fi++ }
{ text[fi] = text[fi] $0 "\n" }
END {
  for (f = 1; f <= fi; f++) {
    s = text[f]
    len = length(s)
    pos = 1
    root = pv()
    skipws()
    if (pos <= len) fail("malformed JSON: trailing data")
    if (haskeep && f == 1) collect(root)
    else finddocs(root, "")
  }
  print "ok: " docs + 0 " documents, " tasks + 0 " tasks, " done + 0 " done"
  exit 0
}
EOF
)

if [ -n "$keep" ]; then
  awk -v haskeep=1 "$prog" "$keep" "$file"
else
  awk -v haskeep=0 "$prog" "$file"
fi
