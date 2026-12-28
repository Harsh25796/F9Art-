"""Builds the public pages from data/works.json.  Run: python3 tools/build.py"""
import html,json,os
from pathlib import Path
E=html.escape
WA='919610600538'; MAIL='mohitss1112@gmail.com'
CATS=[ # slug, name, nav label, headline, intro
 ('weddings','Weddings','Weddings','Wedding films and invitation videos','Animated invitations, caricature invites and celebration edits that families forward to everyone.'),
 ('events','Events and aftermovies','Events','Aftermovies that bring the night back','Anniversaries, festivals, decor films and teasers cut to the energy of the room.'),
 ('sports','Sports','Sports','Sports edits, cut on the deadline','Daily highlights from the 37th National Games in Goa and the MTB cycling tours and races.'),
 ('social-media','Social media','Social','Reels and posts made to stop the thumb','Brand reels, ad edits and animated posts for Instagram and YouTube.'),
 ('motion-graphics','Motion graphics','Motion','Logos, posters and artwork that move','Logo reveals, animated artwork and save-the-dates.'),
 ('real-estate','Real estate','Real estate','Property videos that sell the space','Coming-soon concepts, showcase ideas and story edits for property.'),
 ('music','Music videos','Music','Band and music reels','Performance cuts timed to the beat.'),
 ('travel','Travel','Travel','Travel reels from Goa to Spiti','Place-to-place films with pace, colour and sound.'),
 ('healthcare','Healthcare','Healthcare','Videos for hospitals and doctors','I currently work at the Apex Hospitals corporate office. Ask me for healthcare samples and I will share what I can.'),
]
PREV={'weddings':['invite-1','invite-2','invite-3','invite-5','caricature-1','caricature-2','sangeet'],'events':['decor','jungle','sangeet','tribe','blue'],
 'sports':['games','cycle','chess','goa'],'social-media':['jewel','reel64','stay','burger','elleys','blue'],'motion-graphics':['logo64','logosoul','burger'],
 'real-estate':['estate-1','estate-2','estate-3'],'music':['band'],'travel':['goa'],'healthcare':[]}
