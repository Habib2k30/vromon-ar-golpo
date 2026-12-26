#!/usr/bin/env python3
"""CSS মিনিফাই — css/*.css থেকে css/*.min.css বানায় (সোর্স পড়ার মতোই থাকে)।
CSS বদলালে এটা চালাতে হবে: python3 tools/minify_css.py

সঙ্গে হুবহু একই রুলের আগের কপিগুলো বাদ যায় (শেষেরটাই থাকে) — একই
selector+declaration+@media context হলে আগের কপি সরালে cascade বদলায় না,
কারণ পরের হুবহু কপিটা সব override-এর পরেই থাকে। style.css-তে বছরের পর
বছর append হওয়ায় এমন ডুপ্লিকেট ~১০০KB জমেছিল (অডিট ২০২৬-১২-২২)।"""
import re, pathlib


def _norm(text):
    """তুলনার জন্য normalize — string-এর ভেতরের লেখা হুবহু থাকে।"""
    out, i, n = [], 0, len(text)
    while i < n:
        c = text[i]
        if c in "\"'":
            j = i + 1
            while j < n and text[j] != c:
                j += 2 if text[j] == "\\" else 1
            out.append(text[i:j + 1])
            i = j + 1
        elif text.startswith("/*", i):
            j = text.find("*/", i + 2)
            i = n if j < 0 else j + 2
            out.append(" ")
        else:
            out.append(c)
            i += 1
    s = re.sub(r"\s+", " ", "".join(out)).strip()
    return re.sub(r"\s*([{}:;,>])\s*", r"\1", s)


def _scan_rules(s, start, end, context, rules):
    """(start,end)-এর ভেতরের leaf রুলগুলো (span, key) হিসেবে জমা করে।"""
    i = start
    while i < end:
        # whitespace/comment এড়িয়ে রুলের শুরু
        while i < end:
            if s[i].isspace():
                i += 1
            elif s.startswith("/*", i):
                j = s.find("*/", i + 2, end)
                i = end if j < 0 else j + 2
            else:
                break
        if i >= end:
            break
        rule_start = i
        depth_paren = depth_bracket = 0
        brace = semi = -1
        while i < end:
            c = s[i]
            if c in "\"'":
                i += 1
                while i < end and s[i] != c:
                    i += 2 if s[i] == "\\" else 1
            elif s.startswith("/*", i):
                j = s.find("*/", i + 2, end)
                i = end if j < 0 else j + 2
                continue
            elif c == "(":
                depth_paren += 1
            elif c == ")":
                depth_paren -= 1
            elif c == "[":
                depth_bracket += 1
            elif c == "]":
                depth_bracket -= 1
            elif depth_paren == 0 and depth_bracket == 0 and c == "{":
                brace = i
                break
            elif depth_paren == 0 and depth_bracket == 0 and c == ";":
                semi = i
                break
            i += 1
        if semi >= 0:  # @import/@charset জাতীয় statement — হাত নয়
            i = semi + 1
            continue
        if brace < 0:
            break
        # matching }
        depth, j = 1, brace + 1
        while j < end and depth:
            c = s[j]
            if c in "\"'":
                j += 1
                while j < end and s[j] != c:
                    j += 2 if s[j] == "\\" else 1
            elif s.startswith("/*", j):
                k = s.find("*/", j + 2, end)
                j = end if k < 0 else k + 2
                continue
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
            j += 1
        close = j - 1  # } এর অবস্থান
        prelude = s[rule_start:brace].strip()
        if prelude.startswith("@") and not re.match(
                r"@(-webkit-)?keyframes|@font-face|@page", prelude):
            _scan_rules(s, brace + 1, close, context + (_norm(prelude),), rules)
        else:
            key = (context, _norm(prelude), _norm(s[brace + 1:close]))
            rules.append((rule_start, close + 1, key, brace, close))
        i = close + 1


def dedupe_css(s):
    rules = []
    _scan_rules(s, 0, len(s), (), rules)
    last = {}
    for idx, (_, _, key, _, _) in enumerate(rules):
        last[key] = idx
    drop = [(a, b) for idx, (a, b, key, _, _) in enumerate(rules) if last[key] != idx]
    if not drop:
        return s
    out, prev = [], 0
    for a, b in sorted(drop):
        out.append(s[prev:a])
        prev = b
    out.append(s[prev:])
    return "".join(out)


def _split_decls(body):
    """রুলের body-কে top-level ';' দিয়ে ভাগ (string/paren/comment সুরক্ষিত)।"""
    parts, cur, i, n, depth = [], [], 0, len(body), 0
    while i < n:
        c = body[i]
        if c in "\"'":
            j = i + 1
            while j < n and body[j] != c:
                j += 2 if body[j] == "\\" else 1
            cur.append(body[i:j + 1])
            i = j + 1
        elif body.startswith("/*", i):
            j = body.find("*/", i + 2)
            j = n if j < 0 else j + 2
            cur.append(body[i:j])
            i = j
        elif c in "([":
            depth += 1
            cur.append(c)
            i += 1
        elif c in ")]":
            depth -= 1
            cur.append(c)
            i += 1
        elif c == ";" and depth == 0:
            parts.append("".join(cur))
            cur = []
            i += 1
        else:
            cur.append(c)
            i += 1
    if "".join(cur).strip():
        parts.append("".join(cur))
    return parts


