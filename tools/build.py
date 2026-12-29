"""Builds the public pages from data/works.json.  Run: python3 tools/build.py"""
import html,json,os,re,sys,urllib.request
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
def render(items,src,out,base,portal=False,app=''):
    """Write every page to `out`. `portal` adds the client login link, which needs the server."""
    SRC,OUT,BASE=Path(src),Path(out),base
    works={c[0]:[] for c in CATS}
    for w in items: works[w['cat']].append(w)
    login='<a href="/client">Client login</a>' if portal else f'<a href="{E(app)}/client">Client login</a>' if app else ''
    def have(n): return (SRC/f'media/works/{n}.mp4').exists()
    def prev(s): return [n for n in PREV[s] if have(n)]
    def poster(s):
        p=prev(s)
        if p: return f'media/works/{p[0]}.jpg'
        return works[s][0]['thumb'] if works[s] else 'img/goa.jpg'
    def nav(cur):
        a=lambda h,n:f'<a href="{h}"'+(' aria-current="page"' if h==cur else '')+f'>{n}</a>'
        links=''.join(a(f'{s}.html',n) for s,n,_,_,_ in CATS)
        here=' class="here"' if cur in {f'{c[0]}.html' for c in CATS} else ''
        return f'''<header class="top"><a class="logo" href="index.html" aria-label="F9Art home"><img src="img/logo.png" alt="" width="40" height="40">F9Art</a>
    <button class="menu" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" aria-label="Main">{a('index.html','Home')}<details class="drop"><summary{here}>Work</summary><div>{links}</div></details>{a('invitations.html','Invitations')}{a('about.html','About')}<a href="blog/index.html">Blog</a>{a('contact.html','Contact')}{login}</nav></header>'''
    opts=''.join(f'<option value="{s}">{n}</option>' for s,n,_,_,_ in CATS)+'<option value="invitations">Invitation website</option><option value="other">Something else</option>'
    from urllib.parse import quote
    def order(what,service,label='Enquire now'):
        return f'<p class="row"><button class="btn" data-enquire="{E(what)}" data-service="{service}">{label}</button><a class="btn wa" href="https://wa.me/{WA}?text={quote(f"Hi Mohit, I want to ask about: {what}.")}" target="_blank" rel="noopener">WhatsApp</a></p>'
    FOOT=f'''<footer><div><strong>F9Art by Mohit Sharma</strong><p>Video editor, motion graphics and VFX artist in Jaipur.</p></div>
    <div><a href="tel:+{WA}">+91 96106 00538</a><a href="mailto:{MAIL}">{MAIL}</a><a href="https://www.behance.net/mohitsharma111">Behance</a><a href="https://www.linkedin.com/in/mohit-sharma-792207189">LinkedIn</a></div><div><a href="about.html">About Mohit</a><a href="invitations.html">Invitation websites</a><a href="blog/index.html">Blog</a><a href="privacy.html">Privacy</a></div></footer>
    <dialog id="enquire" aria-labelledby="enqTitle"><form method="dialog"><button>Close</button></form><h2 id="enqTitle">Enquire now</h2><p id="enqAbout"></p>
    <form class="send"><label>Your name<input name="name" autocomplete="name" required maxlength="80"></label><label>Mobile number or email<input name="contact" required maxlength="200"></label><label>What do you need?<select name="service">{opts}</select></label><label>Date (optional)<input name="when" maxlength="80" placeholder="For example, 10 January"></label><label>Details<textarea name="details" rows="3" required maxlength="4000"></textarea></label>
    <p class="row"><button class="btn" value="wa">Send on WhatsApp</button><button class="btn ghost" value="mail">Send by email</button></p><p role="status"></p></form></dialog>
    <dialog id="player"><form method="dialog"><button>Close</button></form><p></p><div class="frame"></div></dialog>'''
    meta=f'<meta name="f9-app" content="{E(app)}">' if app else ''
    def page(file,ttl,desc,body,scripts='',head=''):
        ttl,desc=E(ttl),E(desc)
        (OUT/file).write_text(f'''<!doctype html>
    <html lang="en">
    <head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{ttl}</title>
    <meta name="description" content="{desc}">
    <link rel="canonical" href="{BASE}{'' if file=='index.html' else file}">
    <meta property="og:title" content="{ttl}"><meta property="og:description" content="{desc}"><meta property="og:image" content="{BASE}img/og.jpg">
    <meta name="theme-color" content="#070a2a">{meta}
    <link rel="icon" href="img/favicon.png">
    <link rel="stylesheet" href="css/site.css">{head}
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
        hero=f'<section class="hero-cat"><div><h1>{head}</h1><p>{intro}</p>{order(name+" video editing",s)}</div>'
        hero+=f'<div class="stack">{loops(prev(s)[:3])}</div></section>' if prev(s) else '</section>'
        if w: grid=f'<section class="band"><h2>{len(w)} videos</h2><p>Tap any one to play it.</p><ul class="grid">{"".join(card(x) for x in w)}</ul></section>'
        else: grid='<section class="band"><h2>Samples on request</h2><p>Doctor interviews, hospital films and awareness reels: tell me what you need.</p></section>'
        page(f'{s}.html',f'{name} video editing in Jaipur | F9Art',f'{head}. {intro}',hero+grid)
    # home
    shelves=''.join(f'<section class="shelf"><header><h2>{name}</h2><a href="{s}.html">See all {len(works[s])}</a></header><ul>{"".join(card(x) for x in works[s][:14])}</ul></section>' for s,name,_,_,_ in CATS if works[s])
    ring=json.dumps([{'name':name,'href':f'{s}.html','video':f'media/works/{prev(s)[0]}.mp4','poster':poster(s)} for s,name,_,_,_ in CATS if prev(s)])
    total=sum(map(len,works.values()))
    steps=[('Share the brief','Send your footage or photos with a few lines on what you want. Links and WhatsApp are fine.'),('Get a quote','You get a clear price and a delivery date within 24 hours.'),('See the first edit','Watch it and tell me what to change.'),('Get the final files','Exported in every size you need, ready to post.')]
    faqs=[('How long does an edit take?','Reels and short promos are usually ready in 1 to 3 days. Longer videos depend on the size. You get a date with your quote.'),('What do you need from me?','Your raw footage or photos, a short brief and any references you like. A logo and brand colours help if you have them.'),('How many changes can I ask for?','Two rounds of changes are included. More are possible and quoted fairly.'),('How does an invitation website work?','You choose a theme and send your details. You get a link that greets each guest by name, with your events, the map and a way to reply.'),('Do you work with clients outside India?','Yes. Files move over a shared link and we talk on WhatsApp, email or a video call.')]
    biz={'@context':'https://schema.org','@type':'ProfessionalService','name':'F9Art','founder':{'@type':'Person','name':'Mohit Sharma'},'description':'Video editing, motion graphics, VFX and invitation websites.','url':BASE,'image':BASE+'img/og.jpg','telephone':'+'+WA,'email':MAIL,'address':{'@type':'PostalAddress','addressLocality':'Jaipur','addressRegion':'Rajasthan','postalCode':'302019','addressCountry':'IN'},'sameAs':['https://www.behance.net/mohitsharma111','https://www.linkedin.com/in/mohit-sharma-792207189']}
    ld=lambda d:'\n    <script type="application/ld+json">'+json.dumps(d,ensure_ascii=False).replace('<','\\u003c')+'</script>'
    page('index.html','F9Art | Video editing, motion graphics and wedding invitations in Jaipur',
     'Mohit Sharma edits wedding films, sports highlights, reels, motion graphics and 3D invitations in Jaipur.',
    f'''<section class="stage"><canvas id="ring" aria-label="Spinning 3D ring of work categories. Drag to turn, tap a screen to open it."></canvas>
    <div class="stage__copy"><h1>Spin through my work.</h1><p>I'm Mohit Sharma, video editor and motion graphics artist in Jaipur. Drag the ring, then tap a screen.</p>
    <p class="row"><a class="btn" href="#shelves">Browse {total} videos</a><a class="btn ghost" href="invitations.html">See invitations</a></p></div></section>
    <ul class="chips">{''.join(f'<li><a href="{s}.html">{name}</a></li>' for s,name,_,_,_ in CATS)}</ul>
    <section class="facts"><p><b>6+</b> years editing</p><p><b>25 days</b> at the National Games, Goa 2023</p><p><b>{total}</b> videos to watch</p></section>
    <div id="shelves">{shelves}</div>
    <section class="promo"><div><h2>Your invitation, as a website</h2><p>Weddings, sangeet nights, birthdays and new homes. It greets every guest by name.</p><a class="btn" href="invitations.html">See all the themes</a></div></section>
    <section class="band"><h2>How it works</h2><ol class="steps">{''.join(f'<li><h3>{t}</h3><p>{x}</p></li>' for t,x in steps)}</ol></section>
    <section class="band faq" id="faq"><h2>Questions people ask</h2>{''.join(f'<details><summary>{q}</summary><p>{x}</p></details>' for q,x in faqs)}<p class="row"><a class="btn" href="contact.html">Ask something else</a></p></section>
    <script type="application/json" id="ringData">{ring}</script>''','\n<script type="module" src="js/ring.js"></script>',ld(biz)+ld({'@context':'https://schema.org','@type':'FAQPage','mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':x}} for q,x in faqs]}))
    # invitations
    inv=[n for n in ['invite-1','invite-2','invite-3','invite-5','caricature-1','caricature-2'] if have(n)]
    wed=[x for x in works['weddings']]
    themes=[('Premium weddings',[('resham','Resham','Untie the ribbon and the satin parts onto a lake at dusk'),('makhmal','Makhmal','Break the gold seal, then scratch the card to find the date'),('baori','Baori','Light one lamp and the whole stepwell glows'),('safar','Shaadi Ki Sawari','Ride a flower-covered auto past every event'),('kitaab','Kahani','A storybook that stands up in 3D')]),
     ('Weddings',[('mahal','Rang Mahal','Palace doors open onto a courtyard'),('genda','Genda Phool','A curtain of marigolds and a haldi mandap'),('jheel','Jheel Mahal','The couple arrives by boat at dusk'),('marusthal','Taaron Ki Raat','Desert dunes, a tent and sky lanterns'),('bagh','Bargad Bagh','A flower swing on a banyan tree'),('kamal','Kamal Sarovar','Lotus petals over a morning pond'),('girja','White Chapel','A church wedding under stained glass'),('nikah','Noor Mahal','A Nikah with carved lattice and a crescent moon'),('anand','Phulkari Khet','An Anand Karaj in a mustard field'),('kovil','Kovil','A Muhurtham with a temple tower and brass lamps')]),
     ('Wedding events',[('sangeet','Sangeet Raat','Dhol, spotlights and a dance floor')]),
     ('Birthdays, babies and new homes',[('janamdin','Balloon Bash','A birthday with bunting and cake'),('palna','Chanda Mama','A baby shower or naming ceremony'),('griha','Naya Ghar','A Griha Pravesh with toran and rangoli')])]
    tile=lambda k,n,d:f'<li><a href="invite.html?theme={k}" target="_blank"><img src="img/invites/{k}.jpg" alt="{n} invitation theme" width="390" height="780" loading="lazy"><b>{n}</b></a><p>{d}</p>{order(n+" invitation","invitations")}</li>'
    page('invitations.html','Interactive invitation websites for weddings and birthdays | F9Art','Invitation websites that greet each guest by name, with your events, map and replies. Themes for weddings, sangeet, birthdays, naming ceremonies and Griha Pravesh.',
    f'''<section class="band"><h1>An invitation your guests can open</h1><p>Send one link. It greets each guest by name, opens with a scene made for the occasion, then shows the events, the map and a way to reply. Tap any theme to try it.</p>
    {''.join(f'<h2 class="group">{g}</h2><ul class="themes-list">'+''.join(tile(*t) for t in ts)+'</ul>' for g,ts in themes)}</section>
    <section class="maker"><div class="maker__view"><canvas id="invite" aria-label="3D wedding invitation preview. Tap to open the envelope, drag to turn it."></canvas><button class="btn" id="openBtn">Open the envelope</button></div>
    <form class="maker__form" id="inviteForm" onsubmit="return false"><h2>Or a 3D envelope</h2>
    <fieldset><legend>Theme</legend><div class="themes">
    <label><input type="radio" name="theme" value="royal" checked><span>Royal Rajwada</span></label><label><input type="radio" name="theme" value="marigold"><span>Marigold mandap</span></label>
    <label><input type="radio" name="theme" value="midnight"><span>Midnight stars</span></label><label><input type="radio" name="theme" value="ivory"><span>Ivory garden</span></label></div></fieldset>
    <label>Bride<input name="bride" value="Meera" maxlength="18"></label><label>Groom<input name="groom" value="Aarav" maxlength="18"></label>
    <label>Date<input name="date" value="12 February 2027" maxlength="24"></label><label>Venue<input name="venue" value="Jaipur" maxlength="30"></label>
    <a class="btn" id="order" target="_blank" rel="noopener">Order this on WhatsApp</a></form></section>
    <section class="band"><h2>Invitation videos I have made</h2><ul class="grid">{''.join(card(x) for x in wed)}</ul></section>''','\n<script type="module" src="js/invite.js"></script>')
    page('contact.html','Contact Mohit Sharma | F9Art Jaipur','Send your project details to F9Art on WhatsApp or email.',
    f'''<section class="contact"><div><h1>Tell me about your project</h1><p>Fill this in and it opens WhatsApp or your email with the message written for you.</p>
    <p><a href="tel:+{WA}">+91 96106 00538</a><br><a href="mailto:{MAIL}">{MAIL}</a><br>Jaipur, Rajasthan 302019</p></div>
    <form class="send" id="contactForm"><label>Your name<input name="name" required></label><label>Your mobile number or email<input name="contact" required></label><label>What do you need?<select name="service">{opts}</select></label>
    <label>When do you need it?<input name="when" placeholder="For example, 10 January"></label><label>Details<textarea name="details" rows="5" required></textarea></label>
    <p class="row"><button class="btn" value="wa">Send on WhatsApp</button><button class="btn ghost" value="mail">Send by email</button></p></form></section>''')
    tools=['Premiere Pro','After Effects','DaVinci Resolve','Photoshop','Illustrator','Adobe Animate']
    page('about.html','About Mohit Sharma, video editor in Jaipur | F9Art','Mohit Sharma is a video editor, motion graphics and VFX artist in Jaipur with 6+ years of experience.',
    f'''<section class="hero-cat"><div><h1>Hi, I'm Mohit</h1><p>I'm a video editor, motion graphics and VFX artist from Jaipur. For more than six years I've edited for brands, events, sport and weddings.</p><p>My work covers 2D and 3D animation, compositing, day-to-night shots and colour grading.</p><a class="btn" href="contact.html">Contact me</a></div><div class="stack">{loops(['jewel','games','jungle'])}</div></section>
    <section class="band"><h2>Where I've worked</h2><ul class="career"><li><b>Now</b><span>Apex Hospitals, corporate office</span></li><li><b>2023</b><span>37th National Games, Goa: senior video editor and motion graphics artist for 25 days</span></li><li><b>2023</b><span>Rajasthan Gramin Olympic Khel</span></li><li><b>2021 to 2023</b><span>Envelop: video editor and animation artist</span></li><li><b>2018 to 2020</b><span>Sharp Shooter Films: video editor and animation artist</span></li></ul></section>
    <section class="band"><h2>Tools I use every day</h2><ul class="chips left">{''.join(f'<li><span>{t}</span></li>' for t in tools)}</ul></section>''')
    page('privacy.html','Privacy | F9Art','What F9Art keeps when you send an enquiry, open an account or reply to an invitation.',
    f'''<section class="band prose"><h1>Privacy</h1><p>This page explains what we keep and why.</p><h2>Enquiries</h2><p>The enquiry form opens WhatsApp or your email with your message. If the site's account system is on, we also keep a copy so we can reply.</p><h2>Client accounts</h2><p>We keep your name, email or mobile number, your projects, notes and payment records. Passwords are stored in a form we can't read. If you sign in with Google or Apple, we receive your name and email from them.</p><h2>Payments</h2><p>Card payments are handled by Razorpay. We never see or store your card number.</p><h2>Invitations</h2><p>Guest replies are shown to the host and to F9Art. An invitation made as a link holds its details in the link itself, so anyone with the link can read them.</p><h2>Videos</h2><p>Portfolio videos play from Google Drive, which may set its own cookies.</p><h2>Asking us to delete your details</h2><p>Write to <a href="mailto:{MAIL}">{MAIL}</a> and we'll remove them, except payment records we have to keep by law.</p></section>''')
    page('404.html','Page not found | F9Art','This page has moved.','<section class="band"><h1>This page isn\'t here</h1><p>It may have moved. Start again from the home page.</p><p class="row"><a class="btn" href="/index.html">Go to the home page</a><a class="btn ghost" href="/invitations.html">See invitations</a></p></section>')
    urls=['']+[f'{s}.html' for s,*_ in CATS]+['invitations.html','about.html','contact.html','privacy.html','blog/index.html']+['blog/'+f for f in sorted(os.listdir(SRC/'blog')) if f!='index.html']
    (OUT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{BASE}{u}</loc></url>\n' for u in urls)+'</urlset>\n')
    print({k:len(v) for k,v in works.items()},total)
def latest(root,app):
    """Titles and pictures saved in the admin page. Falls back to data/works.json when the server can't be reached."""
    works=json.loads((root/'data/works.json').read_text())
    if not app: return works
    try:
        get=lambda u:urllib.request.urlopen(app+u,timeout=150).read()  # a sleeping free server needs about a minute
        new=json.loads(get('/api/works')); (root/'media/uploads').mkdir(exist_ok=True)
        for w in new:
            if w['cat'] not in {c[0] for c in CATS}: raise ValueError(w['cat'])
            if m:=re.fullmatch(r'/uploads/([0-9a-f]{24}\.(?:jpg|png))',w['thumb']):
                f=root/'media/uploads'/m[1]
                if not f.exists(): f.write_bytes(get(w['thumb']))
                w['thumb']=f'media/uploads/{m[1]}'
        return new or works
    except (OSError,ValueError,KeyError) as e:
        print('Using data/works.json:',e,file=sys.stderr); return works

if __name__=='__main__':
    root=Path(__file__).resolve().parent.parent
    app=os.environ.get('APP_URL','https://f9art-studio.onrender.com').rstrip('/')  # the admin and client server, if it is running
    render(latest(root,app),root,root,os.environ.get('SITE_URL','https://f9art-portfolio.onrender.com')+'/',app=app)
