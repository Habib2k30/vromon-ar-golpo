/* English UI for JS-generated strings (audit 2026-12-25).
   Static EN pages are translated by tools/build_english.py, but the
   smart tools also create buttons/status text in JavaScript (Bangla).
   This file is injected ONLY on /en/ pages by the builder; it watches
   the DOM and swaps known Bangla UI strings for English. User-written
   text and place names are not in the dictionary, so they stay as-is.
   Google Translate (when it runs) may still translate the rest. */
(function () {
  "use strict";
  if (document.documentElement.lang !== "en") return;

  var EXACT = {
    "কার্ড তৈরি করুন": "Create card",
    "ব্যাজ দেখুন": "See badges",
    "▶ কার্ড তৈরি করুন": "▶ Create card",
    "🏅 ব্যাজ দেখুন": "🏅 See badges",
    "টুলটি ব্যবহার করুন": "Use this tool",
    "▶ টুলটি ব্যবহার করুন": "▶ Use this tool",
    "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।": "📤 Shared — tap Save Image to keep it in Photos.",
    "⬇️ ডাউনলোড হয়েছে।": "⬇️ Downloaded.",
    "📋 ক্যাপশন কপি হয়েছে।": "📋 Caption copied.",
    "📤 শেয়ার হয়েছে।": "📤 Shared.",
    "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।": "💾 Saved in this browser (account saving needs the Firebase rules published).",
    "📋 কপি হয়েছে — বন্ধুদের পাঠান।": "📋 Copied — send it to friends.",
    "📋 কপি হয়েছে — যেখানে খুশি পেস্ট করুন।": "📋 Copied — paste it anywhere.",
    "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি।": "💾 The data got too large — saved in this browser, not to your account.",
    "🔗 লিংক কপি হয়েছে — বন্ধুকে পাঠান।": "🔗 Link copied — send it to your friend.",
    "📋 প্ল্যান কপি হয়েছে — বন্ধুদের পাঠিয়ে দিন।": "📋 Plan copied — send it to friends.",
    "📋 প্ল্যান কপি করুন": "📋 Copy the plan",
    "⬇️ ক্যালেন্ডার ফাইল নেমেছে — খুললেই ফোনের ক্যালেন্ডারে যোগ হবে।": "⬇️ Calendar file downloaded — open it to add it to your phone calendar.",
    "✅ বৃষ্টির সম্ভাবনা কম — ঘোরার জন্য ভালো দিন হতে পারে।": "✅ Low chance of rain — it could be a good day to go out.",
    "✅ ছবি বসেছে — লোকেশন ট্যাগ দেখে ডাউনলোড করুন।": "✅ Photo placed — check the location tag and download.",
    "📤 শেয়ার শিট খুলেছে — Save Image দিলে Photos-এ যাবে।": "📤 Share sheet opened — tap Save Image to save to Photos.",
    "⬇️ লোকেশন ট্যাগ ছবি ডাউনলোড হয়েছে।": "⬇️ Location-tag photo downloaded.",
    "✅ বাজেট ঠিক পথে আছে": "✅ Your budget is on track",
    "✅ খরচ যোগ হয়েছে।": "✅ Expense added.",
    "✅ রিভিউ সেভ হয়েছে।": "✅ Review saved.",
    "✅ নোট সেভ হয়েছে (অ্যাকাউন্টেও যাবে)।": "✅ Note saved (it will go to your account too).",
    "✅ নোট এই ব্রাউজারে সেভ হয়েছে — লগইন করলে অ্যাকাউন্টেও থাকবে।": "✅ Note saved in this browser — log in and it stays in your account too.",
    "✅ গল্প সেভ হয়েছে (অ্যাকাউন্টেও যাবে)। ছবি ফোনেই থাকে।": "✅ Story saved (it will go to your account too). Your photo stays on your phone.",
    "✅ গল্প এই ব্রাউজারে সেভ হয়েছে — লগইন করলে অ্যাকাউন্টেও থাকবে। ছবি ফোনেই থাকে।": "✅ Story saved in this browser — log in and it stays in your account too. Your photo stays on your phone.",
    "✅ কপি হয়েছে": "✅ Copied",
    "📋 কপি হয়েছে।": "📋 Copied.",
    "✅ ছবি বসেছে — পোস্টার ডাউনলোড/শেয়ার করুন।": "✅ Photo placed — download/share the poster.",
    "✅ র\u200d্যাংক হালনাগাদ হয়েছে।": "✅ Rank refreshed.",
    "🔄 র\u200d্যাংক আনা হচ্ছে…": "🔄 Loading rank…",
    "📋 কপি হয়েছে — ফেসবুকে পেস্ট করুন।": "📋 Copied — paste it on Facebook.",
    "✅ ঘোরা হয়েছে": "✅ Visited",
    "➕ তালিকায় যোগ হয়েছে।": "➕ Added to the list.",
    "🔄 এই তালিকার টিক মুছে গেছে।": "🔄 This list's ticks have been cleared.",
    "🏆 সেরা ছবি": "🏆 Best photo",
    "📤 ফেরত লিংক পাঠান — বন্ধু খুললেই ভোট যোগ হবে।": "📤 Send the return link — the vote is added when your friend opens it.",
    "📋 ফেরত লিংক কপি হয়েছে — বন্ধুকে পাঠান, খুললেই ভোট যোগ হবে।": "📋 Return link copied — send it to your friend; the vote is added when opened.",
    "📤 ভোটের লিংক পাঠান — বন্ধু বেছে ফেরত লিংক পাঠালে ভোট যোগ হবে।": "📤 Send the voting link — the vote is added when your friend chooses and sends back the return link.",
    "📋 ভোটের লিংক কপি হয়েছে — বন্ধুদের পাঠান।": "📋 Voting link copied — send it to friends.",
    "🏆 সপ্তাহের সেরা": "🏆 Best of the week",
    "🗑️ মুছুন": "🗑️ Delete",
    "✅ বন্ধুর গল্প যোগ হয়েছে — পড়ে ভোট দিন।": "✅ Your friend's story was added — read it and vote.",
    "✅ গল্প এই সপ্তাহের তালিকায় যোগ হয়েছে — ভোটের লিংক বন্ধুদের পাঠান।": "✅ The story was added to this week's list — send the voting link to friends.",
    "✅ গল্প সেভ হয়েছে, তবে তারিখ এই সপ্তাহের বাইরে বলে সেরা গল্পের তালিকায় নেই।": "✅ Story saved, but its date is outside this week so it is not in the best-story list.",
    "🏆 এই সপ্তাহের সেরা ভ্রমণ গল্প কোনটা? ভোট দিন 👇": "🏆 Which is this week's best travel story? Vote 👇",
    "📋 লিংক কপি হয়েছে — বন্ধুদের পাঠান।": "📋 Link copied — send it to friends.",
    "✅ রুমে ঢুকেছেন — বন্ধুদের আমন্ত্রণ লিংক পাঠান।": "✅ You joined the room — send friends the invite link.",
    "📤 আমন্ত্রণ পাঠানো হচ্ছে…": "📤 Sending the invite…",
    "✅ আজকেরটা নেওয়া হয়েছে": "✅ Today's has been taken",
    "📤 শেয়ার হচ্ছে…": "📤 Sharing…",
    "📤 ফেরত লিংক পাঠান (ফলাফলসহ)": "📤 Send the return link (with the result)",
    "📤 বন্ধুকে চ্যালেঞ্জ পাঠান": "📤 Send the challenge to a friend",
    "⚔️ চ্যালেঞ্জ গ্রহণ করে খেলুন": "⚔️ Accept the challenge and play",
    "⚔️ বন্ধুর চ্যালেঞ্জ এসেছে — নাম লিখে খেলা শুরু করুন।": "⚔️ Your friend's challenge has arrived — write your name and start playing.",
    "⚔️ চ্যালেঞ্জ পাঠিয়ে বন্ধুকে হারান": "⚔️ Send a challenge and beat your friend",
    "⚔️ নতুন চ্যালেঞ্জ শুরু করুন": "⚔️ Start a new challenge",
    "⚔️ কার ভ্রমণ গ্রেড বেশি?": "⚔️ Whose travel grade is higher?",
    "✅ অ্যাকাউন্টে সেভ হয়েছে — অন্য ফোন/কম্পিউটারে লগইন করলেও একই গ্রেড পাবেন।": "✅ Saved to your account — log in on another phone/computer and you get the same grade.",
    "✅ শেয়ার শিট থেকে “Save Image” দিলে Photos-এ সেভ হবে।": "✅ Tap “Save Image” in the share sheet to save to Photos.",
    "✅ কার্ড ডাউনলোড হয়েছে — ফেসবুকে শেয়ার করুন!": "✅ Card downloaded — share it on Facebook!",
    "✅ শেয়ার হয়েছে!": "✅ Shared!",
    "✅ শেয়ার কার্ড ডাউনলোড হয়েছে!": "✅ Share card downloaded!",
    "✅ তুলনার লিংক কপি হয়েছে — বন্ধুকে পাঠান!": "✅ Comparison link copied — send it to your friend!",
    "✅ র\u200d্যাংক বোর্ডে যোগ হয়েছে!": "✅ Added to the rank board!",
    "✅ ডায়েরিতে সেভ হয়েছে!": "✅ Saved to the diary!",
    "✅ নোটিফিকেশন চালু — কাছের ছুটি/ট্রিপ এলে জানাব।": "✅ Notifications on — we will let you know when a holiday/trip is near.",
    "✅ অ্যাকাউন্ট থেকে সেভ করা গ্রেড আনা হয়েছে।": "✅ Your saved grade was loaded from your account.",
    "✅ ক্যাপশন কপি হয়েছে — পোস্টে পেস্ট করুন।": "✅ Caption copied — paste it in your post.",
    "ভ্রমণ সতর্কতা": "Travel warning",
    "বান্দরবানের কিছু এলাকায় এখন প্রশাসনের বাধ্যবাধকতা রয়েছে এবং সেসব জায়গায় পর্যটকদের যেতে নিরুৎসাহিত করা হচ্ছে। যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নির্দেশনা অবশ্যই যাচাই করে নিন।": "Travel to some areas of Bandarban is currently restricted by the administration, and tourists are discouraged from going there. Before you travel, please check the latest instructions from the district administration.",
    "বিস্তারিত জানতে পড়ুন:": "Read the details:",
    "বান্দরবান ভ্রমণ গাইড →": "Bandarban travel guide →",
    "বুঝেছি": "Understood",
    "এই নোটিশ দিনে একবারই দেখানো হয়।": "This notice is shown only once a day.",
    "বন্ধ করুন": "Close",
    "একটু সতর্কতা": "A quick warning",
    "লোড হচ্ছে…": "Loading…",
    "লগইন করুন": "Log in",
    "সেভ করুন": "Save",
    "বাতিল": "Cancel",
    "মুছুন": "Delete",
    "যোগ করুন": "Add",
    "কপি করুন": "Copy",
    "ডাউনলোড করুন": "Download",
    "শেয়ার করুন": "Share",
    "আবার চেষ্টা করুন": "Try again",
    "ঠিক আছে": "OK"
  };

  // Longer phrases first; only UI wording, never place/person names.
  var PHRASES = [
    ["এই ব্রাউজারে সেভ আছে", "saved in this browser"],
    ["এই ব্রাউজারে সেভ থাকে", "is saved in this browser"],
    ["লগইন করলে অ্যাকাউন্টেও সেভ হবে", "log in and it is saved to your account too"],
    ["লগইন করলে অ্যাকাউন্টেও থাকবে", "log in and it stays in your account too"],
    ["অ্যাকাউন্টে সেভ হয়েছে", "saved to your account"],
    ["ছবি ফোনেই থাকে", "your photo stays on your phone"],
    ["ছবি ফোনেই থাকবে", "your photo stays on your phone"],
    ["কপি হয়েছে", "copied"],
    ["ডাউনলোড হয়েছে", "downloaded"],
    ["শেয়ার হয়েছে", "shared"],
    ["সেভ হয়েছে", "saved"],
    ["যোগ হয়েছে", "added"],
    ["বন্ধুদের পাঠান", "send it to friends"],
    ["বন্ধুকে পাঠান", "send it to your friend"],
    ["ফেসবুকে শেয়ার করুন", "share it on Facebook"],
    ["আনুমানিক খরচ", "approximate cost"],
    ["আনুমানিক", "approximate"],
    ["যাচাই করে নিন", "please verify"],
    ["যাচাই করুন", "please verify"],
    ["লগইন ছাড়াই", "without logging in"],
    ["লগইন করলে", "when you log in"],
    ["লগইন থাকলে", "when logged in"],
    ["আবার চেষ্টা করুন", "try again"],
    ["পাওয়া যায়নি", "not found"],
    ["খালি আছে", "is empty"],
    ["বেছে নিন", "choose"],
    ["বাছুন", "choose"],
    ["দেখুন", "see"],
    ["পাঠান", "send"]
  ];

  var BN_DIGITS = "০১২৩৪৫৬৭৮৯";
  function latinDigits(s) {
    return s.replace(/[০-৯]/g, function (d) { return BN_DIGITS.indexOf(d); });
  }
  function hasBangla(s) { return /[\u0980-\u09ff]/.test(s); }

  function translate(s) {
    var trimmed = s.trim();
    if (EXACT[trimmed]) return s.replace(trimmed, EXACT[trimmed]);
    if (!hasBangla(s)) return s;
    var out = s, changed = false;
    for (var i = 0; i < PHRASES.length; i++) {
      if (out.indexOf(PHRASES[i][0]) !== -1) {
        out = out.split(PHRASES[i][0]).join(PHRASES[i][1]);
        changed = true;
      }
    }
    PATTERNS.forEach(function (p) {
      if (p[0].test(out)) { out = out.replace(p[0], p[1]); changed = true; }
      p[0].lastIndex = 0;
    });
    if (hasBangla(out)) {
      out = out.replace(/[\u0980-\u09ff]+/g, translitWord);
      changed = true;
    }
    out = out.split("৳").join("Tk ");
    if (changed) out = latinDigits(out);
    return out;
  }


  // শূন্য বাংলা (2026-12-26): অভিধানে না থাকা JS-তৈরি লেখা/নাম
  // transliteration-এ English অক্ষরে — জায়গা/অপারেটরের নাম পড়া যায়।
  var CONS = {"ক":"k","খ":"kh","গ":"g","ঘ":"gh","ঙ":"ng","চ":"ch","ছ":"chh","জ":"j","ঝ":"jh","ঞ":"n","ট":"t","ঠ":"th","ড":"d","ঢ":"dh","ণ":"n","ত":"t","থ":"th","দ":"d","ধ":"dh","ন":"n","প":"p","ফ":"f","ব":"b","ভ":"bh","ম":"m","য":"j","র":"r","ল":"l","শ":"sh","ষ":"sh","স":"s","হ":"h","ড়":"r","ঢ়":"rh","য়":"y","ৎ":"t"};
  var VOW = {"অ":"o","আ":"a","ই":"i","ঈ":"i","উ":"u","ঊ":"u","ঋ":"ri","এ":"e","ঐ":"oi","ও":"o","ঔ":"ou"};
  var SIGN = {"া":"a","ি":"i","ী":"i","ু":"u","ূ":"u","ৃ":"ri","ে":"e","ৈ":"oi","ো":"o","ৌ":"ou"};
  var WORD = {"ও":"and","আর":"and","থেকে":"from","এই":"this","সব":"all","জন্য":"for","আগে":"before","পরে":"after","এখন":"now","দিন":"day","রাত":"night","সকাল":"morning","সময়":"time","ঘণ্টা":"hours","মিনিট":"minutes","প্রায়":"about","আনুমানিক":"approximate","খরচ":"cost","ভাড়া":"fare","টিকিট":"ticket","বাস":"bus","ট্রেন":"train","হোটেল":"hotel","জেলা":"district","জায়গা":"place","তথ্য":"information","নাম":"name","নম্বর":"number","ফোন":"phone","কল":"call","কাউন্টার":"counter","রুট":"route","ভ্রমণ":"travel","গাইড":"guide","ছবি":"photo","খাবার":"food","বাজার":"market","নদী":"river","পাহাড়":"hill","সমুদ্র":"sea","দ্বীপ":"island","লেক":"lake","বাগান":"garden","মসজিদ":"mosque","মন্দির":"temple","সেতু":"bridge","ঘাট":"ghat","স্টেশন":"station","পার্ক":"park","কার্ড":"card","দেশ":"country","শহর":"city","এলাকা":"area","বন্ধ":"closed","করুন":"do","নিন":"take","দেখুন":"see","যাবেন":"go","যায়":"goes","আছে":"is","নেই":"is not","হবে":"will be","হয়":"is","পারে":"can","লাগে":"takes","পাবেন":"will get","নিশ্চিত":"confirm","যাচাই":"verify","কিনা":"whether","না":"not","শুধু":"only","বেশি":"more","কম":"less","অনেক":"many","কিছু":"some","কোন":"which","কী":"what","কীভাবে":"how","কোথায়":"where","আপনার":"your","নিজের":"own","ঠিক":"right","ভালো":"good","সরাসরি":"direct","সাধারণত":"usually","ছাড়ে":"departs","পরিবহন":"Paribahan","ট্রাভেলস":"Travels","এন্টারপ্রাইজ":"Enterprise","ট্রান্সপোর্ট":"Transport","সার্ভিস":"Service","লাইন":"Line","এক্সপ্রেস":"Express","কোচ":"Coach","আমাদের":"our","আপনি":"you","এখানে":"here","সেখানে":"there","কাছে":"near","দূরে":"far","তবে":"but","কিন্তু":"but","যদি":"if","অথবা":"or","বা":"or","প্রথম":"first","পরের":"next","এক":"one","দুই":"two","তিন":"three","যোগাযোগ":"contact","বাংলা":"Bangla","ইংরেজি":"English","বাংলাদেশ":"Bangladesh","উপায়":"way","সেভ":"save","রাখুন":"keep","নিয়ম":"rules","শেষ":"end","আসন":"seat","বছর":"year","জরুরি":"emergency","ম্যাপ":"map","কাউন্টারে":"at the counter","রুটে":"on the route","জেলার":"of the district","দেখার":"to see","বুকিং":"booking","অগ্রিম":"advance","সতর্কতা":"warning","বিস্তারিত":"details","অন্য":"other","লগইন":"login","শেয়ার":"share","ডাউনলোড":"download","গ্রুপ":"group","যোগ":"add","জনপ্রতি":"per person","সাজেক":"Sajek","বান্দরবান":"Bandarban","ঢাকা":"Dhaka","কক্সবাজার":"Cox's Bazar","সেন্টমার্টিন":"Saint Martin","সুন্দরবন":"Sundarbans","শ্রীমঙ্গল":"Sreemangal","কুয়াকাটা":"Kuakata","মহাখালী":"Mohakhali","গাবতলী":"Gabtoli","সায়েদাবাদ":"Sayedabad","সদরঘাট":"Sadarghat","হানিফ":"Hanif","শ্যামলী":"Shyamoli","সৌদিয়া":"Soudia","সোহাগ":"Shohagh","এনা":"Ena","মামুন":"Mamun","নাবিল":"Nabil","স্টার":"Star","গ্রিন":"Green","এর":"","টি":"","টা":"","গুলো":""};
  function translitWord(w) {
    if (WORD[w]) return WORD[w];
    var out = "", i = 0, n = w.length;
    while (i < n) {
      var ch = w[i];
      if ((ch === "ড" || ch === "ঢ" || ch === "য") && w[i + 1] === "়") {
        var base = ch === "ড" ? "r" : ch === "ঢ" ? "rh" : "y";
        i += 2;
        if (w[i] === "্") { out += base; i++; continue; }
        if (SIGN[w[i]]) { out += base + SIGN[w[i]]; i++; continue; }
        out += i >= n ? base : base + "o"; continue;
      }
      if (CONS[ch]) {
        var b = CONS[ch]; i++;
        if (w[i] === "্") { out += b; i++; continue; }
        if (SIGN[w[i]]) { out += b + SIGN[w[i]]; i++; continue; }
        out += i >= n ? b : b + "o"; continue;
      }
      if (VOW[ch]) { out += VOW[ch]; i++; continue; }
      if (ch === "ং") { out += "ng"; i++; continue; }
      if (ch === "ঃ") { out += "h"; i++; continue; }
      if (ch === "ঁ") { out += "n"; i++; continue; }
      if (SIGN[ch]) { out += SIGN[ch]; i++; continue; }
      if (BN_DIGITS.indexOf(ch) !== -1) { out += BN_DIGITS.indexOf(ch); i++; continue; }
      i++;
    }
    return out ? out.charAt(0).toUpperCase() + out.slice(1) : out;
  }
  var PATTERNS = [
    [/রুট পছন্দ করুন বা বাসের নাম লিখুন — শুধু ওই রুটের বাস দেখাবে।/g, "Choose a route or type a bus name — only buses on that route will show."],
    [/আরও বাসের রুট দেখুন ↓/g, "See more bus routes ↓"],
    [/টি রুট পাওয়া গেছে/g, " routes found"],
    [/মোট /g, "Total "], [/টি রুট/g, " routes"],
    [/\(দেখাচ্ছে /g, "(showing "], [/টি\)/g, ")"],
    [/নম্বর লোড হয়নি — ইন্টারনেট যাচাই করে আবার খুলুন।/g, "Numbers could not load — check your internet and open again."],
    [/এই পথে সরাসরি বাসের রুট আমাদের তালিকায় নেই।/g, "We have no direct bus route on this path in our list."],
    [/অন্য নাম, জেলা বা বাসের নাম দিয়ে খুঁজুন \(বাংলা, English বা Banglish — যেকোনোভাবে\)।/g, "Search with another name, district or bus name."],
    [/প্রোফাইল/g, "Profile"]
  ];

  var busy = false;
  function translateNode(node) {
    if (!node || busy) return;
    if (node.nodeType === 3) {
      var parent = node.parentElement;
      if (!parent || parent.closest("script,style,textarea,.notranslate,[translate='no']")) return;
      var next = translate(node.nodeValue);
      if (next !== node.nodeValue) {
        busy = true;
        node.nodeValue = next;
        busy = false;
      }
      return;
    }
    if (node.nodeType !== 1) return;
    if (node.closest && node.closest("script,style,.notranslate,[translate='no']")) return;
    if (node.tagName === "IMG") {
      var src = node.getAttribute("src") || "";
      if (src.indexOf("logo-transparent") !== -1 &&
          src.indexOf("logo-english") === -1) {
        node.setAttribute("src",
          src.replace("logo-transparent", "logo-english-transparent"));
      }
    }
    ["placeholder", "aria-label", "title"].forEach(function (attr) {
      var v = node.getAttribute && node.getAttribute(attr);
      if (v && hasBangla(v)) {
        var nv = translate(v);
        if (nv !== v) node.setAttribute(attr, nv);
      }
    });
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    var texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(translateNode);
    if (node.querySelectorAll) {
      // Nested logo (popup overlay added as one div) — swap to English logo
      node.querySelectorAll("img").forEach(function (img) {
        var s = img.getAttribute("src") || "";
        if (s.indexOf("logo-transparent") !== -1 &&
            s.indexOf("logo-english") === -1) {
          img.setAttribute("src",
            s.replace("logo-transparent", "logo-english-transparent"));
        }
        var a = img.getAttribute("alt");
        if (a && hasBangla(a)) img.setAttribute("alt", translate(a));
      });
      node.querySelectorAll("[placeholder],[aria-label],[title]").forEach(function (el) {
        ["placeholder", "aria-label", "title"].forEach(function (attr) {
          var v = el.getAttribute(attr);
          if (v && hasBangla(v)) {
            var nv = translate(v);
            if (nv !== v) el.setAttribute(attr, nv);
          }
        });
      });
    }
  }

  function start() {
    translateNode(document.body);
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        if (m.type === "characterData") translateNode(m.target);
        m.addedNodes.forEach(translateNode);
      });
    });
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
