#!/usr/bin/env python3
# English version: বাংলা সাইটের প্রতিটি পেজের হুবহু একই কাঠামো/feature
# /en/-এর নিচে তৈরি হয় — একই CSS/JS/ছবি/কার্ড/টুল, শুধু লেখা English।
# নেভিগেশন/শিরোনাম/সাধারণ লেখা নিচের অভিধানে স্থির English হয়; বাকি
# বাংলা লেখা js/en-auto.js + js/lang.js দিয়ে Google Translate-এ English
# দেখায় (কুকি শুধু /en/ পথে, বাংলা সাইট বাংলা-ই থাকে)।
import pathlib, posixpath, re, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://vromonargolpo.com"
BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")

DISTRICTS = {
    "ঢাকা": "Dhaka", "গাজীপুর": "Gazipur", "নারায়ণগঞ্জ": "Narayanganj",
    "টাঙ্গাইল": "Tangail", "কিশোরগঞ্জ": "Kishoreganj", "মানিকগঞ্জ": "Manikganj",
    "মুন্সীগঞ্জ": "Munshiganj", "নরসিংদী": "Narsingdi", "ফরিদপুর": "Faridpur",
    "গোপালগঞ্জ": "Gopalganj", "মাদারীপুর": "Madaripur", "রাজবাড়ী": "Rajbari",
    "শরীয়তপুর": "Shariatpur", "চট্টগ্রাম": "Chattogram", "কক্সবাজার": "Cox's Bazar",
    "বান্দরবান": "Bandarban", "রাঙ্গামাটি": "Rangamati", "খাগড়াছড়ি": "Khagrachhari",
    "কুমিল্লা": "Cumilla", "চাঁদপুর": "Chandpur", "ব্রাহ্মণবাড়িয়া": "Brahmanbaria",
    "ফেনী": "Feni", "নোয়াখালী": "Noakhali", "লক্ষ্মীপুর": "Lakshmipur",
    "খুলনা": "Khulna", "যশোর": "Jashore", "কুষ্টিয়া": "Kushtia",
    "সাতক্ষীরা": "Satkhira", "বাগেরহাট": "Bagerhat", "ঝিনাইদহ": "Jhenaidah",
    "মাগুরা": "Magura", "নড়াইল": "Narail", "চুয়াডাঙ্গা": "Chuadanga",
    "মেহেরপুর": "Meherpur", "রাজশাহী": "Rajshahi", "বগুড়া": "Bogura",
    "পাবনা": "Pabna", "সিরাজগঞ্জ": "Sirajganj", "নওগাঁ": "Naogaon",
    "নাটোর": "Natore", "চাঁপাইনবাবগঞ্জ": "Chapainawabganj", "জয়পুরহাট": "Joypurhat",
    "বরিশাল": "Barishal", "পটুয়াখালী": "Patuakhali", "ভোলা": "Bhola",
    "বরগুনা": "Barguna", "পিরোজপুর": "Pirojpur", "ঝালকাঠি": "Jhalokathi",
    "সিলেট": "Sylhet", "মৌলভীবাজার": "Moulvibazar", "হবিগঞ্জ": "Habiganj",
    "সুনামগঞ্জ": "Sunamganj", "রংপুর": "Rangpur", "দিনাজপুর": "Dinajpur",
    "কুড়িগ্রাম": "Kurigram", "গাইবান্ধা": "Gaibandha", "লালমনিরহাট": "Lalmonirhat",
    "নীলফামারী": "Nilphamari", "পঞ্চগড়": "Panchagarh", "ঠাকুরগাঁও": "Thakurgaon",
    "ময়মনসিংহ": "Mymensingh", "জামালপুর": "Jamalpur", "নেত্রকোণা": "Netrokona",
    "নেত্রকোনা": "Netrokona",
    "শেরপুর": "Sherpur",
}
# অডিট ২০২৬-১২-২৫: EN trust পেজ (about/privacy/terms/credits) স্থির
# English — আগে body বাংলা ছিল, Google Translate ব্যর্থ হলে নীতি পড়াই
# যেত না। অনুবাদ হুবহু বাংলা মূলের; নতুন দাবি যোগ করা হয়নি।
TRUST_EN_ARTICLES = {
    "about.html": """
<div class="about-intro-card"><figure class="about-photo-card"><span class="about-photo-frame"><img src="images/md-ahosan-habib-emon.jpg" alt="Md Ahosan Habib Emon" width="662" height="882" decoding="async"></span><figcaption><strong class="sr-only">Md Ahosan Habib Emon</strong><img class="about-signature" src="images/md-ahosan-habib-emon-signature.png" alt="" aria-hidden="true" width="720" height="369" decoding="async" loading="lazy"><span class="about-role-item"><span class="about-role-title">Founder</span><span class="about-role-org">Vromon Ar Golpo</span></span><span class="about-role-item"><span class="about-role-title">Founder</span><span class="about-role-org">ImagineX Creations</span></span><span class="about-role-item"><span class="about-role-title">Co-founder</span><span class="about-role-org">ThreeSell Digital</span></span></figcaption></figure><div class="about-intro-text"><p class="about-intro-eyebrow">About the writer</p><p>Assalamu alaikum. I am <strong>Md Ahosan Habib Emon</strong> — I travel because I love it, and I write about it. Travelling since 2012, I have visited all <strong>64 districts of Bangladesh</strong>, and also <strong>India</strong>. Vromon Ar Golpo grew from that love.</p><p>By profession I am an <strong>engineer</strong>. Work has taken me to many parts of the country. Deep in Bandarban, I worked on the <strong>Bangladesh–Myanmar border road</strong> with the Bangladesh Army’s <strong>34 Engineer Construction Brigade (34 ECB)</strong>. Work also took me, with the Army and BGB, to places where entry is restricted for the general public. Along those work journeys I saw many places, people and stories of this country — and now I arrange them in simple language for everyone.</p><p>Every district of Bangladesh has its own story — somewhere a riverside market, somewhere hill clouds, somewhere a centuries-old mosque or temple. On this website I arrange those stories in simple language: where to go, how to get there, where to stay, what to eat and how much it may cost — so that planning a trip is no trouble for anyone.</p><p class="about-intro-sign">Travel • Write stories • Make memories</p></div></div>
<h2>What you will find on this website</h2>
<ul>
<li><strong>Travel guides to 64 districts</strong> — with places to visit, transport, stay, food and cost estimates.</li>
<li><strong>Travel posts</strong> — district guides, hotels &amp; resorts and travel tips, arranged by category.</li>
<li><strong>Hotel &amp; resort lists</strong> — by district, with approximate rates and phone numbers.</li>
<li><strong>Travel budget calculator</strong> — to get an idea of the cost before you set out.</li>
</ul>
<h2>Join Us</h2>
<p>Join us to get new guides and travel stories first —</p>
<p>Our Facebook Official Page — <a href="https://www.facebook.com/Vromonargolpo" target="_blank" rel="noopener"><u><b>Vromon Ar Golpo</b></u></a></p>
<p>Our Facebook Group — <a href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener"><u><b>Vromon Ar Golpo</b></u></a></p>
<p>Our YouTube Channel — <a href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener"><u><b>Habib - The Bangladeshi Traveler</b></u></a></p>
<p>Our TikTok — <a href="https://www.tiktok.com/@bangladeshitravelerhabib" target="_blank" rel="noopener"><u><b>@bangladeshitravelerhabib</b></u></a></p>
<p><em>Note: costs, routes and fares on this website can change over time. The figures given are only a rough idea — please verify the latest information before travelling.</em></p>
""",
    "privacy-policy.html": """
<p><em>Last updated: 26 December 2026</em></p>
<p>Welcome to the Vromon Ar Golpo website. This page explains in simple language what kinds of information about you may be collected while you use this website, and how it is used.</p>
<h2>Information we take directly</h2>
<p>No account is needed to read the website. If you send information yourself through the "Send to Us" form, we receive that writing and the name you give. You may also sign in with Google if you wish (details below) — even if you do not, everything on the website can be used just as before.</p>
<h2>Sign-in — Google and email (Firebase)</h2>
<p>There may be a facility to sign in with a Google account from the "My Profile" page. This login happens through Google's Firebase Authentication service — we never see or store your Google password; it stays with Google. When you sign in, we receive only your name, email address and profile photo. So that your trip plan (the list of places arranged from the map) stays the same on every phone and computer, it is saved with your account in Google's Firebase Firestore database. This information is not used for advertising or any other purpose, and is not sold to anyone. Signing out removes the login from this browser; if you want your account's saved information deleted, let us know in our Facebook group and we will delete it. If you do not log in, your trip plan is saved only in your own browser (localStorage). The list of recently seen posts (post names and viewing times) is also saved in your browser for your convenience, and syncs to your account when you are logged in; you can delete this history at any time from the profile page.</p>
<p>You may also open an account with email and password — then your name and email are saved; we do not see the password, it stays protected with Firebase. If you forget your password, a link to change it is sent to your email. There is no login facility by phone number or OTP.</p>
<h2>Contact form and email</h2>
<p>If you give your name, email and message in the contact page form, it arrives by email at <a href="mailto:info@vromonargolpo.com">info@vromonargolpo.com</a>. The form-to-email service FormSubmit is used to send the form; under their rules, a sent message may stay with them for up to 30 days. Your name and email are used only for the reply and are never published on the website. You can also email <a href="mailto:info@vromonargolpo.com">info@vromonargolpo.com</a> directly.</p>
<h2>Cookies and third-party services</h2>
<p>Third-party services may use cookies to run the website well, understand readership and show advertising. Cookies are small files stored in your browser that help remember your preferences and build statistics.</p>
<h2>Google AdSense and advertising cookies</h2>
<p>Advertising may be shown on this website through Google AdSense. Google and its advertising partners may use various cookies, including DART/DoubleClick cookies, to show relevant advertising based on your previous visits. If you wish, you can turn off cookies in your browser settings, or turn off personalised advertising from Google Ads Settings (<a href="https://myadcenter.google.com/" target="_blank" rel="noopener">My Ad Center</a>). If cookies are turned off, some website facilities may not work properly.</p>
<h2>Google Analytics</h2>
<p>Google Analytics 4 (GA4) is used on this website to understand which pages readers read most. GA4 places cookies (such as _ga) in your browser and collects overall statistics — which pages were viewed, how long was spent, what kind of device and browser was used, and from which area the visit came — from which no individual can be personally identified. When you first come to the website, permission to use cookies is asked — Google Analytics only starts if you choose "Accept all"; if you choose "Essential only", Analytics does not start. Your choice is remembered in this browser for 180 days, and you can change it at any time from the cookie settings link at the bottom of the page. If you wish, you can turn off or delete cookies in your browser settings; reading the website will not be a problem.</p>
<h2>Meta Pixel (Facebook)</h2><p>Meta Pixel is used on this website to understand readers arriving from Facebook and how advertising performs, and it may place Facebook cookies (such as _fbp). Meta Pixel starts when the page loads, regardless of your cookie banner choice. You can turn off or delete cookies in your browser settings if you wish.</p>
<h2>Font and photo sources (Google Fonts and Wikimedia Commons)</h2>
<p>The website's Bangla font loads from Google Fonts — when the font loads, your browser sends a request to Google's server, where your IP address may reach Google; Google Fonts' own privacy policy applies. Many photos on the site are copyright-free / freely licensed photos from Wikimedia Commons — when a photo loads, the browser sends a request to Wikimedia's server. Each photo's author and licence are given inside the post and on the <a href="credits">credits page</a>.</p>
<h2>Links to outside websites</h2>
<p>Our pages may contain links to Facebook, YouTube, TikTok and other websites. Those websites' privacy policies are their own; if you go there, please read their policies.</p>
<h2>Account, ratings, comments and card history</h2><p>When you log in, your travel grade, visited places/districts, quiz scores, card history, preferences and plans may be saved to your account (Firebase Firestore) so they are available on other phones/computers. A star rating is saved with your account; a comment you write with it may be checked/moderated before publication. Your name or email is not normally shown with a published comment. Like/dislike can be given without an account — a marker is kept in your browser to prevent repeat voting from the same device.</p><h2>Leaderboards and public profile</h2><p>If you take part in quiz, travel-grade or district-rank leaderboards, other people may see your chosen name, profile photo, grade/points and score; your email is not shown. Where an opt-in switch exists, your name does not go on the board unless you turn it on.</p><h2>Group chat, friend location and notifications</h2><p>What you write in a group trip/chat can be seen by that group's invited members. Live location sharing with a friend happens only with your permission and only with invited friends; turning permission off stops sharing. If you allow location in weather/nearby tools, your position is used to show information for that moment. Push notifications are sent only if you allow them, and can be turned off any time in browser/phone settings.</p><h2>Deleting your information</h2><p>To delete information saved to your account, tell us via the contact page or info@vromonargolpo.com. Information saved in your browser goes away when you clear the browser's site data.</p><h2>Children's privacy</h2>
<p>This website is not made for children, and we do not knowingly collect personal information from anyone under 13 years of age.</p>
<h2>Phone numbers and contact information given on the site</h2>
<p>Most of the phone numbers and other contact information given on this website are collected from online, and most are taken from trusted sources. Even so, in many cases information may be wrong, or a number may change. So please verify yourself before using any number or contact information.</p>
<h2>Contact</h2>
<p>If you have any question about this policy, you can let us know in our Facebook group — <a href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener"><u><b>Vromon Ar Golpo</b></u></a>.</p>
<h2>Changes to the policy</h2>
<p>This privacy policy may be updated if needed. If it changes, it will be announced on this page with a new date. Continuing to use the website will be taken as consent to the updated policy.</p>
""",
    "terms.html": """
<p><em>Last updated: 26 December 2026</em></p>
<p>By using the Vromon Ar Golpo website, you will be taken to agree to follow the terms below. If you object to any term, please do not use the website.</p>
<h2>Use of the website</h2>
<p>The guides, posts and information on this website are only for personal travel planning. No part of the website may be misused, damaged, or used to obstruct others' work.</p>
<h2>Rights over writing and photos</h2>
<p>© Vromon Ar Golpo. All rights reserved. Using any writing from this website without permission is unlawful.</p>
<p>The writing on this website is Vromon Ar Golpo's own. Some photos are taken from Wikimedia Commons, beside which the photo owner's and licence information is given — if you want to use those photos, you must follow the relevant licence terms.</p>
<h2>Accuracy of information</h2>
<p>We give information verified as much as possible, yet costs, routes, fares, timetables and other information can change over time. The figures given are only a rough idea — please verify the latest information at your own responsibility before travelling. The website authority is not responsible for any loss caused by old or wrong information.</p>
<p>Phone numbers and contact information: most of the phone numbers and other contact information given on this website are collected from online, and most are taken from trusted sources. Even so, in many cases information may be wrong, or a number may change. So please verify yourself before using any number or contact information.</p>
<h2>Hotel and resort information</h2>
<p>Hotel and resort names, approximate rates and phone numbers are given for information only. Rates and room availability can change — before booking, always verify the rate, facilities and availability by phone. We do not take any booking and do not guarantee any booking; transactions with a hotel are entirely between you and the hotel. Be careful before sending advance money.</p>
<h2>Outside links</h2>
<p>The website may contain links to other websites. We are not responsible for those websites' content and services.</p>
<h2>Limitation of liability</h2>
<p>Responsibility for any decision taken using this website's information is entirely the user's. Vromon Ar Golpo will not be responsible for direct or indirect loss caused by wrong or incomplete information, or by the website being temporarily closed.</p>
<h2>Comments, stories, photos and information you submit</h2><p>By sending a comment, story, photo or other information you confirm it is your own or you have the right to publish it, and that it contains no one else's personal information, false claims, or abusive/hateful or unlawful content. You allow us to publish, edit (spelling/length) and use the submitted writing/photo to promote the site; ownership remains yours. We may check, hide or delete any comment/information.</p><h2>Prohibited behaviour and accounts</h2><p>Fake accounts, using another person's name/photo, spam, fake ratings/scores, attempts to break site security, excessive automated requests and misuse of location/chat facilities are prohibited. Breaking the rules may lead to an account or facility being suspended temporarily or permanently. To delete your account, tell us via the contact page.</p><h2>Location sharing and group chat</h2><p>Share live location only willingly with invited friends; do not spread another person's location without their permission. Be careful before giving personal information (phone, address, passwords, money details) in group chat.</p><h2>Changes to the terms</h2>
<p>These terms may be updated if needed. Changes will be announced on this page.</p>
""",
    "credits.html": """
<p>All the writing on this website is our own. But for maps, photos, fonts and some technology, we have used open-source material published under free licences. To thank those whose work this site stands on, this page gives each source's name, use, licence and original link.</p>
<h2>Maps and district boundaries</h2>
<p><a href="https://www.geoboundaries.org" target="_blank" rel="noopener">geoBoundaries</a> — the boundaries of Bangladesh's 64 districts (ADM2) in the site's maps (homepage, map page, food map) are taken from geoBoundaries' free data, in simplified form. Original source: Bangladesh Bureau of Statistics (BBS) / OCHA ROAP. Licence: <a href="https://creativecommons.org/licenses/by/3.0/igo/" target="_blank" rel="noopener">CC BY 3.0 IGO</a>.</p>
<p><a href="https://www.naturalearthdata.com" target="_blank" rel="noopener">Natural Earth</a> — Natural Earth's map data helped verify the shape of Bangladesh's country boundary. Licence: public domain (free for everyone).</p>
<p>The map is drawn with our own SVG — no outside map library is used in it. The "View on Google Maps" links given to see hotel locations only take you to Google Maps' search page; the maps and information there are Google's own.</p>
<h2>Photos</h2>
<p><a href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a> — most photos in district guides, places to visit and other posts are taken from Wikimedia Commons. Inside posts, an attempt is made to give the photographer/creator's name and a link to the original photo page below the photo; where a licence's specific version could not be confirmed, you are asked to verify from the source page link. Credit is not shown on small card photos (thumbnails) — opening the post shows the credit. The photos' rights belong to their respective creators; they are used here following the licence terms.</p>
<p>The sources of each of the 6 rotating photos at the top (hero) of the homepage and the hero photos of the 8 division pages are given below. Only the place name is shown over a hero photo; full credit is on this page. All photos are taken from Wikimedia Commons; clicking the "Source &amp; licence" link shows licence details on the original photo page. The faint photo used behind the header and footer is also the first photo in this list (Cox's Bazar sea beach).</p>
<table>
<tr><th>Place</th><th>Photographer</th><th>Licence</th><th>Source</th></tr>
<tr><td>Cox's Bazar sea beach (Chattogram Division)</td><td>Md Faysal Ahmed</td><td>CC0</td><td><a href="https://commons.wikimedia.org/wiki/File:Cox%27s_Bazar_beach_(3991311).jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Sreemangal tea garden (Sylhet Division)</td><td>Kritzolina</td><td>CC BY-SA 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Tea_gardens_in_Sreemangal_11.jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Sundarbans (Khulna Division)</td><td>Kingshuk Mondal</td><td>CC BY 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Sundarban_Landscape_during_monsoon_17.jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Nilgiri, Bandarban</td><td>Mohin Riyad</td><td>CC BY-SA 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Nilgiri_Hill_Resort,_Nilgiri,_Bandarban_(9812).jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Jaflong, Sylhet</td><td>Abdul Momin</td><td>CC BY-SA 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Jaflong_Sylhet.jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Sunset at Kuakata</td><td>S.H. Tanim</td><td>CC BY 2.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Sunset!_Their_best_moment_together.jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Ahsan Manzil, Dhaka (Dhaka Division)</td><td>Mahbub Hossain Shaheed</td><td>CC BY-SA 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Ahsan_Manzil-Front_View.jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Puthia Shiva Temple, Rajshahi (Rajshahi Division)</td><td>Tanweer Morshed</td><td>CC BY-SA 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Shiva_temple_at_Puthia,_Rajshahi.JPG" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Sunset on the Sandhya River, Barishal (Barishal Division)</td><td>Nazmulhuqrussell</td><td>CC BY-SA 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:%E0%A6%B8%E0%A6%A8%E0%A7%8D%E0%A6%A7%E0%A7%8F%E0%A6%BE_%E0%A6%A8%E0%A6%A6%E0%A7%80%E0%A6%A4%E0%A7%87_%E0%A6%B8%E0%A7%82%E0%A6%B0%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B8%E0%A7%8D%E0%A4%A4.JPG" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Tajhat Zamindar Bari, Rangpur (Rangpur Division)</td><td>Davidbstanley</td><td>CC BY-SA 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Tajhat_Jamidar_Palace.jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
<tr><td>Shoshi Lodge, Mymensingh (Mymensingh Division)</td><td>Farruk Ahmed Bhuiyan</td><td>CC BY-SA 4.0</td><td><a href="https://commons.wikimedia.org/wiki/File:Shoshi_Lodge_(%E0%A6%B6%E0%A6%B6%E0%A7%80_%E0%A6%B2%E0%A6%9C).jpg" target="_blank" rel="noopener">Source &amp; licence</a></td></tr>
</table>
<h2>Fonts</h2>
<p><a href="https://fonts.google.com/specimen/Hind+Siliguri" target="_blank" rel="noopener">Hind Siliguri</a> — the site's main Bangla font. Licence: SIL Open Font License (OFL) 1.1.</p>
<p><a href="https://fonts.google.com/specimen/Noto+Serif+Bengali" target="_blank" rel="noopener">Noto Serif Bengali</a> — the Bangla font for headings. Licence: SIL Open Font License (OFL) 1.1.</p>
<p><a href="https://fonts.google.com/specimen/Noto+Sans+Bengali" target="_blank" rel="noopener">Noto Sans Bengali</a> — alternative font for Bangla writing (if Hind Siliguri is unavailable). Licence: SIL Open Font License (OFL) 1.1.</p>
<p><a href="https://fonts.google.com/specimen/Galada" target="_blank" rel="noopener">Galada</a> — a handwriting-style Bangla font, used in the public holidays page calendar/notes. Licence: SIL Open Font License (OFL) 1.1.</p>
<p>The fonts load from Google Fonts.</p>
<h2>Technology</h2>
<p>The website is made with ordinary HTML, CSS and JavaScript and is hosted on <a href="https://pages.github.com" target="_blank" rel="noopener">GitHub Pages</a>.</p>
<h2>Information sources</h2>
<p>Bangladesh Railway — train names, routes, times and fares on the <a href="train">train information page</a> are arranged after verifying from Bangladesh Railway's published timetable and official information (factual data). Times and fares can change — verify on the official <a href="https://eticket.railway.gov.bd" target="_blank" rel="noopener">e-ticket site</a> before buying a ticket.</p>
<p>Hotel and resort information — names, addresses, phone numbers and approximate rates are factual data collected after verifying from hotels' official websites/Facebook pages, Bangladesh Parjatan Corporation, district administrations and established lists. Verify by phone before booking or giving advance money.</p>
<p id="holiday-sources">Public holiday list — the 2026 and 2027 holiday dates on the <a href="public-holidays">public holidays page</a> are arranged after verifying from the sources below. 🌙-marked holiday dates depend on moon sighting — dates can change by government announcement. Where an institution's holidays run under its own law, its own rules may apply. Verify the latest government announcement before travel or ticket booking. Sources: 2026 — Ministry of Public Administration gazette no. 05.00.0000.000.175.08.0008.25-17 (9 November 2025); Bangladesh Bank's holiday circular (<a href="https://www.bb.org.bd/mediaroom/circulars/dos/nov162025dosl20e.pdf" target="_blank" rel="noopener">PDF</a>) based on that gazette; 2027 — Ministry of Public Administration gazette (5 November 2026), verified against lists in national media including Prothom Alo. Optional holidays are not in this list. If two holidays fall on the same day, both are counted in the gazette's total; the date is marked once in the calendar.</p>
<p>If you spot a mistake in any source's credit or licence information, please let us know from our <a href="contact">contact page</a> — it will be corrected.</p>
<p><em>Note: third-party names and links mentioned on this page are only to give credit; we have no commercial relationship with them.</em></p>
""",
    "editorial-policy.html": """
<p><em>Last updated: 26 December 2026</em></p>
<p>Vromon Ar Golpo is written by <strong>Md Ahosan Habib Emon</strong>. This page explains in simple language how we verify information, how we give costs and fares, how photo credits are kept, and how mistakes are corrected.</p>
<h2>Verifying information</h2>
<p>Before a guide is published, important facts are checked against more than one source where possible. Where sources disagree — for example a place's size, founding year or a count — we do not present one figure as certain; we use wording such as "about", "it is said" or "according to several sources". Folklore is written as folklore, not as proven history.</p>
<p>For places that are closed or under a restriction, the warning is stated clearly and readers are advised not to book or pay in advance. As the situation can change, readers are asked to check the latest notice from the district administration or the responsible authority before travelling.</p>
<h2>Costs, fares and timetables</h2>
<p>Costs, routes, fares and timetables can change over time. Figures in our guides are therefore only a rough idea, given as approximate ranges, not as a promise of a specific price. Where no reliable figure was found, we say so and ask readers to verify, rather than inventing a number. Please check the latest information at the counter, with the hotel, or from an official source before travelling.</p>
<h2>Hotels and phone numbers</h2>
<p>Hotel and resort names, addresses, approximate rates and phone numbers are given for information only; we do not take any booking and do not guarantee any booking. Numbers can change or be wrong, so before sending advance money, verify yourself that it is the hotel's official number. A separate guide on this site explains how to avoid fake pages and advance-money fraud.</p>
<h2>Photos and credits</h2>
<p>The writing on this site is our own. Many photos are freely licensed photos from Wikimedia Commons; inside a post we try to give the photographer's name, the licence and a link to the original photo below the photo. Where a post has no cover of its own and a district photo is borrowed for its card, that photo's credit is also shown on the post page. Credit is not shown on small card photos (thumbnails) — opening the post shows the credit. Sources for maps and other free material are given on the <a href="credits">Open Source &amp; Credits</a> page. If you have an objection about any photo's credit or licence, please let us know and it will be checked and corrected.</p>
<h2>Corrections</h2>
<p>If any information seems wrong or has changed, let us know via the <a href="contact">contact page</a> or at <a href="mailto:info@vromonargolpo.com">info@vromonargolpo.com</a>. After verification, the writing is updated. Information sent by readers is not published directly without verification.</p>
<h2>Advertising and independence</h2>
<p>Advertising may be shown on this site, but which places or hotels appear in a guide is not decided by advertising. If any writing is sponsored, that will be stated clearly inside the writing itself.</p>
<p>To know more about us, read the <a href="about">About Us</a> page.</p>
""",
}

PHRASES = {
    # ব্র্যান্ড / সাধারণ
    "ভ্রমণ আর গল্প — বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড": "Vromon Ar Golpo — Travel Guides to All 64 Districts of Bangladesh",
    "বাংলাদেশের ৬৪ জেলার দর্শনীয় স্থান, হোটেল ও খরচ | ভ্রমণ আর গল্প": "Bangladesh Tourist Places: All 64 Districts, Hotels & Costs",
    "ভ্রমণ আর গল্প": "Vromon Ar Golpo",
    "মোঃ আহসান হাবিব ইমন": "Md Ahosan Habib Emon",
    "ভ্রমণ করি • গল্প লিখি • স্মৃতি গড়ি": "Travel • Write the story • Keep the memory",
    "মূল লেখায় যান": "Skip to content",
    "বাংলাদেশ": "Bangladesh",
    "হোম": "Home", "সমগ্র বাংলাদেশ": "All Bangladesh", "বিশ্বভ্রমণ": "World Travel",
    "ভ্রমণ পোস্ট": "Travel Posts", "হোটেল": "Hotels", "আমার প্রোফাইল": "My Profile",
    "যোগাযোগ": "Contact",
    # যোগাযোগ পেজের ইমেইল সেকশন (info@vromonargolpo.com, 2026-12-22)
    "ভ্রমণ আর গল্পের সাথে যোগাযোগের সবচেয়ে সহজ উপায় ইমেইল ও আমাদের সামাজিক মাধ্যমগুলো।": "The easiest way to contact Vromon Ar Golpo is by email and our social media.",
    "আমাদের ইমেইল —": "Our email —",
    "। প্রশ্ন, পরামর্শ, তথ্য সংশোধনের অনুরোধ কিংবা ব্যবসায়িক যোগাযোগের জন্য সরাসরি ইমেইল পাঠাতে পারেন। উত্তর পেতে কিছুটা সময় লাগতে পারে।": ". For questions, suggestions, correction requests or business enquiries, email us directly. A reply may take some time.",
    "ইমেইল": "Email", "জেলা গাইড": "District Guide", "বিভাগ গাইড": "Division Guides", "জেলা": "District",
    "বিভাগ": "Division", "প্রোফাইল": "Profile", "মানচিত্র": "Map",
    "খুঁজুন": "Search", "সাইটে খুঁজুন": "Search the site", "🔍 সার্চ": "🔍 Search",
    "পড়ুন →": "Read →", "পড়ুন": "Read", "বিস্তারিত পড়ুন →": "Read details →",
    "সব পোস্ট →": "All posts →", "সব পোস্ট পড়ুন →": "Read all posts →",
    "⭐ পাঠকের রেটিং": "⭐ Reader rating",
    "এই পোস্টটি কেমন লাগল?": "How did you like this post?",
    "গড় রেটিং লোড হচ্ছে…": "Loading average rating…",
    "লগইন যাচাই হচ্ছে…": "Checking sign-in…",
    "এই পোস্টে রেটিং দিন": "Rate this post",
    "G  Google দিয়ে লগইন করুন": "G  Sign in with Google",
    "ইমেইল দিয়ে লগইন": "Sign in with email",
    "আমার রেটিং সরান": "Remove my rating",
    "সব জেলা দেখুন →": "See all districts →", "সব জনপ্রিয় গাইড →": "All popular guides →",
    "সব ছুটি দেখুন →": "See all holidays →", "সব একসাথে দেখুন →": "See everything together →",
    "আমাদের সম্পর্কে": "About Us", "গোপনীয়তা নীতি": "Privacy Policy",
    "সম্পাদকীয় নীতি": "Editorial Policy",
    "শর্তাবলী": "Terms", "শর্তাবলি": "Terms", "কুকি সেটিংস": "Cookie settings",
    "ওপেন সোর্স ও কৃতজ্ঞতা": "Open Source & Credits",
    "ঘুরে দেখুন": "Explore", "ভ্রমণ টুলস": "Travel Tools",
    # মেনু / টুল
    "এক্সপ্লোর — সব একসাথে": "Explore — everything together",
    "জায়গা, গাইড, হোটেল, খাবার ও ট্রেন": "Places, guides, hotels, food & trains",
    "🧭 এক্সপ্লোর": "🧭 Explore",
    "বিখ্যাত দর্শনীয় স্থান": "Famous Places to Visit",
    "⭐ বিখ্যাত দর্শনীয় স্থান": "⭐ Famous Places to Visit",
    "বাংলাদেশের সেরা জায়গাগুলো": "The best places in Bangladesh",
    "সেরা দর্শনীয় জায়গাগুলো": "The best sights to see",
    "বিখ্যাত স্থান": "Famous Places",
    "মানচিত্রে জেলা খুঁজুন": "Find districts on the map",
    "🗺️ মানচিত্রে জেলা খুঁজুন": "🗺️ Find districts on the map",
    "৬৪ জেলা ও দর্শনীয় স্থানের পিন": "64 districts & sight pins",
    "জেলাভিত্তিক বিখ্যাত খাবার": "Famous food by district",
    "কোন এলাকার কোন খাবার, কোথায় পাবেন": "Which food, which area, where to find it",
    "কোন এলাকার কোন খাবার": "Which food belongs to which area",
    "বিখ্যাত খাবার": "Famous Food", "🍽️ বিখ্যাত খাবার": "🍽️ Famous Food",
    "খাবারের ম্যাপ": "Food Map", "🍽️ খাবারের ম্যাপ": "🍽️ Food Map",
    "জেলাভিত্তিক বিখ্যাত খাবার ম্যাপে": "Famous district food on a map",
    "জনপ্রিয় গাইড": "Popular Guides", "🔥 জনপ্রিয় গাইড": "🔥 Popular Guides",
    "পাঠকদের সবচেয়ে পছন্দের গাইড": "Readers' favourite guides",
    "সরকারি ছুটি": "Public Holidays", "🏖️ সরকারি ছুটি": "🏖️ Public Holidays",
    "পরের ছুটি ও টানা ছুটির হিসাব": "Upcoming & long-weekend holidays",
    "আজ কোথায় যাব?": "Where shall I go today?",
    "🧭 আজ কোথায় যাব?": "🧭 Where shall I go today?",
    "🧭 আজ কোথায় যাব? →": "🧭 Where shall I go today? →",
    "বাজেট ও সময় অনুযায়ী জায়গা খুঁজুন": "Find places by budget & time",
    # প্রোফাইল ড্যাশবোর্ড
    "আপনার ভ্রমণের সারসংক্ষেপ": "Your travel summary",
    "🌱 নতুন ভ্রমণপ্রেমী": "🌱 New travel lover",
    "ঘোরা জেলার অগ্রগতি": "Districts visited progress",
    "জেলা ঘোরা ০/৬৪": "Districts visited 0/64",
    "⭐ মোট পয়েন্ট": "⭐ Total points", "🗺️ ঘোরা জেলা": "🗺️ Districts visited",
    "📍 সেভ করা জায়গা": "📍 Saved places", "🏆 কুইজের সেরা স্কোর": "🏆 Best quiz score",
    "দ্রুত লিংক": "Quick links", "🧠 কুইজ খেলুন": "🧠 Play the quiz",
    "🖼️ ফটোকার্ড বানান": "🖼️ Make a photocard", "🗺️ ট্রিপ প্ল্যান": "🗺️ Trip plan",
    "📩 তথ্য পাঠান": "📩 Send info", "✏️ এডিট করুন": "✏️ Edit",
    "সেভ করুন": "Save", "বাতিল": "Cancel",
    "🔑 পাসওয়ার্ড বদলান": "🔑 Change password",
    "ভ্রমণ কুইজ": "Travel Quiz", "🧠 ভ্রমণ কুইজ": "🧠 Travel Quiz",
    "🧠 ভ্রমণ কুইজ →": "🧠 Travel Quiz →",
    "লগইন করে খেলুন, স্কোর সেভ থাকবে": "Log in to play, your score is saved",
    "ফটোকার্ড বানান": "Make a Photocard", "🖼️ ফটোকার্ড বানান": "🖼️ Make a Photocard",
    "🖼️ ফটোকার্ড বানান →": "🖼️ Make a Photocard →",
    "নিজের ছবিতে ভ্রমণের কার্ড": "A travel card with your own photo",
    "🖼️ ভ্রমণ পোস্টার কার্ড": "🖼️ Travel Poster Card",
    "নিজের ছবি, সিনেমার পোস্টারের মতো কার্ড": "Your own photo, a card like a movie poster",
    "ভ্রমণের ছবি বসিয়ে জায়গার নাম, লোকেশন, তারিখ আর উক্তি সাজান — থিম, ফন্ট আর রঙ নিজের মতো বদলে HD PNG ডাউনলোড করে ফেসবুকে শেয়ার করুন। ছবি আপনার ফোনেই থাকবে।": "Add your travel photo, place name, location, date and a quote — change the theme, font and colours, download an HD PNG and share it on Facebook. Your photo stays on your phone.",
    "🖼️ পোস্টার কার্ড বানান →": "🖼️ Make a poster card →",
    # হোমপেজ ভ্রমণ গ্রেড সেকশন + মেনু
    "স্মার্ট ভ্রমণ টুলস": "Smart Travel Tools",
    "✨ স্মার্ট ভ্রমণ টুলস": "✨ Smart Travel Tools",
    "✨ স্মার্ট টুলস →": "✨ Smart Tools →",
    "AR পোস্টকার্ড, ভয়েস গাইড, অফলাইন ম্যাপ": "AR postcard, voice guide, offline map",
    "ক্যামেরা, ভয়েস আর অফলাইন — ভ্রমণে নতুন মজা": "Camera, voice & offline — new fun for travelling",
    "✨ স্মার্ট টুলস খুলুন →": "✨ Open Smart Tools →",
    "🤖 বাজেট প্ল্যান": "🤖 Budget Plan",
    "বাজেট বললেই দিনের প্ল্যান": "Tell your budget, get a day plan",
    "👥 ভিড় মিটার": "👥 Crowd Meter",
    "কখন গেলে কম ভিড়": "When to go for less crowd",
    "🎪 স্থানীয় ইভেন্ট": "🎪 Local Events",
    "ছুটি ও উৎসবের দিন": "Holidays & festival days",
    "🎨 ছবি ফিল্টার": "🎨 Photo Filter",
    "এক ক্লিকে ছবি সুন্দর": "Beautiful photos in one tap",
    "🧑‍🤝‍🧑 ভ্রমণ সঙ্গী": "🧑‍🤝‍🧑 Travel Companion",
    "বন্ধুর প্ল্যানের সঙ্গে মিল": "Match with a friend's plan",
    "✨ ৫৩টি স্মার্ট টুল": "✨ 53 smart tools",
    "🔍 টুল খুঁজুন": "🔍 Find a tool",
    "টুল বেছে নিন": "Pick a tool",
    "যেমন: প্যাকিং, আবহাওয়া, quiz, কার্ড…": "e.g. packing, weather, quiz, card…",
    "স্মার্ট টুল খুঁজুন": "Search smart tools",
    "⚔️ কুইজ চ্যালেঞ্জ": "⚔️ Quiz Challenge",
    "বন্ধু বনাম বন্ধু — ১০ প্রশ্ন, ২ মিনিট": "Friend vs friend — 10 questions, 2 minutes",
    "⚔️ ভ্রমণ কুইজ চ্যালেঞ্জ": "⚔️ Travel Quiz Challenge",
    "ভ্রমণ কুইজ চ্যালেঞ্জ": "Travel Quiz Challenge",
    "🧳 ভ্রমণ উইশলিস্ট": "🧳 Travel Wishlist",
    "যেখানে যেতে চান, মাস ও খরচসহ": "Where you want to go, with month & cost",
    "💬 ছবি ক্যাপশন কার্ড": "💬 Photo Caption Card",
    "ছবিতে সুন্দর ক্যাপশন ও হ্যাশট্যাগ": "Beautiful caption & hashtags on your photo",
    "🧠 জেলা কুইজ": "🧠 District Quiz",
    "ছবি দেখে জেলা চিনুন": "Guess the district from the photo",
    "ভ্রমণ উইশলিস্ট": "Travel Wishlist",
    "ছবি ক্যাপশন কার্ড": "Photo Caption Card",
    "জেলা কুইজ": "District Quiz",
    "🎒 প্যাকিং লিস্ট": "🎒 Packing List",
    "ধরন অনুযায়ী গোছানোর তালিকা": "A packing checklist by trip type",
    "✈️ আমার ট্রিপ কার্ড": "✈️ My Trip Card",
    "রুট, তারিখ ও খরচসহ শেয়ার কার্ড": "Share card with route, date & cost",
    "🎒 ভ্রমণ প্যাকিং লিস্ট": "🎒 Travel Packing List",
    "ভ্রমণ প্যাকিং লিস্ট": "Travel Packing List",
    "আমার ট্রিপ কার্ড": "My Trip Card",
    "🏆 আমার সেরা ছবি": "🏆 My Best Photo",
    "৪টি ছবি থেকে সেরা বাছুন, ভোট নিন": "Pick the best of 4 photos, get votes",
    "আমার সেরা ছবি": "My Best Photo",
    "🏆 সপ্তাহের সেরা গল্প": "🏆 Weekly Best Story",
    "🛂 জেলা পাসপোর্ট": "🛂 District Passport",
    "ঘোরা জেলার স্ট্যাম্প সংগ্রহ": "Collect stamps of visited districts",
    "জেলা পাসপোর্ট": "District Passport",
    "গল্পে ভোট নিন, সেরা কার্ড শেয়ার করুন": "Get votes on stories, share the best card",
    "সপ্তাহের সেরা গল্প": "Weekly Best Story",
    "🎬 আমার ভ্রমণ সিনেমা কার্ড": "🎬 My Travel Cinema Card",
    "ছবি দিলেই সিনেমার পোস্টারের মতো কার্ড": "Your photo as a movie-poster card",
    "আমার ভ্রমণ সিনেমা কার্ড": "My Travel Cinema Card",
    "🏅 জেলা ব্যাজ সংগ্রহ": "🏅 District Badge Collection",
    "ঘোরা জেলার ব্যাজ জমা হবে অ্যাকাউন্টে": "Badges of visited districts in your account",
    "জেলা ব্যাজ সংগ্রহ": "District Badge Collection",
    "📅 ভ্রমণ বছর ক্যালেন্ডার": "📅 Travel Year Calendar",
    "১২ মাসের ভ্রমণ এক কার্ডে": "12 months of travel on one card",
    "ভ্রমণ বছর ক্যালেন্ডার": "Travel Year Calendar",
    "💬 গ্রুপ চ্যাট": "💬 Group Chat",
    "বন্ধুদের সঙ্গে ট্রিপের কথা": "Trip talk with friends",
    "⭐ পয়েন্ট রিওয়ার্ড": "⭐ Points Reward",
    "📅 ক্যালেন্ডার শেয়ার": "📅 Calendar Share",
    "ট্রিপের তারিখ বন্ধুদের পাঠান": "Send trip dates to friends",
    "🌦️ আবহাওয়া রিপোর্ট": "🌦️ Weather Report",
    "যাওয়ার আগে জেলার খবর": "District weather before you go",
    "📍 ছবি লোকেশন ট্যাগ": "📍 Photo Location Tag",
    "ছবিতে জায়গা ও তারিখ": "Place & date on your photo",
    "🔔 বাজেট অ্যালার্ট": "🔔 Budget Alert",
    "খরচ বাড়লেই খবর": "Know when spending grows",
    "⭐ বন্ধু রিভিউ": "⭐ Friend Reviews",
    "রেটিং ও মতামত এক জায়গায়": "Ratings & opinions together",
    "প্রতিদিন পয়েন্ট জমান": "Earn points every day",
    "🗺️ রুট ম্যাপ": "🗺️ Route Map",
    "পথে কী কী জায়গা পড়বে": "Places along the way",
    "📸 ছবি অ্যালবাম": "📸 Photo Album",
    "ট্রিপের ছবি এক কার্ডে": "Trip photos on one card",
    "🗒️ ট্রিপ নোট": "🗒️ Trip Note",
    "হোটেল-বাস-চেকলিস্ট সেভ": "Save hotel, bus & checklist",
    "⚔️ বন্ধু চ্যালেঞ্জ": "⚔️ Friend Challenge",
    "কার গ্রেড বেশি?": "Whose grade is higher?",
    "✍️ ভ্রমণ গল্প": "✍️ Travel Story",
    "নিজের কথায় গল্প লিখুন": "Write your own story",
    "📍 লোকেশন শেয়ার": "📍 Location Share",
    "বন্ধুর অবস্থান ম্যাপে": "See friends on the map",
    "🇧🇩 বাংলাদেশ র‍্যাংক": "🇧🇩 Bangladesh Rank",
    "গ্রেড, পয়েন্ট ও অবস্থান": "Grade, points & position",
    "⚔️ চ্যালেঞ্জ কার্ড": "⚔️ Challenge Card",
    "বন্ধুকে কার্ড পাঠান": "Send a card to a friend",
    "🏅 ৬৪ জেলা সার্টিফিকেট": "🏅 64-District Certificate",
    "সম্মাননা কার্ড": "Honour card",
    "📅 বছর রিক্যাপ": "📅 Year Recap",
    "এক বছরের ভ্রমণ এক কার্ডে": "A year of travel on one card",
    "🖼️ ছবি থেকে পোস্টার": "🖼️ Photo to Poster",
    "নিজের ছবি, পোস্টার কার্ড": "Your photo as a poster card",
    "🌊 ভ্রমণ মুড কার্ড": "🌊 Travel Mood Card",
    "মুড অনুযায়ী জায়গা": "Places by your mood",
    "🏆 কুইজ লিগ": "🏆 Quiz League",
    "সাপ্তাহিক পোডিয়াম": "Weekly podium",
    "🗺️ আমার ম্যাপ পোস্টার": "🗺️ My Map Poster",
    "ঘোরা জেলা রঙে ভরুন": "Colour your visited districts",
    "ভ্রমণ মুড কার্ড": "Travel Mood Card",
    "ভ্রমণ কুইজ লিগ": "Travel Quiz League",
    "আমার ম্যাপ পোস্টার": "My Map Poster",
    # টুলের গ্রুপ + অ্যাকাউন্ট ম্যাপ
    "🧭 প্ল্যান, রুট ও গাইড": "🧭 Plan, Routes & Guides",
    "🌦️ আবহাওয়া, আকাশ ও নিরাপত্তা": "🌦️ Weather, Sky & Safety",
    "🏨 হোটেল ও খরচ": "🏨 Hotels & Costs",
    "📸 ছবি, কার্ড ও গল্প": "📸 Photos, Cards & Stories",
    "🏆 গ্রেড, র‍্যাংক ও খেলা": "🏆 Grade, Rank & Games",
    "👨‍👩‍👧‍👦 বন্ধুদের সঙ্গে": "👨‍👩‍👧‍👦 With Friends",
    "🔐 অ্যাকাউন্টে কী থাকে?": "🔐 What stays in my account?",
    "🔐 আমার অ্যাকাউন্টে কী কী থাকে?": "🔐 What stays in my account?",
    "🔐 আমার অ্যাকাউন্টে যা যা যুক্ত আছে": "🔐 Everything linked to my account",
    "🔐 লগইন থাকলে অ্যাকাউন্টে সেভ": "🔐 Saved to your account when logged in",
    "🔐 অ্যাকাউন্টে সেভ": "🔐 Saved to your account",
    "👤 লগইন লাগবেই": "👤 Login required",
    "🌐 সবাই যা দেখতে পায়": "🌐 What everyone can see",
    "📱 শুধু এই ফোনে / ব্রাউজারে": "📱 Only on this phone / browser",
    "📱 শুধু এই ফোনে": "📱 Only on this phone",
    "🏆 গ্রেড থেকে নিজে নিজে তৈরি": "🏆 Made automatically from your grade",
    "🔗 এই গ্রেডের সঙ্গে যা যা যুক্ত": "🔗 Everything linked to this grade",
    "সম্পর্কিত:": "Related:",
    "ভ্রমণের সব কাজের জন্য ৫৩টি ফ্রি টুল": "53 free tools for every part of your trip",
    "কোথায় যাবেন, কত খরচ হবে, আবহাওয়া কেমন থাকবে — কিংবা ছবি দিয়ে কার্ড বানানো আর নিজের ভ্রমণ গ্রেড জানা। দরকার অনুযায়ী টুল বেছে নিন, সবই ফ্রি। লগইন করলে আপনার গ্রেড, স্কোর আর কার্ডের হিস্ট্রি অ্যাকাউন্টে সেভ থাকবে।": "Where to go, what it will cost, how the weather will be — or make a card from your photo and find your travel grade. Pick the tool you need; everything is free. Log in and your grade, scores and card history stay saved in your account.",
    "🧩 ৬ ভাগে সাজানো": "🧩 In 6 categories",
    "📱 ছবি আপলোড হয় না": "📱 Photos are never uploaded",
    "কোথায় যাবেন, কীভাবে যাবেন, কী কী নেবেন — যাওয়ার আগের সব প্রস্তুতি এখানেই।": "Where to go, how to get there, what to pack — everything you need before you leave.",
    "বের হওয়ার আগে আবহাওয়া, সূর্যোদয় আর জরুরি নম্বর — নিরাপদ ভ্রমণের জন্য যা যা লাগে।": "Weather, sunrise times and emergency numbers before you head out — for a safer trip.",
    "হোটেলের দাম তুলনা, বন্ধুদের মধ্যে খরচ ভাগ আর বাজেটের হিসাব — সব সহজে।": "Compare hotel prices, split costs with friends and keep your budget in check — easily.",
    "নিজের ছবি দিয়ে সুন্দর কার্ড বানান, গল্প লিখুন, আর ফেসবুকে শেয়ার করুন।": "Turn your photos into beautiful cards, write your story, and share it on Facebook.",
    "কতটা বাংলাদেশ ঘুরেছেন, পয়েন্ট কত, র‍্যাংক কত — খেলতে খেলতেই জেনে নিন।": "How much of Bangladesh have you seen? Your points and rank — find out while you play.",
    "বন্ধুদের সঙ্গে একসাথে প্ল্যান করুন, আর ভ্রমণে গিয়ে সবাই সবার অবস্থান দেখুন।": "Plan together with friends, and see where everyone is while you travel.",
    "📸 এআর পোস্টকার্ড": "📸 AR Postcard",
    "🎧 ভয়েস গাইড": "🎧 Voice Guide",
    "🗺️ অফলাইন ম্যাপ": "🗺️ Offline Map",
    "🍽️ খাবার ম্যাপ": "🍽️ Food Map",
    "🔍 ছবি থেকে জায়গা": "🔍 Place from Photo",
    "আমার ভ্রমণ গ্রেড": "My Travel Grade",
    "🏆 আমার ভ্রমণ গ্রেড": "🏆 My Travel Grade",
    "🏆 আমার ভ্রমণ গ্রেড →": "🏆 My Travel Grade →",
    "কয়টা জায়গা ঘুরেছেন, গ্রেড কত?": "How many places have you visited?",
    "বাংলাদেশের কয়টা জায়গা ঘুরেছেন?": "How many places in Bangladesh have you visited?",
    "⭐ মোট ১০০ পয়েন্ট": "⭐ 100 points in total",
    "🏆 A+ থেকে D গ্রেড": "🏆 Grades from A+ to D",
    "⬇️ কার্ড ডাউনলোড": "⬇️ Download the card",
    "ঘোরা জায়গায় টিক দিন": "Tick the places you have visited",
    "পয়েন্ট ও গ্রেড দেখুন": "See your points & grade",
    "কার্ড শেয়ার করুন": "Share your card",
    "🏆 নিজের গ্রেড জানুন →": "🏆 Find your grade →",
    "👑 সাপ্তাহিক লিডারবোর্ড": "👑 Weekly Leaderboard",
    "📸 ছবি কুইজ": "📸 Photo Quiz",
    "📔 ভ্রমণ ডায়েরি": "📔 Travel Diary",
    "নমুনা কার্ড": "Sample card",
    "নিজের গ্রেড জানতে আসুন": "Come and find your grade",
    "⭐ ১০০ পয়েন্ট": "⭐ 100 points",
    "ছবি বেছে নিন": "Choose a photo", "লেখা ও স্টাইল সাজান": "Add text & style",
    "ডাউনলোড ও শেয়ার": "Download & share",
    "🎨 ৬ থিম · ৯ ফন্ট": "🎨 6 themes · 9 fonts",
    "📤 ফেসবুকে শেয়ার": "📤 Share on Facebook",
    "সাজেক ভ্যালি": "Sajek Valley", "রাঙামাটি, বাংলাদেশ": "Rangamati, Bangladesh",
    "মেঘের দেশে একটা দিন, সারাজীবনের স্মৃতি": "A day in the land of clouds, a memory for life",
    "🖼️ ফ্রি টুল · ছবি ফোনেই থাকবে": "🖼️ Free tool · your photo stays on your phone",
    "সিনেমার পোস্টারের": "a movie poster",
    "মতো কার্ড": "style card",
    "🖼️ এখনই কার্ড বানান ↓": "🖼️ Make your card now ↓",
    "🔒 ছবি সার্ভারে যায় না": "🔒 Your photo is never uploaded",
    "🎨 থিম · ফন্ট · রঙ": "🎨 Themes · fonts · colours",
    "📸 নিজের ছবি": "📸 Your own photo", "🎨 ৬ থিম": "🎨 6 themes",
    "🧩 ৩ লেআউট": "🧩 3 layouts", "🔤 ৯ ফন্ট স্টাইল": "🔤 9 font styles",
    "📐 ৩ মাপ": "📐 3 sizes", "⬇️ HD PNG ডাউনলোড": "⬇️ HD PNG download",
    "ভ্রমণের ছবি বসিয়ে জায়গার নাম, মাঝখানে বড় করে লোকেশন, তারিখ আর উক্তি সাজান। থিম, লেআউট, ফন্ট, লেখা ও ছায়ার রঙ — সব নিজের মতো বদলে HD PNG ডাউনলোড করে ফেসবুকে শেয়ার করুন।": "Add your travel photo, place name, a big location in the middle, date and a quote. Change the theme, layout, font, text and shadow colours — then download an HD PNG and share it on Facebook.",
    "নিজের ছবি,": "Your own photo,",
    "আমাদেরকে পাঠান": "Send to Us", "📩 আমাদেরকে পাঠান": "📩 Send to Us",
    "আপনার এলাকার তথ্য ও ছবি পাঠান": "Send info & photos of your area",
    "আপনার এলাকার তথ্য ও ছবি": "Info & photos of your area",
    "আপনার এলাকার তথ্য পাঠান →": "Send info about your area →",
    # যোগাযোগ ফর্ম (info@)
    "আমাদের ইমেইল": "Our email",
    "প্রশ্ন, পরামর্শ, তথ্য সংশোধন বা ব্যবসায়িক যোগাযোগ — সরাসরি ইমেইল করুন, অথবা নিচের ফর্মটি পূরণ করুন। ফর্মের বার্তাও এই ইমেইলেই আসবে। উত্তর পেতে কিছুটা সময় লাগতে পারে।": "Questions, suggestions, corrections or business enquiries — email us directly, or fill in the form below. Form messages arrive at this same email. A reply may take a little time.",
    "✉️ বার্তা পাঠান": "✉️ Send a message",
    "আপনার নাম": "Your name", "আপনার ইমেইল": "Your email",
    "উত্তর এই ইমেইলেই পাঠানো হবে।": "The reply will be sent to this email.",
    "বিষয়ের ধরন": "Type of enquiry", "সাধারণ প্রশ্ন": "General question",
    "ভ্রমণ পরামর্শ": "Travel advice", "হোটেলের তথ্য যোগ/সংশোধন": "Add/correct hotel info",
    "ভুল তথ্য জানানো": "Report wrong information", "ব্যবসায়িক যোগাযোগ": "Business enquiry",
    "অন্যান্য": "Other", "বিষয়": "Subject", "বার্তা": "Message",
    "যেমন: মো. রাহিম উদ্দিন": "e.g. Md. Rahim Uddin",
    "এক লাইনে বিষয় লিখুন": "Subject in one line",
    "আপনার প্রশ্ন বা বার্তা বিস্তারিত লিখুন…": "Write your question or message in detail…",
    "বার্তাটি ইমেইল হয়ে": "Your message will be emailed to",
    "-এ যাবে। আপনার নাম ও ইমেইল শুধু উত্তরের জন্য ব্যবহার হবে, ওয়েবসাইটে প্রকাশ করা হবে না।": ". Your name and email are used only for the reply and are never published on the website.",
    "ভ্রমণ আর গল্পের সাথে যোগাযোগের সবচেয়ে সহজ উপায় ইমেইল ও আমাদের সামাজিক মাধ্যমগুলো। প্রশ্ন, পরামর্শ, নিজের ভ্রমণের অভিজ্ঞতা কিংবা হোটেলের তথ্য যোগ করার অনুরোধ — যেকোনো বিষয়ে জানাতে পারেন।": "The easiest way to reach Vromon Ar Golpo is email or our social media. Questions, suggestions, your own travel experiences, or requests to add hotel information — write to us about anything.",
    "ফেসবুক অফিসিয়াল পেজ": "Official Facebook Page",
    "যোগাযোগ ফর্ম ও ইমেইল": "Contact form & email",
    "ট্রেনের তথ্য": "Train Information", "🚆 ট্রেনের তথ্য": "🚆 Train Information",
    "স্টেশন, সময়সূচী ও ভাড়া": "Stations, timetables & fares",
    "বাস খুঁজুন": "Find a Bus", "🚌 বাস খুঁজুন": "🚌 Find a Bus",
    "রুট, ভাড়া ও কাউন্টার নম্বর": "Routes, fares & counter numbers",
    "লঞ্চ/নৌপথ": "Launch / River Routes", "⛴️ লঞ্চ/নৌপথ": "⛴️ Launch / River Routes",
    "জরুরি নম্বর": "Emergency Numbers", "🚨 জরুরি নম্বর": "🚨 Emergency Numbers",
    "ট্রিপ প্ল্যানার": "Trip Planner", "🗓️ ট্রিপ প্ল্যানার": "🗓️ Trip Planner",
    "ছবির গ্যালারি": "Photo Gallery", "🖼️ ছবির গ্যালারি": "🖼️ Photo Gallery",
    "ক্যালকুলেটর": "Calculator", "🧮 ক্যালকুলেটর": "🧮 Calculator",
    "বাজেট ক্যালকুলেটর": "Budget Calculator", "ভ্রমণের খরচের হিসাব": "Work out your trip cost",
    "ℹ️ আমাদের সম্পর্কে": "ℹ️ About Us",
    "হোটেল ও রিসোর্ট": "Hotels & Resorts",
    "৬৪ জেলার ফোন নম্বর ও ভাড়া": "Phone numbers & rates in 64 districts",
    "🌍 বিশ্বভ্রমণ — বিশ্ব দেখুন": "🌍 World Travel — see the world",
    "বিশ্ব দেখুন — দেশভিত্তিক গাইড": "See the world — guides by country",
    "দর্শনীয় স্থান": "Places to Visit", "ভ্রমণ টিপস": "Travel Tips",
    "⭐ জনপ্রিয়": "⭐ Popular", "জনপ্রিয়": "Popular",
    # হোমপেজ
    "বাংলাদেশের ৬৪ জেলার পূর্ণাঙ্গ ভ্রমণ গাইড": "Complete travel guides to all 64 districts of Bangladesh",
    "বাংলাদেশ ও বিশ্বভ্রমণের গল্প": "Stories of travelling Bangladesh & the world",
    "কোথায় ঘুরতে যাবেন?": "Where shall we travel next?",
    "গল্পটা শুরু হোক এখান থেকে।": "Let the story begin here.",
    "দর্শনীয় স্থান, যাতায়াত, হোটেল, খাবার আর পুরো খরচের হিসাব — প্রতিটি জেলার গাইড সহজ বাংলায়, এক জায়গায়।":
        "Places to see, transport, hotels, food and the full cost — a guide to every district, all in one place.",
    "🎫 গন্তব্য": "🎫 Destination",
    "জায়গা, হোটেল বা যেকোনো শব্দ খুঁজুন": "Search a place, hotel or any word",
    "জায়গা, হোটেল বা যেকোনো শব্দ — বাংলা, English বা Banglish-এ লিখুন":
        "Place, hotel or any word — type in English, Bangla or Banglish",
    "জনপ্রিয় রুট:": "Popular routes:",
    "জেলার গাইড": "district guides", "পোস্ট": "posts",
    "🆕 সর্বশেষ পোস্ট": "🆕 Latest Posts",
    "বর্তমানে জনপ্রিয়": "Popular Right Now",
    "এখন যে গন্তব্যগুলো সবার নজরে — সম্পাদকদের বাছাই করা গাইড।":
        "The destinations everyone is looking at now — hand-picked guides.",
    "বিভাগ অনুযায়ী ঘুরুন": "Browse by Division",
    "৮টি বিভাগ, ৬৪টি জেলার গল্প": "8 divisions, stories of 64 districts",
    "ভ্রমণ টুলবক্স": "Travel Toolbox",
    "পথের সব সরঞ্জাম, এক জায়গায়": "Every tool for the road, in one place",
    "ট্রেন-বাসের সময়, হোটেলের নম্বর, বাজেটের হিসাব আর বিখ্যাত খাবার — বেরোনোর আগে যা যা লাগে।":
        "Train & bus times, hotel numbers, budget maths and famous food — everything you need before you set out.",
    "ভ্রমণকাহিনি": "Travel Stories", "গল্প ও নতুন গাইড": "Stories & New Guides",
    "সর্বশেষ প্রকাশিত গাইড আর ভ্রমণের গল্প।": "The latest published guides and travel stories.",
    "মানচিত্রে ঘুরুন": "Roam the Map", "ম্যাপে জেলা, জায়গা আর খাবার": "Districts, places & food on the map",
    "কার্ডে ক্লিক করলেই পুরো ম্যাপের পেজ খুলবে — জুম, খোঁজা আর বিস্তারিতসহ।":
        "Click a card to open the full map page — with zoom, search and details.",
    "জুম করুন": "Zoom in", "ট্রিপ প্ল্যান": "Trip plan", "ম্যাপ খুলুন": "Open the map",
    "খাবারের ম্যাপ খুলুন": "Open the food map", "কোথায় পাবেন": "Where to find it",
    "জিআই পণ্য": "GI products", "জেলা ধরে খুঁজুন": "Search by district",
    "ছুটির তালিকা ২০২৬–২০২৭": "Holiday list 2026–2027",
    "🏖️ সামনের সরকারি ছুটি": "🏖️ Upcoming Public Holidays",
    "পরের ছুটিগুলো আর ৩ দিন বা তার বেশি টানা ছুটির সুযোগ — ভ্রমণের প্ল্যান সাজাতে।":
        "The next holidays and 3-day-plus long weekends — for planning your trip.",
    "ছুটির হিসাব লোড হচ্ছে…": "Loading holidays…",
    "বাংলাদেশের ৬৪ জেলার সহজ বাংলায় ভ্রমণ গাইড — দর্শনীয় স্থান, হোটেল, যাতায়াত আর খরচের হিসাব এক জায়গায়। আমি ঘুরতে ভালোবাসি তাই ঘুরি আর লিখি। ২০১২ সাল থেকে ঘোরাঘুরি করি, বাংলাদেশসহ পৃথিবীর মাত্র কয়েকটি দেশ ঘুরেছি —":
        "Travel guides to all 64 districts of Bangladesh — places to see, hotels, transport and costs in one place. I travel because I love it, and I write about it. Travelling since 2012, I have visited only a few countries including Bangladesh —",
    "খরচ, রুট ও ভাড়া বদলাতে পারে; দেওয়া হিসাব শুধু প্রাথমিক ধারণা। ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।":
        "Costs, routes and fares can change; the figures here are only a rough idea. Please verify the latest information before travelling.",
    "© ভ্রমণ আর গল্প দ্বারা সর্বস্বত্ব সংরক্ষিত। এই ওয়েবসাইটের কোনো লেখা অনুমতি ছাড়া ব্যবহার বেআইনি।":
        "© Vromon Ar Golpo. All rights reserved. Using any writing from this website without permission is unlawful.",
    "ভ্রমণ আর গল্প — Powered by": "Vromon Ar Golpo — Powered by",
    # মাস
    "জানুয়ারি": "January", "ফেব্রুয়ারি": "February", "মার্চ": "March",
    "এপ্রিল": "April", "মে": "May", "জুন": "June", "জুলাই": "July",
    "আগস্ট": "August", "সেপ্টেম্বর": "September", "অক্টোবর": "October",
    "নভেম্বর": "November", "ডিসেম্বর": "December",
    # পোস্ট/গাইড সাধারণ শিরোনাম
    "কীভাবে যাবেন": "How to get there", "যা যা দেখবেন": "What to see",
    "কী দেখবেন": "What to see", "কোথায় থাকবেন": "Where to stay",
    "কী খাবেন, কোথায় খাবেন": "What to eat, where to eat",
    "খরচের ধারণা": "Cost estimate", "আনুমানিক খরচ": "Approximate cost",
    "সংক্ষেপে জেনে নিন": "At a glance", "এক নজরে": "At a glance",
    "সেরা সময়": "Best time", "কতক্ষণ লাগবে": "How long it takes",
    "ব্যবহারিক টিপস": "Practical tips", "ইতিহাস": "History",
    "থাকার ব্যবস্থা": "Where to stay", "শেষ কথা": "Final words",
    "আমাদের সাথে যুক্ত থাকুন": "Join Us",
    "নতুন গাইড আর ভ্রমণের গল্প সবার আগে পেতে যুক্ত হোন।":
        "Join us to get new guides and travel stories first.",
    "ফেসবুক অফিসিয়াল পেজ —": "Facebook Official Page —", "আমাদের ফেসবুক অফিসিয়াল পেজ —": "Our Facebook Official Page —",
    "ফেসবুক গ্রুপ —": "Facebook Group —", "আমাদের ফেসবুক গ্রুপ —": "Our Facebook Group —",
    "ইউটিউব —": "YouTube —", "আমাদের ইউটিউব চ্যানেল —": "Our YouTube Channel —",
    "এই লেখায়": "In this article", "শেয়ার করুন": "Share",
    "ছবির উৎস": "Photo source", "উৎস ও লাইসেন্স": "Source & licence",
    "🚆 ট্রেনে যেতে চান?": "🚆 Want to go by train?", "ট্রেন খুঁজুন →": "Find a train →",
    "🚌 বাসে যেতে চান?": "🚌 Want to go by bus?", "বাস খুঁজুন →": "Find a bus →",
    "🧭 ম্যাপে রুট দেখুন →": "🧭 See the route on the map →",
    "📍 এই এলাকায় আরও দেখুন": "📍 More to see in this area",
    "সময়সূচি আনুমানিক — টিকিট কাটার আগে অফিসিয়াল ই-টিকিট সাইটে যাচাই করে নিন।":
        "Times are approximate — please verify on the official e-ticket site before buying.",
    "ভাড়া ও সময় আনুমানিক — টিকিট কাটার আগে কাউন্টারে কল করে বা অনলাইনে যাচাই করে নিন।":
        "Fares and times are approximate — please verify by calling the counter or online before buying.",
    # হোটেল
    "রুমের ধরন ও ভাড়া": "Room types & rates", "রুমের ধরন": "Room type",
    "আনুমানিক ভাড়া": "Approximate rate", "সাধারণ রুম": "Standard room",
    "মোবাইল:": "Mobile:", "লিংক:": "Link:", "ঠিকানা:": "Address:",
    "Google Maps-এ দেখুন": "View on Google Maps",
    "ভাড়া জানতে কল করুন": "Call for the rate",
    "ওয়েবসাইট": "Website", "মোট": "Total",
    "কোথা থেকে": "From", "কোথায়": "Where",
    # পরিচিত জায়গা
    "কুয়াকাটা": "Kuakata", "সাজেক": "Sajek", "শ্রীমঙ্গল": "Sreemangal",
    "সুন্দরবন": "Sundarbans", "সেন্ট মার্টিন": "Saint Martin",
    "লালবাগ": "Lalbagh", "টেকনাফ": "Teknaf", "বেনাপোল": "Benapole",
    "বিমানবন্দর": "Airport",
}
PHRASES.update(DISTRICTS)
# বিভাগের নাম: "ঢাকা বিভাগ" -> "Dhaka Division"
for _bn, _en in DISTRICTS.items():
    PHRASES[f"{_bn} বিভাগ"] = f"{_en} Division"
    # সম্বন্ধ/অধিকরণ রূপ: ঢাকার/ঢাকায়, মুন্সীগঞ্জের/মুন্সীগঞ্জে — নাহলে
    # শব্দের মাঝখানে English বসে "Districtsর"-জাতীয় ভাঙা শব্দ হতো
    for _suf in ("ের", "র", "য়", "তে", "ে"):
        PHRASES.setdefault(f"{_bn}{_suf}", _en)

# অডিট ২০২৬-১২-২৪: মেনু/বাটন/টুলের label ও সাধারণ UI শব্দের অভিধান।
# শুধু পুরো শব্দ মিললেই অনুবাদ হয় (নিচে boundary দেখুন), তাই শব্দের
# মাঝখানে English বসে Mayনু / Trip planার / Hotelsগুলো আর হবে না;
# অভিধানে নেই এমন বাংলা লেখা বাংলা-ই থাকে (Google Translate দেখাবে)।
EXTRA_PHRASES = {
    # মেনু / aria-label / header-footer
    "মেনু": "Menu", "মেনু খুলুন": "Open menu", "প্রধান মেনু": "Main menu",
    "আরও মেনু": "More menu", "মোবাইল মেনু": "Mobile menu",
    "অন্যান্য লিংক": "Other links", "লিংক": "Link",
    "ফেসবুক গ্রুপ": "Facebook Group", "ফেসবুক": "Facebook",
    "টিকটক": "TikTok", "ইউটিউব": "YouTube", "ইউটিউব চ্যানেল": "YouTube channel",
    "নোটিফিকেশন": "Notifications", "ভাষা": "Language", "বাংলা": "Bangla",
    "গুগল প্লে স্টোর": "Google Play Store", "RSS ফিড": "RSS feed",
    "🔍 জায়গা, হোটেল, ট্রেন, বাস — বাংলা/English/Banglish":
        "🔍 Place, hotel, train, bus — English/Bangla/Banglish",
    "জায়গা": "Place", "ট্রেন": "Train", "বাস": "Bus", "লঞ্চ": "Launch",
    "বাসের রুট": "Bus route", "রুট": "Route", "থেকে": "from",
    "ও": "and", "এবং": "and", "আরও": "More", "সব": "All",
    "সব জেলা": "All districts", "সব বিভাগ": "All divisions",
    "৬৪ জেলা": "64 districts", "৬৪টি জেলা": "64 districts",
    "কোথায় যাবেন": "Where will you go", "কোথা থেকে যাবেন": "Where will you start from",
    "বাংলাদেশ কতটা চেনেন?": "How well do you know Bangladesh?",
    # ক্যাটাগরি
    "বাসের তথ্য": "Bus Information", "লঞ্চের তথ্য": "Launch Information",
    "ঘোষণা": "Announcement", "বিখ্যাত": "Famous", "সেরা": "Best",
    "প্রধান": "Main", "বিশেষ": "Special", "সাধারণ": "General",
    "নতুন": "New", "পরের": "Next", "আগের": "Previous",
    # বিভক্তি-সহ সাধারণ শব্দ
    "জেলার": "district", "জেলায়": "district", "জেলাতে": "district",
    "জেলাগুলো": "districts", "জেলাগুলোর": "districts",
    "হোটেলের": "hotel", "হোটেলে": "hotel",
    "হোটেলগুলো": "hotels", "হোটেলগুলোর": "hotels",
    "পোস্টের": "post", "পোস্টগুলো": "posts", "গাইডের": "guide",
    "গাইডগুলো": "guides", "টুলের": "tool", "টুলগুলো": "tools", "টুলস": "tools",
    "মেনুর": "menu", "প্ল্যানার": "Planner", "প্ল্যান": "plan",
    "কার্ডের": "card", "কার্ডে": "card", "ছবির": "photo", "ছবিতে": "photo",
    "ছবিগুলো": "photos", "নামের": "name", "জায়গার": "place",
    "জায়গাগুলো": "places", "জায়গায়": "place", "এলাকার": "area",
    "এলাকায়": "area", "খাবারের": "food", "খাবারগুলো": "foods",
    "বিভাগের": "division", "বিভাগগুলো": "divisions", "মাসের": "month",
    "বছরের": "year", "দিনের": "day", "সময়ের": "time", "খরচের": "cost",
    "ভাড়ার": "fare", "রুটের": "route", "স্টেশনের": "station",
    "নম্বরের": "number", "তথ্যের": "information", "গল্পের": "story",
    "ভ্রমণের": "travel", "ভ্রমণে": "travel", "বাংলাদেশের": "Bangladesh",
    "বাংলাদেশে": "Bangladesh", "কক্সবাজারের": "Cox's Bazar",
    "সাজেকের": "Sajek", "শ্রীমঙ্গলের": "Sreemangal",
    "সুন্দরবনের": "Sundarbans", "কুয়াকাটার": "Kuakata", "লালবাগের": "Lalbagh",
    # টুল পেজের chrome / বাটন / label
    "▶ এখনই ব্যবহার করুন": "▶ Use it now", "▶ টুলটি ব্যবহার করুন": "▶ Use this tool",
    "✨ সব স্মার্ট টুলস": "✨ All Smart Tools",
    "✨ ৫৩টি স্মার্ট টুলের একটি": "✨ One of 53 smart tools",
    "🆓 সম্পূর্ণ ফ্রি": "🆓 Completely free",
    "এই গ্রুপের সব টুল →": "All tools in this group →", "আরও টুল": "more tools",
    "আগের ও পরের টুল": "Previous and next tool",
    "লগইন থাকলে অ্যাকাউন্টের নাম আসবে": "Your account name appears when logged in",
    "📋 ক্যাপশন কপি": "📋 Copy caption", "ক্যাপশন": "Caption", "কপি": "Copy",
    "ডাউনলোড": "Download", "শেয়ার": "Share", "আপলোড": "Upload",
    "ছবি আপলোড করুন": "Upload a photo",
    "নিজের ছবি আপলোড করুন": "Upload your own photo",
    "বন্ধ করুন": "Close", "বেছে নিন": "Choose", "পছন্দ করুন": "Choose",
    "জেলা বেছে নিন": "Choose a district", "জায়গা বেছে নিন": "Choose a place",
    "জায়গা বাছুন": "Choose a place", "জেলা পছন্দ করুন…": "Choose a district…",
    "বিভাগ পছন্দ করুন": "Choose a division",
    "তারিখ": "Date", "মাস": "Month", "বছর": "Year", "দিন": "Day",
    "নাম": "Name", "কার্ডে নাম": "Name on the card",
    "জায়গার নাম": "Place name", "শিরোনাম": "Title", "যেমন": "e.g.",
    "খালি রাখলে বেছে নেওয়া জায়গা": "Leave blank to use the chosen place",
    "খালি রাখলে বেছে নেওয়া জেলা": "Leave blank to use the chosen district",
    "খালি রাখলে গাইডের আনুমানিক খরচ": "Leave blank for the guide's approximate cost",
    "কতদিনের ভ্রমণ?": "How many days is the trip?", "কয় দিন": "How many days",
    "মোট বাজেট (টাকা)": "Total budget (taka)", "বাজেট": "Budget",
    "টাকা": "taka", "নিজের বাজেট (ঐচ্ছিক, ৳)": "Your own budget (optional, ৳)",
    "ঐচ্ছিক": "optional", "ট্রিপের নাম": "Trip name", "ট্রিপ": "Trip",
    "যেকোনো": "Any", "যেকোনো জায়গা": "Any place",
    "যেকোনো স্টেশন": "Any station", "স্টেশন": "Station",
    "🎲 এলোমেলো": "🎲 Random", "এলোমেলো": "Random",
    "নামের ক্রমে": "By name", "নতুন আগে": "Newest first",
    "তথ্যের সূত্র ও যাচাই": "Sources & verification", "রিসেট করুন": "Reset",
    "পেজটি পাওয়া যায়নি (404)": "Page not found (404)",
    "এই ওয়েবসাইটে যা পাবেন": "What you will find on this website",
    "উক্তি": "Quote", "কয়েক ঘণ্টা": "A few hours", "অর্ধেক দিন": "Half a day",
    "একদিন": "One day", "পাহাড়": "Hill", "সমুদ্র": "Sea",
    "🌊 সমুদ্র": "🌊 Sea", "⛰️ পাহাড়": "⛰️ Hill",
    "সূর্যাস্ত": "Sunset", "🌅 সূর্যাস্ত": "🌅 Sunset", "সূর্যোদয়": "Sunrise",
    "নিজের জেলা": "Your district", "🔔 অ্যালার্ট চালু করুন": "🔔 Turn on alerts",
    "অ্যালার্ট": "Alert", "চালু করুন": "Turn on",
    "🔗 বন্ধুদের ভোটের লিংক পাঠান": "🔗 Send friends the voting link",
    "বন্ধুদের": "Friends", "পাঠান": "Send",
    "⚔️ চ্যালেঞ্জ লিংক পাঠান": "⚔️ Send the challenge link",
    "চ্যালেঞ্জ": "Challenge", "রুম কোড": "Room code", "কোড": "Code",
    "গল্পের শিরোনাম": "Story title",
    "⬇️ ছবি ডাউনলোড / শেয়ার": "⬇️ Download / share the photo",
    "⬇️ কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the card",
    "⭐ +১০ পয়েন্ট নিন": "⭐ Get +10 points",
    "দেখুন": "See", "বিস্তারিত": "Details", "বিস্তারিত দেখুন": "See details",
    "📖 বিস্তারিত পোস্ট পড়ুন →": "📖 Read the full post →",
    "পোস্ট পড়ুন": "Read the post",
    # ট্রেন/বাস পেজের label
    "বিরতি": "Stop", "মিনিট": "minutes", "ঘণ্টা": "hours", "সময়": "Time",
    "যাচাই করুন": "Verify", "সময় যাচাই করুন": "Verify the time",
    "বিরতি কত মিনিট — যাচাই করুন": "How long is the stop — please verify",
    "কাউন্টার": "Counter", "বোর্ডিং": "Boarding",
    "কাউন্টার/বোর্ডিং এলাকা:": "Counter/boarding area:",
    "নন-এসি ভাড়া (আনুমানিক)": "Non-AC fare (approx.)",
    "এসি ভাড়া (আনুমানিক)": "AC fare (approx.)", "এসি": "AC", "নন-এসি": "Non-AC",
    "ভাড়া": "Fare", "কোন বাস নেবেন:": "Which bus to take:",
    "ভাড়া কাউন্টারে যাচাই করে নিন": "Verify the fare at the counter",
    "📞 কাউন্টার ও হেল্পলাইন নম্বর দেখুন": "📞 See counter & helpline numbers",
    "হেল্পলাইন": "Helpline", "নম্বর": "Number",
    "নম্বর বদলাতে পারে — কল করে সময় ও আসন যাচাই করে নিন।":
        "Numbers can change — call to verify the time and seat.",
    "পথে পড়ে:": "Stops on the way:", "ছাড়ার সময়": "Departure time",
    "অপারেটর": "Operator",
    "তারিখভেদে বদলায় — কাউন্টার বা অনলাইনে যাচাই করুন।":
        "Varies by operator and date — verify at the counter or online.",
    "যাওয়া": "Outbound", "ফেরা": "Return",
    "🚉 কোন কোন স্টেশনে দাঁড়ায়": "🚉 Stations it stops at",
    "(প্রধান স্টপেজ)": "(main stops)", "স্টপেজ": "stops",
    "🚉 রুট লাইন দেখুন": "🚉 See the route line",
    "যাওয়া পথে — সব স্টপেজ ও সময় (আনুমানিক)": "Outbound — all stops & times (approx.)",
    "শুরুর স্টেশন": "Starting station", "শেষ স্টেশন": "Last station",
    "🎫 শ্রেণি ও ভাড়া": "🎫 Class & fares", "শ্রেণি": "Class",
    "কোন স্টেশন থেকে ছাড়ে:": "Departs from:",
    "আনুমানিক ছাড়ার সময়:": "Approx. departure time:",
    "শোভন চেয়ার": "Shovon Chair", "স্নিগ্ধা": "Snigdha", "এসি সিট": "AC Seat",
    "একমুখী": "one-way", "আনুমানিক ভাড়া (একমুখী)": "Approximate fare (one-way)",
    "প্রতিদিন চলে": "Runs daily", "✅ প্রতিদিন চলে": "✅ Runs daily",
    "🗓️ সারা বছর": "🗓️ All year", "দাম": "Price",
    "💰 দাম জায়গাভেদে বদলায় — কেনার আগে যাচাই করে নিন":
        "💰 Prices vary by place — verify before buying",
    "দাম যাচাই করুন": "Verify the price", "এলাকা:": "Area:",
    "কেন্দ্রীয় হেল্পলাইন": "Central helpline", "হটলাইন": "Hotline",
    "হেড অফিস": "Head office", "রোড": "Road",
    "⏱️ সময় কাউন্টারে যাচাই করে নিন": "⏱️ Verify the time at the counter",
    # পোস্টের সাধারণ শিরোনাম
    "কী কী দেখবেন": "What to see", "বুকিং টিপস ও সতর্কতা": "Booking tips & warnings",
    "যাওয়ার উপায়": "How to get there", "খরচ": "Cost", "থাকা": "Stay",
    "খাওয়া": "Food", "দেখার জায়গা": "Places to see",
    "ঘুরে দেখার জায়গা": "Places to visit", "সতর্কতা": "Warning",
    "টিপস": "Tips", "বুকিং": "Booking",
    # পরিচিত জায়গা (header/route label-এ আসে)
    "মাওয়া": "Mawa", "কমলাপুর": "Kamalapur", "ঢাকা কমলাপুর": "Dhaka Kamalapur",
    "গুলিস্তান": "Gulistan", "সায়েদাবাদ": "Sayedabad", "গাবতলী": "Gabtoli",
    "মহাখালী": "Mohakhali", "আরামবাগ": "Arambagh", "কল্যাণপুর": "Kalyanpur",
    "উত্তরা": "Uttara", "মিরপুর": "Mirpur", "ধানমন্ডি": "Dhanmondi",
    "মতিঝিল": "Motijheel", "যাত্রাবাড়ী": "Jatrabari", "টঙ্গী": "Tongi",
    "জয়দেবপুর": "Joydebpur", "সেন্টমার্টিন": "Saint Martin",
    "রাঙামাটি": "Rangamati",
    # aria-label / placeholder-এর সাধারণ বাক্য
    "ভ্রমণ করি, গল্প লিখি, স্মৃতি গড়ি": "Travel, write the story, keep the memory",
    "বা": "or", "গন্তব্য": "Destination", "শব্দ": "word",
    "সর্বশেষ": "Latest", "টি": "", "মাঝে": "via",
    "ভ্রমণ পোস্টার কার্ড বানান": "Make a travel poster card",
    "🤖 প্ল্যান বানান": "🤖 Make a plan", "প্ল্যান কপি করুন": "Copy the plan",
    "📋 প্ল্যান কপি করুন": "📋 Copy the plan", "কপি করুন": "Copy",
    "জানুন": "Find out", "খুলুন": "Open", "নমুনা প্রশ্ন": "Sample question",
    "নমুনা": "Sample", "প্রশ্ন": "Question",
    "ফেসবুকে শেয়ার করুন": "Share on Facebook", "ফেসবুকে শেয়ার": "Share on Facebook",
    "হোয়াটসঅ্যাপে শেয়ার করুন": "Share on WhatsApp",
    "হোয়াটসঅ্যাপে শেয়ার": "Share on WhatsApp", "লিংক কপি করুন": "Copy link",
    "স্টেশন উল্টে দিন": "Swap stations", "উল্টে দিন": "Swap",
    "স্টার": "star", "রেটিং": "rating", "রেটিং দিন": "rating",
    "এই এলাকায় আরও দেখুন": "See more in this area",
    "যাত্রা শুরুর জেলা": "Starting district", "গন্তব্য জেলা": "Destination district",
    "ভ্রমণের ধরন": "Trip type", "ধরন": "type",
    "কোথায় যেতে চান?": "Where do you want to go?",
    "ঢাকা থেকে বান্দরবান — সতর্কতা: কিছু এলাকায় ভ্রমণে নিষেধাজ্ঞা আছে, যাওয়ার আগে জেলা প্রশাসনের নোটিশ দেখুন":
        "Dhaka to Bandarban — Warning: travel is restricted in some areas, check the district administration notice before travelling",
}
PHRASES.update(EXTRA_PHRASES)

# অডিট ২০২৬-১২-২৫: ৫৩ টুলের বাটন/label/placeholder/hero/related ও
# hub-এর লেখা স্থির English — Google Translate ছাড়াই EN টুল UI পরিষ্কার।
# (আগে ৪২/৫৩ টুলের বাটন বাংলা/মেশানো ছিল, "ছবি জমা Day" জাতীয় ভুলও ছিল।)
TOOL_UI_PHRASES = {
    # টুলের নাম (hero H1 / related card / prev-next)
    "ভ্রমণ বাজেট প্ল্যান": "Travel Budget Plan",
    "ভ্রমণ রুট ম্যাপ": "Travel Route Map",
    "নদী ভ্রমণ প্ল্যান": "River Travel Plan",
    "আমার বাংলাদেশ র\u200d্যাংক": "My Bangladesh Rank",
    "৬৪ জেলা সার্টিফিকেট": "64-District Certificate",
    "ছবি থেকে পোস্টার": "Photo to Poster",
    "এআর পোস্টকার্ড": "AR Postcard",
    "উৎসব ক্যালেন্ডার": "Festival Calendar",
    "ছবি এডিট ফিল্টার": "Photo Edit Filter",
    "ভ্রমণ বছর রিক্যাপ": "Travel Year Recap",
    "জরুরি SOS": "Emergency SOS",
    "স্থানীয় আবহাওয়া রিপোর্ট": "Local Weather Report",
    "তারা দেখার ম্যাপ": "Star Map",
    "লাইভ আবহাওয়া অ্যালার্ট": "Live Weather Alert",
    "সূর্যোদয় টাইমার": "Sunrise Timer",
    "অফলাইন ম্যাপ": "Offline Map",
    "খরচ ভাগ ক্যালকুলেটর": "Expense Split Calculator",
    "হোটেল দাম তুলনা": "Hotel Price Comparison",
    "বন্ধুর লোকেশন শেয়ার": "Friend Location Share",
    "বন্ধুদের গ্রুপ চ্যাট": "Friends' Group Chat",
    "ট্রিপ নোট": "Trip Note",
    "ভ্রমণ ক্যালেন্ডার শেয়ার": "Travel Calendar Share",
    "ভিড় মিটার": "Crowd Meter",
    "বন্ধুকে চ্যালেঞ্জ কার্ড": "Friend Challenge Card",
    "বন্ধু চ্যালেঞ্জ": "Friend Challenge",
    "বন্ধু রিভিউ": "Friend Reviews",
    "স্থানীয় ইভেন্ট": "Local Events",
    "ছবি অ্যালবাম": "Photo Album",
    "ছবি প্রতিযোগিতা": "Photo Contest",
    "ছবি লোকেশন ট্যাগ": "Photo Location Tag",
    "ছবি থেকে জায়গা চেনা": "Recognise a Place from a Photo",
    "ভ্রমণ পয়েন্ট রিওয়ার্ড": "Travel Points Reward",
    "ভ্রমণ গল্প লেখা": "Write a Travel Story",
    "স্থানীয় খাবার ম্যাপ": "Local Food Map",
    "স্থানীয় গাইড খোঁজা": "Find a Local Guide",
    "ভ্রমণ সঙ্গী খোঁজা": "Find a Travel Companion",
    "ভয়েস গাইড": "Voice Guide",
    "স্মার্ট ভ্রমণ টুলস": "Smart Travel Tools",
    "আগের টুল": "Previous tool", "পরের টুল": "Next tool",
    "আরও টুল": "more tools",
    # বাটন
    "🏆 ছবি জমা দিন": "🏆 Submit your photo",
    "ছবি জমা দিন": "Submit your photo",
    "📷 ক্যামেরা চালু করুন": "📷 Turn on the camera",
    "ক্যামেরা বন্ধ": "Turn off camera",
    "অথবা ছবি আপলোড করুন": "Or upload a photo",
    "🔄 র\u200d্যাংক হালনাগাদ": "🔄 Refresh rank",
    "🏆 গ্রেডে টিক দিন": "🏆 Tick in your grade",
    "🏆 ভ্রমণ গ্রেডে টিক দিন": "🏆 Tick in Travel Grade",
    "🧠 ভ্রমণ কুইজ খেলুন": "🧠 Play the Travel Quiz",
    "🔗 চ্যালেঞ্জ লিংক বন্ধুকে পাঠান": "🔗 Send the challenge link to a friend",
    "📅 Google Calendar-এ যোগ": "📅 Add to Google Calendar",
    "⬇️ ক্যালেন্ডার ফাইল (.ics)": "⬇️ Calendar file (.ics)",
    "🛂 স্ট্যাম্প যোগ করুন": "🛂 Add a stamp",
    "📍 লোকেশন পাঠান": "📍 Send my location",
    "🏥 কাছের হাসপাতাল": "🏥 Nearby hospitals",
    "🚒 ফায়ার ১০২": "🚒 Fire 102",
    "👮 ট্যুরিস্ট পুলিশ": "👮 Tourist Police",
    "পুলিশ · ফায়ার · অ্যাম্বুলেন্স": "Police · Fire · Ambulance",
    "＋ আরেকজন যোগ করুন": "＋ Add another person",
    "📋 হিসাব কপি করুন": "📋 Copy the calculation",
    "সব ছুটি": "All holidays", "🏖️ লম্বা ছুটি": "🏖️ Long holidays",
    "🎉 শুধু উৎসব": "🎉 Festivals only",
    "➕ নতুন রুম বানান": "➕ Create a new room",
    "➕ নতুন রুম": "➕ New room",
    "📤 আমন্ত্রণ লিংক পাঠান": "📤 Send the invite link",
    "🔗 আমন্ত্রণ লিংক পাঠান": "🔗 Send the invite link",
    "🔗 আমন্ত্রণ লিংক পাঠান (+১০ পয়েন্ট)": "🔗 Send the invite link (+10 points)",
    "📍 শেয়ার শুরু করুন": "📍 Start sharing",
    "⏹️ শেয়ার বন্ধ করুন": "⏹️ Stop sharing",
    "⭐ রিভিউ সেভ করুন": "⭐ Save the review",
    "📤 সর্বশেষ রিভিউ পাঠান": "📤 Send the latest review",
    "🚪 রুমে ঢুকুন": "🚪 Join the room",
    "📤 পাঠান": "📤 Send",
    "🎪 ইভেন্ট ও ছুটি দেখুন": "🎪 See events & holidays",
    "🌦️ রিপোর্ট দেখুন": "🌦️ See the report",
    "🏆 এটাই সেরা ছবি": "🏆 This is the best photo",
    "⬇️ অফলাইনে সেভ করুন": "⬇️ Save offline",
    "📦 প্যাক ফাইল ডাউনলোড": "📦 Download the pack file",
    "সেভ মুছুন": "Delete the save",
    "➕ তালিকায় যোগ করুন": "➕ Add to the list",
    "🔄 টিক মুছুন": "🔄 Clear the ticks",
    "📋 লিস্ট কপি": "📋 Copy the list",
    "📋 তালিকা কপি": "📋 Copy the list",
    "📋 ক্যাপশন + হ্যাশট্যাগ কপি": "📋 Copy caption + hashtags",
    "আসল ছবি": "Original photo", "🎬 সিনেমা": "🎬 Cinema",
    "⚫ সাদা-কালো": "⚫ Black & white",
    "⚔️ নতুন চ্যালেঞ্জ শুরু করুন": "⚔️ Start a new challenge",
    "📤 বন্ধুকে চ্যালেঞ্জ পাঠান": "📤 Send the challenge to a friend",
    "📋 প্ল্যান কপি করে বন্ধুদের পাঠান": "📋 Copy the plan and send it to friends",
    "🗺️ রুট দেখুন": "🗺️ See the route",
    "⇄ উল্টে দিন": "⇄ Swap",
    "📤 রুট পাঠান": "📤 Send the route",
    "🔔 সূর্যোদয়ের রিমাইন্ডার দিন": "🔔 Set a sunrise reminder",
    "শান্ত": "Calm", "রোমাঞ্চ": "Adventure", "পরিবার": "Family",
    "🔀 অন্য জায়গা দেখান": "🔀 Show another place",
    "🔄 লিগ হালনাগাদ": "🔄 Refresh the league",
    "⭐ +৫ পয়েন্ট নিন": "⭐ Get +5 points",
    "📤 আমার পয়েন্ট শেয়ার করুন (+১০)": "📤 Share my points (+10)",
    "💾 গল্প সেভ করুন": "💾 Save the story",
    "➕ উইশলিস্টে যোগ করুন": "➕ Add to the wishlist",
    "➕ পরিকল্পনা যোগ করুন": "➕ Add a plan",
    "＋ খরচ যোগ করুন": "＋ Add an expense",
    "খরচ মুছুন": "Delete the expense",
    "💾 নোট সেভ করুন": "💾 Save the note",
    "▶️ শুনুন": "▶️ Listen", "⏸️ থামান": "⏸️ Pause", "⏹️ বন্ধ": "⏹️ Stop",
    "🌦️ আবহাওয়া দেখুন": "🌦️ See the weather",
    "✍️ গল্প যোগ করুন": "✍️ Add a story",
    "📥 আমার লেখা গল্প আনুন": "📥 Bring in my written story",
    "✍️ ভ্রমণ গল্প লিখুন": "✍️ Write a travel story",
    "ভ্রমণ কুইজ খেলুন": "Play the Travel Quiz",
    "নিজের ভ্রমণ গ্রেড দেখুন": "See your travel grade",
    "পোস্টার কার্ড বানান": "Make a poster card",
    "🏆 নিজের গ্রেড দেখুন": "🏆 See your grade",
    "🏆 জেলায় টিক দিন": "🏆 Tick the district",
    "🗺️ জেলা শেষ করুন": "🗺️ Finish the district",
    "🗺️ পুরো মানচিত্র খুলুন →": "🗺️ Open the full map →",
    "📸 গ্যালারি →": "📸 Gallery →",
    "🏨 হোটেল তালিকা →": "🏨 Hotel list →",
    "খাবারের তালিকা →": "Food list →",
    "গাইড পড়ুন →": "Read the guide →",
    "তথ্য পাঠান": "Send info",
    "পেজে যান।": "page.",
    # ডাউনলোড/শেয়ার কার্ড বাটন
    "⬇️ র\u200d্যাংক কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the rank card",
    "⬇️ ব্যাজ সংগ্রহের কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the badge collection card",
    "⬇️ সার্টিফিকেট ডাউনলোড / শেয়ার": "⬇️ Download / share the certificate",
    "⬇️ পাসপোর্ট কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the passport card",
    "⬇️ স্কোর কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the score card",
    "⬇️ সেরা ছবির কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the best-photo card",
    "⬇️ ম্যাপ পোস্টার ডাউনলোড / শেয়ার": "⬇️ Download / share the map poster",
    "⬇️ ট্রিপ কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the trip card",
    "⬇️ প্যাকিং কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the packing card",
    "⬇️ অ্যালবাম কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the album card",
    "⬇️ ক্যাপশন কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the caption card",
    "📤 শেয়ার কার্ড ডাউনলোড / শেয়ার": "📤 Download / share the share card",
    "⬇️ পোস্টার ডাউনলোড / শেয়ার": "⬇️ Download / share the poster",
    "⬇️ চ্যালেঞ্জ কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the challenge card",
    "⬇️ সিনেমা কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the cinema card",
    "⬇️ মুড কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the mood card",
    "⬇️ লিগ কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the league card",
    "⬇️ উইশলিস্ট কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the wishlist card",
    "⬇️ ক্যালেন্ডার কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the calendar card",
    "⬇️ রিক্যাপ কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the recap card",
    "⬇️ সেরা গল্পের কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the best-story card",
    "🖼️ পোস্টার কার্ড বানান": "🖼️ Make a poster card",
    "🎨 পুরো পোস্টার টুল": "🎨 Full poster tool",
    # label / option
    "জায়গার নাম (নিজে লিখতে চাইলে)": "Place name (if you want to type it yourself)",
    "জেলা (নিজে লিখতে চাইলে)": "District (if you want to type it yourself)",
    "কোথায় (নিজে লিখতে চাইলে)": "Where (if you want to type it yourself)",
    "ছবি: নাম": "Photo: name",
    "কয় জন": "How many people", "কতজন যাবেন": "How many people are going",
    "সাশ্রয়ী": "Budget", "আরামদায়ক": "Comfortable",
    "রওনার সময়": "Departure time", "শুরুর তারিখ": "Start date",
    "শেষের তারিখ": "End date", "ছোট নোট": "Short note",
    "ছোট নোট (ঐচ্ছিক)": "Short note (optional)",
    "খুব সকাল (৭টা)": "Very early morning (7am)",
    "সকাল (১০টা)": "Morning (10am)", "দুপুর (১২টা)": "Noon (12pm)",
    "বিকেল (৩টা)": "Afternoon (3pm)", "সন্ধ্যা (৫টা)": "Evening (5pm)",
    "রাত (৮টা)": "Night (8pm)",
    "কোন ব্যাজ দেখবেন": "Which badges to show",
    "শুধু সংগ্রহ হয়েছে": "Only collected", "শুধু বাকি জেলা": "Only remaining districts",
    "সার্টিফিকেটে নাম": "Name on the certificate",
    "জেলা বাছুন": "Choose a district",
    "কোন মাসে গিয়েছিলেন": "Which month did you go",
    "কোন মাসে যাবেন?": "Which month will you go?",
    "পরিকল্পনার মাস": "Month of the plan",
    "কোথায় যেতে চান": "Where do you want to go",
    "জেলার পুলিশ সুপার (এসপি) কার্যালয়": "District Superintendent of Police (SP) office",
    "পয়েন্ট (১০০-এর মধ্যে)": "Points (out of 100)",
    "ঘোরা জায়গা": "Places visited", "ঘোরা জেলা": "Districts visited",
    "কতক্ষণ শেয়ার করবেন": "How long will you share",
    "ট্রিপ শেষ পর্যন্ত (১২ ঘণ্টা)": "Until the trip ends (12 hours)",
    "কার রিভিউ": "Whose review", "মতামত": "Opinion",
    "★★★★★ দারুণ": "★★★★★ Excellent", "★★★★☆ ভালো": "★★★★☆ Good",
    "★★★☆☆ মোটামুটি": "★★★☆☆ Average", "★★☆☆☆ খারাপ": "★★☆☆☆ Poor",
    "★☆☆☆☆ খুব খারাপ": "★☆☆☆☆ Very poor",
    "মেসেজ লিখুন": "Write a message", "মেসেজ": "Message",
    "সর্বোচ্চ বাজেট (প্রতি রাত)": "Maximum budget (per night)",
    "যেকোনো বাজেট": "Any budget",
    "৳২,০০০ পর্যন্ত": "Up to ৳2,000", "৳৪,০০০ পর্যন্ত": "Up to ৳4,000",
    "৳৭,০০০ পর্যন্ত": "Up to ৳7,000", "৳১২,০০০ পর্যন্ত": "Up to ৳12,000",
    "সাজান": "Sort", "কম দাম আগে": "Lowest price first",
    "বেশি দাম আগে": "Highest price first", "স্টার বেশি আগে": "Highest stars first",
    "কোন তারিখ থেকে": "From which date", "যাওয়ার তারিখ": "Travel date",
    "রাতের তারিখ": "Night date",
    "নিজের ছবি আপলোড করুন (সর্বোচ্চ ৪টি)": "Upload your own photos (up to 4)",
    "ছবি আপলোড করুন (সর্বোচ্চ ৬টি)": "Upload photos (up to 6)",
    "বেছে নেওয়া ছবির জায়গা": "Place of the chosen photo",
    "পোস্টারে নাম": "Name on the poster",
    "ঘোরা জেলার রঙ": "Colour of visited districts",
    "সঙ্গে কারা আছেন": "Who is with you",
    "নিজের জিনিস যোগ করুন": "Add your own item",
    "অ্যালবামের নাম": "Album name",
    "উজ্জ্বলতা": "Brightness", "কনট্রাস্ট": "Contrast",
    "রঙের গাঢ়ত্ব": "Colour saturation", "হ্যাশট্যাগ": "Hashtag",
    "থিম": "Theme", "🌙 রাত": "🌙 Night", "🏙️ শহর": "🏙️ City",
    "লেখার রঙ": "Text colour", "লোকেশন": "Location",
    "বাংলাদেশ ভ্রমণ": "Bangladesh travel",
    "ডেক": "Deck", "কেবিন": "Cabin",
    "নিজের ছবি (ফোনেই থাকবে)": "Your own photo (stays on your phone)",
    "নিজের ছবি (কার্ডের জন্য, ফোনেই থাকবে)": "Your own photo (for the card, stays on your phone)",
    "সিনেমার শিরোনাম": "Cinema title", "অভিনয়ে (নাম)": "Starring (name)",
    "ট্যাগ (কমা দিয়ে, সর্বোচ্চ ৩টি)": "Tags (comma-separated, up to 3)",
    "আনুমানিক খরচ (৳, ঐচ্ছিক)": "Approximate cost (৳, optional)",
    "কোথা থেকে শুরু": "Where to start from",
    "জায়গা বাছুন (ছবি ও নামের জন্য)": "Choose a place (for photo & name)",
    "জায়গা বাছুন (ছবির জন্য)": "Choose a place (for the photo)",
    "কবে যাবেন": "When will you go", "পছন্দ": "Preference",
    "নদী ও হাওর": "River & haor", "ইতিহাস ও ঐতিহ্য": "History & heritage",
    "খাবার": "Food", "ছবি তোলা": "Photography",
    "বাজেটের ধারণা": "Budget idea", "বলতে চাই না": "Prefer not to say",
    "কম বাজেট": "Low budget", "মাঝারি বাজেট": "Medium budget",
    "আরামদায়ক বাজেট": "Comfortable budget",
    "আপনার গল্প": "Your story", "লেখকের নাম": "Author's name",
    "গল্প": "Story", "যাতায়াত": "Transport",
    "চেকলিস্ট (প্রতি লাইনে একটা)": "Checklist (one per line)",
    "নোট": "Note", "গতি": "Speed", "ধীরে": "Slow",
    "স্বাভাবিক": "Normal", "একটু দ্রুত": "A bit fast",
    "খরচের নাম": "Expense name",
    # chip / ছোট নোট
    "📱 ছবি এই ফোনেই থাকবে": "📱 Your photo stays on this phone",
    "✨ সম্পূর্ণ ফ্রি": "✨ Completely free",
    "🆘 লগইন ছাড়াই · এক চাপে ৯৯৯": "🆘 No login needed · 999 in one tap",
    "📱 হিসাব এই ব্রাউজারে সেভ": "📱 The calculation is saved in this browser",
    "📅 লগইন ছাড়াই চলবে": "📅 Works without login",
    "🍽️ লগইন ছাড়াই চলবে": "🍽️ Works without login",
    "🎪 লগইন ছাড়াই চলবে": "🎪 Works without login",
    "🧭 লগইন ছাড়াই চলবে": "🧭 Works without login",
    "🎧 লগইন ছাড়াই চলবে": "🎧 Works without login",
    "🌐 লাইভ আবহাওয়া (Open-Meteo)": "🌐 Live weather (Open-Meteo)",
    "🌐 মেঘের লাইভ পূর্বাভাসসহ": "🌐 With live cloud forecast",
    "📱 ছবি ও ভোট এই ব্রাউজারে থাকে": "📱 Photos & votes stay in this browser",
    "📱 রিমাইন্ডার এই ব্রাউজারে সেভ": "📱 The reminder is saved in this browser",
    "🌅 আজকের চেক-ইন": "🌅 Today's check-in",
    "প্রতিদিন একবার, +৫ পয়েন্ট": "Once a day, +5 points",
    "🛶 টাঙ্গুয়ার হাওর": "🛶 Tanguar Haor", "⚓ পতেঙ্গা": "⚓ Patenga",
    # hub গ্রুপ / কার্ড ছোট লেখা
    "🧭 গ্রুপ ০১": "🧭 Group 01", "🌦️ গ্রুপ ০২": "🌦️ Group 02",
    "🏨 গ্রুপ ০৩": "🏨 Group 03", "📸 গ্রুপ ০৪": "📸 Group 04",
    "🏆 গ্রুপ ০৫": "🏆 Group 05",
    "প্ল্যান, রুট ও গাইড": "Plan, Routes & Guides",
    "আবহাওয়া, আকাশ ও নিরাপত্তা": "Weather, Sky & Safety",
    "ছবি, কার্ড ও গল্প": "Photos, Cards & Stories",
    "গ্রেড, র\u200d্যাংক ও খেলা": "Grade, Rank & Games",
    "বন্ধুদের সঙ্গে": "With Friends",
    "🧩 ১৫টি টুল": "🧩 15 tools", "🧩 ৬টি টুল": "🧩 6 tools",
    "🧩 ৩টি টুল": "🧩 3 tools", "🧩 ১৩টি টুল": "🧩 13 tools",
    "🧩 ১৪টি টুল": "🧩 14 tools", "🧩 ২টি টুল": "🧩 2 tools",
    "🧭 এই গ্রুপের টুল দেখুন →": "🧭 See tools in this group →",
    "🌦️ এই গ্রুপের টুল দেখুন →": "🌦️ See tools in this group →",
    "🏨 এই গ্রুপের টুল দেখুন →": "🏨 See tools in this group →",
    "📸 এই গ্রুপের টুল দেখুন →": "📸 See tools in this group →",
    "🏆 এই গ্রুপের টুল দেখুন →": "🏆 See tools in this group →",
    "⛴️ নদী ভ্রমণ প্ল্যান": "⛴️ River Travel Plan",
    "লঞ্চ রুট, ঘাট ও আনুমানিক খরচ": "Launch routes, ghats & approximate costs",
    "🎉 উৎসব ক্যালেন্ডার": "🎉 Festival Calendar",
    "ছুটি, লম্বা ছুটি ও কাউন্টডাউন": "Holidays, long weekends & countdown",
    "🧭 স্থানীয় গাইড": "🧭 Local Guide",
    "জেলার সব লিংক একসাথে": "All the district's links together",
    "বাংলায় গল্প শুনুন": "Listen to the story in Bangla",
    "🌦️ আবহাওয়া অ্যালার্ট": "🌦️ Weather Alert",
    "বৃষ্টি-ঝড়ের সতর্কতা": "Rain & storm warnings",
    "🌅 সূর্যোদয় টাইমার": "🌅 Sunrise Timer",
    "🔭 তারা দেখার ম্যাপ": "🔭 Star Map",
    "চাঁদ, মেঘ আর নক্ষত্রের খবর": "Moon, clouds & stars",
    "🆘 জরুরি SOS": "🆘 Emergency SOS",
    "এক চাপে ৯৯৯ ও লোকেশন": "999 & your location in one tap",
    "ইন্টারনেট ছাড়াই গাইড": "Guides without internet",
    "🏨 হোটেল তুলনা": "🏨 Hotel Comparison",
    "দাম পাশাপাশি দেখুন": "See prices side by side",
    "🧮 খরচ ভাগ": "🧮 Expense Split",
    "কে কাকে কত দেবেন": "Who pays whom, and how much",
    "ক্যামেরায় জায়গার গল্প": "The place's story in your camera",
    "ছবি দিলেই সাজেশন": "Suggestions from your photo",
    "📸 ছবি প্রতিযোগিতা": "📸 Photo Contest",
    "সাপ্তাহিক থিমে ছবি ও ভোট": "Weekly theme photos & votes",
    "সূর্যোদয়-সূর্যাস্তের সময় ও কাউন্টডাউন": "Sunrise & sunset times and countdown",
    # hub অ্যাকাউন্ট ম্যাপ ছোট টুকরো
    "ভ্রমণ গ্রেড": "Travel grade", "কুইজের স্কোর": "Quiz score",
    "ও খেলার ইতিহাস": "and game history", "কার্ডের হিস্ট্রি": "Card history",
    "ঘোরা জেলা, দেশ ও জেলার ছবি (": "Visited districts, countries & district photos (",
    "রিওয়ার্ড পয়েন্ট": "Reward points", "ক্যালেন্ডার": "Calendar",
    "রিভিউ": "Reviews", "ভ্রমণ গল্পের লেখা": "Travel story writing",
    "জেলা কুইজের স্কোর": "District quiz score",
    "ক্যাপশন কার্ডের সেটিং": "Caption card settings",
    "প্যাকিং লিস্টের টিক": "Packing list ticks",
    "ট্রিপ কার্ডের লেখা": "Trip card text",
    "সেরা ছবির ভোট-রেটিং": "Best photo votes & ratings",
    "সপ্তাহের সেরা গল্পের ভোট-রেটিং": "Weekly best story votes & ratings",
    "সব পোস্টে আমার স্টার রেটিং": "My star ratings on all posts",
    "জেলা পাসপোর্টের": "District passport", "স্ট্যাম্প,": "stamps,",
    "জেলা ব্যাজ": "District badges", "বছর ক্যালেন্ডার": "Year calendar",
    "ভ্রমণ সিনেমা কার্ডের": "Travel cinema card",
    "লেখা (ছবি ফোনেই থাকে)": "text (photo stays on your phone)",
    "কুইজ চ্যালেঞ্জের": "Quiz challenge", "খেলা ও স্কোর সেভ": "game & score saved",
    "(অনুমতিসহ)": "(with permission)",
    "র\u200d্যাংক বোর্ড ও": "Rank board and", "কুইজ লিগে": "in the quiz league",
    "নিজের অবস্থান": "your position",
    "পোস্টে স্টার রেটিং": "Star rating on posts",
    "দেওয়া, বদলানো ও সরানো": "give, change & remove",
    "ইমেইল কখনো নয়": "never your email",
    "অফলাইন প্যাক": "Offline pack", "ছবি প্রতিযোগিতার": "Photo contest",
    "ছবি-ভোট": "photo & votes", "খরচ ভাগের": "Expense split",
    "একটার সঙ্গে আরেকটা যুক্ত:": "How they connect:",
    "স্মার্ট টুলস কীভাবে কাজ করে?": "How do the smart tools work?",
    # placeholder / aria-label / alt
    "জায়গা, জেলা বা গাইড খুঁজুন": "Search a place, district or guide",
    "কক্সবাজার সমুদ্র সৈকত": "Cox's Bazar sea beach",
    "যেমন: ইমন": "e.g. Emon", "যেমন: নাসিম": "e.g. Nasim",
    "যেমন: কক্সবাজার, কলাতলী": "e.g. Cox's Bazar, Kolatoli",
    "যেমন: কক্সবাজার": "e.g. Cox's Bazar",
    "যেমন: ঢাকা": "e.g. Dhaka",
    "যেমন: কক্সবাজার ট্রিপ": "e.g. Cox's Bazar trip",
    "যেমন: সিলেট ট্রিপ": "e.g. Sylhet trip",
    "যেমন: কুয়াকাটা": "e.g. Kuakata",
    "যেমন: কক্সবাজার, বাংলাদেশ": "e.g. Cox's Bazar, Bangladesh",
    "যেমন: সেন্ট মার্টিন": "e.g. Saint Martin",
    "যেমন: হোটেল": "e.g. Hotel",
    "যেমন: বাসের টিকিট কাটা আছে": "e.g. Bus ticket is booked",
    "যেমন: সকালে গেলে ভিড় কম, সূর্যোদয়টা অসাধারণ।": "e.g. Less crowd in the morning, the sunrise is amazing.",
    "যেমন: শুক্রবার সকালে রওনা দেবো": "e.g. We leave on Friday morning",
    "যেমন: সমুদ্রের ধারে সেরা বিকেল": "e.g. The best afternoon by the sea",
    "যেমন: পরিবারসহ ৪ জন": "e.g. 4 people with family",
    "যেমন: সমুদ্রের কাছে দুইটা দিন": "e.g. Two days by the sea",
    "যেমন: বই, ওষুধের প্রেসক্রিপশন": "e.g. Book, medicine prescription",
    "যেমন: সমুদ্রের কাছে মনটা হালকা হয়ে যায়": "e.g. By the sea, the mind feels light",
    "যেমন: সমুদ্রের ধারে একদিন": "e.g. A day by the sea",
    "যেমন: রোমাঞ্চ, পরিবার, সূর্যাস্ত": "e.g. Adventure, family, sunset",
    "যেমন: মেঘের দেশে একটা সকাল": "e.g. A morning in the land of clouds",
    "যেমন: সমুদ্রের ধারে একটা সুন্দর বিকেল": "e.g. A beautiful afternoon by the sea",
    "যেমন: হোটেল নূরজাহান, জিন্দাবাজার": "e.g. Hotel Noorjahan, Zindabazar",
    "যেমন: সকাল ৭টার বাস, সায়েদাবাদ": "e.g. 7am bus, Sayedabad",
    "নিজের কথায় লিখুন — কী দেখলেন, কেমন লাগল, কী মনে থাকবে…": "Write in your own words — what you saw, how it felt, what you will remember…",
    "নিজের কথায় ছোট করে গল্পটা লিখুন…": "Write the story briefly in your own words…",
    "আর যা মনে রাখতে হবে…": "Anything else to remember…",
    "টিকিট\nহোটেল বুকিং\nপাওয়ার ব্যাংক\nছাতা": "Ticket\nHotel booking\nPower bank\nUmbrella",
    "AR পোস্টকার্ডের জায়গা": "AR postcard place",
    "ক্যামেরার ছবি": "Camera photo", "আপলোড করা ছবি": "Uploaded photo",
    "আপলোড করা ছবির প্রিভিউ": "Preview of the uploaded photo",
    "আমার বাংলাদেশ র\u200d্যাংক কার্ড": "My Bangladesh Rank card",
    "ভিড় দেখার জায়গা": "Place to check the crowd",
    "যাওয়ার সময়": "Time of travel", "ব্যাজ ফিল্টার": "Badge filter",
    "জেলা ব্যাজ সংগ্রহের শেয়ার কার্ড": "District badge collection share card",
    "৬৪ জেলা সার্টিফিকেট কার্ড": "64-District Certificate card",
    "স্ট্যাম্পের জেলা": "District for the stamp",
    "জেলা পাসপোর্ট শেয়ার কার্ড": "District passport share card",
    "জেলা কুইজ স্কোর কার্ড": "District quiz score card",
    "ছুটির ফিল্টার": "Holiday filter",
    "লোকেশন শেয়ারের সময়": "Location sharing duration",
    "রিভিউয়ের জায়গা": "Place for the review",
    "হোটেল সাজানো": "Sort hotels", "ইভেন্টের জেলা": "Event district",
    "আবহাওয়া রিপোর্টের জেলা": "Weather report district",
    "আমার সেরা ছবির কার্ড": "My best photo card",
    "অফলাইন প্যাকের জেলা": "Offline pack district",
    "ভ্রমণ প্যাকিং লিস্ট কার্ড": "Travel packing list card",
    "ছবি অ্যালবাম কার্ড": "Photo album card",
    "প্রতিযোগিতার ছবির প্রিভিউ": "Contest photo preview",
    "ফিল্টার বেছে নিন": "Choose a filter",
    "ফিল্টার দেওয়া ছবি": "Filtered photo",
    "লোকেশন ট্যাগের জায়গা": "Location tag place",
    "লোকেশন ট্যাগ দেওয়া ছবি": "Photo with location tag",
    "পোস্টারের থিম": "Poster theme",
    "ছবি থেকে পোস্টার কার্ড": "Photo to poster card",
    "ভ্রমণ কুইজ চ্যালেঞ্জ শেয়ার কার্ড": "Travel quiz challenge share card",
    "নদীপথের রুট": "River route", "যাত্রীর সংখ্যা": "Number of passengers",
    "ডেক না কেবিন": "Deck or cabin",
    "রুটের শুরু জেলা": "Route starting district",
    "তারা দেখার জেলা": "District for stargazing",
    "তারা দেখার তারিখ": "Stargazing date",
    "রাতের আকাশের নমুনা ছবি": "Sample photo of the night sky",
    "সূর্যোদয়ের জেলা": "Sunrise district",
    "সূর্যোদয়ের তারিখ": "Sunrise date",
    "সূর্যোদয় দেখার জনপ্রিয় জায়গা": "Popular sunrise spots",
    "সিনেমা কার্ডের জায়গা": "Cinema card place",
    "সঙ্গীর গন্তব্য জেলা": "Companion's destination district",
    "ভ্রমণের পছন্দ": "Travel preference",
    "ভ্রমণের মুড বাছুন": "Choose your travel mood",
    "ভ্রমণ কুইজ লিগ কার্ড": "Travel quiz league card",
    "ভ্রমণ গল্পের কার্ড": "Travel story card",
    "উইশলিস্টের জায়গা": "Wishlist place",
    "আমার ভ্রমণ উইশলিস্ট কার্ড": "My travel wishlist card",
    "ক্যালেন্ডারের বছর": "Calendar year",
    "ভ্রমণ বছর ক্যালেন্ডারের শেয়ার কার্ড": "Travel year calendar share card",
    "ভ্রমণ বছর রিক্যাপ কার্ড": "Travel year recap card",
    "ভয়েস গাইডের জায়গা": "Voice guide place",
    "ভয়েসের গতি": "Voice speed",
    "আবহাওয়ার জেলা": "Weather district",
    "সপ্তাহের সেরা গল্পের কার্ড": "Weekly best story card",
    "টুলের গ্রুপ": "Tool group",
    "আমার অ্যাকাউন্টে কী কী থাকে": "What stays in my account",
    # কুইজ ডেমো (অডিট ২০২৬-১২-২৫)
    "লগইন ছাড়াই আগে একটা নমুনা প্রশ্ন খেলে দেখুন — স্কোর সেভ হবে না।":
        "Try one sample question first, without logging in — the score is not saved.",
    "🎲 নমুনা প্রশ্ন খেলুন (লগইন ছাড়া)": "🎲 Play a sample question (no login)",
    "কুইজ খেলতে লগইন করুন": "Log in to play the quiz",
    # যোগাযোগ পেজের মেশানো বাক্য (অডিট 🟡)
    "ফর্মে কোনো সমস্যা হলে বা কয়েক দিনে উত্তর না পেলে সরাসরি ইমেইল করুন:":
        "If the form does not work, or you do not get a reply within a few days, email us directly:",
    "বার্তাটি ইমেইল হয়ে": "Your message will be emailed to",
    "-এ যাবে।": ".",
}
PHRASES.update(TOOL_UI_PHRASES)

TOOL_TEXT_PHRASES = {
    'কোথায় যাবেন, কবে যাবেন, কীভাবে যাবেন — যাত্রার আগের সব প্ল্যান একসাথে।': 'Where will you go, when will you go, how will you get there — all your pre-trip plans together.',
    'যেখানে যেতে চান, সেই জায়গাগুলো মাস ও আনুমানিক খরচসহ তালিকায় সাজিয়ে রাখুন। ঘোর…': 'Keep the places you want to visit in a list with the month and approximate cost. Tick them off when done…',
    'সমুদ্র, পাহাড়, শহর বা পরিবার — ভ্রমণের ধরন বাছলেই সেই অনুযায়ী গোছানোর তালিকা আ…': 'Sea, hill, city or family — pick your trip type and get a packing list to match…',
    'আজ আপনার মন কেমন? শান্ত, রোমাঞ্চ, পরিবার না বাজেট — মুড বাছলেই সেই অনুযায়ী জায়…': 'How is your mood today? Calm, adventure, family or budget — pick a mood and get places to match…',
    'কোথা থেকে কোথায় যাবেন বেছে নিন — আনুমানিক দূরত্ব, সময়, পথে পড়তে পারে এমন জেলা…': 'Choose where you are going from and to — approximate distance, time, districts on the way…',
    'লঞ্চের রুট বেছে ধাপে ধাপে পুরো প্ল্যান বানান — ঘাট, ছাড়ার সময়, যাত্রার সময় আর…': 'Pick a launch route and build the full plan step by step — ghat, departure time, journey time and…',
    'ঘোরা জায়গায় টিক দিলেই গ্রেড — সেখান থেকেই র\u200d্যাংক, সার্টিফিকেট, ম্যাপ পোস্টার আর রিক্যাপ তৈরি হয়।': 'Tick the places you have visited to get your grade — your rank, certificate, map poster and recap are made from it.',
    'বাজেট, দিন আর জায়গা বললেই দিন অনুযায়ী হোটেল, যাতায়াত, খাবার ও ঘোরাঘুরির পুরো …': 'Tell us your budget, days and place, and get a day-by-day plan with hotels, transport, food and sightseeing…',
    'নিজের ছবি দিয়ে কার্ড-পোস্টার বানিয়ে ফেসবুকে শেয়ার করুন — ছবি ফোনেই থাকে।': 'Make a card-poster with your own photo and share it on Facebook — your photo stays on your phone.',
    '৬৪ জেলার সবগুলোতে ঘোরা জায়গা টিক হলে নামসহ সম্মাননা সার্টিফিকেট পাবেন। সার্টিফি…': 'Tick visited places in all 64 districts to get an honour certificate with your name. The certifi…',
    'আসল ৬৪ জেলার ম্যাপে ঘোরা জেলাগুলো রঙে ভরে নিজের ম্যাপ পোস্টার বানান — নাম, ঘোরা …': 'Colour your visited districts on the real 64-district map and make your own map poster — name, visited…',
    'খোলা পাসপোর্টের মতো দুই পাতা — বামে আপনার নাম, ঘোরা জেলা, প্রোগ্রেস, গ্রেড ও পয়…': 'Two pages like an open passport — your name, visited districts, progress, grade and points on the left…',
    'ঘোরা জেলার রঙিন মেডেল ব্যাজ ফিতা ও মাস-বছরসহ জমবে, বাকি জেলার ধূসর “?” ব্যাজও দে…': 'Colourful medal badges for visited districts collect with ribbons and month-year; grey "?" badges for the rest too…',
    'এক বছরের সব ভ্রমণ এক কার্ডে — ১২ মাসের রঙিন কার্ডে কোন মাসে কোথায় গেছেন তা আসে …': "All of one year's travel on one card — a colourful 12-month card showing where you went each month…",
    'ভ্রমণ গ্রেডের আসল টিক থেকে আপনার গ্রেড, পয়েন্ট, ঘোরা জায়গা ও জেলা দেখুন। র\u200d্যা…': 'See your grade, points, visited places and districts from your real Travel Grade ticks. Ra…',
    'নিজের ছবি দিলেই ফিল্মের ফ্রেমে সিনেমার পোস্টারের মতো কার্ড — জায়গা ও তারিখের পি…': 'Your photo becomes a movie-poster-style card in a film frame — place and date pills…',
    'নিজের ছবি দিলেই সুন্দর ক্যাপশন, লোকেশন, তারিখ আর হ্যাশট্যাগসহ কার্ড তৈরি। পছন্দে…': 'Your photo becomes a card with a beautiful caption, location, date and hashtags. Choose your favourite…',
    'ছবির উপর রুট, তারিখ, আনুমানিক খরচ আর সঙ্গে কারা আছেন — সবসহ সুন্দর শেয়ার কার্ড …': 'A beautiful share card with the route, date, approximate cost and who is with you, all on your photo…',
    '৪টি ছবি থেকে সেরাটা বাছুন — নিজের ছবি আপলোড করতে পারেন (সর্বোচ্চ ৪টি, ছবি ফোনেই …': 'Pick the best of 4 photos — you can upload your own (up to 4, photos stay on your phone…',
    'নিজের ছবি দিলেই জায়গার নাম, লোকেশন আর উক্তিসহ পোস্টার কার্ড। থিম ও লেখার রঙ বদল…': 'Your photo becomes a poster card with the place name, location and a quote. Theme and text colour can be changed…',
    'জায়গা বেছে ক্যামেরা চালু করুন — পর্দায় জায়গার নাম, লোকেশন আর ছোট গল্প ভেসে উঠ…': 'Choose a place and turn on the camera — the place name, location and a short story appear on screen…',
    'পহেলা বৈশাখ, ঈদ, শীতের ছুটি আর সরকারি ছুটি একসাথে — পরের ছুটির কাউন্টডাউন আর লম্…': 'Pahela Baishakh, Eid, winter holidays and public holidays together — countdown to the next holiday and long…',
    'নিজের ছবিতে সূর্যাস্ত, সমুদ্র, পাহাড় বা সিনেমা ফিল্টার বসিয়ে এক ক্লিকে সুন্দর …': 'Put a sunset, sea, hill or cinema filter on your photo and make it beautiful in one click…',
    'এক বছরে নতুন ঘোরা জায়গা, জেলা, পাওয়া পয়েন্ট আর সেরা স্মৃতি এক কার্ডে। হিসাব আ…': 'New places and districts visited in one year, points earned and your best memory on one card. The count comes from…',
    'যাওয়ার আগে আবহাওয়া দেখুন, সূর্যোদয়-তারা দেখার সময় জানুন, বিপদে SOS।': 'Check the weather before you go, know sunrise and stargazing times, and SOS in an emergency.',
    'জেলা বাছলেই এখনকার তাপমাত্রা, বৃষ্টির সম্ভাবনা, বাতাস আর আজ-কালকের সতর্কতা — যাও…': 'Pick a district for the current temperature, chance of rain, wind and today-tomorrow warnings — before you go…',
    'যাওয়ার আগে জেলার তাপমাত্রা, বৃষ্টির সম্ভাবনা, বাতাস আর সূর্যোদয়-সূর্যাস্ত দেখে…': "Check the district's temperature, chance of rain, wind and sunrise-sunset before you go…",
    'জেলা ও তারিখ বাছলেই সূর্যোদয়-সূর্যাস্তের আনুমানিক সময়, গোল্ডেন আওয়ার আর লাইভ …': 'Pick a district and date for approximate sunrise-sunset times, golden hour and a live countdown…',
    'কোন রাতে তারা সবচেয়ে ভালো দেখা যাবে? চাঁদের আলো, মেঘের পূর্বাভাস আর এই মাসে আকা…': 'Which night will the stars look best? Moonlight, cloud forecast and which constellations are in the sky this month…',
    'যাওয়ার আগে জেলা বেছে অফলাইন প্যাক সেভ করে রাখুন — জেলা গাইড, জায়গার গাইড, ম্যা…': 'Before you go, pick a district and save an offline pack — district guide, place guides, maps…',
    'বিপদে এক চাপে কল করুন, নিজের লোকেশন পাঠান, কাছের হাসপাতাল খুঁজুন।…': 'In an emergency, call in one tap, send your location, find a nearby hospital.…',
    'থাকার জায়গা বাছুন, বন্ধুদের খরচ ভাগ করুন, বাজেট পেরোলেই খবর পান।': 'Choose where to stay, split costs with friends, and get alerted when you cross your budget.',
    'জেলা ও বাজেট বেছে হোটেল দেখুন, পছন্দের সর্বোচ্চ ৩টা যোগ করে পাশাপাশি তুলনা করুন …': 'Pick a district and budget to see hotels, add up to 3 favourites and compare them side by side…',
    'মোট বাজেট আর একে একে খরচ লিখুন — ৭০%, ৯০% ও ১০০% পেরোলেই প্রোগ্রেস বার ও অ্যালার…': 'Write your total budget and each expense — progress bar and alerts at 70%, 90% and 100%…',
    'ট্রিপের কথা আর লাইভ লোকেশন — শুধু আমন্ত্রিত, লগইন করা বন্ধুদের সঙ্গে।': 'Trip talk and live location — only with invited, logged-in friends.',
    '👨\u200d👩\u200d👧\u200d👦 গ্রুপ ট্রিপ ও ডায়েরি →': '👨\u200d👩\u200d👧\u200d👦 Group trip & diary →',
    'কে কত টাকা দিয়েছেন লিখুন — মোট খরচ, জনপ্রতি ভাগ আর কে কাকে কত দেবেন, হিসাব নিজে…': 'Write who paid how much — total cost, per-person share and who pays whom, worked out for you…',
    '🔐 লেখা অ্যাকাউন্টে সেভ · 📱 ছবি ফোনেই থাকবে · খরচ আনুমানিক': '🔐 Writing saved to your account · 📱 Photo stays on your phone · Costs are approximate',
    'নিজের বাজেট (ঐচ্ছিক, ৳)': 'Your own budget (optional, ৳)',
    'বাজেট, দিন আর জায়গা বললেই দিন অনুযায়ী হোটেল, যাতায়াত, খাবার ও ঘোরাঘুরির পুরো প্ল্যান সাজিয়ে দেবে। কোনো বাইরের API লাগে না — সাইটের নিজের জায়গা ও হোটেলের তথ্য থেকেই হিসাব হয়, সব খরচ আনুমানিক।': "Tell us your budget, days and place, and get a full day-by-day plan with hotels, transport, food and sightseeing. No outside API is needed — it is worked out from this site's own place and hotel information, and all costs are approximate.",
    '🧮 খরচ আনুমানিক — যাওয়ার আগে যাচাই করুন': '🧮 Costs are approximate — verify before you go',
    'জায়গা বেছে ক্যামেরা চালু করুন — পর্দায় জায়গার নাম, লোকেশন আর ছোট গল্প ভেসে উঠবে। ক্যামেরা না থাকলে ছবি আপলোড করুন। ছবি সার্ভারে যায় না।': 'Choose a place and turn on the camera — the place name, location and a short story appear on screen. If you have no camera, upload a photo. Your photo is never sent to a server.',
    'ভ্রমণ গ্রেডের আসল টিক থেকে আপনার গ্রেড, পয়েন্ট, ঘোরা জায়গা ও জেলা দেখুন। র\u200d্যাংক বোর্ডে যোগ দেওয়া থাকলে সাপ্তাহিক ও সবমিলিয়ে অবস্থানও আসবে — বানানো র\u200d্যাংক দেখানো হয় না।': 'See your grade, points, visited places and districts from your real Travel Grade ticks. If you have joined the rank board, your weekly and overall position appears too — no made-up rank is shown.',
    '🔐 গ্রেড অ্যাকাউন্ট থেকে · বোর্ডে যোগ দিলে নাম-ছবি-পয়েন্ট সবাই দেখবে': '🔐 Grade from your account · If you join the board, everyone sees your name, photo and points',
    'ট্রিপের তারিখ বন্ধুদের এক ক্লিকে পাঠান — লিংক খুললেই ট্রিপটা দেখা যাবে, Google Calendar বা ফোনের ক্যালেন্ডার ফাইলেও যোগ করা যাবে।': 'Send your trip dates to friends in one click — opening the link shows the trip, and it can be added to Google Calendar or a phone calendar file.',
    '🔐 অ্যাকাউন্টে সেভ · 🔗 লিংকে বন্ধুদের পাঠান': '🔐 Saved to your account · 🔗 Send to friends by link',
    'লিংকের ভেতরেই ট্রিপের তথ্য থাকে — শুধু পরিচিত বন্ধুদের পাঠান। ক্যালেন্ডার ফাইলে আগের দিনের রিমাইন্ডারও থাকে।': 'The trip information is inside the link itself — send it only to friends you know. The calendar file also has a reminder for the day before.',
    'জায়গা, তারিখ আর সময় বাছলেই কতটা ভিড় হতে পারে তার আনুমানিক ধারণা — কখন গেলে কম ভিড় পাবেন, বুঝে নিন।': 'Pick a place, date and time for an approximate idea of how crowded it may be — work out when to go for less crowd.',
    '👥 আনুমানিক ধারণা — লাইভ তথ্য নয়': '👥 An approximate idea — not live information',
    'ঘোরা জেলার রঙিন মেডেল ব্যাজ ফিতা ও মাস-বছরসহ জমবে, বাকি জেলার ধূসর “?” ব্যাজও দেখা যাবে — মোট ৬৪ জেলা। ব্যাজ আসে আসল তথ্য থেকে: প্রোফাইলের ঘোরা জেলা, ভ্রমণ গ্রেডের টিক (তারিখসহ) আর জেলা পাসপোর্টের স্ট্যাম্প — বানানো ব্যাজ দেখানো হয় না। সংগ্রহের কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন…': 'Colourful medal badges for visited districts collect with ribbons and month-year, and grey "?" badges show for the remaining districts — 64 districts in total. Badges come from real information: your profile\'s visited districts, Travel Grade ticks (with dates) and district passport stamps — no made-up badges are shown. Download the collection card and share it on Facebook…',
    '🔐 ব্যাজ অ্যাকাউন্টের ঘোরা জেলা ও গ্রেডের টিক থেকে তৈরি': "🔐 Badges are made from your account's visited districts and grade ticks",
    '💾 কার্ডের নাম এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে। ব্যাজ নিজে নিজে আসে ঘোরা জেলা থেকে।': '💾 The card name is saved in this browser — log in and it is saved to your account too. Badges come automatically from visited districts.',
    '৬৪ জেলার সবগুলোতে ঘোরা জায়গা টিক হলে নামসহ সম্মাননা সার্টিফিকেট পাবেন। শেষ না হলে অগ্রগতির কার্ড দেখাবে — সম্পন্ন বলে দাবি করা হবে না।': 'Tick visited places in all 64 districts to get an honour certificate with your name. If you have not finished, it shows a progress card — it will not claim completion.',
    '🔐 গ্রেড অ্যাকাউন্ট থেকে তৈরি হয়': '🔐 Made from your account grade',
    'খোলা পাসপোর্টের মতো দুই পাতা — বামে আপনার নাম, ঘোরা জেলা, প্রোগ্রেস, গ্রেড ও পয়েন্ট; ডানে ঘোরা জেলার গোল স্ট্যাম্প মাস-বছরসহ। স্ট্যাম্প আসে আসল তথ্য থেকে: প্রোফাইলের ঘোরা জেলা, ভ্রমণ গ্রেডের টিক (তারিখসহ), আর নিচে নিজে যোগ করা স্ট্যাম্প — বানানো জেলা দেখানো হয় না। পাসপোর্ট কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন —…': "Two pages like an open passport — your name, visited districts, progress, grade and points on the left; round stamps for visited districts with month-year on the right. Stamps come from real information: your profile's visited districts, Travel Grade ticks (with dates), and stamps you add below yourself — no made-up districts are shown. Download the passport card and share it on Facebook —…",
    '🔐 স্ট্যাম্প অ্যাকাউন্টের ঘোরা জেলা ও গ্রেডের টিক থেকে · নিজের স্ট্যাম্প অ্যাকাউন্টে সেভ': "🔐 Stamps from your account's visited districts and grade ticks · Your own stamps saved to your account",
    '💾 নিজের স্ট্যাম্প ও নাম এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Your own stamps and name are saved in this browser — log in and they are saved to your account too.',
    'সাইটের আসল জায়গার ছবি দেখে বলুন — এটি কোন জেলায়? ১০ প্রশ্নের রাউন্ড, ধারা 🔥 আর সেরা স্কোর সেভ থাকবে। উত্তরের পর জায়গার গাইডের লিংকও পাবেন। সাজেক ও বান্দরবান কুইজে রাখা হয়নি।': 'Look at a real place photo from this site and say — which district is it in? A 10-question round, a 🔥 streak and your best score are saved. After answering, you also get a link to the place guide. Sajek and Bandarban are not kept in the quiz.',
    '🔐 স্কোর অ্যাকাউন্টে সেভ (লগইন থাকলে)': '🔐 Score saved to your account (when logged in)',
    '💾 উইশলিস্ট, ক্যাপশনের সেটিং ও জেলা কুইজের স্কোর এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Your wishlist, caption settings and district quiz score are saved in this browser — log in and they are saved to your account too.',
    'বিপদে এক চাপে ৯৯৯-এ কল করুন, নিজের লোকেশন পাঠান আর কাছের হাসপাতাল খুঁজুন — জরুরি মুহূর্তে দ্রুত সাহায্যের জন্য।': 'In an emergency, call 999 in one tap, send your location and find a nearby hospital — for fast help when it matters.',
    'বিপদে এক চাপে কল করুন, নিজের লোকেশন পাঠান, কাছের হাসপাতাল খুঁজুন।': 'In an emergency, call in one tap, send your location, find a nearby hospital.',
    'লোকেশন শুধু আপনি পাঠালেই যাবে — আমরা সেভ রাখি না। সব জরুরি নম্বর দেখতে': 'Your location only goes when you send it — we do not save it. To see all emergency numbers, visit the',
    'কে কত টাকা দিয়েছেন লিখুন — মোট খরচ, জনপ্রতি ভাগ আর কে কাকে কত দেবেন, হিসাব নিজে নিজে হবে।': 'Write who paid how much — total cost, per-person share and who pays whom, worked out automatically.',
    'হিসাব এই ব্রাউজারেই সেভ থাকে, সার্ভারে যায় না।': 'The calculation is saved in this browser only; it does not go to a server.',
    'পহেলা বৈশাখ, ঈদ, শীতের ছুটি আর সরকারি ছুটি একসাথে — পরের ছুটির কাউন্টডাউন আর লম্বা ছুটির প্ল্যানসহ।': 'Pahela Baishakh, Eid, winter holidays and public holidays together — with a countdown to the next holiday and long-holiday plans.',
    'জেলা বাছলেই সেই জেলার বিখ্যাত খাবার, কোথায় পাবেন আর কোন মৌসুমে ভালো — সঙ্গে জিআই পণ্যের চিহ্ন।': 'Pick a district for its famous food, where to find it and which season is best — with GI product marks.',
    '🍽️ মানচিত্রে সব জেলার খাবার দেখুন →': "🍽️ See every district's food on the map →",
    'নিজের গ্রেড দিয়ে সুন্দর চ্যালেঞ্জ কার্ড বানান আর লিংক পাঠান — বন্ধু লিংক খুলে নিজের গ্রেড দিলেই দুজনের তুলনা ও বিজয়ী দেখা যাবে।': 'Make a beautiful challenge card with your grade and send the link — when your friend opens it and enters their grade, you see the comparison and the winner.',
    'নিজের ভ্রমণ গ্রেড, পয়েন্ট আর ঘোরা জায়গা দিয়ে বন্ধুকে চ্যালেঞ্জ পাঠান — বন্ধু লিংক খুলে নিজের তথ্য দিলেই তুলনা দেখা যাবে।': 'Send a challenge to a friend with your travel grade, points and visited places — when your friend opens the link and enters their information, you see the comparison.',
    'ট্রিপে বন্ধুদের সঙ্গে এক ম্যাপে অবস্থান দেখুন। রুম বানিয়ে আমন্ত্রণ লিংক পাঠান — বন্ধু লগইন করে অনুমতি দিলেই দুজনের লাইভ অবস্থান দেখা যাবে।': "See everyone's position on one map with friends on a trip. Create a room and send the invite link — when your friend logs in and gives permission, you both see live positions.",
    '👤 লগইন + অনুমতি লাগবে · শেয়ার বন্ধ করলেই অবস্থান মুছে যায়': '👤 Login + permission needed · Position is deleted when sharing stops',
    '🔒 শুধু আমন্ত্রিত বন্ধুরাই (রুম কোড জানা, লগইন করা) আপনার অবস্থান দেখতে পারবেন। শেয়ার বন্ধ করলেই অবস্থান মুছে যাবে। লিংক অপরিচিত কাউকে পাঠাবেন না।': '🔒 Only invited friends (who know the room code and are logged in) can see your position. When sharing stops, the position is deleted. Do not send the link to strangers.',
    'ট্রিপের সব কথা এক জায়গায় — রুম বানিয়ে আমন্ত্রণ লিংক পাঠান, বন্ধুরা লগইন করে এ…': 'All your trip talk in one place — create a room and send the invite link, friends log in and…',
    'নিজের বা বন্ধুর ভ্রমণ অভিজ্ঞতা রেটিংসহ লিখে রাখুন, লিংক পাঠালে বন্ধুর সংগ্রহেও যোগ হবে। বানানো রিভিউ দেখানো হয় না।': "Write down your own or a friend's travel experience with a rating; sending the link adds it to your friend's collection too. No made-up reviews are shown.",
    '🔐 অ্যাকাউন্টে সেভ · 🔗 লিংকে বন্ধুর রিভিউ যোগ হয়': "🔐 Saved to your account · 🔗 A friend's review is added by link",
    '💾 ক্যালেন্ডার, বাজেট ও রিভিউ এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Calendar, budget and reviews are saved in this browser — log in and they are saved to your account too.',
    'ট্রিপের সব কথা এক জায়গায় — রুম বানিয়ে আমন্ত্রণ লিংক পাঠান, বন্ধুরা লগইন করে একই রুমে চ্যাট করবে। প্রোফাইল ছবি ও নামসহ মেসেজ আসবে, নিজের মেসেজ মুছতেও পারবেন।': 'All your trip talk in one place — create a room and send the invite link, and friends log in and chat in the same room. Messages come with profile photo and name, and you can delete your own messages.',
    '👤 লগইন লাগবে · শুধু আমন্ত্রিত বন্ধুরা': '👤 Login needed · Invited friends only',
    'নতুন রুম বানান অথবা বন্ধুর দেওয়া রুম কোড বসিয়ে যোগ দিন।': 'Create a new room, or join by entering the room code your friend gave you.',
    'চ্যাট করতে লগইন লাগবে। আমন্ত্রণ লিংক/রুম কোড শুধু পরিচিত বন্ধুদেরই পাঠান — কোড জানলে লগইন করা যে কেউ রুমে ঢুকতে পারবে। ব্যক্তিগত তথ্য (পাসওয়ার্ড, বিকাশ পিন) চ্যাটে দেবেন না।': 'You need to log in to chat. Send the invite link/room code only to friends you know — anyone logged in who knows the code can enter the room. Do not share personal information (password, bKash PIN) in chat.',
    'ট্রিপে বন্ধুদের সঙ্গে এক ম্যাপে অবস্থান দেখুন। রুম বানিয়ে আমন্ত্রণ লিংক পাঠান —…': "See everyone's position on one map with friends on a trip. Create a room and send the invite link —…",
    'জেলা ও বাজেট বেছে হোটেল দেখুন, পছন্দের সর্বোচ্চ ৩টা যোগ করে পাশাপাশি তুলনা করুন — দাম, এলাকা, ফোন আর ম্যাপ একসাথে।': 'Pick a district and budget to see hotels, add up to 3 favourites and compare them side by side — price, area, phone and map together.',
    '🏨 দাম আনুমানিক — বুকের আগে ফোনে যাচাই করুন': '🏨 Prices are approximate — verify by phone before booking',
    '৳২,০০০ পর্যন্ত': 'Up to ৳2,000',
    '৳৪,০০০ পর্যন্ত': 'Up to ৳4,000',
    '৳৭,০০০ পর্যন্ত': 'Up to ৳7,000',
    '৳১২,০০০ পর্যন্ত': 'Up to ৳12,000',
    'দাম আনুমানিক ও মৌসুম অনুযায়ী বদলায় — বুক করার আগে ফোনে যাচাই করে নিন। সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ; সেখানকার হোটেলে এখন বুক/টাকা দেবেন না। সব হোটেল দেখতে': 'Prices are approximate and change with the season — verify by phone before booking. Sajek is currently closed to tourists; do not book or pay hotels there now. To see all hotels, visit the',
    'ভ্রমণের তারিখের আশেপাশে সরকারি ছুটি ও উৎসবের দিন কোনগুলো, আর সেই জেলায় গেলে কী দেখবেন — একসাথে দেখুন।': 'See which public holidays and festival days fall around your travel dates, and what to see in that district — together.',
    'জেলা বাছলেই সেই জেলার গাইড, দর্শনীয় জায়গা, হোটেল আর খাবারের লিংক একসাথে — সঙ্গে গাইড নেওয়ার আগে যাচাইয়ের তালিকা।': 'Pick a district for its guide, places to visit, hotel and food links together — with a checklist to verify before taking a guide.',
    'আমরা এখনো যাচাই করা ব্যক্তিগত গাইডের তালিকা প্রকাশ করিনি — তাই কারো নাম/রেটিং বানিয়ে দেখাই না। গাইড নিলে পরিচয়, মোট খরচ ও সময় আগেই লিখিতভাবে ঠিক করুন, অগ্রিম টাকা সাবধানে দিন। আপনি স্থানীয় গাইড হলে বা গাইড খুঁজলে': "We have not yet published a list of verified personal guides — so we do not show anyone's made-up name/rating. If you take a guide, fix their identity, total cost and time in writing beforehand, and be careful with advance money. If you are a local guide or are looking for one, let us know via the",
    'থেকে জানান — যাচাইয়ের পর তালিকায় যোগ করা হবে।': 'page — after verification it will be added to the list.',
    'যাওয়ার আগে জেলার তাপমাত্রা, বৃষ্টির সম্ভাবনা, বাতাস আর সূর্যোদয়-সূর্যাস্ত দেখে নিন। আগামী ১৫ দিনের যেকোনো তারিখ বাছা যাবে।': "Check the district's temperature, chance of rain, wind and sunrise-sunset before you go. You can pick any date in the next 15 days.",
    '৪টি ছবি থেকে সেরাটা বাছুন — নিজের ছবি আপলোড করতে পারেন (সর্বোচ্চ ৪টি, ছবি ফোনেই থাকবে), রেটিং দিন, আর ভোটের লিংক বন্ধুদের পাঠান। বন্ধু বেছে ফেরত লিংক পাঠালেই ভোট যোগ হবে। সেরা ছবির কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন। লগইন থাকলে জায়গা, ক্যাপশন, রেটিং ও ভোট…': 'Pick the best of 4 photos — you can upload your own (up to 4, photos stay on your phone), give ratings, and send the voting link to friends. When a friend chooses and sends back the return link, the vote is added. Download the best-photo card and share it on Facebook. When logged in, place, caption, ratings and votes…',
    '🔐 ভোট-রেটিং অ্যাকাউন্টে সেভ · 📱 ছবি ফোনেই থাকবে · 🔗 ভোটের লিংক': '🔐 Votes & ratings saved to your account · 📱 Photos stay on your phone · 🔗 Voting link',
    '💾 জায়গা, ক্যাপশন, রেটিং ও ভোট এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে। নিজের ছবি ফোনেই থাকে।': '💾 Place, caption, ratings and votes are saved in this browser — log in and they are saved to your account too. Your own photos stay on your phone.',
    'আসল ৬৪ জেলার ম্যাপে ঘোরা জেলাগুলো রঙে ভরে নিজের ম্যাপ পোস্টার বানান — নাম, ঘোরা জেলা আর বাংলাদেশ সম্পন্ন শতাংশসহ ডাউনলোড করে শেয়ার করুন।': 'Colour your visited districts on the real 64-district map and make your own map poster — download and share it with your name, visited districts and your Bangladesh completion percentage.',
    '🔐 ঘোরা জেলা অ্যাকাউন্ট থেকে আসে': '🔐 Visited districts come from your account',
    '💾 মুড ও ম্যাপের সেটিং এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Mood and map settings are saved in this browser — log in and they are saved to your account too.',
    'ছবির উপর রুট, তারিখ, আনুমানিক খরচ আর সঙ্গে কারা আছেন — সবসহ সুন্দর শেয়ার কার্ড বানান। নিজের ছবি দিতে পারেন, ছবি ফোনেই থাকবে। খরচ নিজে না দিলে গাইডের আনুমানিক খরচ আসবে।': "Make a beautiful share card with the route, date, approximate cost and who is with you, all on your photo. You can use your own photo; it stays on your phone. If you do not enter a cost, the guide's approximate cost appears.",
    '💾 প্যাকিংয়ের টিক ও ট্রিপ কার্ডের লেখা এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Packing ticks and trip card text are saved in this browser — log in and they are saved to your account too.',
    'যাওয়ার আগে জেলা বেছে অফলাইন প্যাক সেভ করে রাখুন — জেলা গাইড, জায়গার গাইড, ম্যাপ, খাবার ম্যাপ ও জরুরি নম্বর ইন্টারনেট ছাড়াই এই ব্রাউজারে খুলবে।': 'Before you go, pick a district and save an offline pack — the district guide, place guides, map, food map and emergency numbers will open in this browser without internet.',
    '📱 অফলাইন প্যাক এই ব্রাউজারে সেভ': '📱 Offline pack saved in this browser',
    'ব্রাউজারের ডেটা মুছলে অফলাইন সেভও মুছে যাবে। যাত্রার আগে সর্বশেষ তথ্য যাচাই করে নিন।': 'If you clear your browser data, the offline save is deleted too. Verify the latest information before your journey.',
    'সমুদ্র, পাহাড়, শহর বা পরিবার — ভ্রমণের ধরন বাছলেই সেই অনুযায়ী গোছানোর তালিকা আসবে। টিক দিলে প্রোগ্রেস বার বাড়বে, নিজের জিনিসও যোগ করা যাবে। লগইন থাকলে টিক অ্যাকাউন্টে সেভ থাকবে।': 'Sea, hill, city or family — pick your trip type and get a packing list to match. Ticking items grows the progress bar, and you can add your own items. When logged in, ticks stay saved to your account.',
    '🔐 টিক অ্যাকাউন্টে সেভ (লগইন থাকলে)': '🔐 Ticks saved to your account (when logged in)',
    'ট্রিপের সর্বোচ্চ ৬টি ছবি এক সুন্দর অ্যালবাম কার্ডে সাজিয়ে ডাউনলোড/শেয়ার করুন। ছবি ফোনেই থাকে, সার্ভারে যায় না।': 'Arrange up to 6 trip photos on one beautiful album card and download/share it. Photos stay on your phone; they do not go to a server.',
    'নিজের ছবি দিলেই সুন্দর ক্যাপশন, লোকেশন, তারিখ আর হ্যাশট্যাগসহ কার্ড তৈরি। পছন্দের ক্যাপশন বাছুন বা নতুন ক্যাপশন আনুন — ছবি ফোনেই থাকবে।': 'Your photo becomes a card with a beautiful caption, location, date and hashtags. Choose a favourite caption or get a new one — your photo stays on your phone.',
    '🔐 সেটিং অ্যাকাউন্টে সেভ · 📱 ছবি ফোনেই থাকবে': '🔐 Settings saved to your account · 📱 Photo stays on your phone',
    'প্রতি সপ্তাহে নতুন থিম — নিজের সেরা ভ্রমণের ছবি জমা দিন, ভোট দিন, আর শেয়ার কার্ড বানিয়ে ফেসবুকে পোস্ট করুন।': 'A new theme every week — submit your best travel photo, vote, and make a share card to post on Facebook.',
    'ছবি ও ভোট এখন এই ব্রাউজারেই সেভ থাকে, সার্ভারে যায় না। শেয়ার কার্ড ফেসবুক গ্রুপে পোস্ট করলে বন্ধুরা সেখানেই ভোট দিতে পারবে। নিজের তোলা ছবিই জমা দিন।': 'Photos and votes are saved in this browser for now; they do not go to a server. If you post the share card in the Facebook group, friends can vote there. Submit only photos you took yourself.',
    'নিজের ছবিতে সূর্যাস্ত, সমুদ্র, পাহাড় বা সিনেমা ফিল্টার বসিয়ে এক ক্লিকে সুন্দর করুন — তারপর ডাউনলোড/শেয়ার। ছবি আপনার ফোনেই থাকবে।': 'Put a sunset, sea, hill or cinema filter on your photo and make it beautiful in one click — then download/share. Your photo stays on your phone.',
    'নিজের ছবিতে জায়গার নাম, জেলা, তারিখ ও হ্যাশট্যাগ বসিয়ে ডাউনলোড/শেয়ার করুন। ছবি ফোনেই থাকে, সার্ভারে যায় না।': 'Put the place name, district, date and hashtags on your photo and download/share it. Your photo stays on your phone; it does not go to a server.',
    'নিজের ছবি দিলেই জায়গার নাম, লোকেশন আর উক্তিসহ পোস্টার কার্ড। থিম ও লেখার রঙ বদলানো যাবে। ছবি ফোনেই থাকে। আরও ফন্ট-লেআউট চাইলে পুরো পোস্টার টুল ব্যবহার করুন।': 'Your photo becomes a poster card with the place name, location and a quote. Theme and text colour can be changed. Your photo stays on your phone. For more fonts and layouts, use the full poster tool.',
    '💾 নাম ও পোস্টারের সেটিং এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Name and poster settings are saved in this browser — log in and they are saved to your account too.',
    'জায়গার ছবি আপলোড করুন — সাইটের ২৮২টি জায়গার ছবির সঙ্গে মিলিয়ে সবচেয়ে কাছাকাছি জায়গাগুলো সাজেশন দেবে, গাইডের লিংকসহ। ছবি আপনার ফোনেই থাকবে।': "Upload a photo of a place — it is matched against this site's 282 place photos and suggests the closest places, with guide links. Your photo stays on your phone.",
    'বন্ধু বনাম বন্ধু — সাইটের নিজের ৪৭৯টি প্রশ্ন থেকে ১০টি প্রশ্ন, ২ মিনিট। নিজে খেলে চ্যালেঞ্জ লিংক বন্ধুকে পাঠান; বন্ধু হুবহু একই ১০টি প্রশ্ন একই অপশন-ক্রমে খেলে ফেরত লিংক পাঠালেই দুজনের স্কোর VS প্যানেলে ও শেয়ার কার্ডে দেখা যাবে — কে বেশি জানে বাংলাদেশ? লগইন থাকলে নাম, ছবি ও চ্যালেঞ্জের ইতিহাস অ্যাকাউন্টে সেভ…': "Friend vs friend — 10 questions from this site's own 479 questions, in 2 minutes. Play yourself and send the challenge link to a friend; when your friend plays exactly the same 10 questions in the same option order and sends back the return link, both scores appear on the VS panel and share card — who knows Bangladesh better? When logged in, name, photo and challenge history are saved to your account…",
    '🔐 ইতিহাস অ্যাকাউন্টে সেভ (লগইন থাকলে) · 🔗 চ্যালেঞ্জ লিংক বন্ধুকে পাঠান': '🔐 History saved to your account (when logged in) · 🔗 Send the challenge link to a friend',
    '💾 নাম ও চ্যালেঞ্জের ইতিহাস এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Name and challenge history are saved in this browser — log in and they are saved to your account too.',
    'লঞ্চের রুট বেছে ধাপে ধাপে পুরো প্ল্যান বানান — ঘাট, ছাড়ার সময়, যাত্রার সময় আর আনুমানিক খরচসহ। তথ্য সাইটের লঞ্চ পেজ থেকেই আসে।': "Pick a launch route and build the full plan step by step — with ghat, departure time, journey time and approximate cost. The information comes from this site's launch page.",
    '⛴️ ভাড়া আনুমানিক — ঘাটে যাচাই করুন': '⛴️ Fares are approximate — verify at the ghat',
    'কোথা থেকে কোথায় যাবেন বেছে নিন — আনুমানিক দূরত্ব, সময়, পথে পড়তে পারে এমন জেলা আর গন্তব্যের দর্শনীয় জায়গা একসাথে দেখুন।': 'Choose where you are going from and to — see the approximate distance, time, districts that may fall on the way, and places to visit at the destination, together.',
    '🗺️ দূরত্ব-সময় আনুমানিক — যাচাই করুন': '🗺️ Distance & time are approximate — please verify',
    'কোন রাতে তারা সবচেয়ে ভালো দেখা যাবে? চাঁদের আলো, মেঘের পূর্বাভাস আর এই মাসে আকাশে কোন নক্ষত্র থাকবে — একসাথে দেখুন।': 'Which night will the stars look best? See moonlight, cloud forecast and which constellations will be in the sky this month — together.',
    'তারা দেখার ভালো জায়গা: সেন্ট মার্টিন, টাঙ্গুয়ার হাওর, নিঝুম দ্বীপ, কুয়াকাটা, সুন্দরবনের আশপাশ — শহরের আলো থেকে যত দূরে, তত ভালো।': 'Good places for stargazing: Saint Martin, Tanguar Haor, Nijhum Island, Kuakata, around the Sundarbans — the farther from city lights, the better.',
    'জেলা ও তারিখ বাছলেই সূর্যোদয়-সূর্যাস্তের আনুমানিক সময়, গোল্ডেন আওয়ার আর লাইভ কাউন্টডাউন — ছবি তোলার সেরা মুহূর্ত মিস হবে না।': 'Pick a district and date for approximate sunrise-sunset times, golden hour and a live countdown — you will not miss the best moment for photos.',
    'নিজের ছবি দিলেই ফিল্মের ফ্রেমে সিনেমার পোস্টারের মতো কার্ড — জায়গা ও তারিখের পিল, গ্লো-রিংসহ প্লে বাটন, বড় শিরোনাম, সোনালি বাঁকা দাগ, “অভিনয়ে” নাম, ট্যাগ আর নিচে আনুমানিক খরচ-দিন-শুরুর জায়গার গ্লাস স্ট্যাট বার। নিজের ছবি না দিলে বেছে নেওয়া জায়গার আসল ছবি (ক্রেডিটসহ) বসবে; ছবি ফোনেই থাকবে। কার্ড ডাউনলোড করে…': 'Your photo becomes a movie-poster-style card in a film frame — place and date pills, a play button with a glow ring, a big title, a golden curved line, a "starring" name, tags, and a glass stat bar below with approximate cost, days and starting place. If you do not use your own photo, the chosen place\'s real photo (with credit) is used; your photo stays on your phone. Download the card and…',
    'আনুমানিক খরচ (৳, ঐচ্ছিক)': 'Approximate cost (৳, optional)',
    '💾 কার্ডের লেখা এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে। নিজের ছবি ফোনেই থাকে।': '💾 Card text is saved in this browser — log in and it is saved to your account too. Your own photo stays on your phone.',
    'নিজের প্ল্যান দিয়ে আমন্ত্রণ লিংক বানিয়ে বন্ধুকে পাঠান — বন্ধু লিংক খুলে নিজের প্ল্যান দিলে দুজনের মিলের শতাংশ দেখাবে। ভুয়া প্রোফাইল নেই, কোনো তথ্য সার্ভারে সেভ হয় না।': 'Make an invite link with your own plan and send it to a friend — when your friend opens the link and enters their plan, it shows your match percentage. There are no fake profiles, and no information is saved on a server.',
    '🔗 লিংক পাঠিয়ে বন্ধুর প্ল্যানের সঙ্গে মিল': "🔗 Send a link to match with a friend's plan",
    'লিংকের ভেতরেই আপনার প্ল্যান থাকে — শুধু পরিচিত বন্ধুকেই পাঠান। অপরিচিত কারো সঙ্গে গেলে পরিচয় যাচাই করুন, পরিবারকে জানিয়ে যান।': 'Your plan is inside the link itself — send it only to friends you know. If you go with someone you do not know, verify their identity and let your family know.',
    'আজ আপনার মন কেমন? শান্ত, রোমাঞ্চ, পরিবার না বাজেট — মুড বাছলেই সেই অনুযায়ী জায়গা, সময় আর আনুমানিক খরচসহ শেয়ার কার্ড তৈরি হবে।': 'How is your mood today? Calm, adventure, family or budget — pick a mood and a share card is made with places, time and approximate cost to match.',
    '🔐 সেটিং অ্যাকাউন্টে সেভ (লগইন থাকলে)': '🔐 Settings saved to your account (when logged in)',
    'প্রতি সপ্তাহে বন্ধুদের সঙ্গে জ্ঞানের লড়াই — এই সপ্তাহে (সোমবার–রবিবার) কুইজে মোট সঠিক উত্তরেই পোডিয়াম ঠিক হয়। সেরা তিনজন মুকুট-পোডিয়ামে, নিজের অবস্থান এক নজরেই দেখা যাবে।': 'A weekly battle of knowledge with friends — this week (Monday–Sunday), the podium is decided by total correct quiz answers. The top three are on the crown podium, and your own position is visible at a glance.',
    '👤 কুইজে লগইন লাগবে · সেরাদের নাম-ছবি-পয়েন্ট সবাই দেখবে': "👤 Login needed for the quiz · Everyone sees the top players' names, photos and points",
    'প্রতিদিন ছোট ছোট ভ্রমণ কাজ করে পয়েন্ট জমান — লেভেল বাড়বে ব্রোঞ্জ থেকে প্লাটিনাম পর্যন্ত। লগইন থাকলে পয়েন্ট অ্যাকাউন্টেও সেভ থাকবে।': 'Earn points by doing small travel tasks every day — your level rises from Bronze to Platinum. When logged in, points stay saved to your account too.',
    '🔐 পয়েন্ট অ্যাকাউন্টে সেভ (লগইন থাকলে)': '🔐 Points saved to your account (when logged in)',
    'খেলে এসে পয়েন্ট নিন, প্রতিদিন একবার +১০': 'Play and come back for points, once a day +10',
    'ঘোরা জায়গায় টিক দিয়ে কার্ড বানান, প্রতিদিন একবার +১০': 'Tick visited places and make a card, once a day +10',
    'নিজের ছবির কার্ড বানিয়ে শেয়ার করুন, প্রতিদিন একবার +১০': 'Make a card with your own photo and share it, once a day +10',
    '💾 পয়েন্ট এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Points are saved in this browser — log in and they are saved to your account too.',
    'পয়েন্ট শুধু মজা ও লেভেল/ব্যাজের জন্য — এর বদলে টাকা, ছাড় বা উপহারের কোনো প্রতিশ্রুতি নেই।': 'Points are only for fun and levels/badges — there is no promise of money, discounts or gifts in return.',
    'নিজের ছবি, জায়গা আর তারিখ দিয়ে নিজের কথায় ভ্রমণ গল্প লিখুন — অ্যাকাউন্টে সেভ থাকবে, কার্ড ডাউনলোড করে ফেসবুকে শেয়ারও করা যাবে।': 'Write a travel story in your own words with your photo, place and date — it stays saved to your account, and you can download the card and share it on Facebook.',
    '🔐 লেখা অ্যাকাউন্টে সেভ · ছবি ফোনে থাকে': '🔐 Writing saved to your account · Photo stays on your phone',
    'লেখা নিজের নামেই থাকবে। ছবি ফোনেই থাকে।': 'The writing stays in your own name. your photo stays on your phone.',
    'যেখানে যেতে চান, সেই জায়গাগুলো মাস ও আনুমানিক খরচসহ তালিকায় সাজিয়ে রাখুন। ঘোরা হয়ে গেলে টিক দিন, কার্ড ডাউনলোড করে বন্ধুদের দেখান। লগইন থাকলে তালিকা অ্যাকাউন্টে সেভ থাকবে।': 'Keep the places you want to visit in a list with the month and approximate cost. Tick them off when done, download the card and show your friends. When logged in, the list stays saved to your account.',
    '🔐 লগইন থাকলে অ্যাকাউন্টে সেভ · খরচ আনুমানিক': '🔐 Saved to your account when logged in · Costs are approximate',
    'এক বছরের সব ভ্রমণ এক কার্ডে — ১২ মাসের রঙিন কার্ডে কোন মাসে কোথায় গেছেন তা আসে ভ্রমণ গ্রেডের টিকের তারিখ থেকে (বানানো ভ্রমণ দেখানো হয় না)। ফাঁকা মাসে “+ পরিকল্পনা করুন” — নিচে মাস বেছে পরিকল্পনার জায়গা যোগ করা যায়। নিচে নতুন জায়গা, জেলা, এই বছরের পয়েন্ট আর মোট গ্রেডের হিসাব। ক্যালেন্ডার কার্ড ডাউনলোড করে…': 'All of one year\'s travel on one card — a colourful 12-month card showing where you went each month, from your Travel Grade tick dates (no made-up travel is shown). Empty months say "+ Plan" — below, pick a month and add a planned place. Below are new places, districts, this year\'s points and total grade. Download the calendar card and…',
    '🔐 টিকের তারিখ অ্যাকাউন্ট থেকে · পরিকল্পনা অ্যাকাউন্টে সেভ': '🔐 Tick dates from your account · Plans saved to your account',
    '💾 পরিকল্পনা এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Plans are saved in this browser — log in and they are saved to your account too.',
    'এক বছরে নতুন ঘোরা জায়গা, জেলা, পাওয়া পয়েন্ট আর সেরা স্মৃতি এক কার্ডে। হিসাব আসে ভ্রমণ গ্রেডে টিক দেওয়ার তারিখ থেকে।': 'New places and districts visited in one year, points earned and your best memory on one card. The count comes from the dates you ticked in Travel Grade.',
    '🔐 টিকের তারিখ অ্যাকাউন্ট থেকে আসে': '🔐 Tick dates come from your account',
    'মোট বাজেট আর একে একে খরচ লিখুন — ৭০%, ৯০% ও ১০০% পেরোলেই প্রোগ্রেস বার ও অ্যালার্টে খবর পাবেন।': 'Write your total budget and each expense — you get progress bar and alert news at 70%, 90% and 100%.',
    'হোটেল, বাস আর চেকলিস্টসহ ট্রিপের সব দরকারি কথা এক জায়গায় সেভ রাখুন, বন্ধুদের পাঠাতেও পারবেন।': "Save all your trip's important notes in one place, with hotel, bus and checklist, and send them to friends too.",
    '💾 ট্রিপ নোট, গল্প ও চ্যালেঞ্জ এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।': '💾 Trip notes, stories and challenges are saved in this browser — log in and they are saved to your account too.',
    'জায়গা বেছে শুনুন — গাইডের সারাংশ বাংলায় পড়ে শোনাবে। হাঁটতে হাঁটতে শোনার জন্য।': 'Choose a place and listen — the guide summary is read aloud in Bangla. For listening while you walk.',
    'শোনা হবে ডিভাইসের বাংলা ভয়েসে। বাংলা ভয়েস না থাকলে ভুল উচ্চারণে পড়া হবে না — ফোনের সেটিংসে বাংলা ভয়েস যোগ করার উপায় জানিয়ে দেওয়া হবে, ততক্ষণ লেখাটা পড়ে নিতে পারবেন।': "It is read in your device's Bangla voice. If there is no Bangla voice, it will not be read with wrong pronunciation — you will be told how to add a Bangla voice in your phone settings, and meanwhile you can read the text.",
    'জেলা বাছলেই এখনকার তাপমাত্রা, বৃষ্টির সম্ভাবনা, বাতাস আর আজ-কালকের সতর্কতা — যাওয়ার আগে দেখে নিন। তথ্য Open-Meteo থেকে, জেলা সদরের আনুমানিক হিসাব।': 'Pick a district for the current temperature, chance of rain, wind and today-tomorrow warnings — check before you go. Information from Open-Meteo, an approximate calculation for the district town.',
    '🌐 লাইভ আবহাওয়া · জেলা এই ব্রাউজারে সেভ': '🌐 Live weather · District saved in this browser',
    'অ্যালার্ট চালু থাকলে এই পেজ খুললেই বেছে রাখা জেলার বৃষ্টি/ঝড়ের সতর্কতা দেখাবে (ব্রাউজারে সেভ থাকে)। সমুদ্র/নদীতে যাওয়ার আগে আবহাওয়া অধিদপ্তর ও স্থানীয় নির্দেশনা অবশ্যই যাচাই করুন।': 'If alerts are on, opening this page shows rain/storm warnings for your chosen district (saved in the browser). Before going to sea or river, always verify with the Meteorological Department and local instructions.',
    'এই সপ্তাহের (সোমবার–রবিবার) নিজের ও বন্ধুদের আসল ভ্রমণ গল্প থেকে ভোট, রেটিং ও পড়ার হিসাব মিলিয়ে সেরা গল্প বাছাই হয় — বানানো গল্প বা ভোট দেখানো হয় না। ভ্রমণ গল্প টুলে লেখা গল্প আনুন, নিচে সরাসরি যোগ করুন, অথবা বন্ধুর গল্পের লিংক খুলুন। ভোটের লিংক বন্ধুদের পাঠান — বন্ধু বেছে ফেরত লিংক পাঠালেই ভোট যোগ হবে। সেরা…': "The best story is chosen from this week's (Monday–Sunday) real travel stories by you and your friends, combining votes, ratings and reads — no made-up stories or votes are shown. Bring in a story written in the Travel Story tool, add one directly below, or open a friend's story link. Send the voting link to friends — when a friend chooses and sends back the return link, the vote is added. The best…",
    '🔐 গল্প-ভোট-রেটিং অ্যাকাউন্টে সেভ · 🔗 বন্ধুর গল্প ও ভোট লিংকে আসে': "🔐 Stories, votes & ratings saved to your account · 🔗 A friend's story and votes come by link",
    '💾 গল্প, ভোট ও রেটিং এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে। নিজের ছবি ফোনেই থাকে।': '💾 Stories, votes and ratings are saved in this browser — log in and they are saved to your account too. Your own photo stays on your phone.',
    'স্মার্ট ভ্রমণ টুলস — কুইজ চ্যালেঞ্জ, সিনেমা কার্ড, জেলা ব্যাজ': 'Smart Travel Tools — Quiz Challenge, Cinema Card, District Badges',
    'ভ্রমণের আগে-পরে দরকারি ৫৩টি ফ্রি টুল এক জায়গায় — প্ল্যান, আবহাওয়া, হোটেলের খরচ, ছবির কার্ড, গ্রেড-র\u200d্যাংক আর বন্ধুদের সঙ্গে খেলা। পছন্দের টুলে চাপ দিলেই তার নিজের পেজে খুলবে। লগইন করলে গ্রেড, স্কোর আর কার্ডের হিস্ট্রি অ্যাকাউন্টে সেভ থাকবে; নিজের ছবি ফোনেই থাকবে, আপলোড হয় না।': '53 free tools you need before and after travelling, in one place — plans, weather, hotel costs, photo cards, grade-rank and games with friends. Tap a tool you like and it opens on its own page. Log in and your grade, scores and card history stay saved to your account; your own photo stays on your phone and is never uploaded.',
    '👨\u200d👩\u200d👧\u200d👦 গ্রুপ ০৬': '👨\u200d👩\u200d👧\u200d👦 Group 06',
    '👨\u200d👩\u200d👧\u200d👦 এই গ্রুপের টুল দেখুন →': '👨\u200d👩\u200d👧\u200d👦 See tools in this group →',
    '🔐 অ্যাকাউন্টে কী কী সেভ থাকে? →': '🔐 What is saved to my account? →',
    'একই অ্যাকাউন্টে সব যুক্ত — লগইন করে যা সেভ করবেন, অন্য ফোনে লগইন করলেও ফিরে পাবেন। লগইন না থাকলে বেশিরভাগ জিনিস শুধু এই ব্রাউজারেই সেভ থাকে।': 'Everything is linked in one account — whatever you save while logged in, you get back when you log in on another phone. Without login, most things are saved only in this browser.',
    '— ঘোরা জায়গার টিক, পয়েন্ট, গ্রেড, ব্যাজ ও মাসের চ্যালেঞ্জ': '— Visited-place ticks, points, grade, badges and the monthly challenge',
    '— বানানো পোস্টার/কার্ডের তালিকা': '— A list of posters/cards you made',
    'গ্রুপ ট্রিপ, ভ্রমণ ডায়েরির লেখা, রিমাইন্ডার ও ছবি কুইজের স্কোর': 'Group trips, travel diary writing, reminders and photo quiz scores',
    '— এক পোস্টে একটাই, পরে বদলানো/সরানো যায়': '— Only one per post, can be changed/removed later',
    'র\u200d্যাংক, সার্টিফিকেট, রিক্যাপ, মুড, ম্যাপ পোস্টার,': 'Rank, certificate, recap, mood, map poster,',
    'নাম ও ইতিহাস — বন্ধুর সঙ্গে স্কোরের হিসাব': 'Name and history — score accounts with friends',
    'লিডারবোর্ডে শুধু নাম, ছবি, গ্রেড ও পয়েন্ট —': 'On the leaderboard, only name, photo, grade and points —',
    'জেলা র\u200d্যাংকে নাম ওঠে শুধু নিজে যোগ দিলে': 'Your name rises in the district rank only if you join yourself',
    'পোস্টের গড় রেটিং ও মোট রেটিংয়ের সংখ্যা — কে কত দিয়েছেন তা নয়': "A post's average rating and total rating count — not who gave how much",
    'নিজের ছবি — পোস্টার, ফিল্টার, অ্যালবাম, ট্যাগ, সেরা ছবি, গল্প ও ডায়েরির ছবি সার্ভারে যায় না': 'Your own photos — poster, filter, album, tag, best photo, story and diary photos do not go to a server',
    'হিসাব, আবহাওয়ার জেলা ও সূর্যোদয়ের রিমাইন্ডার': 'Calculations, weather district and sunrise reminder',
    'সম্প্রতি দেখা জায়গা ও সেভ করা জায়গা': 'Recently seen places and saved places',
    'গ্রেডে টিক দিলে → র\u200d্যাংক, সার্টিফিকেট, ম্যাপ পোস্টার, জেলা পাসপোর্টের স্ট্যাম্প, জেলা ব্যাজ, বছর ক্যালেন্ডার ও রিক্যাপ নিজে নিজে তৈরি হয় · কুইজ খেললে → কুইজ লিগে অবস্থান ও রিওয়ার্ড পয়েন্ট · উইশলিস্টের জায়গা ঘোরা হলে → গ্রেডে টিক ও ব্যাজ · কার্ড বানালে → হিস্ট্রি অ্যাকাউন্টে জমা হয় · ট্রিপ প্ল্যান শেষ হলে → জায়গায় অটো টিক ও ব্যাজ · প্যাকিং শেষ হলে → ট্রিপ কার্ড শেয়ার করে রওনা · সেরা ছবিতে বন্ধুর ভোট এলে → সেরা ছবির কার্ড নিজে নিজে বদলে যায় · ভ্রমণ গল্প লিখলে → সপ্তাহের সেরা গল্পে এনে ভোট নেওয়া যায় · কুইজ চ্যালেঞ্জে বন্ধু ফেরত লিংক পাঠালে → দুজনের স্কোর VS কার্ডে দেখা যায়।': "Tick in your grade → rank, certificate, map poster, district passport stamps, district badges, year calendar and recap are made automatically · Play the quiz → quiz league position and reward points · Visit a wishlist place → grade tick and badge · Make a card → history collects in your account · Finish a trip plan → auto tick and badge for the place · Finish packing → share the trip card and set off · A friend's vote arrives on your best photo → the best-photo card changes automatically · Write a travel story → bring it to Weekly Best Story for votes · A friend sends back the return link in Quiz Challenge → both scores show on the VS card.",
    'AR পোস্টকার্ড': 'AR Postcard',
    'খাবার ম্যাপ': 'Food Map',
    'আবহাওয়া অ্যালার্ট': 'Weather Alert',
    'স্থানীয় গাইড': 'Local Guide',
    'সূর্যোদয়ের সময় বাংলাদেশ': 'Sunrise time in Bangladesh',
    'ভ্রমণ সঙ্গী': 'Travel Companion',
    'গ্রুপ চ্যাট': 'Group Chat',
}
PHRASES.update(TOOL_TEXT_PHRASES)

# কুইজ পেজ + যোগাযোগ পেজের বাকি লেখা (অডিট ২০২৬-১২-২৫)
QUIZ_CONTACT_PHRASES = {
    "। আপনার নাম ও ইমেইল শুধু উত্তরের জন্য ব্যবহার হবে, ওয়েবসাইটে প্রকাশ করা হবে না।":
        ". Your name and email will be used only for the reply and will not be published on the website.",
    "। নতুন গাইড আর ভ্রমণের গল্পের আপডেট এখানেই সবার আগে পাবেন।":
        ". Get updates on new guides and travel stories here first.",
    "। নতুন গাইডের খবর, ভ্রমণের ছবি আর আলোচনা এখানেই হয়।":
        ". News of new guides, travel photos and discussion happen here.",
    "আমাদের টিকটক —": "Our TikTok —",
    "লেখক:": "Author:",
    "🎲 প্রশ্ন-ব্যাংক": "🎲 Question bank",
    "৪৮১টি": "481",
    "❓ প্রতি খেলায়": "❓ Per game",
    "১০টি": "10",
    "যতবার খুশি": "As many times",
    "খেলুন": "as you like",
    "🌍 গ্লোবাল স্কোর": "🌍 Global score",
    "সেভ থাকবে": "will be saved",
    "স্কোর যাতে আপনার অ্যাকাউন্টে সেভ থাকে, গ্লোবাল স্কোরে যোগ হয় আর লিডারবোর্ডে নাম ওঠে — তাই পুরো খেলাটা লগইন করেই খেলতে হয়। একবার লগইন করলেই যতবার খুশি খেলতে পারবেন।":
        "So that your score is saved to your account, added to the global score and your name appears on the leaderboard, the full game is played logged in. Once you log in, you can play as many times as you like.",
    "G&nbsp; Google দিয়ে লগইন করুন": "G&nbsp; Log in with Google",
    "✉️ ইমেইল দিয়ে লগইন / নতুন অ্যাকাউন্ট খুলুন →":
        "✉️ Log in with email / open a new account →",
    "লগইন আছে কিনা দেখা হচ্ছে…": "Checking whether you are logged in…",
    "নতুন ১০টি প্রশ্নের জন্য তৈরি?": "Ready for 10 new questions?",
    "প্রশ্ন আসবে সাইটের গাইড থেকে — কোন জায়গা কোন জেলায়, কোন জেলা কোন বিভাগে। আগের খেলার প্রশ্ন আবার আসবে না।":
        "Questions come from the site's guides — which place is in which district, which district is in which division. Questions from your previous game will not come again.",
    "▶️ কুইজ শুরু করুন": "▶️ Start the quiz",
    "প্রশ্ন ১ / ১০": "Question 1 / 10",
    "⭐ স্কোর: ০": "⭐ Score: 0",
    "পরের প্রশ্ন →": "Next question →",
    "লোড হচ্ছে…": "Loading…",
    "🏆 লিডারবোর্ড — সবার গ্লোবাল স্কোর": "🏆 Leaderboard — everyone's global score",
    "প্রশ্ন-ব্যাংকে মোট": "Total in the question bank:",
    "টি প্রশ্ন — সাইটে নতুন গাইড এলেই প্রশ্নও বাড়বে। উত্তর জানতে প্রতিটি প্রশ্নের গাইডের লিংকও দেওয়া থাকে।":
        "questions — as new guides come to the site, questions will grow too. A link to each question's guide is given so you can check the answer.",
    "বাংলাদেশ কতটা চেনেন? যতবার খুশি খেলুন — প্রতিবার প্রশ্ন-ব্যাংক থেকে নতুন নতুন প্রশ্ন আসবে, সবই আমাদের সাইটের গাইড থেকে। প্রতিটি খেলার পয়েন্ট আপনার গ্লোবাল স্কোরে যোগ হবে।":
        "How well do you know Bangladesh? Play as many times as you like — each time new questions come from the question bank, all from our site's guides. Points from every game add to your global score.",
    'সব টুল আপনার ব্রাউজারেই চলে — ক্যামেরা বা আপলোড করা ছবি সার্ভারে পাঠানো হয় না। পরিকল্পনা, আবহাওয়া, হোটেল ও খরচের হিসাব, ছবির কার্ড, ভ্রমণ গ্রেড আর বন্ধুদের সঙ্গে চ্যালেঞ্জ — দরকার অনুযায়ী ওপরের তালিকা থেকে টুল বেছে নিন। কিছু টুলে লগইন করলে গ্রেড, স্কোর ও কার্ডের হিস্ট্রি অ্যাকাউন্টে সেভ থাকে; লোকেশন শেয়ার শুধু আপনার অনুমতি ও আমন্ত্রিত বন্ধুদের সঙ্গেই হয়। আনুমানিক তথ্য যাত্রার আগে যাচাই করে নিন। ভ্রমণ কুইজ চ্যালেঞ্জে সাইটের ৪৭৯ প্রশ্ন থেকে ১০ প্রশ্নে ২ মিনিটে খেলে বন্ধুকে চ্যালেঞ্জ পাঠানো যায়।':
        "All tools run in your browser — camera or uploaded photos are not sent to a server. Choose a tool above for planning, weather, hotels and costs, photo cards, travel grade or challenges with friends. With login, your grade, scores and card history can be saved to your account; location sharing happens only with your permission and invited friends. Please verify approximate information before travelling. In the Travel Quiz Challenge you play 10 questions in 2 minutes from this site's 479 questions and can challenge a friend.",
    'যতবার খুশি খেলুন — প্রতিবার নতুন নতুন প্রশ্ন আসবে আমাদের সাইটের গাইড থেকেই। কোন জায়গা কোন জেলায়, কোন জেলা কোন বিভাগে — পারবেন তো?': 'Play as many times as you like — new questions each time, all from our site guides. Which place is in which district, which district is in which division — can you tell?',
    'প্রতি খেলায় ১০টি': '10 per game',
    'যতবার খুশি': 'Play unlimited times',
    'নমুনা প্রশ্ন': 'Sample question',
    'কক্সবাজার কোন বিভাগে?': "Which division is Cox's Bazar in?",
    'ঢাকা': 'Dhaka',
    'চট্টগ্রাম': 'Chattogram',
    'খুলনা': 'Khulna',
    'সিলেট': 'Sylhet',
    'কুইজ খেলুন': 'Play the quiz',
    'গ্লোবাল স্কোর': 'Global score',
    'স্কোর লোড হচ্ছে…': 'Loading score…',
    'সেরা খেলোয়াড়': 'Top players',
    'লিডারবোর্ড লোড হচ্ছে…': 'Loading leaderboard…',
    'পুরো লিডারবোর্ড দেখুন': 'See the full leaderboard',
    'সমুদ্রের ধারে একটা দিন, সারাজীবনের স্মৃতি': 'A day by the sea, a lifetime of memories',
    'পর্যটন স্থান': 'tourist places',
    'টুল': 'tools',
    'পয়েন্ট': 'points',
    'লোগো': 'logo',
    'পোস্টার কার্ড': 'poster card',
    'কার্ড': 'card',
    'ফেসবুকে শেয়ার': 'Share on Facebook',
    'নিজের গ্রেড জানতে আসুন': 'Come and find your grade',
}
PHRASES.update(QUIZ_CONTACT_PHRASES)

# অডিট ২০২৬-১২-২৬: সাধারণ heading/বাক্য পুরোপুরি English — শব্দ ধরে
# ধরে বদলালে "Booking or অগ্রিম taka দেবেন না" / "Dhaka from How to
# get there" জাতীয় ভাঙা মিশ্র লেখা হতো। এখানে শুধু সাইটে বারবার
# আসা heading, হোটেলের boilerplate আর সাজেক/বান্দরবান সতর্কতা
# হুবহু অর্থে দেওয়া; বাকি লম্বা বাংলা বাক্য নিচের guard-এ অক্ষত
# বাংলায় থাকে (Google Translate পুরো বাক্য অনুবাদ করবে) — ভুয়া
# আংশিক অনুবাদ নয়।
COMMON_PHRASES = {
    # বারবার আসা গাইড heading
    "কাজে লাগবে এমন কিছু টিপস": "Useful tips",
    "কিছু দরকারি টিপস": "Some useful tips",
    "ঘুরে দেখার জায়গাগুলো": "Places to visit",
    "জায়গাগুলো একে একে": "The places, one by one",
    "পার্কগুলো একে একে": "The parks, one by one",
    "পার্কগুলো বিস্তারিত": "Parks in detail",
    "বিদায়ের আগে": "Before you leave",
    "কোন সময়ে গেলে সবচেয়ে ভালো": "Best time to go",
    "কখন যাবেন": "When to go",
    "কী খাবেন": "What to eat",
    "কোথায় কোথায় ঘুরবেন": "Where to go",
    "কীভাবে যাবেন, কখন যাবেন": "How to get there & when to go",
    "কী দেখবেন, কী করবেন": "What to see & do",
    "কী দেখবেন ও করবেন:": "What to see & do:",
    "কী দেখবেন/করবেন:": "What to see & do:",
    "টিপস ও সতর্কতা": "Tips & warnings",
    "ঘোরার নিয়ম ও সতর্কতা": "Rules & warnings for visiting",
    "সবার আগে সতর্কতা": "Warning first",
    "ব্যবহারিক সতর্কতা": "Practical warnings",
    "ব্যবহারিক নোট:": "Practical note:",
    "⚠️ আগে এই সতর্কতাগুলো জানুন": "⚠️ Read these warnings first",
    "শহরের ভেতরে যাতায়াত": "Getting around the city",
    "জেলাভিত্তিক দর্শনীয় স্থান": "Places to visit by district",
    "জেলা অনুযায়ী যা যা দেখবেন": "What to see, by district",
    "খরচের ধারণা (জনপ্রতি, আনুমানিক)": "Cost estimate (per person, approximate)",
    "খরচের হিসাব (আনুমানিক)": "Cost breakdown (approximate)",
    "খরচের হিসাব এক নজরে": "Cost breakdown at a glance",
    "খরচের হিসাব": "Cost breakdown",
    "খরচের খাত": "Cost item",
    "দুই দিনের সম্ভাব্য রূপরেখা": "Possible two-day itinerary",
    "ভিসা — যাওয়ার আগেই যা জানতে হবে": "Visa — what to know before you go",
    "সাধারণ প্রশ্ন": "Common questions",
    "ইতিহাস ও পরিচয়:": "History & background:",
    "ইতিহাস ও পটভূমি:": "History & background:",
    "বাসে (সবচেয়ে সহজ)": "By bus (easiest)",
    "ট্রেনে (সবচেয়ে আরামদায়ক)": "By train (most comfortable)",
    "ট্রেনে (বিকল্প পথ)": "By train (alternative route)",
    "বাসে": "By bus", "ট্রেনে": "By train",
    "এই এলাকার সব হোটেল →": "All hotels in this area →",
    "হোটেল ও রিসোর্ট পেজ": "Hotels & resorts page",
    "ফেসবুক পেজ": "Facebook Page",
    "দাম ফোনে যাচাই করুন": "Verify the price by phone",
    "ছাড়ার জায়গা": "Departure point",
    "🚉 ছাড়ে:": "🚉 Departs:",
    "বাংলাদেশের সেরা ১০টি ভ্রমণ স্থান": "Top 10 places to visit in Bangladesh",
    "এসি ভাড়া নিশ্চিত জানা নেই": "AC fare not confirmed",
    "এসি বার্থ": "AC berth",
    "সাজেক ভ্যালি এখন বন্ধ": "Sajek Valley is closed now",
    # নিষেধাজ্ঞা/নিরুৎসাহের parenthetical (heading-এর শেষে আসে)
    "(নিষেধাজ্ঞা/নিরুৎসাহ উঠলে — এখন যাবেন না, বুকিং করবেন না)":
        "(only if the restriction/discouragement is lifted — do not go or book now)",
    "(নিষেধাজ্ঞা/নিরুৎসাহ উঠলে — এখন যাবেন না)":
        "(only if the restriction/discouragement is lifted — do not go now)",
    "(নিষেধাজ্ঞা/নিরুৎসাহ উঠলে)":
        "(only if the restriction/discouragement is lifted)",
    "(নিষেধাজ্ঞা/নিরুৎসাহের এলাকা ছাড়া — ওদিকে বুকিং/অগ্রিম নয়)":
        "(except restricted/discouraged areas — do not book or pay in advance for those)",
    "(সাজেক ছাড়া — সাজেক বন্ধ, সেখানে বুকিং/অগ্রিম নয়)":
        "(except Sajek — Sajek is closed, do not book or pay in advance there)",
    # সাজেক / বান্দরবান সতর্কতা — হুবহু, তারিখসহ (কমাবেন না)
    "⚠️ সাজেক পর্যটকদের জন্য বন্ধ (পরবর্তী নির্দেশ না দেওয়া পর্যন্ত) — বুকিং বা অগ্রিম টাকা দেবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।":
        "⚠️ Sajek is closed to tourists (until further notice) — do not book or pay in advance; check the latest district administration notice before travelling.",
    "⚠️ সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ (২২ অক্টোবর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত, রাঙামাটি জেলা প্রশাসন) — বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।":
        "⚠️ Sajek is currently closed to tourists (from 22 October 2026 until further notice, Rangamati district administration) — do not book or send advance money; check the latest district administration notice before travelling.",
    "সাজেক বন্ধ থাকায় ফোন নম্বর দেওয়া হলো না — বুকিং/অগ্রিম পাঠাবেন না।":
        "As Sajek is closed, no phone number is given — do not book or send advance money.",
    "মোবাইল:** সাজেক বন্ধ থাকায় ফোন নম্বর দেওয়া হলো না — বুকিং/অগ্রিম পাঠাবেন না।":
        "Mobile:** As Sajek is closed, no phone number is given — do not book or send advance money.",
    "বন্ধ/নিরুৎসাহ বহাল থাকায় ফোন নম্বর দেওয়া হলো না — বুকিং/অগ্রিম পাঠাবেন না।":
        "As the closure/discouragement remains in force, no phone number is given — do not book or send advance money.",
    "মোবাইল:** বন্ধ/নিরুৎসাহ বহাল থাকায় ফোন নম্বর দেওয়া হলো না — বুকিং/অগ্রিম পাঠাবেন না।":
        "Mobile:** As the closure/discouragement remains in force, no phone number is given — do not book or send advance money.",
    "সাজেক যাবেন না:": "Do not go to Sajek:",
    "সাজেক যাবেন না:**": "Do not go to Sajek:**",
    "সাজেক ভ্যালি ২২ অক্টোবর ২০২৬ থেকে পর্যটকদের জন্য বন্ধ আছে — পরবর্তী নির্দেশ না দেওয়া পর্যন্ত।":
        "Sajek Valley has been closed to tourists since 22 October 2026 — until further notice.",
    "সাজেক বন্ধ:** সাজেক ভ্যালি রাঙ্গামাটি জেলায়, আর ২২ অক্টোবর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত পর্যটকদের জন্য বন্ধ আছে।":
        "Sajek is closed:** Sajek Valley is in Rangamati district, and has been closed to tourists from 22 October 2026 until further notice.",
    "জরুরি সতর্কতা:** সাজেক ভ্যালি ২২ অক্টোবর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত পর্যটকদের জন্য বন্ধ আছে বলে জেলা প্রশাসনের নির্দেশনায় জানা যায়।":
        "Urgent warning:** According to the district administration's instruction, Sajek Valley is closed to tourists from 22 October 2026 until further notice.",
    "আর সাজেক ভ্যালি ২২ অক্টোবর ২০২৬ থেকে পর্যটকদের জন্য বন্ধ আছে — পরবর্তী নির্দেশ না দেওয়া পর্যন্ত।":
        "And Sajek Valley has been closed to tourists since 22 October 2026 — until further notice.",
    "এই জায়গাটি সেই এলাকার মধ্যে পড়ে — এখন যাওয়ার পরিকল্পনা, বুকিং বা অগ্রিম টাকা দেবেন না।":
        "This place falls within that area — do not plan to go there, book, or pay any advance money now.",
    "⛔ সতর্কতা — এখন যাবেন না, বুকিং করবেন না:** ১৯ ডিসেম্বর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত রুমা, থানচি ও রোয়াংছড়ি উপজেলায় পর্যটক ও বহিরাগতদের ভ্রমণে বান্দরবান জেলা প্রশাসনের নিষেধাজ্ঞা চলছে।":
        "⛔ Warning — do not go or book now:** From 19 December 2026 until further notice, the Bandarban district administration's restriction on travel by tourists and outsiders to Ruma, Thanchi and Roangchhari upazilas remains in force.",
    "⛔ সতর্কতা — এখন যাবেন না, বুকিং করবেন না:":
        "⛔ Warning — do not go or book now:",
    "১৯ ডিসেম্বর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত রুমা, থানচি ও রোয়াংছড়ি উপজেলায় পর্যটক ও বহিরাগতদের ভ্রমণে বান্দরবান জেলা প্রশাসনের নিষেধাজ্ঞা চলছে।":
        "From 19 December 2026 until further notice, the Bandarban district administration's restriction on travel by tourists and outsiders to Ruma, Thanchi and Roangchhari upazilas remains in force.",
    "রুমা, থানচি ও রোয়াংছড়িতে ১৯ ডিসেম্বর ২০২৬ থেকে পর্যটক ভ্রমণে নিষেধাজ্ঞা এবং নীলগিরি রুটে নিরুৎসাহ — এখন বুকিং করবেন না, সর্বশেষ নোটিশ যাচাই করুন।":
        "Tourist travel to Ruma, Thanchi and Roangchhari is restricted from 19 December 2026 and the Nilgiri route is discouraged — do not book now; check the latest notice.",
    "⚠️ এখন যাবেন না, বুকিং করবেন না:** চিম্বুক–থানচি সড়কের এই জায়গায় ১০ ডিসেম্বর ২০২৬-এর নির্দেশনায় পরবর্তী নির্দেশ না দেওয়া পর্যন্ত ভ্রমণে নিরুৎসাহিত করা হয়েছে।":
        "⚠️ Do not go or book now:** Travel to this place on the Chimbuk–Thanchi road has been discouraged by the 10 December 2026 instruction until further notice.",
    "⚠️ এখন যাবেন না, বুকিং করবেন না:": "⚠️ Do not go or book now:",
    "চিম্বুক–থানচি সড়কের এই জায়গায় ১০ ডিসেম্বর ২০২৬-এর নির্দেশনায় পরবর্তী নির্দেশ না দেওয়া পর্যন্ত ভ্রমণে নিরুৎসাহিত করা হয়েছে।":
        "Travel to this place on the Chimbuk–Thanchi road has been discouraged by the 10 December 2026 instruction until further notice.",
    # হোটেল/খরচের বারবার আসা boilerplate বাক্য
    "অগ্রিম টাকা পাঠানোর আগে হোটেলের অফিসিয়াল নম্বর কিনা নিশ্চিত হোন; সম্ভব হলে ফেসবুক পেজ/ওয়েবসাইটে দেওয়া নম্বরের সঙ্গে যাচাই করে নিন। ব্যক্তিগত বিকাশ/নগদ নম্বরে টাকা পাঠাতে সতর্ক থাকুন, প্রতারণার ঘটনা ঘটে।":
        "Before sending advance money, make sure it is the hotel's official number; if possible, verify it against the number given on its Facebook page/website. Be careful about sending money to a personal bKash/Nagad number — fraud does happen.",
    "অগ্রিম টাকা পাঠানোর আগে হোটেলের অফিসিয়াল নম্বর কিনা নিশ্চিত হোন; সম্ভব হলে ফেসবুক পেজ/ওয়েবসাইটে দেওয়া নম্বরের সঙ্গে যাচাই করে নিন।":
        "Before sending advance money, make sure it is the hotel's official number; if possible, verify it against the number given on its Facebook page/website.",
    "অগ্রিম বুকিংয়ে সাবধান:** অচেনা নম্বরে টাকা পাঠানোর আগে হোটেলের অস্তিত্ব ও অবস্থান যাচাই করুন।":
        "Be careful with advance booking:** Before sending money to an unknown number, verify that the hotel exists and where it is.",
    "অগ্রিম বুকিংয়ে সাবধান:": "Be careful with advance booking:",
    "অচেনা নম্বরে টাকা পাঠানোর আগে হোটেলের অস্তিত্ব ও অবস্থান যাচাই করুন।":
        "Before sending money to an unknown number, verify that the hotel exists and where it is.",
    "ভাড়াগুলো আনুমানিক — মৌসুম, সাপ্তাহিক ছুটি ও রুমের ধরন অনুযায়ী বদলাতে পারে। বুকিংয়ের আগে ফোনে ভাড়া, রুম খালি আছে কিনা ও সুবিধা যাচাই করে নিন।":
        "Rates are approximate — they can change by season, weekend and room type. Before booking, call to verify the rate, whether a room is available, and the facilities.",
    "বুকিংয়ের আগে ফোনে ভাড়া, রুম খালি আছে কিনা ও সুবিধা যাচাই করে নিন।":
        "Before booking, call to verify the rate, whether a room is available, and the facilities.",
    "শীতের মৌসুম, ঈদ ও লম্বা ছুটিতে জনপ্রিয় জায়গার হোটেল আগেই ভরে যায় এবং ভাড়াও বাড়ে — আগেভাগে বুকিং করুন।":
        "In the winter season, at Eid and on long holidays, hotels in popular places fill up early and rates also rise — book ahead.",
    "চেক-ইন/চেক-আউটের সময়, অতিরিক্ত বেড ও শিশুদের জন্য চার্জ আছে কিনা ফোনেই জেনে নিন।":
        "Ask by phone about check-in/check-out times and whether there is a charge for an extra bed and for children.",
    "ভাড়ার দিক থেকে এটি বাজেটের মধ্যে পড়ে; মৌসুম অনুযায়ী দাম বদলাতে পারে বলে বুকিংয়ের আগে ফোনে যাচাই করে নিন।":
        "In terms of rate, this falls within budget; as prices can change by season, verify by phone before booking.",
    "ভাড়ার দিক থেকে এটি মাঝারি বাজেটে পড়ে; মৌসুম অনুযায়ী দাম বদলাতে পারে বলে বুকিংয়ের আগে ফোনে যাচাই করে নিন।":
        "In terms of rate, this falls in a mid-range budget; as prices can change by season, verify by phone before booking.",
    "ভাড়ার দিক থেকে এটি আরামদায়ক থাকার জন্য পড়ে; মৌসুম অনুযায়ী দাম বদলাতে পারে বলে বুকিংয়ের আগে ফোনে যাচাই করে নিন।":
        "In terms of rate, this is a comfortable-stay option; as prices can change by season, verify by phone before booking.",
    "এখানে দেওয়া খরচগুলো শুধু একটা প্রাথমিক ধারণা — রওনা হওয়ার আগে সর্বশেষ তথ্য যাচাই করে নিন।":
        "The costs given here are only a rough idea — please verify the latest information before you set out.",
    "দেওয়া তথ্য শুধু প্রাথমিক ধারণা — বুকিং ও ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।":
        "The information given is only a rough idea — please verify the latest information before booking and travelling.",
    "বিঃদ্রঃ খরচ, ভাড়া ও ফোন নম্বর সময়ের সাথে বদলাতে পারে। দেওয়া তথ্য শুধু প্রাথমিক ধারণা — বুকিং ও ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।":
        "Note: costs, fares and phone numbers can change over time. The information given is only a rough idea — please verify the latest information before booking and travelling.",
    "খরচ, রুট, ভাড়া ও সময় বদলাতে পারে।":
        "Costs, routes, fares and times can change.",
    "ফোন নম্বর যাত্রার আগে যাচাই করে নিন।":
        "Please verify the phone number before your journey.",
    "নম্বর যাচাই করা যায়নি — লিংক থেকে যোগাযোগ করুন।":
        "The number could not be verified — contact them via the link.",
    # ট্রেন/বাস widget ও footer-এর বারবার আসা লেখা
    "কোথা থেকে কোথায় যাবেন পছন্দ করুন — ওই রুটের ট্রেন, কোন কোন স্টেশনে দাঁড়ায় আর যাত্রায় কত সময় লাগে, সব ট্রেনের পেজে দেখতে পাবেন।":
        "Choose where you will travel from and to — on the train page you can see that route's trains, which stations they stop at and how long the journey takes.",
    "কোথা থেকে কোথায় যাবেন পছন্দ করুন — ওই রুটের বাস অপারেটর, কাউন্টার এলাকা, আনুমানিক ভাড়া, ছাড়ার সময় আর কাউন্টার ও হেল্পলাইন নম্বর বাসের পেজে দেখতে পাবেন।":
        "Choose where you will travel from and to — on the bus page you can see that route's bus operators, counter area, approximate fares, departure times and counter & helpline numbers.",
    "বাস, ট্রেন, লঞ্চের রুট, ভাড়া আর সময়ের বিস্তারিত জানতে":
        "for details of bus, train and launch routes, fares and times",
    "প্রতিটা জায়গার বিস্তারিত তথ্য, সেরা সময় আর খরচের হিসাব":
        "detailed information, the best time and a cost breakdown for each place",
    "আরও এলাকার হোটেল দেখতে": "to see hotels in more areas",
    "দেখুন, আর ঘোরার পরিকল্পনার জন্য": "see, and for planning your trip",
    # সাধারণ শব্দ (শুধু পুরো শব্দ মিললে; বাকি বাক্য guard-এ বাংলায় থাকে)
    "পেজ": "Page", "ফোন": "phone", "ফোনে": "by phone",
    "শহর": "city", "শহরের": "city",
    "রিসোর্ট": "resort", "রিসোর্টের": "resorts", "রিসোর্টগুলো": "resorts",
    "তালিকা": "list", "পার্ক": "park", "পার্কগুলো": "parks",
    "সমুদ্র সৈকত": "sea beach", "সৈকত": "beach",
    "জনপ্রতি": "per person", "রাত": "night", "রাতের": "night",
    "রূপরেখা": "itinerary", "পরিকল্পনা": "plan", "সম্ভাব্য": "possible",
    "অগ্রিম টাকা": "advance money", "অগ্রিম বুকিং": "advance booking",
    "অগ্রিম": "advance", "বুকিংয়ের": "booking", "বুকিংয়ে": "booking",
    "যাচাই করে নিন": "please verify",
    "নোটিশ": "notice", "সর্বশেষ নোটিশ": "latest notice",
    "সর্বশেষ তথ্য": "latest information",
    "জেলা প্রশাসন": "district administration",
    "জেলা প্রশাসনের": "district administration",
    "প্রশাসন": "administration", "প্রশাসনের": "administration",
    "এখন বন্ধ": "closed now", "বর্তমানে বন্ধ": "currently closed",
    "বন্ধ": "closed",
    "পর্যটকদের জন্য": "for tourists", "পর্যটকদের": "tourists",
    "পর্যটক": "tourist",
    "দূরত্ব": "distance", "ছাড়ে": "departs", "তথ্য": "information",
    "রাঙামাটি": "Rangamati", "রুমা": "Ruma", "থানচি": "Thanchi",
    "রোয়াংছড়ি": "Roangchhari", "নীলগিরি": "Nilgiri",
    "চিম্বুক": "Chimbuk", "বগালেক": "Boga Lake", "দেবতাখুম": "Debotakhum",
    # 2026-12-26 accurate-English: district/division/explore UI
    "ঢাকা থেকে কিভাবে যাবেন": "How to get there from Dhaka",
    "ঢাকা থেকে কীভাবে যাবেন": "How to get there from Dhaka",
    "আশপাশের গাইড": "Nearby guides",
    "সব ক্যাটাগরি": "All categories",
    "ক্যাটাগরি": "Category",
    "আরও ঘুরুন": "Explore more",
    "অন্য বিভাগগুলো": "Other divisions",
    "জেলায় ক্লিক করলেই সেই জেলার গাইড আর সব পোস্ট খুলবে।":
        "Click a district to open its guide and all its posts.",
    "এই ফিল্টারে কোনো পোস্ট পাওয়া যায়নি। অন্য জেলা বা ক্যাটাগরি বেছে দেখুন।":
        "No posts found with this filter. Try another district or category.",
    "সুন্দরবন ও নদীর দেশ": "Land of the Sundarbans and rivers",
    "রাজধানী ও আশপাশের ঐতিহ্য": "The capital and nearby heritage",
    "সমুদ্র, পাহাড় আর দ্বীপ": "Sea, hills and islands",
    "আম, রেশম আর প্রাচীন নগরী": "Mango, silk and ancient cities",
    "নদী-খালের ভেনিস": "Venice of rivers and canals",
    "চা বাগান ও হাওরের দেশ": "Land of tea gardens and haors",
    "বাংলাদেশের সব ভ্রমণ গাইড এক পেজে — দর্শনীয় স্থান, জেলা গাইড আর হোটেলের পোস্ট। নাম লিখে খুঁজুন, বিভাগ বা ক্যাটাগরি পছন্দ করুন, কিংবা এলোমেলো ঘুরে নতুন জায়গা আবিষ্কার করুন।":
        "All Bangladesh travel guides on one page — places to visit, district guides and hotel posts. Search by name, choose a division or category, or browse to discover a new place.",
    "২৮২টি জায়গার গাইড": "Guides to 282 places",
    "৬৪ জেলার পূর্ণ গাইড": "Full guides to 64 districts",
    "ফোন নম্বর ও ভাড়াসহ": "With phone numbers and rates",
    "সময়সূচি, স্টপেজ ও ভাড়া": "Timetables, stops and fares",
    "১১৪টি পাঠক-পছন্দের গাইড": "114 reader-favourite guides",
    "› এক্সপ্লোর": "› Explore",
}
PHRASES.update(COMMON_PHRASES)


# পুরো-শব্দ মিল: অভিধানের লেখার আগে/পরে বাংলা অক্ষর থাকলে অনুবাদ নয়
# (মেনু-তে "মে" -> May হবে না, হোটেলগুলো-তে "হোটেল" -> Hotels হবে না)।
# লম্বা phrase আগে, যাতে "জেলা গাইড" জেতে "জেলা"-র আগে।
_BN_CHAR = r"[\u0980-\u09FF\u200c\u200d]"
_PHRASE_RE = re.compile(
    r"(?<!" + _BN_CHAR + r")(" +
    "|".join(re.escape(k) for k in sorted(PHRASES, key=len, reverse=True)) +
    r")(?!" + _BN_CHAR + r")")

import functools

_BN_RE = re.compile(r"[\u0980-\u09FF]")

def _dict_only(s):
    """শুধু অভিধান + অঙ্ক — pattern/guard ছাড়া (ভেতরের helper)।"""
    s = _PHRASE_RE.sub(lambda m: PHRASES[m.group(1)], s)
    s = s.translate(BN_DIGITS)
    # "৫টি" -> "5" (অঙ্কের গায়ে লেগে থাকা টি/টা)
    return re.sub(r"(?<=\d)(?:টি|টা)(?![\u0980-\u09FF])", "", s)

def _en_or_none(s):
    """অভিধানে পুরোপুরি English হলে সেই রূপ, নাহলে None।"""
    t = _dict_only(s.strip())
    return t if t and not _BN_RE.search(t) else None

# বাক্যের মাঝের সতর্কতা-খণ্ড: পুরো বাক্য English না হলে নিচের guard
# মূল বাংলাই ফেরত দেয়, তাই এগুলো শুধু তখনই থাকে যখন বাকিটাও
# English হয় (বা খণ্ডটা একাই text node)।
_MID_REPLACEMENTS = [
    ("এখন যাবেন না, বুকিং করবেন না", "do not go or book now"),
    ("বুকিং বা অগ্রিম টাকা দেবেন না", "do not book or pay in advance"),
    ("বুকিং/অগ্রিম পাঠাবেন না", "do not book or send advance money"),
    ("বুকিং/অগ্রিম নয়", "do not book or pay in advance"),
    ("অগ্রিম টাকা দেবেন না", "do not pay advance money"),
    ("বুকিং করবেন না", "do not book"),
    ("এখন যাবেন না", "do not go now"),
    ("যাবেন না", "do not go"),
    ("যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন",
     "check the latest district administration notice before travelling"),
    ("পরবর্তী নির্দেশ না দেওয়া পর্যন্ত", "until further notice"),
    ("পর্যটকদের জন্য বন্ধ", "closed to tourists"),
]
_MID_RES = [
    (re.compile(r"(?<!" + _BN_CHAR + r")" + re.escape(bn) +
                r"(?!" + _BN_CHAR + r")"), en)
    for bn, en in _MID_REPLACEMENTS
]

_BN_NUM_WORDS = {"এক": "1", "দুই": "2", "তিন": "3", "চার": "4", "পাঁচ": "5"}

def _pattern_en(core):
    """শব্দের ক্রম বদলায় এমন সাধারণ heading/label-এর কাঠামো।

    জায়গার নাম অভিধানে পুরোপুরি English না হলে None — তখন guard
    মূল বাংলাই রাখে, "How to get there from <বাংলা নাম>" হয় না।"""
    # <সংখ্যা>টি প্রশ্নের ব্যাংক (সংখ্যা বদলায়) -> <number>-question bank
    m = re.fullmatch(r"([\d০-৯]+)টি প্রশ্নের ব্যাংক", core)
    if m:
        return f"{m.group(1).translate(BN_DIGITS)}-question bank"
    if core in ("ক", "খ", "গ", "ঘ"):
        return {"ক": "A", "খ": "B", "গ": "C", "ঘ": "D"}[core]
    # ঢাকা থেকে সাজেক যাওয়ার উপায় -> How to get to Sajek from Dhaka
    m = re.fullmatch(r"(.+?)\s+থেকে\s+(.+?)\s+(?:যাওয়ার উপায়|কীভাবে যাবেন\??)", core)
    if m:
        src, dst = _en_or_none(m.group(1)), _en_or_none(m.group(2))
        if src and dst:
            return f"How to get to {dst} from {src}"
        return None
    # ঢাকা থেকে যাওয়ার উপায় / কীভাবে যাবেন (+ সতর্কতার parenthetical)
    m = re.fullmatch(
        r"(.+?)\s+থেকে\s+(?:যাওয়ার উপায়|কীভাবে যাবেন\??)(\s*\(.*\))?", core)
    if m:
        src = _en_or_none(m.group(1))
        suffix = _en_or_none(m.group(2)) if m.group(2) else ""
        if src and suffix is not None:
            return f"How to get there from {src}" + (f" {suffix}" if suffix else "")
        return None
    # ঢাকা থেকে দূরত্ব: -> Distance from Dhaka:
    m = re.fullmatch(r"(.+?)\s+থেকে\s+দূরত্ব(:)?", core)
    if m:
        src = _en_or_none(m.group(1))
        if src:
            return f"Distance from {src}{m.group(2) or ''}"
        return None
    # বাসের রুট: ঢাকা থেকে কক্সবাজার, মাঝে কুমিল্লা ও ফেনী
    m = re.fullmatch(
        r"(বাসের রুট|ট্রেনের রুট|রুট):\s*(.+?)\s+থেকে\s+(.+?)(?:,\s*মাঝে\s+(.+))?",
        core)
    if m:
        label = {"বাসের রুট": "Bus route", "ট্রেনের রুট": "Train route",
                 "রুট": "Route"}[m.group(1)]
        src, dst = _en_or_none(m.group(2)), _en_or_none(m.group(3))
        via = _en_or_none(m.group(4)) if m.group(4) else ""
        if src and dst and via is not None:
            return f"{label}: {src} to {dst}" + (f", via {via}" if via else "")
        return None
    # ২ দিন ১ রাতের আনুমানিক খরচ / পরিকল্পনা / রূপরেখা
    digits = core.translate(BN_DIGITS)
    m = re.fullmatch(
        r"(\d+)\s+দিন\s+(\d+)\s+রাতের\s+"
        r"(আনুমানিক খরচ|খরচের ধারণা|সম্ভাব্য রূপরেখা|রূপরেখা|পরিকল্পনা)(\s*\(.*\))?",
        digits)
    if m:
        suffix = _en_or_none(m.group(4)) if m.group(4) else ""
        if suffix is None:
            return None
        nights = "night" if m.group(2) == "1" else "nights"
        if "খরচ" in m.group(3):
            head = (f"Approximate cost for {m.group(1)} days, "
                    f"{m.group(2)} {nights}")
        else:
            head = f"{m.group(1)}-day, {m.group(2)}-{nights} itinerary"
        return head + (f" {suffix}" if suffix else "")
    # ২ দিনের রূপরেখা / দুই দিনের পরিকল্পনা
    m = re.fullmatch(
        r"(\d+|এক|দুই|তিন|চার|পাঁচ)\s+দিনের\s+"
        r"(সম্ভাব্য রূপরেখা|রূপরেখা|পরিকল্পনা|আনুমানিক খরচ|খরচ)(\s*\(.*\))?",
        digits)
    if m:
        suffix = _en_or_none(m.group(3)) if m.group(3) else ""
        if suffix is None:
            return None
        n = _BN_NUM_WORDS.get(m.group(1), m.group(1))
        if "খরচ" in m.group(2):
            head = f"Approximate cost for {n} days"
        elif m.group(2) == "সম্ভাব্য রূপরেখা":
            head = f"Possible {n}-day itinerary"
        else:
            head = f"{n}-day itinerary"
        return head + (f" {suffix}" if suffix else "")
    # বাগেরহাটের হোটেল ও রিসোর্টের তালিকা / বাগেরহাটের পার্কগুলো
    m = re.fullmatch(r"(.+?)(?:ের|র)\s+হোটেল ও রিসোর্টের তালিকা", core)
    if m:
        place = _en_or_none(m.group(1))
        if place:
            return f"Hotels & resorts in {place}"
        return None
    m = re.fullmatch(r"(.+?)(?:ের|র)\s+পার্কগুলো", core)
    if m:
        place = _en_or_none(m.group(1))
        if place:
            return f"Parks in {place}"
        return None
    # ঢাকা থেকে কক্সবাজার -> Dhaka to Cox's Bazar (শুধু জায়গার নাম
    # দুই পাশে থাকলে; বাক্য হলে guard-এর জন্য None)
    m = re.fullmatch(r"(.+?)\s+থেকে\s+(.+?)(?:,\s*মাঝে\s+(.+))?", core)
    if m and "।" not in core:
        src, dst = _en_or_none(m.group(1)), _en_or_none(m.group(2))
        via = _en_or_none(m.group(3)) if m.group(3) else ""
        name = r"[A-Z][A-Za-z'’]*(?:[ /&-]+[A-Z][A-Za-z'’]*)*"
        if (src and dst and via is not None
                and re.fullmatch(name, src) and re.fullmatch(name, dst)
                and (not via or re.fullmatch(
                    name + r"(?: and [A-Z][A-Za-z'’]*)*", via))):
            return f"{src} to {dst}" + (f", via {via}" if via else "")
    return None

@functools.lru_cache(maxsize=16384)
def translate_text(s):
    if not _BN_RE.search(s):
        return s
    core = s.strip()
    lead = s[:len(s) - len(s.lstrip())]
    trail = s[len(s.rstrip()):]
    # ১) শব্দের ক্রম বদলানো কাঠামো আগে — নাহলে অভিধানেই
    # "Dhaka from How to get there" পুরো English হয়ে ফিরে যেত
    patterned = _pattern_en(core)
    if patterned is None and core.endswith(":"):
        _p = _pattern_en(core[:-1].strip())
        if _p is not None:
            patterned = _p + ":"
    if patterned is not None:
        return lead + patterned + trail
    # ১খ) কুইজ প্রশ্নের সংখ্যা বদলায় — যাচাই করা বাক্যের template-এ
    # পুরোনো সংখ্যা (৪৭৯) বসিয়ে exact অনুবাদ খুঁজে আসল সংখ্যা ফেরত দেওয়া,
    # নাহলে সংখ্যা বদলালেই বাক্য stale/আধা-অনুবাদ হয়ে যেত।
    _qz = re.search(r"সাইটের (?:নিজের )?([০-৯]+)(?:টি)? প্রশ্ন", core)
    if _qz and _qz.group(1) != "৪৭৯":
        _normalised = core.replace(_qz.group(1), "৪৭৯", 1)
        _out = _dict_only(_normalised)
        if not _BN_RE.search(_out) and "479" in _out:
            return (lead + _out.replace(
                "479", _qz.group(1).translate(BN_DIGITS), 1) + trail)
    # ২) অভিধানে পুরোপুরি English হলে সেটাই (exact বাক্য/heading/label)
    out = _dict_only(s)
    if not _BN_RE.search(out):
        return out
    # ৩) বাক্যের মাঝের সতর্কতা-খণ্ড + অভিধান
    mid = core
    for rx, en in _MID_RES:
        mid = rx.sub(en, mid)
    if mid != core:
        out = _dict_only(mid)
        if not _BN_RE.search(out):
            if out[:1].islower():
                out = out[:1].upper() + out[1:]
            return lead + out + trail
    # ৪) guard: আংশিক অনুবাদে বাংলা রয়ে গেলে ভাঙা মিশ্র লেখা নয় —
    # মূল বাংলা অক্ষত থাকে, Google Translate পুরো বাক্য অনুবাদ করে।
    return s




# ---------- English পেজে শূন্য বাংলা (2026-12-26, user) ----------
# English লোগো + সব দৃশ্যমান/attribute/JSON-LD লেখা English:
# লম্বা বাক্য tools/en-long-translations.json-এ যাচাই করা অনুবাদ,
# সাধারণ শব্দ অভিধানে, জায়গা/অপারেটর/হোটেলের নাম transliteration-এ।
import json as _json_mod
import urllib.parse as _urlparse

try:
    _EN_LONG = _json_mod.loads(
        (ROOT / "tools" / "en-long-translations.json").read_text(
            encoding="utf-8"))
except Exception:
    _EN_LONG = {}
_EN_LONG_KEYS = sorted(_EN_LONG, key=len, reverse=True)

_NAME_EN = dict(DISTRICTS)
_NAME_EN.update({
    "ভ্রমণ আর গল্প": "Vromon Ar Golpo",
    "বাংলাদেশের দর্শনীয় জায়গা": "Places to visit in Bangladesh",
    "কক্সবাজার সমুদ্র সৈকত": "Cox's Bazar sea beach",
    "সেন্ট মার্টিন": "Saint Martin", "সেন্টমার্টিন": "Saint Martin",
    "সুন্দরবন": "Sundarbans", "সাজেক": "Sajek", "শ্রীমঙ্গল": "Sreemangal",
    "কুয়াকাটা": "Kuakata", "মহাখালী": "Mohakhali", "গাবতলী": "Gabtoli",
    "সায়েদাবাদ": "Sayedabad", "আব্দুল্লাহপুর": "Abdullahpur",
    "সদরঘাট": "Sadarghat", "পদ্মা": "Padma", "যমুনা": "Jamuna",
    "মেঘনা": "Meghna", "ব্রহ্মপুত্র": "Brahmaputra", "টাঙ্গুয়ার": "Tanguar",
    "জাফলং": "Jaflong", "বিছানাকান্দি": "Bichanakandi",
    "রাতারগুল": "Ratargul", "নীলগিরি": "Nilgiri", "নীলাচল": "Nilachal",
    "দেবতাখুম": "Debotakhum", "হার্ডিঞ্জ": "Hardinge", "লালন": "Lalon",
    "উত্তরা গণভবন": "Uttara Ganabhaban", "বারোবাজার": "Barobazar",
    "সোনারগাঁও": "Sonargaon", "পানাম": "Panam", "ময়নামতি": "Mainamati",
    "পাহাড়পুর": "Paharpur", "মহাস্থানগড়": "Mahasthangarh",
    "কান্তজিউ": "Kantajew", "পুঠিয়া": "Puthia", "ঢাকেশ্বরী": "Dhakeshwari",
    "শালবন": "Shalban", "রাজবন": "Rajban", "মহামায়া": "Mohamaya",
    "সোনাদিয়া": "Sonadia", "নিঝুম": "Nijhum", "বিরিশিরি": "Birishiri",
    "জিন্দা": "Zinda", "মৈনট": "Moinot", "বিরুলিয়া": "Birulia",
    "দিয়াবাড়ি": "Diabari", "জাহাঙ্গীরনগর": "Jahangirnagar",
    "চিলাহাটি": "Chilahati", "দেওয়ানগঞ্জ": "Dewanganj",
    "পার্বতীপুর": "Parbatipur", "দর্শনা": "Darshana",
    "মোহনগঞ্জ": "Mohanganj", "বুড়িমারী": "Burimari",
    "সান্তাহার": "Santahar", "ইব্রাহিমাবাদ": "Ibrahimabad",
    "তেঁতুলিয়া": "Tetulia", "বাংলাবান্ধা": "Banglabandha",
    "বেনাপোল": "Benapole", "হিলি": "Hili", "আখাউড়া": "Akhaura",
    "তামাবিল": "Tamabil", "টেকনাফ": "Teknaf", "উখিয়া": "Ukhiya",
    "চকরিয়া": "Chakaria", "লোহাগাড়া": "Lohagara",
    "সাতকানিয়া": "Satkania", "পটিয়া": "Patia", "ফটিকছড়ি": "Fatikchhari",
    "হাটহাজারী": "Hathazari", "রাউজান": "Raozan", "রাঙ্গুনিয়া": "Rangunia",
    "বোয়ালখালী": "Boalkhali", "আনোয়ারা": "Anwara", "বাঁশখালী": "Banshkhali",
    "সীতাকুণ্ড": "Sitakunda", "মিরসরাই": "Mirsarai", "সন্দ্বীপ": "Sandwip",
    "হাতিয়া": "Hatia", "মনপুরা": "Monpura", "চরফ্যাশন": "Char Fasson",
    "কলাপাড়া": "Kalapara", "আমতলী": "Amtali", "বেতাগী": "Betagi",
    "মঠবাড়িয়া": "Mathbaria", "হানিফ": "Hanif", "শ্যামলী": "Shyamoli",
    "সৌদিয়া": "Soudia", "সোহাগ": "Shohagh", "এনা": "Ena",
    "মামুন": "Mamun", "নাবিল": "Nabil", "ঈগল": "Eagle",
    "সাকুরা": "Sakura", "গ্রামীণ": "Grameen", "রয়্যাল": "Royal",
    "পূর্বাশা": "Purbasha", "পার্বতী": "Parbati", "জননী": "Janani",
    "দিগন্ত": "Diganta", "আলহামরা": "Alhamra", "ইকোনো": "Econo",
    "তিশা": "Tisha", "স্টার": "Star", "লাবিবা": "Labiba",
    "ক্লাসিক": "Classic", "ডিপজল": "Dipjol", "রিল্যাক্স": "Relax",
    "এশিয়া": "Asia", "বিলাশ": "Bilash", "মানিক": "Manik",
    "একতা": "Ekota", "টুঙ্গিপাড়া": "Tungipara", "রূপসা": "Rupsha",
    "গড়াই": "Gorai", "লাল": "Lal", "সবুজ": "Sabuj", "ইউনিক": "Unique",
    "গ্রিন": "Green", "দেশ": "Desh", "বিআরটিসি": "BRTC", "এনআর": "NR",
    "এসআর": "SR", "জিআই": "GI", "আলম": "Alam", "শাহ": "Shah",
    "গোলাপ": "Golap", "রামু": "Ramu", "হাওর": "Haor",
    "কল করুন": "Call", "আরও দেখুন": "See more", "খুঁজুন": "Search",
    "বেছে নিন": "Choose", "শুরু করুন": "Start", "যোগ করুন": "Add",
    "সেভ করুন": "Save", "ডাউনলোড করুন": "Download",
    "শেয়ার করুন": "Share", "কপি করুন": "Copy", "জানুন": "Learn more",
})
_NAME_RE = re.compile(
    r"(?<!" + _BN_CHAR + r")(" +
    "|".join(re.escape(k) for k in sorted(_NAME_EN, key=len, reverse=True)) +
    r")(?!" + _BN_CHAR + r")")

_WORD_EN = {
    "ও": "and", "আর": "and", "এবং": "and", "থেকে": "from", "হয়ে": "via",
    "এর": "", "টি": "", "টা": "", "গুলো": "", "নিচে": "below",
    "এই": "this", "ওই": "that", "সব": "all", "প্রতি": "per", "জন্য": "for",
    "সঙ্গে": "with", "সাথে": "with", "আগে": "before", "পরে": "after",
    "এখন": "now", "আজ": "today", "কাল": "tomorrow", "দিন": "day",
    "রাত": "night", "সকাল": "morning", "দুপুর": "noon", "বিকেল": "afternoon",
    "সন্ধ্যা": "evening", "ভোর": "dawn", "সময়": "time", "ঘণ্টা": "hours",
    "মিনিট": "minutes", "প্রায়": "about", "আনুমানিক": "approximate",
    "খরচ": "cost", "ভাড়া": "fare", "টিকিট": "ticket", "বাস": "bus",
    "ট্রেন": "train", "লঞ্চ": "launch", "নৌকা": "boat", "হোটেল": "hotel",
    "রিসোর্ট": "resort", "জেলা": "district", "বিভাগ": "division",
    "জায়গা": "place", "স্থান": "place", "দর্শনীয়": "sightseeing",
    "বিখ্যাত": "famous", "জনপ্রিয়": "popular", "সেরা": "best",
    "বড়": "big", "ছোট": "small", "নতুন": "new", "পুরোনো": "old",
    "জাতীয়": "national", "সরকারি": "government", "অফিসিয়াল": "official",
    "তথ্য": "information", "তালিকা": "list", "নাম": "name",
    "নম্বর": "number", "ফোন": "phone", "কল": "call", "কাউন্টার": "counter",
    "অপারেটর": "operator", "পরিচিত": "known", "রুট": "route",
    "পথ": "way", "যাত্রা": "journey", "ভ্রমণ": "travel", "গাইড": "guide",
    "বাজেট": "budget", "ইতিহাস": "history", "ছবি": "photo",
    "খাবার": "food", "মিষ্টি": "sweets", "বাজার": "market", "নদী": "river",
    "পাহাড়": "hill", "সমুদ্র": "sea", "সৈকত": "beach", "দ্বীপ": "island",
    "লেক": "lake", "বন": "forest", "বাগান": "garden", "চা": "tea",
    "মসজিদ": "mosque", "মন্দির": "temple", "জাদুঘর": "museum",
    "সেতু": "bridge", "ঘাট": "ghat", "টার্মিনাল": "terminal",
    "স্টেশন": "station", "পার্ক": "park", "পোস্ট": "post", "কার্ড": "card",
    "প্ল্যান": "plan", "পরিকল্পনা": "plan", "গ্রেড": "grade",
    "টিপস": "tips", "ভিসা": "visa", "দেশ": "country", "শহর": "city",
    "এলাকা": "area", "তারিখ": "date", "সাপ্তাহিক": "weekly",
    "প্রতিদিন": "daily", "বন্ধ": "closed", "সোমবার": "Monday",
    "মঙ্গলবার": "Tuesday", "বুধবার": "Wednesday", "বৃহস্পতিবার": "Thursday",
    "শুক্রবার": "Friday", "শনিবার": "Saturday", "রবিবার": "Sunday",
    "জানুয়ারি": "January", "ফেব্রুয়ারি": "February", "মার্চ": "March",
    "এপ্রিল": "April", "মে": "May", "জুন": "June", "জুলাই": "July",
    "আগস্ট": "August", "সেপ্টেম্বর": "September", "অক্টোবর": "October",
    "নভেম্বর": "November", "ডিসেম্বর": "December",
    "করুন": "do", "নিন": "take", "দেখুন": "see", "যাবেন": "go",
    "যায়": "goes", "যাবে": "will go", "যাওয়া": "going", "যেতে": "to go",
    "আছে": "is", "নেই": "is not", "হবে": "will be", "হয়": "is",
    "হলে": "if", "থাকলে": "if there is", "থাকে": "stays", "পারে": "can",
    "পারবেন": "can", "লাগে": "takes", "লাগবে": "will take",
    "পাবেন": "will get", "পাওয়া": "getting", "জানা": "known",
    "নিশ্চিত": "confirm", "যাচাই": "verify", "বদলাতে": "change",
    "কিনা": "whether", "না": "not", "নয়": "not", "শুধু": "only",
    "বেশি": "more", "কম": "less", "অনেক": "many", "কিছু": "some",
    "কোন": "which", "কী": "what", "কীভাবে": "how", "কোথায়": "where",
    "কখন": "when", "কেন": "why", "আপনার": "your", "নিজের": "own",
    "নিজে": "yourself", "মনে": "in mind", "ঠিক": "right", "ভালো": "good",
    "সরাসরি": "direct", "সাধারণত": "usually", "ছাড়ে": "departs",
    "নামা": "getting down", "ওঠা": "boarding", "মাঝপথে": "midway",
    "পরিবহন": "Paribahan", "ট্রাভেলস": "Travels", "এন্টারপ্রাইজ": "Enterprise",
    "ট্রান্সপোর্ট": "Transport", "সার্ভিস": "Service", "লাইন": "Line",
    "এক্সপ্রেস": "Express", "কোচ": "Coach", "এসি": "AC", "নন": "non",
    "স্লিপার": "sleeper", "বিজনেস": "business", "ইকোনমি": "economy",
    "আমাদের": "our", "আমরা": "we", "আপনি": "you", "আমি": "I",
    "এখানে": "here", "সেখানে": "there", "উপরে": "above", "ভেতরে": "inside",
    "বাইরে": "outside", "কাছে": "near", "দূরে": "far", "মধ্যে": "among",
    "তবে": "but", "কিন্তু": "but", "যদি": "if", "তাহলে": "then",
    "অথবা": "or", "কিংবা": "or", "বা": "or", "দিকে": "towards",
    "পাশে": "beside", "সামনে": "in front", "পেছনে": "behind",
    "প্রথম": "first", "দ্বিতীয়": "second", "তৃতীয়": "third",
    "পরের": "next", "আগের": "previous", "একই": "same", "প্রতিটি": "each",
    "এক": "one", "দুই": "two", "তিন": "three", "চার": "four", "পাঁচ": "five",
    "ছয়": "six", "সাত": "seven", "আট": "eight", "নয়": "nine", "দশ": "ten",
    "যোগাযোগ": "contact", "সম্পর্কে": "about", "বাংলা": "Bangla",
    "ইংরেজি": "English", "বাংলাদেশ": "Bangladesh", "উপায়": "way",
    "ঘন": "frequent", "মেইল": "mail", "করা": "doing", "সেভ": "save",
    "রাখুন": "keep", "ফি": "fee", "দেওয়া": "given", "নিয়ম": "rules",
    "শেষ": "end", "অ্যান্ড": "and", "আবাসিক": "residential",
    "স্বীকৃত": "recognized", "পর্যন্ত": "until", "আসন": "seat",
    "মৌসুম": "season", "বছর": "year", "জরুরি": "emergency",
    "ম্যাপ": "map", "ফোনে": "by phone", "কাউন্টারে": "at the counter",
    "রুটে": "on the route", "জেলার": "of the district",
    "জায়গায়": "at the place", "এলাকায়": "in the area",
    "এলাকার": "of the area", "শহরের": "of the city",
    "যাত্রার": "of the journey", "যাওয়ার": "of going",
    "দেখার": "to see", "ছাড়ার": "of departure", "নামার": "of getting down",
    "বন্ধের": "of closure", "ছুটির": "of holiday", "দিনের": "of the day",
    "রাতের": "of the night", "খাবারের": "of food", "ছবির": "of the photo",
    "বাসের": "of the bus", "বাসে": "on the bus", "ট্রেনের": "of the train",
    "হোটেলের": "of the hotel", "ভ্রমণের": "of travel",
    "দেশের": "of the country", "বাংলাদেশের": "of Bangladesh",
    "নম্বরে": "on the number", "পেজে": "on the page",
    "তালিকায়": "in the list", "মৌসুমে": "in the season",
    "শীতে": "in winter", "দোকানে": "at the shop", "বাজারে": "in the market",
    "খরচসহ": "with cost", "আলাদা": "separate", "থাকবে": "will stay",
    "ডাউনলোড": "download", "গ্রুপ": "group", "যোগ": "add",
    "জনপ্রতি": "per person", "আগাম": "advance", "অগ্রিম": "advance",
    "প্রকাশ": "published", "সতর্কতা": "warning", "নিরাপত্তা": "safety",
    "বিস্তারিত": "details", "অন্য": "other", "লগইন": "login",
    "সূর্যাস্ত": "sunset", "সূর্যোদয়": "sunrise", "শিশু": "children",
    "পূর্ণ": "full", "প্রবেশ": "entry", "ক্রমে": "in order",
    "ছড়ানো": "spread", "পড়ে": "read", "লিংক": "link",
    "হয়েছে": "has been", "দেখে": "seeing", "পাহাড়ি": "hilly",
    "ইন্টারন্যাশনাল": "International", "গ্র্যান্ড": "Grand",
    "কাছের": "nearby", "বর্তমান": "current", "পাসওয়ার্ড": "password",
    "শেয়ার": "share", "সম্মাননা": "honour", "সার্টিফিকেট": "certificate",
    "টিক": "tick", "ঘোরা": "visited", "পর্যটন": "tourism",
    "সারা": "whole", "হেল্পলাইন": "helpline", "নিচে": "below",
    "চাইলে": "if you want", "পছন্দ": "choice", "বেছে": "choosing",
    "লিখুন": "write", "হিসাব": "calculation", "যাতায়াত": "transport",
    "রুটভেদে": "depending on the route", "বাকিগুলোর": "of the rest",
    "সবগুলোতে": "in all", "নামসহ": "with name", "করলেই": "once done",
    "করে": "doing", "বলে": "saying", "নামে": "named", "ধরে": "along",
    "মিলিয়ে": "matching", "সাজানো": "arranged", "দেখতে": "to see",
    "দেখা": "seen", "করলে": "if done", "থাকা": "staying",
    "কমিউটার": "commuter", "আন্তঃনগর": "intercity", "সময়সূচী": "timetable",
    "স্টপেজ": "stops", "সাপ্তাহিক": "weekly", "অনুযায়ী": "according to",
    "প্রতিদিনের": "daily", "সর্বশেষ": "latest", "সাধারণ": "general",
    "বিশেষ": "special", "মূল": "main", "গুরুত্বপূর্ণ": "important",
    "সহজ": "easy", "কঠিন": "hard", "দ্রুত": "fast", "ধীরে": "slowly",
    "কাছাকাছি": "nearby", "দূরত্ব": "distance", "কিলোমিটার": "kilometres",
    "মিটার": "metres", "টাকা": "taka", "টাকায়": "in taka",
    "রুম": "room", "রুমের": "of the room", "থাকার": "to stay",
    "খাওয়ার": "to eat", "কেনার": "to buy", "বুকিং": "booking",
    "বুক": "book", "চেক": "check", "ইন": "in", "আউট": "out",
    "সুবিধা": "facilities", "পরিষেবা": "service", "ঠিকানা": "address",
    "অবস্থান": "location", "মানচিত্র": "map", "দিক": "direction",
    "উত্তর": "north", "দক্ষিণ": "south", "পূর্ব": "east", "পশ্চিম": "west",
    "মধ্য": "central", "উপর": "on", "নিচ": "below", "ভিতর": "inside",
    "বাহির": "outside", "আশেপাশে": "around", "কাছেই": "nearby",
    "সরকার": "government", "প্রশাসন": "administration",
    "প্রশাসনের": "of the administration", "নোটিশ": "notice",
    "নির্দেশ": "notice", "নির্দেশনা": "guideline", "পরবর্তী": "next",
    "পর্যটক": "tourist", "পর্যটকদের": "for tourists", "জন্যে": "for",
    "কারণে": "because of", "মাধ্যমে": "through", "দ্বারা": "by",
    "হতে": "from", "প্রতি": "per", "অনুসারে": "according to",
    "ভিত্তিতে": "based on", "ক্ষেত্রে": "in case", "সময়ে": "at the time",
    "সময়ের": "of the time", "দিনে": "in the day", "রাতে": "at night",
    "সকালে": "in the morning", "বিকেলে": "in the afternoon",
    "সন্ধ্যায়": "in the evening", "দুপুরে": "at noon", "ভোরে": "at dawn",
    "আগামী": "next", "গত": "last", "চলতি": "current", "আসন্ন": "upcoming",
    "প্রতিবছর": "every year", "প্রতিমাসে": "every month",
    "সবসময়": "always", "কখনো": "sometimes", "কখনও": "sometimes",
    "প্রায়ই": "often", "সাধারণভাবে": "generally", "বিশেষভাবে": "especially",
    "মূলত": "mainly", "আসলে": "actually", "সত্যি": "really",
    "অবশ্যই": "of course", "সম্ভবত": "probably", "হয়তো": "maybe",
    "নিশ্চয়ই": "certainly", "ধন্যবাদ": "thank you", "স্বাগতম": "welcome",
    "শুভেচ্ছা": "greetings", "অভিনন্দন": "congratulations",
}

_WORD_EN.update({'অক্টোবর': 'October', 'অগ্রিম': 'advance', 'অটোরিকশা': 'auto-rickshaw', 'অথবা': 'or', 'অনুমতি': 'permission', 'অনুযায়ী': 'by', 'অনুসারে': 'according to', 'অনেক': 'many', 'অন্য': 'other', 'অপারেটর': 'operator', 'অফিসিয়াল': 'official', 'অবশ্যই': 'of course', 'অবস্থান': 'location', 'অভিনন্দন': 'congratulations', 'অ্যাকাউন্ট': 'account', 'অ্যান্ড': 'and', 'আউট': 'out', 'আগস্ট': 'August', 'আগাম': 'advance', 'আগামী': 'next', 'আগামীকাল': 'tomorrow', 'আগে': 'before', 'আগের': 'previous', 'আছে': 'is', 'আজ': 'today', 'আট': 'eight', 'আনুমানিক': 'approximate', 'আন্তঃনগর': 'intercity', 'আপডেট': 'update', 'আপনার': 'your', 'আপনি': 'you', 'আবহাওয়া': 'weather', 'আবাসিক': 'residential', 'আমরা': 'we', 'আমাদের': 'our', 'আমার': 'my', 'আমি': 'I', 'আর': 'and', 'আরও': 'more', 'আলাদা': 'separate', 'আশেপাশে': 'around', 'আসন': 'seat', 'আসন্ন': 'upcoming', 'আসবেন': 'will come', 'আসলে': 'actually', 'আসা': 'coming', 'ইংরেজি': 'English', 'ইকোনমি': 'economy', 'ইতিহাস': 'history', 'ইন': 'in', 'ইন্টারন্যাশনাল': 'International', 'উচিত': 'should', 'উত্তর': 'north', 'উপজেলা': 'upazila', 'উপর': 'on', 'উপরে': 'above', 'উপায়': 'way', 'এই': 'this', 'এক': 'one', 'একই': 'same', 'একজন': 'one person', 'এক্সপ্রেস': 'Express', 'এখন': 'now', 'এখানে': 'here', 'এন্টারপ্রাইজ': 'Enterprise', 'এপ্রিল': 'April', 'এবং': 'and', 'এলাকা': 'area', 'এলাকায়': 'in the area', 'এলাকার': 'of the area', 'এসি': 'AC', 'ও': 'and', 'ওই': 'that', 'ওঠা': 'boarding', 'কক্সবাজার': "Cox's Bazar", 'কখন': 'when', 'কখনও': 'sometimes', 'কখনো': 'sometimes', 'কঠিন': 'difficult', 'কত': 'how much', 'কপি': 'copy', 'কম': 'less', 'কমিউটার': 'commuter', 'করতে': 'to do', 'করবেন': 'will do', 'করলে': 'if you do', 'করলেই': 'once done', 'করা': 'doing', 'করার': 'of doing', 'করুন': 'do', 'করে': 'by doing', 'কল': 'call', 'কাউন্টার': 'counter', 'কাউন্টারে': 'at the counter', 'কাছাকাছি': 'nearby', 'কাছে': 'near', 'কাছেই': 'nearby', 'কাছের': 'nearby', 'কার': 'whose', 'কারণ': 'because', 'কারণে': 'because of', 'কার্ড': 'card', 'কাল': 'tomorrow', 'কিংবা': 'or', 'কিছু': 'some', 'কিনা': 'whether', 'কিন্তু': 'but', 'কিলোমিটার': 'kilometres', 'কিশোরগঞ্জ': 'Kishoreganj', 'কী': 'what', 'কীভাবে': 'how', 'কুইজ': 'quiz', 'কুড়িগ্রাম': 'Kurigram', 'কুমিল্লা': 'Cumilla', 'কুষ্টিয়া': 'Kushtia', 'কৃতজ্ঞতা': 'credit', 'কেন': 'why', 'কেনা': 'buying', 'কেনার': 'to buy', 'কোচ': 'Coach', 'কোথায়': 'where', 'কোন': 'which', 'ক্যালকুলেটর': 'calculator', 'ক্রমে': 'in order', 'ক্ষেত্রে': 'in case', 'খবর': 'news', 'খরচ': 'cost', 'খরচসহ': 'with cost', 'খাওয়া': 'eating', 'খাওয়ার': 'of eating', 'খাগড়াছড়ি': 'Khagrachhari', 'খাবার': 'food', 'খাবারের': 'of food', 'খারাপ': 'bad', 'খুঁজছেন': 'are looking for', 'খুঁজতে': 'to look for', 'খুব': 'very', 'খুলনা': 'Khulna', 'খেলা': 'game', 'খোলা': 'open', 'গত': 'last', 'গতকাল': 'yesterday', 'গরম': 'hot', 'গল্প': 'story', 'গাইড': 'guide', 'গাইবান্ধা': 'Gaibandha', 'গাজীপুর': 'Gazipur', 'গাড়ি': 'car', 'গুরুত্বপূর্ণ': 'important', 'গেলে': 'if you go', 'গোপালগঞ্জ': 'Gopalganj', 'গ্রাম': 'village', 'গ্রামে': 'in the village', 'গ্রুপ': 'group', 'গ্রেড': 'grade', 'গ্র্যান্ড': 'Grand', 'ঘণ্টা': 'hours', 'ঘন': 'frequent', 'ঘাট': 'ghat', 'ঘোরা': 'visited', 'চট্টগ্রাম': 'Chattogram', 'চলতি': 'current', 'চলা': 'running', 'চা': 'tea', 'চাঁদপুর': 'Chandpur', 'চাঁপাইনবাবগঞ্জ': 'Chapainawabganj', 'চাইলে': 'if you want', 'চাওয়া': 'wanting', 'চান': 'want', 'চার': 'four', 'চুয়াডাঙ্গা': 'Chuadanga', 'চেক': 'check', 'ছড়ানো': 'spread', 'ছবি': 'photo', 'ছবি:': 'Photo:', 'ছবির': 'of the photo', 'ছয়': 'six', 'ছাড়া': 'without', 'ছাড়ার': 'of departure', 'ছাড়ে': 'departs', 'ছুটি': 'holiday', 'ছুটির': 'of holiday', 'ছোট': 'small', 'জনপ্রতি': 'per person', 'জনপ্রিয়': 'popular', 'জন্য': 'for', 'জন্যে': 'for', 'জয়পুরহাট': 'Joypurhat', 'জরুরি': 'emergency', 'জাতীয়': 'national', 'জাদুঘর': 'museum', 'জানা': 'knowing', 'জানুন': 'know', 'জানুয়ারি': 'January', 'জামালপুর': 'Jamalpur', 'জায়গা': 'place', 'জায়গায়': 'at the place', 'জায়গার': 'of the place', 'জুন': 'June', 'জুলাই': 'July', 'জেলা': 'district', 'জেলায়': 'in the district', 'জেলার': 'of the district', 'ঝালকাঠি': 'Jhalokathi', 'ঝিনাইদহ': 'Jhenaidah', 'টাকা': 'taka', 'টাকা।': 'taka.', 'টাকায়': 'in taka', 'টাঙ্গাইল': 'Tangail', 'টার্মিনাল': 'terminal', 'টিক': 'tick', 'টিকিট': 'ticket', 'টিপস': 'tips', 'টুল': 'tool', 'ট্রান্সপোর্ট': 'Transport', 'ট্রাভেলস': 'Travels', 'ট্রেন': 'train', 'ট্রেনে': 'on the train', 'ট্রেনের': 'of the train', 'ঠাকুরগাঁও': 'Thakurgaon', 'ঠান্ডা': 'cold', 'ঠিক': 'right', 'ঠিকানা': 'address', 'ডাউনলোড': 'download', 'ডিসেম্বর': 'December', 'ঢাকা': 'Dhaka', 'ঢাকায়': 'in Dhaka', 'তথ্য': 'information', 'তবে': 'but', 'তাদের': 'their', 'তারা': 'they', 'তারিখ': 'date', 'তালিকা': 'list', 'তালিকায়': 'in the list', 'তাহলে': 'then', 'তিন': 'three', 'তৃতীয়': 'third', 'থাকবে': 'will stay', 'থাকলে': 'if there is', 'থাকা': 'staying', 'থাকার': 'of staying', 'থাকে': 'stays', 'থামা': 'stopping', 'থেকে': 'from', 'দক্ষিণ': 'south', 'দরকার': 'needed', 'দর্শনীয়': 'sightseeing', 'দশ': 'ten', 'দাম': 'price', 'দিক': 'direction', 'দিকে': 'towards', 'দিন': 'day', 'দিনাজপুর': 'Dinajpur', 'দিনে': 'in the day', 'দিনের': 'of the day', 'দুই': 'two', 'দুজন': 'two people', 'দুপুর': 'noon', 'দুপুরে': 'at noon', 'দূরত্ব': 'distance', 'দূরে': 'far', 'দেওয়া': 'giving', 'দেখতে': 'to see', 'দেখবেন': 'will see', 'দেখা': 'seen', 'দেখার': 'to see', 'দেখুন': 'see', 'দেখে': 'seeing', 'দেশ': 'country', 'দেশের': 'of the country', 'দোকানে': 'at the shop', 'দ্বারা': 'by', 'দ্বিতীয়': 'second', 'দ্বীপ': 'island', 'দ্রুত': 'fast', 'ধন্যবাদ': 'thank you', 'ধরে': 'along', 'ধীরে': 'slowly', 'নওগাঁ': 'Naogaon', 'নড়াইল': 'Narail', 'নতুন': 'new', 'নদী': 'river', 'নদীতে': 'in the river', 'নন': 'non', 'নভেম্বর': 'November', 'নম্বর': 'number', 'নম্বরে': 'on the number', 'নয়': 'nine', 'নরসিংদী': 'Narsingdi', 'না': 'not', 'নাটোর': 'Natore', 'নাম': 'name', 'নামসহ': 'with name', 'নামা': 'getting down', 'নামার': 'of getting down', 'নামে': 'named', 'নারায়ণগঞ্জ': 'Narayanganj', 'নিচ': 'below', 'নিচে': 'below', 'নিজে': 'yourself', 'নিজের': 'own', 'নিন': 'take', 'নিয়ম': 'rules', 'নিরাপত্তা': 'safety', 'নির্দেশ': 'notice', 'নির্দেশনা': 'instructions', 'নিশ্চয়ই': 'certainly', 'নিশ্চিত': 'confirm', 'নিষেধাজ্ঞা': 'restriction', 'নীলফামারী': 'Nilphamari', 'নেই': 'is not', 'নেওয়া': 'taking', 'নেত্রকোণা': 'Netrokona', 'নেত্রকোনা': 'Netrokona', 'নোটিফিকেশন': 'notification', 'নোটিশ': 'notice', 'নোয়াখালী': 'Noakhali', 'নৌকা': 'boat', 'নৌকায়': 'on the boat', 'পছন্দ': 'choice', 'পঞ্চগড়': 'Panchagarh', 'পটুয়াখালী': 'Patuakhali', 'পড়া': 'reading', 'পড়ুন': 'read', 'পড়ে': 'read', 'পথ': 'way', 'পথে': 'on the way', 'পয়েন্ট': 'points', 'পরবর্তী': 'next', 'পরিকল্পনা': 'plan', 'পরিচিত': 'known', 'পরিবহন': 'Paribahan', 'পরিবার': 'family', 'পরিষেবা': 'service', 'পরে': 'after', 'পরের': 'next', 'পর্যটক': 'tourist', 'পর্যটকদের': 'for tourists', 'পর্যটন': 'tourism', 'পর্যন্ত': 'to', 'পশ্চিম': 'west', 'পাঁচ': 'five', 'পাওয়া': 'getting', 'পানি': 'water', 'পাবনা': 'Pabna', 'পাবেন': 'will get', 'পারবেন': 'can', 'পারা': 'can', 'পারে': 'can', 'পারেন': 'can', 'পার্ক': 'park', 'পাশে': 'beside', 'পাসওয়ার্ড': 'password', 'পাহাড়': 'hill', 'পাহাড়ি': 'hilly', 'পাহাড়ে': 'in the hills', 'পিরোজপুর': 'Pirojpur', 'পুরোনো': 'old', 'পূর্ণ': 'full', 'পূর্ব': 'east', 'পেছনে': 'behind', 'পেজে': 'on the page', 'পোস্ট': 'post', 'প্রকাশ': 'published', 'প্রতি': 'per', 'প্রতিজন': 'per person', 'প্রতিটি': 'each', 'প্রতিদিন': 'daily', 'প্রতিদিনের': 'daily', 'প্রতিবছর': 'every year', 'প্রতিমাসে': 'every month', 'প্রথম': 'first', 'প্রবেশ': 'entry', 'প্রয়োজন': 'necessary', 'প্রশাসন': 'administration', 'প্রশাসনের': 'of the administration', 'প্রায়': 'about', 'প্রায়ই': 'often', 'প্রোফাইল': 'profile', 'প্ল্যান': 'plan', 'ফরিদপুর': 'Faridpur', 'ফি': 'fee', 'ফেনী': 'Feni', 'ফেব্রুয়ারি': 'February', 'ফোন': 'phone', 'ফোনে': 'by phone', 'বগুড়া': 'Bogura', 'বছর': 'year', 'বড়': 'big', 'বদলাতে': 'change', 'বদলাতে পারে': 'may change', 'বন': 'forest', 'বনে': 'in the forest', 'বন্ধ': 'close', 'বন্ধু': 'friend', 'বন্ধের': 'of closure', 'বরগুনা': 'Barguna', 'বরিশাল': 'Barishal', 'বর্তমান': 'current', 'বর্ষা': 'monsoon', 'বলা': 'saying', 'বলে': 'saying', 'বা': 'or', 'বাংলা': 'Bangla', 'বাংলাদেশ': 'Bangladesh', 'বাংলাদেশে': 'in Bangladesh', 'বাংলাদেশের': 'of Bangladesh', 'বাইরে': 'outside', 'বাকিগুলোর': 'of the rest', 'বাগান': 'garden', 'বাগেরহাট': 'Bagerhat', 'বাছুন': 'choose', 'বাজার': 'market', 'বাজারে': 'in the market', 'বাজেট': 'budget', 'বান্দরবান': 'Bandarban', 'বার্ষিক': 'annual', 'বাস': 'bus', 'বাসে': 'on the bus', 'বাসের': 'of the bus', 'বাহির': 'outside', 'বিকেল': 'afternoon', 'বিকেলে': 'in the afternoon', 'বিখ্যাত': 'famous', 'বিজনেস': 'business', 'বিপদ': 'danger', 'বিভাগ': 'division', 'বিমানবন্দর': 'airport', 'বিশেষ': 'special', 'বিশেষভাবে': 'especially', 'বিস্তারিত': 'details', 'বুক': 'book', 'বুকিং': 'booking', 'বুধবার': 'Wednesday', 'বৃষ্টি': 'rain', 'বৃহস্পতিবার': 'Thursday', 'বেচা': 'selling', 'বেছে': 'choose', 'বেশি': 'more', 'ব্যবহার': 'use', 'ব্যবহার করুন': 'use', 'ব্যাজ': 'badge', 'ব্রাহ্মণবাড়িয়া': 'Brahmanbaria', 'ভাড়া': 'rent', 'ভালো': 'good', 'ভিতর': 'inside', 'ভিত্তিতে': 'based on', 'ভিসা': 'visa', 'ভেতরে': 'inside', 'ভোর': 'dawn', 'ভোরে': 'at dawn', 'ভোলা': 'Bhola', 'ভ্রমণ': 'travel', 'ভ্রমণ আর গল্প': 'Vromon Ar Golpo', 'ভ্রমণ আর গল্পে': 'on Vromon Ar Golpo', 'ভ্রমণের': 'of travel', 'মঙ্গলবার': 'Tuesday', 'মধ্য': 'central', 'মধ্যে': 'among', 'মনে': 'in mind', 'মন্দির': 'temple', 'ময়মনসিংহ': 'Mymensingh', 'মসজিদ': 'mosque', 'মাগুরা': 'Magura', 'মাঝপথে': 'midway', 'মাদারীপুর': 'Madaripur', 'মাধ্যমে': 'through', 'মানচিত্র': 'map', 'মানিকগঞ্জ': 'Manikganj', 'মানুষ': 'people', 'মার্চ': 'March', 'মাস': 'month', 'মিটার': 'metres', 'মিনিট': 'minutes', 'মিলিয়ে': 'matching', 'মিষ্টি': 'sweets', 'মুন্সীগঞ্জ': 'Munshiganj', 'মূল': 'main', 'মূলত': 'mainly', 'মে': 'May', 'মেইল': 'mail', 'মেলা': 'fair', 'মেহেরপুর': 'Meherpur', 'মৌলভীবাজার': 'Moulvibazar', 'মৌসুম': 'season', 'মৌসুমে': 'in the season', 'ম্যাপ': 'map', 'যদি': 'if', 'যশোর': 'Jashore', 'যাওয়া': 'going', 'যাওয়ার': 'of going', 'যাচাই': 'verify', 'যাতায়াত': 'transport', 'যাত্রা': 'journey', 'যাত্রার': 'of the journey', 'যাবে': 'will go', 'যাবেন': 'will go', 'যায়': 'goes', 'যেতে': 'to go', 'যোগ': 'add', 'যোগাযোগ': 'contact', 'রংপুর': 'Rangpur', 'রবিবার': 'Sunday', 'রাখুন': 'keep', 'রাঙ্গামাটি': 'Rangamati', 'রাজধানী': 'capital', 'রাজবাড়ী': 'Rajbari', 'রাজশাহী': 'Rajshahi', 'রাত': 'night', 'রাতে': 'at night', 'রাতের': 'of the night', 'রাস্তা': 'road', 'রাস্তায়': 'on the road', 'রিকশা': 'rickshaw', 'রিসোর্ট': 'resort', 'রুট': 'route', 'রুটভেদে': 'depending on the route', 'রুটে': 'on the route', 'রুম': 'room', 'রুমের': 'of the room', 'রোদ': 'sunshine', 'লক্ষ্মীপুর': 'Lakshmipur', 'লগইন': 'login', 'লঞ্চ': 'launch', 'লঞ্চে': 'on the launch', 'লাইন': 'Line', 'লাইসেন্স': 'licence', 'লাগবে': 'will take', 'লাগা': 'taking', 'লাগে': 'takes', 'লালমনিরহাট': 'Lalmonirhat', 'লিংক': 'link', 'লিখুন': 'write', 'লেক': 'lake', 'লেখা': 'writing', 'শনিবার': 'Saturday', 'শরীয়তপুর': 'Shariatpur', 'শহর': 'city', 'শহরে': 'in the city', 'শহরের': 'of the city', 'শিখুন': 'learn', 'শিশু': 'children', 'শীত': 'winter', 'শীতে': 'in winter', 'শুক্রবার': 'Friday', 'শুধু': 'only', 'শুভেচ্ছা': 'greetings', 'শুরু': 'start', 'শেয়ার': 'share', 'শেরপুর': 'Sherpur', 'শেষ': 'end', 'শোনা': 'listening', 'সকাল': 'morning', 'সকালে': 'in the morning', 'সঙ্গে': 'with', 'সতর্কতা': 'warning', 'সত্যি': 'really', 'সন্ধ্যা': 'evening', 'সন্ধ্যায়': 'in the evening', 'সপ্তাহ': 'week', 'সব': 'all', 'সবগুলোতে': 'in all', 'সবসময়': 'always', 'সময়': 'time', 'সময়সূচী': 'timetable', 'সময়ে': 'at the time', 'সময়ের': 'of the time', 'সমুদ্র': 'sea', 'সমুদ্রে': 'in the sea', 'সম্পর্কে': 'about', 'সম্ভব': 'possible', 'সম্ভবত': 'probably', 'সম্মাননা': 'honour', 'সরকার': 'government', 'সরকারি': 'government', 'সরাসরি': 'direct', 'সর্বশেষ': 'latest', 'সহজ': 'easy', 'সাজানো': 'arranged', 'সাত': 'seven', 'সাতক্ষীরা': 'Satkhira', 'সাথে': 'with', 'সাধারণ': 'general', 'সাধারণত': 'usually', 'সাধারণভাবে': 'generally', 'সাপ্তাহিক': 'weekly', 'সাবধান': 'careful', 'সামনে': 'in front', 'সারা': 'whole', 'সার্টিফিকেট': 'certificate', 'সার্ভিস': 'Service', 'সিএনজি': 'CNG', 'সিরাজগঞ্জ': 'Sirajganj', 'সিলেট': 'Sylhet', 'সুনামগঞ্জ': 'Sunamganj', 'সুন্দর': 'beautiful', 'সুবিধা': 'facilities', 'সূত্র': 'source', 'সূর্যাস্ত': 'sunset', 'সূর্যোদয়': 'sunrise', 'সে': 'he/she', 'সেকেন্ড': 'seconds', 'সেখানে': 'there', 'সেতু': 'bridge', 'সেপ্টেম্বর': 'September', 'সেভ': 'save', 'সেরা': 'best', 'সৈকত': 'beach', 'সোমবার': 'Monday', 'স্কোর': 'score', 'স্টপেজ': 'stops', 'স্টেশন': 'station', 'স্টেশনে': 'at the station', 'স্থান': 'place', 'স্বাগতম': 'welcome', 'স্বীকৃত': 'recognized', 'স্লিপার': 'sleeper', 'হওয়া': 'being', 'হওয়ার': 'of being', 'হতে': 'from', 'হতে পারে': 'may be', 'হবিগঞ্জ': 'Habiganj', 'হবে': 'will be', 'হয়': 'is', 'হয়তো': 'maybe', 'হয়ে': 'via', 'হয়েছে': 'has been', 'হলে': 'if', 'হাওর': 'haor', 'হাট': 'market', 'হিসাব': 'calculation', 'হেল্পলাইন': 'helpline', 'হোটেল': 'hotel', 'হোটেলে': 'at the hotel', 'হোটেলের': 'of the hotel', 'কতদিন': 'how many days', 'কেমন': 'how', 'হাজার': 'thousand', 'প্রান্ত': 'end', 'দিনভিত্তিক': 'day-by-day', 'নিরাপদ': 'safe', 'একবার': 'once', 'বের': 'out', 'ঘুরে': 'touring', 'বাইকে': 'by bike', 'বাইক': 'bike', 'প্রিভিউ': 'preview', 'ইউজার': 'user', 'ইউজারের': 'of the user', 'টাইমজোন': 'timezone', 'লোড': 'loading', 'হচ্ছে': 'is happening', 'সাম্প্রতিক': 'recent', 'আগেই': 'beforehand', 'যা': 'what', 'জানতে': 'to know', 'কিভাবে': 'how', 'ঘুরবেন': 'will travel', 'বরাবর': 'along', 'টেকনাফ': 'Teknaf', 'তেঁতুলিয়া': 'Tetulia', 'মাঝখানে': 'in the middle', 'সঠিক': 'correct', 'বানান': 'spelling', 'পাঠান': 'send', 'সবাই': 'everyone', 'প্রথমবার': 'first time'})
PHRASES.update({
    "টেকনাফ থেকে তেঁতুলিয়া কিভাবে ঘুরবেন: কতদিন লাগবে, কেমন খরচ হবে": "Teknaf to Tetulia: How to Travel, How Long It Takes and What It Costs",
    "দেশের দক্ষিণ প্রান্ত টেকনাফ থেকে উত্তর প্রান্ত তেঁতুলিয়া—প্রায় এক হাজার কিলোমিটার পথ। রুট, দিনভিত্তিক পরিকল্পনা, আনুমানিক খরচ ও নিরাপত্তা টিপসসহ বিস্তারিত গাইড।": "From Teknaf in the far south to Tetulia in the far north — about a thousand kilometres. A detailed guide with the route, a day-by-day plan, approximate costs and safety tips.",
    "একবার বের হয়ে ৬৪ জেলা ঘুরে আসবেন কিভাবে": "How to Tour All 64 Districts in One Trip",
    "বাইকে বা বাসে একবার বের হয়ে বাংলাদেশের ৬৪ জেলা ঘুরে বাসায় ফেরার বিস্তারিত রুট, বিভাগ ধরে পরিকল্পনা, কতদিন লাগবে আর আনুমানিক খরচ।": "A detailed route for touring all 64 districts of Bangladesh by bike or bus in one trip — division-by-division plan, how long it takes and approximate costs.",
    "যাওয়ার আগে যা জানতে হবে": "What to Know Before You Go",
})

# --- Proper English pass 2026-12-27: loanwords/native words that were
# transliterated (Filtar/Kjalendar/Fesobuk...) + verb phrases whose
# word-by-word rendering was Banglish (verify do / choice do / details see).
_WORD_EN.update({
    "ফিল্টার": "filter", "ক্যাটাগরি": "category", "ক্যালেন্ডার": "calendar",
    "ক্যালেন্ডারের": "calendar", "ফেসবুক": "Facebook", "ফেসবুকে": "on Facebook",
    "ফেসবুকের": "Facebook", "পরদিন": "next day", "যেমন": "e.g.",
    "ঐচ্ছিক": "optional", "শান্ত": "peaceful", "জনপদ": "region",
    "ধরন": "type", "ঋতু": "season", "শ্রেণি": "class", "শ্রেণী": "class",
    "হটলাইন": "hotline", "স্টাইল": "style", "কাস্টম": "custom",
    "থিম": "theme", "লেআউট": "layout", "চ্যালেঞ্জ": "challenge",
    "ম্যাপে": "on the map", "অনলাইন": "online", "অনলাইনে": "online",
    "পাসপোর্ট": "passport", "প্ল্যানার": "planner", "প্ল্যানারে": "in the planner",
    "স্ট্যাম্প": "stamp", "ইমেইল": "email", "ইমেইলে": "by email",
    "ওয়েবসাইট": "website", "ওয়েবসাইটে": "on the website",
    "ওয়েবসাইটের": "website", "ক্যাফে": "café", "হোমপেজ": "Homepage",
    "সার্চ": "Search", "অনুসন্ধান": "Search", "পোস্টার": "poster",
    "টাইটেল": "title", "লোকেশন": "location", "ডিজাইন": "design",
    "কম্পিউটারে": "on your computer", "সার্ভারে": "to a server",
    "আপলোড": "uploaded", "লাইভ": "Live", "কপিরাইটমুক্ত": "copyright-free",
    "ক্রেডিট": "credit", "ড্রাফট": "draft", "সেটআপ": "setup",
    "সিলেক্ট": "select", "লিডারবোর্ড": "leaderboard", "রিমাইন্ডার": "reminder",
    "ডায়েরি": "diary", "সিঙ্গেল": "single", "ডাবল": "double",
    "কেবিন": "cabin", "কেবিনের": "cabin", "ফ্লাইট": "flight",
    "এজেন্ট": "agent", "পারমিট": "permit", "অন-অ্যারাইভাল": "on-arrival",
    "ট্রিপ": "trip", "ট্রিপে": "on the trip", "রেলওয়ে": "Railway",
    "রেলওয়ের": "Railway", "রেজিস্টার": "register", "রিফান্ড": "refund",
    "চেয়ার": "chair", "বার্থ": "berth", "স্যাটেলাইট": "satellite",
    "ট্যুরিস্ট": "Tourist", "পুলিশ": "Police", "ফায়ার": "Fire",
    "সিভিল": "Civil", "ডিফেন্স": "Defence", "কোস্ট": "Coast",
    "গার্ড": "Guard", "চাইল্ড": "Child", "প্রিমিয়াম": "premium",
    "বোর্ডিং": "boarding", "এয়ারকন্ডিশন্ড": "air-conditioned",
    "ডিলাক্স": "Deluxe", "সুপার": "Super", "ইম্পেরিয়াল": "Imperial",
    "ন্যাশনাল": "National", "প্যারাডাইস": "Paradise", "হেরিটেজ": "Heritage",
    "সেভেন": "Seven", "সিটি": "City", "বন্ধন": "Bondhon", "ভিআইপি": "VIP",
    "এক্সক্লুসিভ": "Exclusive", "মেঘালয়": "Meghalaya", "লাক্সারি": "Luxury",
    "কমফোর্ট": "Comfort", "সেঞ্চুরি": "Century", "স্পেশাল": "Special",
    "মিয়ামি": "Miami", "এসপি": "SP", "বিআইডব্লিউটিএ": "BIWTA",
    "দুদক": "Anti-Corruption Commission", "অ্যাডমিন": "Admin",
    "প্যানেল": "Panel", "ফর্ম": "form", "ফর্মটি": "the form",
    "পূরণ": "fill in", "মাছ": "fish", "মাংস": "meat", "ফল": "fruit",
    "ফলের": "fruit", "দোকান": "shop", "রেস্টুরেন্ট": "restaurant",
    "রেস্টুরেন্টে": "in restaurants", "হাট": "haat", "হাটে": "in the haat",
    "চায়ের": "tea", "খেজুরের": "date-palm", "গুড়": "jaggery",
    "গরুর": "beef", "গরু": "cow", "সাতকরা": "satkara", "চুইঝাল": "chuijhal",
    "গলদা": "giant freshwater", "চিংড়ি": "prawn", "মধু": "honey",
    "আম": "mango", "তরমুজ": "watermelon", "আমড়া": "hog plum",
    "লটকন": "lotkon", "বাঁশকরল": "bamboo shoots", "পাজন": "pajon",
    "শুঁটকি": "dried fish", "সামুদ্রিক": "sea", "হ্রদের": "lake",
    "নারকেল": "coconut", "নাড়ু": "naru", "মহিষের": "buffalo-milk",
    "দই": "curd", "কাঁচা": "raw", "দুধের": "milk", "স্বাদ": "taste",
    "শীতকাল": "winter", "শীতকালে": "in winter", "গ্রীষ্ম": "summer",
    "গ্রীষ্মে": "in summer", "বর্ষায়": "in the monsoon", "বর্ষাকাল": "monsoon",
    "বসন্ত": "spring", "শরৎ": "autumn", "শরতে": "in autumn",
    "পনির": "cheese", "প্যারা": "pera", "মণ্ডা": "monda", "সন্দেশ": "sondesh",
    "পেয়ারা": "guava", "ছানা": "chhana", "রসগোল্লা": "rosogolla",
    "চমচম": "chomchom", "পোড়াবাড়ির": "Porabari", "অষ্টগ্রামের": "Ashtagram",
    "বিক্রমপুরের": "Bikrampur", "মুক্তাগাছার": "Muktagachha",
    "ডোমারের": "Domar", "ভীমরুলির": "Bhimruli", "স্বরূপকাঠির": "Swarupkathi",
    "খন্দলের": "Khondol", "বালিশের": "pillow-shaped", "আকারের": "sized",
    "রসের": "syrup", "রঙের": "coloured", "সমতলের": "plain-land",
    "গৌরনদীর": "Gouranadi", "ভারত": "India", "থাইল্যান্ড": "Thailand",
    "মালয়েশিয়া": "Malaysia", "ইন্দোনেশিয়া": "Indonesia",
    "মালদ্বীপ": "Maldives", "শ্রীলঙ্কা": "Sri Lanka", "তুরস্ক": "Türkiye",
    "ভিয়েতনাম": "Vietnam", "চীন": "China", "মিশর": "Egypt",
    "সিঙ্গাপুর": "Singapore", "ব্যাংকক": "Bangkok", "পাতায়া": "Pattaya",
    "ফুকেট": "Phuket", "কুয়ালালামপুর": "Kuala Lumpur", "কলম্বো": "Colombo",
    "ইস্তাম্বুল": "Istanbul", "কাঠমান্ডু": "Kathmandu", "নাগরকোট": "Nagarkot",
    "চিতওয়ান": "Chitwan", "দেনপাসার": "Denpasar", "মক্কা": "Makkah",
    "মদিনা": "Madinah", "জেদ্দা": "Jeddah", "রিয়াদ": "Riyadh",
    "আলউলা": "AlUla", "থিম্পু": "Thimphu", "টাইগার্স": "Tiger's",
    "নেস্ট": "Nest", "পাস": "Pass", "অন্যান্য": "Other", "অঞ্চল": "region",
    "কম্বো": "combo", "বিশ্ব": "world", "শুষ্ক": "dry",
    "অনুমোদিত": "authorised", "ওমরাহ": "Umrah", "শর্তসাপেক্ষ": "conditional",
    "শর্তে": "conditionally", "অনুমোদন": "approval", "ভুটান": "Bhutan",
    "নেপাল": "Nepal", "পাকিস্তান": "Pakistan", "জাপান": "Japan",
    "যুক্তরাজ্য": "United Kingdom", "যুক্তরাষ্ট্র": "United States",
    "কানাডা": "Canada", "অস্ট্রেলিয়া": "Australia", "স্বাস্থ্য": "Health",
    "বাতায়ন": "Portal", "দুর্যোগ": "disaster", "দুর্যোগের": "disaster",
    "বার্তা": "warning", "নারী": "women", "নির্যাতন": "violence",
    "প্রতিরোধ": "prevention", "সহায়তা": "help", "নৌপথ": "waterways",
    "আইনি": "legal", "সেবা": "service", "সেবার": "service",
    "আক্রান্ত": "affected", "আহত": "injured", "অবস্থা": "condition",
    "ফিরতি": "return", "চার্জ": "charge", "প্রাণঘাতী": "life-threatening",
    "বিপদে": "in danger", "পাঠানোর": "sending", "প্রকাশে": "in publication",
    "কৃতিত্ব": "credit", "দেব": "will give", "অন্যের": "someone else's",
    "গ্রুপে": "in the group", "যাচাইয়ের": "verification",
    "সম্পাদনার": "editing", "তোলা": "taken", "খালি": "blank",
    "রাখলে": "if left blank", "কমপক্ষে": "at least", "অক্ষর": "characters",
    "ভুলে": "forgotten", "গেছেন": "have", "সম্পূর্ণ": "complete",
    "মোট": "total", "লড়াই": "battle", "কতজন": "how many people",
    "কবে": "when", "কতটা": "how much", "কয়টি": "how many",
    "কয়টা": "how many", "দিয়ে": "with", "এমন": "such", "মতো": "like",
    "সবার": "everyone's", "পুরো": "whole", "বাকি": "remaining",
    "একসাথে": "together", "নজরে": "at a glance", "তুলনা": "comparison",
    "তুলনার": "comparison", "শিরোনাম": "title", "রঙ": "colour",
    "রঙের": "colour", "ছায়া": "shadow", "ছায়ার": "shadow", "মেজাজ": "mood",
    "বসান": "add", "বসালে": "when added", "মুছে": "delete",
    "ফেলুন": "", "খুলবে": "will open", "পাঠানো": "sending",
    "রাখবেন": "keep", "নেবেন": "take", "ঘুরেছেন": "have visited",
    "চিহ্ন": "symbol", "মাসের": "month", "বামে": "left", "ডানে": "right",
    "সোয়াইপ": "swipe", "চাঁদ": "moon", "ওপর": "on",
    "নির্ভরশীল": "dependent", "পরিসংখ্যান": "statistics",
    "দিনপঞ্জি": "calendar", "গ্রেডিং": "grading", "সিস্টেম": "system",
    "ব্যাকগ্রাউন্ড": "background", "মাসিক": "monthly", "র‍্যাংক": "rank",
    "ফন্ট": "font", "লেখার": "writing", "বদলান": "change",
    "নমুনা": "sample", "স্বাভাবিক": "usual", "সাময়িক": "temporarily",
    "পূর্বাঞ্চল": "Eastern region", "পশ্চিমাঞ্চল": "Western region",
    "ফার্স্ট": "First", "সিট": "Seat", "সাড়ে": "half past",
    "লম্বা": "long", "কাটব": "buy", "কাটা": "buying", "পেজ": "page",
    "উল্টে": "swap", "পেমেন্ট": "payment", "হস্তান্তরযোগ্য": "non-transferable",
    "ক্যাম্পিং": "camping", "সবচেয়ে": "most", "উপযুক্ত": "suitable",
    "কতক্ষণ": "how long", "বিঃদ্রঃ": "Note:", "আনুষঙ্গিক": "related",
    "সবকিছু": "everything", "বদলে": "change", "পরিবর্তিত": "changed",
    "বেলা": "daytime", "নরম": "soft", "আলোয়": "in the light",
    "ভারসাম্যপূর্ণ": "balanced", "ভিড়": "crowd", "সহনীয়": "bearable",
    "আবার": "again", "মিটিয়ে": "settle", "অটো": "auto",
    "কেল্লা": "Fort", "মঞ্জিল": "Manzil", "গম্বুজ": "Dome",
    "মাজার": "shrine", "স্বর্ণমন্দির": "Golden Temple", "মেঘলা": "Meghla",
    "খুঁজলে": "if you search", "খুঁজলেও": "even if you search",
    "গাইডেই": "in this guide", "হাতিরঝিল": "Hatirjheel",
    "সৈকতে": "on the beach", "কুয়াশায়": "in fog", "মোড়া": "wrapped",
    "স্বচ্ছ": "clear", "শীতেই": "in winter", "ফুলের": "flower",
    "রাজ্য": "kingdom", "কাজের": "useful", "তাঁবু": "tent",
    "ভাড়া": "fare", "কিনবেন": "will buy", "নাকি": "or",
    "গিয়ার": "gear", "দল": "group", "নারীদের": "women's",
    "একদম": "absolutely", "করবেন": "will do", "খাজা": "khaja",
    "তিলের": "sesame", "পণ্য": "product", "তৈরি": "made",
    "গঠন": "texture", "আসল": "real", "চেনার": "recognising",
    "কুলফি": "kulfi", "মালাই": "malai", "গরমে": "in the heat",
    "ঠান্ডা": "cold", "দিনভিত্তিক": "day-by-day", "ব্যবহারিক": "practical",
    "মন্দির": "temple", "বৌদ্ধ": "Buddhist", "বিহার": "monastery",
    "ঐতিহাসিক": "historic", "তাজমহল": "Taj Mahal", "বাংলার": "Bengal's",
    "কুষ্টিয়ার": "Kushtia's", "ঢাকার": "Dhaka", "আশেপাশে": "near",
    "পিকনিক": "picnic", "স্পট": "spots", "একবারে": "in one trip",
    "জেলা": "district", "ঘুরে": "touring", "আসা": "coming",
    "ভ্যালি": "Valley", "বিকল্প": "alternatives", "কোথায়": "where",
    "খাওয়া-দাওয়া": "Food and drink", "আন্তর্জাতিক": "International",
    "বিমানবন্দর": "airport", "বিমানবন্দরে": "at the airport",
    "অভ্যন্তরীণ": "domestic", "নিয়মিত": "regular", "মানে": "means",
    "গিয়ে": "going", "কাগজপত্র": "documents", "গোপনীয়তা": "privacy",
    "ব্রিজ": "Bridge", "সংখ্যায়": "in numbers", "জনপ্রিয়": "popular",
    "ট্রেকগুলো": "treks", "চেকপোস্ট": "checkpoint", "প্রস্তুতি": "preparation",
    "জেলাভিত্তিক": "district-wise", "আদব": "etiquette",
    "দর্শনার্থী": "visitors", "ঢুকতে": "enter", "মেরিন": "Marine",
    "ড্রাইভে": "Drive", "নৌভ্রমণের": "boat trip", "হিজরি": "Hijri",
    "আষাঢ়": "Asharh", "ভাদ্র": "Bhadra", "আশ্বিন": "Ashwin",
    "কার্তিক": "Kartik", "অগ্রহায়ণ": "Agrahayan", "পৌষ": "Poush",
    "মাঘ": "Magh", "চৈত্র": "Chaitra", "হুইল": "wheel", "জুম": "zoom",
    "ড্র্যাগে": "drag", "সরান": "move", "ক্লিক": "click",
    "করলেই": "when clicked", "দাম": "price", "জায়গাভেদে": "by place",
    "বদলায়": "varies", "কেনার": "buying", "দোকানে": "at the shop",
    "মানচিত্রে": "on the map", "দেখুন": "see", "খাবার": "food",
    "মানচিত্র": "map", "উত্তরের": "northern", "হোস্ট": "host", "কলা": "banana", "তুলনামূলক": "comparatively",
    "নবগঙ্গা": "Nabaganga", "সিদ্ধেশ্বরী": "Siddheshwari", "মঠ": "Math",
    "প্রাণকেন্দ্রে": "in the centre", "রোড": "Road", "পিঠালি": "pithali",
    "জমে": "is at its best", "গুড়েরটা": "the jaggery one",
    "ভালো": "good", "বেশি": "more", "কাছে": "near",
})
PHRASES.update({
    "আপনার GitHub অ্যাকাউন্টে লগইন থাকতে হবে": "you must be logged in to your GitHub account",
    "অ্যাকাউন্টে লগইন থাকতে হবে": "you must be logged in to your account",
    "জেলা অনুযায়ী ফিল্টার": "Filter by district",
    "ক্যাটাগরি অনুযায়ী ফিল্টার": "Filter by category",
    "ধরন অনুযায়ী ফিল্টার": "Filter by type",
    "ঋতু অনুযায়ী": "Seasonal", "শ্রেণি অনুযায়ী": "by class",
    "কাউন্টারে যাচাই করুন": "verify at the counter",
    "কাউন্টারে যাচাই করে নিন": "verify at the counter",
    "যাচাই করুন": "verify", "যাচাই করে নিন": "please verify",
    "বিস্তারিত দেখুন": "See details", "পছন্দ করুন": "Choose",
    "বেছে নিন": "Choose", "রঙ পছন্দ করুন": "Choose a colour",
    "সাল পছন্দ করুন": "Choose a year", "অঞ্চল পছন্দ করুন": "Choose a region",
    "ভিসার ধরন পছন্দ করুন": "Choose a visa type",
    "বাস ও আসন পছন্দ করুন": "Choose a bus and seat",
    "ছবি পছন্দ করুন": "Choose a photo", "উল্টে দিন": "Swap",
    "পেমেন্ট করুন": "Make payment", "মনে রাখবেন": "Keep in mind",
    "মনে রাখুন": "Keep in mind", "টিক দিন": "tick", "যোগ দিন": "add",
    "লিখে দিন": "write", "কপি করবেন না": "do not copy",
    "হস্তান্তরযোগ্য নয়": "non-transferable",
    "সারা বছর": "all year round", "সারা বছরে": "all year round",
    "আরও গাইড দেখুন": "See more guides", "আরও আবিষ্কার করুন": "Discover more",
    "আরও ফলাফল দেখুন": "See more results", "এক নজরে তুলনা": "Comparison at a glance",
    "উত্তরের শান্ত জনপদ": "the peaceful north",
    "সৌদি আরব": "Saudi Arabia",
    "সংযুক্ত আরব আমিরাত": "United Arab Emirates",
    "চিয়াং মাই": "Chiang Mai", "টাইগার্স নেস্ট": "Tiger's Nest",
    "দেশ খুঁজুন": "Search countries", "বিশ্ব দেখুন": "See the world",
    "বিশ্বভ্রমণের পোস্ট": "World travel posts",
    "ঢাকা থেকে ফ্লাইট": "Flights from Dhaka",
    "ফায়ার সার্ভিস ও সিভিল ডিফেন্স": "Fire Service and Civil Defence",
    "ট্যুরিস্ট পুলিশ হেল্পলাইন": "Tourist Police helpline",
    "স্বাস্থ্য বাতায়ন": "Health Portal",
    "দুর্যোগের আগাম বার্তা": "Disaster early warning",
    "নারী ও শিশু নির্যাতন প্রতিরোধ": "Prevention of violence against women and children",
    "চাইল্ড হেল্পলাইন": "Child helpline",
    "কোস্ট গার্ড জরুরি সেবা": "Coast Guard emergency service",
    "দুদক হটলাইন": "Anti-Corruption Commission hotline",
    "সরকারি আইনি সহায়তা": "Government legal aid",
    "সেবার ধরন": "Type of service",
    "ফর্মটি পূরণ করুন": "Fill in the form",
    "পাঠানোর উপায় পছন্দ করুন": "Choose how to send",
    "যাচাইয়ের পর প্রকাশ": "Published after verification",
    "প্রকাশে যে নামে কৃতিত্ব দেব": "Name to credit in publication",
    "বিস্তারিত লেখা": "Write the details",
    "নিজের লেখা ও নিজের তোলা ছবি": "your own writing and photos taken by you",
    "পাঠানোর আগে জেনে নিন": "Know before sending",
    "অ্যাকাউন্ট খুলুন": "Create account", "অ্যাকাউন্ট নেই?": "No account?",
    "পাসওয়ার্ড ভুলে গেছেন": "Forgot your password",
    "প্রোফাইল সম্পূর্ণ": "Profile complete",
    "কুইজের স্কোর": "Quiz score",
    "বন্ধুর সঙ্গে স্কোরের লড়াই": "Score battle with a friend",
    "অ্যাডমিন প্যানেল": "Admin Panel", "মোট ইউজার": "Total users",
    "সাম্প্রতিক ইউজার": "Recent users",
    "ইউজারের তথ্য লোড হচ্ছে…": "Loading user information…",
    "লগইন এখনো চালু হয়নি।": "Login is not enabled yet.",
    "লাইভ প্রিভিউ": "Live preview", "নমুনা ছবি": "Sample photo",
    "সার্ভারে আপলোড হয়নি": "It is not uploaded to a server",
    "গ্রেডিং সিস্টেম": "Grading system", "মাসিক চ্যালেঞ্জ": "Monthly challenge",
    "ফেসবুকে শেয়ার করার কার্ড": "Card for sharing on Facebook",
    "কার্ড ব্যাকগ্রাউন্ড": "Card background",
    "দিনপঞ্জি": "Calendar", "পরিসংখ্যান": "Statistics",
    "ক্যালেন্ডারের চিহ্ন": "Calendar marks",
    "মাসের ক্যালেন্ডার, বামে ডানে সোয়াইপ করুন": "Monthly calendar — swipe left or right",
    "চাঁদ দেখার ওপর নির্ভরশীল": "Subject to moon sighting",
    "টানা ছুটি": "long break", "খাবারের ধরন": "Food type",
    "ম্যাপের ধরন": "Map type", "ম্যাপে দেখুন": "See on map",
    "মানচিত্রে জেলা ও দর্শনীয় স্থান দেখুন": "See districts and sights on the map",
    "জেলায় ক্লিক করলেই বিস্তারিত খুলবে": "Click a district to open details",
    "হুইল জুম · ড্র্যাগে সরান": "Scroll to zoom · drag to move",
    "দাম জায়গাভেদে বদলায় — কেনার আগে যাচাই করে নিন": "Prices vary by place — verify before buying",
    "৬৪ জেলার স্বাদ": "Tastes of the 64 districts",
    "কুষ্টিয়ার বিখ্যাত তিলের খাজা আর কুলফি মালাই": "Kushtia's Famous Sesame Khaja and Kulfi Malai",
    "একদিনের ছুটিতে ঢাকার কাছের সেরা ৬টি জায়গা: খরচ আর যাওয়ার উপায়সহ": "6 Best Places near Dhaka for a One-Day Break: Costs and How to Get There",
    "ঢাকার আশেপাশে একদিনের ডে-আউট ও পিকনিক স্পট: গোলাপ গ্রাম, জিন্দা পার্ক, মৈনট ঘাটসহ ৮ জায়গা": "One-Day Outings and Picnic Spots near Dhaka: 8 Places including Golap Gram, Zinda Park and Moinot Ghat",
    "বাংলাদেশের ঐতিহাসিক মন্দির ও বৌদ্ধ বিহার ভ্রমণ — কোথায় যাবেন, কী দেখবেন": "Historic Temples and Buddhist Monasteries in Bangladesh — Where to Go and What to See",
    "বাংলাদেশে ক্যাম্পিং গাইড — কোথায় তাঁবুতে থাকা যায়, অনুমতি ও খরচ": "Camping in Bangladesh — Where to Pitch a Tent, Permission and Costs",
    "বাংলার তাজমহল, সোনারগাঁও — কীভাবে যাবেন, খরচ ও দেখার সব তথ্য": "Bengal's Taj Mahal, Sonargaon — How to Get There, Costs and What to See",
    "কুষ্টিয়ার তিলের খাজা আর কুলফি মালাই": "Kushtia's Sesame Khaja and Kulfi Malai",
    "ঢাকা থেকে একদিনের ভ্রমণ": "One-Day Trips from Dhaka",
    "ঢাকার আশেপাশে পিকনিক স্পট": "Picnic Spots near Dhaka",
    "একবারে ৬৪ জেলা ঘুরে আসার গাইড": "Visiting All 64 Districts in One Trip",
    "টেকনাফ থেকে তেঁতুলিয়া গাইড": "Teknaf to Tetulia Guide",
    "ঐতিহাসিক মন্দির ও বৌদ্ধ বিহার বাংলাদেশ": "Historic Temples and Buddhist Monasteries in Bangladesh",
    "বাংলাদেশে ক্যাম্পিং গাইড": "Camping in Bangladesh",
    "বাংলার তাজমহল": "Bengal's Taj Mahal",
    "সাজেক ভ্যালি এখন বন্ধ: কবে খুলবে, বিকল্প কোথায়?": "Sajek Valley is now closed: when will it reopen, and what are the alternatives?",
    "জাফলং কীভাবে যাবেন": "How to get to Jaflong",
    "খাওয়া-দাওয়া": "Food and drink",
    "যেখানে এখন যাবেন না": "Where not to go now",
    "যা একদম করবেন না": "What not to do",
    "দল, পরিবার ও নারীদের নিরাপত্তা": "Safety for groups, families and women",
    "সঙ্গে যা নেবেন (গিয়ার লিস্ট)": "What to take with you (gear list)",
    "তাঁবু ভাড়া নেবেন, নাকি কিনবেন?": "Rent a tent, or buy one?",
    "কোথায় ক্যাম্পিং করা যায়": "Where you can camp",
    "তিলের খাজা: কুষ্টিয়ার GI পণ্য": "Sesame khaja: Kushtia's GI product",
    "কী দিয়ে তৈরি, কীভাবে তৈরি": "What it is made of and how",
    "স্বাদ ও গঠন কেমন": "Taste and texture",
    "আসল খাজা চেনার টিপস": "Tips for recognising real khaja",
    "কুলফি মালাই: গরমে ঠান্ডা স্বাদ": "Kulfi malai: a cold treat in the heat",
    "কতদিন লাগবে": "How long it takes", "খরচ কেমন হবে": "What it will cost",
    "নিরাপত্তা ও ব্যবহারিক টিপস": "Safety and practical tips",
    "শীতে সমুদ্র সবচেয়ে শান্ত": "The sea is calmest in winter",
    "একই সৈকতে সূর্যোদয় ও সূর্যাস্ত": "Sunrise and sunset on the same beach",
    "কুয়াশায় মোড়া চা বাগান": "Tea gardens wrapped in fog",
    "স্বচ্ছ পানি": "Clear water", "শীতেই ফুলের রাজ্য": "A kingdom of flowers in winter",
    "কিছু কাজের টিপস": "Some useful tips",
    "সবচেয়ে উপযুক্ত সময়": "Best time to go",
    "সবচেয়ে উপযুক্ত সময় ও কতক্ষণ": "Best time and how long to allow",
    "জেলার ভেতরে যাতায়াত": "Getting around the district",
    "দিনের বেলা": "Daytime", "সকাল বা বিকেল": "Morning or afternoon",
    "বিকেল থেকে সন্ধ্যা": "Afternoon to evening",
    "সকালের দিকে": "In the morning",
    "বাসের ধরন": "Bus type", "ট্রেনের ধরন": "Train type",
})



_NAME_EN.update({
    "মোঃ": "Md", "আহসান": "Ahosan", "হাবিব": "Habib", "ইমন": "Emon",
    "মোঃ আহসান হাবিব ইমন": "Md Ahosan Habib Emon",
})

try:
    _EN_EXACT = _json_mod.loads(
        (ROOT / "tools" / "en-exact-translations.json").read_text(
            encoding="utf-8"))
except Exception:
    _EN_EXACT = {}
PHRASES.update(_EN_EXACT)
_EN_LONG.update(_EN_EXACT)
_EN_LONG_KEYS = sorted(_EN_LONG, key=len, reverse=True)
# PHRASES/_NAME_EN grew above after their regexes were compiled; rebuild.
_PHRASE_RE = re.compile(
    r"(?<!" + _BN_CHAR + r")(" +
    "|".join(re.escape(k) for k in sorted(PHRASES, key=len, reverse=True)) +
    r")(?!" + _BN_CHAR + r")")
_NAME_RE = re.compile(
    r"(?<!" + _BN_CHAR + r")(" +
    "|".join(re.escape(k) for k in sorted(_NAME_EN, key=len, reverse=True)) +
    r")(?!" + _BN_CHAR + r")")

# --- Proper English cleanup 2026-12-27: fix Banglish grammar patterns
# that survive word-by-word translation (classifiers, imperatives,
# postpositions, danda, transliterated loanwords).
_EN_CLEAN_TOKENS = {
    "Filtar": "filter", "Kjatagori": "category", "Kjalendar": "calendar",
    "Kjalendarer": "calendar", "Ojakaunt": "account", "Ojadomin": "Admin",
    "Pjanel": "Panel", "Bjaj": "badge", "Hotolain": "hotline",
    "Pribhiu": "preview", "Stail": "style", "Kastom": "custom",
    "Fesobuk": "Facebook", "Fesobuke": "on Facebook", "Fesobuker": "Facebook",
    "Thim": "theme", "Leaut": "layout", "Profail": "profile",
    "Chjalenj": "challenge", "Poyent": "points", "Mjape": "on the map",
    "Onolaine": "online", "Onolain": "online", "Kjalokuletor": "calculator",
    "Kjamping": "camping", "Pasoport": "passport", "Pljane": "plan",
    "Pljanar": "planner", "Pljanare": "in the planner", "Kuij": "quiz",
    "Kuijer": "quiz", "Skor": "score", "Skorer": "score", "Stjamp": "stamp",
    "Imeil": "email", "Imeile": "by email", "Oyebosait": "website",
    "Oyebosaite": "on the website", "Oyebosaiter": "website",
    "Kjafe": "café", "Homopej": "Homepage", "Sarch": "Search",
    "Onusondhan": "Search", "Gaide": "guide", "Postar": "poster",
    "Taitel": "title", "Lokeshon": "location", "Dijain": "design",
    "Kompiutarei": "on your computer", "Sarbhare": "to a server",
    "Apolod": "uploaded", "Laibh": "Live", "Kopiraitomukt": "copyright-free",
    "Kredit": "credit", "Laisens": "licence", "Drafot": "draft",
    "Setoap": "setup", "Silekt": "select", "Apodet": "update",
    "Lidarobord": "leaderboard", "Rimaindar": "reminder", "Dayeri": "diary",
    "Singgel": "single", "Dabol": "double", "Kebin": "cabin",
    "Kebiner": "cabin", "Lonche": "on the launch", "Flait": "flight",
    "Ejent": "agent", "Paromit": "permit", "On-Ojaraibhal": "on-arrival",
    "Tripe": "trip", "Relooye": "Railway", "Relooyer": "Railway",
    "Rejistar": "register", "Rifand": "refund", "Cheyar": "chair",
    "Barther": "berth", "Sjatelait": "satellite", "Tjurist": "Tourist",
    "Pulish": "Police", "Fayar": "Fire", "Sibhil": "Civil",
    "Difens": "Defence", "Kost": "Coast", "Gard": "Guard",
    "Biaidobliutie": "BIWTA", "Chaild": "Child", "Primiyam": "premium",
    "Esopi": "SP", "Bording": "boarding", "Eyarokon": "air-conditioned",
    "Dilaks": "Deluxe", "Supar": "Super", "Royel": "Royal",
    "Imperiyal": "Imperial", "Njashonal": "National", "Pjaradais": "Paradise",
    "Heritej": "Heritage", "Sebhen": "Seven", "Siti": "City",
    "Bhiaipi": "VIP", "Eksoklusibh": "Exclusive", "Meghaloy": "Meghalaya",
    "Laksari": "Luxury", "Komofort": "Comfort", "Senchuri": "Century",
    "Speshal": "Special", "Miyami": "Miami", "Jemon": "e.g.",
    "Oichchhik": "optional", "Porodin": "next day", "Aroo": "More",
    "Kibhabe": "How", "Kotodin": "How many days", "Kotojon": "How many people",
    "Kemon": "How", "Kobe": "When", "Kotota": "How much",
    "Koyoti": "How many", "Koyota": "How many", "Theke": "from",
    "Diye": "with", "Moto": "like", "Sobar": "everyone's",
    "Puro": "whole", "Baki": "remaining", "Ekosathe": "together",
    "Nojore": "at a glance", "Tulona": "comparison", "Tulonar": "comparison",
    "Lekha": "writing", "Shironam": "title", "Rong": "colour",
    "Ronger": "colour", "Chhaya": "shadow", "Chhayar": "shadow",
    "Mejaj": "mood", "Bosan": "add", "Bosalei": "when added",
    "Bosobe": "will sit", "Muchhun": "delete", "Khulun": "open",
    "Khulobe": "will open", "Pathan": "send", "Pathano": "sending",
    "Pathanor": "sending", "Rakhoben": "keep", "Neben": "take",
    "Ghurechhen": "have visited", "Dhoron": "type", "Ritu": "season",
    "Shreni": "class", "Shant": "peaceful", "Jonopod": "region",
    "Machh": "fish", "Mangs": "meat", "Fol": "fruit", "Foler": "fruit",
    "Dokan": "shop", "Restoran": "restaurant", "Hat": "haat",
    "Hate": "in the haat", "Chayer": "tea", "Khejurer": "date-palm",
    "Gorur": "beef", "Satokora": "satkara",
    "Chuijhal": "chuijhal", "Goloda": "giant freshwater", "Chingri": "prawn",
    "Modhu": "honey", "Toromuj": "watermelon", "Amora": "hog plum",
    "Lotokon": "lotkon", "Banshokorol": "bamboo shoots", "Pajon": "pajon",
    "Shuntoki": "dried fish", "Samudrik": "sea", "Hroder": "lake",
    "Narokel": "coconut", "Mohisher": "buffalo-milk",
    "Kancha": "raw", "Dudher": "milk", "Sbad": "taste",
    "Shitokal": "winter", "Shitokale": "in winter", "Grishm": "summer",
    "Grishme": "in summer", "Borsha": "monsoon", "Borshay": "in the monsoon",
    "Borshakal": "monsoon", "Bosont": "spring", "Shorote": "in autumn",
    "Bharot": "India", "Thailjand": "Thailand", "Maloyeshiya": "Malaysia",
    "Indoneshiya": "Indonesia", "Malodbip": "Maldives",
    "Shrilongka": "Sri Lanka", "Turosk": "Türkiye", "Bhiyetonam": "Vietnam",
    "Chin": "China", "Mishor": "Egypt", "Singgapur": "Singapore",
    "Bjangkok": "Bangkok", "Pataya": "Pattaya", "Fuket": "Phuket",
    "Kolombo": "Colombo", "Istambul": "Istanbul", "Kathomandu": "Kathmandu",
    "Nagorokot": "Nagarkot", "Chitooyan": "Chitwan", "Denopasar": "Denpasar",
    "Mokka": "Makkah", "Modina": "Madinah", "Jedda": "Jeddah",
    "Riyad": "Riyadh", "Aloula": "AlUla", "Thimpu": "Thimphu",
    "Taigars": "Tiger's", "Onjanj": "Other", "Sbasthj": "health",
    "Durjog": "disaster", "Durjoger": "disaster",
    "Nirjaton": "violence", "Protirodh": "prevention", "Sohayota": "help",
    "Noupoth": "waterways", "Dudok": "Anti-Corruption Commission",
    "Aini": "legal", "Sebar": "service", "Seba": "service",
    "Akrant": "affected", "Ahot": "injured", "Obostha": "condition",
    "Firoti": "return", "Charj": "charge", "Pranoghati": "life-threatening",
    "Bipode": "in danger", "Formoti": "form", "Puron": "fill in",
    "Jachaiyer": "verification", "Prokashe": "in publication",
    "Krititb": "credit", "Deb": "will give", "Namei": "in that name",
    "Grupe": "in the group", "Sompadonar": "editing", "Tola": "taken",
    "Khali": "blank", "Rakhole": "if left blank", "Namoi": "name",
    "Komopokshe": "at least", "Okshor": "characters", "Bhule": "forgotten",
    "Ge-chhen": "have", "Sompurn": "complete", "Mot": "total",
    "Samprotik": "recent", "Iujar": "user", "Iujarer": "user",
    "Lod": "loading", "Hochchhe": "is loading", "Bondhur": "friend's",
    "Loraj": "battle", "Sbabhabik": "usual", "Pothe": "route",
    "Samoyik": "temporarily", "Purbanchol": "Eastern region",
    "Poshchimanchol": "Western region", "Farst": "First", "Sit": "Seat",
    "Sare": "half past", "Lomba": "long", "Katob": "buy", "Kata": "buying",
    "Ulte": "swap", "Pement": "payment", "Hostantorojogj": "non-transferable",
    "Kopi": "copy", "Sobocheye": "most", "Upojukt": "suitable",
    "Kotokshon": "how long", "Bihdroh": "Note:", "Anushonggik": "related",
    "Sobokichhu": "everything", "Bodole": "change", "Poribortit": "changed",
    "Bela": "daytime", "Norom": "soft", "Aloy": "in the light",
    "Bharosamjopurn": "balanced", "Bhiroo": "crowd", "Sohoniy": "bearable",
    "Mitiye": "settle", "Oto": "auto", "Kella": "Fort", "Monjil": "Manzil",
    "Gombuj": "Dome", "Majar": "shrine", "Sbornomondir": "Golden Temple",
    "Meghola": "Meghla", "Likhe": "writing", "Khunjoleo": "if you search",
    "Gaidei": "in this guide", "Hatirojhil": "Hatirjheel",
    "Soikote": "on the beach", "Kuyashay": "in fog", "Mora": "wrapped",
    "Sbochchh": "clear", "Shitei": "in winter", "Fuler": "flower",
    "Rajj": "kingdom", "Kajer": "useful", "Tanbu": "tent",
    "Kinoben": "will buy", "Naki": "or", "Giyar": "gear", "Dol": "group",
    "Narider": "women's", "Ekodom": "absolutely", "Koroben": "will do",
    "Khaja": "khaja", "Ponj": "product",
    "Toiri": "made", "Gothon": "texture", "Asol": "real",
    "Chenar": "recognising", "Kulofi": "kulfi", "Gorome": "in the heat",
    "Thanda": "cold", "Dinobhittik": "day-by-day", "Bjoboharik": "practical",
    "Mandir": "temple", "Bouddho": "Buddhist", "Bihar": "monastery",
    "Oitihasik": "historic", "Tajmahal": "Taj Mahal", "Banglar": "Bengal's",
    "Kushtiar": "Kushtia's", "Dhakar": "Dhaka", "Ashepashe": "near",
    "Pikonik": "picnic", "Ekbare": "in one trip", "Jela": "district",
    "Ghure": "touring", "Bhromone": "while travelling", "Bhromon": "travel",
    "Bhjali": "Valley", "Bikolp": "alternatives", "Khaoya": "food",
    "Daoya": "drink", "Antorjatik": "International", "Bimanobondor": "airport",
    "Bimanobondore": "at the airport", "Obhjontorin": "domestic",
    "Niyomit": "regular", "Mane": "means", "Giye": "going",
    "Kagojopotr": "documents", "Goponiyota": "privacy", "Brij": "Bridge",
    "Songkhjay": "in numbers", "Trekogulo": "treks", "Chekopost": "checkpoint",
    "Prostuti": "preparation", "Jelabhittik": "district-wise",
    "Adob": "etiquette", "Dorshonarthi": "visitors", "Dhukote": "enter",
    "Merin": "Marine", "Draibhe": "Drive", "Noubhromoner": "boat trip",
    "Hijori": "Hijri", "Asharh": "Asharh", "Bhadr": "Bhadra",
    "Ashbin": "Ashwin", "Ogrohayon": "Agrahayan", "Choitr": "Chaitra",
    "Huile": "wheel", "Jum": "zoom", "Drjage": "drag", "Soran": "move",
    "Klik": "click", "Jayogabhede": "by place", "Bodolay": "varies",
    "Manochitre": "on the map", "Dinoponji": "calendar",
    "Porisongkhjan": "statistics", "Chihn": "marks", "Maser": "month",
    "Bame": "left", "Dane": "right", "Soyaip": "swipe", "Chand": "moon",
    "Opor": "on", "Nirbhoroshil": "dependent", "Greding": "grading",
    "Sistem": "system", "Bjakograund": "background", "Masik": "monthly",
    "Lekhar": "writing", "Bodolan": "change",
    "Nomuna": "sample", "Grupe": "in the group",
}
_EN_CLEAN_PHRASES = [
    ("Kushtiar Tiler Khaja Kulfi", "Kushtia's Sesame Khaja and Kulfi"),
    ("Dhaka Theke Ekdiner Vromon", "One-Day Trips from Dhaka"),
    ("Dhakar Ashepashe Picnic Spot", "Picnic Spots near Dhaka"),
    ("Ekbare 64 Jela Ghure Asa Guide", "Visiting All 64 Districts in One Trip"),
    ("Teknaf Theke Tetulia Guide", "Teknaf to Tetulia Guide"),
    ("Oitihasik Mandir Bouddho Bihar Bangladesh",
     "Historic Temples and Buddhist Monasteries in Bangladesh"),
    ("Bangladeshe Camping Guide", "Camping in Bangladesh"),
    ("Banglar Tajmahal", "Bengal's Taj Mahal"),
    ("north Shant Jonopod", "the peaceful north"),
    ("north peaceful region", "the peaceful north"),
    ("district by filter", "Filter by district"),
    ("category by filter", "Filter by category"),
    ("type by filter", "Filter by type"),
    ("district according to Filtar", "Filter by district"),
    ("Kjatagori according to Filtar", "Filter by category"),
    ("Dhoron according to Filtar", "Filter by type"),
    ("at the counter verify do", "verify at the counter"),
    ("at the counter verify", "verify at the counter"),
    ("verify do", "verify"), ("in mind Rakhoben", "Keep in mind"),
    ("in mind keep", "Keep in mind"), ("Ulte given", "Swap"),
    ("Ulte day", "Swap"), ("tick day", "tick"), ("add day", "add"),
    ("Pement do", "Make payment"),
    ("Silekt do", "Select"), ("Pej is", "Page"),
    ("Sarbhare Apolod is not", "It is not uploaded to a server"),
    ("Nomuna photo", "Sample photo"),
    ("login Ekhono Chalu Hoyoni", "Login is not enabled yet"),
    ("Ojakaunt is not?", "No account?"),
    ("Rifand is not", "No refund"),
    ("Ja Ekodom Koroben not", "What not to do"),
    ("Jekhane now go not", "Where not to go now"),
    ("Bhromone Kaje will take", "Useful while travelling"),
    ("Pikonike Kaje will take Emon some tips", "Some useful picnic tips"),
    ("Kotodin will take, Kemon cost will be",
     "How long it takes and what it costs"),
    ("plan Jesob Pej Kaje will take", "Pages useful for planning"),
    ("Haore boat staying Kjamping nine", "camp on a houseboat"),
    ("Hostantorojogj nine", "non-transferable"),
    ("Kopi doing nine", "do not copy"),
    ("Shurur and Gontobj place Ulte day", "Swap start and destination"),
    ("Gontobj write", "Destination"),
    ("Kastom name write", "Custom name"),
    ("your name write", "Write your name"),
    ("post name write", "Write the post name"),
    ("sightseeing place Pin", "sightseeing place pins"),
    ("GI Ponjer Sompurn list", "complete list of GI products"),
    ("national Udjan", "national parks"),
    ("Tana Chhuti", "long-weekend breaks"),
    ("Sbabhabik Pothe", "via the usual route"),
    ("Samoyik closed", "temporarily suspended"),
    ("Farst Sit", "First Seat"),
    ("Hijori Kjalendar according to", "by the Hijri calendar"),
    ("Songbad according to", "according to news reports"),
    ("Shreni according to", "Varies by class"),
    ("Ritu according to", "Seasonal"),
    ("of the bus ticket Onolaine how Katob?",
     "How do I buy a bus ticket online?"),
    ("of the train ticket Kot day before Kata goes?",
     "How many days in advance can train tickets be bought?"),
    ("mainly of the night bus", "mainly night buses"),
    ("Lomba of the night journey", "long overnight journey"),
    ("1 of the night", "1 night"),
    ("visited of the district Stjamp/photo", "visited-district stamp/photo"),
    ("Kobhar of the photo link", "cover photo link"),
    ("of the photo Kredit and Laisens", "photo credit and licence"),
    ("district Klik if done details Khulobe",
     "Click a district to open details"),
    ("login if done grade Ojakaunte save will stay",
     "If you log in, your grade is saved to your account"),
    ("Aroo guide see", "See more guides"),
    ("Aroo Abishkar do", "Discover more"),
    ("Aroo Folafol see", "See more results"),
    ("one Nojore Tulona", "comparison at a glance"),
    ("which bus Neben?", "Which bus should you take?"),
    ("which which district Ghurechhen, choice do",
     "Tick the districts you have visited"),
    ("64 of the district Sbad", "Tastes of the 64 districts"),
    ("Bos Kebiner tea-Nashota", "tea and snacks at the bus cabin"),
    ("seven Ronger tea", "seven-colour tea"),
    ("Somotoler tea", "plain-land tea"),
    ("seven colour tea", "seven-colour tea"),
    ("plain-land of tea", "plain-land tea"),
    ("Huile Jum · Drjage Soran", "Scroll to zoom · drag to move"),
    ("Dam Jayogabhede Bodolay — to buy before verify doing take",
     "Prices vary by place — verify before buying"),
    ("Mjape see", "See on map"),
    ("Manochitre district and sightseeing place see",
     "See districts and sights on the map"),
    ("food to see Dhoron", "Food type"), ("map Dhoron", "Map type"),
    ("Desh Search", "Search countries"), ("Onchol choice do", "Choose a region"),
    ("visa Dhoron choice do", "Choose a visa type"),
    ("Kombo Trip route", "Combo trip route"),
    ("Bishb see", "See the world"), ("Bishbobhromoner post", "World travel posts"),
    ("Dhaka from Flait", "Flights from Dhaka"),
    ("Shushk season", "dry season"), ("Gorom less stays", "less hot"),
    ("Onumodit Ejent", "authorised agent"),
    ("Omorah/Shortosapeksh", "Umrah/conditional"),
    ("Shorte I-visa", "conditional e-visa"),
    ("Onolain Onumodon", "online approval"),
    ("Fayar Service and Sibhil Difens", "Fire Service and Civil Defence"),
    ("Tjurist Pulish helpline", "Tourist Police helpline"),
    ("Sbasthj Batayon", "Health Portal"),
    ("Durjoger advance Barta", "disaster early warning"),
    ("Nari and children Nirjaton Protirodh",
     "prevention of violence against women and children"),
    ("Chaild helpline (children Sohayota)", "Child helpline"),
    ("Biaidobliutie Hotolain (Noupoth)", "BIWTA hotline (waterways)"),
    ("Kost Gard emergency Seba", "Coast Guard emergency service"),
    ("Dudok Hotolain", "Anti-Corruption Commission hotline"),
    ("government Aini Sohayota", "government legal aid"),
    ("Sebar Dhoron", "Type of service"),
    ("Pranoghati Bipode before 999", "In a life-threatening emergency, call 999 first"),
    ("Jelabhittik number where will get?", "Where to get district-wise numbers?"),
    ("call doing time Ja Boloben", "What to say when you call"),
    ("where Achhen", "where you are"),
    ("Kotojon Akrant", "how many people are affected"),
    ("Formoti Puron do", "Fill in the form"),
    ("Pathanor way choice do", "Choose how to send"),
    ("Jachaiyer Por published", "Published after verification"),
    ("Prokashe Je named Krititb Deb", "Name to credit in publication"),
    ("details Lekha", "Write the details"),
    ("I confirm Korochhi — this Lekha and photo",
     "I confirm — this writing and photo are my own"),
    ("Amar own", "my own"), ("Fesobuk Grupe post do", "Post in the Facebook group"),
    ("Imeile Pathan", "Send by email"), ("Lekha Copy", "Copy the text"),
    ("Pathanor before Jene take", "Know before sending"),
    ("verify and Sompadonar Por", "after verification and editing"),
    ("own Lekha and own Tola photo", "your own writing and photos taken by you"),
    ("Khali Rakhole your Namoi will stay", "Leave blank to keep your name"),
    ("Komopokshe 6 Okshor", "At least 6 characters"),
    ("Ojakaunt Khulun", "Create account"),
    ("password Bhule Gechhen", "Forgot your password"),
    ("Profail 0% Sompurn", "Profile 0% complete"),
    ("Kuijer Skor", "Quiz score"),
    ("Bondhur with Skorer Lorai", "Score battle with a friend"),
    ("Ojadomin Pjanel", "Admin Panel"), ("Mot Iujar", "Total users"),
    ("Samprotik Iujar", "Recent users"),
    ("Iujarer information Lod Hochchhe", "Loading user information"),
    ("Font Stail, Lekhar Rong and Chhayar Rong yourself Bodolan",
     "Change the font style, text colour and shadow colour yourself"),
    ("Mejaj according to Thim choosing Fesobuker Map right do",
     "Choose a theme by mood and set the Facebook size"),
    ("Laibh Pribhiu", "Live preview"),
    ("Greding Sistem", "Grading system"),
    ("Fesobuke share doing card", "Card for sharing on Facebook"),
    ("card Bjakograund", "card background"),
    ("Masik Chjalenj", "Monthly challenge"), ("Lidarobord", "Leaderboard"),
    ("Dinoponji", "Calendar"), ("Porisongkhjan", "Statistics"),
    ("Kjalendarer Chihn", "Calendar marks"),
    ("Maser Kjalendar, Bame Dane Soyaip do",
     "Monthly calendar — swipe left or right"),
    ("Chand to see Opor Nirbhoroshil", "Subject to moon sighting"),
    ("Sajek Bhjali now closed: Kobe Khulobe, Bikolp where?",
     "Sajek Valley is now closed: when will it reopen, and what are the alternatives?"),
    ("Jaflong Kibhabe go", "How to get to Jaflong"),
    ("Ekobar Ber via 64 district Ghure Asoben Kibhabe",
     "How to tour all 64 districts in one trip"),
    ("Teknaf from Tetulia Kibhabe Ghuroben: Kotodin will take, Kemon cost will be",
     "Teknaf to Tetulia: how to travel, how long it takes and what it costs"),
    ("Sundarbans: Khulna from Ekodiner Baroti plan",
     "Sundarbans: one-day plan from Khulna"),
    ("Khaoya-Daoya", "Food and drink"),
    ("Antorjatik Bimanobondor", "International airports"),
    ("Obhjontorin route — Dhaka from where", "Domestic routes — from Dhaka to where"),
    ("Jesob Bimanobondore Niyomit Flait is not",
     "Airports without regular flights"),
    ("GI Ponj Mane what", "What GI product means"),
    ("Bhromone Giye where will get", "Where to get it while travelling"),
    ("visa and SDF fee — of going Agei Ja Janote will be",
     "Visa and SDF fee — what to know before you go"),
    ("cost Banchanor Asol Koushol", "Real ways to save on costs"),
    ("Kagojopotr, Goponiyota and safety", "Documents, privacy and safety"),
    ("Hardinge Brij where", "Where Hardinge Bridge is"),
    ("bridge Kot big — Songkhjay", "How big the bridge is — in numbers"),
    ("popular Trekogulo", "Popular treks"),
    ("Onumoti, guide and Chekopost", "Permission, guides and checkpoints"),
    ("Prostuti and safety", "Preparation and safety"),
    ("Jelabhittik list", "District-wise list"),
    ("to see time Adob", "Etiquette when visiting"),
    ("Dorshonarthi Dhukote can whether", "Can visitors enter?"),
    ("Merin Draibhe of going way", "How to get to Marine Drive"),
    ("Noubhromoner best place", "Best places for a boat trip"),
    ("in winter sea Sobocheye Shant", "The sea is calmest in winter"),
    ("same Soikote sunrise and sunset", "Sunrise and sunset on the same beach"),
    ("Kuyashay Mora tea garden", "Tea gardens wrapped in fog"),
    ("Sbochchh Pani", "Clear water"),
    ("Shitei Fuler Rajj", "A kingdom of flowers in winter"),
    ("some Kajer tips", "Some useful tips"),
    ("Jekhane now go not", "Where not to go now"),
    ("where Kjamping doing goes", "Where you can camp"),
    ("Tanbu fare Neben, Naki Kinoben?", "Rent a tent, or buy one?"),
    ("with Ja Neben (Giyar List)", "What to take with you (gear list)"),
    ("Dol, Poribar and Narider safety", "Safety for groups, families and women"),
    ("Tiler Khaja: Kushtia GI Ponj", "Sesame khaja: Kushtia's GI product"),
    ("what Diye Toiri, how Toiri", "What it is made of and how"),
    ("Sbad and Gothon Kemon", "Taste and texture"),
    ("Asol Khaja Chenar tips", "Tips for recognising real khaja"),
    ("Kulofi Malai: Gorome Thanda Sbad", "Kulfi malai: a cold treat in the heat"),
    ("Dinobhittik plan (5–6 of the day Nomuna)", "Day-by-day plan (5–6 day sample)"),
    ("cost Kemon will be", "What it will cost"),
    ("safety and Bjoboharik tips", "Safety and practical tips"),
]
_EN_TOKEN_RE = re.compile(
    r"\b(" + "|".join(re.escape(k) for k in sorted(_EN_CLEAN_TOKENS, key=len, reverse=True)) + r")\b")

def _proper_en_cleanup(s):
    if not s:
        return s
    out = s.replace("।", ".")
    for bn, en in _EN_CLEAN_PHRASES:
        if bn in out:
            out = out.replace(bn, en)
    # aria-labels: "X — details see" -> "See details: X"
    out = re.sub(r"^(.+?)\s+—\s+details see\.?$", r"See details: \1", out)
    out = out.replace("— details see", "— see details")
    # imperatives: "colour choice do" -> "Choose colour"
    out = re.sub(r"^([A-Za-z][A-Za-z /&'-]*?)\s+choice do\.?$",
                 lambda m: "Choose " + m.group(1)[0].lower() + m.group(1)[1:], out)
    out = re.sub(r"\b([A-Za-z][A-Za-z /&'-]*?)\s+choice do\b",
                 lambda m: "choose " + m.group(1), out)
    # placeholders: "place name, district write…" -> "Type a place name, district…"
    out = re.sub(r"^(🔍\s*)(.+?)\s+write…$", r"\1Type \2…", out)
    out = re.sub(r"^(.+?)\s+write…$", r"Type \1…", out)
    # train/bus classifiers and times
    out = re.sub(r"\b0ti daily, of the rest weekly closed is\b",
                 "No train runs daily; each has a weekly off day", out)
    out = re.sub(r"\b(\d+)ti daily, of the rest weekly closed is\b",
                 r"\1 trains run daily; the others have a weekly off day", out)
    out = re.sub(r"\b(\d+)ti train\b", r"\1 trains", out)
    out = re.sub(r"\b(\d+)ti\b", r"\1", out)
    out = re.sub(r"\bSare (\d+)ta\b", r"\1:30", out)
    out = re.sub(r"\bSare (\d+)–(\d+) hours\b", r"\1.5–\2 hours", out)
    out = re.sub(r"\bhalf past (\d+)ta\b", r"\1:30", out)
    out = re.sub(r"\babout (\d+)ta\b", r"about \1:00", out)
    out = re.sub(r"\b(\d+)ta–", r"\1:00–", out)
    out = re.sub(r"\b(\d+)ta\b", r"\1", out)
    out = re.sub(r"\(Porodin\)", "(next day)", out)
    # call-number sentences: "… 102 on the number Call" -> "… Call 102"
    out = re.sub(r"(\d[\d/]*)\s+on the number Call\b", r"Call \1", out)
    out = _EN_TOKEN_RE.sub(lambda m: _EN_CLEAN_TOKENS[m.group(1)], out)
    out = re.sub(r"\b(\d+) Proshner Bjangk\b", r"\1-question bank", out)
    out = out.replace("Jemon:", "e.g.").replace("Jemon", "e.g.")
    out = re.sub(r"\bverify do\b", "verify", out)
    out = re.sub(r"\bchoice do\b", "choose", out)
    out = re.sub(r"\s+([.,;:!?])", r"\1", out)
    out = re.sub(r"\.\.+", ".", out)
    out = re.sub(r"\s{2,}", " ", out)
    return out


_CONS = {
    "ক": "k", "খ": "kh", "গ": "g", "ঘ": "gh", "ঙ": "ng", "চ": "ch",
    "ছ": "chh", "জ": "j", "ঝ": "jh", "ঞ": "n", "ট": "t", "ঠ": "th",
    "ড": "d", "ঢ": "dh", "ণ": "n", "ত": "t", "থ": "th", "দ": "d",
    "ধ": "dh", "ন": "n", "প": "p", "ফ": "f", "ব": "b", "ভ": "bh",
    "ম": "m", "য": "j", "র": "r", "ল": "l", "শ": "sh", "ষ": "sh",
    "স": "s", "হ": "h", "ড়": "r", "ঢ়": "rh", "য়": "y", "ৎ": "t",
}
_VOW = {"অ": "o", "আ": "a", "ই": "i", "ঈ": "i", "উ": "u", "ঊ": "u",
        "ঋ": "ri", "এ": "e", "ঐ": "oi", "ও": "o", "ঔ": "ou"}
_SIGN = {"া": "a", "ি": "i", "ী": "i", "ু": "u", "ূ": "u", "ৃ": "ri",
         "ে": "e", "ৈ": "oi", "ো": "o", "ৌ": "ou"}


def _translit_word(w):
    if w in _NAME_EN:
        return _NAME_EN[w]
    if w in _WORD_EN:
        return _WORD_EN[w]
    # সাধারণ suffix খুলে stem খোঁজা (জেলার/হোটেলে/নামগুলো)
    for suf, tail in (("গুলোর", "s"), ("গুলো", "s"), ("দের", ""),
                      ("ের", ""), ("র", ""), ("তে", ""), ("য়", ""),
                      ("কে", ""), ("টি", ""), ("টা", "")):
        if w.endswith(suf) and len(w) > len(suf) + 1:
            stem = w[:-len(suf)]
            if stem in _NAME_EN:
                return _NAME_EN[stem] + tail
            if stem in _WORD_EN:
                return _WORD_EN[stem] + tail
    out, i, n = [], 0, len(w)
    while i < n:
        ch = w[i]
        # nukta যুক্ত অক্ষর (ড়/ঢ়/য় দুই codepoint-এও আসে)
        if ch in "ডঢয" and i + 1 < n and w[i + 1] == "়":
            base = {"ড": "r", "ঢ": "rh", "য": "y"}[ch]
            i += 2
            if i < n and w[i] == "্":
                out.append(base); i += 1; continue
            if i < n and w[i] in _SIGN:
                out.append(base + _SIGN[w[i]]); i += 1; continue
            out.append(base if i >= n else base + "o")
            continue
        if ch in _CONS:
            base = _CONS[ch]
            i += 1
            if i < n and w[i] == "্":          # virama: inherent নয়
                out.append(base); i += 1; continue
            if i < n and w[i] in _SIGN:
                out.append(base + _SIGN[w[i]]); i += 1; continue
            # শব্দের শেষে inherent 'o' পড়ে না (বাজার=bajar, হোটেল=hotel)
            out.append(base if i >= n else base + "o")
            continue
        if ch in _VOW:
            out.append(_VOW[ch]); i += 1; continue
        if ch == "ং":
            out.append("ng"); i += 1; continue
        if ch == "ঃ":
            out.append("h"); i += 1; continue
        if ch == "ঁ":
            out.append("n"); i += 1; continue
        if ch in _SIGN:
            out.append(_SIGN[ch]); i += 1; continue
        if ch.isdigit() or "০" <= ch <= "৯":
            out.append(ch.translate(BN_DIGITS)); i += 1; continue
        i += 1  # virama/nukta/ZWJ ইত্যাদি বাদ
    s = "".join(out)
    return s[:1].upper() + s[1:] if s else s


@functools.lru_cache(maxsize=32768)
def scrub_en_text(s):
    """একটা লেখার খণ্ড পুরো English (শূন্য বাংলা অক্ষর)।"""
    if not _BN_RE.search(s):
        return s
    core = s.strip()
    if core in _EN_LONG:
        return s.replace(core, _EN_LONG[core]).replace("৳", "Tk ").replace("।", ".")
    out = translate_text(s)
    if not _BN_RE.search(out):
        return _proper_en_cleanup(out)
    if len(out) > 50:
        for k in _EN_LONG_KEYS:
            if k in out:
                out = out.replace(k, _EN_LONG[k].replace("৳", "Tk "))
        if not _BN_RE.search(out):
            return _proper_en_cleanup(out)
    # Keep phrase translations even when other words remain Bangla;
    # otherwise dict_only's work was discarded by the guard above and
    # known phrases (সারা বছর, কাউন্টারে যাচাই করুন) became Banglish.
    out = _PHRASE_RE.sub(lambda m: PHRASES[m.group(1)], out)
    out = _NAME_RE.sub(lambda m: _NAME_EN[m.group(1)], out)
    out = re.sub(r"[\u0980-\u09FF]+",
                 lambda m: _translit_word(m.group(0)), out)
    out = out.translate(BN_DIGITS)
    return _proper_en_cleanup(out.replace("৳", "Tk "))


def _encode_bn_url(url):
    return "".join(
        _urlparse.quote(ch) if "\u0980" <= ch <= "\u09ff" else ch
        for ch in url)


def scrub_en_page(txt):
    """English পেজের পুরো HTML: English লোগো + শূন্য বাংলা।"""
    # English লোগো (বাংলা পেজে মূল লোগোই থাকে)
    txt = txt.replace("logo-transparent", "logo-english-transparent")
    # JSON-LD: string মানগুলো English, URL percent-encode
    def _ld(m):
        try:
            data = _json_mod.loads(m.group(2))
        except Exception:
            return m.group(1) + scrub_en_text(m.group(2)) + m.group(3)
        def walk(x):
            if isinstance(x, str):
                if x.startswith(("http://", "https://")):
                    return _encode_bn_url(x)
                return scrub_en_text(x)
            if isinstance(x, list):
                return [walk(v) for v in x]
            if isinstance(x, dict):
                return {k: walk(v) for k, v in x.items()}
            return x
        return (m.group(1) + _json_mod.dumps(walk(data),
                ensure_ascii=False) + m.group(3))
    txt = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)',
                 _ld, txt, flags=re.S)
    # inline script: শুধু বাংলা শব্দ বদল (কোড অপরিবর্তিত)
    def _inline(m):
        body = m.group(2)
        if _BN_RE.search(body):
            body = _PHRASE_RE.sub(lambda x: PHRASES[x.group(1)], body)
            body = _NAME_RE.sub(lambda x: _NAME_EN[x.group(1)], body)
            body = re.sub(r"[\u0980-\u09FF]+",
                          lambda x: _translit_word(x.group(0)), body)
            body = body.translate(BN_DIGITS)
        return m.group(1) + body + m.group(3)
    txt = re.sub(r"(<script[^>]*>)(.*?)(</script>)", _inline, txt, flags=re.S)
    # attribute মান (href/src-এ বাংলা থাকলে encode/English খোঁজা)
    def _attr(m):
        name, val = m.group(1), m.group(2)
        if not _BN_RE.search(val):
            return m.group(0)
        if name in ("href", "src", "action"):
            if "?" in val and ("q=" in val or "from=" in val or "to=" in val):
                return f'{name}="{scrub_en_text(val)}"'
            return f'{name}="{_encode_bn_url(val)}"'
        return f'{name}="{scrub_en_text(val)}"'
    txt = re.sub(r'\b(href|src|action|content|alt|title|aria-label|'
                 r'placeholder|value|data-[a-z0-9-]+)="([^"]*)"', _attr, txt)
    # দৃশ্যমান লেখা + comment
    txt = re.sub(r">([^<]+)<",
                 lambda m: ">" + scrub_en_text(m.group(1)) + "<", txt)
    txt = re.sub(r"<!--(.*?)-->",
                 lambda m: "<!--" + scrub_en_text(m.group(1)) + "-->",
                 txt, flags=re.S)
    return txt.replace("৳", "Tk ").replace("।", ".")


# অডিট ২০২৬-১২-২১: English পেজের title/description পরিষ্কার English হবে
# (আগে বাংলা-English মিশে ভাঙা বাক্য হতো)। পোস্টের ক্ষেত্রে slug থেকে
# অর্থবহ English শিরোনাম; মূল বাংলা H1/লেখা আগের মতোই Google Translate-এ।
_STATIC_EN_TITLES = {
    "index.html": "Bangladesh Tourist Places: All 64 Districts, Hotels & Costs",
    "404.html": "Page Not Found (404) | Vromon Ar Golpo",
    "about.html": "About Us | Vromon Ar Golpo",
    "calculator.html": "Travel Budget Calculator | Vromon Ar Golpo",
    "contact.html": "Contact | Vromon Ar Golpo",
    "credits.html": "Open Source & Credits | Vromon Ar Golpo",
    "editorial-policy.html": "Editorial Policy | Vromon Ar Golpo",
    "emergency.html": "Emergency Numbers in Bangladesh — 999, Fire 102 | Vromon Ar Golpo",
    "explore.html": "Explore — All Travel Guides Together | Vromon Ar Golpo",
    "famous.html": "Famous Places to Visit in Bangladesh | Vromon Ar Golpo",
    "food-map.html": "Food Map — Famous Food of 64 Districts | Vromon Ar Golpo",
    "food.html": "Famous Food of Bangladesh by District | Vromon Ar Golpo",
    "gallery.html": "Photo Gallery | Vromon Ar Golpo",
    "hotels.html": "Bangladesh Hotels in 64 Districts: Phone Numbers & Rates",
    "launch.html": "Launch Routes from Dhaka — Fares & Times | Vromon Ar Golpo",
    "map.html": "Map of Bangladesh — Districts & Places | Vromon Ar Golpo",
    "photocard.html": "Travel Poster Card Maker — Your Photo, HD PNG | Vromon Ar Golpo",
    "planner.html": "Trip Planner | Vromon Ar Golpo",
    "popular.html": "Popular Travel Guides | Vromon Ar Golpo",
    "travelers.html": "Travellers of Bangladesh | Vromon Ar Golpo",
    "privacy-policy.html": "Privacy Policy | Vromon Ar Golpo",
    "profile.html": "My Profile — Sign In | Vromon Ar Golpo",
    "public-holidays.html": "Public Holidays in Bangladesh 2026–2027 | Vromon Ar Golpo",
    "quiz.html": "Travel Quiz — How Well Do You Know Bangladesh? | Vromon Ar Golpo",
    "route.html": "Route Planner — Bus Routes & Map | Vromon Ar Golpo",
    "search.html": "Search — Places, Hotels, Trains & Buses | Vromon Ar Golpo",
    "smart-tools.html": "Smart Travel Tools — 53 Free Tools | Vromon Ar Golpo",
    "submit.html": "Send Info About Your Area | Vromon Ar Golpo",
    "terms.html": "Terms of Use | Vromon Ar Golpo",
    "train.html": "Bangladesh Train Times: Timetables, Fares & Weekly Off Days",
    "bus.html": "Bangladesh Bus Routes: Fares, Times & Counters | Vromon Ar Golpo",
    "travel-grade.html": "My Travel Grade — Points for Every Place in Bangladesh | Vromon Ar Golpo",
    "where-today.html": "Where Shall I Go Today? Places by Budget & Time | Vromon Ar Golpo",
    "world.html": "World Travel from Bangladesh — Visa & Budget Guides | Vromon Ar Golpo",
    "districts/index.html": "Travel Guides to All 64 Districts of Bangladesh | Vromon Ar Golpo",
    "divisions/index.html": "Travel Guides by Division in Bangladesh | Vromon Ar Golpo",
    "posts/index.html": "All Travel Posts & Guides | Vromon Ar Golpo",
}
_SLUG_WORDS = {"coxs": "Cox's", "st": "St.", "bd": "Bangladesh", "gi": "GI", "theke": "to", "vromon": "Travel", "jela": "Districts", "stholbondor": "Land Port", "nodir": "River", "mohona": "Confluence", "bihar": "Vihara", "mandir": "Temple", "bangladeshe": "in Bangladesh", "banglar": "Bengal's",
               "saint": "Saint", "martin": "Martin", "ai": "AI", "ar": "AR",
               "qr": "QR", "pdf": "PDF", "hd": "HD"}

_SLUG_SMALL = {"and", "of", "the", "in", "on", "at", "to"}

def _slug_title(slug):
    words = [w for w in slug.split("-") if w]
    return " ".join(
        _SLUG_WORDS.get(w, w if (i and w in _SLUG_SMALL) else w.capitalize())
        for i, w in enumerate(words))

# audit 2026-12-26: English পেজে বন্ধ/নিষেধাজ্ঞার warning title/desc/banner-এ
# স্পষ্ট থাকবে — যাওয়ার invitation মনে হবে না। তারিখ বাংলা গাইডের সঙ্গে মিলিয়ে।
_EN_WARNINGS = {
    "posts/sajek-valley-rangamati.html": (
        "Sajek Valley Is Closed Now — Do Not Go or Book",
        "Sajek Valley is closed to tourists since 22 October 2026 until further notice. Do not go, book or pay in advance; check the Rangamati district notice before planning.",
        "⚠️ <strong>Sajek is closed to tourists</strong> since 22 October 2026 until further notice. Do not go, book or pay in advance. Check the latest Rangamati district administration notice before planning any trip."),
    "posts/bandarban-travel-guide.html": (
        "Bandarban Travel Guide — Ruma, Thanchi & Roangchhari Restricted",
        "Bandarban town guide with a restriction warning: Ruma, Thanchi and Roangchhari are restricted for tourists since 19 December 2026 until further notice. Do not book those areas.",
        "⚠️ <strong>Restriction warning:</strong> Ruma, Thanchi and Roangchhari in Bandarban are restricted for tourists since 19 December 2026 until further notice, and the Chimbuk–Nilgiri route is discouraged. Do not go or book those areas; verify the latest district notice."),
    "districts/bandarban.html": (
        "Bandarban District — All Posts & Hotels (Restriction Warning)",
        "All Bandarban posts and hotels, with a warning: Ruma, Thanchi and Roangchhari are restricted for tourists since 19 December 2026 until further notice.",
        "⚠️ <strong>Restriction warning:</strong> Ruma, Thanchi and Roangchhari are restricted for tourists since 19 December 2026 until further notice. Do not go or book those areas."),
    "posts/nilgiri-bandarban.html": (
        "Nilgiri Bandarban — Route Discouraged, Do Not Book Now",
        "Nilgiri in Bandarban: the Chimbuk–Nilgiri route is discouraged and nearby upazilas are restricted since December 2026. Do not go or book now; verify the latest notice.",
        "⚠️ <strong>Do not go or book now:</strong> the Chimbuk–Nilgiri route is discouraged and Ruma, Thanchi and Roangchhari are restricted for tourists until further notice."),
    "posts/bogalake-bandarban.html": (
        "Boga Lake Bandarban — Restricted Area, Do Not Go Now",
        "Boga Lake is in Ruma, Bandarban, restricted for tourists since 19 December 2026 until further notice. Do not go or book now.",
        "⚠️ <strong>Restricted area:</strong> Boga Lake (Ruma) is restricted for tourists since 19 December 2026 until further notice. Do not go or book now."),
    "posts/debotakhum-bandarban.html": (
        "Debotakhum Bandarban — Restricted Area, Do Not Go Now",
        "Debotakhum is in Roangchhari, Bandarban, restricted for tourists since 19 December 2026 until further notice. Do not go or book now.",
        "⚠️ <strong>Restricted area:</strong> Debotakhum (Roangchhari) is restricted for tourists since 19 December 2026 until further notice. Do not go or book now."),
}

# শীর্ষ ৫ গাইডের যাচাই করা লম্বা English সারসংক্ষেপ (2026-12-29)।
# তথ্য শুধু বাংলা গাইডের নিজের লেখা থেকে — বানানো দাম/ফোন নয়,
# যাতায়াতের সময় আনুমানিক। সাজেক/বান্দরবানে সতর্কতাই প্রথমে।
_EN_GUIDE_SUMMARIES = {
    "coxs-bazar-travel-guide": {
        "paragraphs": [
            "Cox's Bazar is Bangladesh's best-known seaside destination, "
            "with a long sandy beach along the Bay of Bengal. The main "
            "beach points in town are Laboni, Sugandha and Kolatoli, "
            "best enjoyed for an early-morning walk and for sunset. "
            "Beyond the town beach, the guide covers Himchhari National "
            "Park, the quieter Inani Beach, the coastal Marine Drive, "
            "Maheshkhali Island and the Buddhist monasteries of Ramu. "
            "Teknaf and Saint Martin Island need separate planning and "
            "seasonal rules, so check those pages before combining them "
            "with a Cox's Bazar trip.",
            "From Dhaka you can travel by bus, train or air. The bus "
            "journey usually takes roughly 9 to 12 hours and can take "
            "longer in traffic; the direct intercity train takes about "
            "8 to 9 hours, and the flight about 1 hour. From Chattogram, "
            "the bus takes roughly 4 to 5 hours. In town, auto-rickshaws "
            "are the usual way to get around, and many hotels are within "
            "walking distance of the beach. For Himchhari and Inani along "
            "Marine Drive, agree the route, stops and fare with the "
            "driver before setting out.",
            "The most comfortable season is roughly November to March, "
            "when the weather is dry and cooler, but this is also the "
            "busiest time, so book transport and hotels early in holiday "
            "periods. In the monsoon, roughly June to September, the sea "
            "can be rough and rain may disrupt sightseeing; take extra "
            "care if swimming and always follow official weather warnings "
            "in cyclone season. Schedules and fares change, so verify "
            "them through official sources before buying tickets.",
        ],
        "covers": [
            "Laboni, Sugandha and Kolatoli beach points",
            "Himchhari, Inani Beach and Marine Drive",
            "Maheshkhali Island and Ramu monasteries",
            "Bus, train and flight options from Dhaka, with approximate times",
            "Where to stay, what to eat and the best season to visit",
        ],
    },
    "sylhet-travel-guide": {
        "paragraphs": [
            "Sylhet combines a historic city with green hills, tea "
            "gardens and clear rivers near the Meghalaya border. In the "
            "city, the guide covers the shrines of Hazrat Shah Jalal and "
            "Shah Paran, the Malnicherra and Lakkatura tea gardens, and "
            "the Keane Bridge over the Surma River. Day trips from the "
            "city reach Jaflong and the Tamabil border area, the "
            "blue-green water of Lalakhal, the Ratargul swamp forest, "
            "Bichanakandi and the white stones of Bholaganj Sada Pathor.",
            "From Dhaka, intercity trains take roughly six and a half to "
            "eight hours, buses usually about 5 to 6 hours (longer when "
            "the Dhaka-Sylhet highway is congested or under repair), and "
            "flights to Osmani International Airport about 45 to 60 "
            "minutes, with a short transfer into the city. Rickshaws and "
            "CNG auto-rickshaws serve the city; for Jaflong, Ratargul, "
            "Bichanakandi or Sada Pathor, most visitors hire a car or CNG "
            "for the day and, where needed, a boat, agreeing the fare "
            "and stops in advance.",
            "There is no single best season for Sylhet. In the monsoon, "
            "roughly June to September, Ratargul is flooded, the stone "
            "rivers carry more water and the hills are at their greenest, "
            "but heavy rain, strong currents and flooding can close roads "
            "or boat trips. In the dry season, roughly November to "
            "February, the weather is comfortable and Lalakhal's water "
            "colour is at its best, while Ratargul and the rivers hold "
            "less water. Late September to October is often a good "
            "balance. Check the weather and local notices before travelling.",
        ],
        "covers": [
            "Shah Jalal and Shah Paran shrines, tea gardens and Keane Bridge",
            "Jaflong, Lalakhal, Ratargul, Bichanakandi and Sada Pathor",
            "Train, bus and flight options from Dhaka, with approximate times",
            "Best season for each place, and monsoon cautions",
            "Where to stay and what to eat",
        ],
    },
    "sajek-valley-rangamati": {
        "paragraphs": [
            "Warning: Sajek Valley is closed to tourists. Since "
            "22 October 2026, the Rangamati district administration has "
            "suspended tourist travel to Sajek until further notice, and "
            "no reopening date has been announced. Do not plan a trip "
            "there, and do not book or pay anyone in advance for Sajek. "
            "If anyone offers to take you there or to arrange a booking "
            "while the closure is in force, treat the offer with caution.",
            "Sajek is in Baghaichhari upazila of Rangamati district. In "
            "normal times, visitors travelled via Khagrachhari and "
            "Dighinala, registering at the Baghaihat checkpoint and "
            "continuing by local jeep, but tourist movement on that route "
            "is currently stopped. The season does not change this: "
            "October to March is usually the comfortable season and the "
            "monsoon brings more cloud, yet no season makes Sajek "
            "visitable while the restriction remains.",
            "Until Sajek reopens, the guide suggests alternatives such "
            "as Rangamati town, Kaptai Lake, the hanging bridge and "
            "Shuvolong waterfall, or the Alutila cave and Risang "
            "waterfall near Khagrachhari. Check the current status of "
            "those places before travelling as well, and follow the "
            "latest Rangamati district administration notice for any "
            "change to the Sajek closure.",
        ],
        "covers": [
            "Current closure warning: closed since 22 October 2026",
            "Why you must not go, book or pay in advance now",
            "The normal route via Khagrachhari, for when it reopens",
            "Alternative places: Kaptai Lake, Rangamati and Khagrachhari",
            "Check the latest district notice before planning",
        ],
    },
    "saint-martin-island": {
        "paragraphs": [
            "Saint Martin is Bangladesh's only coral island and the "
            "country's southernmost land, lying in the Bay of Bengal "
            "south of the Teknaf peninsula. It is known for clear blue "
            "water, coral stones, rows of coconut trees and quiet island "
            "life, and it is a declared ecologically critical area, so "
            "visitors must follow the official rules strictly.",
            "Tourists may visit only in the government-declared season. "
            "For the 2026-27 season, permission was reported for "
            "1 November 2026 to 15 March 2027, but the rules can change "
            "every season, including whether overnight stays are allowed, "
            "so verify the latest government notice before booking or "
            "paying anything in advance. Travel is by authorised ship; "
            "for that season, ships were reported to run from the Nuniar "
            "Chhara jetty in Cox's Bazar, with a QR-coded travel pass "
            "issued with the ticket, a daily visitor limit and an "
            "environmental fee. A ticket without the QR pass was "
            "reported to be invalid, so buy only through authorised "
            "channels.",
            "Most visitors first reach Cox's Bazar from Dhaka by bus "
            "(roughly 9 to 12 hours), train (about 8 to 9 hours) or air "
            "(about 1 hour), then take the ship, which takes several "
            "hours each way. Do not attempt to travel outside the "
            "declared season. Plan tickets and accommodation only after "
            "checking the season dates, travel pass, daily limit and "
            "overnight rules in the current official notice.",
        ],
        "covers": [
            "Coral island sights: clear water, coral stones and coconut trees",
            "Government-declared season only, with reported 2026-27 dates",
            "Authorised ship, QR travel pass and daily visitor limit",
            "How to reach Cox's Bazar first, with approximate times",
            "Rules to verify before booking or paying in advance",
        ],
    },
    "bandarban-travel-guide": {
        "paragraphs": [
            "Warning: parts of Bandarban are restricted. Since "
            "19 December 2026, Ruma, Thanchi and Roangchhari upazilas "
            "have been restricted for tourists until further notice, and "
            "travel on the Chimbuk-Nilgiri route is discouraged. Do not "
            "go to or book those areas, including Boga Lake, Keokradong, "
            "Debotakhum and Nafakhum, while the restriction remains. "
            "Verify the latest district administration notice before "
            "planning any Bandarban trip.",
            "Bandarban is a hill district in Chattogram Division, known "
            "for green ridges, bends of the Sangu River and the life of "
            "its hill communities. Places near the town, such as "
            "Nilachal at sunset, Meghla and the Buddha Dhatu Jadi "
            "(Golden Temple), form the town-centred part of this guide; "
            "even for these, check the current situation before going. "
            "The distant sights are described only for when the "
            "restrictions are lifted, when registered-guide, identity "
            "document and permission rules may apply on the Ruma and "
            "Thanchi routes.",
            "From Dhaka, direct buses to Bandarban town take roughly "
            "7 to 9 hours and mostly run overnight. There is no direct "
            "train; the alternative is a train to Chattogram and then a "
            "bus of about two and a half hours to Bandarban. November to "
            "February usually brings the clearest skies, while the "
            "monsoon carries landslide and road-closure risks. Whatever "
            "the season, the current restriction overrides travel plans "
            "for the affected areas, so do not book them now.",
        ],
        "covers": [
            "Restriction warning: Ruma, Thanchi and Roangchhari restricted",
            "Chimbuk-Nilgiri route discouraged: do not go or book now",
            "Town-centred places: Nilachal, Meghla and the Golden Temple",
            "Direct bus from Dhaka and the train-plus-bus alternative",
            "Best season, monsoon risks and notices to verify",
        ],
    },
    "kuakata-travel-guide": {
        "paragraphs": [
            "Kuakata, in Kalapara upazila of Patuakhali district, is "
            "known as the beach where both sunrise and sunset can be "
            "seen over the sea from the same shore. The beach is about "
            "18 kilometres long. Around it are the Gangamati mangrove "
            "forest to the east, Lebur Char and Fatrar Char to the west, "
            "and Rakhine villages and a Buddhist monastery in the town, "
            "so Kuakata is more than just a beach.",
            "From Dhaka, direct buses now take roughly 6 to 8 hours via "
            "the Padma Bridge, with no ferry on the way. The alternative "
            "is an evening launch from Sadarghat to Patuakhali, then "
            "about 2 hours by bus. There is no direct train or nearby "
            "airport for Kuakata. Verify fares and schedules at the "
            "counter before travelling.",
            "The best season is roughly November to March, when the sea "
            "is calmer and sunrise and sunset are clearest; migratory "
            "birds visit the chars in winter. In the monsoon, roughly "
            "June to September, the sea can be rough and boat trips to "
            "the chars may stop. Kuakata is a cyclone-prone coast, so "
            "check the official weather forecast and sea signals before "
            "going, and do not swim far out.",
        ],
        "covers": [
            "Sunrise and sunset over the sea from the same beach",
            "Gangamati forest, Lebur Char and Fatrar Char",
            "Rakhine villages and the Buddhist monastery",
            "Direct bus from Dhaka via the Padma Bridge, approximate times",
            "Best season, monsoon and cyclone cautions",
        ],
    },
    "sonargaon-travel-guide": {
        "paragraphs": [
            "Sonargaon was once a capital of Bengal. Today its sights "
            "fit into one day from Dhaka: the abandoned merchant town of "
            "Panam Nagar, the Folk Arts and Crafts Museum with the Boro "
            "Sardar Bari, the roughly 500-year-old Goaldi Mosque, the "
            "tomb of Sultan Ghiyasuddin Azam Shah, and the Bengal Taj "
            "Mahal at Perab village if time allows.",
            "Sonargaon is about 27 kilometres from Dhaka along the "
            "Dhaka-Chattogram highway. Buses from Gulistan, Jatrabari "
            "and Sayedabad take roughly 1 to 1.5 hours to Mograpara "
            "intersection, longer in traffic; tell the conductor "
            "Mograpara, not Sonargaon, to avoid confusion with the "
            "Dhaka hotel of that name. A local train from Kamalapur to "
            "Narayanganj takes about 1 hour, then a rickshaw or CNG "
            "continues to Sonargaon.",
            "The comfortable season is roughly October to March, best "
            "from November to February. Panam Nagar is closed on "
            "Sundays and the museum on Thursdays, and opening hours and "
            "ticket prices vary by source, so verify them before going. "
            "Entering the Panam houses is not allowed; view the "
            "facades from the street. Dress modestly at the mosque and "
            "tombs, and ask before taking photographs there.",
        ],
        "covers": [
            "Panam Nagar merchant town and its facades",
            "Folk Arts and Crafts Museum and Boro Sardar Bari",
            "Goaldi Mosque and the Sultan's tomb",
            "Bus and train options from Dhaka, approximate times",
            "Closing days and tickets to verify before going",
        ],
    },
    "rangamati-travel-guide": {
        "paragraphs": [
            "Rangamati is a lake town in the hills, built around Kaptai "
            "Lake. The guide covers a boat trip on the lake, the "
            "hanging bridge, Rajban Vihara Buddhist monastery and "
            "Shuvolong waterfall. Note that Sajek is currently closed "
            "to tourists, but Rangamati town and Kaptai Lake are open; "
            "still check the latest notices before travelling.",
            "Direct buses from Dhaka take roughly 7 to 9 hours, mostly "
            "overnight. There is no direct train to Rangamati; the "
            "alternative is a train or bus to Chattogram, then about "
            "2.5 to 3 hours by bus on the hill road. On the lake, agree "
            "the boat route, stops, time and fare in advance, wear a "
            "life jacket, and do not travel by boat after dark.",
            "November to February is usually the most comfortable "
            "season, with calm water and clear skies, and September to "
            "March is generally good. Shuvolong waterfall is fullest in "
            "the monsoon, roughly June to October, but high lake water "
            "can submerge and close the hanging bridge in that season, "
            "so check its status before a monsoon trip. Book hotels "
            "early in winter, when visitor numbers are higher.",
        ],
        "covers": [
            "Kaptai Lake boat trips and the hanging bridge",
            "Rajban Vihara and Shuvolong waterfall",
            "Sajek closure note: Rangamati town remains open",
            "Direct bus from Dhaka and the Chattogram alternative",
            "Best season and monsoon bridge-closure caution",
        ],
    },
    "tanguar-haor-sunamganj": {
        "paragraphs": [
            "Warning: strict administration rules and restrictions apply "
            "to houseboats on Tanguar Haor. Before boarding any boat, "
            "verify that it is registered with the administration and "
            "that your route is currently permitted. If a restriction "
            "is in force, do not go or pay in advance, whatever package "
            "is offered.",
            "Tanguar Haor is a vast wetland of roughly 100 square "
            "kilometres across Tahirpur and Dharmapasha in Sunamganj "
            "district, declared an ecologically critical area in 1999 "
            "and a Ramsar site in 2000. From Dhaka, buses to Sunamganj "
            "take roughly 6 to 7 hours; from Sunamganj town, Tahirpur "
            "takes about 1 to 1.5 hours by local transport, and boats "
            "usually leave from Tahirpur ghat. Verify fares, schedules "
            "and permits before travelling.",
            "The haor has two faces. In the monsoon, roughly June to "
            "September, it fills with water, villages become islands "
            "and the hijol-koroch swamp forest stands in the flood. In "
            "winter, roughly December to February, the water falls into "
            "smaller beels and migratory birds arrive, but large-boat "
            "movement is then limited. Weather over open water can "
            "change suddenly, so follow local advice and official "
            "notices.",
        ],
        "covers": [
            "Houseboat restriction warning: verify registration and route",
            "Monsoon flood, swamp forest and Meghalaya hills",
            "Winter migratory birds in the beels",
            "Dhaka to Sunamganj to Tahirpur, approximate times",
            "Best season for water and for birds",
        ],
    },
# SEO safe 2027-01-02: GSC শীর্ষ পেজের curated summary
    # (শুধু যাচাই করা desc-এর জায়গার নাম, বানানো দাম/সময় নয়)
    "habiganj-travel-guide": {
        "paragraphs": [
            "Habiganj district in Sylhet Division is known for its "
            "forests, tea gardens and haor wetlands. The guide covers "
            "Satchari National Park, the Rema-Kalenga Wildlife "
            "Sanctuary, Teliapara and the Shankarpasha Mosque, with "
            "how to reach each place from Habiganj town.",
            "The full guide gives transport options, where to stay, "
            "what to eat and an approximate budget. Forest entry "
            "rules and opening times can change, so verify the "
            "latest information before you travel.",
        ],
        "covers": [
            "Satchari National Park and Rema-Kalenga forest",
            "Teliapara and Shankarpasha Mosque",
            "How to get there, hotels and approximate costs",
        ],
    },
    "sunamganj-travel-guide": {
        "paragraphs": [
            "Sunamganj in Sylhet Division is Bangladesh's haor "
            "district, famous for Tanguar Haor, Niladri Lake, the "
            "Shimul Bagan cotton-tree garden and Barikka Tila. "
            "Water levels change with the season, so the same place "
            "looks very different in the monsoon and in winter.",
            "For Tanguar Haor, check the current houseboat rules "
            "before planning, as restrictions have been in place. "
            "The full guide covers transport, where to stay and "
            "approximate costs; verify the latest rules and weather "
            "before you go.",
        ],
        "covers": [
            "Tanguar Haor and its current houseboat rules",
            "Niladri Lake, Shimul Bagan and Barikka Tila",
            "Season, transport, hotels and approximate costs",
        ],
    },
    "coxs-bazar-hotels": {
        "paragraphs": [
            "This page lists 75 hotels and resorts in Cox's Bazar "
            "with phone numbers, addresses and approximate room "
            "rates, covering the Kolatoli, Sugandha, Laboni, "
            "Inani and Marine Drive areas.",
            "Rates change with the season and holidays, so call the "
            "hotel to verify the rate and availability before you "
            "book. Be careful with advance payments to personal "
            "mobile-banking numbers; confirm the hotel's official "
            "number first. For Saint Martin, check the seasonal "
            "ship and travel-pass rules separately before paying.",
        ],
        "covers": [
            "75 hotels and resorts with phone numbers and addresses",
            "Approximate room rates — call to verify before booking",
            "How to avoid advance-money fraud",
        ],
    },
    "kurigram-parks": {
        "paragraphs": [
            "Kurigram's parks and recreation spots include the Zila "
            "Parishad Shishu Park in town, Dharla Park by the "
            "Dharla bridge and Kurigram Eco Park. The guide "
            "explains where each park is and how to reach it.",
            "Opening times and entry fees can change, so verify "
            "before visiting. The full guide also gives approximate "
            "costs and nearby places to combine with a park visit.",
        ],
        "covers": [
            "Zila Parishad Shishu Park and Dharla Park",
            "Kurigram Eco Park and how to get there",
            "Approximate costs and visiting tips",
        ],
    },
    "sunamganj-parks": {
        "paragraphs": [
            "Sunamganj's parks and recreation spots include the "
            "Surma Valley DC Park, River View and the Shimul Bagan "
            "cotton-tree garden, which is at its best when the "
            "shimul flowers bloom in late winter.",
            "The guide covers how to reach each spot, the best "
            "time to visit and approximate costs. River and haor "
            "water levels vary by season, so check local conditions "
            "before you go.",
        ],
        "covers": [
            "Surma Valley DC Park and River View",
            "Shimul Bagan and its flowering season",
            "How to get there and approximate costs",
        ],
    },
    "sreemangal-tea-garden": {
        "paragraphs": [
            "Sreemangal, in Moulvibazar district, is Bangladesh's tea "
            "capital. The guide covers the tea gardens along Bhanugach "
            "Road, the Bangladesh Tea Research Institute area, the "
            "seven-layer tea at Nilkantha Tea Cabin, and the life "
            "around the gardens, including the Manipuri neighbourhood. "
            "Lawachara National Park nearby needs separate planning.",
            "Sreemangal can be reached from Dhaka by bus or by "
            "Sylhet-bound intercity train, which stops at Sreemangal; "
            "from Moulvibazar town, buses and CNG auto-rickshaws "
            "continue to Sreemangal. Verify fares and schedules before "
            "travelling. Tea gardens are private property and there is "
            "no general ticket system, so entry permission and rules "
            "vary by garden; check locally and do not enter without "
            "permission.",
            "October to March, in the early morning or late afternoon, "
            "is the most comfortable time, while the gardens are at "
            "their greenest in the monsoon. Morning mist over the "
            "gardens and the late light are the best moments for "
            "walking Bhanugach Road and taking photographs. Respect "
            "the workers and residents, and ask before photographing "
            "people.",
        ],
        "covers": [
            "Tea gardens along Bhanugach Road",
            "Tea Research Institute area and seven-layer tea",
            "Manipuri neighbourhood and garden life",
            "Bus and train from Dhaka; gardens are private property",
            "Best season and permission to verify locally",
        ],
    },
}

_POST_EN_TITLES = {
    "ramna-park": "Ramna Park Dhaka: Lake, Botomul, Entry & Costs",
    "habiganj-travel-guide": "Habiganj Tourist Places: Satchari, Rema-Kalenga, Hotels & Costs",
    "kurigram-parks": "Kurigram Parks: Dharla Park, Shishu Park & How to Go",
    "sunamganj-parks": "Sunamganj Parks: DC Park, River View & Shimul Bagan",
    "coxs-bazar-hotels": "Cox's Bazar Hotels: 75 Phone Numbers, Addresses & Room Rates",
    "tanguar-haor-sunamganj": "Tanguar Haor: Houseboat Rules, Costs & How to Go",
    "satkhira-parks": "Satkhira Parks: Abdur Razzak Park & Mozaffar Garden",
    "saint-martin-island": "Saint Martin Island: Ship, Travel Pass, Hotels & Costs",
    "sunamganj-travel-guide": "Sunamganj Tourist Places: Tanguar Haor, Niladri Lake & Shimul Bagan",
    "kishoreganj-parks": "Kishoreganj Parks: Narsunda Lake City & Nikli Haor",
    "bangladesh-gi-products-list": "Bangladesh GI Products: Full List of 67 & Areas",
    "bangladesher-lobon-math-bhromon": "Bangladesh's Salt Fields, Cox's Bazar — How to Get There, Costs & What to See",
    "paner-boroj-bhromon-bangladesh": "Betel Leaf Gardens in Bangladesh — Rajshahi, Barishal & Maheshkhali",
    "nouka-toiri-gram-bangladesh": "Boat-Building Villages in Bangladesh — Dubi, Maijbari & Sampans",
    "kushtiar-tiler-khaja-kulfi": "Kushtia's Sesame Khaja and Kulfi Malai — How to Get There, Costs & What to See",
    "dhaka-theke-ekdiner-vromon": "One-Day Trips from Dhaka — How to Get There, Costs & What to See",
    "dhakar-ashepashe-picnic-spot": "Picnic Spots near Dhaka — How to Get There, Costs & What to See",
    "ekbare-64-jela-ghure-asa-guide": "Visiting All 64 Districts in One Trip — Route, Time & Costs",
    "teknaf-theke-tetulia-guide": "Teknaf to Tetulia Guide — Route, Time & Costs",
    "oitihasik-mandir-bouddho-bihar-bangladesh": "Historic Temples and Buddhist Monasteries in Bangladesh — Travel Guide & Costs",
    "bangladeshe-camping-guide": "Camping in Bangladesh — Where, Costs & Safety",
    "banglar-tajmahal": "Bengal's Taj Mahal — How to Get There, Costs & What to See",
    "akhaura-stholbondor": "Akhaura Land Port — How to Get There, Costs & What to See",
    "boro-station-molhead-chandpur": "Boro Station Molhead, Chandpur — How to Get There, Costs & What to See",
    "choto-sona-mosque-chapai": "Chhoto Sona Mosque, Chapainawabganj — How to Get There, Costs & What to See",
    "jamuna-nodir-par-jamalpur": "Jamuna Riverbank, Jamalpur — How to Get There, Costs & What to See",
    "rajban-bihar-rangamati": "Rajban Vihara, Rangamati — How to Get There, Costs & What to See",
    "tin-nodir-mohona-chandpur": "Confluence of Three Rivers, Chandpur — How to Get There, Costs & What to See",
}

def english_title(bn_rel):
    if bn_rel in _EN_WARNINGS:
        return _EN_WARNINGS[bn_rel][0]
    if bn_rel in _STATIC_EN_TITLES:
        return _STATIC_EN_TITLES[bn_rel]
    if bn_rel.startswith("districts/") and bn_rel.endswith(".html"):
        name = _slug_title(bn_rel[len("districts/"):-5])
        t = f"{name} District Travel Guide — Places, Hotels & Transport"
        return t if len(t) <= 68 else f"{name} District Guide — Places & Hotels"
    if bn_rel.startswith("divisions/") and bn_rel.endswith(".html"):
        name = _slug_title(bn_rel[len("divisions/"):-5])
        return f"{name} Division Travel Guide — Districts & Places"
    if bn_rel == "smart-tools/local-weather-report.html":
        return "Bangladesh Weather Today: 64 Districts, Rain & 15-Day Forecast"
    if bn_rel == "smart-tools/weather-alert.html":
        return "Bangladesh Weather Alert: Rain & Storm Warnings"
    if bn_rel.startswith("smart-tools/") and bn_rel.endswith(".html"):
        name = _slug_title(bn_rel[len("smart-tools/"):-5])
        return f"{name} — Smart Travel Tools | Vromon Ar Golpo"
    if bn_rel.startswith("posts/") and bn_rel.endswith(".html"):
        slug = bn_rel[len("posts/"):-5]
        if slug in _POST_EN_TITLES:
            t = _POST_EN_TITLES[slug]
            if len(t) > 68 and " — " in t:
                t = t.split(" — ")[0] + " — Travel Guide & Costs"
            return t
        if slug.endswith("-travel-guide"):
            return f"{_slug_title(slug[:-13])} Travel Guide — Places, Hotels & Costs"
        if slug.endswith("-hotels"):
            return f"{_slug_title(slug[:-7])} Hotels & Resorts — Phone Numbers & Rates"
        if slug.endswith("-parks"):
            return f"{_slug_title(slug[:-6])} Parks & Recreation — Where to Go & Costs"
        title = f"{_slug_title(slug)} — How to Get There, Costs & What to See"
        return title if len(title) <= 68 else f"{_slug_title(slug)} — Travel Guide & Costs"
    # তালিকার বাইরের যেকোনো পেজেও title/meta পরিষ্কার English হবে,
    # বাংলা-English মেশানো ভাঙা বাক্য নয়
    if bn_rel.endswith(".html"):
        name = _slug_title(bn_rel.rsplit("/", 1)[-1][:-5])
        return f"{name} | Vromon Ar Golpo" if name else "Vromon Ar Golpo"
    return None

# অডিট ২০২৬-১২-২২: প্রতিটি English পোস্টের meta/OG/Twitter description
# আলাদা ও অর্থবহ হবে — জায়গা/জেলা/ক্যাটাগরির নামসহ (slug + বাংলা পোস্টের
# frontmatter থেকে; বানানো দাম/ফোন/তথ্য নয়)। বাংলা পেজ অপরিবর্তিত।
_DESC_NAME_OVERRIDE = {
    "dhaka-theke-ekdiner-vromon": "One-Day Trips Near Dhaka",
}
_CATEGORY_DESC = {
    "category-district-guide": "District travel guides for all 64 districts of Bangladesh — places to see, hotels, transport and approximate costs, from Vromon Ar Golpo.",
    "category-hotel-resort": "Hotels & resorts in all 64 districts of Bangladesh — phone numbers, addresses and approximate room rates. Call to verify before booking.",
    "category-sightseeing-place": "Places to visit in Bangladesh — sights in every district with how to get there, best time and approximate costs, from Vromon Ar Golpo.",
    "category-travel-tips": "Bangladesh travel tips from Vromon Ar Golpo — planning notes, budgets, seasons and practical advice. Verify the latest information before travelling.",
    "category-world": "World travel guides from Bangladesh — places to see, how to get there and approximate budgets, from Vromon Ar Golpo. Verify rules and fares first.",
    "index": "All travel posts from Vromon Ar Golpo — district guides, places to visit, hotels and travel tips across Bangladesh, with approximate costs.",
}

def _post_frontmatter(slug):
    f = ROOT / "content" / "posts" / f"{slug}.md"
    meta = {}
    if f.exists():
        head = f.read_text(encoding="utf-8", errors="ignore").split("\n---", 1)[0]
        for ln in head.splitlines():
            m = re.match(r'^(\w+):\s*(.*)$', ln.strip())
            if m:
                meta[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    return meta

def _fit_desc(desc, short):
    """seo_finalize ১৬০ অক্ষরে ছাঁটে — তার আগেই ছোট রূপ বেছে নেওয়া।"""
    if len(desc) <= 158:
        return desc
    if len(short) <= 158:
        return short
    # খুব লম্বা নাম: মাঝের অংশ বাদ দিয়ে শেষ বাক্য রাখা (… দিয়ে কাটা নয়)
    head, _, tail = short.rpartition(". ")
    return head.rsplit(", with ", 1)[0].rstrip(",") + ". " + tail

def english_desc(bn_rel, title):
    _desc_overrides = {
        "bus.html": "Dhaka–Cox's Bazar, Sylhet and Chattogram bus routes: operators, approximate fares, times and counter numbers. Verify before travelling.",
        "smart-tools/local-weather-report.html": "Bangladesh weather today and next 15 days — temperature, rain chance, wind and sunrise-sunset in all 64 districts. Forecasts change; check before leaving.",
        "smart-tools/weather-alert.html": "Bangladesh weather alerts for travel: rain, storm and temperature warnings by district. Check the latest forecast before you leave.",
        "posts/habiganj-travel-guide.html": "Habiganj tourist places in Bangladesh — Satchari forest, Rema-Kalenga, Teliapara and Shankarpasha Mosque, with transport, hotels and approximate costs.",
        "posts/kurigram-parks.html": "Kurigram parks in Bangladesh — Zila Parishad Shishu Park, Dharla Park by the Dharla bridge and Kurigram Eco Park, with directions and approximate costs.",
        "posts/sunamganj-parks.html": "Sunamganj parks in Bangladesh — Surma Valley DC Park, River View and Shimul Bagan, with directions, best time and approximate costs.",
        "posts/coxs-bazar-hotels.html": "Cox's Bazar hotels and resorts — 75 places with phone numbers, addresses and approximate room rates. Call to verify before booking.",
        "posts/tanguar-haor-sunamganj.html": "Tanguar Haor in Sunamganj — the current houseboat restriction and rules, how to get there, best time and approximate costs. Check the latest rules before going.",
        "posts/satkhira-parks.html": "Satkhira parks in Bangladesh — Shahid Abdur Razzak Park in town and Mozaffar Garden and Resort, with directions, best time and approximate costs.",
        "posts/saint-martin-island.html": "Saint Martin Island in Bangladesh — the government-declared season, QR travel pass, ship tickets, hotels, environment fee and approximate costs.",
        "posts/sunamganj-travel-guide.html": "Sunamganj tourist places in Bangladesh — Tanguar Haor, Niladri Lake, Shimul Bagan and Barikka Tila, with transport, hotels and approximate costs.",
        "posts/kishoreganj-parks.html": "Kishoreganj parks in Bangladesh — Narsunda Lake City, Ullas DC Park and the Nikli Haor embankment, with directions, best time and approximate costs.",
        "hotels.html": "Hotels in all 64 districts of Bangladesh, including Cox's Bazar and Saint Martin — phone numbers and approximate rates. Call to verify before booking.",
        "train.html": "Bangladesh train times and timetables — stoppages, weekly off days and approximate fares for Dhaka-Cox's Bazar, Chattogram and Sylhet. Verify times first.",
        "posts/ramna-park.html": "Ramna Park, Dhaka, near Shahbagh: lake, Botomul, history, entry, approximate costs and best time. Verify gate times before going.",
        "posts/bangladesh-gi-products-list.html": "All 67 registered GI products of Bangladesh, from Jamdani and Hilsa to Bogura curd and Sundarbans honey, with their areas. Check the official list for updates.",
    }
    if bn_rel in _desc_overrides:
        return _desc_overrides[bn_rel]
    if bn_rel in _EN_WARNINGS:
        return _EN_WARNINGS[bn_rel][1]
    if bn_rel.startswith("smart-tools/") and bn_rel.endswith(".html"):
        name = _slug_title(bn_rel[len("smart-tools/"):-5])
        return _fit_desc(
            f"{name} — a free smart travel tool from Vromon Ar Golpo for "
            "travelling in Bangladesh. Works in your browser; verify "
            "prices, times and notices before you travel.",
            f"{name} — free smart travel tool for Bangladesh trips, "
            "from Vromon Ar Golpo.")
    if bn_rel.startswith("posts/") and bn_rel.endswith(".html"):
        slug = bn_rel[len("posts/"):-5]
        if slug in _CATEGORY_DESC:
            return _CATEGORY_DESC[slug]
        meta = _post_frontmatter(slug)
        category = meta.get("category", "")
        district_en = DISTRICTS.get(re.sub(r"\s*\(.*?\)\s*$", "", meta.get("district", "")).strip(), "")
        name = _DESC_NAME_OVERRIDE.get(slug) or _POST_EN_TITLES.get(slug, "").split(" — ")[0] or scrub_en_text(meta.get("title", "")) or _slug_title(slug)
        if category == "হোটেল ও রিসোর্ট" or slug.endswith("-hotels"):
            place = district_en or _slug_title(slug[:-7])
            count_m = re.search(r"\((\d+)টি\)", (meta.get("title", "")).translate(BN_DIGITS))
            count = f"{count_m.group(1)} places with " if count_m else ""
            return _fit_desc(
                f"{place} hotels & resorts — {count}phone numbers, addresses and "
                f"approximate room rates in {place} district, Bangladesh. "
                "Call to verify before booking.",
                f"{place} hotels & resorts — {count}phone numbers, addresses and "
                "approximate room rates. Call to verify before booking.")
        if slug.endswith("-parks"):
            place = district_en or _slug_title(slug[:-6])
            return _fit_desc(
                f"{place} parks & recreation, Bangladesh — where to go in {place} "
                "district, what to do, how to get there and approximate costs. "
                "Verify before visiting.",
                f"{place} parks & recreation, Bangladesh — where to go, what to do, "
                "how to get there and approximate costs. Verify before visiting.")
        if category == "জেলা গাইড":
            # বিরিশিরি/কুয়াকাটা/সোনারগাঁও-এর মতো জায়গার গাইডে জেলার নাম নয়,
            # জায়গার নাম — না হলে জেলা গাইডের সঙ্গে description হুবহু মিলে যায়
            place = _slug_title(slug[:-13] if slug.endswith("-travel-guide") else slug)
            return _fit_desc(
                f"{place} travel guide, Bangladesh — places to see, how to get "
                f"there, hotels, food and approximate costs in {place} district. "
                "Verify before travelling.",
                f"{place} travel guide, Bangladesh — places to see, how to get "
                "there, hotels and approximate costs. Verify before travelling.")
        if category == "বিশ্বভ্রমণ":
            place = _slug_title(slug[:-13] if slug.endswith("-travel-guide") else slug)
            return _fit_desc(
                f"{place} travel guide from Bangladesh — places to see, how to "
                "get there and approximate budget. Verify current rules and "
                "fares before travelling.",
                f"{place} travel guide from Bangladesh — places to see, how to "
                "get there and approximate budget. Verify before travelling.")
        if category == "ভ্রমণ টিপস":
            return _fit_desc(
                f"{name} — practical Bangladesh travel tips from Vromon Ar Golpo, "
                "with places, planning notes and approximate costs. "
                "Verify before travelling.",
                f"{name} — Bangladesh travel tips from Vromon Ar Golpo, with "
                "planning notes and approximate costs. Verify before travelling.")
        # দর্শনীয় স্থান ও বাকি পোস্ট: জায়গার নাম + জেলা
        if district_en and district_en.lower() not in name.lower():
            return _fit_desc(
                f"{name} in {district_en} district, Bangladesh — what to see, "
                "how to get there, best time and approximate costs. "
                "Verify before travelling.",
                f"{name}, {district_en}, Bangladesh — what to see, how to get "
                "there and approximate costs. Verify before travelling.")
        return _fit_desc(
            f"{name}, Bangladesh — what to see, how to get there, best time "
            "and approximate costs. A Vromon Ar Golpo travel guide; "
            "verify before travelling.",
            f"{name}, Bangladesh — what to see, how to get there and "
            "approximate costs. Verify before travelling.")
    if bn_rel.startswith("districts/") and bn_rel.endswith(".html") and bn_rel != "districts/index.html":
        place = _slug_title(bn_rel[len("districts/"):-5])
        return (f"{place} district travel guide, Bangladesh — places to see, "
                "hotels, transport and approximate costs. From Vromon Ar Golpo; "
                "verify before travelling.")
    if bn_rel.startswith("divisions/") and bn_rel.endswith(".html") and bn_rel != "divisions/index.html":
        place = _slug_title(bn_rel[len("divisions/"):-5])
        return (f"{place} Division travel guide, Bangladesh — district guides, "
                "places to see, hotels and transport. From Vromon Ar Golpo; "
                "verify before travelling.")
    if bn_rel == "contact.html":
        return ("Contact Vromon Ar Golpo — email info@vromonargolpo.com, "
                "Facebook group, YouTube channel and TikTok.")
    if bn_rel == "index.html":
        return ("Tourist places in all 64 districts of Bangladesh — Cox's "
                "Bazar, Sylhet and Saint Martin, with hotel phone numbers, "
                "trains, buses and approximate costs.")
    return (f"{title.split(' | ')[0]} — travel guides to all 64 districts of "
            "Bangladesh: places, hotels, transport and costs in one place.")


def _is_page(path):
    if path in ("", "."):
        return True
    if path.endswith("/"):
        return True
    name = path.rsplit("/", 1)[-1]
    return "." not in name or name.endswith(".html")


def rewrite_url(url, bn_rel, en_rel):
    """বাংলা পেজের URL -> English পেজ থেকে একই জিনিসের URL।"""
    if not url or url.startswith(("#", "mailto:", "tel:", "javascript:", "data:")):
        return url
    frag = ""
    if "#" in url:
        url, frag = url.split("#", 1)
        frag = "#" + frag
    query = ""
    if "?" in url:
        url, query = url.split("?", 1)
        query = "?" + query
    if url.startswith(SITE):
        path = url[len(SITE):].lstrip("/")
    elif re.match(r"https?://", url) or url.startswith("//"):
        return url + query + frag
    elif url.startswith("/"):
        path = url.lstrip("/")
    else:
        base = posixpath.dirname(bn_rel)
        path = posixpath.normpath(posixpath.join(base, url)) if url else base
        if path == ".":
            path = ""
    if path == ".":
        path = ""
    # English লিংক (মেনুর 🌐 English) -> এই পেজের বাংলা সংস্করণ
    if path == "en" or path.startswith("en/"):
        target = bn_rel
        if target.endswith("/index.html"):
            target = target[:-len("index.html")]
        elif target == "index.html":
            target = ""
        elif target.endswith(".html"):
            target = target[:-5]
        rel = posixpath.relpath(target or ".", posixpath.dirname(en_rel) or ".")
        return rel + query + frag
    page = _is_page(path) and not path.startswith("admin")
    if page:
        target = "en/" + path
    else:
        target = path
    rel = posixpath.relpath(target or ".", posixpath.dirname(en_rel) or ".")
    return rel + query + frag


_CATEGORY_EN = {
    "জেলা গাইড": "District guide", "হোটেল ও রিসোর্ট": "Hotels & resorts",
    "দর্শনীয় স্থান": "Place to visit", "ভ্রমণ টিপস": "Travel tips",
    "বিশ্বভ্রমণ": "World travel",
}
_MONTHS_EN = ["January", "February", "March", "April", "May", "June",
              "July", "August", "September", "October", "November", "December"]


def english_summary_block(bn_rel, prefix):
    """English পোস্ট পেজের শুরুতে পরিষ্কার English সারসংক্ষেপ।

    মূল গাইড বাংলা-ই থাকে (নিচে, Google Translate-এ English দেখায়) —
    সেটা লুকানো হয় না, স্পষ্ট করে বলা হয় এবং বাংলা মূল লেখার বাটন থাকে।
    তথ্য শুধু frontmatter/slug থেকে, বানানো দাম/ফোন/তথ্য নয়।"""
    if not (bn_rel.startswith("posts/") and bn_rel.endswith(".html")):
        return ""
    slug = bn_rel[len("posts/"):-5]
    if slug == "index" or slug.startswith("category-"):
        return ""
    meta = _post_frontmatter(slug)
    category = meta.get("category", "")
    district_bn = re.sub(r"\s*\(.*?\)\s*$", "", meta.get("district", "")).strip()
    district_en = DISTRICTS.get(district_bn, "")
    place = (_DESC_NAME_OVERRIDE.get(slug)
             or _POST_EN_TITLES.get(slug, "").split(" — ")[0]
             or scrub_en_text(meta.get("title", ""))
             or _slug_title(
        slug[:-13] if slug.endswith("-travel-guide") else
        slug[:-7] if slug.endswith("-hotels") else
        slug[:-6] if slug.endswith("-parks") else slug))
    if category == "হোটেল ও রিসোর্ট" or slug.endswith("-hotels"):
        count_m = re.search(r"\((\d+)টি\)", (meta.get("title", "")).translate(BN_DIGITS))
        count = f"{count_m.group(1)} places with " if count_m else ""
        summary = (f"Hotels and resorts in {district_en or place} district, "
                   f"Bangladesh — {count}phone numbers, addresses and "
                   "approximate room rates. Call the hotel to verify the "
                   "rate and availability before you book.")
    elif slug.endswith("-parks"):
        summary = (f"Parks and recreation spots in {district_en or place} "
                   "district, Bangladesh — where to go, what to do there, "
                   "how to get there and approximate costs.")
    elif category == "জেলা গাইড":
        where = f"{district_en or place} district"
        summary = (f"This is the {place} travel guide for {where} in "
                   "Bangladesh — the main places to visit, how to get "
                   "there, where to stay, what to eat and an approximate "
                   "budget, all in one place.")
    elif category == "বিশ্বভ্রমণ":
        summary = (f"A {place} travel guide from Bangladesh — places to "
                   "see, how to get there and an approximate budget. "
                   "Check the current visa rules and fares before you travel.")
    elif category == "ভ্রমণ টিপস":
        summary = (f"{place} — practical Bangladesh travel tips from "
                   "Vromon Ar Golpo, with planning notes and approximate costs.")
    elif district_en:
        summary = (f"{place} is a place to visit in {district_en} district, "
                   "Bangladesh. This guide covers what to see there, how "
                   "to get there, the best time to visit and approximate costs.")
    else:
        summary = (f"{place}, Bangladesh — what to see, how to get there, "
                   "the best time to visit and approximate costs.")
    # বন্ধ/নিষেধাজ্ঞার পেজে সাধারণ "place to visit / best time"
    # সারসংক্ষেপ নয় — সতর্কতাটাই সারসংক্ষেপ (banner/title-এর সঙ্গে মিলিয়ে)
    if bn_rel in _EN_WARNINGS:
        summary = re.sub(r"<[^>]+>", "", _EN_WARNINGS[bn_rel][2])
    # শীর্ষ গাইডে যাচাই করা লম্বা সারসংক্ষেপ (সতর্কতা থাকলে সেটাই প্রথমে)
    _curated = _EN_GUIDE_SUMMARIES.get(slug)
    if _curated:
        summary = "</p><p>".join(_curated["paragraphs"])
    facts = []
    if district_en:
        facts.append(("District", f"{district_en}, Bangladesh"))
    if category in _CATEGORY_EN:
        facts.append(("Category", _CATEGORY_EN[category]))
    date_m = re.match(r"(\d{4})-(\d{2})-(\d{2})", meta.get("date", ""))
    if date_m:
        facts.append(("Published", f"{int(date_m.group(3))} "
                      f"{_MONTHS_EN[int(date_m.group(2)) - 1]} {date_m.group(1)}"))
    facts.append(("Author", "Md Ahosan Habib Emon"))
    facts_html = "".join(
        f'<li><strong>{k}:</strong> {v}</li>' for k, v in facts)
    bangla_url = f"{prefix}posts/{slug}"
    if category == "হোটেল ও রিসোর্ট" or slug.endswith("-hotels"):
        covers = ["Hotel and resort names, addresses and phone numbers",
                  "Approximate room rates — call to verify before booking",
                  "How to avoid advance-money fraud"]
    elif slug.endswith("-parks"):
        covers = ["Parks and recreation spots", "What to do there",
                  "How to get there and approximate costs"]
    elif category == "বিশ্বভ্রমণ":
        covers = ["Places to see", "How to get there from Bangladesh",
                  "Approximate budget and rules to verify"]
    elif category == "ভ্রমণ টিপস":
        covers = ["Practical planning notes", "Approximate costs",
                  "Safety and verification tips"]
    else:
        covers = ["Main places to visit", "How to get there",
                  "Where to stay and what to eat",
                  "Approximate budget and best time to visit"]
    if bn_rel in _EN_WARNINGS:
        covers = ["Current closure / restriction warning",
                  "Why you should not go or book now",
                  "Check the latest district notice before planning"]
    if _curated:
        covers = _curated["covers"]
    covers_html = "".join(f"<li>{c}</li>" for c in covers)
    return (
        '<section class="en-summary" lang="en">'
        '<h2>English summary</h2>'
        f'<p>{summary} Prices, routes and opening '
        'times can change, so please verify the latest information before '
        'you travel.</p>'
        f'<ul>{facts_html}</ul>'
        '<h3>What the full guide covers</h3>'
        f'<ul>{covers_html}</ul>'
        '<p>This English page is a checked summary. The complete, '
        'detailed guide is written in Bangla — no half-translated text '
        'is shown here. You can read the original, or use your '
        'browser\'s translate feature on it:</p>'
        f'<p><a href="{bangla_url}" '
        'style="display:inline-block;background:#0d47a1;color:#fff;'
        'padding:10px 18px;border-radius:999px;text-decoration:none;'
        'font-weight:700">Read full guide in Bangla →</a></p>'
        '</section>\n')



def english_district_summary(bn_rel, prefix):
    """জেলা/বিভাগ EN পেজে পরিষ্কার English summary (আধা-অনুবাদ নয়)।"""
    if bn_rel.startswith("districts/") and bn_rel != "districts/index.html":
        slug = bn_rel[len("districts/"):-5]; place = _slug_title(slug)
        bangla_url = f"{prefix}districts/{slug}"
        intro = (f"{place} district in Bangladesh — this page collects the "
                 f"{place} travel guide, places to visit, hotels and "
                 "transport information in one place.")
        covers = [f"{place} district travel guide",
                  "Places to visit in the district",
                  "Hotels and resorts with phone numbers",
                  "How to get there and approximate costs"]
    elif bn_rel.startswith("divisions/") and bn_rel != "divisions/index.html":
        slug = bn_rel[len("divisions/"):-5]; place = _slug_title(slug)
        bangla_url = f"{prefix}divisions/{slug}"
        intro = (f"{place} Division in Bangladesh — district guides, "
                 "places to visit, hotels and transport information.")
        covers = ["District travel guides in this division",
                  "Places to visit", "Hotels and resorts",
                  "Transport and approximate costs"]
    else:
        return ""
    if bn_rel in _EN_WARNINGS:
        intro = re.sub(r"<[^>]+>", "", _EN_WARNINGS[bn_rel][2])
    covers_html = "".join(f"<li>{c}</li>" for c in covers)
    return ('<section class="en-summary" lang="en">'
            '<h2>English summary</h2>'
            f'<p>{intro} Prices, routes and opening times can change, '
            'so please verify the latest information before you travel.</p>'
            '<h3>What you will find here</h3>'
            f'<ul>{covers_html}</ul>'
            '<p>This English page is a checked summary. The complete, '
            'detailed guide is written in Bangla — no half-translated '
            'text is shown here.</p>'
            f'<p><a href="{bangla_url}" style="display:inline-block;'
            'background:#0d47a1;color:#fff;padding:10px 18px;'
            'border-radius:999px;text-decoration:none;font-weight:700">'
            'Read full guide in Bangla →</a></p></section>\n')


def _is_summary_page(bn_rel):
    if bn_rel.startswith("posts/") and bn_rel.endswith(".html"):
        slug = bn_rel[len("posts/"):-5]
        return slug != "index" and not slug.startswith("category-")
    if bn_rel.startswith(("districts/", "divisions/")):
        return not bn_rel.endswith("index.html")
    return False


def mirror_page(bn_rel):
    src = ROOT / bn_rel
    en_rel = "en/" + bn_rel
    txt = src.read_text(encoding="utf-8", errors="ignore")
    # trust পেজ (about/privacy/terms/credits): স্থির English body
    # (অডিট ২০২৬-১২-২৫ — Google Translate-নির্ভর নীতি পেজ চলবে না)
    if bn_rel in TRUST_EN_ARTICLES:
        txt = re.sub(
            r'(<article[^>]*>).*?(</article>)',
            lambda m: m.group(1) + TRUST_EN_ARTICLES[bn_rel] + m.group(2),
            txt, count=1, flags=re.S)
    # ভাষা + en-auto (Google Translate শুধু /en/-এ)
    txt = re.sub(r'<html lang="bn">', '<html lang="en">', txt, count=1)
    # canonical / og:url -> English URL
    en_path = en_rel[:-len("index.html")] if en_rel.endswith("/index.html") else (
        en_rel[:-5] if en_rel.endswith(".html") else en_rel)
    en_url = SITE + "/" + en_path
    txt = re.sub(r'<link rel="canonical" href="[^"]*">',
                 f'<link rel="canonical" href="{en_url}">', txt, count=1)
    txt = re.sub(r'(<meta property="og:url" content=")[^"]*(")',
                 r"\g<1>" + en_url + r"\g<2>", txt, count=1)
    txt = txt.replace('"inLanguage": "bn"', '"inLanguage": "en"')
    txt = txt.replace('"inLanguage":"bn"', '"inLanguage":"en"')
    # href/src/srcset পুনর্লিখন
    def _attr(m):
        return f'{m.group(1)}="{rewrite_url(m.group(2), bn_rel, en_rel)}"'
    txt = re.sub(r'\b(href|src|action)="([^"]*)"', _attr, txt)

    def _srcset(m):
        parts = []
        for part in m.group(1).split(","):
            bits = part.strip().split()
            if bits:
                bits[0] = rewrite_url(bits[0], bn_rel, en_rel)
                parts.append(" ".join(bits))
        return 'srcset="' + ", ".join(parts) + '"'
    txt = re.sub(r'srcset="([^"]*)"', _srcset, txt)
    prefix = "../" * en_rel.count("/")
    # inline script/style-এর ভেতরের relative asset path (images/, js/, css/)
    # English পেজের গভীরতা অনুযায়ী ঠিক করা — নাহলে ছবি ভাঙে (অডিট ঠিক)
    def _inline_asset(m):
        return m.group(1) + prefix + m.group(2)
    txt = re.sub(r"(['\"\(])((?:images|js|css)/[A-Za-z0-9_./-]+)",
                 _inline_asset, txt)
    # পরিষ্কার English title/og/twitter/description
    _en_title = english_title(bn_rel)
    if _en_title:
        import html as _html
        _t = _html.escape(_en_title, quote=True)
        txt = re.sub(r"<title>.*?</title>", f"<title>{_t}</title>", txt, count=1, flags=re.S)
        for _pat in (r'(<meta property="og:title" content=")[^"]*(")',
                     r'(<meta name="twitter:title" content=")[^"]*(")'):
            txt = re.sub(_pat, r"\g<1>" + _t + r"\g<2>", txt, count=1)
        _d = _html.escape(english_desc(bn_rel, _en_title), quote=True)
        for _pat in (r'(<meta name="description" content=")[^"]*(")',
                     r'(<meta property="og:description" content=")[^"]*(")',
                     r'(<meta name="twitter:description" content=")[^"]*(")'):
            txt = re.sub(_pat, r"\g<1>" + _d + r"\g<2>", txt, count=1)
    # মেনুর English লিংক এখন বাংলা সংস্করণে যাবে
    txt = txt.replace("🌐 English", "🌐 বাংলা")
    # লেখা অনুবাদ — script/style বাদে
    chunks = re.split(r"(<script.*?</script>|<style.*?</style>)", txt, flags=re.S)
    for i, chunk in enumerate(chunks):
        if chunk.startswith(("<script", "<style")):
            continue
        # attribute লেখা
        def _text_attr(m):
            return f'{m.group(1)}="{translate_text(m.group(2))}"'
        chunk = re.sub(r'\b(placeholder|aria-label|title|alt)="([^"]*)"', _text_attr, chunk)
        chunk = re.sub(r'(<meta (?:name|property)="(?:description|og:title|og:description|twitter:title|twitter:description)" content=")([^"]*)(")',
                       lambda m: m.group(1) + translate_text(m.group(2)) + m.group(3), chunk)
        # দৃশ্যমান লেখা
        chunk = re.sub(r">([^<]+)<", lambda m: ">" + translate_text(m.group(1)) + "<", chunk)
        chunks[i] = chunk
    txt = "".join(chunks)
    # অডিট ২০২৬-১২-২৪: H1 / hero বিবরণ / JSON-LD / og:image:alt
    # পরিষ্কার English হবে — বাংলা রয়ে গেলে template শিরোনাম বসবে
    # (আগে H1 হতো "Munshiganj Districtsর Places to Visit: ইদ্রাকপুর…")
    if _en_title:
        import html as _html
        _h1_en = _html.escape(_en_title.split(" | ")[0], quote=False)
        _desc_en = _html.escape(english_desc(bn_rel, _en_title), quote=True)

        def _clean_h1(m):
            inner = re.sub(r"<[^>]+>", "", m.group(2))
            if re.search(r"[\u0980-\u09FF]", inner):
                return m.group(1) + _h1_en + m.group(3)
            return m.group(0)
        txt = re.sub(r"(<h1[^>]*>)(.*?)(</h1>)", _clean_h1, txt, count=1, flags=re.S)

        def _clean_sub(m):
            if re.search(r"[\u0980-\u09FF]", re.sub(r"<[^>]+>", "", m.group(2))):
                return m.group(1) + _desc_en + m.group(3)
            return m.group(0)
        txt = re.sub(r'(<p class="district-hero-sub">)(.*?)(</p>)',
                     _clean_sub, txt, count=1, flags=re.S)
        # JSON-LD headline/description (script-এর ভেতরে বলে ওপরে অনুবাদ হয়নি)
        import json as _json
        txt = re.sub(r'"headline":\s*"(?:[^"\\]|\\.)*"',
                     '"headline": ' + _json.dumps(_en_title.split(" | ")[0],
                                                  ensure_ascii=False),
                     txt, count=1)
        txt = re.sub(r'("description":\s*)"(?:[^"\\]|\\.)*"',
                     lambda m: m.group(1) + _json.dumps(
                         english_desc(bn_rel, _en_title), ensure_ascii=False),
                     txt, count=1)
        for _pat in (r'(<meta property="og:image:alt" content=")[^"]*(")',
                     r'(<meta name="twitter:image:alt" content=")[^"]*(")'):
            txt = re.sub(_pat, r"\g<1>" + _html.escape(
                _en_title.split(" | ")[0], quote=True) + r"\g<2>", txt, count=1)
    # বন্ধ/নিষেধাজ্ঞার English banner সবার ওপরে (audit 2026-12-26)
    if bn_rel in _EN_WARNINGS and "en-restriction-warning" not in txt:
        _warn = ('<div class="container" style="margin:18px auto 6px">'
                 '<p class="en-restriction-warning" lang="en" style="background:#fff3e0;'
                 'border:1px solid #f0b429;border-radius:12px;padding:14px 16px;'
                 'font-size:.98rem;line-height:1.6;color:#7a3b00">'
                 + _EN_WARNINGS[bn_rel][2] + '</p></div>')
        if '<article class="guide-article">' in txt:
            txt = txt.replace('<article class="guide-article">',
                              _warn + '<article class="guide-article">', 1)
        elif "</main>" in txt:
            txt = txt.replace("</main>", _warn + "</main>", 1)
    # English summary page (2026-12-26, user: accurate translation):
    # পোস্ট/জেলা/বিভাগ EN পেজে বাংলা body-র আধা-অনুবাদ নয় — যাচাই করা
    # English summary + key facts + বাংলা মূল গাইডের লিংক। Cover ছবি থাকে।
    _summary = english_summary_block(bn_rel, prefix) or \
        english_district_summary(bn_rel, prefix)
    if _summary and _is_summary_page(bn_rel):
        def _article_repl(m):
            img_m = re.search(r"<img\b[^>]*>", m.group(2))
            cover = ""
            if img_m and _en_title:
                import html as _html
                img = re.sub(r'\balt="[^"]*"',
                             'alt="' + _html.escape(
                                 _en_title.split(" | ")[0], quote=True) + '"',
                             img_m.group(0), count=1)
                cover = f"<figure>{img}</figure>"
            return m.group(1) + cover + _summary + m.group(3)
        txt, _n = re.subn(
            r'(<article class="guide-article">)(.*?)(</article>)',
            _article_repl, txt, count=1, flags=re.S)
        if not _n and "</main>" in txt:
            txt = txt.replace("</main>", _summary + "</main>", 1)
        # বাংলা heading-এর TOC English summary পেজে থাকবে না
        txt = re.sub(r'<div class="toc-share">.*?</div>\s*(?=<article)',
                     "", txt, count=1, flags=re.S)
    elif _summary:
        if '<article class="guide-article">' in txt:
            txt = txt.replace('<article class="guide-article">',
                              _summary + '<article class="guide-article">', 1)
        elif "</main>" in txt:
            txt = txt.replace("</main>", _summary + "</main>", 1)

    # Card title/excerpt: বাংলা রয়ে গেলে slug থেকে পরিষ্কার English
    # (guide-card, related-card — সব EN পেজে, আধা-অনুবাদ নয়)
    import html as _html2
    def _card_title(m):
        slug = m.group(2).rstrip("/").rsplit("/", 1)[-1]
        if slug.endswith(".html"):
            slug = slug[:-5]
        title = english_title(f"posts/{slug}.html") or _slug_title(slug)
        return m.group(1) + _html2.escape(title.split(" | ")[0]) + m.group(4)
    txt = re.sub(r'(<h3><a href="([^"]*posts/[^"]+)">)(.*?)(</a></h3>)',
                 _card_title, txt, flags=re.S)
    def _related_title(m):
        slug = m.group(2).rstrip("/").rsplit("/", 1)[-1]
        if slug.endswith(".html"):
            slug = slug[:-5]
        title = english_title(f"posts/{slug}.html") or _slug_title(slug)
        return (m.group(1) + _html2.escape(title.split(" | ")[0]) +
                m.group(4))
    txt = re.sub(r'(<a class="related-card" href="([^"]+)">.*?'
                 r'<span class="related-title">)(.*?)(</span>)',
                 _related_title, txt, flags=re.S)
    # card excerpt-এ বাংলা থাকলে English description
    def _card_excerpt(m):
        if not _BN_RE.search(re.sub(r"<[^>]+>", "", m.group(3))):
            return m.group(0)
        slug = m.group(2).rstrip("/").rsplit("/", 1)[-1]
        if slug.endswith(".html"):
            slug = slug[:-5]
        desc = english_desc(f"posts/{slug}.html",
                            english_title(f"posts/{slug}.html") or slug)
        return m.group(1) + _html2.escape(desc) + m.group(4)
    txt = re.sub(r'(<h3><a href="([^"]*posts/[^"]+)">.*?</a></h3><p>)(.*?)(</p>)',
                 _card_excerpt, txt, flags=re.S)

    # guide-card (thumb link + plain h3 + excerpt) ও read-mini/latest-strip
    def _slug_of(href):
        slug = href.split("#")[0].split("?")[0].rstrip("/").rsplit("/", 1)[-1]
        return slug[:-5] if slug.endswith(".html") else slug
    def _guide_card(m):
        slug = _slug_of(m.group(2))
        title = english_title(f"posts/{slug}.html") or _slug_title(slug)
        desc = english_desc(f"posts/{slug}.html", title)
        return (m.group(1) + _html2.escape(title.split(" | ")[0]) +
                m.group(4) + _html2.escape(desc) + m.group(6))
    txt = re.sub(r'(<a class="guide-thumb" href="([^"]+)">.*?</a>'
                 r'<div class="guide-body">.*?<h3>)(.*?)(</h3><p>)(.*?)(</p>)',
                 _guide_card, txt, flags=re.S)
    def _mini_card(m):
        slug = _slug_of(m.group(2))
        title = english_title(f"posts/{slug}.html") or _slug_title(slug)
        return m.group(1) + _html2.escape(title.split(" | ")[0]) + m.group(4)
    txt = re.sub(r'(<a class="(?:read-mini|latest-strip-card)" href="([^"]+)">.*?'
                 r'<span class="(?:read-mini|latest-strip)-title">)(.*?)(</span>)',
                 _mini_card, txt, flags=re.S)
    # district/division card sub-line-এ বাংলা থাকলে English বাক্য
    txt = re.sub(r'(<p class="district-posts-sub">)[^<]*[\u0980-\u09FF][^<]*(</p>)',
                 r'\g<1>Places to visit, the district guide and hotel posts '
                 r'in one place — click any card to open the full post.\g<2>',
                 txt)

    # তালিকা-লিংক: <a href="slug">বাংলা শিরোনাম</a> -> English শিরোনাম
    _post_slugs = {f.stem for f in (ROOT / "content" / "posts").glob("*.md")}
    def _list_link(m):
        slug = _slug_of(m.group(2))
        if slug not in _post_slugs or not _BN_RE.search(m.group(3)):
            return m.group(0)
        title = english_title(f"posts/{slug}.html") or _slug_title(slug)
        return m.group(1) + _html2.escape(title.split(" | ")[0]) + m.group(4)
    txt = re.sub(r'(<a href="([^"]+)">)([^<]*[\u0980-\u09FF][^<]*)(</a>)',
                 _list_link, txt)
    for _bn_cat, _en_cat in _CATEGORY_EN.items():
        txt = txt.replace(f">{_bn_cat}<", f">{_en_cat}<")
    txt = txt.replace(">⭐ জনপ্রিয়<", ">⭐ Popular<")
    txt = txt.replace('>পড়ুন →<', '>Read →<')
    txt = txt.replace('aria-label="এই পোস্টে লাইক দিন"',
                      'aria-label="Like this post"')
    # alt-এ বাংলা থাকলে পেজের English শিরোনাম (ভাঙা মিশ্র alt নয়)
    if _en_title:
        def _alt_clean(m):
            if _BN_RE.search(m.group(1)):
                return ('alt="' + _html2.escape(
                    _en_title.split(" | ")[0], quote=True) + '"')
            return m.group(0)
        txt = re.sub(r'alt="([^"]*)"', _alt_clean, txt)

    # JS-তৈরি UI লেখা English করা (js/en-ui.js, শুধু lang=en-এ চলে)
    if "</body>" in txt and "js/en-ui." not in txt:
        txt = txt.replace(
            "</body>",
            f'<script src="{prefix}js/en-ui.js?v=20261226enlogo1" defer></script></body>',
            1)
    txt = scrub_en_page(txt)
    out = ROOT / en_rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(txt, encoding="utf-8")
    return en_rel


def build_english():
    """সব বাংলা পেজের English mirror; পুরোনো আলাদা en পেজ সরিয়ে দেয়।"""
    pages = []
    for pattern in ("*.html", "districts/*.html", "divisions/*.html", "posts/*.html", "smart-tools/*.html"):
        pages += [p.relative_to(ROOT).as_posix() for p in sorted(ROOT.glob(pattern))
                  if not p.name.startswith("preview")]
    # admin-এ আসল English লেখা থাকলে (content/posts-en/) সেটাই থাকবে, mirror নয়
    en_written = {f"posts/{f.stem}.html" for f in (ROOT / "content" / "posts-en").glob("*.md")}
    made = [mirror_page(rel) for rel in pages if rel not in en_written]
    made += ["en/" + rel for rel in sorted(en_written)]
    # পুরোনো হাতে-বানানো en ফাইল (এখন mirror-ই আসল) — districts.html-এর
    # বদলে en/districts/ (বাংলা districts/-এর মতোই), en.css আর লাগে না
    for stale in ("en/districts.html", "en/en.css"):
        f = ROOT / stale
        if f.exists():
            f.unlink()
    # মুছে যাওয়া বাংলা পেজের পুরোনো mirror সরানো
    keep = set(made)
    for f in (ROOT / "en").rglob("*.html"):
        if f.relative_to(ROOT).as_posix() not in keep:
            f.unlink()
    # sitemap-এ English পেজ যোগ (আগে থেকে থাকলে duplicate নয়)
    sm_file = ROOT / "sitemap.xml"
    if sm_file.exists():
        sm = sm_file.read_text(encoding="utf-8")
        have = set(re.findall(r"<loc>([^<]+)</loc>", sm))
        add = []
        for rel in made:
            if rel.endswith("/index.html"):
                url = SITE + "/" + rel[:-len("index.html")]
            elif rel.endswith(".html"):
                url = SITE + "/" + rel[:-5]
            else:
                continue
            if url in have or rel in ("en/404.html", "en/profile.html", "en/search.html"):
                continue
            # lastmod: বাংলা জোড়া পেজের তারিখই, না থাকলে SEO pass-এর তারিখ
            bn_url = url.replace(SITE + "/en/", SITE + "/", 1)
            if url == SITE + "/en/":
                bn_url = SITE + "/"
            lm = re.search(r"<loc>" + re.escape(bn_url) + r"</loc><lastmod>([^<]+)</lastmod>", sm)
            add.append(f"  <url><loc>{url}</loc><lastmod>{lm.group(1) if lm else '2026-12-30'}</lastmod></url>")
        if add:
            sm = sm.replace("</urlset>", "\n".join(add) + "\n</urlset>")
            sm_file.write_text(sm, encoding="utf-8")
    print(f"english mirror: {len(made)} pages under en/ (same structure/features as Bangla)")
    return len(made)


if __name__ == "__main__":
    build_english()