def render(items,src,out,base,portal=False):
    """Write every page to `out`. `portal` adds the client login link, which needs the server."""
    SRC,OUT,BASE=Path(src),Path(out),base
    works={c[0]:[] for c in CATS}
    for w in items: works[w['cat']].append(w)
    login='<a href="/client">Client login</a>' if portal else ''
    def have(n): return (SRC/f'media/works/{n}.mp4').exists()
    def prev(s): return [n for n in PREV[s] if have(n)]
    def poster(s):
        p=prev(s)
        if p: return f'media/works/{p[0]}.jpg'
        return works[s][0]['thumb'] if works[s] else 'img/goa.jpg'
    def nav(cur):
        a=lambda h,n:f'<a href="{h}"'+(' aria-current="page"' if h==cur else '')+f'>{n}</a>'
        links=''.join(a(f'{s}.html',n) for s,_,n,_,_ in CATS)
        return f'''<header class="top"><a class="logo" href="index.html"><img src="img/logo.png" alt="" width="40" height="40">F9Art</a>
    <button class="menu" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" aria-label="Main">{links}{a('invitations.html','Invitations')}{login}<a class="cta" href="contact.html">Contact</a></nav></header>'''
    FOOT=f'''<footer><div><strong>F9Art by Mohit Sharma</strong><p>Video editor, motion graphics and VFX artist in Jaipur.</p></div>
    <div><a href="tel:+{WA}">+91 96106 00538</a><a href="mailto:{MAIL}">{MAIL}</a><a href="https://www.behance.net/mohitsharma111">Behance</a><a href="https://www.linkedin.com/in/mohit-sharma-792207189">LinkedIn</a></div></footer>
    <a class="wa" href="https://wa.me/{WA}" aria-label="Chat on WhatsApp">WhatsApp</a>
    <dialog id="player"><form method="dialog"><button>Close</button></form><p></p><div class="frame"></div></dialog>'''
    def page(file,ttl,desc,body,scripts=''):
        ttl,desc=E(ttl),E(desc)
        (OUT/file).write_text(f'''<!doctype html>
    <html lang="en">
    <head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{ttl}</title>
    <meta name="description" content="{desc}">
    <link rel="canonical" href="{BASE}{'' if file=='index.html' else file}">
    <meta property="og:title" content="{ttl}"><meta property="og:description" content="{desc}"><meta property="og:image" content="{BASE}img/og.jpg">
    <meta name="theme-color" content="#070a2a">
    <link rel="icon" href="img/favicon.png">
    <link rel="stylesheet" href="css/site.css">
    </head>
    <body>
    {nav(file)}
    <main>
    {body}
    </main>
    {FOOT}
    <script src="js/site.js" defer></script>{scripts}
    </body>
    </html>
    ''')
    def card(w): return f'<li><button class="card" data-id="{E(w.get("drive") or "")}" data-file="{E(w.get("file") or "")}" data-title="{E(w["title"])}"><img src="{E(w["thumb"])}" alt="" loading="lazy"><span>{E(w["title"])}</span></button></li>'
    def loops(names): return ''.join(f'<video src="media/works/{n}.mp4" poster="media/works/{n}.jpg" muted loop playsinline preload="none"></video>' for n in names)
    # category pages
    for s,name,_,head,intro in CATS:
        w=works[s]
        hero=f'<section class="hero-cat"><div><h1>{head}</h1><p>{intro}</p><a class="btn" href="contact.html?service={s}">Ask about {name.lower()}</a></div>'
        hero+=f'<div class="stack">{loops(prev(s)[:3])}</div></section>' if prev(s) else '</section>'
        if w: grid=f'<section class="band"><h2>{len(w)} videos</h2><p>Tap any one to play it.</p><ul class="grid">{"".join(card(x) for x in w)}</ul></section>'
        else: grid='<section class="band"><h2>Samples on request</h2><p>Doctor interviews, hospital films and awareness reels: tell me what you need.</p></section>'
        page(f'{s}.html',f'{name} video editing in Jaipur | F9Art',f'{head}. {intro}',hero+grid)
    # home
    shelves=''.join(f'<section class="shelf"><header><h2>{name}</h2><a href="{s}.html">See all {len(works[s])}</a></header><ul>{"".join(card(x) for x in works[s][:14])}</ul></section>' for s,name,_,_,_ in CATS if works[s])
    ring=json.dumps([{'name':name,'href':f'{s}.html','video':f'media/works/{prev(s)[0]}.mp4','poster':poster(s)} for s,name,_,_,_ in CATS if prev(s)])
    total=sum(map(len,works.values()))
    page('index.html','F9Art | Video editing, motion graphics and wedding invitations in Jaipur',
     'Mohit Sharma edits wedding films, sports highlights, reels, motion graphics and 3D invitations in Jaipur.',
    f'''<section class="stage"><canvas id="ring" aria-label="Spinning 3D ring of work categories. Drag to turn, tap a screen to open it."></canvas>
    <div class="stage__copy"><h1>Spin through my work.</h1><p>I'm Mohit Sharma, video editor and motion graphics artist in Jaipur. Drag the ring, then tap a screen.</p>
    <p class="row"><a class="btn" href="contact.html">Hire me</a><a class="btn ghost" href="#shelves">Browse {total} videos</a></p></div></section>
    <ul class="chips">{''.join(f'<li><a href="{s}.html">{name}</a></li>' for s,name,_,_,_ in CATS)}</ul>
    <section class="facts"><p><b>6+</b> years editing</p><p><b>25 days</b> at the National Games, Goa 2023</p><p><b>{total}</b> videos to watch</p></section>
    <div id="shelves">{shelves}</div>
    <section class="promo"><div><h2>Your wedding invitation, as a website</h2><p>It greets every guest by name, then opens onto the two of you.</p><a class="btn" href="invitations.html">See the six themes</a></div></section>
    <script type="application/json" id="ringData">{ring}</script>''','\n<script type="module" src="js/ring.js"></script>')
    # invitations
    inv=[n for n in ['invite-1','invite-2','invite-3','invite-5','caricature-1','caricature-2'] if have(n)]
    wed=[x for x in works['weddings']]
    themes=[('mahal','Rang Mahal','Palace doors open onto a courtyard'),('genda','Genda Phool','A curtain of marigolds and a haldi mandap'),('jheel','Jheel Mahal','The couple arrives by boat at dusk'),('marusthal','Taaron Ki Raat','Desert dunes, a tent and sky lanterns'),('bagh','Bargad Bagh','A flower swing on a banyan tree'),('kamal','Kamal Sarovar','Lotus petals over a morning pond')]
    page('invitations.html','Interactive wedding invitation websites | F9Art','Wedding invitation websites that greet each guest by name, with your story, events, map and replies. Six themes by F9Art.',
    f'''<section class="band"><h1>An invitation your guests can open</h1><p>Send one link. It greets each guest by name, opens onto the two of you, then tells your story, the events and the way to the venue.</p>
    <ul class="themes-list">{''.join(f'<li><a href="invite.html?theme={k}" target="_blank"><img src="img/invites/{k}.jpg" alt="{n} invitation theme" width="390" height="780" loading="lazy"><b>{n}</b></a><p>{d}</p><a class="order" href="https://wa.me/{WA}?text=Hi%20Mohit%2C%20I%20want%20the%20{n.replace(' ','%20')}%20invitation%20website.">Order this theme</a></li>' for k,n,d in themes)}</ul></section>
    <section class="maker"><div class="maker__view"><canvas id="invite" aria-label="3D wedding invitation preview. Tap to open the envelope, drag to turn it."></canvas><button class="btn" id="openBtn">Open the envelope</button></div>
    <form class="maker__form" id="inviteForm" onsubmit="return false"><h2>Or a 3D envelope</h2>
    <fieldset><legend>Theme</legend><div class="themes">
    <label><input type="radio" name="theme" value="royal" checked><span>Royal Rajwada</span></label><label><input type="radio" name="theme" value="marigold"><span>Marigold mandap</span></label>
    <label><input type="radio" name="theme" value="midnight"><span>Midnight stars</span></label><label><input type="radio" name="theme" value="ivory"><span>Ivory garden</span></label></div></fieldset>
    <label>Bride<input name="bride" value="Meera" maxlength="18"></label><label>Groom<input name="groom" value="Aarav" maxlength="18"></label>
    <label>Date<input name="date" value="12 February 2027" maxlength="24"></label><label>Venue<input name="venue" value="Jaipur" maxlength="30"></label>
    <a class="btn" id="order" target="_blank" rel="noopener">Order this on WhatsApp</a></form></section>
    <section class="band"><h2>Invitation videos I have made</h2><ul class="grid">{''.join(card(x) for x in wed)}</ul></section>''','\n<script type="module" src="js/invite.js"></script>')
    opts=''.join(f'<option value="{s}">{n}</option>' for s,n,_,_,_ in CATS)
    page('contact.html','Contact Mohit Sharma | F9Art Jaipur','Send your project details to F9Art on WhatsApp or email.',
    f'''<section class="contact"><div><h1>Tell me about your project</h1><p>Fill this in and it opens WhatsApp or your email with the message written for you.</p>
    <p><a href="tel:+{WA}">+91 96106 00538</a><br><a href="mailto:{MAIL}">{MAIL}</a><br>Jaipur, Rajasthan 302019</p></div>
    <form id="contactForm"><label>Your name<input name="name" required></label><label>Your mobile number or email<input name="contact" required></label><label>What do you need?<select name="service">{opts}<option value="invitations">3D wedding invitation</option><option value="other">Something else</option></select></label>
    <label>When do you need it?<input name="when" placeholder="For example, 10 January"></label><label>Details<textarea name="details" rows="5" required></textarea></label>
    <p class="row"><button class="btn" value="wa">Send on WhatsApp</button><button class="btn ghost" value="mail">Send by email</button></p></form></section>''')
    urls=['']+[f'{s}.html' for s,*_ in CATS]+['invitations.html','contact.html','blog/index.html']+['blog/'+f for f in sorted(os.listdir(SRC/'blog')) if f!='index.html']
    (OUT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{BASE}{u}</loc></url>\n' for u in urls)+'</urlset>\n')
    print({k:len(v) for k,v in works.items()},total)
if __name__=='__main__':
    root=Path(__file__).resolve().parent.parent
    render(json.loads((root/'data/works.json').read_text()),root,root,os.environ.get('SITE_URL','https://f9art-portfolio.onrender.com')+'/')
