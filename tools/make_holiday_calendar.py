#!/usr/bin/env python3
# ২০২৭ সালের A4 সরকারি ছুটির ক্যালেন্ডার — ৪টি রঙ + সাদা-কালো
# আউটপুট: images/calendar-2027/holiday-calendar-2027-<theme>.{png,pdf} + -thumb.jpg
# তারিখ: জনপ্রশাসন মন্ত্রণালয়ের প্রজ্ঞাপন (৫ নভেম্বর ২০২৬), প্রথম আলো ও
# ডেইলি স্টার বাংলার তালিকার সঙ্গে মিলিয়ে যাচাই করা (build_holidays.py-এর
# HOLIDAYS_2027-এর সঙ্গে একই)। * চাঁদ দেখা সাপেক্ষে বদলাতে পারে।
# লোগো: মেইন লোগো হুবহু, রঙ বদলানো হয় না (সাদা-কালোতেও আসল লোগোই থাকে)।
import calendar, math, pathlib, zlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "images" / "calendar-2027"
W, H = 2480, 3508
SANS = "/usr/share/fonts/truetype/noto/NotoSansBengali-%s.ttf"
SERIF = "/usr/share/fonts/truetype/noto/NotoSerifBengali-%s.ttf"
def f(w, s, serif=False):
    return ImageFont.truetype((SERIF if serif else SANS) % w, s)