def _decl_prop_value(decl):
    """(prop, value, important) — prop না মিললে (None, decl, False)।"""
    depth, i, n = 0, 0, len(decl)
    while i < n:
        c = decl[i]
        if c in "\"'":
            i += 1
            while i < n and decl[i] != c:
                i += 2 if decl[i] == "\\" else 1
        elif decl.startswith("/*", i):
            j = decl.find("*/", i + 2)
            i = n if j < 0 else j + 2
            continue
        elif c in "([":
            depth += 1
        elif c in ")]":
            depth -= 1
        elif c == ":" and depth == 0:
            prop = decl[:i].strip()
            prop = re.sub(r"/\*.*?\*/", "", prop, flags=re.S).strip()
            value = decl[i + 1:]
            if not re.fullmatch(r"--[\w-]+|-?[A-Za-z][\w-]*", prop):
                return None, decl, False
            if not prop.startswith("--"):
                prop = prop.lower()
            clean = re.sub(r"/\*.*?\*/", "", value, flags=re.S).strip()
            important = bool(re.search(r"!\s*important\s*$", clean, re.I))
            return prop, value, important
        i += 1
    return None, decl, False


def override_dedupe_css(s):
    """একই selector+@media context-এ পরের রুল যে property আবার বসায়,
    আগের রুলের সেই property মৃত — বাদ (গতি 2026-12-26)।

    Cascade-নিরাপদ: selector হুবহু একই মানে specificity একই, তাই পরের
    declaration সবসময় আগেরটাকে হারায় (মাঝে অন্য রুল থাকলেও)।
    ব্যতিক্রম রক্ষা: আগেরটা !important আর পরেরটা নয় হলে আগেরটাই জেতে —
    রাখা হয়। vendor-prefix/var() fallback মান রাখা হয় (পুরোনো
    ব্রাউজারের জন্য)। shorthand/longhand (margin বনাম margin-top)
    ছোঁয়া হয় না — শুধু হুবহু একই property নাম।
    একই নামের @keyframes-এর আগের কপি পুরোটা বাদ (পরেরটাই চলে)।"""
    rules = []
    _scan_rules(s, 0, len(s), (), rules)
    from collections import defaultdict
    groups = defaultdict(list)
    keyframes = defaultdict(list)
    for idx, (a, b, (ctx, sel, _), brace, close) in enumerate(rules):
        if re.match(r"@(-webkit-)?keyframes\b", sel):
            keyframes[(ctx, sel)].append(idx)
        elif not sel.startswith("@"):
            groups[(ctx, sel)].append(idx)
    edits = []  # (start, end, replacement)
    for idxs in keyframes.values():
        for idx in idxs[:-1]:
            a, b = rules[idx][0], rules[idx][1]
            edits.append((a, b, ""))
    for idxs in groups.values():
        if len(idxs) < 2:
            # একটাই রুল হলেও ভেতরের duplicate property মৃত হতে পারে —
            # সেটা একই নিয়মে নিচের loop-এই ধরা পড়ে, তাই skip নয়
            pass
        seen = {}  # prop -> জয়ী পরের declaration !important কিনা
        for idx in reversed(idxs):
            a, b, _, brace, close = rules[idx]
            decls = _split_decls(s[brace + 1:close])
            parsed = [_decl_prop_value(d) for d in decls]
            keep = [True] * len(decls)
            for k in range(len(decls) - 1, -1, -1):
                prop, value, important = parsed[k]
                if prop is None:
                    continue
                low = value.lower()
                fallback = any(t in low for t in
                               ("-webkit-", "-moz-", "-ms-", "-o-",
                                "var(", "env("))
                if prop in seen and (seen[prop] or not important) \
                        and not fallback:
                    keep[k] = False
                elif (prop not in seen or important) and not fallback:
                    # fallback মান জয়ী হলেও আগের standard মান মারে না
                    seen[prop] = important
            if all(keep):
                continue
            kept = [d for d, kp in zip(decls, keep) if kp and d.strip()]
            if not kept:
                edits.append((a, b, ""))
            else:
                edits.append((brace + 1, close, ";".join(kept)))
    if not edits:
        return s
    out, prev = [], 0
    for a, b, rep in sorted(edits):
        out.append(s[prev:a])
        out.append(rep)
        prev = b
    out.append(s[prev:])
    return "".join(out)


if __name__ == "__main__":
    for src in sorted(pathlib.Path("css").glob("*.css")):
        if src.name.endswith(".min.css"):
            continue
        s = dedupe_css(src.read_text(encoding="utf-8"))
        s = override_dedupe_css(s)
        s = re.sub(r"/\*.*?\*/", "", s, flags=re.S)
        s = re.sub(r"\s+", " ", s)
        s = re.sub(r"\s*([{}:;,>])\s*", r"\1", s)
        s = s.replace(";}", "}").strip()
        # খালি @media/@supports ব্লক বাদ (ভেতরের রুল override-এ মরে গেলে)
        for _ in range(4):
            s2 = re.sub(r"@(media|supports|layer)[^{}]+\{\}", "", s)
            if s2 == s:
                break
            s = s2
        out = src.with_name(src.stem + ".min.css")
        out.write_text(s, encoding="utf-8")
        print(out, len(s.encode()))
