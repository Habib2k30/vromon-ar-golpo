#!/usr/bin/env python3
"""CSS মিনিফাই — css/*.css থেকে css/*.min.css বানায় (সোর্স পড়ার মতোই থাকে)।
CSS বদলালে এটা চালাতে হবে: python3 tools/minify_css.py

সঙ্গে হুবহু একই রুলের আগের কপিগুলো বাদ যায় (শেষেরটাই থাকে) — একই
selector+declaration+@media context হলে আগের কপি সরালে cascade বদলায় না,
কারণ পরের হুবহু কপিটা সব override-এর পরেই থাকে। style.css-তে বছরের পর
বছর append হওয়ায় এমন ডুপ্লিকেট ~১০০KB জমেছিল (অডিট ২০২৬-১২-২২)।

সঙ্গে (2026-12-29): সাইটের কোথাও নেই এমন class/id-র প্রমাণিত মৃত রুল
বাদ (সোর্সে থাকে, ব্যবহার শুরু হলে পরের minify-তে ফিরে আসে) আর
অর্থ-অপরিবর্তিত মান ছোট করা (rgb->hex, 0px->0, 0.5->.5, shorthand
গোটানো ইত্যাদি)। CSS বদলালে build_posts.py-এর cache version-ও বদলাতে
হবে, না হলে ব্রাউজার পুরোনো .min.css ক্যাশ থেকে চালাবে।"""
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


# বাইরের স্ক্রিপ্ট (Google Translate / Programmable Search / Leaflet) নিজে
# বসায় এমন class/id — সাইটের ফাইলে না থাকলেও এগুলোর রুল রাখতেই হবে।
_EXTERNAL_PREFIXES = ("goog-", "gsc-", "leaflet-", "adsbygoogle", "VIpgJd")


def _corpus_tokens(root):
    """সাইটের সব HTML/JS/Python/Markdown-এ থাকা শব্দের সেট + পুরো লেখা।
    কোনো class/id এই লেখার কোথাও না থাকলে সেই selector কখনো match
    করতে পারে না (ভবিষ্যতে ব্যবহার শুরু হলে পরের minify-তেই ফিরে আসবে,
    সোর্স CSS-এ রুল থেকেই যায়)। corpus খুব ছোট হলে (ভুল ফোল্ডার থেকে
    চালানো) None — তখন dead রুল বাদ দেওয়া হয় না।"""
    exts = {".html", ".js", ".py", ".md", ".json", ".xml", ".txt",
            ".svg", ".webmanifest"}
    texts, html_count = [], 0
    for p in root.rglob("*"):
        if p.suffix.lower() not in exts or "css" in p.parts \
                or ".git" in p.parts or p.name == "minify_css.py":
            continue
        if p.suffix.lower() == ".html":
            html_count += 1
        try:
            texts.append(p.read_text(encoding="utf-8", errors="ignore"))
        except OSError:
            pass
    if html_count < 50:
        return None, ""
    corpus = "\n".join(texts)
    return set(re.findall(r"[A-Za-z][\w-]*", corpus)), corpus


def _split_selector_parts(sel):
    parts, cur, depth = [], [], 0
    for c in sel:
        if c in "([":
            depth += 1
        elif c in ")]":
            depth -= 1
        if c == "," and depth == 0:
            parts.append("".join(cur))
            cur = []
        else:
            cur.append(c)
    parts.append("".join(cur))
    return parts


def dead_rule_css(s, tokens, corpus):
    """প্রমাণিত মৃত রুল বাদ (গতি 2026-12-29): selector-এর প্রতিটি
    comma-অংশে এমন class/id আছে যা সাইটের কোথাও নেই। :not/:is/:has
    থাকলে, বাইরের স্ক্রিপ্টের prefix হলে, বা JS-এ prefix জোড়া দিয়ে
    নাম বানানো হলে ('x-rank-' + n) রুল রাখা হয়। আংশিক মৃত হলে শুধু
    মৃত অংশটুকু selector থেকে ছাঁটা হয়।"""
    if tokens is None:
        return s
    rules = []
    _scan_rules(s, 0, len(s), (), rules)

    def name_dead(name):
        if name in tokens or name.startswith(_EXTERNAL_PREFIXES):
            return False
        if "-" in name:  # JS-এ জোড়া দিয়ে বানানো নাম হতে পারে
            prefix = name.rsplit("-", 1)[0] + "-"
            if re.search(re.escape(prefix) + r"[\"'`$+]", corpus):
                return False
        return True

    def part_dead(part):
        if re.search(r":(not|is|has|where)\(", part):
            return False
        names = re.findall(r"[.#](-?[A-Za-z_][\w-]*)", part)
        return any(name_dead(n) for n in names)

    edits = []
    for a, b, (_ctx, sel, _body), brace, _close in rules:
        if sel.startswith("@"):
            continue
        parts = _split_selector_parts(s[a:brace])
        alive = [p for p in parts if not part_dead(p)]
        if not alive:
            edits.append((a, b, ""))
        elif len(alive) < len(parts):
            edits.append((a, brace, ",".join(p.strip() for p in alive)))
    if not edits:
        return s
    out, prev = [], 0
    for a, b, rep in sorted(edits):
        out.append(s[prev:a])
        out.append(rep)
        prev = b
    out.append(s[prev:])
    return "".join(out)