def bn(n):
    return str(n).translate(str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯"))

MONTHS = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"]
HOL = {1:([24],["২৪ — শবে বরাত *"]),2:([21],["২১ — শহীদ ও মাতৃভাষা দিবস"]),
3:([5,7,8,9,10,11,12,26],["৫ — জুমাতুল বিদা *","৭ — শবে কদর *","৮–১২ — ঈদুল ফিতর *","২৬ — স্বাধীনতা দিবস"]),
4:([13,14],["১৩ — চৈত্র সংক্রান্তি **","১৪ — পহেলা বৈশাখ"]),
5:([1,15,16,17,18,19,20],["১ — মে দিবস","১৫–২০ — ঈদুল আজহা *","২০ — বুদ্ধপূর্ণিমা"]),
6:([16],["১৬ — আশুরা *"]),7:([],["সরকারি ছুটি নেই"]),
8:([5,15,25],["৫ — জুলাই গণঅভ্যুত্থান দিবস","১৫ — ঈদে মিলাদুন্নবী (সা.) *","২৫ — জন্মাষ্টমী"]),
9:([],["সরকারি ছুটি নেই"]),10:([9,10],["৯–১০ — দুর্গাপূজা"]),
11:([7],["৭ — জাতীয় বিপ্লব ও সংহতি দিবস"]),12:([16,25],["১৬ — বিজয় দিবস","২৫ — বড়দিন"])}

# theme: primary, deep(footer), accent(underline/dots), holiday, weekend_bg,
# weekend_text, bg, outline, month accents(12), note_text, com_color
THEMES = {
 "blue": dict(
   primary=(13,71,161), deep=(8,47,110), accent=(245,124,0), holiday=(211,32,39),
   wk_bg=(255,240,222), wk_text=(230,110,0), bg=(247,250,253), outline=(219,232,246),
   acc=[(13,71,161),(2,119,189),(0,137,123),(46,125,50),(245,124,0),(230,81,0),
        (21,101,192),(106,27,154),(69,39,160),(173,20,87),(198,40,40),(13,71,161)],
   note=(219,234,254), com=(255,167,38), blob=[(13,71,161,26),(245,124,0,30),(13,71,161,20),(245,124,0,22)]),
 "green": dict(
   primary=(0,105,92), deep=(0,77,64), accent=(245,124,0), holiday=(211,32,39),
   wk_bg=(255,240,222), wk_text=(230,110,0), bg=(246,251,248), outline=(200,230,215),
   acc=[(0,105,92),(0,137,123),(46,125,50),(85,139,47),(0,121,107),(38,166,154),
        (27,94,32),(104,159,56),(0,150,136),(56,142,60),(0,105,92),(46,125,50)],
   note=(204,240,225), com=(255,167,38), blob=[(0,105,92,26),(245,124,0,28),(0,137,123,20),(245,124,0,20)]),
 "maroon": dict(
   primary=(136,14,79), deep=(94,8,55), accent=(245,124,0), holiday=(211,32,39),
   wk_bg=(255,240,222), wk_text=(230,110,0), bg=(253,247,249), outline=(245,215,228),
   acc=[(136,14,79),(173,20,87),(194,24,91),(216,27,96),(230,81,0),(198,40,40),
        (136,14,79),(160,20,90),(183,28,28),(216,27,96),(173,20,87),(136,14,79)],
   note=(248,220,235), com=(255,167,38), blob=[(136,14,79,24),(245,124,0,28),(173,20,87,18),(245,124,0,20)]),
 "purple": dict(
   primary=(69,39,160), deep=(49,27,122), accent=(236,64,122), holiday=(211,32,39),
   wk_bg=(252,228,236), wk_text=(194,24,91), bg=(248,247,253), outline=(220,214,245),
   acc=[(69,39,160),(106,27,154),(94,53,177),(126,87,194),(69,39,160),(142,36,170),
        (81,45,168),(106,27,154),(94,53,177),(126,87,194),(69,39,160),(106,27,154)],
   note=(225,220,250), com=(255,138,180), blob=[(69,39,160,24),(236,64,122,24),(106,27,154,18),(236,64,122,18)]),
 "bw": dict(
   primary=(20,20,20), deep=(20,20,20), accent=(20,20,20), holiday=(20,20,20),
   wk_bg=(238,238,238), wk_text=(70,70,70), bg=(255,255,255), outline=(205,205,205),
   acc=[(20,20,20)]*12,
   note=(235,235,235), com=(255,255,255), blob=[(0,0,0,10),(0,0,0,8),(0,0,0,8),(0,0,0,8)]),
}
INK = (30,41,59); GREY = (100,116,139)

def render(t):
    BLUE, DEEP, ORANGE, RED = t["primary"], t["deep"], t["accent"], t["holiday"]
    ACC = t["acc"]
    img = Image.new("RGB", (W,H), t["bg"]); d = ImageDraw.Draw(img, "RGBA")
    for (cx,cy,r), col in zip([(-250,-350,720),(W+180,-300,640),(W+260,H-150,560),(-300,H+80,520)], t["blob"]):
        d.ellipse([cx-r,cy-r,cx+r,cy+r], fill=col)
    for i in range(6):
        for j in range(4):
            x,y = W-430+i*62, 58+j*62
            d.ellipse([x-7,y-7,x+7,y+7], fill=ORANGE+(90,))
    def rr(b,r,**k): d.rounded_rectangle(b,r,**k)
    def text(xy,s,fo,fill,anchor="la"): d.text(xy,s,font=fo,fill=fill,anchor=anchor)
    def tw(s,fo): return d.textlength(s,font=fo)
    def shadow(box,rad=40):
        nonlocal img,d
        sh = Image.new("RGBA",(W,H),(0,0,0,0))
        ImageDraw.Draw(sh).rounded_rectangle(box,rad,fill=(15,40,70,38))
        img.paste(Image.alpha_composite(img.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(12))).convert("RGB"),(0,0))
        d = ImageDraw.Draw(img,"RGBA")
    # header — আসল লোগো হুবহু
    logo = Image.open(ROOT/"images"/"logo-transparent.png").convert("RGBA")
    # logo-transparent হেডারের ছোট লোগো; বড় আসল লোগো থাকলে সেটাই
    big = pathlib.Path("/home/hatch/workspace/logo-suggestions/color-combos/logo-final-blue-transparent.png")
    if big.exists():
        logo = Image.open(big).convert("RGBA")
    lw = 720; lh = int(logo.height*lw/logo.width)
    lg = logo.resize((lw,lh), Image.LANCZOS)
    img.paste(lg,(110,66),lg); d = ImageDraw.Draw(img,"RGBA")
    tx = 960
    text((tx,72),"২০২৭ সালের সরকারি",f("ExtraBold",104,True),BLUE)
    text((tx,196),"ছুটির ক্যালেন্ডার",f("ExtraBold",104,True),BLUE)
    d.line([(tx+4,332),(tx+560,332)],fill=ORANGE,width=14)
    d.ellipse([tx+572,325,tx+586,339],fill=ORANGE)
    text((tx,356),"১২ মাসের ক্যালেন্ডার — ছুটির দিনে দাগ, লম্বা ছুটি এক নজরে",f("Medium",44),GREY)
    # legend
    ly = 432; shadow([110,ly+8,W-110,ly+104],52)
    rr([110,ly,W-110,ly+96],52,fill=(255,255,255),outline=t["outline"],width=3)
    cy = ly+48
    d.ellipse([170,cy-27,224,cy+27],fill=RED); text((248,cy),"সরকারি ছুটি",f("Bold",50),INK,"lm")
    d.ellipse([700,cy-27,754,cy+27],fill=t["wk_bg"],outline=t["outline"],width=3)
    text((778,cy),"শুক্র–শনি সাপ্তাহিক ছুটি",f("Bold",50),INK,"lm")
    badge = "মোট ২৯ দিন ছুটি"; bf = f("ExtraBold",52,True); bw = tw(badge,bf)+76
    rr([W-150-bw,cy-42,W-150,cy+42],42,fill=BLUE)
    text((W-150-bw/2,cy-2),badge,bf,(255,255,255),"mm")
    # month cards
    GX,GY = 110,540; GW = W-2*GX; GAP = 38; CW = (GW-2*GAP)//3; CH = 452; VGAP = 24
    WD = ["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"]
    for m in range(1,13):
        col,row = (m-1)%3,(m-1)//3
        x0,y0 = GX+col*(CW+GAP), GY+row*(CH+VGAP); x1,y1 = x0+CW,y0+CH; acc = ACC[m-1]
        shadow([x0,y0+10,x1,y1+10])
        rr([x0,y0,x1,y1],40,fill=(255,255,255),outline=t["outline"],width=3)
        band = Image.new("RGB",(CW,84)); bd = ImageDraw.Draw(band)
        for i in range(CW):
            tt = i/CW
            bd.line([(i,0),(i,84)],fill=tuple(int(acc[k]+(BLUE[k]-acc[k])*tt) for k in range(3)))
        mask = Image.new("L",(CW,84),0)
        ImageDraw.Draw(mask).rounded_rectangle([0,0,CW,124],40,fill=255)
        img.paste(band,(x0,y0),mask); d = ImageDraw.Draw(img,"RGBA")
        text((x0+38,y0+43),f"{MONTHS[m-1]} ২০২৭",f("ExtraBold",58,True),(255,255,255),"lm")
        days,lines = HOL[m]
        chip = f"{bn(len(days))} দিন ছুটি" if days else "ছুটি নেই"
        cf = f("Bold",34); chw = tw(chip,cf)+44
        rr([x1-30-chw,y0+18,x1-30,y0+66],24,fill=(255,255,255,46))
        text((x1-30-chw/2,y0+43),chip,cf,(255,255,255),"mm")
        pad = 34; cellw = (CW-2*pad)/7; wy = y0+106
        for i,wdn in enumerate(WD):
            text((x0+pad+cellw*(i+.5),wy),wdn,f("Bold",38),t["wk_text"] if i>=5 else GREY,"mm")
        d.line([(x0+pad,wy+34),(x1-pad,wy+34)],fill=t["outline"],width=3)
        first,nd = calendar.monthrange(2027,m); off = (first+1)%7; ry = wy+64; rowh = 48
        for day in range(1,nd+1):
            r,c = divmod(off+day-1,7); cx = x0+pad+cellw*(c+.5); cyy = ry+r*rowh
            if day in days:
                d.ellipse([cx-29,cyy-29,cx+29,cyy+29],fill=RED)
                text((cx,cyy-2),str(day),f("ExtraBold",40),(255,255,255),"mm")
            elif c>=5:
                d.ellipse([cx-27,cyy-27,cx+27,cyy+27],fill=t["wk_bg"])
                text((cx,cyy-2),str(day),f("Bold",40),t["wk_text"],"mm")
            else:
                text((cx,cyy-2),str(day),f("Medium",40),INK,"mm")
    grid_end = GY+4*CH+3*VGAP
    # holiday details panel (bottom, above moon note)
    py = grid_end+28; ph = 600
    shadow([110,py+8,W-110,py+ph+8],44)
    rr([110,py,W-110,py+ph],44,fill=(255,255,255),outline=t["outline"],width=3)
    text((160,py+30),"ছুটির বিস্তারিত",f("ExtraBold",56,True),BLUE)
    d.line([(164,py+112),(164+330,py+112)],fill=ORANGE,width=10)
    text((W-160,py+42),"কোন মাসে কবে ছুটি — এক নজরে",f("Medium",38),GREY,"ra")
    cols = [[1,2,3],[4,5,6],[7,8,9],[10,11,12]]
    colw = (GW-100)/4
    for ci,months in enumerate(cols):
        cx0 = 160+ci*colw; yy = py+134
        if ci>0: d.line([(cx0-28,py+134),(cx0-28,py+ph-32)],fill=t["outline"],width=3)
        for m in months:
            days,lines = HOL[m]
            d.ellipse([cx0,yy+8,cx0+22,yy+30],fill=ACC[m-1])
            text((cx0+36,yy-4),MONTHS[m-1],f("ExtraBold",42,True),ACC[m-1])
            yy += 52
            for line in lines:
                if days:
                    d.ellipse([cx0+6,yy+13,cx0+20,yy+27],fill=RED)
                    text((cx0+34,yy),line,f("SemiBold",35),(51,65,85))
                else:
                    text((cx0+34,yy),line,f("SemiBold",35),(148,163,184))
                yy += 44
            yy += 12
    # footer: moon note + site (locked)
    fy = py+ph+28
    rr([110,fy,W-110,H-92],44,fill=DEEP)
    for cx,cy,r in [(W-260,fy+30,150),(180,H-110,120)]:
        d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(255,255,255,14))
    note = "* চাঁদ দেখা সাপেক্ষে তারিখ বদলাতে পারে  |  ** চৈত্র সংক্রান্তি শুধু ৩ পার্বত্য জেলায়  |  ২০ মে দুটি ছুটি একই দিনে — আলাদা তারিখ ২৮টি"
    ns = 42
    while tw(note,f("SemiBold",ns)) > GW-160 and ns > 30: ns -= 2
    text((W/2,fy+52),note,f("SemiBold",ns),t["note"],"mm")
    s1,s2 = "vromonargolpo",".com"
    sf = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",84)
    w1,w2 = tw(s1,sf),tw(s2,sf); sx = W/2-(w1+w2)/2; sy = fy+108
    text((sx,sy),s1,sf,(255,255,255)); text((sx+w1,sy),s2,sf,t["com"])
    pts = [(sx+(w1+w2)*tt, sy+112+20*math.sin(math.pi*tt)) for tt in [i/60 for i in range(61)]]
    d.line(pts,fill=ORANGE if t["com"]!=(255,255,255) else (255,255,255),width=9,joint="curve")
    return img

