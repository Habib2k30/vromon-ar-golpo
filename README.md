# ভ্রমণ আর গল্প — নতুন ওয়েবসাইট

বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড ওয়েবসাইট। HTML, CSS ও JavaScript দিয়ে তৈরি, GitHub Pages-এ হোস্ট করার জন্য।
মালিক: আহসান হাবিব ইমন (Habib - The Bangladeshi Traveler)। বর্তমান ব্লগ: https://vromonrgolpo.blogspot.com

## ফাইল
- `index.html` — হোমপেজ
- `hotels.html` — হোটেল ও রিসোর্ট পেজ (তালিকা `js/hotels-data.js`, তৈরি `tools/build_hotels.py` দিয়ে)
- `districts/` — ৬৪ জেলার গাইড পেজ + তালিকার পেজ (`districts/index.html`)
- `tools/build_districts.py` — ড্রাফট থেকে জেলা পেজ আবার বানানোর স্ক্রিপ্ট
- `css/style.css` — সব ডিজাইন
- `js/main.js` — জেলা তালিকা, সার্চ, ফিল্টার ও বাজেট ক্যালকুলেটর
- `preview.html` — এক ফাইলে পুরো হোমপেজ (শুধু দেখার জন্য)

## GitHub Pages-এ প্রকাশ
1. GitHub-এ নতুন repository বানান (যেমন `vromon-ar-golpo`)।
2. `index.html`, `css/`, `js/` ও `districts/` ফোল্ডার আপলোড করুন।
3. Repository Settings → Pages → Branch: `main`, Folder: `/ (root)` → Save।
4. কিছুক্ষণ পর সাইট লাইভ হবে: `https://<username>.github.io/vromon-ar-golpo/`
5. পরে নিজের ডোমেইন কিনলে Settings → Pages → Custom domain-এ যোগ করা যাবে।

## অ্যাডমিন ড্যাশবোর্ড (লগইন করে পোস্ট করা)
সাইট লাইভ হলে `আপনার-সাইট/admin/` ঠিকানায় গিয়ে GitHub অ্যাকাউন্ট দিয়ে লগইন করে
পোস্ট করা যাবে। ক্যাটাগরি বেছে দিলে পোস্ট নিজে নিজে সেই ক্যাটাগরির পেজে বসে যাবে
(`posts/category-*.html`), আর GitHub Actions সাইট আবার বানিয়ে প্রকাশ করবে।
মোবাইল ও PC দুটো থেকেই ড্যাশবোর্ড চলবে।

সেটআপ (একবারই):
1. GitHub-এ repository বানিয়ে পুরো ফোল্ডার আপলোড করুন।
2. `admin/config.yml`-এ `repo: YOUR-GITHUB-USERNAME/vromon-ar-golpo`-তে নিজের
   username ও repo-র নাম বসান।
3. Repository Settings → Pages → Source: **GitHub Actions** বেছে নিন।
4. `https://<username>.github.io/<repo>/admin/` খুলে GitHub দিয়ে লগইন করুন।

## কপিরাইট
সাইট কপিরাইট-নিরাপদ রাখার নিয়ম ও যাচাইয়ের অবস্থা: `COPYRIGHT.md` দেখুন।

## পরের ধাপ
- কক্সবাজার, যশোর, বাগেরহাট, সিলেট, মৌলভীবাজার, সুনামগঞ্জ, পঞ্চগড় — পূর্ণাঙ্গ গাইড পেজ (এখন সংক্ষিপ্ত পেজ আছে)
- পিরোজপুর ও শেরপুরের যাচাই করা ছবি যোগ করা
- বাকি জেলাগুলোর হোটেল তালিকায় যোগ করা (এখন ৩৬ জেলা)
- ট্রিপ প্ল্যানার, ট্রেনের তথ্য, ভ্রমণ ম্যাপ
- About / Contact / Privacy / Terms পেজ
