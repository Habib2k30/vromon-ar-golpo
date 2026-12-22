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
            rules.append((rule_start, close + 1, key))
        i = close + 1


def dedupe_css(s):
    rules = []
    _scan_rules(s, 0, len(s), (), rules)
    last = {}
    for idx, (_, _, key) in enumerate(rules):
        last[key] = idx
    drop = [(a, b) for idx, (a, b, key) in enumerate(rules) if last[key] != idx]
    if not drop:
        return s
    out, prev = [], 0
    for a, b in sorted(drop):
        out.append(s[prev:a])
        prev = b
    out.append(s[prev:])
    return "".join(out)


if __name__ == "__main__":
    for src in sorted(pathlib.Path("css").glob("*.css")):
        if src.name.endswith(".min.css"):
            continue
        s = dedupe_css(src.read_text(encoding="utf-8"))
        s = re.sub(r"/\*.*?\*/", "", s, flags=re.S)
        s = re.sub(r"\s+", " ", s)
        s = re.sub(r"\s*([{}:;,>])\s*", r"\1", s)
        s = s.replace(";}", "}").strip()
        out = src.with_name(src.stem + ".min.css")
        out.write_text(s, encoding="utf-8")
        print(out, len(s.encode()))