def save_pdf_indexed(q, path):
    """A4 PDF — ২৫৬ রঙের indexed ছবি, তাই ফাইল ছোট থাকে (প্রিন্টে স্পষ্ট)।"""
    pal = bytes(q.getpalette()[:768])
    data = zlib.compress(q.tobytes(), 9)
    objs = []
    objs.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    objs.append(b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
    objs.append(b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] "
                b"/Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>")
    objs.append(b"<< /Type /XObject /Subtype /Image /Width %d /Height %d "
                b"/ColorSpace [/Indexed /DeviceRGB 255 <" % (q.width, q.height)
                + pal.hex().encode() + b">] /BitsPerComponent 8 "
                b"/Filter /FlateDecode /Length %d >>\nstream\n" % len(data)
                + data + b"\nendstream")
    content = b"q 595.28 0 0 841.89 0 0 cm /Im1 Do Q"
    objs.append(b"<< /Length %d >>\nstream\n" % len(content) + content + b"\nendstream")
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for i, obj in enumerate(objs, 1):
        offsets.append(len(out))
        out += b"%d 0 obj\n" % i + obj + b"\nendobj\n"
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs)+1)
    for off in offsets:
        out += b"%010d 00000 n \n" % off
    out += (b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n"
            % (len(objs)+1, xref))
    path.write_bytes(bytes(out))