_NAMED_COLORS = {"white": "#fff", "black": "#000", "blue": "#00f",
                 "yellow": "#ff0", "fuchsia": "#f0f", "magenta": "#f0f",
                 "aqua": "#0ff", "lime": "#0f0"}
_COLOR_PROPS = ("color", "background", "border", "outline", "box-shadow",
                "text-shadow", "fill", "stroke", "caret-color",
                "column-rule", "text-decoration", "stop-color",
                "flood-color", "lighting-color")
_SHORTHAND_PROPS = {"margin", "padding", "inset", "border-radius",
                    "border-width", "border-style", "border-color"}
_LENGTH_UNITS = (r"px|em|rem|vh|vw|vmin|vmax|svh|dvh|lvh|svw|dvw|lvw|"
                 r"ch|ex|cm|mm|in|pt|pc|q")


def _shorten_value(prop, value):
    """একটি declaration-এর মান ছোট করা — অর্থ হুবহু একই থাকে।
    string/url-এর ভেতরে হাত নয়; var()/custom property ছোঁয়া হয় না।"""
    if prop.startswith("--") or "var(" in value.lower():
        return value
    # url("...") -> url(...) (বিশেষ অক্ষর না থাকলে)
    value = re.sub(r"url\(\s*([\"'])([^\"'()\s]+)\1\s*\)", r"url(\2)", value)
    if prop == "font-family":
        # এক-শব্দের font নামের quote বাদ (generic নামে নয় — quote থাকলে
        # সেটা নির্দিষ্ট font, না থাকলে generic family, অর্থ বদলে যায়)
        generic = {"serif", "sans-serif", "monospace", "cursive", "fantasy",
                   "system-ui", "ui-serif", "ui-sans-serif", "ui-monospace",
                   "ui-rounded", "math", "emoji", "fangsong", "inherit",
                   "initial", "unset", "default"}
        return re.sub(r"([\"'])(-?[A-Za-z_][\w-]*)\1",
                      lambda m: m.group(0) if m.group(2).lower() in generic
                      else m.group(2), value)
    if prop in ("content", "quotes", "font", "animation", "animation-name",
                "transition", "transition-property", "counter-reset",
                "counter-increment", "list-style", "list-style-type"):
        return value
    # string ও url(...) অংশ আলাদা রেখে বাকিটায় রূপান্তর
    # (url(#id)-এর fragment বা ফাইলের নাম বদলালে ভেঙে যাবে)
    segments = re.split(r"(\"(?:[^\"\\]|\\.)*\"|'(?:[^'\\]|\\.)*'"
                        r"|url\([^)]*\))", value, flags=re.I)
    for i in range(0, len(segments), 2):
        seg = segments[i]
        # rgb(r,g,b) / rgba(r,g,b,1) -> #rrggbb (ছোট হলেই)
        def _rgb(m):
            r, g, b = (int(m.group(k)) for k in (1, 2, 3))
            if max(r, g, b) > 255:
                return m.group(0)
            hexv = "#%02x%02x%02x" % (r, g, b)
            if hexv[1] == hexv[2] and hexv[3] == hexv[4] \
                    and hexv[5] == hexv[6]:
                hexv = "#" + hexv[1] + hexv[3] + hexv[5]
            return hexv if len(hexv) < len(m.group(0)) else m.group(0)
        seg = re.sub(r"rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*"
                     r"(?:,\s*(?:1|1\.0+|100%)\s*)?\)", _rgb, seg)
        # #aabbcc -> #abc, hex ছোট হাতের
        def _hex(m):
            h = m.group(1).lower()
            if len(h) == 6 and h[0] == h[1] and h[2] == h[3] and h[4] == h[5]:
                h = h[0] + h[2] + h[4]
            elif len(h) == 8 and h[0] == h[1] and h[2] == h[3] \
                    and h[4] == h[5] and h[6] == h[7]:
                h = h[0] + h[2] + h[4] + h[6]
            return "#" + h
        seg = re.sub(r"(?<![\w(-])#([0-9a-fA-F]{3,8})\b", _hex, seg)
        if any(prop.startswith(p) for p in _COLOR_PROPS):
            for name, hexv in _NAMED_COLORS.items():
                seg = re.sub(r"(?<![\w-])" + name + r"(?![\w-])", hexv, seg,
                             flags=re.I)
        # 0px -> 0 (calc-এর ভেতরে নয়; flex-basis-এ নয়; %/s/deg নয় —
        # সেগুলোতে একক ছাড়া অর্থ বদলায় বা invalid হয়)
        if not re.search(r"(calc|min|max|clamp)\(", seg) \
                and prop not in ("flex", "flex-basis"):
            seg = re.sub(r"(?<![\w.-])-?0(?:\.0+)?(?:" + _LENGTH_UNITS +
                         r")\b", "0", seg)
        # 0.5 -> .5, 1.50 -> 1.5, 2.0 -> 2
        seg = re.sub(r"(?<![\w.])(-?)0\.(\d)", r"\1.\2", seg)
        seg = re.sub(r"(\d+\.\d*?[1-9])0+(?![\d])", r"\1", seg)
        seg = re.sub(r"(?<![\w.])(\d+)\.0+(?![\d])", r"\1", seg)
        seg = re.sub(r"\s+!important", "!important", seg, flags=re.I)
        seg = re.sub(r"\(\s+", "(", seg)
        seg = re.sub(r"\s+\)", ")", seg)
        segments[i] = seg
    value = "".join(segments)
    if prop == "font-weight" and value.strip().lower() == "normal":
        value = "400"
    if prop in _SHORTHAND_PROPS and "(" not in value and "/" not in value:
        toks = value.split()
        if 2 <= len(toks) <= 4 and all("/" not in t for t in toks):
            if len(toks) == 4 and toks[3] == toks[1]:
                toks.pop()
            if len(toks) == 3 and toks[2] == toks[0]:
                toks.pop()
            if len(toks) == 2 and toks[1] == toks[0]:
                toks.pop()
            value = " ".join(toks)
    return value


