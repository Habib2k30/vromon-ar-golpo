// মোবাইল মেনু + "৬৪ জেলা" ড্রপডাউন মেগা-মেনু — সব পেজে ব্যবহার হয়
// ড্রপডাউন JS দিয়ে তৈরি হয় যাতে প্রতিটা পেজে ৬৪ লিংক বসাতে না হয়;
// JS না থাকলেও "৬৪ জেলা" লিংক districts/ পেজে নিয়ে যায়।
(function () {
  var btn = document.getElementById("menuBtn");
  var nav = document.getElementById("mainNav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a") && !e.target.closest("[data-district-menu]")) nav.classList.remove("open");
    });
  }

  var wrap = document.querySelector("[data-district-menu]");
  if (!wrap) return;
  var toggle = wrap.querySelector(".nav-drop-toggle");
  if (!toggle) return;
  // লিংক থেকে পেজের আপেক্ষিক পথ বের করা ("" বা "../")
  var base = toggle.getAttribute("href").replace(/districts\/$/, "");

  var DIVISIONS = [["ঢাকা", [["ঢাকা", "dhaka"], ["গাজীপুর", "gazipur"], ["নারায়ণগঞ্জ", "narayanganj"], ["টাঙ্গাইল", "tangail"], ["কিশোরগঞ্জ", "kishoreganj"], ["মানিকগঞ্জ", "manikganj"], ["মুন্সীগঞ্জ", "munshiganj"], ["নরসিংদী", "narsingdi"], ["ফরিদপুর", "faridpur"], ["গোপালগঞ্জ", "gopalganj"], ["মাদারীপুর", "madaripur"], ["রাজবাড়ী", "rajbari"], ["শরীয়তপুর", "shariatpur"]]], ["চট্টগ্রাম", [["চট্টগ্রাম", "chattogram"], ["কক্সবাজার", "coxs-bazar"], ["বান্দরবান", "bandarban"], ["রাঙ্গামাটি", "rangamati"], ["খাগড়াছড়ি", "khagrachhari"], ["কুমিল্লা", "cumilla"], ["চাঁদপুর", "chandpur"], ["ব্রাহ্মণবাড়িয়া", "brahmanbaria"], ["ফেনী", "feni"], ["নোয়াখালী", "noakhali"], ["লক্ষ্মীপুর", "lakshmipur"]]], ["খুলনা", [["খুলনা", "khulna"], ["যশোর", "jashore"], ["কুষ্টিয়া", "kushtia"], ["সাতক্ষীরা", "satkhira"], ["বাগেরহাট", "bagerhat"], ["ঝিনাইদহ", "jhenaidah"], ["মাগুরা", "magura"], ["নড়াইল", "narail"], ["চুয়াডাঙ্গা", "chuadanga"], ["মেহেরপুর", "meherpur"]]], ["রাজশাহী", [["রাজশাহী", "rajshahi"], ["বগুড়া", "bogura"], ["পাবনা", "pabna"], ["সিরাজগঞ্জ", "sirajganj"], ["নওগাঁ", "naogaon"], ["নাটোর", "natore"], ["চাঁপাইনবাবগঞ্জ", "chapainawabganj"], ["জয়পুরহাট", "joypurhat"]]], ["বরিশাল", [["বরিশাল", "barishal"], ["পটুয়াখালী", "patuakhali"], ["ভোলা", "bhola"], ["বরগুনা", "barguna"], ["পিরোজপুর", "pirojpur"], ["ঝালকাঠি", "jhalokathi"]]], ["সিলেট", [["সিলেট", "sylhet"], ["মৌলভীবাজার", "moulvibazar"], ["হবিগঞ্জ", "habiganj"], ["সুনামগঞ্জ", "sunamganj"]]], ["রংপুর", [["রংপুর", "rangpur"], ["দিনাজপুর", "dinajpur"], ["কুড়িগ্রাম", "kurigram"], ["গাইবান্ধা", "gaibandha"], ["লালমনিরহাট", "lalmonirhat"], ["নীলফামারী", "nilphamari"], ["পঞ্চগড়", "panchagarh"], ["ঠাকুরগাঁও", "thakurgaon"]]], ["ময়মনসিংহ", [["ময়মনসিংহ", "mymensingh"], ["জামালপুর", "jamalpur"], ["নেত্রকোণা", "netrokona"], ["শেরপুর", "sherpur"]]]];

  var panel = document.createElement("div");
  panel.className = "drop-panel";
  var html = '<a class="drop-all" href="' + base + 'districts/">সব জেলা দেখুন →</a>';
  DIVISIONS.forEach(function (div) {
    html += '<div class="drop-div"><a class="drop-div-link" href="' + base + 'districts/" aria-haspopup="true" aria-expanded="false">' +
      div[0] + ' বিভাগ <span class="drop-arrow" aria-hidden="true">›</span></a><div class="drop-sub">';
    div[1].forEach(function (d) {
      html += '<a href="' + base + "districts/" + d[1] + '">' + d[0] + "</a>";
    });
    html += "</div></div>";
  });
  panel.innerHTML = html;
  wrap.appendChild(panel);

  var mobile = function () { return window.matchMedia("(max-width:820px)").matches; };
  function setExpanded(open) { toggle.setAttribute("aria-expanded", open); }

  wrap.addEventListener("mouseenter", function () { wrap.classList.remove("closed"); setExpanded(true); });
  wrap.addEventListener("mouseleave", function () { wrap.classList.remove("closed", "open"); setExpanded(false); });
  wrap.addEventListener("focusin", function () { wrap.classList.remove("closed"); setExpanded(true); });
  wrap.addEventListener("focusout", function (e) {
    if (!wrap.contains(e.relatedTarget)) { wrap.classList.remove("open"); setExpanded(false); }
  });
  wrap.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      wrap.classList.add("closed");
      wrap.classList.remove("open");
      setExpanded(false);
      toggle.focus();
    }
  });

  // মোবাইল/টাচে প্রথম ট্যাপে ড্রপডাউন খুলবে, প্যানেলের "সব জেলা" লিংকে সব জেলা পেজ
  toggle.addEventListener("click", function (e) {
    if (mobile() || window.matchMedia("(hover:none)").matches) {
      e.preventDefault();
      var open = wrap.classList.toggle("open");
      wrap.classList.remove("closed");
      setExpanded(open);
    }
  });
  // মোবাইলে বিভাগে ট্যাপ করলে সেই বিভাগের জেলাগুলো খুলবে (অ্যাকর্ডিয়ন)
  panel.addEventListener("click", function (e) {
    var link = e.target.closest(".drop-div-link");
    if (link && mobile()) {
      e.preventDefault();
      var div = link.parentElement;
      var wasOpen = div.classList.contains("open");
      panel.querySelectorAll(".drop-div.open").forEach(function (d) {
        d.classList.remove("open");
        d.querySelector(".drop-div-link").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        div.classList.add("open");
        link.setAttribute("aria-expanded", "true");
      }
    }
    // জেলার লিংকে ক্লিক হলে মোবাইল মেনু বন্ধ
    if (e.target.closest("a") && !link && nav) nav.classList.remove("open");
  });
})();