def main():
    # যাচাই: প্রজ্ঞাপনের ২৯ দিন (সাধারণ ১৫ + নির্বাহী ১৪); ২০ মে দুটি ছুটি
    # একই দিনে পড়ায় আলাদা তারিখ ২৮টি। জন্মাষ্টমী ২৫ আগস্ট ২০২৭ (বুধবার) —
    # যুগান্তর/বাংলাদেশ ব্যাংক সার্কুলারসহ একাধিক সূত্রে যাচাই করা।
    distinct = sum(len(v[0]) for v in HOL.values())
    assert distinct == 28, distinct
    assert [len(HOL[m][0]) for m in range(1,13)] == [1,1,8,2,7,1,0,3,0,2,1,2]
    assert calendar.weekday(2027,8,25) == 2  # বুধবার, জন্মাষ্টমী
    assert calendar.weekday(2027,5,20) == 3  # বৃহস্পতিবার, ঈদুল আজহা+বুদ্ধপূর্ণিমা
    OUT.mkdir(parents=True, exist_ok=True)
    for name,t in THEMES.items():
        img = render(t)
        base = OUT/f"holiday-calendar-2027-{name}"
        # ফ্ল্যাট রঙের ডিজাইন — ২৫৬ রঙে নামালে লেখা স্পষ্ট থাকে, ফাইল অনেক ছোট হয়
        q = img.quantize(colors=256, method=Image.MEDIANCUT, dither=Image.NONE)
        q.save(str(base)+".png", dpi=(300,300), optimize=True)
        save_pdf_indexed(q, pathlib.Path(str(base)+".pdf"))
        thumb = img.resize((480,679), Image.LANCZOS)
        thumb.save(str(base)+"-thumb.jpg", quality=78, optimize=True)
        print(name, img.size)

if __name__ == "__main__":
    main()