def shorten_css(s):
    """সব রুলের selector + declaration মান ছোট করা (অর্থ অপরিবর্তিত)।"""
    rules = []
    _scan_rules(s, 0, len(s), (), rules)
    edits = []
    for a, b, (_ctx, sel, _body), brace, close in rules:
        if sel.startswith("@") and not re.match(r"@(font-face|page)\b", sel):
            continue  # @keyframes-এর ভেতরের ব্লক ছোঁয়া নয়
        # selector: [type="text"] -> [type=text], a + b -> a+b, a ~ b -> a~b
        prelude = s[a:brace]
        new_prelude = re.sub(
            r"(\[\s*[\w-]+\s*(?:[~|^$*]?=)\s*)[\"'](-?[A-Za-z_][\w-]*)[\"']",
            r"\1\2", prelude)
        if not sel.startswith("@"):
            # a + b -> a+b, a ~ b -> a~b (string/attribute-এর ভেতরে নয়)
            _segs = re.split(r"(\"(?:[^\"\\]|\\.)*\"|'(?:[^'\\]|\\.)*'"
                             r"|\[[^\]]*\])", new_prelude)
            for _i in range(0, len(_segs), 2):
                _segs[_i] = re.sub(r"\s*([+~])\s*", r"\1", _segs[_i])
            new_prelude = "".join(_segs)
        if new_prelude != prelude:
            edits.append((a, brace, new_prelude))
        decls = _split_decls(s[brace + 1:close])
        new_decls = []
        for decl in decls:
            prop, value, _imp = _decl_prop_value(decl)
            if prop is None:
                if decl.strip():
                    new_decls.append(decl)
                continue
            new_decls.append(prop + ":" + _shorten_value(prop, value).strip())
        if not new_decls and not sel.startswith("@"):
            edits.append((a, b, ""))  # খালি রুল বাদ
            # selector edit থাকলে সেটা এই বড় edit-এর ভেতরে পড়ে — বাদ দাও
            edits = [e for e in edits if not (a <= e[0] and e[1] <= b
                                              and e != (a, b, ""))]
        elif ";".join(new_decls) != s[brace + 1:close]:
            edits.append((brace + 1, close, ";".join(new_decls)))
    if not edits:
        return s
    out, prev = [], 0
    for a, b, rep in sorted(edits):
        if a < prev:
            continue
        out.append(s[prev:a])
        out.append(rep)
        prev = b
    out.append(s[prev:])
    return "".join(out)


if __name__ == "__main__":
    _tokens, _corpus = _corpus_tokens(pathlib.Path("."))
    if _tokens is None:
        print("corpus ছোট — dead রুল বাদ দেওয়া হলো না")
    for src in sorted(pathlib.Path("css").glob("*.css")):
        if src.name.endswith(".min.css"):
            continue
        s = dedupe_css(src.read_text(encoding="utf-8"))
        s = override_dedupe_css(s)
        s = dead_rule_css(s, _tokens, _corpus)
        s = shorten_css(s)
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
